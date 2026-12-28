import type { AreaOfEffect } from '~ui/area-of-effect';

import { describe, expect, it } from 'vitest';

import {
  createEmptyCreatureActionEffect,
  CREATURE_ACTION_EFFECT_CONTEXTS,
  normalizeCreatureActionEffect,
  normalizeLoadedCreatureActions,
} from '~bestiary/model';
import {
  createEmptySpellEffect,
  normalizeLoadedSpell,
  normalizeSpellEffect,
} from '~spells/model';
import {
  changeAreaOfEffectShape,
  createEmptyAreaOfEffect,
  getAreaOfEffectFields,
} from '~ui/area-of-effect';

import { stripUndefinedKeys } from '../active-effects/fixtures';

/** Область, в которой после смен формы остались все размеры сразу. */
const LEFTOVER_SIZES = { value1: 60, value2: 5, height: 20 };

/** Место, где редактируется область: заклинание либо действие существа. */
interface AreaOwner {
  title: string;
  /** Область в форме после открытия записи из `/raw`. */
  load: (rawArea: unknown) => unknown;
  /** Область в теле запроса — без неопределённых ключей. */
  save: (area: AreaOfEffect) => unknown;
}

const AREA_OWNERS: Array<AreaOwner> = [
  {
    title: 'заклинание',
    load: (rawArea) =>
      normalizeLoadedSpell({
        effect: { targetType: 'AREA', areaOfEffect: rawArea },
      }).effect,
    save: (area) =>
      stripUndefinedKeys(
        normalizeSpellEffect({
          ...createEmptySpellEffect(),
          targetType: 'AREA',
          areaOfEffect: area,
        })?.areaOfEffect,
      ),
  },
  {
    title: 'действие существа',
    load: (rawArea) => {
      const [action] = normalizeLoadedCreatureActions([
        { effect: { areaOfEffect: rawArea } },
      ]);

      return action && typeof action === 'object' && 'effect' in action
        ? action.effect
        : undefined;
    },
    save: (area) =>
      stripUndefinedKeys(
        normalizeCreatureActionEffect(
          { ...createEmptyCreatureActionEffect(), areaOfEffect: area },
          CREATURE_ACTION_EFFECT_CONTEXTS.actions,
        ).areaOfEffect,
      ),
  },
];

describe.each(AREA_OWNERS)('область воздействия: $title', ({ load, save }) => {
  it('старая запись без высоты открывается с пустым полем', () => {
    expect(load({ type: 'LINE', value1: 60, value2: 1 })).toMatchObject({
      areaOfEffect: { type: 'LINE', value1: 60, value2: 1, height: undefined },
    });
  });

  it('запись без области открывается с незаполненной', () => {
    expect(load(null)).toMatchObject({
      areaOfEffect: createEmptyAreaOfEffect(),
    });
  });

  it('высота из записи поднимается в форму, ноль — тоже', () => {
    expect(
      load({ type: 'LINE', value1: 60, value2: 1, height: 20 }),
    ).toMatchObject({ areaOfEffect: { height: 20 } });

    expect(load({ type: 'CUBE', value1: 10, height: 0 })).toMatchObject({
      areaOfEffect: { height: 0 },
    });
  });

  it('битая высота не роняет остальные размеры', () => {
    expect(load({ type: 'CUBE', value1: 10, height: 'высоко' })).toMatchObject({
      areaOfEffect: { type: 'CUBE', value1: 10, height: undefined },
    });
  });

  it.each([
    {
      type: 'CYLINDER',
      saved: { type: 'CYLINDER', value1: 60, value2: 5 },
    },
    {
      type: 'LINE',
      saved: { type: 'LINE', value1: 60, value2: 5, height: 20 },
    },
    { type: 'CUBE', saved: { type: 'CUBE', value1: 60, height: 20 } },
    { type: 'SPHERE', saved: { type: 'SPHERE', value1: 60 } },
    { type: 'CONE', saved: { type: 'CONE', value1: 60 } },
    { type: 'EMANATION', saved: { type: 'EMANATION', value1: 60 } },
  ])('$type: уходят только размеры этой формы', ({ type, saved }) => {
    expect(save({ type, ...LEFTOVER_SIZES })).toEqual(saved);
  });

  it('нулевая высота куба — «только по земле» — доходит до запроса', () => {
    expect(
      save({ type: 'CUBE', value1: 10, value2: undefined, height: 0 }),
    ).toEqual({ type: 'CUBE', value1: 10, height: 0 });
  });

  it('незаполненная высота в запрос не пишется', () => {
    expect(
      save({ ...createEmptyAreaOfEffect(), type: 'LINE', value1: 60 }),
    ).toEqual({ type: 'LINE', value1: 60 });

    expect(
      save({ ...createEmptyAreaOfEffect(), type: 'CYLINDER', value1: 20 }),
    ).toEqual({ type: 'CYLINDER', value1: 20 });
  });
});

describe('область действия существа без формы', () => {
  it('сбрасывается вместе с размерами', () => {
    const { areaOfEffect } = normalizeCreatureActionEffect(
      {
        ...createEmptyCreatureActionEffect(),
        areaOfEffect: { type: undefined, ...LEFTOVER_SIZES },
      },
      CREATURE_ACTION_EFFECT_CONTEXTS.actions,
    );

    expect(areaOfEffect).toEqual(createEmptyAreaOfEffect());
  });
});

describe('область заклинания, сохранённого до появления `effect`', () => {
  it('поднимается из старого поля записи', () => {
    expect(
      normalizeLoadedSpell({
        areaOfEffect: { type: 'CYLINDER', value1: 20, value2: 40 },
      }).effect,
    ).toMatchObject({
      areaOfEffect: {
        type: 'CYLINDER',
        value1: 20,
        value2: 40,
        height: undefined,
      },
    });
  });
});

describe('смена формы области', () => {
  const wall = { type: 'LINE', ...LEFTOVER_SIZES };

  it('ширина линии не становится высотой цилиндра', () => {
    expect(changeAreaOfEffectShape(wall, 'CYLINDER')).toEqual({
      type: 'CYLINDER',
      value1: 60,
      value2: undefined,
      height: 20,
    });
  });

  it('выбор той же формы ничего не стирает', () => {
    expect(changeAreaOfEffectShape(wall, 'LINE')).toEqual(wall);
  });
});

describe('поля размеров по форме области', () => {
  it.each([
    ['CYLINDER', ['Радиус, фт', 'Высота, фт']],
    ['LINE', ['Длина, фт', 'Ширина, фт', 'Высота, фт']],
    ['CUBE', ['Сторона, фт', 'Высота, фт']],
    ['SPHERE', ['Радиус, фт']],
    ['EMANATION', ['Расстояние, фт']],
    ['CONE', ['Длина, фт']],
  ])('%s подписана своими словами', (type, labels) => {
    expect(getAreaOfEffectFields(type).map((field) => field.label)).toEqual(
      labels,
    );
  });

  it('без формы полей нет, у незнакомой остаётся главный размер', () => {
    expect(getAreaOfEffectFields(undefined)).toEqual([]);

    expect(getAreaOfEffectFields('PYRAMID').map((field) => field.key)).toEqual([
      'value1',
    ]);
  });
});
