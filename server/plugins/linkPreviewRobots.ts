import { addLinkPreviewRobots } from '#server/domain/robots';

/**
 * Пускает роботов ВКонтакте и Telegram к записям, пока сайт закрыт от индексации:
 * без этого они не строят карточку ссылки, и пост новости уходит без обложки.
 * Поисковикам сайт по-прежнему закрыт.
 */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('robots:robots-txt', (context) => {
    context.robotsTxt = addLinkPreviewRobots(context.robotsTxt);
  });
});
