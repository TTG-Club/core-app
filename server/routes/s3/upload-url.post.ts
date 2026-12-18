import type { EventHandlerRequest } from 'h3';

import type { S3UploadFile, S3UploadResponse } from '#server/domain/s3';

import { H3Error } from 'h3';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod/v4';

import {
  fetchRemoteImage,
  getFileKey,
  getS3OwnerFolder,
  isTeamS3Section,
  S3Service,
} from '#server/domain/s3';

const querySchema = z
  .object({
    section: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]+[a-z0-9]$/)
      .optional(),
    maxSize: z.string().regex(/^\d+$/).optional(),
  })
  .optional();

const bodySchema = z.object({
  url: z.url({ protocol: /^https?$/ }).max(2048),
});

interface Request extends EventHandlerRequest {
  query?: z.infer<typeof querySchema>;
  body?: z.infer<typeof bodySchema>;
}

/**
 * Загрузка картинки по ссылке: сервер сам скачивает файл с чужого сайта и
 * дальше поступает с ним как с обычной загрузкой — сжимает и кладёт в S3.
 * Нужна для перетаскивания картинок с других сайтов и вставки ссылок.
 */
export default defineEventHandler<Request, Promise<S3UploadResponse>>(
  async (event) => {
    const user = await getUserFromToken(event);

    let maxSize: number | undefined;
    let section: string | undefined;

    try {
      const query = await getValidatedQuery(event, querySchema.parse);

      maxSize = Number(query?.maxSize);

      if (!Number.isFinite(maxSize)) {
        maxSize = undefined;
      }

      section = query?.section;
    } catch (error) {
      throw createError(
        getErrorResponse(StatusCodes.BAD_REQUEST, {
          message: 'Максимальный размер имеет неверный формат',
        }),
      );
    }

    // В командный раздел грузят только модераторы и администраторы — как и
    // при обычной загрузке файла.
    if (isTeamS3Section(section)) {
      assertAdminAccess(user);
    }

    const body = bodySchema.safeParse(await readBody<unknown>(event));

    if (!body.success) {
      throw createError(
        getErrorResponse(StatusCodes.BAD_REQUEST, {
          message: 'Некорректная ссылка на изображение',
        }),
      );
    }

    const image = await fetchRemoteImage(body.data.url);

    let fileForUpload: S3UploadFile;

    try {
      fileForUpload = await getCompressed(
        {
          name: image.filename,
          data: image.data,
          path: getFileKey(
            section,
            getS3OwnerFolder(section, user.username),
            image.filename,
          ),
          type: image.type,
        },
        maxSize,
      );
    } catch (error) {
      consola.error(error);

      if (error instanceof H3Error) {
        throw error;
      }

      throw createError(getErrorResponse(StatusCodes.INTERNAL_SERVER_ERROR));
    }

    return S3Service.upload(fileForUpload);
  },
);
