import ms from 'ms';

/** Число листов персонажей на сайте D&D 2014: всего и активных. Ручка открытая. */
export const OLD_SITE_SHEET_STATS_PATH = '/api/v1/statistics/character-sheets';

/** Таймаут запроса к сайту 2014: ответ — два числа. */
export const OLD_SITE_REQUEST_TIMEOUT = ms('10s');

/** Метка серверного лога запросов к сайту 2014. */
export const OLD_SITE_LOG_CONTEXT = '[old-site]';
