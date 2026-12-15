import type {
  BrushColor,
  BugReportDetailTab,
  BugReportModalTexts,
  BugReportServerLagCause,
  BugReportStatus,
  BugReportType,
  BugReportTypeTab,
} from './types';

import {
  BUG_REPORT_REPLY_IMAGE_SECTION,
  BUG_REPORT_TYPE_LABELS,
  SOURCE_PLATFORM_LABELS,
} from '#shared/consts';

/** Предустановленные цвета кисти для рисования на скриншоте */
export const BRUSH_COLORS: ReadonlyArray<BrushColor> = [
  { name: 'yellow', value: '#FACC15' },
  { name: 'red', value: '#EF4444' },
  { name: 'green', value: '#22C55E' },
  { name: 'blue', value: '#3B82F6' },
  { name: 'orange', value: '#F97316' },
  { name: 'white', value: '#FFFFFF' },
];

/** Цвет кисти по умолчанию (жёлтый) */
export const DEFAULT_BRUSH_COLOR: BrushColor = BRUSH_COLORS[0] || {
  name: 'yellow',
  value: '#FACC15',
};

/** Размер кисти по умолчанию (в пикселях) */
export const DEFAULT_BRUSH_SIZE = 4;

/** Максимальное количество шагов отмены (undo) */
export const MAX_UNDO_STEPS = 50;

/** Количество символов контекста до/после выделенного текста */
export const SELECTION_CONTEXT_LENGTH = 50;

/** Ширина «хрома» модалки (форма + toolbar + отступы), вычитается из viewport для canvas */
export const MODAL_CHROME_WIDTH = 560;

/**
 * Предел длинной стороны сохраняемого скриншота в пикселях.
 *
 * Экранный размер картинки ограничен модалкой, а сохраняется оригинал: предел
 * пропускает 4K целиком и страхует только от панорам на несколько мониторов,
 * которые упёрлись бы в лимит загрузки сервиса (10 МБ на файл).
 */
export const MAX_SCREENSHOT_EXPORT_SIZE = 3840;

/**
 * MIME-тип сохраняемого скриншота.
 *
 * Сервис баг-репортов перегоняет png и jpeg в webp у себя, но отправлять
 * полноразмерный png — это лишние мегабайты в канал репортёра; webp уходит
 * готовым и складывается в S3 как есть.
 */
export const SCREENSHOT_EXPORT_MIME = 'image/webp';

/** Качество webp-сжатия скриншота: текст на снимке экрана остаётся читаемым */
export const SCREENSHOT_EXPORT_QUALITY = 0.92;

/**
 * Имя отправляемого файла скриншота в webp.
 *
 * Расширение обязано совпадать с типом blob-а: для уже сжатого webp сервис
 * баг-репортов берёт расширение ключа в S3 именно из имени файла.
 */
export const SCREENSHOT_FILE_NAME_WEBP = 'screenshot.webp';

/** Имя файла скриншота, когда браузер не умеет кодировать webp и вернул png */
export const SCREENSHOT_FILE_NAME_PNG = 'screenshot.png';

/**
 * Сколько скриншотов можно приложить к одной записи. Совпадает с лимитом
 * сервиса баг-репортов (`BugReportService.MAX_SCREENSHOTS`): больше он не примет.
 */
export const MAX_BUG_REPORT_SCREENSHOTS = 5;

/** Имя части multipart-запроса, в которой уходят скриншоты */
export const BUG_REPORT_SCREENSHOTS_FORM_FIELD = 'screenshots';

/** Подсказка к плитке «добавить ещё скриншот» */
export const BUG_REPORT_ADD_SCREENSHOT_TITLE = 'Добавить скриншот';

/** Подсказка к кнопке удаления открытого скриншота */
export const BUG_REPORT_REMOVE_SCREENSHOT_TITLE = 'Убрать этот скриншот';

/** Уведомление, когда скриншотов уже максимум */
export const BUG_REPORT_SCREENSHOTS_LIMIT_TITLE = `Можно приложить не больше ${MAX_BUG_REPORT_SCREENSHOTS} скриншотов`;

/** Иконка уведомления о лимите скриншотов */
export const BUG_REPORT_SCREENSHOTS_LIMIT_ICON = 'tabler:photo-off';

/** Миниатюра открытого скриншота в форме */
export const SCREENSHOT_THUMBNAIL_CLASS =
  'relative size-14 shrink-0 overflow-hidden p-0';

/** Миниатюра неоткрытого скриншота: приглушена, проявляется при наведении */
export const SCREENSHOT_THUMBNAIL_INACTIVE_CLASS = `${SCREENSHOT_THUMBNAIL_CLASS} opacity-60 hover:opacity-100`;

/**
 * Подпись миниатюры скриншота в форме: «Скриншот 2».
 *
 * @param index Номер скриншота, с нуля.
 */
export function getBugReportScreenshotLabel(index: number): string {
  return `Скриншот ${index + 1}`;
}

/** URL API микросервиса баг-репортов через локальный прокси */
export const BUG_REPORT_API_URL = '/api/bug-report';

/** URL API получения количества багов текущего пользователя */
export const BUG_REPORT_MY_COUNT_API_URL = `${BUG_REPORT_API_URL}/my/count-by-status`;

/** URL API получения общей статистики по баг-репортам */
export const BUG_REPORT_STATS_API_URL = `${BUG_REPORT_API_URL}/stats`;

/** URL API получения списка баг-репортов текущего пользователя */
export const BUG_REPORT_MY_API_URL = `${BUG_REPORT_API_URL}/my`;

/** URL API сводки изменений по баг-репортам текущего пользователя */
export const BUG_REPORT_MY_UPDATES_API_URL = `${BUG_REPORT_API_URL}/my/updates`;

/**
 * Возвращает URL для отзыва своего баг-репорта.
 *
 * @param bugId Уникальный идентификатор репорта.
 */
export function getMyBugReportApiUrl(bugId: string): string {
  return `${BUG_REPORT_MY_API_URL}/${bugId}`;
}

/** URL API получения списка баг-репортов (админка) */
export const ADMIN_BUGS_API_URL = '/api/admin/bugs';

/** URL API получения количества баг-репортов по каждому статусу (админка) */
export const ADMIN_BUGS_COUNT_BY_STATUS_API_URL = `${ADMIN_BUGS_API_URL}/count-by-status`;

/** URL API значений для фильтров списка: логины авторов и менявших статус (админка) */
export const ADMIN_BUGS_FILTER_OPTIONS_API_URL = `${ADMIN_BUGS_API_URL}/filter-options`;

