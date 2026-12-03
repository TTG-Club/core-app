import { LINK_PREVIEW_ALLOWED_PATHS, LINK_PREVIEW_USER_AGENTS } from '../model';

/**
 * Дописывает в начало robots.txt группу для роботов карточек ссылок
 * (ВКонтакте, Telegram). У робота со своей группой правила `*` не действуют,
 * поэтому всё, кроме записей и их обложек, закрываем явно.
 */
export function addLinkPreviewRobots(robotsTxt: string): string {
  const group = [
    ...LINK_PREVIEW_USER_AGENTS.map((agent) => `User-agent: ${agent}`),
    ...LINK_PREVIEW_ALLOWED_PATHS.map((path) => `Allow: ${path}`),
    'Disallow: /',
  ].join('\n');

  return `${group}\n\n${robotsTxt}`;
}
