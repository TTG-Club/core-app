import type {
  EffectTrigger,
  EffectTriggerAction,
  EffectTriggerEvent,
} from '~active-effects/model';

import { describe, expect, it } from 'vitest';

import {
  buildAreaShiftKindOptions,
  DEFAULT_TRIGGER_AREA_SHIFT_KIND,
  DEFAULT_TRIGGER_MOVE_DISTANCE,
  describeEffectTrigger,
  EFFECT_TRIGGER_EVENTS,
  fitActionToEvent,
  listAreaShiftKinds,
  listTriggerActionTypes,
  normalizeActiveEffects,
  normalizeLoadedActiveEffects,
  resolveEffectFormLayout,
  writeTriggerEvent,
} from '~active-effects/model';

import { createEffect, createRawEffect, stripUndefinedKeys } from './fixtures';

/** Предел переноса «Лунного луча», фт. */
const MOONBEAM_MOVE_LIMIT = 60;

/** Перенос зоны в выбранную точку: «Лунный луч». */
const POINT_SHIFT: EffectTriggerAction = {
  type: 'moveArea',
  kind: 'point',
  distance: MOONBEAM_MOVE_LIMIT,
};

/** Зона идёт за носителем: «Тьма» на предмете в руке. */
const FOLLOW_SHIFT: EffectTriggerAction = { type: 'moveArea', kind: 'follow' };

/** Окно заклинания: зону своего каста сдвигает только оно. */
const SPELL_LAYOUT = resolveEffectFormLayout(
  'spell',
  createEffect({ effectTarget: 'target' }),
);

/**
 * Строка срабатывания со сдвигом зоны.
 *
 * @param event событие строки.
 * @param action сдвиг зоны.
 * @returns строка.
 */
function createShiftTrigger(
  event: EffectTriggerEvent,
  action: EffectTriggerAction,
): EffectTrigger {
  return { id: 'trigger_shift', event, actions: [action] };
}

/**
 * Запись эффекта после круга «открыл и сохранил».
 *
 * @param action сдвиг зоны в хранимой записи.
 * @returns действия сохранённой записи.
 */
function saveShiftAction(action: unknown): unknown {
  const [savedEffect] = normalizeActiveEffects(
    normalizeLoadedActiveEffects([
      createRawEffect({
        triggers: [
          { id: 'trigger_shift', event: 'activate', actions: [action] },
        ],
      }),
    ]),
    'spell',
  );

  return stripUndefinedKeys(savedEffect?.triggers?.[0]?.actions);
}

describe('виды сдвига зоны по событиям', () => {
  it('«В выбранную точку» — только у события «При действии»', () => {
    const pointEvents = EFFECT_TRIGGER_EVENTS.filter((event) =>
      listAreaShiftKinds(event).includes('point'),
    );

    expect(pointEvents).toEqual(['activate']);
  });

  it('«За носителем» — только у события пути', () => {
    const followEvents = EFFECT_TRIGGER_EVENTS.filter((event) =>
      listAreaShiftKinds(event).includes('follow'),
    );

    expect(followEvents).toEqual(['moved']);
  });

  it('остальные виды есть у любого события, даже неизвестного', () => {
    for (const event of [...EFFECT_TRIGGER_EVENTS, undefined]) {
      expect(listAreaShiftKinds(event), event).toEqual(
        expect.arrayContaining(['away', 'toward']),
      );
    }

    expect(listAreaShiftKinds(undefined)).toEqual(['away', 'toward']);
  });

  it('список формы — те же виды с подписями', () => {
    expect(buildAreaShiftKindOptions('activate')).toEqual([
      { value: 'away', label: 'От получателя' },
      { value: 'toward', label: 'К получателю' },
      { value: 'point', label: 'В выбранную точку' },
    ]);
  });

  it('в окне заклинания у «При действии» есть действие «Сдвинуть зону»', () => {
    expect(SPELL_LAYOUT.triggerEvents).toContain('activate');

    expect(listTriggerActionTypes(SPELL_LAYOUT, 'activate')).toContain(
      'moveArea',
    );
  });
});

describe('сдвиг зоны при смене события', () => {
  it('возможный на событии вид не меняется', () => {
    expect(fitActionToEvent(POINT_SHIFT, 'activate')).toBe(POINT_SHIFT);
    expect(fitActionToEvent(FOLLOW_SHIFT, 'moved')).toBe(FOLLOW_SHIFT);

    const awayShift: EffectTriggerAction = { type: 'moveArea', kind: 'away' };

    expect(fitActionToEvent(awayShift, 'turnStart')).toBe(awayShift);
  });

  it('действия без сдвига зоны не меняются', () => {
    const killAction: EffectTriggerAction = { type: 'kill' };

    expect(fitActionToEvent(killAction, 'turnStart')).toBe(killAction);
  });

  it('в строке: «в точку» и «за носителем» возвращаются к виду по умолчанию', () => {
    expect(
      writeTriggerEvent(
        createShiftTrigger('activate', POINT_SHIFT),
        'turnStart',
        SPELL_LAYOUT,
      ).actions,
    ).toEqual([{ ...POINT_SHIFT, kind: DEFAULT_TRIGGER_AREA_SHIFT_KIND }]);

    expect(
      writeTriggerEvent(
        createShiftTrigger('moved', FOLLOW_SHIFT),
        'activate',
        SPELL_LAYOUT,
      ).actions,
    ).toEqual([{ ...FOLLOW_SHIFT, kind: DEFAULT_TRIGGER_AREA_SHIFT_KIND }]);
  });

  it('в вариантах — то же правило, что и в строке', () => {
    const trigger: EffectTrigger = {
      id: 'trigger_variants',
      event: 'moved',
      actions: [],
      variants: [
        {
          id: 'variant_follow',
          label: 'За носителем',
          actions: [FOLLOW_SHIFT],
        },
        { id: 'variant_point', label: 'В точку', actions: [POINT_SHIFT] },
      ],
    };

    const variantActions = writeTriggerEvent(
      trigger,
      'turnStart',
      SPELL_LAYOUT,
    ).variants?.map((variant) => variant.actions);

    expect(variantActions).toEqual([
      [{ ...FOLLOW_SHIFT, kind: DEFAULT_TRIGGER_AREA_SHIFT_KIND }],
      [{ ...POINT_SHIFT, kind: DEFAULT_TRIGGER_AREA_SHIFT_KIND }],
    ]);
  });
});

describe('запись сдвига «в выбранную точку»', () => {
  it('открывается и сохраняется без потерь — с пределом и без него', () => {
    const shiftWithoutLimit = { type: 'moveArea', kind: 'point' };

    expect(saveShiftAction(POINT_SHIFT)).toEqual([POINT_SHIFT]);
    expect(saveShiftAction(shiftWithoutLimit)).toEqual([shiftWithoutLimit]);
  });

  it('фраза называет предел, без числа — расстояние по умолчанию', () => {
    /**
     * Описание строки с переносом зоны.
     *
     * @param action перенос зоны.
     * @returns фраза срабатывания.
     */
    const describeShift = (action: EffectTriggerAction): string =>
      describeEffectTrigger(createShiftTrigger('activate', action), {
        formatDc: (save) => `Сл ${save.dc}`,
      });

    expect(describeShift(POINT_SHIFT)).toContain(
      `переносит зону в выбранную точку, до ${MOONBEAM_MOVE_LIMIT} фт`,
    );

    expect(describeShift({ type: 'moveArea', kind: 'point' })).toContain(
      `переносит зону в выбранную точку, до ${DEFAULT_TRIGGER_MOVE_DISTANCE} фт`,
    );
  });
});