/**
 * Типы записи (баг или пожелание), тип по умолчанию и их подписи. Реэкспорт из
 * `#shared/consts`: тем же набором серверные ручки проверяют параметр `type`.
 */
export {
  BUG_REPORT_TYPE_LABELS,
  BUG_REPORT_TYPES,
  DEFAULT_BUG_REPORT_TYPE,
} from '#shared/consts';

/**
 * Платформа-источник бага. Реэкспорт из `#shared/consts`: идентичность сайта —
 * общее знание, её нельзя разнести по константам двух фич.
 */
export { SOURCE_PLATFORM } from '#shared/consts';
/**
 * Набор статусов баг-репорта в порядке отображения. Реэкспорт из `#shared/consts`:
 * тем же списком серверная ручка считает сводку по статусам.
 */
export { BUG_REPORT_STATUSES } from '#shared/consts';

/**
 * Возвращает URL для получения одного баг-репорта по ID (админка).
 *
 * @param bugId Уникальный идентификатор бага.
 */
export function getAdminBugApiUrl(bugId: string): string {
  return `${ADMIN_BUGS_API_URL}/${bugId}`;
}

/**
 * Возвращает URL для обновления статуса баг-репорта.
 *
 * @param bugId Уникальный идентификатор бага.
 */
export function getAdminBugStatusApiUrl(bugId: string): string {
  return `${ADMIN_BUGS_API_URL}/${bugId}/status`;
}

/**
 * Возвращает URL для смены типа записи (баг ↔ пожелание).
 *
 * @param bugId Уникальный идентификатор записи.
 */
export function getAdminBugTypeApiUrl(bugId: string): string {
  return `${ADMIN_BUGS_API_URL}/${bugId}/type`;
}

/** Заголовок страницы админки баг-репортов */
export const ADMIN_BUGS_PAGE_TITLE = 'Баг-репорты: список';

/** Заголовок в шапке layout'а на странице баг-репортов */
export const ADMIN_BUGS_LAYOUT_TITLE = 'Баг-репорты';

/** Текст на кнопке возврата/в навигации */
export const ADMIN_BUGS_NAVIGATION_LABEL = 'Баги';

/** Текст кнопки настройки/просмотра на главной странице админки */
export const ADMIN_BUGS_CONFIGURE_LABEL = 'Посмотреть';

/** Описание раздела админки баг-репортов */
export const ADMIN_BUGS_PAGE_DESCRIPTION =
  'Просмотр списка сообщений об ошибках, фильтрация по статусу, платформе, автору и тому, кто менял статус.';

/** Текст при пустом списке баг-репортов */
export const ADMIN_BUGS_EMPTY_TEXT = 'Баг-репорты не найдены';

/** Текст при ошибке загрузки списка баг-репортов */
export const ADMIN_BUGS_LOAD_ERROR_TEXT =
  'Не удалось загрузить список баг-репортов.';

/** Текст кнопки повторной загрузки списка */
export const ADMIN_BUGS_RETRY_LABEL = 'Повторить попытку';

/** Заголовок заглушки, когда баг-репорт не выбран */
export const ADMIN_BUGS_DETAIL_EMPTY_TITLE = 'Баг-репорт не выбран';

/** Текст заглушки, когда баг-репорт не выбран */
export const ADMIN_BUGS_DETAIL_EMPTY_TEXT =
  'Выберите сообщение об ошибке из списка, чтобы просмотреть подробную информацию';

/** Ключ кеша сводки количества баг-репортов по статусам в админке */
export const ADMIN_BUGS_STATUS_COUNTS_DATA_KEY = 'admin-bugs-status-counts';

/** Ключ кеша значений для фильтров списка (логины) в админке */
export const ADMIN_BUGS_FILTER_OPTIONS_DATA_KEY = 'admin-bugs-filter-options';

/** Ключ кеша баг-репорта, догруженного по ID из ссылки, в админке */
export const ADMIN_BUG_SELECTED_DATA_KEY = 'admin-bug-selected';

/** Подпись стата «всего найдено багов» в шапке админки */
export const ADMIN_BUGS_STAT_TOTAL_LABEL = 'Всего найдено';

/** Значение фильтра "Все статусы" */
export const ADMIN_BUGS_STATUS_ALL_LABEL = 'Все статусы';

/** Значение фильтра "Все платформы" */
export const ADMIN_BUGS_PLATFORM_ALL_LABEL = 'Все платформы';

/** Значение фильтра «Все авторы» */
export const ADMIN_BUGS_AUTHOR_ALL_LABEL = 'Все авторы';

/**
 * Значение фильтра «Все исполнители». Исполнитель — тот, кто последним менял
 * статус репорта: вместе с фильтром по статусу «Исправлен» это и есть «кто исправил».
 */
export const ADMIN_BUGS_RESOLVER_ALL_LABEL = 'Все исполнители';

/** Подсказка в поле поиска выпадающих списков авторов и исполнителей */
export const ADMIN_BUGS_LOGIN_SEARCH_PLACEHOLDER = 'Поиск по логину…';

/** Подпись кнопки, открывающей фильтры списка на узких экранах */
export const ADMIN_BUGS_FILTERS_BUTTON_LABEL = 'Фильтры';

/** Заголовок шторки с фильтрами списка */
export const ADMIN_BUGS_FILTERS_DRAWER_TITLE = 'Фильтры баг-репортов';

/** Подпись кнопки сброса всех фильтров списка */
export const ADMIN_BUGS_FILTERS_RESET_LABEL = 'Сбросить';

/** Подпись кнопки, закрывающей шторку фильтров */
export const ADMIN_BUGS_FILTERS_APPLY_LABEL = 'Показать';

/** Мапа русских названий для статусов баг-репортов */
export const BUG_REPORT_STATUS_LABELS: Record<BugReportStatus, string> = {
  NEW: 'Новый',
  WAIT: 'В ожидании',
  FIXED: 'Исправлен',
  REJECTED: 'Отклонен',
};

/**
 * Названия статусов для пожеланий: те же статусы сервиса, но «Исправлен» для
 * идеи звучит странно — её добавляют.
 */
export const BUG_REPORT_WISH_STATUS_LABELS: Record<BugReportStatus, string> = {
  NEW: 'Новое',
  WAIT: 'Ожидает',
  FIXED: 'Добавлено',
  REJECTED: 'Отклонено',
};

/** Названия статусов в зависимости от типа записи */
const BUG_REPORT_STATUS_LABELS_BY_TYPE: Record<
  BugReportType,
  Record<BugReportStatus, string>
> = {
  BUG: BUG_REPORT_STATUS_LABELS,
  WISH: BUG_REPORT_WISH_STATUS_LABELS,
};

