import type { EffectScope } from 'vue';

import { createSharedComposable, useIntervalFn } from '@vueuse/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computed,
  effectScope,
  nextTick,
  onScopeDispose,
  ref,
  watch,
} from 'vue';

import { useCookieNotice } from '~infrastructure/cookie-consent/composables';
import {
  LIST_VIEW_DEFAULT,
  LIST_VIEW_STORAGE_KEY,
} from '~infrastructure/list-presentation/model';

// Посетитель онлайна создаётся при импорте модуля: обёртка нужна раньше, чем он
// загрузится.
vi.stubGlobal('createSharedComposable', createSharedComposable);

const { useOnlineHeartbeat } =
  await import('~infrastructure/analytics/composables');

/** Вид списков, выбранный в тесте вместо вида по умолчанию */
const STORED_LIST_VIEW = 'rows';

/** Значение из хранилища, которого нет среди видов списков */
const UNKNOWN_LIST_VIEW = 'grid';

const noticeCookie = ref<unknown>(null);
const themeCookie = ref<unknown>(null);
const layoutWidthCookie = ref<unknown>(null);
const sectionLayout = ref<string>('');

// Раскладка собирается из нескольких кук — в тесте подставляем готовое значение
vi.mock('~infrastructure/sidebar/display-settings', () => ({
  useSectionLayout: () => sectionLayout,
}));

const scopes: Array<EffectScope> = [];
const visitor = ref<unknown>(null);
const user = ref<{ username: string } | null>(null);
const userToken = ref<string | null>(null);
const counter = ref<number | null>(null);
const visibility = ref('visible');
const fetchProfile = vi.fn<() => Promise<void>>();
const heartbeat = vi.fn<(...parameters: Array<unknown>) => Promise<unknown>>();

let mountHook: (() => void) | undefined;

const removeMountHook = vi.fn();

/** Создаёт настоящий композабл и вызывает зарегистрированный хук приложения. */
function mountHeartbeat(startImmediately = true): EffectScope {
  const scope = effectScope();

  scopes.push(scope);
  scope.run(useOnlineHeartbeat);

  if (startImmediately) {
    mountHook?.();
  }

  return scope;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.parse('2026-09-13T12:00:00Z'));
  noticeCookie.value = null;
  themeCookie.value = null;
  layoutWidthCookie.value = null;
  sectionLayout.value = '';
  visitor.value = null;
  user.value = null;
  userToken.value = null;
  counter.value = null;
  visibility.value = 'visible';
  mountHook = undefined;
  removeMountHook.mockReset();
  fetchProfile.mockReset().mockResolvedValue();
  heartbeat.mockReset().mockResolvedValue({ total: 12 });
  vi.stubGlobal('ref', ref);
  vi.stubGlobal('computed', computed);
  vi.stubGlobal('watch', watch);
  vi.stubGlobal('onScopeDispose', onScopeDispose);
  vi.stubGlobal('useIntervalFn', useIntervalFn);

  vi.stubGlobal('useCookie', (name: string) => {
    if (name === 'ttg-cookie-notice') {
      return noticeCookie;
    }

    if (name === 'ttg-theme') {
      return themeCookie;
    }

    if (name === 'ttg-layout-width') {
      return layoutWidthCookie;
    }

    return name === 'ttg-user-token' ? userToken : visitor;
  });

  vi.stubGlobal('refreshCookie', vi.fn());

  vi.stubGlobal('useState', () => counter);
  vi.stubGlobal('useDocumentVisibility', () => visibility);

  vi.stubGlobal('useUser', () => ({
    fetch: fetchProfile,
    user,
    isLoggedIn: computed(() => !!user.value),
  }));

  vi.stubGlobal('useNuxtApp', () => ({
    hooks: {
      hook: (_name: string, callback: () => void) => {
        mountHook = callback;

        return removeMountHook;
      },
    },
  }));

  vi.stubGlobal('$fetch', heartbeat);
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('consola', { warn: vi.fn() });
});

