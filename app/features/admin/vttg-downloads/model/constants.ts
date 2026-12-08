import {
  VTTG_DOWNLOAD_STATS_API_PATH,
  VTTG_DOWNLOAD_STATS_APP,
} from '~vttg/model';

/** Та же ручка, куда сайт шлёт отметки: на GET она отдаёт статистику (только ADMIN). */
export const ADMIN_VTTG_DOWNLOADS_API_URL = VTTG_DOWNLOAD_STATS_API_PATH;

export const ADMIN_VTTG_DOWNLOADS_DATA_KEY = 'admin-vttg-downloads';

/** Приложение, чьи скачивания показывает панель. */
export const ADMIN_VTTG_DOWNLOADS_APP = VTTG_DOWNLOAD_STATS_APP;

export const ADMIN_VTTG_DOWNLOADS_TITLE = 'Скачивания VTTG';

export const ADMIN_VTTG_DOWNLOADS_HINT =
  'Сколько раз нажали «Скачать» на сайте. Обновления, которые приложение ставит само, сюда не входят. Учёт идёт с момента выкладки.';

export const ADMIN_VTTG_DOWNLOADS_TOTAL_LABEL = 'За всё время';

export const ADMIN_VTTG_DOWNLOADS_PERIOD_HINT =
  'Сколько раз скачали за период, включая сегодня.';

export const ADMIN_VTTG_DOWNLOADS_PEOPLE_LABEL = 'Людей';

export const ADMIN_VTTG_DOWNLOADS_PEOPLE_HINT =
  'Сколько разных людей скачивали: вошедшие — по аккаунту, гости — по браузеру.';

export const ADMIN_VTTG_DOWNLOADS_FILES_TITLE = 'По сборкам';

export const ADMIN_VTTG_DOWNLOADS_VERSIONS_TITLE = 'По версиям';

export const ADMIN_VTTG_DOWNLOADS_VERSION_PREFIX = 'Версия';

export const ADMIN_VTTG_DOWNLOADS_EMPTY_TEXT = 'Скачиваний пока нет.';

export const ADMIN_VTTG_DOWNLOADS_ERROR_TEXT =
  'Не удалось загрузить статистику скачиваний.';

/** Каркас плиток, пока ответа нет: те же периоды, что отдаёт сервис по умолчанию. */
export const ADMIN_VTTG_DOWNLOADS_PLACEHOLDER_PERIODS = [1, 7, 30, 90];
