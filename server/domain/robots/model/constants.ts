/**
 * Роботы, которые строят карточку ссылки в посте (заголовок и картинку):
 * ВКонтакте (`vkShare`) и Telegram (`TelegramBot`). Сайт закрыт от индексации
 * (`Disallow: /` для всех), а робот, соблюдающий robots.txt, тогда не читает
 * ни страницу, ни обложку — и пост новости остаётся без картинки.
 */
export const LINK_PREVIEW_USER_AGENTS = ['vkShare', 'TelegramBot'] as const;

/**
 * Что этим роботам можно читать: страницы записей и их обложки в JPEG
 * (`og:image` и превью поста в Telegram, отдаёт core-api). Остальное закрыто,
 * как и для всех.
 */
export const LINK_PREVIEW_ALLOWED_PATHS = [
  '/articles/',
  '/api/v2/articles/*/cover',
] as const;
