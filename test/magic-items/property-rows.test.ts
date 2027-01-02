import type { MagicItemDetailResponse } from '~magic-items/model';

import { describe, expect, it } from 'vitest';

import {
  createEmptyMagicItemMechanics,
  getMagicItemBaseWeaponDataKey,
  getMagicItemPropertyRows,
  isMagicItemWeapon,
  MAGIC_ITEM_PROPERTY_LABELS,
  parseMagicItemBaseItemUrls,
  parseMagicItemBaseWeapon,
} from '~magic-items/model';
import {
  createEmptyDamageFormulaPart,
  describeDamageFormulaCreatureTypes,
  listDamageFormulaCreatureTypes,
} from '~ui/damage-formula';

/** Слаг «Булавы распада». */
const MACE_OF_DISRUPTION_URL = 'mace-of-disruption-dmg';

/** Слаг немагической булавы. */
const MACE_URL = 'mace-phb';

/** Ключ типа существа «исчадие». */
const FIEND_CREATURE_TYPE = 'fiend';

/** Ключ типа существа «нежить». */
const UNDEAD_CREATURE_TYPE = 'undead';

/** Урон излучением по исчадиям. */
const RADIANT_AGAINST_FIENDS_FORMULA = `2к6@dmg.radiant@target.type.${FIEND_CREATURE_TYPE}`;

/** Тот же урон излучением по нежити. */
const RADIANT_AGAINST_UNDEAD_FORMULA = `2к6@dmg.radiant@target.type.${UNDEAD_CREATURE_TYPE}`;

/** Урон огнём по любой цели. */
const FIRE_FORMULA = '2к6@dmg.fire';

/** «Сырой» ответ немагической булавы. */
const MACE_RAW_RESPONSE = {
  name: { rus: 'Булава', eng: 'Mace' },
  weapon: {
    damageParts: [{ formula: '1к6@dmg.bludgeoning', target: 'selected' }],
  },
};

/** «Сырой» ответ длинного меча: оружие со свойством «Универсальное». */
const LONGSWORD_RAW_RESPONSE = {
  name: { rus: 'Длинный меч', eng: 'Longsword' },
  weapon: {
    damageParts: [
      {
        formula: '1к8@dmg.slashing',
        target: 'selected',
        versatileFormula: '1к10@dmg.slashing',
      },
    ],
  },
};

/** «Сырой» ответ короткого меча: лёгкое оружие с приёмом «Подавление». */
const SHORTSWORD_RAW_RESPONSE = {
  name: { rus: 'Короткий меч', eng: 'Shortsword' },
  weapon: {
    damageParts: [{ formula: '1к6@dmg.piercing', target: 'selected' }],
    properties: ['FINESSE', 'LIGHT'],
    mastery: 'VEX',
    range: { normal: 0, max: null },
  },
};

/** «Сырой» ответ трезубца: метательное оружие с дистанцией. */
const TRIDENT_RAW_RESPONSE = {
  name: { rus: 'Трезубец', eng: 'Trident' },
  weapon: {
    damageParts: [{ formula: '1к8@dmg.piercing', target: 'selected' }],
    properties: ['THROWN', 'VERSATILE'],
    mastery: 'TOPPLE',
    range: { normal: 20, max: 60 },
  },
};

/** «Сырой» ответ духовой трубки: урон — одно число без костей. */
const BLOWGUN_RAW_RESPONSE = {
  name: { rus: 'Духовая трубка', eng: 'Blowgun' },
  weapon: {
    damageParts: [{ formula: '1@dmg.piercing', target: 'selected' }],
  },
};

/**
 * Создаёт деталь магического предмета с частями дополнительного урона.
 *
 * @param formulas формулы частей дополнительного урона.
 * @returns деталь предмета без прочей структуры.
 */
function createMagicItemDetail(
  formulas: Array<string>,
): MagicItemDetailResponse {
  return {
    url: MACE_OF_DISRUPTION_URL,
    name: { rus: 'Булава распада', eng: 'Mace of Disruption' },
    image: '',
    subtitle: 'Оружие (булава), редкое (требуется настройка)',
    source: {
      name: { label: 'DMG', rus: 'Руководство мастера', eng: 'DMG' },
      group: { label: 'Basic', rus: 'Официальные источники' },
      page: 225,
    },
    description: [],
    updatedAt: '',
    damageParts: formulas.map((formula) => ({
      ...createEmptyDamageFormulaPart(),
      formula,
    })),
  };
}

/**
 * Находит строки значения свойства по его названию.
 *
 * @param magicItem деталь магического предмета.
 * @param propertyLabel название строки блока свойств.
 * @param baseWeaponResponse «сырой» ответ основы; без него основы нет.
 * @returns строки значения; `undefined` — такой строки в блоке нет.
 */
