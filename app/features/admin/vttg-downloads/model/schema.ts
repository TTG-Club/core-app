import type { AdminVttgDownloadsResponse } from './types';

import * as z from 'zod';

const counterSchema = z.number().int().nonnegative();

const adminVttgDownloadsResponseSchema: z.ZodType<AdminVttgDownloadsResponse> =
  z.object({
    apps: z.array(
      z.object({
        app: z.string().min(1),
        files: z.array(
          z.object({
            build: z.string().min(1),
            format: z.string().min(1),
            total: counterSchema,
          }),
        ),
        periods: z.array(
          z.object({
            days: z.number().int().positive(),
            downloads: counterSchema,
            people: counterSchema,
          }),
        ),
        total: counterSchema,
        versions: z.array(
          z.object({
            total: counterSchema,
            version: z.string().min(1),
          }),
        ),
      }),
    ),
  });

/**
 * Проверяет ответ со статистикой скачиваний.
 */
export function parseAdminVttgDownloads(
  payload: unknown,
): AdminVttgDownloadsResponse {
  return adminVttgDownloadsResponseSchema.parse(payload);
}
