import type { EffectFormContext } from '~active-effects/model';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_EFFECT_CHANGE_PRIORITY,
  describeEffectChangeValueError,
  describeTriggerCondition,
  EFFECT_FORM_CONTEXT,
  listInertEffectFields,
  normalizeActiveEffects,
  normalizeLoadedActiveEffects,
  readTriggerConditionParts,
  resolveEffectFormLayout,
  upgradeEffectDraft,
  writeTriggerCondition,
} from '~active-effects/model';

import { stripUndefinedKeys } from './fixtures';

/**
 * Эталонные наборы безоружного удара (этапы 5–6) — данные из сценариев
 * US16–US29 системы dnd5e-2024 (`tests/scenarios/unarmedStrike.test.mjs`) в
 * том виде, в каком их сохраняет редактор эффектов системы. Строки условий —
 * дословно из её констант.
 */

/** Условие «Оружие: безоружный удар». */
const UNARMED_STRIKE_WEAPON = 'weapon.baseType === "unarmed-strike"';

/** Условие листа «без доспеха и без щита». */
const NO_ARMOR_NO_SHIELD = 'self.armor === "none" && self.armor === "noShield"';

/** Условие замен «Боевых искусств». */
const MARTIAL_ARTS_WEAPON = `${UNARMED_STRIKE_WEAPON} && ${NO_ARMOR_NO_SHIELD}`;

/** Оружие монаха: простое рукопашное, без доспеха и щита. */
const MONK_SIMPLE_WEAPON = `weapon.category === "simple" && weapon.rangeType === "melee" && ${NO_ARMOR_NO_SHIELD}`;

/** Оружие монаха: воинское рукопашное лёгкое, без доспеха и щита. */
const MONK_MARTIAL_LIGHT_WEAPON = `weapon.category === "martial" && weapon.rangeType === "melee" && weapon.property === "light" && ${NO_ARMOR_NO_SHIELD}`;

/** Кость «Боевых искусств» по уровню монаха. */
const MARTIAL_ARTS_DICE = '1к(6 + 2 * steps(@classLevel, 5, 11, 17))';

/** Попадание безоружным ударом. */
const UNARMED_HIT = 'attack.landed === true && attack.kind === "unarmed"';

/** Попадание рукопашным оружием или кулаком. */
const MELEE_HIT = 'attack.landed === true && attack.kind === "melee"';

/** Попадание ударом из запаса «Шквала ударов». */
const FLURRY_HIT = 'attack.landed === true && attack.flurry === true';

/** Сл приёмов монаха: 8 + бонус мастерства + Мудрость. */
const MONK_DC_FORMULA = '8 + @prof + @mod.wis';

/**
 * Сл числом у спасброска срабатывания со Сл формулой. В тестах системы — 0,
 * но окно эффекта и системы, и сайта у умения поднимает её до наименьшей
 * (1): 0 значит «Сл источника» только у применяемого на цель. Считается всё
 * равно формула — число лишь запасное.
 */
const EDITOR_SAVE_DC = 1;

/** Раз в ход. */
const ONCE_PER_TURN = { max: 1, per: 'turn' };

/** Цена — очко сосредоточенности. */
const FOCUS_POINT = [{ kind: 'counter', counter: 'focus' }];

/**
 * Сохранённый эффект умения: поля, которые пишет редактор, и свои.
 *
 * @param fields поля эффекта.
 * @returns эффект как данные.
 */
function createStoredEffect(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  return {
    description: '',
    disabled: false,
    origin: 'feature',
    transfer: false,
    duration: { type: 'permanent' },
    effectTarget: 'self',
    changes: [],
    flags: [],
    ...fields,
  };
}

/**
 * Строка модификатора с приоритетом по умолчанию.
 *
 * @param key ключ строки.
 * @param mode режим.
 * @param changeValue значение.
 * @param condition условие строки.
 * @returns строка как данные.
 */
function createStoredChange(
  key: string,
  mode: string,
  changeValue: string,
  condition?: string,
): Record<string, unknown> {
  return {
    key,
    mode,
    value: changeValue,
    ...(condition ? { condition } : {}),
    priority: DEFAULT_EFFECT_CHANGE_PRIORITY,
  };
}

