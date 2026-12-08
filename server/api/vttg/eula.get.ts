import type { VttgEulaResponse } from '#shared/types';

import { StatusCodes } from 'http-status-codes';

import {
  getVttgDocsChannels,
  getVttgEula,
  VTTG_DOCS_ERROR_LOG,
} from '#server/domain/vttg-docs';
import { getVttgEulaChannels, vttgDocsChannelQuerySchema } from '#shared/utils';

/**
 * Лицензионное соглашение VTTG из канала обновлений (`?channel=release|dev`).
 *
 * Релизное соглашение открыто всем всегда — даже когда доки релиза закрыты в
 * админке: его принимают все, кто ставит приложение. Канал разработки —
 * тем же ролям, что его доки; закрытый канал — 403.
 */
export default defineEventHandler(async (event): Promise<VttgEulaResponse> => {
  const parsedQuery = vttgDocsChannelQuerySchema.safeParse(getQuery(event));

  if (!parsedQuery.success) {
    throw createError(getErrorResponse(StatusCodes.BAD_REQUEST));
  }

  const { channel } = parsedQuery.data;
  const channels = getVttgEulaChannels(await getVttgDocsChannels(event));

  if (!channels.includes(channel)) {
    throw createError(getErrorResponse(StatusCodes.FORBIDDEN));
  }

  try {
    return { eula: await getVttgEula(channel), channels };
  } catch (error) {
    consola.error(VTTG_DOCS_ERROR_LOG, error);

    throw createError(getErrorResponse(StatusCodes.BAD_GATEWAY));
  }
});