function findPropertyLines(
  magicItem: MagicItemDetailResponse,
  propertyLabel: string,
  baseWeaponResponse?: unknown,
): Array<string> | undefined {
  return getMagicItemPropertyRows(
    magicItem,
    parseMagicItemBaseWeapon(baseWeaponResponse),
  ).find((propertyRow) => propertyRow.label === propertyLabel)?.lines;
}

describe('типы существ в формуле урона', () => {
  it('читает тип существа из токена', () => {
    expect(
      listDamageFormulaCreatureTypes(RADIANT_AGAINST_UNDEAD_FORMULA),
    ).toEqual([UNDEAD_CREATURE_TYPE]);
  });

  it('у урона по любой цели типов нет', () => {
    expect(listDamageFormulaCreatureTypes(FIRE_FORMULA)).toEqual([]);
  });

  it('перечисляет типы фразой', () => {
    expect(describeDamageFormulaCreatureTypes([FIEND_CREATURE_TYPE])).toBe(
      'по исчадиям',
    );

    expect(
      describeDamageFormulaCreatureTypes([
        FIEND_CREATURE_TYPE,
        UNDEAD_CREATURE_TYPE,
      ]),
    ).toBe('по исчадиям и нежити');

    expect(describeDamageFormulaCreatureTypes([])).toBe('');
  });
});

describe('строки блока свойств магического предмета', () => {
  it('склеивает одинаковый урон по разным типам существ в одну строку', () => {
    const magicItem = createMagicItemDetail([
      RADIANT_AGAINST_FIENDS_FORMULA,
      RADIANT_AGAINST_UNDEAD_FORMULA,
    ]);

    expect(
      findPropertyLines(magicItem, MAGIC_ITEM_PROPERTY_LABELS.extraDamage),
    ).toEqual(['2к6 урона излучением – по исчадиям и нежити']);
  });

  it('урон по любой цели не склеивает и условием не подписывает', () => {
    const magicItem = createMagicItemDetail([FIRE_FORMULA, FIRE_FORMULA]);

    expect(
      findPropertyLines(magicItem, MAGIC_ITEM_PROPERTY_LABELS.extraDamage),
    ).toEqual(['2к6 урона огнём', '2к6 урона огнём']);
  });

  it('разный урон по типам существ оставляет разными строками', () => {
    const magicItem = createMagicItemDetail([
      RADIANT_AGAINST_UNDEAD_FORMULA,
      '1к6@dmg.fire@target.type.plant',
    ]);

    expect(
      findPropertyLines(magicItem, MAGIC_ITEM_PROPERTY_LABELS.extraDamage),
    ).toEqual([
      '2к6 урона излучением – по нежити',
      '1к6 урона огнём – по растениям',
    ]);
  });

  it('подписывает лечение хитами, а урон — видом урона', () => {
    const magicItem = createMagicItemDetail([
      '30@heal',
      '1@heal',
      '2к4+2@heal',
      '5@heal.temp',
      '1к6@dmg.cold',
      '2к6@dmg.piercing',
      '1к8',
    ]);

    expect(
      findPropertyLines(magicItem, MAGIC_ITEM_PROPERTY_LABELS.extraDamage),
    ).toEqual([
      '30 хитов',
      '1 хит',
      '2к4+2 хитов',
      '5 временных хитов',
      '1к6 урона холодом',
      '2к6 колющего урона',
      '1к8 урона',
    ]);
  });

  it('первой строкой показывает основной урон немагической основы', () => {
    const magicItem = createMagicItemDetail([RADIANT_AGAINST_UNDEAD_FORMULA]);

    const [firstRow] = getMagicItemPropertyRows(
      magicItem,
      parseMagicItemBaseWeapon(MACE_RAW_RESPONSE),
    );

    expect(firstRow).toEqual({
      key: 'baseDamage',
      label: MAGIC_ITEM_PROPERTY_LABELS.baseDamage,
      lines: ['1к6 дробящий (булава)'],
    });
  });

  it('у универсального оружия называет урон двуручного хвата', () => {
    const magicItem = createMagicItemDetail([FIRE_FORMULA]);

    expect(
      findPropertyLines(
        magicItem,
        MAGIC_ITEM_PROPERTY_LABELS.baseDamage,
        LONGSWORD_RAW_RESPONSE,
      ),
    ).toEqual(['1к8 рубящий, двумя руками 1к10 рубящий (длинный меч)']);
  });

  it('плоский урон основы показывает числом с типом', () => {
    const magicItem = createMagicItemDetail([FIRE_FORMULA]);

    expect(
      findPropertyLines(
        magicItem,
        MAGIC_ITEM_PROPERTY_LABELS.baseDamage,
        BLOWGUN_RAW_RESPONSE,
      ),
    ).toEqual(['1 колющий (духовая трубка)']);
  });

  it('показывает свойства и приём основы ссылками на глоссарий', () => {
    const magicItem = createMagicItemDetail([]);

    expect(
      findPropertyLines(
        magicItem,
        MAGIC_ITEM_PROPERTY_LABELS.weaponProperties,
        SHORTSWORD_RAW_RESPONSE,
      ),
    ).toEqual([
      '{@glossary Фехтовальное|url:finesse-phb}, {@glossary лёгкое|url:light-phb}',
    ]);

    expect(
      findPropertyLines(
        magicItem,
        MAGIC_ITEM_PROPERTY_LABELS.weaponMastery,
        SHORTSWORD_RAW_RESPONSE,
      ),
    ).toEqual(['{@glossary Подавление|url:vex-phb}']);
  });

  it('дистанцию указывает только у метательного свойства', () => {
    expect(
      findPropertyLines(
        createMagicItemDetail([]),
        MAGIC_ITEM_PROPERTY_LABELS.weaponProperties,
        TRIDENT_RAW_RESPONSE,
      ),
    ).toEqual([
      '{@glossary Метательное|url:thrown-phb} (дистанция 20/60), {@glossary универсальное|url:versatile-phb}',
    ]);
  });

  it('основа без свойств и приёма лишних строк не даёт', () => {
    expect(
      getMagicItemPropertyRows(
        createMagicItemDetail([]),
        parseMagicItemBaseWeapon(MACE_RAW_RESPONSE),
      ).map((propertyRow) => propertyRow.key),
    ).toEqual(['baseDamage']);
  });

  it('в пассивных свойствах длинное тире заменяет коротким', () => {
    const magicItem = {
      ...createMagicItemDetail([]),
      mechanics: {
        ...createEmptyMagicItemMechanics(),
        passive: 'Осталось 25 хитов и меньше — Мудрость Сл. 15',
      },
    };

    expect(
      findPropertyLines(magicItem, MAGIC_ITEM_PROPERTY_LABELS.passive),
    ).toEqual(['Осталось 25 хитов и меньше – Мудрость Сл. 15']);
  });

  it('без основы строки основного урона нет', () => {
    const magicItem = createMagicItemDetail([FIRE_FORMULA]);

    expect(
      findPropertyLines(magicItem, MAGIC_ITEM_PROPERTY_LABELS.baseDamage),
    ).toBeUndefined();
  });
});