/**
 * Возвращает название статуса с учётом типа записи.
 *
 * @param status Статус записи.
 * @param type Тип записи: баг или пожелание.
 */
export function getBugReportStatusLabel(
  status: BugReportStatus,
  type: BugReportType,
): string {
  return BUG_REPORT_STATUS_LABELS_BY_TYPE[type][status];
}

/** Ключ URL-параметра с типом записей в списке (баги или пожелания) */
export const BUG_REPORT_TYPE_QUERY_KEY = 'type';

/**
 * Значения URL-параметра типа. Тип по умолчанию (баги) в адрес не пишется:
 * его отсутствие и означает баги.
 */
export const BUG_REPORT_TYPE_QUERY_VALUES: Record<BugReportType, string> = {
  BUG: 'bug',
  WISH: 'wish',
};

/** Иконки типов записи */
export const BUG_REPORT_TYPE_ICONS: Record<BugReportType, string> = {
  BUG: 'tabler:bug',
  WISH: 'tabler:bulb',
};

/** Вкладки типа в окне отправки: в единственном числе — что отправляем */
export const BUG_REPORT_TYPE_TABS: Array<BugReportTypeTab> = [
  {
    label: BUG_REPORT_TYPE_LABELS.BUG,
    value: 'BUG',
    icon: BUG_REPORT_TYPE_ICONS.BUG,
  },
  {
    label: BUG_REPORT_TYPE_LABELS.WISH,
    value: 'WISH',
    icon: BUG_REPORT_TYPE_ICONS.WISH,
  },
];

/** Вкладки типа над списками (модерация, профиль): во множественном числе */
export const BUG_REPORT_TYPE_LIST_TABS: Array<BugReportTypeTab> = [
  { label: 'Баг-репорты', value: 'BUG', icon: BUG_REPORT_TYPE_ICONS.BUG },
  { label: 'Пожелания', value: 'WISH', icon: BUG_REPORT_TYPE_ICONS.WISH },
];

/** Тексты окна отправки для бага и для пожелания */
export const BUG_REPORT_MODAL_TEXTS: Record<
  BugReportType,
  BugReportModalTexts
> = {
  BUG: {
    title: 'Сообщить о баге',
    descriptionLabel: 'Описание проблемы',
    descriptionPlaceholder: 'Опишите, что произошло...',
    successTitle: 'Репорт отправлен',
    successDescription: 'Спасибо за обратную связь! Мы рассмотрим ваш репорт.',
  },
  WISH: {
    title: 'Предложить идею',
    descriptionLabel: 'Описание пожелания',
    descriptionPlaceholder: 'Опишите, что хотелось бы добавить или улучшить...',
    successTitle: 'Пожелание отправлено',
    successDescription: 'Спасибо за идею! Мы рассмотрим ваше пожелание.',
  },
};

/**
 * Подпись действия смены типа в карточке модератора — по текущему типу
 * записи: баг переводят в пожелания и обратно.
 */
export const BUG_REPORT_TYPE_CHANGE_LABELS: Record<BugReportType, string> = {
  BUG: 'Перевести в пожелания',
  WISH: 'Перевести в баги',
};

/** Тип, в который переводит действие смены типа, — по текущему типу записи */
export const BUG_REPORT_TYPE_CHANGE_TARGETS: Record<
  BugReportType,
  BugReportType
> = {
  BUG: 'WISH',
  WISH: 'BUG',
};

/** Заголовок тоста об успешной смене типа */
export const BUG_REPORT_TYPE_CHANGE_SUCCESS_TITLE = 'Тип изменён';

/** Текст тоста об успешной смене типа — по новому типу записи */
export const BUG_REPORT_TYPE_CHANGE_SUCCESS_DESCRIPTIONS: Record<
  BugReportType,
  string
> = {
  BUG: 'Запись перенесена в баг-репорты',
  WISH: 'Запись перенесена в пожелания',
};

/** Тост об ошибке смены типа */
export const BUG_REPORT_TYPE_CHANGE_ERROR_TITLE = 'Ошибка смены типа';
export const BUG_REPORT_TYPE_CHANGE_ERROR_DESC =
  'Не удалось изменить тип записи на сервере';

/**
 * Мапа русских названий для платформ. Сам набор живёт в `#shared/consts`: теми же
 * подписями пользуется лента модерации комментариев.
 */
export const BUG_REPORT_PLATFORM_LABELS = SOURCE_PLATFORM_LABELS;

/** Маппинг статусов баг-репорта на цвета компонента UBadge */
const BUG_REPORT_STATUS_COLOR_MAP: Record<
  BugReportStatus,
  'warning' | 'info' | 'success' | 'error'
> = {
  NEW: 'warning',
  WAIT: 'info',
  FIXED: 'success',
  REJECTED: 'error',
};

/**
 * Возвращает цвет бейджа в зависимости от статуса баг-репорта.
 *
 * @param status Статус баг-репорта.
 */
export function getBugReportStatusColor(
  status: BugReportStatus,
): 'warning' | 'info' | 'success' | 'error' {
  return BUG_REPORT_STATUS_COLOR_MAP[status];
}

/** Подсказка к усечённому UUID в строке списка */
export const BUG_REPORT_UUID_TITLE = 'UUID баг-репорта';

/** Подсказка к дате создания в строке списка */
export const BUG_REPORT_CREATED_AT_TITLE = 'Дата создания';

/** Подсказки к иконке скриншота: приложен и не приложен */
export const BUG_REPORT_SCREENSHOT_PRESENT_TITLE = 'Есть скриншот';

/**
 * Подсказка к иконке, когда скриншотов несколько: «Скриншотов: 3».
 *
 * @param count Сколько скриншотов приложено.
 */
export function getBugReportScreenshotsCountTitle(count: number): string {
  return `Скриншотов: ${count}`;
}
export const BUG_REPORT_SCREENSHOT_ABSENT_TITLE = 'Нет скриншота';

/** Подсказки к иконке выделенного текста: есть и нет */
export const BUG_REPORT_SELECTION_PRESENT_TITLE = 'Есть выделенный текст';
export const BUG_REPORT_SELECTION_ABSENT_TITLE = 'Нет выделенного текста';

/** Подсказки к иконке комментария: есть и нет */
export const BUG_REPORT_COMMENT_PRESENT_TITLE = 'Есть комментарий';
export const BUG_REPORT_COMMENT_ABSENT_TITLE = 'Нет комментария';

/** Подсказка к идентификатору в детальном просмотре */
export const BUG_REPORT_COPY_ID_TITLE = 'Нажмите, чтобы скопировать ID';

