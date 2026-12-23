import type { WorkshopCounters } from '~ui/card';

/** Счётчики по ключу раздела (`spells`, `magic-items`). */
export type WorkshopSectionCounters = Record<string, WorkshopCounters>;
