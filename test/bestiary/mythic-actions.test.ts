import type { CreatureDetailResponse } from '~bestiary/model';

import { describe, expect, it } from 'vitest';

import { getCreatureMarkdown } from '~bestiary/model';

const EMPTY_ABILITY = { value: 10, mod: '+0', sav: '+0' };

/**
 * Существо с заданным блоком мифических действий.
 *
 * @param mythic блок мифических действий из ответа.
 * @returns ответ бэкенда с минимумом полей.
 */
function createCreature(
  mythic: CreatureDetailResponse['mythic'],
): CreatureDetailResponse {
  return {
    name: { rus: 'Аку’май', eng: "Aku'mai" },
    url: 'akumai',
    header: '',
    image: '',
    updatedAt: '',
    source: {
      name: { rus: '', eng: '', label: '' },
      group: { rus: '', label: '' },
      page: 0,
    },
    description: [],
    initiative: { label: '10', value: '+0' },
    ac: '10',
    cr: '13',
    hit: { hit: 1, formula: '', text: '' },
    speed: '30 фт.',
    abilities: {
      str: EMPTY_ABILITY,
      dex: EMPTY_ABILITY,
      con: EMPTY_ABILITY,
      int: EMPTY_ABILITY,
      wis: EMPTY_ABILITY,
      chr: EMPTY_ABILITY,
    },
    traits: [],
    actions: [],
    reactions: [],
    bonusActions: [],
    legendary: { count: '0' },
    mythic,
    lair: { name: '' },
    section: {
      name: { rus: '', eng: '' },
      subtitle: '',
      habitats: '',
      treasures: '',
      description: null,
    },
  };
}

describe('мифические действия в выгрузке существа', () => {
  it('выводятся с вводным текстом', () => {
    const markdown = getCreatureMarkdown(
      createCreature({
        description: ['Вводный текст.'],
        actions: [
          {
            name: { rus: 'Тело пустоты', eng: 'Void Body' },
            description: ['Описание действия.'],
          },
        ],
      }),
    );

    expect(markdown).toContain(
      '##### Мифические действия\n\nВводный текст.\n\n***Тело пустоты.*** Описание действия.',
    );
  });

  it('без данных блока нет', () => {
    for (const mythic of [
      undefined,
      null,
      {},
      { description: [], actions: [] },
    ]) {
      expect(getCreatureMarkdown(createCreature(mythic))).not.toContain(
        'Мифические действия',
      );
    }
  });
});
