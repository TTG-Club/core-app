import { describe, expect, it } from 'vitest';

import {
  describeEffectChangeValueError,
  describeEffectScenario,
  describeEffectTriggerInPlace,
  describeSaveDcFormulaError,
  describeSaveDcFormulaHelp,
  describeTriggerCondition,
  EFFECT_FORM_CONTEXT,
  EFFECT_VALUE_SUGGESTIONS,
  listTriggerConditionKinds,
  normalizeActiveEffects,
  normalizeLoadedActiveEffects,
  readTriggerConditionParts,
  upgradeEffectDraft,
  writeTriggerCondition,
} from '~active-effects/model';

import { stripUndefinedKeys } from './fixtures';

/**
 * Перенос из системы dnd5e-2024 0.12.18 (сценарии US32–US36): часть условия
 * срабатываний «идёт ход носителя», токен `@unarmedDc` в Сл формулой,
 * вырывание у наложенного срабатыванием «Схвачен» и единая проверка значения
 * строки по ключу. Строки — дословно из кода системы.
 */

/** Часть условия «идёт ход носителя» — `SELF_TURN_CONDITION` системы. */
const SELF_TURN = 'self.turn === true';

/** Условие «удара и захвата»: попал кулаком в свой ход. */
const GRAPPLER_CONDITION = `attack.landed === true && attack.kind === "unarmed" && ${SELF_TURN}`;

/** Сл захвата и толчка безоружным ударом владельца. */
const UNARMED_DC = '@unarmedDc';

/**
 * Запасное число Сл проверки «вырваться» после формы умения: 0 значит «Сл
 * источника» только у применяемого на цель, и форма поднимает его до
 * наименьшей. У спасброска срабатывания так больше не делается — Сл 0 рядом с
 * формулой остаётся нулём, как в системе 0.12.22.
 */
const ESCAPE_FALLBACK_DC = 1;

/**
 * Эффект черты «Борец: удар и захват» в том виде, в каком он записан на
 * dev-сайте.
 */
const GRAPPLER_EFFECT_TRIGGERS = [
  {
    id: 'trigger_grappler_punch_and_grab',
    event: 'attackRoll',
    role: 'attacker',
    recipient: 'other',
    condition: GRAPPLER_CONDITION,
    limit: { max: 1, per: 'turn' },
    ask: true,
    save: {
      ability: 'strength',
      altAbilities: ['dexterity'],
      dc: 0,
      dcFormula: UNARMED_DC,
    },
    actions: [
      {
        type: 'applyCondition',
        conditionKey: 'grappled',
        on: 'failed',
        escape: {
          cost: 'action',
          check: {
            skill: 'athletics',
            dc: 0,
            dcFormula: UNARMED_DC,
            skills: [{ skill: 'athletics' }, { skill: 'acrobatics' }],
          },
        },
      },
    ],
  },
];

/** Сохранённый эффект черты: поля, которые пишет редактор. */
const GRAPPLER_STORED_EFFECT = {
  id: 'grappler-punch-and-grab',
  name: 'Борец: удар и захват',
  description: '',
  disabled: false,
  origin: 'feature',
  transfer: false,
  duration: { type: 'permanent' },
  effectTarget: 'self',
  changes: [],
  flags: [],
  triggers: GRAPPLER_EFFECT_TRIGGERS,
};

/**
 * Открыть эффект в форме черты и сохранить без изменений.
 *
 * @param storedEffect эффект как данные.
 * @returns сохранённые данные без пустых полей.
 */
function reopenAndSave(storedEffect: Record<string, unknown>): unknown {
  const loadedEffects = normalizeLoadedActiveEffects([storedEffect]);

  expect(loadedEffects).toHaveLength(1);

  const openedEffects = loadedEffects.map((effect) =>
    upgradeEffectDraft(effect, EFFECT_FORM_CONTEXT.feature),
  );

  return stripUndefinedKeys(normalizeActiveEffects(openedEffects, 'feature'));
}