describe('немагическая основа магического предмета', () => {
  it('читает слаги основы из «сырого» ответа раздела', () => {
    expect(parseMagicItemBaseItemUrls({ items: [MACE_URL] })).toEqual([
      MACE_URL,
    ]);

    expect(parseMagicItemBaseItemUrls({})).toEqual([]);
    expect(parseMagicItemBaseItemUrls(null)).toEqual([]);
  });

  it('предмет без урона оружия основой не считается', () => {
    expect(
      parseMagicItemBaseWeapon({ name: { rus: 'Плащ' }, weapon: null }),
    ).toBeUndefined();

    expect(parseMagicItemBaseWeapon(undefined)).toBeUndefined();
  });

  it('основу догружает только оружие', () => {
    const cloak = {
      ...createMagicItemDetail([]),
      subtitle: 'Чудесный предмет, необычное',
    };

    // Оружие без бонусов и своего урона узнаём по подзаголовку
    expect(isMagicItemWeapon(createMagicItemDetail([]))).toBe(true);
    expect(isMagicItemWeapon(cloak)).toBe(false);

    expect(
      isMagicItemWeapon({
        ...cloak,
        damageParts: createMagicItemDetail([FIRE_FORMULA]).damageParts,
      }),
    ).toBe(true);

    expect(
      isMagicItemWeapon({
        ...cloak,
        bonuses: { attack: 1, damage: 1, armorClass: 0 },
      }),
    ).toBe(true);

    expect(
      isMagicItemWeapon({
        ...cloak,
        bonuses: { attack: 0, damage: 0, armorClass: 1 },
      }),
    ).toBe(false);
  });

  it('ключ запроса зависит от слагов основы', () => {
    expect(
      getMagicItemBaseWeaponDataKey(MACE_OF_DISRUPTION_URL, undefined),
    ).not.toBe(
      getMagicItemBaseWeaponDataKey(MACE_OF_DISRUPTION_URL, [MACE_URL]),
    );
  });
});
