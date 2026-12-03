import type {
  SystemCompatibility,
  SystemSubmission,
  SystemSubmissionLink,
  SystemSubmissionRequest,
  SystemSubmissionStatus,
} from './types';

import {
  SYSTEM_APPROVABLE_STATUSES,
  SYSTEM_CATALOG_STATUS,
  SYSTEM_CLOSED_STATUSES,
  SYSTEM_COMPATIBILITY_ANY,
  SYSTEM_COMPATIBILITY_MAXIMUM_PREFIX,
  SYSTEM_COMPATIBILITY_MINIMUM_PREFIX,
  SYSTEM_COMPATIBILITY_PREFIX,
  SYSTEM_COMPATIBILITY_SEPARATOR,
  SYSTEM_COMPATIBILITY_VERIFIED_PREFIX,
  SYSTEM_DOWNLOAD_ICON,
  SYSTEM_DOWNLOAD_LABEL,
  SYSTEM_EDITABLE_STATUSES,
  SYSTEM_MANIFEST_AUTHOR_PREFIX,
  SYSTEM_MANIFEST_ICON,
  SYSTEM_MANIFEST_LABEL,
  SYSTEM_REJECTABLE_STATUSES,
  SYSTEM_REPOSITORY_ICON,
  SYSTEM_REPOSITORY_LABEL,
  SYSTEM_SUBMITTER_PREFIX,
  SYSTEM_VERSION_PREFIX,
} from './constants';

/**
 * Можно ли исправить заявку и отправить её заново.
 * @param status Текущий статус заявки.
 */
export function isSystemSubmissionEditable(
  status: SystemSubmissionStatus,
): boolean {
  return SYSTEM_EDITABLE_STATUSES.includes(status);
}

/**
 * Закрыта ли заявка: отозвана или заменена новой одобренной.
 * @param status Текущий статус заявки.
 */
export function isSystemSubmissionClosed(
  status: SystemSubmissionStatus,
): boolean {
  return SYSTEM_CLOSED_STATUSES.includes(status);
}

/**
 * Можно ли одобрить заявку.
 * @param status Текущий статус заявки.
 */
export function canApproveSystemSubmission(
  status: SystemSubmissionStatus,
): boolean {
  return SYSTEM_APPROVABLE_STATUSES.includes(status);
}

/**
 * Можно ли отклонить заявку или снять систему из каталога.
 * @param status Текущий статус заявки.
 */
export function canRejectSystemSubmission(
  status: SystemSubmissionStatus,
): boolean {
  return SYSTEM_REJECTABLE_STATUSES.includes(status);
}

/**
 * Стоит ли система в каталоге VTTG: тогда отклонение снимает её оттуда.
 * @param status Текущий статус заявки.
 */
export function isSystemInCatalog(status: SystemSubmissionStatus): boolean {
  return status === SYSTEM_CATALOG_STATUS;
}

/**
 * Поля формы заявки: у правки — данные заявки, у новой заявки — пусто.
 * @param submission Заявка для правки; `null` — новая заявка.
 */
export function createSystemSubmissionForm(
  submission: SystemSubmission | null,
): SystemSubmissionRequest {
  return {
    manifestUrl: submission?.manifestUrl ?? '',
    description: submission?.description ?? '',
  };
}

/**
 * Описание для каталога: из заявки, а без него — из манифеста.
 * @param submission Заявка.
 */
export function getSystemCatalogDescription(
  submission: SystemSubmission,
): string {
  return submission.description ?? submission.system.description ?? '';
}

/**
 * Ссылки заявки: репозиторий, манифест и архив системы.
 * @param submission Заявка.
 */
export function getSystemSubmissionLinks(
  submission: SystemSubmission,
): Array<SystemSubmissionLink> {
  return [
    {
      label: SYSTEM_REPOSITORY_LABEL,
      to: submission.repositoryUrl,
      icon: SYSTEM_REPOSITORY_ICON,
    },
    {
      label: SYSTEM_MANIFEST_LABEL,
      to: submission.manifestUrl,
      icon: SYSTEM_MANIFEST_ICON,
    },
    {
      label: SYSTEM_DOWNLOAD_LABEL,
      to: submission.system.downloadUrl,
      icon: SYSTEM_DOWNLOAD_ICON,
    },
  ];
}

/**
 * Идентификатор системы с версией одной строкой: `dnd5e v1.2.0`.
 * @param submission Заявка.
 */
export function getSystemVersionLabel(submission: SystemSubmission): string {
  return `${submission.system.id} ${SYSTEM_VERSION_PREFIX}${submission.system.version}`;
}

/**
 * Кто подал заявку; без имени показываем идентификатор.
 * @param submission Заявка.
 */
export function getSystemSubmitterLabel(submission: SystemSubmission): string {
  return `${SYSTEM_SUBMITTER_PREFIX}: ${submission.authorName ?? submission.authorId}`;
}

/**
 * Версии VTTG, с которыми работает система: «Версии VTTG: от 0.9.602, до 1.0.0».
 * @param compatibility Совместимость из манифеста.
 */
export function getSystemCompatibilityLabel(
  compatibility: SystemCompatibility,
): string {
  const parts = [
    compatibility.minimum
      ? `${SYSTEM_COMPATIBILITY_MINIMUM_PREFIX} ${compatibility.minimum}`
      : null,
    compatibility.maximum
      ? `${SYSTEM_COMPATIBILITY_MAXIMUM_PREFIX} ${compatibility.maximum}`
      : null,
    compatibility.verified
      ? `${SYSTEM_COMPATIBILITY_VERIFIED_PREFIX} ${compatibility.verified}`
      : null,
  ].filter((part): part is string => part !== null);

  const range =
    parts.length > 0
      ? parts.join(SYSTEM_COMPATIBILITY_SEPARATOR)
      : SYSTEM_COMPATIBILITY_ANY;

  return `${SYSTEM_COMPATIBILITY_PREFIX}: ${range}`;
}

/**
 * Автор системы из манифеста; без автора подписи нет.
 * @param submission Заявка.
 */
export function getSystemManifestAuthorLabel(
  submission: SystemSubmission,
): string | null {
  return submission.system.author
    ? `${SYSTEM_MANIFEST_AUTHOR_PREFIX}: ${submission.system.author}`
    : null;
}
