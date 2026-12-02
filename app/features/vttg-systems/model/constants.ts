import type { BadgeProps } from '@nuxt/ui';

import type { SystemSubmissionStatus } from './types';

import { VTTG_SYSTEMS_API_PREFIX } from '#shared/consts';

/* ------------------------------------------------------------------ */
/* Маршруты и пути API                                                 */
/* ------------------------------------------------------------------ */

/** Раздел админ-панели: пока системы добавляет только администрация. */
export const VTTG_SYSTEMS_ADMIN_ROUTE = '/admin/vttg-systems';

/** Заявки автора. */
export const VTTG_SYSTEMS_SUBMISSIONS_API_PATH = `${VTTG_SYSTEMS_API_PREFIX}/submissions`;

/** Все заявки — очередь модерации реестра. */
export const VTTG_SYSTEMS_MODERATION_API_PATH = `${VTTG_SYSTEMS_API_PREFIX}/moderation/submissions`;

/** Ключ `useAsyncData` списка заявок. */
export const VTTG_SYSTEMS_SUBMISSIONS_ASYNC_KEY = 'admin-vttg-systems';

/** Хвост пути перечитывания манифеста. */
export const SYSTEM_REFRESH_MANIFEST_PATH_SUFFIX = 'refresh-manifest';

/** Хвост пути одобрения заявки. */
export const SYSTEM_APPROVE_PATH_SUFFIX = 'approve';

/** Хвост пути отклонения заявки. */
export const SYSTEM_REJECT_PATH_SUFFIX = 'reject';

/* ------------------------------------------------------------------ */
/* Ограничения полей — те же, что у сервиса                            */
/* ------------------------------------------------------------------ */

/** Длина ссылки на манифест. */
export const SYSTEM_MANIFEST_URL_MAX_LENGTH = 2048;

/** Длина описания из заявки. */
export const SYSTEM_DESCRIPTION_MAX_LENGTH = 1000;

/** Длина комментария к решению. */
export const SYSTEM_COMMENT_MAX_LENGTH = 2000;

/** Начальная высота многострочных полей, в строках. */
export const SYSTEM_TEXTAREA_ROWS = 4;

/** Заявок на странице списка. */
export const SYSTEM_SUBMISSIONS_PAGE_SIZE = 20;

/** Сколько заглушек показывать, пока грузится список. */
export const SYSTEM_SUBMISSIONS_SKELETON_COUNT = 3;

/* ------------------------------------------------------------------ */
/* Статусы                                                             */
/* ------------------------------------------------------------------ */

/** Все статусы заявки в порядке жизненного цикла. */
export const SYSTEM_SUBMISSION_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'WITHDRAWN',
  'SUPERSEDED',
] as const;

/** Подписи статусов. */
export const SYSTEM_SUBMISSION_STATUS_LABELS: Record<
  SystemSubmissionStatus,
  string
> = {
  PENDING: 'На рассмотрении',
  APPROVED: 'В каталоге',
  REJECTED: 'Отклонена',
  WITHDRAWN: 'Отозвана',
  SUPERSEDED: 'Заменена',
};

/** Цвета значков статусов. */
export const SYSTEM_SUBMISSION_STATUS_COLORS: Record<
  SystemSubmissionStatus,
  NonNullable<BadgeProps['color']>
> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
  WITHDRAWN: 'neutral',
  SUPERSEDED: 'neutral',
};

/** Статусы, которые автор может исправить и отправить заново. */
export const SYSTEM_EDITABLE_STATUSES: ReadonlyArray<SystemSubmissionStatus> = [
  'PENDING',
  'REJECTED',
];

/** Закрытые заявки: над ними больше нет действий. */
export const SYSTEM_CLOSED_STATUSES: ReadonlyArray<SystemSubmissionStatus> = [
  'WITHDRAWN',
  'SUPERSEDED',
];

/** Заявки, которые можно одобрить. */
export const SYSTEM_APPROVABLE_STATUSES: ReadonlyArray<SystemSubmissionStatus> =
  ['PENDING'];

