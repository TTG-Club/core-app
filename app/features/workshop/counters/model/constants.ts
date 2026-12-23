import type { WorkshopCounters } from '~ui/card';

/** Ручка core-api: сколько записей каждого раздела создал текущий пользователь. */
export const WORKSHOP_COUNTERS_API_URL = '/api/v2/workshop/sections';

export const WORKSHOP_COUNTERS_DATA_KEY = 'workshop-counters';

/** Раздел, где у пользователя нет записей: core-api такие в ответ не включает. */
export const EMPTY_WORKSHOP_COUNTERS: WorkshopCounters = {
  created: 0,
  moderation: 0,
  draft: 0,
};