/** Имя анонимного пользователя по умолчанию */
export const BUG_REPORT_ANONYMOUS_USER = 'Аноним';

/** Имя анонимного пользователя в родительном падеже */
export const BUG_REPORT_ANONYMOUS_USER_GENITIVE = 'Анонима';

/** Формат даты создания для строки баг-репорта */
export const BUG_REPORT_DATE_FORMAT = 'DD.MM.YY HH:mm';

/** Формат подробной даты для детального просмотра */
export const BUG_REPORT_DETAIL_DATE_FORMAT = 'LLL';

/** Заголовок и описание ошибки при отправке репорта */
export const BUG_REPORT_SUBMIT_ERROR_TITLE = 'Ошибка отправки';
export const BUG_REPORT_SUBMIT_ERROR_DESC =
  'Не удалось отправить баг-репорт. Пожалуйста, попробуйте позже.';

/** Максимальная длина описания вместе с разметкой (ограничение API и колонки в базе) */
export const BUG_REPORT_DESCRIPTION_MAX_LENGTH = 2000;

/** Ошибка валидации: описание длиннее лимита API */
export const BUG_REPORT_DESCRIPTION_TOO_LONG_ERROR = `Описание вместе с разметкой не должно превышать ${BUG_REPORT_DESCRIPTION_MAX_LENGTH} символов`;

/** Успешный заголовок обновления статуса */
export const BUG_REPORT_STATUS_UPDATE_SUCCESS_TITLE = 'Статус обновлен';

/** Ошибка обновления статуса */
export const BUG_REPORT_STATUS_UPDATE_ERROR_TITLE = 'Ошибка обновления статуса';
export const BUG_REPORT_STATUS_UPDATE_ERROR_DESC =
  'Не удалось обновить статус баг-репорта на сервере';

/** Placeholder для поля ввода комментария при смене статуса */
export const BUG_REPORT_STATUS_COMMENT_PLACEHOLDER =
  'Комментарий к смене статуса (необязательно)';

/** Максимальная длина комментария (ограничение API) */
export const BUG_REPORT_STATUS_COMMENT_MAX_LENGTH = 2000;

/** Ошибка валидации: ответ модератора длиннее лимита API */
export const BUG_REPORT_STATUS_COMMENT_TOO_LONG_ERROR = `Ответ вместе с разметкой не должен превышать ${BUG_REPORT_STATUS_COMMENT_MAX_LENGTH} символов`;

/**
 * Раздел хранилища для картинок в ответе модератора (первый сегмент ключа в
 * S3). Отдельный от снимков экрана самих репортов и командный: сервер кладёт
 * его файлы в общую папку, без логина модератора в адресе.
 */
export const BUG_REPORT_STATUS_COMMENT_IMAGE_SECTION =
  BUG_REPORT_REPLY_IMAGE_SECTION;

/**
 * Переносы строк в сохранённом ответе. Ответы, написанные до появления
 * оформления, — обычный текст с одиночными переносами; редактору каждый такой
 * перенос отдаётся границей абзаца.
 */
export const BUG_REPORT_STATUS_COMMENT_LINE_BREAK_REGEXP = /\n+/g;

/** Значение фильтра «Все» для статуса, платформы, автора и исполнителя */
export const ADMIN_BUGS_FILTER_ALL = 'ALL';

/** Ключ URL-параметра с фильтром по статусу */
export const ADMIN_BUGS_STATUS_QUERY_KEY = 'status';

/** Ключ URL-параметра с фильтром по платформе */
export const ADMIN_BUGS_PLATFORM_QUERY_KEY = 'platform';

/** Ключ URL-параметра с фильтром по логину автора */
export const ADMIN_BUGS_AUTHOR_QUERY_KEY = 'author';

/** Ключ URL-параметра с фильтром по логину исполнителя (кто менял статус) */
export const ADMIN_BUGS_RESOLVER_QUERY_KEY = 'resolver';

/** Ключ URL-параметра с идентификатором открытого баг-репорта */
export const ADMIN_BUGS_ID_QUERY_KEY = 'id';

/** Количество элементов на странице по умолчанию */
export const ADMIN_BUGS_DEFAULT_PAGE_SIZE = 20;

/** Параметры сортировки по умолчанию */
export const ADMIN_BUGS_DEFAULT_SORT = 'createdAt,desc';

/** Текст на кнопке сообщения об ошибке в выделенном тексте */
export const BUG_REPORT_SELECTION_BUTTON_LABEL = 'Ошибка в тексте';

/** Успешный заголовок обновления комментария */
export const BUG_REPORT_COMMENT_SAVE_SUCCESS_TITLE = 'Комментарий сохранен';

/** Текст успешного тоста сохранения комментария */
export const BUG_REPORT_COMMENT_SAVE_SUCCESS_DESC =
  'Комментарий к статусу успешно обновлен.';

/** Текст кнопки сохранения комментария */
export const BUG_REPORT_COMMENT_SAVE_BUTTON_LABEL = 'Сохранить';

/** Префикс-подпись строки «кто последним менял статус» */
export const BUG_REPORT_STATUS_UPDATED_BY_LABEL = 'Статус изменил';

/**
 * Подсказка модератору: комментарий к статусу виден автору репорта в его
 * профиле. Нужна, чтобы во внутреннее по виду поле не писали служебных заметок.
 */
export const BUG_REPORT_STATUS_COMMENT_PUBLIC_HINT =
  'Комментарий виден автору репорта в его профиле';

/* --- Раздел «Мои баг-репорты» в профиле --- */

/** Заголовок раздела и вкладки профиля */
export const MY_BUGS_TITLE = 'Мои баг-репорты';

/** Подпись вкладки в навигации профиля */
export const MY_BUGS_NAVIGATION_LABEL = 'Баг-репорты / предложения';

/** Путь раздела в профиле */
export const MY_BUGS_ROUTE = '/user/profile/bugs';

/** Описание раздела под заголовком */
export const MY_BUGS_DESCRIPTION =
  'Здесь видно, что стало с ошибками и пожеланиями, которые вы отправили, и что ответила команда.';

/** Ключ кеша списка баг-репортов пользователя */
export const MY_BUGS_LIST_DATA_KEY = 'my-bugs-list';

/** Ключ кеша сводки количества баг-репортов пользователя по статусам */
export const MY_BUGS_STATUS_COUNTS_DATA_KEY = 'my-bugs-status-counts';

/** Ключ кеша сводки количества пожеланий пользователя по статусам */
export const MY_WISHES_STATUS_COUNTS_DATA_KEY = 'my-wishes-status-counts';