/** Заявки, которые можно отклонить или снять из каталога. */
export const SYSTEM_REJECTABLE_STATUSES: ReadonlyArray<SystemSubmissionStatus> =
  ['PENDING', 'APPROVED'];

/** Статус системы в каталоге VTTG: её отклонение — это снятие из каталога. */
export const SYSTEM_CATALOG_STATUS: SystemSubmissionStatus = 'APPROVED';

/** Варианты фильтра списка по статусам. */
export const SYSTEM_SUBMISSION_STATUS_ITEMS = SYSTEM_SUBMISSION_STATUSES.map(
  (status) => ({
    value: status,
    label: SYSTEM_SUBMISSION_STATUS_LABELS[status],
  }),
);

/* ------------------------------------------------------------------ */
/* Страница раздела                                                    */
/* ------------------------------------------------------------------ */

export const VTTG_SYSTEMS_TITLE = 'Системы VTTG';

/** Значок раздела в админ-панели. */
export const VTTG_SYSTEMS_ICON = 'tabler:dice-6';

export const VTTG_SYSTEMS_DESCRIPTION =
  'Каталог игровых систем, которые VTTG ставит из реестра. Пока системы добавляет только администрация: подайте заявку со ссылкой на system.json и одобрите её — система появится в каталоге.';

export const SYSTEM_STATUS_FILTER_PLACEHOLDER = 'Все статусы';

export const SYSTEM_ADD_LABEL = 'Добавить систему';

export const SYSTEM_ADD_ICON = 'tabler:plus';

export const SYSTEM_EMPTY_TITLE = 'Заявок нет';

export const SYSTEM_EMPTY_DESCRIPTION =
  'Добавьте систему — например, D&D 5e из её репозитория. Если включён фильтр, снимите его.';

export const SYSTEM_RETRY_LABEL = 'Повторить';

/** Оформление обычной строки списка. */
export const SYSTEM_ROW_CLASS =
  'border-default bg-elevated hover:border-accented hover:bg-accented';

/** Оформление строки, чья карточка открыта. */
export const SYSTEM_ROW_OPENED_CLASS =
  'border-primary bg-primary/10 shadow-xs ring-1 ring-primary/50';

export const SYSTEM_DETAIL_EMPTY_TITLE = 'Заявка не выбрана';

export const SYSTEM_DETAIL_EMPTY_TEXT =
  'Выберите заявку из списка, чтобы посмотреть манифест и принять решение';

/* ------------------------------------------------------------------ */
/* Форма заявки                                                        */
/* ------------------------------------------------------------------ */

export const SYSTEM_FORM_CREATE_TITLE = 'Новая система';

export const SYSTEM_FORM_EDIT_TITLE = 'Исправить заявку';

export const SYSTEM_FORM_EDIT_HINT =
  'После правки заявка снова уйдёт на рассмотрение.';

export const SYSTEM_FORM_LINKS_LOCKED_HINT =
  'Система уже одобрялась — ссылку менять нельзя. Для новой ссылки подайте новую заявку на эту же систему.';

export const SYSTEM_FORM_MANIFEST_LABEL = 'Ссылка на system.json';

export const SYSTEM_FORM_MANIFEST_PLACEHOLDER =
  'https://github.com/автор/система/releases/latest/download/system.json';

export const SYSTEM_FORM_MANIFEST_HINT =
  'Файл в открытом репозитории GitHub или GitLab: в ветке или ассет релиза. Подойдёт и ссылка на страницу файла в GitHub. Название, версию и архив сервис возьмёт из манифеста.';

export const SYSTEM_FORM_DESCRIPTION_LABEL = 'Описание для каталога';

export const SYSTEM_FORM_DESCRIPTION_HINT =
  'Необязательно: если оставить пустым, в каталог пойдёт description из system.json.';

export const SYSTEM_FORM_SUBMIT_LABEL = 'Отправить';

export const SYSTEM_FORM_RESUBMIT_LABEL = 'Отправить заново';

export const SYSTEM_FORM_SUBMIT_ICON = 'tabler:send';