afterEach(() => {
  scopes.splice(0).forEach((scope) => scope.stop());
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('автоматический учёт посетителей онлайн', () => {
  it.each([{ cookie: '' }, { cookie: { unexpected: true } }, { cookie: [] }])(
    'заменяет повреждённый идентификатор $cookie при автоматическом запуске',
    async ({ cookie: invalidCookie }) => {
      visitor.value = invalidCookie;
      mountHeartbeat();
      await vi.advanceTimersByTimeAsync(0);
      expect(visitor.value).toEqual(expect.any(String));
      expect(visitor.value).not.toEqual(invalidCookie);

      expect(heartbeat).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: {
            key: visitor.value,
            preferences: { list: LIST_VIEW_DEFAULT },
            type: 'GUEST',
          },
        }),
      );
    },
  );

  it('начинает учёт при монтировании, а закрытие уведомления не меняет его работу', async () => {
    const scope = mountHeartbeat(false);
    const notice = scope.run(useCookieNotice);

    expect(notice?.isVisible.value).toBe(true);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(visitor.value).toBeNull();
    expect(heartbeat).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    mountHook?.();
    await vi.advanceTimersByTimeAsync(0);

    expect(heartbeat).toHaveBeenCalledWith(
      '/api/v2/online/heartbeat',
      expect.objectContaining({
        body: {
          key: visitor.value,
          preferences: { list: LIST_VIEW_DEFAULT },
          type: 'GUEST',
        },
      }),
    );

    expect(counter.value).toBe(12);

    const guestKey = visitor.value;

    notice?.dismiss();
    mountHook?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(notice?.isVisible.value).toBe(false);
    expect(heartbeat).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(heartbeat).toHaveBeenCalledTimes(2);
    expect(visitor.value).toBe(guestKey);
    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
    mountHook?.();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(heartbeat).toHaveBeenCalledTimes(2);
  });

  it('не запускается при запоздалом хуке после уничтожения владельца', async () => {
    const scope = mountHeartbeat(false);

    scope.stop();
    mountHook?.();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(heartbeat).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('передаёт тему и ширину сайта из cookie, пропуская пустые значения', async () => {
    themeCookie.value = 'light';
    layoutWidthCookie.value = '';
    mountHeartbeat();
    await vi.advanceTimersByTimeAsync(0);

    expect(heartbeat).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: {
          key: visitor.value,
          preferences: { list: LIST_VIEW_DEFAULT, theme: 'light' },
          type: 'GUEST',
        },
      }),
    );
  });

  it('передаёт раскладку разделов вместе с шириной сайта', async () => {
    layoutWidthCookie.value = 'wide';
    sectionLayout.value = 'top-left';
    mountHeartbeat();
    await vi.advanceTimersByTimeAsync(0);

    expect(heartbeat).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: {
          key: visitor.value,
          preferences: {
            layout: 'top-left',
            list: LIST_VIEW_DEFAULT,
            width: 'wide',
          },
          type: 'GUEST',
        },
      }),
    );
  });

  it('передаёт вид списков из хранилища, а неизвестный заменяет видом по умолчанию', async () => {
    const storedViews = [STORED_LIST_VIEW, UNKNOWN_LIST_VIEW];

    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === LIST_VIEW_STORAGE_KEY ? (storedViews.shift() ?? null) : null,
    });

    mountHeartbeat();
    await vi.advanceTimersByTimeAsync(0);

    expect(heartbeat).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: expect.objectContaining({
          preferences: { list: STORED_LIST_VIEW },
        }),
      }),
    );

    visibility.value = 'hidden';
    await nextTick();
    await vi.advanceTimersByTimeAsync(60_000);
    visibility.value = 'visible';
    await nextTick();
    await vi.advanceTimersByTimeAsync(0);

    expect(heartbeat).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: expect.objectContaining({
          preferences: { list: LIST_VIEW_DEFAULT },
        }),
      }),
    );
  });

  it('не спрашивает профиль гостя без токена', async () => {
    mountHeartbeat();
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchProfile).not.toHaveBeenCalled();
    expect(heartbeat).toHaveBeenCalledOnce();
  });

  it('не отправляет статистику после остановки во время загрузки профиля', async () => {
    const profile = Promise.withResolvers<void>();

    fetchProfile.mockReturnValue(profile.promise);
    userToken.value = 'token';

    const scope = mountHeartbeat();

    scope.stop();
    profile.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(heartbeat).not.toHaveBeenCalled();
    expect(visitor.value).toBeNull();
  });

  it('отменяет отправленный запрос и игнорирует его запоздалый ответ', async () => {
    const response = Promise.withResolvers<unknown>();

    heartbeat.mockReturnValue(response.promise);

    const scope = mountHeartbeat();

    await vi.advanceTimersByTimeAsync(0);

    const requestOptions = heartbeat.mock.calls[0]?.[1];

    if (
      !requestOptions
      || typeof requestOptions !== 'object'
      || !('signal' in requestOptions)
      || !(requestOptions.signal instanceof AbortSignal)
    ) {
      throw new Error('Запрос не получил AbortSignal');
    }

    scope.stop();
    expect(requestOptions.signal.aborted).toBe(true);
    response.resolve({ total: 999 });
    await vi.advanceTimersByTimeAsync(0);
    expect(counter.value).toBeNull();
  });

  it('не применяет результат прежнего пользователя после выхода', async () => {
    const response = Promise.withResolvers<unknown>();

    heartbeat.mockReturnValueOnce(response.promise);
    user.value = { username: 'tester' };
    visitor.value = '01994481-4800-7000-8000-000000000001';
    mountHeartbeat();

    expect(heartbeat).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: {
          key: 'tester',
          preferences: { list: LIST_VIEW_DEFAULT },
          previousGuestKey: visitor.value,
          type: 'REGISTERED',
        },
      }),
    );

    user.value = null;
    response.resolve({ total: 999 });
    await vi.advanceTimersByTimeAsync(0);
    expect(counter.value).toBeNull();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(counter.value).toBe(12);
  });

  it('без Web Locks пропускает скрытую вкладку и соблюдает интервал после возврата', async () => {
    visibility.value = 'hidden';
    mountHeartbeat();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(heartbeat).not.toHaveBeenCalled();
    visibility.value = 'visible';
    await vi.advanceTimersByTimeAsync(0);
    expect(heartbeat).toHaveBeenCalledTimes(1);
    visibility.value = 'hidden';
    await nextTick();
    visibility.value = 'visible';
    await vi.advanceTimersByTimeAsync(0);
    expect(heartbeat).toHaveBeenCalledTimes(1);
  });

  it('вкладка в очереди Web Locks не отправляет запрос при возвращении и отменяет ожидание', async () => {
    let waitingSignal: AbortSignal | undefined;
    let acquire: (() => Promise<void>) | undefined;

    vi.stubGlobal('navigator', {
      locks: {
        request: vi.fn(
          (
            _name: string,
            options: { signal: AbortSignal },
            callback: () => Promise<void>,
          ) => {
            waitingSignal = options.signal;
            acquire = callback;

            return Promise.resolve();
          },
        ),
      },
    });

    const scope = mountHeartbeat();

    visibility.value = 'hidden';
    await nextTick();
    visibility.value = 'visible';
    await vi.advanceTimersByTimeAsync(0);
    expect(heartbeat).not.toHaveBeenCalled();
    scope.stop();
    expect(waitingSignal?.aborted).toBe(true);
    await acquire?.();
    expect(vi.getTimerCount()).toBe(0);
    expect(heartbeat).not.toHaveBeenCalled();
    expect(removeMountHook).toHaveBeenCalledOnce();
  });

  it('освобождает захваченную блокировку при остановке', async () => {
    let released: Promise<void> | undefined;

    vi.stubGlobal('navigator', {
      locks: {
        request: vi.fn(
          (_name: string, _options: unknown, callback: () => Promise<void>) => {
            released = callback();

            return released;
          },
        ),
      },
    });

    const scope = mountHeartbeat();

    await vi.advanceTimersByTimeAsync(0);
    expect(heartbeat).toHaveBeenCalledOnce();
    scope.stop();
    await released;
    expect(vi.getTimerCount()).toBe(0);
  });

  it('после ошибки запроса продолжает обновления, не запуская параллельные запросы', async () => {
    const response = Promise.withResolvers<unknown>();

    heartbeat.mockReturnValueOnce(response.promise);

    const scope = mountHeartbeat();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(heartbeat).toHaveBeenCalledOnce();
    response.reject(new Error('Нет сети'));
    await vi.advanceTimersByTimeAsync(30_000);
    expect(heartbeat).toHaveBeenCalledTimes(2);
    expect(counter.value).toBe(12);
    scope.stop();
    expect(vi.getTimerCount()).toBe(0);
  });
});
