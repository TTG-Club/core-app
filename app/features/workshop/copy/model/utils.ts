import type { LocationQuery } from 'vue-router';

import { omit } from 'es-toolkit';

import {
  WORKSHOP_COPY_QUERY_KEY,
  WORKSHOP_COPY_RESET_FIELDS,
  WORKSHOP_CREATE_SEGMENT,
  WORKSHOP_ENTITY_PATH_PATTERN,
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
  const match = WORKSHOP_ENTITY_PATH_PATTERN.exec(editUrl);

  const section = match?.[1];
  const entityUrl = match?.[2];

  if (!section || !entityUrl || entityUrl === WORKSHOP_CREATE_SEGMENT) {
    return undefined;
  }

  const query = new URLSearchParams({
    [WORKSHOP_COPY_QUERY_KEY]: entityUrl,
  });

  return `/workshop/${section}/${WORKSHOP_CREATE_SEGMENT}?${query.toString()}`;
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
