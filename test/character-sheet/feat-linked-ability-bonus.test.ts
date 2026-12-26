import type {
  Character,
  CharacterAbilities,
  FeatSummary,
  LevelUpFeatChoice,
} from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import {
  buildFeatFeature,
  collectLinkedFeatAbilityIncreases,
  collectPickedFeatGrants,
  DEFAULT_CHARACTER,
  getChoiceExplanation,
  getFeatAbilityIncreases,
  getLinkedFeatAbilityIncreases,
  getPickedFeatChoices,
  parseFeatDetail,
  parseFeatSelectOptions,
  withFeatModifiers,
} from '~character-sheet/model';

/** Ключ выбора спасброска в механике «Устойчивого». */
const SAVING_THROW_KEY = 'saving-throw';

/** Ключ выбора заклинательной характеристики в механике «Телепата». */
const SPELLCASTING_KEY = 'spellcasting-ability';

/** Ментальные характеристики, среди которых выбирает «Телепат». */
const MENTAL_ABILITIES = ['INTELLIGENCE', 'WISDOM', 'CHARISMA'];

/** Ровные характеристики: все по 10. */
const EVEN_ABILITIES: CharacterAbilities = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};

/** «Устойчивый», как его отдаёт справочник: своего списка у повышения нет. */
const RESILIENT_RESPONSE = {
  url: 'resilient-phb',
  name: { rus: 'Устойчивый' },
  category: 'GENERAL',
  description: [],
  abilities: null,
  abilityScoreIncreaseOptions: 1,
  mechanics: {
    abilityBonuses: [
      {
        abilities: [],
        bonus: 1,
        upto: 20,
        count: 1,
        fromChoiceKey: SAVING_THROW_KEY,
      },
    ],
    choices: [
      {
        key: SAVING_THROW_KEY,
        type: 'SAVING_THROW',
        label: 'Характеристика, спасброском которой вы не владеете',
        count: 1,
        options: [],
        onlyIfNotProficient: true,
      },
    ],
  },
};

/** «Телепат»: повышение привязано к заклинательной характеристике. */
const TELEPATHIC_RESPONSE = {
  url: 'telepathic-phb',
  name: { rus: 'Телепат' },
  category: 'GENERAL',
  description: [],
  abilities: MENTAL_ABILITIES,
  abilityScoreIncreaseOptions: 1,
  mechanics: {
    abilityBonuses: [
      {
        abilities: MENTAL_ABILITIES,
        bonus: 1,
        upto: 20,
        count: 1,
        fromChoiceKey: SPELLCASTING_KEY,
      },
    ],
    choices: [
      {
        key: SPELLCASTING_KEY,
        type: 'SPELLCASTING_ABILITY',
        label: 'Заклинательная характеристика',
        count: 1,
        options: MENTAL_ABILITIES.map((value) => ({ value })),
      },
    ],
  },
};

/** Повышение ссылается на выбор, которого в записи нет. */
const BROKEN_LINK_RESPONSE = {
  ...TELEPATHIC_RESPONSE,
  mechanics: { ...TELEPATHIC_RESPONSE.mechanics, choices: [] },
};

/**
 * Разбирает деталь черты; непригодная запись роняет тест с понятной причиной.
 *
 * @param response ответ справочника.
 * @returns деталь черты.
 */
function parseFeat(response: unknown): FeatSummary {
  const summary = parseFeatDetail(response);

  if (!summary) {
    throw new Error('Деталь черты не разобрана');
  }

  return summary;
}

/**
 * Ответ на единственный выбор черты.
 *
 * @param summary деталь черты.
 * @param ability подпись выбранной характеристики.
 * @returns ответы по id выбора.
 */
function answerFeat(
  summary: FeatSummary,
  ability: string,
): Record<string, string[]> {
  return Object.fromEntries(
    summary.choices.map((choice) => [choice.id, [ability]]),
  );
}

/**
 * Выбор черты в мастере без слотов прибавок.
 *
 * @param featUrl url черты.
 * @returns черновик выбора.
 */
function pickFeat(featUrl: string): LevelUpFeatChoice {
  return { featureId: 'feature', featUrl, abilities: [] };
}

