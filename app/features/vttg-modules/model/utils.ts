import type {
  CatalogFilter,
  CatalogModule,
  ModuleSubmission,
  SubmissionLink,
  SubmissionRequest,
  SubmissionStatus,
} from './types';

import {
  ALLOWED_ICON_PREFIXES,
  APPROVABLE_STATUSES,
  CARD_DOWNLOAD_ICON,
  CARD_DOWNLOAD_LABEL,
  CARD_MANIFEST_ICON,
  CARD_MANIFEST_LABEL,
  CARD_REPOSITORY_ICON,
  CARD_REPOSITORY_LABEL,
  CARD_VERSION_PREFIX,
  CATALOG_AUTHOR_PREFIX,
  CATALOG_COUNT_OF_LABEL,
  CATALOG_COUNT_PREFIX,
  CATALOG_SORT_LOCALE,
  CATALOG_STATUS,
  CLOSED_STATUSES,
  DEFAULT_MODULE_ICON,
  EDITABLE_STATUSES,
  MODERATION_AUTHOR_PREFIX,
  REJECTABLE_STATUSES,
} from './constants';

/**
 * Можно ли исправить заявку и отправить её заново.
 * @param status Текущий статус заявки.
 */
export function isSubmissionEditable(status: SubmissionStatus): boolean {
  return EDITABLE_STATUSES.includes(status);
}

/**
 * Закрыта ли заявка: отозвана автором или заменена новой одобренной.
 * @param status Текущий статус заявки.
 */
export function isSubmissionClosed(status: SubmissionStatus): boolean {
  return CLOSED_STATUSES.includes(status);
}

/**
 * Может ли модератор одобрить заявку.
 * @param status Текущий статус заявки.
 */
export function canApproveSubmission(status: SubmissionStatus): boolean {
  return APPROVABLE_STATUSES.includes(status);
}

/**
 * Может ли модератор отклонить заявку или снять модуль из каталога.
 * @param status Текущий статус заявки.
 */
export function canRejectSubmission(status: SubmissionStatus): boolean {
  return REJECTABLE_STATUSES.includes(status);
}

/**
 * Стоит ли модуль в каталоге VTTG: тогда отклонение снимает его оттуда.
 * @param status Текущий статус заявки.
 */
export function isSubmissionInCatalog(status: SubmissionStatus): boolean {
  return status === CATALOG_STATUS;
}

/**
 * Поля формы заявки: у правки — ссылка заявки, у новой заявки — пусто.
 * @param submission Заявка для правки; `null` — новая заявка.
 */
export function createSubmissionForm(
  submission: ModuleSubmission | null,
): SubmissionRequest {
  return {
    manifestUrl: submission?.manifestUrl ?? '',
  };
}

/**
 * Ссылки модуля наружу: репозиторий, манифест и архив.
 * @param repositoryUrl Адрес репозитория.
 * @param manifestUrl Адрес `module.json`.
 * @param downloadUrl Адрес архива модуля.
 */
function createModuleLinks(
  repositoryUrl: string,
  manifestUrl: string,
  downloadUrl: string,
): Array<SubmissionLink> {
  return [
    {
      label: CARD_REPOSITORY_LABEL,
      to: repositoryUrl,
      icon: CARD_REPOSITORY_ICON,
    },
    {
      label: CARD_MANIFEST_LABEL,
      to: manifestUrl,
      icon: CARD_MANIFEST_ICON,
    },
    {
      label: CARD_DOWNLOAD_LABEL,
      to: downloadUrl,
      icon: CARD_DOWNLOAD_ICON,
    },
  ];
}

/**
 * Ссылки заявки: репозиторий, манифест и архив модуля.
 * @param submission Заявка.
 */
export function getSubmissionLinks(
  submission: ModuleSubmission,
): Array<SubmissionLink> {
  return createModuleLinks(
    submission.repositoryUrl,
    submission.manifestUrl,
    submission.module.downloadUrl,
  );
}

/**
 * Ссылки модуля каталога: репозиторий, манифест и архив.
 * @param module Модуль каталога.
 */
export function getCatalogModuleLinks(
  module: CatalogModule,
): Array<SubmissionLink> {
  return createModuleLinks(
    module.repositoryUrl,
    module.manifestUrl,
    module.downloadUrl,
  );
}

/**
 * Подпись автора модуля каталога; без автора — `null`, строку не показываем.
 * @param module Модуль каталога.
 */