/** Наборы: название — эффекты записи. */
const UNARMED_STRIKE_SETS: ReadonlyArray<
  [string, ReadonlyArray<Record<string, unknown>>]
> = [
  [
    'Боевые искусства: кулак, оружие монаха, условие эффекта «без доспеха и щита»',
    [
      createStoredEffect({
        id: 'monk-martial-arts',
        name: 'Боевые искусства',
        rollCondition: NO_ARMOR_NO_SHIELD,
        changes: [
          createStoredChange(
            'weapon.damageDice',
            'upgrade',
            MARTIAL_ARTS_DICE,
            MARTIAL_ARTS_WEAPON,
          ),
          createStoredChange(
            'weapon.attackAbility',
            'override',
            'strength, dexterity',
            MARTIAL_ARTS_WEAPON,
          ),
          createStoredChange(
            'weapon.damageDice',
            'upgrade',
            MARTIAL_ARTS_DICE,
            MONK_SIMPLE_WEAPON,
          ),
          createStoredChange(
            'weapon.attackAbility',
            'override',
            'strength, dexterity',
            MONK_SIMPLE_WEAPON,
          ),
          createStoredChange(
            'weapon.damageDice',
            'upgrade',
            MARTIAL_ARTS_DICE,
            MONK_MARTIAL_LIGHT_WEAPON,
          ),
          createStoredChange(
            'weapon.attackAbility',
            'override',
            'strength, dexterity',
            MONK_MARTIAL_LIGHT_WEAPON,
          ),
        ],
        flags: ['unarmed.bonusAction'],
      }),
    ],
  ],
  [
    'Шквал ударов: кнопка кладёт запас бесплатных ударов до конца хода',
    [
      createStoredEffect({
        id: 'monk-flurry-of-blows',
        name: 'Шквал ударов',
        activation: { mode: 'use', counter: 'focus', cost: 'bonus' },
        duration: { type: 'turn', turnAnchor: 'carrier', turnTiming: 'end' },
        turnCurrent: true,
        changes: [
          createStoredChange(
            'unarmed.freeStrikes',
            'add',
            '2 + steps(@classLevel, 10)',
          ),
        ],
      }),
    ],
  ],
  [
    'Оглушающий удар: рукопашным оружием или кулаком, раз в ход за очко',
    [
      createStoredEffect({
        id: 'monk-stunning-strike',
        name: 'Оглушающий удар',
        triggers: [
          {
            id: 'trigger_stunning_strike',
            event: 'attackRoll',
            role: 'attacker',
            recipient: 'other',
            condition: MELEE_HIT,
            limit: ONCE_PER_TURN,
            pay: FOCUS_POINT,
            save: {
              ability: 'constitution',
              dc: EDITOR_SAVE_DC,
              dcFormula: MONK_DC_FORMULA,
            },
            actions: [
              {
                type: 'applyCondition',
                conditionKey: 'stunned',
                duration: { type: 'turn', value: 1 },
                on: 'failed',
              },
            ],
          },
        ],
      }),
    ],
  ],
  [
    'Техника открытой ладони: сбить с ног и оттолкнуть ударом из запаса',
    [
      createStoredEffect({
        id: 'monk-open-hand-technique',
        name: 'Техника открытой ладони',
        triggers: [
          {
            id: 'trigger_topple',
            event: 'attackRoll',
            role: 'attacker',
            recipient: 'other',
            condition: FLURRY_HIT,
            save: {
              ability: 'dexterity',
              dc: EDITOR_SAVE_DC,
              dcFormula: MONK_DC_FORMULA,
            },
            actions: [
              { type: 'applyCondition', conditionKey: 'prone', on: 'failed' },
            ],
          },
          {
            id: 'trigger_push',
            event: 'attackRoll',
            role: 'attacker',
            recipient: 'other',
            condition: FLURRY_HIT,
            save: {
              ability: 'strength',
              dc: EDITOR_SAVE_DC,
              dcFormula: MONK_DC_FORMULA,
            },
            actions: [
              { type: 'move', kind: 'push', distance: 15, on: 'failed' },
            ],
          },
        ],
      }),
    ],
  ],
  [
    'Рука вреда: при попадании кулаком — очко, некротический урон',
    [
      createStoredEffect({
        id: 'monk-hand-of-harm',
        name: 'Рука вреда',
        triggers: [
          {
            id: 'trigger_hand_of_harm',
            event: 'attackRoll',
            role: 'attacker',
            recipient: 'other',
            condition: UNARMED_HIT,
            limit: ONCE_PER_TURN,
            pay: FOCUS_POINT,
            actions: [
              {
                type: 'damage',
                parts: [
                  {
                    formula: `${MARTIAL_ARTS_DICE} + @mod.wis@dmg.necrotic`,
                    target: 'selected',
                  },
                ],
              },
            ],
          },
        ],
      }),
    ],
  ],
  [
    'Драчун в таверне: кость к4, переброс единиц, толчок раз в ход',
    [
      createStoredEffect({
        id: 'effect-tavern-brawler-phb',
        name: 'Драчун в таверне',
        changes: [
          createStoredChange(
            'weapon.damageDice',
            'upgrade',
            '1к4',
            UNARMED_STRIKE_WEAPON,
          ),
          createStoredChange(
            'damageDice.reroll',
            'add',
            '1',
            'attack.unarmed === true',
          ),
        ],
        triggers: [
          {
            id: 'trigger_tavern_brawler_push',
            event: 'attackRoll',
            role: 'attacker',
            recipient: 'other',
            condition: UNARMED_HIT,
            limit: ONCE_PER_TURN,
            ask: true,
            actions: [
              { type: 'move', kind: 'push', distance: 5, on: 'always' },
            ],
          },
        ],
      }),
    ],
  ],
  [
    'Борец: удар и захват, преимущество по своему схваченному',
    [
      createStoredEffect({
        id: 'grappler-punch-and-grab',
        name: 'Борец: удар и захват',
        triggers: [
          {
            id: 'trigger_punch_and_grab',
            event: 'attackRoll',
            role: 'attacker',
            recipient: 'other',
            condition: UNARMED_HIT,
            limit: ONCE_PER_TURN,
            ask: true,
            save: {
              ability: 'strength',
              altAbilities: ['dexterity'],
              dc: EDITOR_SAVE_DC,
              dcFormula: '8 + @prof + @mod.str',
            },
            actions: [
              {
                type: 'applyCondition',
                conditionKey: 'grappled',
                on: 'failed',
              },
            ],
          },
        ],
      }),
      createStoredEffect({
        id: 'grappler-advantage',
        name: 'Борец: преимущество',
        rollCondition: 'target.grappledBySelf',
        flags: ['attack.advantage'],
      }),
    ],
  ],
  [
    'Сражение голыми руками (unarmed-fighting-phb): к6, с пустыми руками к8',
    [
      createStoredEffect({
        id: 'effect-unarmed-fighting-phb-dice',
        name: 'Безоружный бой: кость',
        changes: [
          createStoredChange(
            'weapon.damageDice',
            'upgrade',
            '1к6',
            UNARMED_STRIKE_WEAPON,
          ),
          createStoredChange(
            'weapon.damageDice',
            'upgrade',
            '1к8',
            `${UNARMED_STRIKE_WEAPON} && self.weapon === "none" && self.armor === "noShield"`,
          ),
        ],
      }),
    ],
  ],
  [
    'Божественная кара: при попадании рукопашным или кулаком — ячейка',
    [
      createStoredEffect({
        id: 'divine-smite',
        name: 'Божественная кара',
        triggers: [
          {
            id: 'trigger_smite',
            event: 'attackRoll',
            role: 'attacker',
            recipient: 'other',
            cost: 'bonus',
            condition: MELEE_HIT,
            pay: [{ kind: 'spellSlot' }],
            actions: [
              {
                type: 'damage',
                parts: [
                  {
                    formula: '(1 + @paid.slotLevel)к8@dmg.radiant',
                    target: 'selected',
                  },
                ],
              },
            ],
          },
        ],
      }),
    ],
  ],
];