describe('повышение, привязанное к другому выбору черты', () => {
  it('«Устойчивый» спрашивает один раз и поднимает характеристику спасброска', () => {
    const resilient = parseFeat(RESILIENT_RESPONSE);

    expect(resilient.choices.map((choice) => choice.kind)).toEqual([
      'saving-throw',
    ]);

    expect(
      getFeatAbilityIncreases(
        resilient,
        EVEN_ABILITIES,
        answerFeat(resilient, 'Телосложение'),
      ),
    ).toEqual({ constitution: 1 });
  });

  it('без ответа не поднимает ничего', () => {
    expect(
      getFeatAbilityIncreases(parseFeat(RESILIENT_RESPONSE), EVEN_ABILITIES),
    ).toEqual({});
  });

  it('заклинательная характеристика поднимается без второго вопроса', () => {
    const telepathic = parseFeat(TELEPATHIC_RESPONSE);

    expect(telepathic.choices.map((choice) => choice.kind)).toEqual([
      'spellcasting-ability',
    ]);

    expect(
      getFeatAbilityIncreases(
        telepathic,
        EVEN_ABILITIES,
        answerFeat(telepathic, 'Мудрость'),
      ),
    ).toEqual({ wisdom: 1 });
  });

  it('о повышении говорит пояснение к выбору', () => {
    const [choice] = parseFeat(RESILIENT_RESPONSE).choices;

    expect(choice && getChoiceExplanation(choice)).toBe(
      'Умение даёт владение спасброском на выбор. Выбранная характеристика получает +1, максимум до 20',
    );
  });

  it('ссылка в никуда оставляет обычный вопрос о повышении', () => {
    expect(
      parseFeat(BROKEN_LINK_RESPONSE).choices.map((choice) => choice.kind),
    ).toEqual(['ability-score']);
  });

  it('каталог не заводит слот прибавки только привязанному повышению', () => {
    const slotCounts = parseFeatSelectOptions([
      RESILIENT_RESPONSE,
      TELEPATHIC_RESPONSE,
      BROKEN_LINK_RESPONSE,
    ]).map((option) => option.abilityIncreaseCount);

    expect(slotCounts).toEqual([0, 0, 1]);
  });

  it('повышение без привязки мастер по-прежнему считает слотами', () => {
    const unlinked = parseFeat(BROKEN_LINK_RESPONSE);

    expect(
      getLinkedFeatAbilityIncreases(
        unlinked,
        EVEN_ABILITIES,
        answerFeat(unlinked, 'Мудрость'),
      ),
    ).toEqual({});
  });

  it('две черты мастера вместе не поднимают характеристику выше предела', () => {
    const resilient = parseFeat(RESILIENT_RESPONSE);
    const telepathic = parseFeat(TELEPATHIC_RESPONSE);

    expect(
      collectLinkedFeatAbilityIncreases(
        {
          first: pickFeat(resilient.url),
          second: pickFeat(telepathic.url),
          // Деталь осталась от прежней черты этого выбора
          stale: pickFeat('another-feat'),
        },
        { first: resilient, second: telepathic, stale: resilient },
        { ...EVEN_ABILITIES, wisdom: 19 },
        {
          ...answerFeat(resilient, 'Мудрость'),
          ...answerFeat(telepathic, 'Мудрость'),
        },
      ),
    ).toEqual({ first: { wisdom: 1 }, second: {} });
  });

  it('взятие даёт и +1, и владение, а снятие забирает оба', () => {
    const resilient = parseFeat(RESILIENT_RESPONSE);
    const answers = answerFeat(resilient, 'Телосложение');

    const bare: Character = {
      ...structuredClone(DEFAULT_CHARACTER),
      abilities: EVEN_ABILITIES,
    };

    const feature = buildFeatFeature(resilient, {
      ...collectPickedFeatGrants(
        resilient,
        getPickedFeatChoices(resilient, []),
        answers,
        [],
      ),
      abilityIncreases: getFeatAbilityIncreases(
        resilient,
        bare.abilities,
        answers,
      ),
    });

    const withFeat = withFeatModifiers({ ...bare, features: [feature] }, bare);
    const removed = withFeatModifiers({ ...withFeat, features: [] }, withFeat);

    const isProficient = (character: Character) =>
      character.savingThrows.find(
        (savingThrow) => savingThrow.key === 'constitution',
      )?.proficient;

    expect(withFeat.abilities.constitution).toBe(11);
    expect(isProficient(withFeat)).toBe(true);
    expect(removed.abilities.constitution).toBe(10);
    expect(isProficient(removed)).toBe(false);
  });
});
