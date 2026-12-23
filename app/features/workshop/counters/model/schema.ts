import type { WorkshopSectionCounters } from './types';

import * as z from 'zod';

const counterSchema = z.number().int().nonnegative();

// Модерации и черновиков у записей каталога пока нет: core-api присылает null.
const pendingCounterSchema = counterSchema
  .nullish()
  .transform((counter) => counter ?? 0);

const workshopSectionsSchema = z.array(
  z.object({
    type: z.string().min(1),
    counters: z.object({
      created: counterSchema,
      moderation: pendingCounterSchema,
      draft: pendingCounterSchema,
    }),
  }),
);

/**
 * Проверяет ответ core-api со счётчиками мастерской и раскладывает его по
 * разделам.
 */
export function parseWorkshopCounters(
  payload: unknown,
): WorkshopSectionCounters {
  return Object.fromEntries(
    workshopSectionsSchema
      .parse(payload)
      .map((section) => [section.type, section.counters]),
  );
}