/** Место формы наборов: умение класса или черта. */
const FEATURE_CONTEXT: EffectFormContext = EFFECT_FORM_CONTEXT.feature;

/**
 * Условия срабатываний набора.
 *
 * @param storedEffects эффекты набора.
 * @returns строки условий.
 */
function listTriggerConditions(
  storedEffects: ReadonlyArray<Record<string, unknown>>,
): string[] {
  return normalizeLoadedActiveEffects(storedEffects).flatMap((effect) =>
    (effect.triggers ?? []).flatMap((trigger) =>
      trigger.condition ? [trigger.condition] : [],
    ),
  );
}

describe('безоружный удар, этапы 5–6: эталонные наборы', () => {
  it.each(UNARMED_STRIKE_SETS)(
    '%s — «открыл → сохранил без изменений → данные те же»',
    (_title, storedEffects) => {
      const loadedEffects = normalizeLoadedActiveEffects(storedEffects);

      // Все эффекты набора читаются: ни одного не выбросила схема
      expect(loadedEffects).toHaveLength(storedEffects.length);

      // Раскрытие эффекта в форме переводит его в «новый вид» — у этих
      // наборов переводить нечего
      const openedEffects = loadedEffects.map((effect) =>
        upgradeEffectDraft(effect, FEATURE_CONTEXT),
      );

      const savedEffects = normalizeActiveEffects(openedEffects, 'feature');

      expect(stripUndefinedKeys(savedEffects)).toEqual(storedEffects);
    },
  );

  it.each(UNARMED_STRIKE_SETS)(
    '%s — значения строк без ошибок, условия срабатываний разбираются частями',
    (_title, storedEffects) => {
      const loadedEffects = normalizeLoadedActiveEffects(storedEffects);

      for (const change of loadedEffects.flatMap((effect) => effect.changes)) {
        expect(
          describeEffectChangeValueError(change),
          `${change.key}: ${change.value}`,
        ).toBeUndefined();
      }

      for (const condition of listTriggerConditions(storedEffects)) {
        const parts = readTriggerConditionParts(condition);

        // Незнакомая часть осталась бы строкой: форма показала бы её кодом
        expect(
          parts.every((part) => typeof part !== 'string'),
          condition,
        ).toBe(true);

        expect(writeTriggerCondition(parts)).toBe(condition);
      }
    },
  );

  it.each(UNARMED_STRIKE_SETS)(
    '%s — в умении нет полей, которые форма считает неработающими',
    (_title, storedEffects) => {
      for (const effect of normalizeLoadedActiveEffects(storedEffects)) {
        expect(
          listInertEffectFields(
            effect,
            resolveEffectFormLayout(FEATURE_CONTEXT, effect),
          ),
          effect.name,
        ).toEqual([]);
      }
    },
  );

  it('тип урона отдельным полем (как в тестах системы) переносится в токен формулы', () => {
    const [loadedEffect] = normalizeLoadedActiveEffects([
      createStoredEffect({
        id: 'monk-hand-of-harm',
        name: 'Рука вреда',
        triggers: [
          {
            id: 'trigger_hand_of_harm',
            event: 'attackRoll',
            role: 'attacker',
            recipient: 'other',
            condition: UNARMED_HIT,
            actions: [
              {
                type: 'damage',
                parts: [{ formula: '1к8 + @mod.wis', type: 'necrotic' }],
              },
            ],
          },
        ],
      }),
    ]);

    expect(loadedEffect?.triggers?.[0]?.actions[0]).toEqual({
      type: 'damage',
      parts: [{ formula: '1к8 + @mod.wis@dmg.necrotic' }],
    });
  });

  it('новые части условий срабатываний: удар из запаса и схваченная носителем', () => {
    expect(readTriggerConditionParts(FLURRY_HIT)).toEqual([
      { kind: 'attackLanded' },
      { kind: 'attackFlurry' },
    ]);

    expect(readTriggerConditionParts('target.grappledBySelf')).toEqual([
      { kind: 'otherGrappledBySelf' },
    ]);

    expect(describeTriggerCondition(FLURRY_HIT)).toContain(
      'удар из запаса «Шквала ударов»',
    );

    expect(describeTriggerCondition('target.grappledBySelf')).toContain(
      'другая сторона схвачена носителем',
    );
  });
});