/** Ключ кеша сводки изменений по баг-репортам пользователя */
export const MY_BUGS_UPDATES_DATA_KEY = 'my-bugs-updates';

/**
 * Ключ localStorage с отметкой последнего просмотра раздела. Хранит строку
 * `lastStatusUpdatedAt`, полученную от сервера, а не клиентское время: сервер
 * отдаёт даты без часового пояса, и собственная метка браузера сравнивалась бы
 * с ними со сдвигом.
 */
export const MY_BUGS_SEEN_AT_STORAGE_KEY = 'bug-report:my-reports-seen-at';

/** Количество баг-репортов на странице в профиле */
export const MY_BUGS_PAGE_SIZE = 10;

/**
 * Сортировка списка: сначала свежие. Spring по умолчанию сортирует по
 * возрастанию, поэтому направление передаём явно.
 */
export const MY_BUGS_SORT = 'createdAt,desc';

/** Подпись плитки «все репорты» в сводке */
export const MY_BUGS_SUMMARY_ALL_LABEL = 'Все';

/** Заголовок блока с ответом команды в карточке */
export const MY_BUGS_COMMENT_TITLE = 'Ответ команды';

/**
 * Формат дат в карточке репорта. Компактнее локализованного `LLL`: дата
 * создания и дата обновления стоят в одной строке, и два «30 июля 2026 г.»
 * подряд её переполняли.
 */
export const MY_BUGS_DATE_FORMAT = 'DD.MM.YYYY, HH:mm';

/** Подпись даты создания репорта */
export const MY_BUGS_CREATED_AT_LABEL = 'Создан';

/** Подпись даты изменения статуса */
export const MY_BUGS_STATUS_UPDATED_AT_LABEL = 'Обновлён';

/** Подписи метки о том, что именно изменилось в репорте */
export const MY_BUGS_CHANGE_STATUS_LABEL = 'Обновили статус';
export const MY_BUGS_CHANGE_COMMENT_LABEL = 'Добавили комментарий';

/**
 * Подпись, когда изменение есть, но с чем сравнивать — неизвестно: снимок
 * прошлого просмотра появляется только после первого визита в раздел.
 */
export const MY_BUGS_CHANGE_GENERIC_LABEL = 'Есть обновление';

/**
 * Статус, в котором автор может отозвать репорт: его ещё никто не взял в
 * работу. Тем же правилом сервис отвечает 409 на попытку отозвать остальные.
 */
export const MY_BUGS_WITHDRAWABLE_STATUS: BugReportStatus = 'NEW';

/** Подпись кнопки отзыва репорта */
export const MY_BUGS_WITHDRAW_LABEL = 'Отозвать';

/** Иконка кнопки отзыва репорта */
export const MY_BUGS_WITHDRAW_ICON = 'tabler:arrow-back-up';

/** Заголовок диалога подтверждения отзыва — свой для бага и пожелания */
export const MY_BUGS_WITHDRAW_DIALOG_TITLES: Record<BugReportType, string> = {
  BUG: 'Отозвать баг-репорт?',
  WISH: 'Отозвать пожелание?',
};

/** Пояснение в диалоге подтверждения отзыва */
export const MY_BUGS_WITHDRAW_DIALOG_DESCRIPTION =
  'Запись удалится насовсем, и команда её не увидит. Вернуть её не получится — только отправить заново.';

/** Подпись отказа в диалоге: «Отмена» рядом с «Отозвать» читалась бы двусмысленно */
export const MY_BUGS_WITHDRAW_CANCEL_LABEL = 'Оставить';

/** Уведомление об успешном отзыве */
export const MY_BUGS_WITHDRAW_SUCCESS_TITLE = 'Запись отозвана';

/** Заголовок уведомления о неудачном отзыве */
export const MY_BUGS_WITHDRAW_ERROR_TITLE = 'Не удалось отозвать';

/** Пояснение, когда запись успели взять в работу (сервис ответил 409) */
export const MY_BUGS_WITHDRAW_CONFLICT_TEXT =
  'Запись уже взяли в работу, поэтому отозвать её нельзя.';

/** Пояснение, когда записи уже нет (сервис ответил 404) */
export const MY_BUGS_WITHDRAW_NOT_FOUND_TEXT =
  'Запись не найдена — возможно, её уже отозвали.';

/** Пояснение для прочих сбоев, в том числе пока сервис не умеет отзывать */
export const MY_BUGS_WITHDRAW_FAILURE_TEXT = 'Попробуйте ещё раз чуть позже.';

/** Ключ localStorage со снимками просмотренного состояния репортов */
export const MY_BUGS_SEEN_REPORTS_STORAGE_KEY = 'bug-report:my-reports-seen';

/**
 * Сколько снимков хранить. Ограничение нужно, чтобы карта в localStorage не
 * росла бесконечно у активных багхантеров; лишние отбрасываются, начиная с
 * самых старых по дате изменения.
 */
export const MY_BUGS_SEEN_REPORTS_LIMIT = 200;

/**
 * Сколько карточка должна пробыть на экране, чтобы считаться прочитанной.
 * Двух секунд хватает, чтобы отсечь пролистывание мимо.
 */
export const MY_BUGS_READ_DELAY_MS = 2_000;

/**
 * Пауза перед пересчётом сводки после отметки прочтения. Карточки читаются
 * пачкой — несколько попадают в зону видимости разом, — и запрос на каждую
 * означал бы залп, в котором выигрывает случайный ответ с устаревшей отметкой.
 */
export const MY_BUGS_SEEN_SETTLE_MS = 700;

/** Интервал фонового опроса изменений по репортам */
export const MY_BUGS_POLL_INTERVAL_MS = 30_000;

/**
 * Минимальный интервал между любыми двумя опросами. Защита от пачки запросов
 * при частом переключении вкладок — как в опросе подписок.
 */
export const MY_BUGS_POLL_COOLDOWN_MS = 10_000;

/** Потолок экспоненциального backoff, если сводка перестала отвечать */
export const MY_BUGS_POLL_MAX_BACKOFF_MS = 5 * 60_000;

/** Подсказка к точке-индикатору непросмотренных изменений */
export const MY_BUGS_UPDATES_HINT = 'Есть изменения по вашим баг-репортам';

/** Подписи кнопки раскрытия карточки */
export const MY_BUGS_EXPAND_LABEL = 'Подробнее';
export const MY_BUGS_COLLAPSE_LABEL = 'Свернуть';

/**
 * Длина описания, после которой карточка предлагает раскрытие. Порог по числу
 * символов, а не по реальному переполнению: замер высоты требовал бы обращения
 * к DOM на каждую карточку списка.
 */