describe('борец: удар и захват — эталон dev-сайта', () => {
  it('«открыл → сохранил без изменений»: Сл 0 спасброска рядом с формулой остаётся нулём', () => {
    // Запасное число Сл спасброска срабатывания форма больше не трогает: при
    // сбое формулы Сл 1 проходил бы любой. Проверку «вырваться» система по-
    // прежнему поднимает до наименьшей Сл места — считается всё равно формула
    const [storedTrigger] = GRAPPLER_EFFECT_TRIGGERS;
    const [storedAction] = storedTrigger?.actions ?? [];

    const expectedTrigger = {
      ...storedTrigger,
      actions: [
        {
          ...storedAction,
          escape: {
            ...storedAction?.escape,
            check: { ...storedAction?.escape.check, dc: ESCAPE_FALLBACK_DC },
          },
        },
      ],
    };

    expect(reopenAndSave(GRAPPLER_STORED_EFFECT)).toEqual([
      { ...GRAPPLER_STORED_EFFECT, triggers: [expectedTrigger] },
    ]);
  });

  it('вырывание действия не теряется: цена, навыки на выбор и Сл формулой', () => {
    const [loadedEffect] = normalizeLoadedActiveEffects([
      GRAPPLER_STORED_EFFECT,
    ]);

    const action = loadedEffect?.triggers?.[0]?.actions[0];

    expect(
      stripUndefinedKeys(action?.type === 'applyCondition' && action.escape),
    ).toEqual(GRAPPLER_EFFECT_TRIGGERS[0]?.actions[0]?.escape);
  });

  it('условие разбирается частями и пишется обратно той же строкой', () => {
    const parts = readTriggerConditionParts(GRAPPLER_CONDITION);

    expect(parts).toEqual([
      { kind: 'attackLanded' },
      { kind: 'attackKind', value: 'unarmed' },
      { kind: 'selfTurn' },
    ]);

    expect(writeTriggerCondition(parts)).toBe(GRAPPLER_CONDITION);
  });

  it('сводка читается словами: ход носителя и Сл захвата и толчка', () => {
    const [loadedEffect] = normalizeLoadedActiveEffects([
      GRAPPLER_STORED_EFFECT,
    ]);

    expect(loadedEffect).toBeDefined();

    if (!loadedEffect) {
      return;
    }

    const summaries = [
      describeEffectScenario(loadedEffect, EFFECT_FORM_CONTEXT.feature),
      ...(loadedEffect.triggers ?? []).map((trigger) =>
        describeEffectTriggerInPlace(trigger, EFFECT_FORM_CONTEXT.feature),
      ),
    ];

    for (const summary of summaries) {
      expect(summary).toContain('в ход носителя');
      expect(summary).toContain('Сл захвата и толчка');
      expect(summary).not.toContain('self.turn');
      expect(summary).not.toContain(UNARMED_DC);
    }
  });
});

describe('часть условия «Идёт ход носителя (вне боя — всегда)»', () => {
  it('доступна на любом событии, как у системы', () => {
    for (const event of [
      'attackRoll',
      'damageDealt',
      'spellCast',
      'turnStart',
    ]) {
      expect(listTriggerConditionKinds(event), event).toContain('selfTurn');
    }
  });

  it('строка и фраза — дословно из системы', () => {
    expect(writeTriggerCondition([{ kind: 'selfTurn' }])).toBe(SELF_TURN);
    expect(describeTriggerCondition(SELF_TURN)).toBe('в ход носителя');
  });
});

