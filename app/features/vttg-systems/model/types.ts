import type { SYSTEM_SUBMISSION_STATUSES } from './constants';

/** Статус заявки на игровую систему. */
export type SystemSubmissionStatus =
  (typeof SYSTEM_SUBMISSION_STATUSES)[number];

/** Версии VTTG, с которыми работает система; любая граница может отсутствовать. */
export interface SystemCompatibility {
  minimum: string | null;
  verified: string | null;
  maximum: string | null;
}

/** Снимок `system.json` в заявке. */
export interface SubmissionSystemInfo {
  id: string;
  name: string;
  version: string;
  author: string | null;
  /** Описание из манифеста. */
  description: string | null;
  compatibility: SystemCompatibility;
  downloadUrl: string;
  /** Манифест как пришёл из репозитория. */
  manifest: string;
  syncedAt: string;
}

/** Решение по заявке. */
export interface SystemSubmissionModeration {
  moderatorId: string | null;
  comment: string | null;
  reviewedAt: string;
}

/** Заявка на включение игровой системы в каталог VTTG. */
export interface SystemSubmission {
  id: string;
  status: SystemSubmissionStatus;
  authorId: string;
  authorName: string | null;
  repositoryUrl: string;
  manifestUrl: string;
  /** Описание из заявки; без него каталог берёт описание из манифеста. */
  description: string | null;
  system: SubmissionSystemInfo;
  moderation: SystemSubmissionModeration | null;
  /** Ссылки зафиксированы первым одобрением: сменить их можно только новой заявкой. */
  linksLocked: boolean;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Данные формы заявки. Репозиторий сервис берёт из ссылки на манифест, а
 * описание необязательно: без него в каталог идёт `description` манифеста.
 */
export interface SystemSubmissionRequest {
  manifestUrl: string;
  description: string;
}

/** Ссылка заявки наружу: репозиторий, манифест или архив. */
export interface SystemSubmissionLink {
  label: string;
  to: string;
  icon: string;
}

/** Страница списка заявок. */
export interface SystemSubmissionsPage {
  content: Array<SystemSubmission>;
  totalElements: number;
}
