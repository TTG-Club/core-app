import type {
  AdminVttgAppDownloads,
  AdminVttgDownloadPeriod,
  AdminVttgDownloadPeriodTile,
  AdminVttgDownloadRow,
  AdminVttgDownloadsResponse,
} from './types';

import { formatCounter, formatPreferencePeriod } from '~admin/online/model';
import { formatVttgBuildFileName } from '~vttg/model';

import {
  ADMIN_VTTG_DOWNLOADS_APP,
  ADMIN_VTTG_DOWNLOADS_PEOPLE_HINT,
  ADMIN_VTTG_DOWNLOADS_PEOPLE_LABEL,
  ADMIN_VTTG_DOWNLOADS_PLACEHOLDER_PERIODS,
  ADMIN_VTTG_DOWNLOADS_VERSION_PREFIX,
} from './constants';

/**
 * Скачивания VTTG из ответа или `null`, если приложения в нём нет.
 */
export function findVttgDownloads(
  response: AdminVttgDownloadsResponse | null,
): AdminVttgAppDownloads | null {
  return (
    response?.apps.find(({ app }) => app === ADMIN_VTTG_DOWNLOADS_APP) ?? null
  );
}

/**
 * Плитка периода. Без данных — прочерки: числа не выдумываем.
 */
function createPeriodTile(
  days: number,
  period: AdminVttgDownloadPeriod | null,
): AdminVttgDownloadPeriodTile {
  return {
    days,
    figures: [
      {
        hint: ADMIN_VTTG_DOWNLOADS_PEOPLE_HINT,
        label: ADMIN_VTTG_DOWNLOADS_PEOPLE_LABEL,
        value: formatCounter(period?.people),
      },
    ],
    label: formatPreferencePeriod(days),
    value: formatCounter(period?.downloads),
  };
}

/**
 * Плитки периодов. Пока ответа нет, держим каркас из периодов по умолчанию,
 * чтобы панель не прыгала по высоте.
 */
export function createVttgDownloadPeriodTiles(
  downloads: AdminVttgAppDownloads | null,
): AdminVttgDownloadPeriodTile[] {
  if (!downloads?.periods.length) {
    return ADMIN_VTTG_DOWNLOADS_PLACEHOLDER_PERIODS.map((days) =>
      createPeriodTile(days, null),
    );
  }

  return downloads.periods.map((period) =>
    createPeriodTile(period.days, period),
  );
}

/**
 * Строки «по сборкам»: «Windows · Установщик — 120». Порядок задаёт сервис —
 * самые скачиваемые сначала.
 */
export function createVttgDownloadFileRows(
  downloads: AdminVttgAppDownloads | null,
): AdminVttgDownloadRow[] {
  return (downloads?.files ?? []).map((file) => ({
    key: `${file.build}:${file.format}`,
    label: formatVttgBuildFileName(file.build, file.format),
    value: formatCounter(file.total),
  }));
}

/**
 * Строки «по версиям»: новые сначала, как отдаёт сервис.
 */
export function createVttgDownloadVersionRows(
  downloads: AdminVttgAppDownloads | null,
): AdminVttgDownloadRow[] {
  return (downloads?.versions ?? []).map((version) => ({
    key: version.version,
    label: `${ADMIN_VTTG_DOWNLOADS_VERSION_PREFIX} ${version.version}`,
    value: formatCounter(version.total),
  }));
}
