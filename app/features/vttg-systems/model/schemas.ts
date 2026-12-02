import type {
  SystemSubmission,
  SystemSubmissionRequest,
  SystemSubmissionsPage,
} from './types';

import { z } from 'zod';

import {
  SYSTEM_COMMENT_MAX_LENGTH,
  SYSTEM_DESCRIPTION_MAX_LENGTH,
  SYSTEM_MANIFEST_URL_MAX_LENGTH,
  SYSTEM_SUBMISSION_STATUSES,
} from './constants';

const compatibilitySchema = z.object({
  minimum: z.string().nullable(),
  verified: z.string().nullable(),
  maximum: z.string().nullable(),
});

const systemSubmissionSchema = z.object({
  id: z.string(),
  status: z.enum(SYSTEM_SUBMISSION_STATUSES),
  authorId: z.string(),
  authorName: z.string().nullable(),
  repositoryUrl: z.string(),
  manifestUrl: z.string(),
  description: z.string().nullable(),
  system: z.object({
    id: z.string(),
    name: z.string(),
    version: z.string(),
    author: z.string().nullable(),
    description: z.string().nullable(),
    compatibility: compatibilitySchema,
    downloadUrl: z.string(),
    manifest: z.string(),
    syncedAt: z.string(),
  }),
  moderation: z
    .object({
      moderatorId: z.string().nullable(),
      comment: z.string().nullable(),
      reviewedAt: z.string(),
    })
    .nullable(),
  linksLocked: z.boolean(),
  approvedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Страница Spring Data в формате `VIA_DTO`: метаданные лежат в `page`. */
const systemSubmissionsPageSchema = z.object({
  content: z.array(systemSubmissionSchema),
  page: z.object({
    totalElements: z.number(),
  }),
});

/** Проверяет заявку до отправки: те же ограничения, что у сервиса. */
export const systemSubmissionRequestSchema = z.object({
  manifestUrl: z.string().trim().min(1).max(SYSTEM_MANIFEST_URL_MAX_LENGTH),
  description: z.string().trim().max(SYSTEM_DESCRIPTION_MAX_LENGTH),
});

/** Проверяет комментарий к решению до отправки. */
export const systemCommentSchema = z
  .string()
  .trim()
  .max(SYSTEM_COMMENT_MAX_LENGTH);

/**
 * Разбирает одну заявку.
 * @param input Сырой ответ сервиса.
 */
export function parseSystemSubmission(input: unknown): SystemSubmission {
  return systemSubmissionSchema.parse(input);
}

/**
 * Разбирает страницу списка заявок.
 * @param input Сырой ответ сервиса.
 */
export function parseSystemSubmissionsPage(
  input: unknown,
): SystemSubmissionsPage {
  const parsed = systemSubmissionsPageSchema.parse(input);

  return {
    content: parsed.content,
    totalElements: parsed.page.totalElements,
  };
}

/**
 * Готовит заявку к отправке: обрезает пробелы, а пустое описание отдаёт как
 * `null` — тогда каталог возьмёт описание из манифеста.
 * @param request Данные формы.
 */
export function prepareSystemSubmissionRequest(
  request: SystemSubmissionRequest,
): { manifestUrl: string; description: string | null } {
  const parsed = systemSubmissionRequestSchema.parse(request);

  return {
    manifestUrl: parsed.manifestUrl,
    description: parsed.description || null,
  };
}
