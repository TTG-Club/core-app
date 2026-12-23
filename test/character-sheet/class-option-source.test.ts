import type {
  ChoiceOptionContext,
  SheetChoiceOption,
} from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import {
  parseClassDetail,
  resolveChoiceOptions,
  toChoicePickerOptions,
} from '~character-sheet/model';

const OPTION_NAME = 'Воззвание';

const SOURCE = {
  name: { rus: 'Мир Варкрафта', eng: 'World of Warcraft', label: 'WOW' },
  group: { rus: 'Контент от третьих лиц', label: '3rd' },
  page: 0,
};

/**
 * Вариант пикера, собранный из класса с одним воззванием.
 *
 * @param source источник варианта в ответе класса.
 * @returns вариант пикера.
 */
function getPickerOption(source: unknown): SheetChoiceOption | undefined {
  const summary = parseClassDetail({
    url: 'warlock-phb',
    name: { rus: 'Колдун' },
    hasSubclasses: false,
    features: [
      {
        key: 'invocations',
        level: 1,
        name: 'Таинственные воззвания',
        description: '',
        options: [
          {
            key: 'invocation',
            name: { rus: OPTION_NAME, eng: '' },
            description: '',
            source,
          },
        ],
        optionsChoice: { count: 1, scaling: [], replacement: null },
      },
    ],
  });

  const choice = summary?.features[0]?.choices[0];

  return choice ? toChoicePickerOptions(choice, [OPTION_NAME])[0] : undefined;
}

describe('источник варианта умения в мастере листа', () => {
  it('показывает акроним бейджем и передаёт источник в описание', () => {
    const option = getPickerOption(SOURCE);

    expect(option?.badges).toEqual(['WOW']);
    expect(option?.detail).toMatchObject({ kind: 'markup', source: SOURCE });
  });

  it.each([undefined, null, {}])(
    'без источника (%s) вариант остаётся без бейджа',
    (source) => {
      const option = getPickerOption(source);

      expect(option?.value).toBe(OPTION_NAME);
      expect(option?.badges).toEqual([]);
    },
  );
});

describe('варианты книг, выключенных в профиле, в мастере листа', () => {
  const EMPTY_CONTEXT: ChoiceOptionContext = {
    skillNames: [],
    proficientSkillNames: [],
    chosenProficientSkills: [],
    knownLanguages: [],
    knownTools: [],
    allLanguages: [],
    allTools: [],
    ownedWeaponNames: [],
    proficientSavingThrowNames: [],
  };

  it('не предлагает их новым выбором, но описание взятого сохраняет', () => {
    const summary = parseClassDetail({
      url: 'warlock-phb',
      name: { rus: 'Колдун' },
      hasSubclasses: false,
      features: [
        {
          key: 'invocations',
          level: 1,
          name: 'Таинственные воззвания',
          description: '',
          options: [
            { key: 'own', name: { rus: 'Своё', eng: '' }, description: '' },
            {
              key: 'disabled',
              name: { rus: 'Выключенное', eng: '' },
              description: '',
              sourceDisabled: true,
            },
          ],
          optionsChoice: { count: 1, scaling: [], replacement: null },
        },
      ],
    });

    const choice = summary?.features[0]?.choices[0];

    if (!choice) {
      throw new Error('Выбор не разобрался');
    }

    expect(resolveChoiceOptions(choice, EMPTY_CONTEXT)).toEqual(['Своё']);

    expect(choice.optionDetails?.map((detail) => detail.name)).toEqual([
      'Своё',
      'Выключенное',
    ]);
  });
});
