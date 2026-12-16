import { z } from '~/utils/zod';

/** Название в ответе сервиса: английское и метка приходят не всегда. */
const nameSchema = z.object({
  rus: z.string(),
  eng: z.string().optional(),
  label: z.string().optional(),
});

/** Одна версия записи из `GET /api/v2/versions/<раздел>/<адрес>`. */
export const entityVersionSchema = z.object({
  url: z.string().min(1),
  name: nameSchema,
  source: z
    .object({
      name: nameSchema,
      group: nameSchema.partial(),
    })
    .optional(),
  base: z.boolean(),
});

export const entityVersionListSchema = z.array(entityVersionSchema);

export type EntityVersion = z.infer<typeof entityVersionSchema>;
