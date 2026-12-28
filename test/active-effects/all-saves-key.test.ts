import { describe, expect, it } from 'vitest';

import {
  ACTIVE_EFFECT_LABELS,
  ALL_SAVES_KEY,
  describeEffectChange,
  describeEffectChangeConditionWarning,
  describeEffectChangeValueError,
  describeEffectChangeValueNote,
  EFFECT_MODIFIER_MENU,
  EFFECT_TARGET_KEY_SUGGESTIONS,
  isRollTimeDiceKey,
  normalizeActiveEffects,
  normalizeLoadedActiveEffects,
} from '~active-effects/model';

import { createAddChange, createRawEffect } from './fixtures';

/**
 * Строка «Все спасброски» (`save.all`): одна прибавка вместо шести. В форме она
 * ведёт себя как спасбросок характеристики — тот же раздел меню, кость в
 * броске, условия.
 */

/** Кость «Благословения». */
const BLESS_DICE = '1к4';

/** Условие с «или»: его проверяют в момент броска, а не на листе. */
const ALTERNATIVES_CONDITION =
  'roll.hasAdvantage === true || self.armor === "none"';

describe('ключ «Все спасброски»', () => {
  it('стоит первым в разделе «Спасброски» и прибавляет', () => {
    const saves = EFFECT_MODIFIER_MENU.find(
      (group) => group.label === 'Спасброски',
    );

    expect(saves?.items[0]).toMatchObject({
      key: ALL_SAVES_KEY,
      label: 'Все спасброски',
      mode: 'add',
    });
  });

  it('в библиотеке ключей — перед спасбросками характеристик', () => {
    const changeKeys = EFFECT_TARGET_KEY_SUGGESTIONS.map(
      (suggestion) => suggestion.value,
    );

    expect(changeKeys.indexOf('save.strength')).toBe(
      changeKeys.indexOf(ALL_SAVES_KEY) + 1,
    );
  });

  it('кость катается в броске: без ошибки и с тем же пояснением', () => {
    const blessChange = createAddChange(ALL_SAVES_KEY, BLESS_DICE);

    expect(isRollTimeDiceKey(ALL_SAVES_KEY)).toBe(true);
    expect(describeEffectChangeValueError(blessChange)).toBeUndefined();

    expect(describeEffectChangeValueNote(blessChange)).toBe(
      ACTIVE_EFFECT_LABELS.changeRollDiceHint,
    );
  });

  it('условие с «или» разрешено, как у спасброска характеристики', () => {
    for (const changeKey of [ALL_SAVES_KEY, 'save.dexterity']) {
      expect(
        describeEffectChangeConditionWarning({
          key: changeKey,
          condition: ALTERNATIVES_CONDITION,
        }),
        changeKey,
      ).toBeUndefined();
    }
  });

  it('описание называет строку, число и условие словами', () => {
    expect(describeEffectChange(createAddChange(ALL_SAVES_KEY, '1'))).toBe(
      'Все спасброски +1',
    );

    expect(
      describeEffectChange(
        createAddChange(ALL_SAVES_KEY, '2', 'roll.hasAdvantage === true'),
      ),
    ).toMatch(/^Все спасброски \+2 \(только: .+\)$/);
  });

  it('открывается и сохраняется без потерь — с условием и костью', () => {
    const changes = [
      createAddChange(ALL_SAVES_KEY, BLESS_DICE, 'roll.hasAdvantage === true'),
    ];

    const [savedEffect] = normalizeActiveEffects(
      normalizeLoadedActiveEffects([createRawEffect({ changes })]),
      'spell',
    );

    expect(savedEffect?.changes).toEqual(changes);
  });
});