export const MY_BUGS_DESCRIPTION_PREVIEW_LENGTH = 180;

/** Заголовок блока «страница, где найдена ошибка» */
export const MY_BUGS_URL_TITLE = 'Страница с ошибкой';

/** Заголовок блока с выделенным текстом */
export const MY_BUGS_SELECTION_TITLE = 'Выделенный текст';

/** Заголовок блока со скриншотом */
export const MY_BUGS_SCREENSHOT_TITLE = 'Скриншот';

/** Заголовок блока, когда скриншотов несколько */
export const MY_BUGS_SCREENSHOTS_TITLE = 'Скриншоты';

/**
 * Заголовок блока скриншотов: в единственном или множественном числе.
 *
 * @param count Сколько скриншотов приложено.
 */
export function getBugReportScreenshotsBlockTitle(count: number): string {
  return count > 1 ? MY_BUGS_SCREENSHOTS_TITLE : MY_BUGS_SCREENSHOT_TITLE;
}

/** Подпись картинки скриншота в админке */
export const ADMIN_BUG_SCREENSHOT_ALT = 'Скриншот ошибки';

/**
 * Заголовок окна просмотра скриншотов в админке.
 *
 * @param author Логин автора или подпись анонима в родительном падеже.
 */
export function getAdminBugScreenshotModalTitle(author: string): string {
  return `Скриншот баг-репорта от ${author}`;
}

/**
 * Подпись миниатюры в плитке скриншотов: «Скриншот к баг-репорту 2».
 *
 * @param alt Общая подпись скриншотов.
 * @param index Номер скриншота, с нуля.
 */
export function getScreenshotThumbnailAlt(alt: string, index: number): string {
  return `${alt} ${index + 1}`;
}

/**
 * Заголовок окна просмотра с позицией, если скриншотов несколько.
 *
 * @param title Заголовок окна.
 * @param index Номер показанного скриншота, с нуля.
 * @param count Сколько всего скриншотов.
 */
export function getScreenshotModalTitle(
  title: string,
  index: number,
  count: number,
): string {
  return count > 1
    ? `${title} · ${getScreenshotModalPositionLabel(index, count)}`
    : title;
}

/** Заголовок модалки с полным скриншотом */
export const MY_BUGS_SCREENSHOT_MODAL_TITLE = 'Скриншот к баг-репорту';

/**
 * Рамка окна просмотра скриншота: почти во весь экран.
 *
 * Скриншот уходит на сервер в разрешении экрана того, кто его прислал, — это
 * бывает и 4K. Обычная ширина модалки (32rem) ужимала такой снимок в несколько
 * раз, и читать на нём было нечего. Ширину по содержимому (`w-fit`) не берём:
 * с ней ширина картинки и ширина окна начинают считаться друг от друга, и окно
 * схлопывается вдвое меньше экрана.
 */
export const SCREENSHOT_MODAL_UI = {
  content: 'max-w-[96vw]',
};

/**
 * Переключатель окна: показать снимок крупнее — во всю ширину окна, а если он
 * шире окна, то в его настоящем размере.
 */
export const SCREENSHOT_MODAL_ZOOM_LABEL = 'Увеличить';

/** Кнопки листания скриншотов в окне просмотра */
export const SCREENSHOT_MODAL_PREVIOUS_LABEL = 'Предыдущий скриншот';
export const SCREENSHOT_MODAL_NEXT_LABEL = 'Следующий скриншот';

/**
 * Позиция скриншота в окне просмотра: «2 из 3».
 *
 * @param index Номер скриншота, с нуля.
 * @param count Сколько всего скриншотов.
 */
export function getScreenshotModalPositionLabel(
  index: number,
  count: number,
): string {
  return `${index + 1} из ${count}`;
}

/** Переключатель окна: вернуть снимок, вписанный в экран. */
export const SCREENSHOT_MODAL_FIT_LABEL = 'Вписать в экран';

/**
 * Ссылка на исходный файл: в окне снимок всё-таки вписан в экран, а оригинал
 * может быть крупнее.
 */
export const SCREENSHOT_ORIGINAL_LINK_LABEL = 'Открыть оригинал';

/** Alt-текст миниатюры и полного скриншота */
export const MY_BUGS_SCREENSHOT_ALT = 'Скриншот к баг-репорту';

/** Заголовок пустого состояния по типу записей */
export const MY_BUGS_EMPTY_TITLES: Record<BugReportType, string> = {
  BUG: 'Вы ещё не сообщали об ошибках',
  WISH: 'Вы ещё не отправляли пожеланий',
};

/** Текст пустого состояния по типу записей */
export const MY_BUGS_EMPTY_TEXTS: Record<BugReportType, string> = {
  BUG: 'Нашли неточность или поломку — нажмите кнопку «Сообщить об ошибке» в боковом меню. Репорты, отправленные без входа в аккаунт, сюда не попадают.',
  WISH: 'Есть идея, как сделать сайт лучше, — нажмите кнопку «Сообщить об ошибке» в боковом меню и выберите вкладку «Пожелание». Пожелания, отправленные без входа в аккаунт, сюда не попадают.',
};

/** Заголовок и текст пустого состояния при активном фильтре по статусу */
export const MY_BUGS_EMPTY_FILTERED_TITLE = 'Нет записей с таким статусом';
export const MY_BUGS_EMPTY_FILTERED_TEXT =
  'Выберите другой статус или посмотрите все записи.';

/** Текст ошибки загрузки списка и подпись кнопки повтора */
export const MY_BUGS_LOAD_ERROR_TEXT = 'Не удалось загрузить ваши баг-репорты.';
export const MY_BUGS_RETRY_LABEL = 'Повторить попытку';

/** Заголовок блока со снимком метрик производительности */
export const BUG_REPORT_DIAGNOSTICS_TITLE = 'Производительность при отправке';

/**
 * Вкладки детального просмотра баг-репорта. Вкладка со снимком метрик
 * добавляется только тогда, когда снимок действительно пришёл.
 */
export const BUG_REPORT_DETAIL_TABS: Array<{
  label: string;
  value: BugReportDetailTab;
  slot: BugReportDetailTab;
  icon: string;
}> = [
  { label: 'Отчёт', value: 'report', slot: 'report', icon: 'tabler:bug' },
  {
    label: BUG_REPORT_DIAGNOSTICS_TITLE,
    value: 'diagnostics',
    slot: 'diagnostics',
    icon: 'tabler:activity-heartbeat',
  },
];

/** Вкладка, открытая при выборе баг-репорта */
export const BUG_REPORT_DETAIL_DEFAULT_TAB: BugReportDetailTab = 'report';

