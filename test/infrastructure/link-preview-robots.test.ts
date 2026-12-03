import { describe, expect, it } from 'vitest';

import { addLinkPreviewRobots } from '#server/domain/robots/utils/linkPreviewRobots';

describe('addLinkPreviewRobots', () => {
  const closedSite = 'User-agent: *\nDisallow: /\n';

  it('пускает роботов ВК и Telegram к записям и их обложкам', () => {
    expect(addLinkPreviewRobots(closedSite)).toBe(
      `User-agent: vkShare\n`
        + `User-agent: TelegramBot\n`
        + `Allow: /articles/\n`
        + `Allow: /api/v2/articles/*/cover\n`
        + `Disallow: /\n`
        + `\n${closedSite}`,
    );
  });

  it('не трогает правила для остальных роботов', () => {
    expect(addLinkPreviewRobots(closedSite).endsWith(closedSite)).toBe(true);
  });
});
