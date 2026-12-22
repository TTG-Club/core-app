import type { WorkshopCounters } from '~ui/card';

import type { WorkshopSectionCounters } from './types';

import { EMPTY_WORKSHOP_COUNTERS } from './constants';

/**
 * Счётчики одного раздела. Пока ответа нет — `undefined`, чтобы карточка не
 * выдавала незагруженное значение за ноль.
 */
export function getWorkshopSectionCounters(
  sectionCounters: WorkshopSectionCounters | undefined,
  section: string,
): WorkshopCounters | undefined {
  if (!sectionCounters) {
    return undefined;
  }

  return sectionCounters[section] ?? EMPTY_WORKSHOP_COUNTERS;
}