/** Заголовки секций снимка */
export const BUG_REPORT_DIAGNOSTICS_CLIENT_TITLE = 'Клиент';
export const BUG_REPORT_DIAGNOSTICS_SERVER_TITLE = 'Сервер мира';
export const BUG_REPORT_DIAGNOSTICS_SCENE_TITLE = 'Сцена';
export const BUG_REPORT_DIAGNOSTICS_DEVICE_TITLE = 'Железо и браузер';

/** Заголовки таблиц замеров */
export const BUG_REPORT_DIAGNOSTICS_SPANS_TITLE =
  'Профиль кадра (Σмс за секунду)';
export const BUG_REPORT_DIAGNOSTICS_EVENTS_TITLE =
  'Топ WS-событий (Σмс за 2 с)';

/** Подписи столбцов таблиц замеров */
export const BUG_REPORT_DIAGNOSTICS_SPAN_NAME_LABEL = 'Участок';
export const BUG_REPORT_DIAGNOSTICS_EVENT_NAME_LABEL = 'Событие';
export const BUG_REPORT_DIAGNOSTICS_SPAN_TOTAL_LABEL = 'Σмс';
export const BUG_REPORT_DIAGNOSTICS_SPAN_COUNT_LABEL = 'Вызовов';
export const BUG_REPORT_DIAGNOSTICS_SPAN_MAX_LABEL = 'Макс. мс';

/** Подписи метрик клиента */
export const BUG_REPORT_DIAGNOSTICS_FPS_LABEL = 'FPS';
export const BUG_REPORT_DIAGNOSTICS_PING_LABEL = 'Ping до сервера';
export const BUG_REPORT_DIAGNOSTICS_WALLS_LABEL = 'Стены (всего/отрис./кэш)';
export const BUG_REPORT_DIAGNOSTICS_RAYCAST_LABEL = 'Raycast (мс/лучей/стен)';
export const BUG_REPORT_DIAGNOSTICS_CHECKS_LABEL = 'Пересечений отрезков';
export const BUG_REPORT_DIAGNOSTICS_LIGHT_CACHE_LABEL =
  'Кэш зрения и света (попал/мимо)';
export const BUG_REPORT_DIAGNOSTICS_QUADTREE_LABEL = 'Узлов квадродерева';

/** Подписи метрик сервера */
export const BUG_REPORT_DIAGNOSTICS_LOOP_LAG_LABEL =
  'Loop-lag (сред./p99/макс.)';
export const BUG_REPORT_DIAGNOSTICS_CLIENTS_LABEL = 'Клиентов на сервере';

/** Подписи метрик сцены */
export const BUG_REPORT_DIAGNOSTICS_SCENE_KIND_LABEL = 'Вид';
export const BUG_REPORT_DIAGNOSTICS_SCENE_SIZE_LABEL = 'Размер';
export const BUG_REPORT_DIAGNOSTICS_SCENE_TOKENS_LABEL = 'Токенов';
export const BUG_REPORT_DIAGNOSTICS_SCENE_LIGHTS_LABEL = 'Источников света';
export const BUG_REPORT_DIAGNOSTICS_SCENE_DRAWINGS_LABEL = 'Рисунков';
export const BUG_REPORT_DIAGNOSTICS_SCENE_AREAS_LABEL = 'Областей';
export const BUG_REPORT_DIAGNOSTICS_SCENE_TEMPLATES_LABEL =
  'Шаблонов измерений';
export const BUG_REPORT_DIAGNOSTICS_SCENE_FOG_LABEL = 'Туман войны';
export const BUG_REPORT_DIAGNOSTICS_SCENE_DARKNESS_LABEL = 'Уровень темноты';

/** Подписи метрик устройства */
export const BUG_REPORT_DIAGNOSTICS_APP_VERSION_LABEL = 'Версия приложения';
export const BUG_REPORT_DIAGNOSTICS_GPU_LABEL = 'Видеокарта';
export const BUG_REPORT_DIAGNOSTICS_CPU_LABEL = 'Ядер процессора';
export const BUG_REPORT_DIAGNOSTICS_MEMORY_LABEL = 'Память устройства';
export const BUG_REPORT_DIAGNOSTICS_HEAP_LABEL = 'Куча JS (занято/предел)';
export const BUG_REPORT_DIAGNOSTICS_SCREEN_LABEL = 'Экран';
export const BUG_REPORT_DIAGNOSTICS_VIEWPORT_LABEL = 'Окно';
export const BUG_REPORT_DIAGNOSTICS_PLATFORM_LABEL = 'Платформа';
export const BUG_REPORT_DIAGNOSTICS_USER_AGENT_LABEL = 'User-Agent';

/** Подписи режима запуска приложения */
export const BUG_REPORT_DIAGNOSTICS_ELECTRON_LABEL = 'Десктопное приложение';
export const BUG_REPORT_DIAGNOSTICS_BROWSER_LABEL = 'Браузер';

/** Подписи сырого JSON снимка */
export const BUG_REPORT_DIAGNOSTICS_RAW_LABEL = 'Показать сырой JSON';
export const BUG_REPORT_DIAGNOSTICS_COPY_LABEL = 'Копировать JSON';

/** Значение, которого нет в снимке */
export const BUG_REPORT_DIAGNOSTICS_EMPTY_VALUE = '—';

/** Подписи «да/нет» для булевых метрик снимка */
export const BUG_REPORT_DIAGNOSTICS_YES_LABEL = 'включён';
export const BUG_REPORT_DIAGNOSTICS_NO_LABEL = 'выключен';

/** Порог FPS, ниже которого частота кадров подсвечивается как проблемная */
export const BUG_REPORT_DIAGNOSTICS_FPS_WARN = 30;

/** Порог p99 задержки event-loop сервера, выше которого она проблемная (мс) */
export const BUG_REPORT_DIAGNOSTICS_LOOP_LAG_WARN_MS = 20;

/** Порог суммарного времени участка кадра за секунду, выше которого он дорогой (мс) */
export const BUG_REPORT_DIAGNOSTICS_SPAN_TOTAL_WARN_MS = 100;

/** Порог одиночного выполнения участка кадра, выше которого он рвёт кадр (мс) */
export const BUG_REPORT_DIAGNOSTICS_SPAN_MAX_WARN_MS = 8;

/** Заголовок секции машины и нагрузки сервера мира */
export const BUG_REPORT_DIAGNOSTICS_SERVER_HOST_TITLE = 'Машина сервера мира';

/** Заголовок ленты нагрузки сервера */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_TITLE =
  'Самые долгие зависания сервера за последние минуты';

