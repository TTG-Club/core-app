/**
 * Адреса и подписи раздела для навигации сайта.
 *
 * Лежат отдельно от остальных констант раздела: меню сайта стоит на каждой
 * странице, и вместе с адресом в стартовый скрипт попадал бы весь файл, из
 * которого он взят. Меню импортирует этот файл напрямую, а не barrel модели.
 */

/** Путь страницы инструкции — на него ведёт ссылка из окна входа VTTG. */
export const VTTG_PASSWORD_RESET_PATH = '/vttg/reset-password';

/** Путь лендинга VTTG — кнопка «назад» на странице инструкции. */
export const VTTG_LANDING_PATH = '/vttg';

/** Заголовок и подзаголовок страницы; заголовок — он же пункт меню. */
export const VTTG_PASSWORD_RESET_PAGE = {
  title: 'Сброс мастер-пароля',
  subtitle: 'Virtual TTG Club',
} as const;

/** Значок страницы инструкции — в меню и на лендинге. */
export const VTTG_PASSWORD_RESET_ICON = 'tabler:key';

/** Адрес страницы подписки. */
export const VTTG_SUBSCRIPTION_PATH = '/subscription';

/** Подпись пункта меню. */
export const VTTG_SUBSCRIPTION_NAVIGATION_LABEL = 'Подписка';

/** Значок подписки — в меню, на лендинге и на её странице. */
export const VTTG_SUBSCRIPTION_ICON = 'tabler:crown';

/** Адрес открытого каталога одобренных модулей VTTG. */
export const VTTG_MODULES_CATALOG_PATH = '/vttg/catalog';

/** Подпись пункта меню каталога модулей. */
export const VTTG_MODULES_CATALOG_NAVIGATION_LABEL = 'Модули';

/** Значок пункта меню каталога модулей. */
export const VTTG_MODULES_CATALOG_ICON = 'tabler:puzzle';

/** Страница частых вопросов: адрес, заголовок (он же пункт меню) и подзаголовок. */
export const VTTG_FAQ_PAGE = {
  path: '/vttg/faq',
  title: 'Частые вопросы',
  subtitle: 'Virtual TTG Club',
} as const;

/** Значок пункта меню частых вопросов. */
export const VTTG_FAQ_ICON = 'tabler:help-circle';
