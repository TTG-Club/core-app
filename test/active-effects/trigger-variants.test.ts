import type { EffectTrigger } from '~active-effects/model';

import { describe, expect, it } from 'vitest';

import {
  addTriggerVariant,
  describeEffectScenario,
  describeEffectTriggerInPlace,
  EFFECT_FORM_CONTEXT,
  explainTriggerVariantsIssue,
  isEffectTriggerSupported,
  moveTriggerVariant,
  normalizeActiveEffects,
  normalizeLoadedActiveEffects,
  removeTriggerVariant,
  resolveEffectFormLayout,
  TRIGGER_VARIANT_ERRORS,
  upgradeEffectDraft,
} from '~active-effects/model';

import { stripUndefinedKeys } from './fixtures';

/**
 * Перенос из системы dnd5e-2024 0.12.22 (сценарии US43–US50): варианты «на
 * выбор» у срабатывания и флаги отметки. Эталон — «Техника Открытой ладони»
 * из `tests/scenarios/openHandTechniqueEffect.mjs` системы.
 */

/** Сл приёмов: 8 + бонус мастерства + модификатор Мудрости. */
const OPEN_HAND_DC = { dc: 0, dcFormula: '8 + @prof + @mod.wis' };

/** Срабатывание «Техники Открытой ладони» — дословно эталон системы. */
const OPEN_HAND_TRIGGER = {
  id: 'trigger_open_hand',
  event: 'attackRoll',
  role: 'attacker',
  recipient: 'other',
  condition: 'attack.landed === true && attack.flurry === true',
  actions: [],
  variants: [
    {
      id: 'addle',
      label: 'Спутать',
      actions: [
        {
          type: 'applyTag',
          tag: 'open-hand-addle',
          label: 'Спутан: без провоцированных атак',
          flags: ['actions.noOpportunityAttack'],
        },
      ],
    },
    {
      id: 'push',
      label: 'Оттолкнуть',
      save: { ability: 'strength', ...OPEN_HAND_DC },
      actions: [
        {
          type: 'move',
          kind: 'push',
          distance: 15,
          upTo: true,
          from: 'subject',
          on: 'failed',
        },
      ],
    },
    {
      id: 'topple',
      label: 'Сбить с ног',
      save: { ability: 'dexterity', ...OPEN_HAND_DC },
      actions: [
        { type: 'applyCondition', conditionKey: 'prone', on: 'failed' },
      ],
    },
  ],
};

/** Эффект умения в том виде, в каком его хранит запись. */
const OPEN_HAND_EFFECT = {
  id: 'open-hand-technique',
  name: 'Техника Открытой ладони',
  description: '',
  disabled: false,
  origin: 'feature',
  transfer: false,
  duration: { type: 'permanent' },
  effectTarget: 'self',
  changes: [],
  flags: [],
  triggers: [OPEN_HAND_TRIGGER],
};

/**
 * Открыть эффект в форме умения и сохранить без изменений.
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

/**
 * Загруженное срабатывание эталона.
 *
 * @returns срабатывание после разбора записи.
 */
function loadOpenHandTrigger(): EffectTrigger {
  const [effect] = normalizeLoadedActiveEffects([OPEN_HAND_EFFECT]);
  const trigger = effect?.triggers?.[0];

  if (!trigger) {
    throw new Error('эталон не разобрался');
  }

  return trigger;
}

describe('варианты «на выбор»: эталон «Техника Открытой ладони»', () => {
  it('«открыл → сохранил без изменений → данные те же»', () => {
    expect(reopenAndSave(OPEN_HAND_EFFECT)).toEqual([OPEN_HAND_EFFECT]);
  });

  it('действия вариантов есть в форме умения на этом событии', () => {
    const [effect] = normalizeLoadedActiveEffects([OPEN_HAND_EFFECT]);

    expect(effect).toBeDefined();

    if (!effect) {
      return;
    }

    expect(
      isEffectTriggerSupported(
        loadOpenHandTrigger(),
        resolveEffectFormLayout(EFFECT_FORM_CONTEXT.feature, effect),
      ),
    ).toBe(true);
  });

  it('сводка срабатывания читается словами', () => {
    const summary = describeEffectTriggerInPlace(
      loadOpenHandTrigger(),
      EFFECT_FORM_CONTEXT.feature,
    );

    expect(summary).toMatch(
      /на выбор: Спутать — отметка «Спутан: без провоцированных атак»/,
    );

    expect(summary).toMatch(/; Оттолкнуть — спасбросок Силы, /);
    expect(summary).toMatch(/; Сбить с ног — спасбросок Ловкости, /);
    expect(summary).not.toContain('attack.flurry');
    expect(summary).not.toContain('@prof');
  });

  it('сводка эффекта тоже видит варианты', () => {
    const [effect] = normalizeLoadedActiveEffects([OPEN_HAND_EFFECT]);

    expect(effect).toBeDefined();

    if (!effect) {
      return;
    }

    expect(
      describeEffectScenario(effect, EFFECT_FORM_CONTEXT.feature),
    ).toContain('на выбор: Спутать');
  });
});

