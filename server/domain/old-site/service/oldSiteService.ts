import type { H3Event } from 'h3';

import { StatusCodes } from 'http-status-codes';

import { assertAdminRole } from '#server/utils/getUser';

import {
  OLD_SITE_LOG_CONTEXT,
  OLD_SITE_REQUEST_TIMEOUT,
  OLD_SITE_SHEET_STATS_PATH,
} from '../model';

/**
 * Читает число листов персонажей на сайте D&D 2014. Адрес сайта — из
 * `runtimeConfig.public.oldSiteUrl`, поэтому дев-админка смотрит в дев-сайт, а
 * боевая — в боевой. Запрос идёт с сервера: браузеру чужой сайт не ответит (CORS).
 *
 * @param event запрос к сайту
 * @returns ответ сайта 2014 как есть — его проверяет страница
 */
export async function fetchOldSiteSheetStats(event: H3Event): Promise<unknown> {
  await assertAdminRole(event);

  const { oldSiteUrl } = useRuntimeConfig(event).public;

  try {
    return await $fetch<unknown>(OLD_SITE_SHEET_STATS_PATH, {
      baseURL: oldSiteUrl,
      timeout: OLD_SITE_REQUEST_TIMEOUT,
    });
  } catch (fetchFailure) {
    consola.error(
      OLD_SITE_LOG_CONTEXT,
      fetchFailure instanceof Error ? fetchFailure.message : fetchFailure,
    );

    throw createError(getErrorResponse(StatusCodes.BAD_GATEWAY));
  }
}
