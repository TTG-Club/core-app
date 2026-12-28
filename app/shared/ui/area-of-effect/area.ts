/**
 * Область воздействия — одна и та же у заклинания и у записи существа: бэкенд
 * хранит её одной моделью и одинаково отдаёт в VTTG.
 *
 * Какие размеры есть у формы области, как они подписаны и какие уходят в
 * запрос, решает карта `AREA_OF_EFFECT_FIELDS`: редакторы и сохранение читают
 * её, а своих условий на форму не заводят.
 */

import { z } from 'zod';

import {
  AREA_OF_EFFECT_FIELDS,
  AREA_OF_EFFECT_UNKNOWN_SHAPE_FIELDS,
} from './constants';

/** Форма области — словарь `AreaOfEffectType` бэкенда. */
export type AreaOfEffectShape =
  | 'CONE'
  | 'CUBE'
  | 'CYLINDER'
  | 'EMANATION'
  | 'LINE'
  | 'SPHERE';

/** Область воздействия в форме; размеры — в футах. */
export interface AreaOfEffect {
  type: string | undefined;
  /** Главный размер: радиус, длина, сторона или расстояние. */
  value1: number | undefined;
  /** Ширина линии либо высота цилиндра. */
  value2: number | undefined;
  /**
   * Высота линии и куба: второй размер у линии занят шириной, а у куба высота
   * обычно равна стороне. Ноль — осмысленное значение «только по земле», а не
   * пропуск. У цилиндра высота по-прежнему лежит в `value2`.
   */
  height: number | undefined;
}

/** Ключ размера области. */
export type AreaOfEffectSizeKey = Exclude<keyof AreaOfEffect, 'type'>;

/** Размер, который есть у формы области. */
export interface AreaOfEffectField {
  key: AreaOfEffectSizeKey;
  label: string;
  /** Подсказка под полем. */
  help?: string;
  /** Подсказка, нужная, только пока поле не заполнено. */
  emptyHelp?: string;
}

/**
 * Создаёт незаполненную область: все ключи на месте, редактор пишет в них
 * через v-model.
 *
 * @returns область без формы и размеров.
 */
export function createEmptyAreaOfEffect(): AreaOfEffect {
  return {
    type: undefined,
    value1: undefined,
    value2: undefined,
    height: undefined,
  };
}

/**
 * Проверяет, что форма области известна карте размеров.
 *
 * @param type форма из справочника.
 * @returns `true`, если размеры этой формы описаны.
 */
function isAreaOfEffectShape(type: string): type is AreaOfEffectShape {
  return Object.hasOwn(AREA_OF_EFFECT_FIELDS, type);
}

/**
 * Размеры, которые есть у формы области, — в порядке показа.
 *
 * Без формы размеров нет: их не к чему приложить. Форма, которой карта не
 * знает, — новая запись справочника: у неё остаётся главный размер, он есть у
 * любой формы.
 *
 * @param type форма области.
 * @returns описания размеров.
 */
export function getAreaOfEffectFields(
  type: string | undefined,
): ReadonlyArray<AreaOfEffectField> {
  if (!type) {
    return [];
  }

  return isAreaOfEffectShape(type)
    ? AREA_OF_EFFECT_FIELDS[type]
    : AREA_OF_EFFECT_UNKNOWN_SHAPE_FIELDS;
}

/**
 * Меняет форму области. Второй размер при этом сбрасывается: у линии он —
 * ширина, у цилиндра — высота, и прежнее число молча получило бы другой смысл.
 * Главный размер и высота значат одно и то же у любой формы и остаются.
 *
 * @param area область из формы.
 * @param type новая форма; пусто — форму сняли.
 * @returns область с новой формой.
 */
export function changeAreaOfEffectShape(
  area: AreaOfEffect,
  type: string | undefined,
): AreaOfEffect {
  return area.type === type ? area : { ...area, type, value2: undefined };
}

/**
 * Готовит область к отправке: остаются только размеры, которые есть у её
 * формы. Поле, скрытое сменой формы, держит прежнее число, и без отбора ширина
 * линии уехала бы вместе со сферой.
 *
 * Размеры отбираются по форме, а не по заполненности: ноль высоты значим и
 * обязан дойти до бэкенда.
 *
 * @param area область из формы.
 * @returns область для запроса; незаполненная, если форма не выбрана.
 */
export function normalizeAreaOfEffect(area: AreaOfEffect): AreaOfEffect {
  const sizeKeys = getAreaOfEffectFields(area.type).map((field) => field.key);

  return {
    type: area.type || undefined,
    value1: sizeKeys.includes('value1') ? area.value1 : undefined,
    value2: sizeKeys.includes('value2') ? area.value2 : undefined,
    height: sizeKeys.includes('height') ? area.height : undefined,
  };
}

/** Схема области из «сырого» ответа: битый размер не должен ронять соседние. */
const loadedAreaOfEffectSchema = z
  .object({
    type: z.string().nullish().catch(null),
    value1: z.number().nullish().catch(null),
    value2: z.number().nullish().catch(null),
    height: z.number().nullish().catch(null),
  })
  .nullish()
  .catch(null);

/**
 * Восстанавливает область из ответа `/raw`. У записей, сохранённых до появления
 * высоты, поля `height` нет — оно остаётся незаполненным.
 *
 * @param raw значение поля `areaOfEffect`.
 * @returns область для формы; незаполненная, если поля не было.
 */
export function parseLoadedAreaOfEffect(raw: unknown): AreaOfEffect {
  const parsed = loadedAreaOfEffectSchema.parse(raw);

  return {
    type: parsed?.type ?? undefined,
    value1: parsed?.value1 ?? undefined,
    value2: parsed?.value2 ?? undefined,
    height: parsed?.height ?? undefined,
  };
}
