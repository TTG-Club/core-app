import type { SpeciesCreate } from '~species/model';

import { describe, expect, it } from 'vitest';

import { normalizeLoadedClass } from '~classes/model';
import {
  buildFeatMechanics,
  createFeatEditorRows,
  createFeatMechanics,
  createPrerequisiteDetails,
  fromFeatEditorRows,
  parseLoadedMechanics,
  toFeatEditorRows,
} from '~feats/model';
import {
  normalizeLoadedSpecies,
  transformSpeciesBeforeSubmit,
} from '~species/model';

/**
 * Перенос из системы dnd5e-2024 0.12.22 (AH18, AH21–AH26): у выданных
 * заклинаний — ссылка на ресурс этой же записи, за счёт которого их можно
 * наложить без ячейки (`freeCastCounter`).
 */

/** Ресурс «Удара паладина» в ресурсах класса. */
const PALADINS_SMITE = 'paladins-smite';

/** «Божественная кара» умения «Удар паладина» — эталон класса paladin-phb. */
const DIVINE_SMITE = {
  url: 'divine-smite-phb',
  name: 'Божественная кара',
  alwaysPrepared: true,
  freeCastCounter: PALADINS_SMITE,
};

/** Заклинание той же записи без ресурса: тот же уровень открытия. */
const BLESS = { url: 'bless-phb', name: 'Благословение', alwaysPrepared: true };

/**
 * Механика дара после формы: открыл, разобрал на строки, собрал обратно и
 * почистил так же, как перед отправкой.
 *
 * @param raw механика в том виде, в каком её отдаёт справочник.
 * @returns механика, которую форма отправит обратно.
 */
function reopenAndSaveMechanics(raw: unknown) {
  const editorRows = toFeatEditorRows(
    parseLoadedMechanics(raw),
    createPrerequisiteDetails(),
  );

  const { mechanics } = fromFeatEditorRows(editorRows, createFeatMechanics());

  return { editorRows, mechanics: buildFeatMechanics(mechanics) };
}

describe('без ячейки за счёт ресурса: умение класса', () => {
  it('«Удар паладина»: открыл → сохранил — ресурс у «Божественной кары» на месте', () => {
    const { editorRows, mechanics } = reopenAndSaveMechanics({
      spells: { spells: [DIVINE_SMITE] },
    });

    expect(editorRows.grantedSpells.groups).toHaveLength(1);

    expect(editorRows.grantedSpells.groups[0]?.freeCastCounter).toBe(
      PALADINS_SMITE,
    );

    expect(mechanics?.spells.spells).toEqual([
      expect.objectContaining(DIVINE_SMITE),
    ]);
  });

  it('умение класса разбирается с ресурсом у ссылки', () => {
    const loaded = normalizeLoadedClass({
      mechanics: {
        counters: [{ key: PALADINS_SMITE, name: 'Удар паладина', max: '1' }],
      },
      features: [
        {
          name: { rus: 'Удар паладина', eng: "Paladin's Smite" },
          mechanics: { spells: { spells: [DIVINE_SMITE] } },
        },
      ],
    });

    expect(loaded.features).toEqual([
      expect.objectContaining({
        mechanics: expect.objectContaining({
          spells: expect.objectContaining({
            spells: [expect.objectContaining(DIVINE_SMITE)],
          }),
        }),
      }),
    ]);
  });

  it('заклинания с ресурсом и без него — разные группы, ресурс не расползается', () => {
    const { editorRows, mechanics } = reopenAndSaveMechanics({
      spells: { spells: [DIVINE_SMITE, BLESS] },
    });

    expect(
      editorRows.grantedSpells.groups.map((group) => group.freeCastCounter),
    ).toEqual([PALADINS_SMITE, undefined]);

    expect(mechanics?.spells.spells).toEqual([
      expect.objectContaining({
        url: DIVINE_SMITE.url,
        freeCastCounter: PALADINS_SMITE,
      }),
      expect.objectContaining({ url: BLESS.url, freeCastCounter: undefined }),
    ]);
  });
});

describe('без ячейки за счёт ресурса: черта', () => {
  it('открыл → сохранил — поле на месте; нет поля и null — только ячейками', () => {
    const { mechanics } = reopenAndSaveMechanics({
      counters: [{ key: 'gift', name: 'Дар', max: '1' }],
      spells: {
        spells: [
          {
            url: 'misty-step-phb',
            name: 'Туманный шаг',
            freeCastCounter: 'gift',
          },
          { url: 'shield-phb', name: 'Щит', freeCastCounter: null },
        ],
      },
    });

    expect(mechanics?.spells.spells).toEqual([
      expect.objectContaining({
        url: 'misty-step-phb',
        freeCastCounter: 'gift',
      }),
      expect.objectContaining({
        url: 'shield-phb',
        freeCastCounter: undefined,
      }),
    ]);
  });
});

describe('без ячейки за счёт ресурса: вид', () => {
  /** Умение вида со ссылкой на ресурс. */
  const FEATURE_SPELL = {
    url: 'misty-step-phb',
    name: 'Туманный шаг',
    freeCastCounter: 'fey-step',
  };

  it('умение вида разбирается с ресурсом у ссылки', () => {
    const loaded = normalizeLoadedSpecies({
      features: [
        {
          name: { rus: 'Фейский шаг', eng: 'Fey Step' },
          grantedSpells: [FEATURE_SPELL],
        },
      ],
    });

    expect(loaded.features).toEqual([
      expect.objectContaining({
        grantedSpells: [expect.objectContaining(FEATURE_SPELL)],
      }),
    ]);
  });

  it('сохранение вида ресурс у ссылки не теряет', () => {
    const state: SpeciesCreate = {
      url: 'eladrin',
      name: { rus: 'Эладрин', eng: 'Eladrin', alt: [] },
      description: '',
      image: undefined,
      imageFrame: null,
      gallery: [],
      parent: undefined,
      source: { url: undefined, page: undefined },
      srdVersion: undefined,
      properties: {
        sizes: [],
        type: undefined,
        speed: {
          base: 30,
          fly: undefined,
          climb: undefined,
          swim: undefined,
          hover: false,
        },
        vision: undefined,
      },
      features: [
        {
          name: { rus: 'Фейский шаг', eng: 'Fey Step' },
          description: '',
          level: undefined,
          grantedSpells: [FEATURE_SPELL],
          mechanics: createFeatMechanics(),
          activeEffects: [],
          editorRows: createFeatEditorRows(),
        },
      ],
      innateSpells: [],
      mechanics: createFeatMechanics(),
      activeEffects: [],
      editorRows: createFeatEditorRows(),
      tags: [],
    };

    expect(
      transformSpeciesBeforeSubmit(state).features[0]?.grantedSpells,
    ).toEqual([expect.objectContaining(FEATURE_SPELL)]);
  });
});
