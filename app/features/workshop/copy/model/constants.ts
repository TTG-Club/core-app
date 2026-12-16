/**
 * Параметр адреса страницы создания: url записи, на основе которой заводится
 * новая (`/workshop/classes/create?from=fighter`).
 */
export const WORKSHOP_COPY_QUERY_KEY = 'from';

/**
 * Поля, которые копия не забирает у исходной записи, а получает начальными.
 *
 * Адрес обязан быть своим, а источник, версия SRD и картинки описывают именно
 * исходную запись: класс из WoW получает умения из PHB, но не его страницу в
 * книге и не его обложку. После выбора источника адрес соберётся заново из
 * английского названия и аббревиатуры источника.
 */
export const WORKSHOP_COPY_RESET_FIELDS: ReadonlyArray<string> = [
  'url',
  'source',
  'srdVersion',
  'image',
  'imageFrame',
  'gallery',
];

/** Подписи копирования записи. */
export const WORKSHOP_COPY_LABELS = {
  button: 'Создать на основе',
  loadedTitle: 'Форма заполнена по записи',
  loadedDescription:
    'Укажи источник, адрес и картинки новой записи — они не копируются.',
  errorTitle: 'Не удалось скопировать запись',
  errorDescription: 'Исходная запись не загрузилась, форма открыта пустой.',
} as const;

/** Раздел в адресе API формы: `/api/v2/magic-items` → `magic-items`. */
export const WORKSHOP_API_SECTION_PATTERN = /^\/api\/v2\/([a-z-]+)$/;

/** Поле формы «Основана на»: адрес записи-основы в том же разделе. */
export const WORKSHOP_BASE_URL_FIELD = 'baseUrl';
