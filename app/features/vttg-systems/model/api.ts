import type {
  SystemSubmission,
  SystemSubmissionRequest,
  SystemSubmissionsPage,
  SystemSubmissionStatus,
} from './types';

import {
  SYSTEM_APPROVE_PATH_SUFFIX,
  SYSTEM_REFRESH_MANIFEST_PATH_SUFFIX,
  SYSTEM_REJECT_PATH_SUFFIX,
  VTTG_SYSTEMS_MODERATION_API_PATH,
  VTTG_SYSTEMS_SUBMISSIONS_API_PATH,
} from './constants';
import {
  parseSystemSubmission,
  parseSystemSubmissionsPage,
  prepareSystemSubmissionRequest,
  systemCommentSchema,
} from './schemas';

type Fetcher = ReturnType<typeof useRequestFetch>;

/**
 * Путь заявки автора.
 * @param submissionId Идентификатор заявки.
 */
function submissionPath(submissionId: string): string {
  return `${VTTG_SYSTEMS_SUBMISSIONS_API_PATH}/${encodeURIComponent(submissionId)}`;
}

/**
 * Путь решения по заявке.
 * @param submissionId Идентификатор заявки.
 * @param action Хвост пути действия.
 */
function moderationActionPath(submissionId: string, action: string): string {
  return `${VTTG_SYSTEMS_MODERATION_API_PATH}/${encodeURIComponent(submissionId)}/${action}`;
}

/**
 * Загружает страницу заявок, старые сверху.
 * @param statuses Статусы заявок; пустой список — все заявки.
 * @param page Номер страницы, считая с нуля.
 * @param size Размер страницы.
 * @param fetcher Функция запроса; на сервере — с cookie текущего запроса.
 */
export async function fetchSystemSubmissions(
  statuses: ReadonlyArray<SystemSubmissionStatus>,
  page: number,
  size: number,
  fetcher: Fetcher = $fetch,
): Promise<SystemSubmissionsPage> {
  const response = await fetcher(VTTG_SYSTEMS_MODERATION_API_PATH, {
    // Сервис понимает статусы через запятую; без параметра отдаёт все.
    query: {
      status: statuses.length > 0 ? statuses.join(',') : undefined,
      page,
      size,
    },
    retry: 0,
  });

  return parseSystemSubmissionsPage(response);
}

/**
 * Подаёт заявку. Сервис сразу скачивает и проверяет `system.json`, поэтому
 * отказ может прийти из-за манифеста — его текст лежит в ответе.
 * @param request Данные формы.
 */
export async function createSystemSubmission(
  request: SystemSubmissionRequest,
): Promise<SystemSubmission> {
  const response = await $fetch(VTTG_SYSTEMS_SUBMISSIONS_API_PATH, {
    method: 'POST',
    body: prepareSystemSubmissionRequest(request),
    retry: 0,
  });

  return parseSystemSubmission(response);
}

/**
 * Исправляет заявку и отправляет её на повторное рассмотрение.
 * @param submissionId Идентификатор заявки.
 * @param request Данные формы.
 */
export async function resubmitSystemSubmission(
  submissionId: string,
  request: SystemSubmissionRequest,
): Promise<SystemSubmission> {
  const response = await $fetch(submissionPath(submissionId), {
    method: 'PUT',
    body: prepareSystemSubmissionRequest(request),
    retry: 0,
  });

  return parseSystemSubmission(response);
}

/**
 * Перечитывает `system.json`: новая версия и архив без повторной модерации.
 * @param submissionId Идентификатор заявки.
 */
export async function refreshSystemManifest(
  submissionId: string,
): Promise<SystemSubmission> {
  const response = await $fetch(
    `${submissionPath(submissionId)}/${SYSTEM_REFRESH_MANIFEST_PATH_SUFFIX}`,
    { method: 'POST', retry: 0 },
  );

  return parseSystemSubmission(response);
}

/**
 * Отзывает заявку; одобренная система пропадает из каталога.
 * @param submissionId Идентификатор заявки.
 */
export async function withdrawSystemSubmission(
  submissionId: string,
): Promise<void> {
  await $fetch(submissionPath(submissionId), { method: 'DELETE', retry: 0 });
}

/**
 * Одобряет заявку — система появляется в каталоге VTTG.
 * @param submissionId Идентификатор заявки.
 */
export async function approveSystemSubmission(
  submissionId: string,
): Promise<SystemSubmission> {
  const response = await $fetch(
    moderationActionPath(submissionId, SYSTEM_APPROVE_PATH_SUFFIX),
    { method: 'POST', body: { comment: null }, retry: 0 },
  );

  return parseSystemSubmission(response);
}

/**
 * Отклоняет заявку или снимает одобренную систему из каталога.
 * @param submissionId Идентификатор заявки.
 * @param comment Причина — её увидит автор заявки.
 */
export async function rejectSystemSubmission(
  submissionId: string,
  comment: string,
): Promise<SystemSubmission> {
  const response = await $fetch(
    moderationActionPath(submissionId, SYSTEM_REJECT_PATH_SUFFIX),
    {
      method: 'POST',
      body: { comment: systemCommentSchema.min(1).parse(comment) },
      retry: 0,
    },
  );

  return parseSystemSubmission(response);
}
