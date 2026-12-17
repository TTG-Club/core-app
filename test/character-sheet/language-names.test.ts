import { describe, expect, it } from 'vitest';

import { parseCharacter } from '~character-sheet/model/character-schema';
import {
  LANGUAGE_NAME_BY_API_KEY,
  LANGUAGE_NAME_BY_LEGACY_NAME,
  LANGUAGE_PROFICIENCY_GROUPS,
} from '~character-sheet/model/constants';

const catalogNames = LANGUAGE_PROFICIENCY_GROUPS.flatMap(
  (group) => group.items,
);

describe('названия языков листа', () => {
  it('каталог и перевод констант справочника называют языки одинаково', () => {
    expect([...catalogNames].sort()).toEqual(
      Object.values(LANGUAGE_NAME_BY_API_KEY).sort(),
    );
  });

  it('прежние названия ведут в каталог, а сами из него ушли', () => {
    for (const [legacyName, name] of LANGUAGE_NAME_BY_LEGACY_NAME) {
      expect(catalogNames).toContain(name);
      expect(catalogNames).not.toContain(legacyName);
    }
  });

  it('сохранённый лист получает нынешние названия, свой язык не меняется', () => {
    const character = parseCharacter(
      {
        proficiencies: {
          languages: ['Общий', 'Гигантский', 'Великаний', 'Язык сов'],
        },
        proficiencyGrants: [
          { source: 'class:plut', languages: ['Язык воров'] },
        ],
        features: [
          {
            id: 'feature',
            choice: 'Оркский, Первоязык',
            choiceAnswers: { language: ['Абиссальный'] },
            proficiencies: { languages: ['Гномский'] },
          },
        ],
      },
      'sheet',
    );

    expect(character.proficiencies.languages).toEqual([
      'Общий',
      'Великаний',
      'Язык сов',
    ]);

    expect(character.proficiencyGrants[0]?.languages).toEqual([
      'Воровской жаргон',
    ]);

    expect(character.features[0]).toMatchObject({
      choice: 'Орочий, Первичный',
      choiceAnswers: { language: ['Бездны'] },
      proficiencies: { languages: ['Гномий'] },
    });
  });

  it('прежняя подпись группы разворачивается в нынешние названия', () => {
    const { proficiencies } = parseCharacter(
      { proficiencies: { languages: ['Все экзотические языки'] } },
      'sheet',
    );

    expect(proficiencies.languages).toEqual([
      'Друидический',
      'Воровской жаргон',
    ]);
  });
});
