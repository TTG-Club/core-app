import { VK_SHARE_ALLOWED_PATHS, VK_SHARE_USER_AGENT } from '../model';

/**
 * Дописывает в начало robots.txt группу для робота карточек ссылок ВКонтакте.
 * У робота со своей группой правила `*` не действуют, поэтому всё, кроме
 * записей и их обложек, закрываем явно.
 */
export function addLinkPreviewRobots(robotsTxt: string): string {
  const group = [
    `User-agent: ${VK_SHARE_USER_AGENT}`,
    ...VK_SHARE_ALLOWED_PATHS.map((path) => `Allow: ${path}`),
    'Disallow: /',
  ].join('\n');

  return `${group}\n\n${robotsTxt}`;
}
