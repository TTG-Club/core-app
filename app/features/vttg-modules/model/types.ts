import type { CATALOG_SORT_ORDERS, SUBMISSION_STATUSES } from './constants';

/** Статус заявки на модуль. */
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

/** Игровая система из справочника реестра. */
export interface VttgGameSystem {
  id: string;
  name: string;
}

/** Снимок `module.json` в заявке. */
export interface SubmissionModuleInfo {
  id: string;
  name: string;
  version: string;
  author: string | null;
  icon: string | null;
  downloadUrl: string;
  /** Манифест как пришёл из репозитория. */
  manifest: string;
  syncedAt: string;
}

/** Решение модератора. */
export interface SubmissionModeration {
  moderatorId: string | null;
  comment: string | null;
  reviewedAt: string;
}

/** Заявка на включение модуля в каталог. */
export interface ModuleSubmission {
  id: string;
  status: SubmissionStatus;
  authorId: string;
  authorName: string | null;
  repositoryUrl: string;
  manifestUrl: string;
  /** Описание из манифеста модуля. */
  description: string;
  /** Системы из манифеста модуля; пустой список — модуль универсальный. */
  systemIds: Array<string>;
  module: SubmissionModuleInfo;
  moderation: SubmissionModeration | null;
  /** Ссылки зафиксированы первым одобрением: сменить их можно только новой заявкой. */
  linksLocked: boolean;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Данные формы заявки — одна ссылка. Репозиторий сервис берёт из неё, а
 * описание и игровые системы — из `description` и `compatibleSystems`
 * самого манифеста.
 */
export interface SubmissionRequest {
  manifestUrl: string;
}

/** Ссылка заявки наружу: репозиторий, манифест или архив. */
export interface SubmissionLink {
  label: string;
  to: string;
  icon: string;
}

/** Страница очереди модерации. */
export interface SubmissionsPage {
  content: Array<ModuleSubmission>;
  totalElements: number;
}

/** Порядок модулей в каталоге. */
export type CatalogSortOrder = (typeof CATALOG_SORT_ORDERS)[number];

/** Что выбрал посетитель над списком каталога. */
export interface CatalogFilter {
  /** Строка поиска; пустая — без отбора по тексту. */
  query: string;
  /** Игровые системы; пустой список — любые. */
  systemIds: ReadonlyArray<string>;
  sortOrder: CatalogSortOrder;
}

/** Одобренный модуль в каталоге VTTG — его видят все посетители. */
export interface CatalogModule {
  /** Идентификатор из `module.json`. */
  id: string;
  name: string;
  version: string;
  description: string;
  /** Автор из манифеста, а без него — имя подавшего заявку. */
  author: string | null;
  icon: string | null;
  /** Пустой список — модуль подходит любому миру. */
  systemIds: Array<string>;
  repositoryUrl: string;
  manifestUrl: string;
  downloadUrl: string;
  approvedAt: string | null;
  updatedAt: string;
}
