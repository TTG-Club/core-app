/** Адрес редактирования записи: `/workshop/<раздел>/<адрес записи>`. */
export const ENTITY_EDIT_PATH_PATTERN = /^\/workshop\/([a-z-]+)\/([^/?#]+)$/;

/** Адрес страницы создания внутри раздела мастерской. */
export const ENTITY_CREATE_SEGMENT = 'create';

/** Адрес API версий записи: `/api/v2/versions/<раздел>/<адрес>`. */
export const ENTITY_VERSIONS_API_PATH = '/api/v2/versions';

/** Префикс ключа загрузки версий: к нему дописываются раздел и адрес. */
export const ENTITY_VERSIONS_KEY_PREFIX = 'entity-versions';

/**
 * Разделы каталога, у записей которых бывают версии. Источники, статьи и
 * прочее версий не имеют, и запрос за ними не уходит.
 */
export const ENTITY_VERSION_SECTIONS: ReadonlySet<string> = new Set([
  'backgrounds',
  'bastions',
  'bestiary',
  'classes',
  'feats',
  'glossary',
  'items',
  'magic-items',
  'species',
  'spells',
]);

/** Подписи переключателя версий. */
export const ENTITY_VERSION_LABELS = {
  current: 'Открыта эта версия',
  open: 'Открыть версию',
  base: 'основа',
} as const;