export const SYSTEM_CANCEL_LABEL = 'Отмена';

export const SYSTEM_SUBMITTED_TOAST =
  'Заявка отправлена — откройте её и одобрите';

export const SYSTEM_RESUBMITTED_TOAST = 'Исправленная заявка отправлена';

/* ------------------------------------------------------------------ */
/* Карточка заявки                                                     */
/* ------------------------------------------------------------------ */

export const SYSTEM_VERSION_PREFIX = 'v';

export const SYSTEM_DATE_FORMAT = 'DD.MM.YYYY HH:mm';

/** Значок системы в списке. */
export const SYSTEM_ROW_ICON = 'tabler:dice-6';

export const SYSTEM_REPOSITORY_LABEL = 'Репозиторий';

export const SYSTEM_REPOSITORY_ICON = 'tabler:brand-git';

export const SYSTEM_MANIFEST_LABEL = 'system.json';

export const SYSTEM_MANIFEST_ICON = 'tabler:file-code';

export const SYSTEM_DOWNLOAD_LABEL = 'Архив';

export const SYSTEM_DOWNLOAD_ICON = 'tabler:file-zip';

export const SYSTEM_SUBMITTER_PREFIX = 'Заявку подал';

export const SYSTEM_MANIFEST_AUTHOR_PREFIX = 'Автор системы';

export const SYSTEM_COMPATIBILITY_PREFIX = 'Версии VTTG';

export const SYSTEM_COMPATIBILITY_ANY = 'любые';

/** Разделитель границ версий в подписи совместимости. */
export const SYSTEM_COMPATIBILITY_SEPARATOR = ', ';

export const SYSTEM_COMPATIBILITY_MINIMUM_PREFIX = 'от';

export const SYSTEM_COMPATIBILITY_MAXIMUM_PREFIX = 'до';

export const SYSTEM_COMPATIBILITY_VERIFIED_PREFIX = 'проверена на';

export const SYSTEM_SYNCED_PREFIX = 'Манифест прочитан';

export const SYSTEM_COMMENT_LABEL = 'Комментарий к решению';

export const SYSTEM_EDIT_LABEL = 'Исправить';

export const SYSTEM_EDIT_ICON = 'tabler:pencil';

export const SYSTEM_REFRESH_MANIFEST_LABEL = 'Перечитать манифест';

export const SYSTEM_REFRESH_MANIFEST_ICON = 'tabler:refresh';

export const SYSTEM_REFRESHED_TOAST = 'Манифест перечитан';

export const SYSTEM_WITHDRAW_LABEL = 'Отозвать';

export const SYSTEM_WITHDRAW_ICON = 'tabler:trash';

export const SYSTEM_WITHDRAW_CONFIRM_TITLE = 'Отозвать заявку?';

export const SYSTEM_WITHDRAW_CONFIRM_DESCRIPTION =
  'Одобренная система пропадёт из каталога VTTG. Вернуть её можно только новой заявкой.';

export const SYSTEM_WITHDRAWN_TOAST = 'Заявка отозвана';

/* ------------------------------------------------------------------ */
/* Решение по заявке                                                   */
/* ------------------------------------------------------------------ */

export const SYSTEM_APPROVE_LABEL = 'Одобрить';

export const SYSTEM_APPROVE_ICON = 'tabler:check';

export const SYSTEM_APPROVED_TOAST = 'Система добавлена в каталог';

export const SYSTEM_REJECT_LABEL = 'Отклонить';

export const SYSTEM_TAKE_DOWN_LABEL = 'Снять из каталога';

export const SYSTEM_REJECT_ICON = 'tabler:x';

export const SYSTEM_REJECT_TITLE = 'Отклонить заявку';

export const SYSTEM_TAKE_DOWN_TITLE = 'Снять систему из каталога';

export const SYSTEM_REJECT_COMMENT_LABEL = 'Причина';

export const SYSTEM_REJECT_COMMENT_PLACEHOLDER =
  'Автор заявки увидит этот текст';

export const SYSTEM_REJECTED_TOAST = 'Заявка отклонена';
