import type { VttgBuildFileAction, VttgDownloadMark } from '../model';

import { useOnlineVisitor } from '~infrastructure/analytics/composables';

import {
  VTTG_DOWNLOAD_STATS_API_PATH,
  VTTG_DOWNLOAD_STATS_APP,
} from '../model';

/**
 * Учёт скачиваний сборок VTTG. Файл отдаёт хранилище напрямую, до сайта он не
 * доходит, поэтому скачиванием считается нажатие кнопки «Скачать».
 *
 * Отметка уходит в фоне и не мешает скачиванию: ошибка учёта посетителю не
 * видна, а `keepalive` доносит запрос, даже если браузер уже начал загрузку.
 */
export function useVttgDownloadStats() {
  const { getVisitor } = useOnlineVisitor();

  /** Отмечает скачивание файла сборки. */
  function markDownload(action: VttgBuildFileAction): void {
    const body: VttgDownloadMark = {
      app: VTTG_DOWNLOAD_STATS_APP,
      build: action.buildId,
      format: action.format,
      ...(action.version ? { version: action.version } : {}),
      key: getVisitor().key,
    };

    $fetch(VTTG_DOWNLOAD_STATS_API_PATH, {
      method: 'POST',
      body,
      keepalive: true,
      retry: 0,
    }).catch(() => undefined);
  }

  return { markDownload };
}
