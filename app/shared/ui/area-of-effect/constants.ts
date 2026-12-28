import type { AreaOfEffectField, AreaOfEffectShape } from './area';

/**
 * Размеры каждой формы области: какие поля показать, как подписать и что
 * отправить. Карта одна на заклинание и на запись существа: разойдись условия
 * по редакторам, одна и та же область сохранялась бы по-разному.
 */
export const AREA_OF_EFFECT_FIELDS: Record<
  AreaOfEffectShape,
  ReadonlyArray<AreaOfEffectField>
> = {
  CONE: [{ key: 'value1', label: 'Длина, фт' }],
  CUBE: [
    { key: 'value1', label: 'Сторона, фт' },
    {
      key: 'height',
      label: 'Высота, фт',
      help: 'Пусто — по стороне куба, 0 — только по земле',
    },
  ],
  CYLINDER: [
    { key: 'value1', label: 'Радиус, фт' },
    {
      key: 'value2',
      label: 'Высота, фт',
      emptyHelp: 'Без высоты область в VTTG займёт весь этаж',
    },
  ],
  EMANATION: [{ key: 'value1', label: 'Расстояние, фт' }],
  LINE: [
    { key: 'value1', label: 'Длина, фт' },
    { key: 'value2', label: 'Ширина, фт' },
    {
      key: 'height',
      label: 'Высота, фт',
      help: 'Высота стены. Пусто — в VTTG область займёт весь этаж',
    },
  ],
  SPHERE: [{ key: 'value1', label: 'Радиус, фт' }],
};

/** Размеры формы, которой карта ещё не знает: главный есть у любой. */
export const AREA_OF_EFFECT_UNKNOWN_SHAPE_FIELDS: ReadonlyArray<AreaOfEffectField> =
  [{ key: 'value1', label: 'Размер, фт' }];

/** Наименьший размер области, фт. Ноль высоты — «только по земле». */
export const AREA_OF_EFFECT_SIZE_MIN = 0;

/** Подсказка внутри пустого поля размера. */
export const AREA_OF_EFFECT_SIZE_PLACEHOLDER = 'Например: 20';
