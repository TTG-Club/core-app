import { describe, expect, it } from 'vitest';

import { ADMIN_DASHBOARD_EMPTY_VALUE } from '~admin/dashboard/model';
import {
  ADMIN_VTTG_DOWNLOADS_PLACEHOLDER_PERIODS,
  createVttgDownloadFileRows,
  createVttgDownloadPeriodTiles,
  createVttgDownloadVersionRows,
  findVttgDownloads,
  parseAdminVttgDownloads,
} from '~admin/vttg-downloads/model';

const response = parseAdminVttgDownloads({
  apps: [
    {
      app: 'vttg',
      total: 12,
      files: [
        { build: 'windows-x64', format: 'exe', total: 9 },
        { build: 'linux-x64', format: 'deb', total: 3 },
      ],
      versions: [{ version: '1.0.13', total: 12 }],
      periods: [
        { days: 1, downloads: 2, people: 1 },
        { days: 7, downloads: 12, people: 8 },
      ],
    },
  ],
});

describe('скачивания VTTG в админке', () => {
  it('ответ без обязательного поля не проходит проверку', () => {
    expect(() =>
      parseAdminVttgDownloads({ apps: [{ app: 'vttg' }] }),
    ).toThrow();
  });

  it('плитки периодов берут скачивания и людей из ответа', () => {
    const tiles = createVttgDownloadPeriodTiles(findVttgDownloads(response));

    expect(tiles.map((tile) => [tile.label, tile.value])).toEqual([
      ['Сегодня', '2'],
      ['7 дней', '12'],
    ]);

    expect(tiles[1]?.figures[0]?.value).toBe('8');
  });

  it('без ответа остаётся каркас периодов с прочерками', () => {
    const tiles = createVttgDownloadPeriodTiles(findVttgDownloads(null));

    expect(tiles.map((tile) => tile.days)).toEqual(
      ADMIN_VTTG_DOWNLOADS_PLACEHOLDER_PERIODS,
    );

    expect(
      tiles.every((tile) => tile.value === ADMIN_DASHBOARD_EMPTY_VALUE),
    ).toBe(true);
  });

  it('строки сборок подписаны названием платформы и формата', () => {
    expect(
      createVttgDownloadFileRows(findVttgDownloads(response)).map(
        (row) => row.label,
      ),
    ).toEqual(['Windows · Установщик', 'Linux x64 · Пакет DEB']);
  });

  it('строки версий подписаны словом «Версия»', () => {
    expect(createVttgDownloadVersionRows(findVttgDownloads(response))).toEqual([
      { key: '1.0.13', label: 'Версия 1.0.13', value: '12' },
    ]);
  });
});
