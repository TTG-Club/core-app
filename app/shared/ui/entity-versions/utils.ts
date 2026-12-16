import type { EntityVersion } from './schema';

import {
  ENTITY_CREATE_SEGMENT,
  ENTITY_EDIT_PATH_PATTERN,
  ENTITY_VERSION_LABELS,
  ENTITY_VERSION_SECTIONS,
} from './constants';

/** Запись каталога, разобранная из адреса её редактирования. */
export interface EntityPath {
  /** Раздел: `classes`, `magic-items` и т. д. — он же сегмент пути API. */
  section: string;
  /** Адрес записи в разделе. */
  url: string;
}

/**
 * Разбирает адрес редактирования записи (`/workshop/classes/fighter`) на
 * раздел и адрес записи.
 *
 * @param editUrl адрес редактирования записи.
 * @returns раздел и адрес; `undefined` для адресов вне разделов мастерской и
 * для страницы создания.
 */
export function parseEntityEditUrl(editUrl: string): EntityPath | undefined {
  const match = ENTITY_EDIT_PATH_PATTERN.exec(editUrl);

  const section = match?.[1];
  const url = match?.[2];

  if (!section || !url || url === ENTITY_CREATE_SEGMENT) {
    return undefined;
  }

  return { section, url };
}

/**
 * Запись, версии которой можно показать, по адресу её редактирования
 * (`/workshop/classes/paladin-phb`).
 *
 * @param editUrl адрес редактирования записи.
 * @returns раздел и адрес записи; `undefined`, если у раздела версий не бывает.
 */
export function getVersionedEntity(
  editUrl: string | undefined,
): EntityPath | undefined {
  const entity = editUrl ? parseEntityEditUrl(editUrl) : undefined;

  return entity && ENTITY_VERSION_SECTIONS.has(entity.section)
    ? entity
    : undefined;
}

/**
 * Подпись бейджа версии: метка источника (`PHB`, `WoW`), а без источника —
 * название версии.
 *
 * @param version версия записи.
 * @returns подпись бейджа.
 */
export function getVersionLabel(version: EntityVersion): string {
  return version.source?.name.label || version.name.rus;
}

/**
 * Подсказка бейджа версии: название записи и источник, у основы — пометка.
 *
 * @param version версия записи.
 * @returns текст подсказки.
 */
export function getVersionTooltip(version: EntityVersion): string {
  const source = version.source?.name.rus;
  const base = version.base ? ` · ${ENTITY_VERSION_LABELS.base}` : '';

  return source
    ? `${version.name.rus} — ${source}${base}`
    : `${version.name.rus}${base}`;
}
