import type { Ref } from 'vue';

import type { Filter } from '~infrastructure/filter/types';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computed,
  effectScope,
  reactive,
  ref,
  shallowRef,
  toValue,
  watch,
} from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';

import { useSectionDetail } from '~/composables/useSectionDetail';
import { useFilter } from '~infrastructure/filter/composable/useFilter';
import { applyQueryToFilters } from '~infrastructure/filter/utils';

vi.mock('~/composables/useLayoutWidth', () => ({
  useLayoutWidth: () => ({ isSplitActive: ref(true) }),
}));

vi.mock('~/composables/useSectionNeighbours', () => ({
  useSectionPaths: () => ref([]),
}));

vi.mock('~ui/gallery', () => ({ GALLERY_OPENED_STATE_KEY: 'gallery' }));

/** Ответ сервиса: по умолчанию ни один источник не выбран. */
const FILTER_RESPONSE: Filter = {
  filters: [],
  sources: [
    {
      key: 'OFFICIAL',
      name: 'Официальные',
      type: 'filter',
      values: ['PHB', 'DMG'].map((acronym) => ({
        id: acronym,
        value: acronym,
        name: acronym,
        selected: null,
      })),
    },
  ],
};

const COMMENT_LINK = '/spells?detail=wrath-wow#comment-1';

/** Ждёт, пока отработают замены адреса и вотчеры. */
async function settle(): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

describe('карточка, открытая по ссылке, и запомненный фильтр', () => {
  const states = new Map<string, Ref<unknown>>();

  let scope = effectScope();

  let router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/spells', component: {} }],
  });

  /** Открывает раздел так же, как страница: сначала фильтр, затем карточка. */
  async function openSection() {
    const items = shallowRef([{ url: 'friends-phb' }]);

    await scope.run(() => useFilter('spells', '/filters'));

    scope.run(() =>
      useSectionDetail({
        sectionPath: '/spells',
        apiBasePath: '/api/v2/spells',
        items,
      }),
    );

    await settle();

    return { items };
  }

  beforeEach(() => {
    states.clear();

    // Выбор остался с прошлого захода в раздел: PHB.
    states.set(
      'filter-spells',
      ref(applyQueryToFilters(FILTER_RESPONSE, { source: 'PHB' })),
    );

    scope = effectScope();

    router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/spells', component: {} }],
    });

    const route = reactive({
      query: computed(() => router.currentRoute.value.query),
      hash: computed(() => router.currentRoute.value.hash),
    });

    vi.stubGlobal('computed', computed);
    vi.stubGlobal('ref', ref);
    vi.stubGlobal('shallowRef', shallowRef);
    vi.stubGlobal('toValue', toValue);
    vi.stubGlobal('watch', watch);
    vi.stubGlobal('useRoute', () => route);
    vi.stubGlobal('useRouter', () => router);
    vi.stubGlobal('useHead', () => {});
    vi.stubGlobal('onKeyStroke', () => {});
    vi.stubGlobal('onMounted', (hook: () => void) => hook());
    vi.stubGlobal('useCookie', () => ref());
    vi.stubGlobal('$fetch', () => Promise.resolve({ url: 'wrath-wow' }));

    vi.stubGlobal('useState', (key: string, init: () => unknown) => {
      const state = states.get(key) ?? ref(init());

      states.set(key, state);

      return state;
    });

    vi.stubGlobal('useFetch', () =>
      Promise.resolve({
        data: ref(FILTER_RESPONSE),
        status: ref('success'),
        refresh: () => {},
      }),
    );
  });

  afterEach(() => {
    scope.stop();
    vi.unstubAllGlobals();
  });

  it('запомненный фильтр возвращается в адрес, карточка остаётся', async () => {
    await router.push(COMMENT_LINK);

    const { items } = await openSection();

    items.value = [{ url: 'light-phb' }];
    await settle();

    expect(router.currentRoute.value.fullPath).toBe(
      '/spells?detail=wrath-wow&source=PHB#comment-1',
    );
  });

  it('смена фильтра после этого закрывает карточку вне выдачи', async () => {
    await router.push(COMMENT_LINK);

    const { items } = await openSection();

    await router.replace('/spells?detail=wrath-wow&source=DMG');
    await settle();

    items.value = [{ url: 'dmg-spell' }];
    await settle();

    expect(router.currentRoute.value.query).toEqual({ source: 'DMG' });
  });
});
