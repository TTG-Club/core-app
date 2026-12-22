import { beforeEach, describe, expect, it, vi } from 'vitest';
import { computed, ref } from 'vue';

import { useSectionLink } from '~/composables/useSectionLink';

const push = vi.fn();
const openDrawer = vi.fn();
const drawerId = Symbol('drawer');

/** Адрес страницы классов, где открыт подкласс барда. */
const route = {
  query: { search: 'а', detail: 'valor-college-phb', class: 'bard-phb' },
};

describe('useSectionLink', () => {
  beforeEach(() => {
    push.mockReset();
    vi.stubGlobal('computed', computed);
    vi.stubGlobal('useRoute', () => route);
    vi.stubGlobal('useRouter', () => ({ push }));
    vi.stubGlobal('useOverlay', () => ({ isOpen: () => false }));
    vi.stubGlobal('useState', () => ref());

    vi.stubGlobal('useLayoutWidth', () => ({ isSplitActive: ref(true) }));
  });

  it('класс открывается без контекста прежнего подкласса', () => {
    const { handleOpen } = useSectionLink(
      'barbarian-phb',
      drawerId,
      openDrawer,
      { class: undefined },
    );

    handleOpen();

    expect(push).toHaveBeenCalledWith({
      query: { search: 'а', detail: 'barbarian-phb', class: undefined },
    });
  });

  it('подкласс открывается в контексте выбранного класса', () => {
    const { handleOpen } = useSectionLink(
      'berserker-phb',
      drawerId,
      openDrawer,
      { class: 'barbarian-phb' },
    );

    handleOpen();

    expect(push).toHaveBeenCalledWith({
      query: { search: 'а', detail: 'berserker-phb', class: 'barbarian-phb' },
    });
  });
});