export function getCatalogModuleAuthorLabel(
  module: CatalogModule,
): string | null {
  return module.author ? `${CATALOG_AUTHOR_PREFIX}: ${module.author}` : null;
}

/**
 * Счётчик над списком каталога: «Модулей: 3» или при поиске «Модулей: 1 из 3».
 * @param visibleCount Сколько модулей показано.
 * @param totalCount Сколько модулей в каталоге.
 */
export function getCatalogCountLabel(
  visibleCount: number,
  totalCount: number,
): string {
  return visibleCount === totalCount
    ? `${CATALOG_COUNT_PREFIX}: ${totalCount}`
    : `${CATALOG_COUNT_PREFIX}: ${visibleCount} ${CATALOG_COUNT_OF_LABEL} ${totalCount}`;
}

/**
 * Подходит ли модуль под строку поиска: ищем в названии, описании, авторе и
 * идентификаторе без учёта регистра.
 * @param module Модуль каталога.
 * @param needle Строка поиска в нижнем регистре; пустая — подходит любой.
 */
function matchesCatalogQuery(module: CatalogModule, needle: string): boolean {
  if (!needle) {
    return true;
  }

  return [module.name, module.description, module.author ?? '', module.id].some(
    (text) => text.toLocaleLowerCase(CATALOG_SORT_LOCALE).includes(needle),
  );
}

/**
 * Подходит ли модуль выбранным системам. Универсальный модуль (без систем)
 * подходит любой — так же отбирает и сам реестр.
 * @param module Модуль каталога.
 * @param systemIds Выбранные системы; пустой список — любые.
 */
function matchesCatalogSystems(
  module: CatalogModule,
  systemIds: ReadonlyArray<string>,
): boolean {
  return (
    systemIds.length === 0
    || module.systemIds.length === 0
    || module.systemIds.some((systemId) => systemIds.includes(systemId))
  );
}

/**
 * Сравнивает модули для выбранного порядка: по названию или сначала
 * недавно обновлённые (даты ISO сравниваются как строки).
 * @param first Первый модуль.
 * @param second Второй модуль.
 * @param sortOrder Порядок каталога.
 */
function compareCatalogModules(
  first: CatalogModule,
  second: CatalogModule,
  sortOrder: CatalogFilter['sortOrder'],
): number {
  if (sortOrder === 'updated') {
    return second.updatedAt.localeCompare(first.updatedAt);
  }

  return first.name.localeCompare(second.name, CATALOG_SORT_LOCALE);
}

/**
 * Отбирает модули каталога по поиску и системам и раскладывает в выбранном
 * порядке. Исходный список не меняется.
 * @param modules Модули каталога.
 * @param filter Поиск, системы и порядок.
 */
export function filterCatalogModules(
  modules: ReadonlyArray<CatalogModule>,
  filter: CatalogFilter,
): Array<CatalogModule> {
  const needle = filter.query.trim().toLocaleLowerCase(CATALOG_SORT_LOCALE);

  return modules
    .filter(
      (module) =>
        matchesCatalogQuery(module, needle)
        && matchesCatalogSystems(module, filter.systemIds),
    )
    .sort((first, second) =>
      compareCatalogModules(first, second, filter.sortOrder),
    );
}

/**
 * Идентификатор модуля с версией одной строкой: `map-import v1.0.0`.
 * @param submission Заявка.
 */
export function getModuleVersionLabel(submission: ModuleSubmission): string {
  return `${submission.module.id} ${CARD_VERSION_PREFIX}${submission.module.version}`;
}

/**
 * Подпись автора заявки; без имени показываем его идентификатор.
 * @param submission Заявка.
 */
export function getSubmissionAuthorLabel(submission: ModuleSubmission): string {
  return `${MODERATION_AUTHOR_PREFIX}: ${submission.authorName ?? submission.authorId}`;
}

/**
 * Значок модуля для карточки. Значок пишет автор в манифесте, а сайт
 * показывает только коллекции `tabler` и `ttg` — остальное заменяется общим.
 * @param icon Значок из манифеста.
 */
export function getModuleIcon(icon: string | null): string {
  if (icon && ALLOWED_ICON_PREFIXES.some((prefix) => icon.startsWith(prefix))) {
    return icon;
  }

  return DEFAULT_MODULE_ICON;
}

/**
 * Форматирует манифест для показа модератору.
 * @param manifest Манифест модуля как пришёл из репозитория.
 */
export function formatManifest(manifest: string): string {
  try {
    return JSON.stringify(JSON.parse(manifest), null, 2);
  } catch {
    return manifest;
  }
}