/** Подпись процессора процесса сервера и машины */
export const BUG_REPORT_DIAGNOSTICS_SERVER_CPU_LABEL =
  'CPU (процесс, % ядра / машина, %)';

/** Подпись памяти процесса сервера и свободной памяти машины */
export const BUG_REPORT_DIAGNOSTICS_SERVER_RAM_LABEL =
  'RAM (процесс / свободно / всего)';

/** Подпись сборки мусора */
export const BUG_REPORT_DIAGNOSTICS_SERVER_GC_LABEL =
  'Сборка мусора (Σ / макс.)';

/** Подпись процессора машины сервера */
export const BUG_REPORT_DIAGNOSTICS_SERVER_CPU_MODEL_LABEL = 'Процессор';

/** Подпись ОС машины сервера */
export const BUG_REPORT_DIAGNOSTICS_SERVER_OS_LABEL = 'ОС';

/** Подпись среды запуска сервера */
export const BUG_REPORT_DIAGNOSTICS_SERVER_RUNTIME_LABEL = 'Среда';

/** Подпись времени работы процесса и машины */
export const BUG_REPORT_DIAGNOSTICS_SERVER_UPTIME_LABEL =
  'Работает (процесс / машина)';

/** Среда запуска сервера без Electron */
export const BUG_REPORT_DIAGNOSTICS_SERVER_HEADLESS_LABEL =
  'без Electron (VDS)';

/** Колонка ленты: за сколько секунд до отправки */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_AGO_LABEL = 'Когда';

/** Колонка ленты: максимальная задержка event-loop */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_LAG_LABEL = 'Лаг, мс';

/** Колонка ленты: процессор процесса сервера */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_PROCESS_CPU_LABEL = 'CPU проц.';

/** Колонка ленты: процессор машины */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_SYSTEM_CPU_LABEL = 'CPU маш.';

/** Колонка ленты: сборка мусора */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_GC_LABEL = 'GC, мс';

/** Колонка ленты: самое тяжёлое WS-событие интервала */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_EVENT_LABEL = 'Тяжелее всего';

/** Подпись момента снапшота: столько секунд до отправки */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_AGO_SUFFIX = 'с назад';

/** Подпись сводки ленты: сколько интервалов с зависанием */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_SUMMARY_LABEL =
  'Интервалов по 2 с с зависанием';

/**
 * Задержка event-loop, начиная с которой интервал считается зависанием, а не
 * фоновым шумом (мс). Игрок замечает задержку примерно с этого порога.
 */
export const BUG_REPORT_SERVER_STALL_MS = 200;

/**
 * Процессор процесса сервера (% одного ядра), начиная с которого зависание
 * считается делом нашего кода: JS в Node работает в одном потоке, и почти
 * целое ядро значит, что поток был занят сам.
 */
export const BUG_REPORT_SERVER_OWN_CPU_PERCENT = 70;

/** Процессор всей машины (%), начиная с которого она считается перегруженной */
export const BUG_REPORT_SERVER_MACHINE_CPU_PERCENT = 85;

/** Доля зависания, которую должна занять сборка мусора, чтобы винить её */
export const BUG_REPORT_SERVER_GC_SHARE = 0.3;

/** Сколько самых долгих зависаний показывать в ленте */
export const BUG_REPORT_SERVER_TIMELINE_ROWS = 10;

/** Порог процессора в таблицах и строках нагрузки (%) */
export const BUG_REPORT_DIAGNOSTICS_CPU_WARN_PERCENT = 80;

/** Порог сборки мусора за интервал, выше которого она заметна (мс) */
export const BUG_REPORT_DIAGNOSTICS_GC_WARN_MS = 50;

/** Заголовки вывода о причине тормозов сервера */
export const BUG_REPORT_SERVER_LAG_TITLES: Record<
  BugReportServerLagCause,
  string
> = {
  'calm': 'Сервер не зависал',
  'own-code': 'Тормозит код сервера VTTG',
  'garbage-collection': 'Тормозит сборка мусора на сервере',
  'machine-busy': 'Машину сервера заняли другие программы',
  'process-stalled': 'Сервер стоял без нагрузки',
};

/** Пояснения к выводу о причине тормозов сервера */
export const BUG_REPORT_SERVER_LAG_DESCRIPTIONS: Record<
  BugReportServerLagCause,
  string
> = {
  'calm':
    'За всю ленту сервер мира ни разу не вставал. Если игрок жаловался на задержки — ищите в клиенте (FPS, профиль кадра) или в сети.',
  'own-code':
    'Во время зависаний процесс сервера сам занимал ядро процессора. Это наша проблема: смотрите, какое событие было тяжелее всего.',
  'garbage-collection':
    'Зависания совпали с долгой сборкой мусора. Процесс держит слишком много памяти — это наша проблема (утечка или раздутый кэш).',
  'machine-busy':
    'Процесс сервера почти не работал, а процессор машины был занят. Мешали другие программы на машине, где запущен мир, — это не наша сторона.',
  'process-stalled':
    'И процесс, и машина простаивали, но сервер не отвечал. Обычно это сон или гибернация машины, медленный диск или подкачка памяти. Реже — синхронный вызов внешней программы из нашего кода.',
};

/** Цвет плашки вывода о причине тормозов сервера */
export const BUG_REPORT_SERVER_LAG_COLORS: Record<
  BugReportServerLagCause,
  'success' | 'error' | 'warning' | 'info'
> = {
  'calm': 'success',
  'own-code': 'error',
  'garbage-collection': 'error',
  'machine-busy': 'info',
  'process-stalled': 'warning',
};

/** Подпись события, которое чаще всего было самым тяжёлым во время зависаний */
export const BUG_REPORT_SERVER_LAG_SUSPECT_LABEL =
  'Чаще всего тяжелее всего было событие';

/** Единица времени в строках снимка: миллисекунды */
export const BUG_REPORT_DIAGNOSTICS_MS_UNIT = 'мс';

/** Единица памяти в строках снимка: мегабайты */
export const BUG_REPORT_DIAGNOSTICS_MB_UNIT = 'МБ';

/** Подпись самого долгого зависания в сводке ленты */
export const BUG_REPORT_DIAGNOSTICS_TIMELINE_WORST_LABEL = 'макс.';

/** Название среды выполнения сервера перед её версией */
export const BUG_REPORT_DIAGNOSTICS_NODE_LABEL = 'Node';

/** Единицы в подписи времени работы сервера: дни, часы, минуты, секунды */
export const BUG_REPORT_UPTIME_UNITS = {
  days: 'д',
  hours: 'ч',
  minutes: 'мин',
  seconds: 'с',
} as const;
