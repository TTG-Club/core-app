import type { FeatEditorRows, FeatMechanics } from '~feats/model';

import { describe, expect, it } from 'vitest';

import { parseFeatDetail } from '~character-sheet/model';
import {
  createFeatMechanics,
  createPrerequisiteDetails,
  fromFeatEditorRows,
  parseLoadedMechanics,
  toFeatEditorRows,
} from '~feats/model';

/** Заговоры волшебника: три с 1 уровня, четыре с 4, пять с 10. */
const WIZARD_CANTRIPS = [
  { level: 1, count: 3 },
  { level: 4, count: 4 },
  { level: 10, count: 5 },
];

/** Выбор заговоров умения «Использование заклинаний» волшебника. */
const CANTRIP_CHOICE = {
  key: 'cantrips',
  type: 'CANTRIP',
  label: 'Выберите заговоры',
  count: 3,
  spellFilter: {
    level: 0,
    classes: [{ url: 'wizard-phb', name: 'Волшебник' }],
  },
  scaling: WIZARD_CANTRIPS,
};

/**
 * Прогоняет сохранённую механику через редактор туда и обратно.
 *
 * @param raw механика в том виде, в каком её отдаёт справочник.
 * @returns строки редактора и механика, которую форма отправит обратно.
 */
function roundTrip(raw: unknown): {
  editorRows: FeatEditorRows;
  mechanics: FeatMechanics;
} {
  const editorRows = toFeatEditorRows(
    parseLoadedMechanics(raw),
    createPrerequisiteDetails(),
  );

  return {
    editorRows,
    mechanics: fromFeatEditorRows(editorRows, createFeatMechanics()).mechanics,
  };
}

describe('рост числа заклинаний на выбор по уровням', () => {
  it('ступени переживают редактор', () => {
    const { editorRows, mechanics } = roundTrip({ choices: [CANTRIP_CHOICE] });

    expect(editorRows.spellChoice.picks[0]?.scaling).toEqual(WIZARD_CANTRIPS);

    expect(mechanics.choices).toEqual([
      expect.objectContaining({
        key: 'cantrips',
        type: 'CANTRIP',
        scaling: WIZARD_CANTRIPS,
      }),
    ]);
  });

  it('ступени снимают «по бонусу мастерства» и чистятся от пустых', () => {
    const { editorRows } = roundTrip({ choices: [CANTRIP_CHOICE] });

    const pick = editorRows.spellChoice.picks[0];

    if (!pick) {
      throw new Error('Строка выбора не прочитана');
    }

    pick.countEqualsProficiencyBonus = true;

    pick.scaling = [
      { level: 10, count: 5 },
      { level: 0, count: 2 },
      ...pick.scaling.slice(0, 2),
    ];

    const { mechanics } = fromFeatEditorRows(editorRows, createFeatMechanics());

    expect(mechanics.choices[0]).toEqual(
      expect.objectContaining({
        countEqualsProficiencyBonus: false,
        scaling: WIZARD_CANTRIPS,
      }),
    );
  });

  it('без ступеней строка пишется как прежде', () => {
    const { mechanics } = roundTrip({
      choices: [{ ...CANTRIP_CHOICE, scaling: undefined }],
    });

    expect(mechanics.choices[0]?.scaling).toBeUndefined();
  });

  it('лист спрашивает на каждой ступени только прибавку', () => {
    const summary = parseFeatDetail({
      url: 'magic-initiate',
      name: { rus: 'Черта' },
      category: 'GENERAL',
      description: [],
      mechanics: { choices: [CANTRIP_CHOICE] },
    });

    const steps = (summary?.choices ?? [])
      .filter((choice) => choice.kind === 'spell')
      .map((choice) => [choice.requiredLevel, choice.count]);

    expect(steps).toEqual([
      [1, 3],
      [4, 1],
      [10, 1],
    ]);
  });
});