describe('правка вариантов', () => {
  /** Обычное срабатывание: спасбросок и одно действие. */
  const plainTrigger: EffectTrigger = {
    id: 'trigger_plain',
    event: 'attackRoll',
    save: { ability: 'dexterity', dc: 12 },
    actions: [{ type: 'applyCondition', conditionKey: 'prone', on: 'failed' }],
  };

  it('первый вариант забирает свои действия срабатывания; убран последний — они возвращаются', () => {
    const split = addTriggerVariant(plainTrigger);

    expect(split.actions).toEqual([]);
    expect(split.save).toBeUndefined();
    expect(split.variants).toHaveLength(2);
    expect(split.variants?.[0]?.actions).toEqual(plainTrigger.actions);
    expect(split.variants?.[0]?.save).toEqual(plainTrigger.save);
    expect(split.variants?.[1]?.actions).toEqual([]);
    expect(explainTriggerVariantsIssue(split)).toBeNull();

    const back = removeTriggerVariant(removeTriggerVariant(split, 1), 0);

    expect(back.variants).toBeUndefined();
    expect(back.actions).toEqual(plainTrigger.actions);
    expect(back.save).toEqual(plainTrigger.save);
  });

  it('варианты переставляются; за край — как было', () => {
    const third = addTriggerVariant(addTriggerVariant(plainTrigger));
    const ids = (third.variants ?? []).map((variant) => variant.id);

    expect(ids).toHaveLength(3);

    expect(
      (moveTriggerVariant(third, 0, 1).variants ?? []).map(
        (variant) => variant.id,
      ),
    ).toEqual([ids[1], ids[0], ids[2]]);

    expect(moveTriggerVariant(third, 0, -1)).toBe(third);
    expect(moveTriggerVariant(third, 2, 1)).toBe(third);
  });

  it('пустой вариант при сохранении не пишется, подпись без пробелов по краям', () => {
    const [addle] = OPEN_HAND_TRIGGER.variants;
    const [loaded] = normalizeLoadedActiveEffects([OPEN_HAND_EFFECT]);
    const loadedAddle = loadOpenHandTrigger().variants?.[0];

    expect(loaded).toBeDefined();
    expect(loadedAddle).toBeDefined();

    if (!loaded || !loadedAddle) {
      return;
    }

    // Пустой вариант схема записи не примет — его даёт только форма
    const draftTrigger: EffectTrigger = {
      ...loadOpenHandTrigger(),
      variants: [
        { ...loadedAddle, label: '  Спутать  ' },
        { id: 'variant_empty', label: 'Пустой', actions: [] },
      ],
    };

    const [saved] = normalizeActiveEffects(
      [{ ...loaded, triggers: [draftTrigger] }],
      'feature',
    );

    expect(stripUndefinedKeys(saved?.triggers?.[0]?.variants)).toEqual([addle]);
  });
});

describe('правило записи срабатывания с вариантами', () => {
  it('без действий и без вариантов — нельзя', () => {
    expect(
      explainTriggerVariantsIssue({ event: 'attackRoll', actions: [] }),
    ).toBe(TRIGGER_VARIANT_ERRORS.noActions);
  });

  it('свои действия, спасбросок или цена рядом с вариантами — нельзя', () => {
    const variants = [{ id: 'one' }];

    for (const extra of [
      { actions: [{ type: 'removeSelf' }] },
      { actions: [], save: { ability: 'strength', dc: 10 } },
      { actions: [], pay: [{ kind: 'reaction' }] },
    ]) {
      expect(
        explainTriggerVariantsIssue({
          event: 'attackRoll',
          variants,
          ...extra,
        }),
      ).toBe(TRIGGER_VARIANT_ERRORS.commonActions);
    }
  });

  it('на «При действии» и «накладывает заклинание» — нельзя, текстом системы', () => {
    for (const event of ['activate', 'spellCast'] as const) {
      expect(
        explainTriggerVariantsIssue({
          event,
          actions: [],
          variants: [{ id: 'one' }],
        }),
      ).toBe(TRIGGER_VARIANT_ERRORS.event);
    }
  });

  it('повтор id и больше 10 вариантов — нельзя', () => {
    expect(
      explainTriggerVariantsIssue({
        event: 'attackRoll',
        actions: [],
        variants: [{ id: 'same' }, { id: 'same' }],
      }),
    ).toBe(TRIGGER_VARIANT_ERRORS.duplicateId);

    expect(
      explainTriggerVariantsIssue({
        event: 'attackRoll',
        actions: [],
        variants: Array.from({ length: 11 }, (_, index) => ({
          id: `v${index}`,
        })),
      }),
    ).toBe(TRIGGER_VARIANT_ERRORS.tooMany);
  });

  it('схема записи отбрасывает срабатывание с вариантами на запрещённом событии', () => {
    const [effect] = normalizeLoadedActiveEffects([
      {
        ...OPEN_HAND_EFFECT,
        triggers: [
          { ...OPEN_HAND_TRIGGER, event: 'spellCast', role: undefined },
        ],
      },
    ]);

    expect(effect?.triggers ?? []).toEqual([]);
  });
});
