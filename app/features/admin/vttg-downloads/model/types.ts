import type { AdminStatFigure } from '~admin/dashboard/model';

export interface AdminVttgDownloadFile {
  build: string;
  format: string;
  total: number;
}

export interface AdminVttgDownloadVersion {
  version: string;
  total: number;
}

export interface AdminVttgDownloadPeriod {
  /** За сколько последних суток, включая сегодня. */
  days: number;
  downloads: number;
  /** Сколько разных людей скачивали. */
  people: number;
}

export interface AdminVttgAppDownloads {
  app: string;
  /** Скачиваний за всё время учёта. */
  total: number;
  files: AdminVttgDownloadFile[];
  versions: AdminVttgDownloadVersion[];
  periods: AdminVttgDownloadPeriod[];
}

export interface AdminVttgDownloadsResponse {
  apps: AdminVttgAppDownloads[];
}

/** Плитка периода: подпись, число скачиваний и расшифровка. */
export interface AdminVttgDownloadPeriodTile {
  days: number;
  label: string;
  value: string;
  figures: AdminStatFigure[];
}

/** Строка списка «по сборкам» или «по версиям». */
export interface AdminVttgDownloadRow {
  key: string;
  label: string;
  value: string;
}
