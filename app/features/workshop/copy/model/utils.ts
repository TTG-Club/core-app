import type { LocationQuery } from 'vue-router';

import { omit } from 'es-toolkit';

import {
  ENTITY_CREATE_SEGMENT,
  ENTITY_VERSION_SECTIONS,
  parseEntityEditUrl,
} from '~ui/entity-versions';

import {
  WORKSHOP_API_SECTION_PATTERN,
  WORKSHOP_BASE_URL_FIELD,
  WORKSHOP_COPY_QUERY_KEY,
  WORKSHOP_COPY_RESET_FIELDS,
} from './constants';

/**
 * Строит адрес страницы создания записи на основе открытой.
 *
 * Берёт адрес редактирования (`/workshop/classes/fighter`) и возвращает
 * `/workshop/classes/create?from=fighter`. Для адресов вне разделов мастерской
 * (статьи, новости живут в админке) возвращает `undefined`: копировать там
 * нечем.
 *
 * @param editUrl адрес редактирования записи.
 * @returns адрес создания копии или `undefined`.
 */
export function getWorkshopCopyUrl(editUrl: string): string | undefined {
  const entity = parseEntityEditUrl(editUrl);

  if (!entity) {
    return undefined;
  }

  const query = new URLSearchParams({
    [WORKSHOP_COPY_QUERY_KEY]: entity.url,
  });

  return `/workshop/${entity.section}/${ENTITY_CREATE_SEGMENT}?${query.toString()}`;
}

/**
 * Достаёт из адреса url записи, на основе которой создаётся новая.
 *
 * @param query параметры текущего маршрута.
 * @returns url исходной записи или `undefined`, если параметра нет или он пуст.
 */
export function readWorkshopCopySource(
  query: LocationQuery,
): string | undefined {
  const value = query[WORKSHOP_COPY_QUERY_KEY];

  return typeof value === 'string' && value ? value : undefined;
}

/**
 * Убирает из загруженной записи поля, которые копия не наследует.
 *
 * Убранные поля потом заполнит начальное состояние формы: так копия получает
 * пустые адрес, источник и картинки ровно в той форме, в какой их ждёт редактор.
 *
 * @param rawState запись в виде формы (`/raw`) после нормализации.
 * @param extraFields поля раздела, которые тоже нельзя копировать.
 * @returns запись без этих полей.
 */
export function omitWorkshopCopyFields(
  rawState: Record<string, unknown>,
  extraFields: ReadonlyArray<string> = [],
): Record<string, unknown> {
  return omit(rawState, [...WORKSHOP_COPY_RESET_FIELDS, ...extraFields]);
}

/**
 * Есть ли у записей раздела версии — по адресу его API (`/api/v2/classes`).
 *
 * @param actionUrl адрес API раздела.
 * @returns `true`, если копия должна стать версией исходной записи.
 */
export function isVersionedWorkshopSection(actionUrl: string): boolean {
  const section = WORKSHOP_API_SECTION_PATTERN.exec(actionUrl)?.[1];

  return !!section && ENTITY_VERSION_SECTIONS.has(section);
}

/**
 * Делает копию версией исходной записи: «Основана на» указывает на исходную,
 * а если та сама версия — на её основу. Цепочек версий нет, и сервис всё равно
 * свёл бы ссылку к корню; форма сразу показывает то, что сохранится.
 *
 * @param rawState исходная запись в виде формы (`/raw`).
 * @param sourceUrl адрес исходной записи.
 * @returns запись с заполненной основой.
 */
export function withWorkshopCopyBaseUrl(
  rawState: Record<string, unknown>,
  sourceUrl: string,
): Record<string, unknown> {
  const sourceBaseUrl = rawState[WORKSHOP_BASE_URL_FIELD];

  return {
    ...rawState,
    [WORKSHOP_BASE_URL_FIELD]:
      typeof sourceBaseUrl === 'string' && sourceBaseUrl
        ? sourceBaseUrl
        : sourceUrl,
  };
}
