import type { EffectScope } from 'vue';
import type { LocationQuery } from 'vue-router';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computed,
  effectScope,
  nextTick,
  reactive,
  ref,
  shallowRef,
  toValue,
  watch,
} from 'vue';

import { useSectionDetail } from '~/composables/useSectionDetail';

vi.mock('~/composables/useLayoutWidth', () => ({
  useLayoutWidth: () => ({ isSplitActive: ref(true) }),
}));

vi.mock('~/composables/useSectionNeighbours', () => ({
  useSectionPaths: () => ref([]),
}));

vi.mock('~ui/gallery', () => ({ GALLERY_OPENED_STATE_KEY: 'gallery' }));

const RESTORED_QUERY_KEY = 'section-restored-filter-query';

const replace = vi.fn();

let scope: EffectScope;
let route: { query: LocationQuery; hash: string };
let states: Map<string, ReturnType<typeof ref>>;

/** Общее состояние по ключу — как `useState` в приложении. */
function getState(key: string) {
  const state = states.get(key) ?? ref();

  states.set(key, state);

  return state;
}

/** Открывает раздел с карточкой, которой нет в выдаче списка. */
async function openSection() {
  const items = shallowRef([{ url: 'light-phb' }]);

  scope.run(() =>
    useSectionDetail({
      sectionPath: '/spells',
      apiBasePath: '/api/v2/spells',
      items,
    }),
  );

  await nextTick();
  await nextTick();

  return items;
}

describe('useSectionDetail', () => {
  beforeEach(() => {
    replace.mockReset();
    scope = effectScope();
    states = new Map();
    route = reactive({ query: { detail: 'wrath-wow' }, hash: '#comment-1' });

    vi.stubGlobal('computed', computed);
    vi.stubGlobal('ref', ref);
    vi.stubGlobal('shallowRef', shallowRef);
    vi.stubGlobal('toValue', toValue);
    vi.stubGlobal('watch', watch);
    vi.stubGlobal('useRoute', () => route);
    vi.stubGlobal('useRouter', () => ({ replace, isReady: async () => {} }));
    vi.stubGlobal('useState', getState);
    vi.stubGlobal('useHead', () => {});
    vi.stubGlobal('onKeyStroke', () => {});
    vi.stubGlobal('onMounted', (hook: () => void) => hook());
    vi.stubGlobal('$fetch', () => Promise.resolve({ url: 'wrath-wow' }));
  });

  afterEach(() => {
    scope.stop();
    vi.unstubAllGlobals();
  });

  it('не закрывает карточку, когда фильтр вернул запомненный выбор', async () => {
    const items = await openSection();
    const query = { detail: 'wrath-wow', source: 'PHB' };

    getState(RESTORED_QUERY_KEY).value = query;
    route.query = query;
    await nextTick();

    items.value = [{ url: 'friends-phb' }];
    await nextTick();

    expect(replace).not.toHaveBeenCalled();
    expect(getState(RESTORED_QUERY_KEY).value).toBeUndefined();
  });

  it('закрывает карточку, которую убрал фильтр пользователя', async () => {
    const items = await openSection();

    route.query = { detail: 'wrath-wow', source: 'PHB' };
    await nextTick();

    items.value = [{ url: 'friends-phb' }];
    await nextTick();

    expect(replace).toHaveBeenCalledWith({
      query: { detail: undefined, source: 'PHB' },
    });
  });

  it('после возврата запомненного выбора следит за сменой фильтра', async () => {
    const items = await openSection();
    const query = { detail: 'wrath-wow', source: 'PHB' };

    getState(RESTORED_QUERY_KEY).value = query;
    route.query = query;
    await nextTick();

    route.query = { detail: 'wrath-wow', source: 'DMG' };
    await nextTick();

    items.value = [{ url: 'friends-phb' }];
    await nextTick();

    expect(replace).toHaveBeenCalledOnce();
  });
});