describe('токены формул: @unarmedDc, @hp.*, @classLevel.<класс>, @skill', () => {
  it('@unarmedDc в Сл формулой годится и названа в подсказке', () => {
    expect(
      describeSaveDcFormulaError(UNARMED_DC, { acceptsDamage: false }),
    ).toBeUndefined();

    expect(
      describeSaveDcFormulaError(`max(${UNARMED_DC}, @spellDc)`, {
        acceptsDamage: false,
      }),
    ).toBeUndefined();

    expect(describeSaveDcFormulaHelp({ acceptsDamage: false })).toContain(
      '@unarmedDc — Сл его захвата и толчка безоружным ударом',
    );
  });

  it('@unarmedDc и @spellDc в значении модификатора — ошибка движка', () => {
    expect(
      describeEffectChangeValueError({
        key: 'armorClass',
        mode: 'add',
        value: UNARMED_DC,
      }),
    ).toBe('@unarmedDc есть только в Сл, которую считают по владельцу');

    expect(
      describeEffectChangeValueError({
        key: 'damage.melee',
        mode: 'add',
        value: '1к4 + @spellDc',
      }),
    ).toBe('@spellDc есть только в Сл, которую считают по владельцу');
  });

  it('@skill.<навык> — ошибка и в значении, и в Сл формулой', () => {
    const skillError = '@skill.athletics: итог навыка здесь ещё не посчитан';

    expect(
      describeEffectChangeValueError({
        key: 'attack.melee',
        mode: 'add',
        value: '@skill.athletics',
      }),
    ).toBe(skillError);

    expect(
      describeSaveDcFormulaError('8 + @skill.athletics', {
        acceptsDamage: false,
      }),
    ).toBe(skillError);
  });

  it('новые подсказки значения есть в библиотеке и проходят проверку', () => {
    const values = EFFECT_VALUE_SUGGESTIONS.map(
      (suggestion) => suggestion.value,
    );

    expect(values).toEqual(
      expect.arrayContaining(['@classLevel.fighter', '@hp.value', '@hp.max']),
    );

    for (const value of [
      '@classLevel.fighter',
      '@classLevel.psi_warrior',
      '@classLevel',
      '@hp.value',
      'floor(@hp.max / 2)',
    ]) {
      expect(
        describeEffectChangeValueError({
          key: 'armorClass',
          mode: 'add',
          value,
        }),
        value,
      ).toBeUndefined();
    }
  });
});

describe('значение строки — единая проверка по ключу, как у системы', () => {
  it.each([
    ['damage.melee', 'add', '(1 + steps(@classLevel, 5, 11))к6'],
    ['damage.melee', 'add', '1к6@dmg.choice(fire,cold)'],
    [
      'weapon.damageDice',
      'upgrade',
      '1к(6 + 2 * steps(@classLevel, 5, 11, 17))',
    ],
    ['weapon.attackAbility', 'override', 'strength, dexterity'],
    ['weapon.damageType', 'override', 'force, weapon'],
    ['spell.damageType', 'override', 'fire'],
    ['sneakAttack.saveDouble', 'override', 'constitution'],
    ['movement.walk', 'add', '@speed.walk'],
    ['creatureType.extra', 'add', 'undead'],
  ])('%s %s «%s» — без ошибки', (key, mode, value) => {
    expect(
      describeEffectChangeValueError({ key, mode, value }),
    ).toBeUndefined();
  });

  it.each([
    ['armorClass', 'add', 'floor(@level / ', 'Неожиданный конец формулы'],
    ['armorClass', 'add', '2 +', 'Неожиданный конец формулы'],
    [
      'armorClass',
      'add',
      'foo(1)',
      'Неизвестный идентификатор: "foo". Переменные должны начинаться с @',
    ],
    [
      'armorClass',
      'add',
      '1к4',
      'Здесь кость никто не бросит: она работает только у атак, спасбросков, '
        + 'проверок, навыков и урона. Укажите число.',
    ],
    [
      'attack.melee',
      'multiply',
      '1к4',
      'Кость работает только в режимах «Добавить (+)» и «Вычесть (−)».',
    ],
    [
      'sneakAttack.saveDouble',
      'override',
      'foo',
      'Выберите значение из списка',
    ],
  ])('%s %s «%s» — ошибка', (key, mode, value, error) => {
    expect(describeEffectChangeValueError({ key, mode, value })).toBe(error);
  });
});
