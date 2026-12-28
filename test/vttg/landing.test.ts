import type { VttgBuild, VttgBuildId } from '#shared/types';

import { describe, expect, it } from 'vitest';

import {
  detectVttgBuildId,
  findVttgDetectedBuildRow,
  getVttgBuildGroupRows,
  getVttgDownloadPanel,
  VTTG_DOWNLOAD_REQUIREMENTS_LINK,
  VTTG_DOWNLOAD_TEXT,
  VTTG_FAQ_GROUPS,
  VTTG_FAQ_PAGE,
  VTTG_RESOURCES,
} from '~vttg/model';

const WINDOWS_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';

const MAC_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.4 Safari/605.1.15';

const LINUX_USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';

const LINUX_ARM_USER_AGENT =
  'Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';

const ANDROID_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';

const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1';

const BUILD_VERSION = '1.2.3';

const WINDOWS_BUILD: VttgBuild = {
  id: 'windows-x64',
  version: BUILD_VERSION,
  releaseDate: null,
  files: [
    {
      format: 'exe',
      fileName: 'VTTG-Setup.exe',
      downloadUrl: 'https://example.com/VTTG-Setup.exe',
      size: 1024 * 1024,
    },
  ],
};

const LINUX_BUILD: VttgBuild = {
  id: 'linux-x64',
  version: BUILD_VERSION,
  releaseDate: null,
  files: [
    {
      format: 'AppImage',
      fileName: 'VTTG.AppImage',
      downloadUrl: 'https://example.com/VTTG.AppImage',
      size: 1024 * 1024,
    },
    {
      format: 'deb',
      fileName: 'vttg.deb',
      downloadUrl: 'https://example.com/vttg.deb',
      size: 1024 * 1024,
    },
  ],
};

/**
 * Собирает группы блока загрузок из набора сборок канала обновлений.
 *
 * @param builds сборки, которые «нашлись» в канале.
 * @param detectedBuildId сборка под систему посетителя.
 */
function createBuildGroups(builds: VttgBuild[], detectedBuildId?: VttgBuildId) {
  return getVttgBuildGroupRows(
    new Map(builds.map((build) => [build.id, build])),
    false,
    detectedBuildId,
  );
}

describe('сборка под систему посетителя', () => {
  it('узнаёт Windows, macOS и Linux', () => {
    expect(detectVttgBuildId(WINDOWS_USER_AGENT)).toBe('windows-x64');
    expect(detectVttgBuildId(MAC_USER_AGENT)).toBe('mac-arm64');
    expect(detectVttgBuildId(LINUX_USER_AGENT)).toBe('linux-x64');
    expect(detectVttgBuildId(LINUX_ARM_USER_AGENT)).toBe('linux-arm64');
  });

  it('телефонам сборку не предлагает', () => {
    expect(detectVttgBuildId(ANDROID_USER_AGENT)).toBeUndefined();
    expect(detectVttgBuildId(IPHONE_USER_AGENT)).toBeUndefined();
  });

  it('неизвестной системе сборку не предлагает', () => {
    expect(detectVttgBuildId('')).toBeUndefined();
  });
});

describe('строки сборок', () => {
  it('сборки нет в канале — строка без кнопок и приглушена', () => {
    const buildRow = createBuildGroups([])
      .flatMap((buildGroup) => buildGroup.rows)
      .find((row) => row.id === WINDOWS_BUILD.id);

    expect(buildRow).toMatchObject({
      isComingSoon: true,
      isDimmed: true,
      summary: null,
      actions: [],
    });
  });

  it('у единственного файла кнопка зовёт скачать, вес — в подписи строки', () => {
    const buildRow = createBuildGroups([WINDOWS_BUILD])
      .flatMap((buildGroup) => buildGroup.rows)
      .find((row) => row.id === WINDOWS_BUILD.id);

    expect(buildRow?.isComingSoon).toBe(false);
    expect(buildRow?.summary).toContain(BUILD_VERSION);

    expect(buildRow?.actions).toEqual([
      {
        fileName: 'VTTG-Setup.exe',
        label: 'Скачать',
        size: '',
        downloadUrl: 'https://example.com/VTTG-Setup.exe',
        buildId: WINDOWS_BUILD.id,
        format: 'exe',
        version: BUILD_VERSION,
      },
    ]);
  });

  it('у нескольких файлов кнопки называют формат и вес', () => {
    const buildRow = createBuildGroups([LINUX_BUILD])
      .flatMap((buildGroup) => buildGroup.rows)
      .find((row) => row.id === LINUX_BUILD.id);

    expect(buildRow?.actions.map((action) => action.label)).toEqual([
      'AppImage',
      'Пакет DEB',
    ]);

    for (const action of buildRow?.actions ?? []) {
      expect(action.size).not.toBe('');
    }
  });

  it('помечает только сборку посетителя', () => {
    const buildGroups = createBuildGroups([WINDOWS_BUILD], WINDOWS_BUILD.id);

    const detectedRows = buildGroups
      .flatMap((buildGroup) => buildGroup.rows)
      .filter((row) => row.isDetected);

    expect(detectedRows.map((row) => row.id)).toEqual([WINDOWS_BUILD.id]);
    expect(findVttgDetectedBuildRow(buildGroups)?.id).toBe(WINDOWS_BUILD.id);
    expect(findVttgDetectedBuildRow(createBuildGroups([]))).toBeUndefined();
  });
});

describe('панель над списком сборок', () => {
  it('готовую сборку посетителя предлагает скачать', () => {
    const detectedRow = findVttgDetectedBuildRow(
      createBuildGroups([WINDOWS_BUILD], WINDOWS_BUILD.id),
    );

    const panel = getVttgDownloadPanel(detectedRow);

    expect(panel.title).toBe(
      `${VTTG_DOWNLOAD_TEXT.recommendedTitlePrefix} ${detectedRow?.name}`,
    );

    expect(panel.description).toBe(detectedRow?.summary);
    expect(panel.hasActions).toBe(true);
    expect(panel.actions).toHaveLength(1);
    expect(panel.hasDemoLink).toBe(false);
  });

  it('пока сборки посетителя нет — зовёт в демо', () => {
    const panel = getVttgDownloadPanel(
      findVttgDetectedBuildRow(createBuildGroups([], WINDOWS_BUILD.id)),
    );

    expect(panel.description).toBe(VTTG_DOWNLOAD_TEXT.comingSoonDescription);
    expect(panel.hasActions).toBe(false);
    expect(panel.hasDemoLink).toBe(true);
  });

  it('система не определена — зовёт выбрать сборку в списке', () => {
    expect(getVttgDownloadPanel(undefined)).toEqual({
      title: VTTG_DOWNLOAD_TEXT.unknownTitle,
      icon: VTTG_DOWNLOAD_TEXT.unknownIcon,
      description: VTTG_DOWNLOAD_TEXT.unknownDescription,
      actions: [],
      hasActions: false,
      hasDemoLink: false,
    });
  });
});

describe('ссылки лендинга', () => {
  it('ссылка на системные требования ведёт на существующий вопрос', () => {
    const faqAnchors = VTTG_FAQ_GROUPS.flatMap((faqGroup) =>
      faqGroup.entries.map((entry) => `${VTTG_FAQ_PAGE.path}#${entry.value}`),
    );

    expect(faqAnchors).toContain(VTTG_DOWNLOAD_REQUIREMENTS_LINK.to);
  });

  it('у страницы раздела есть адрес, у документации — только отметка', () => {
    for (const resource of VTTG_RESOURCES) {
      expect(Boolean(resource.to)).toBe(!resource.isDocs);
    }
  });
});
