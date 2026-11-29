import type {
  CharacterInventoryItem,
  ItemSummary,
} from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import {
  buildInventoryItem,
  getInventoryItemMenuItems,
  INVENTORY_CHARGES_KIND_LABELS,
  INVENTORY_UNPACK_MENU_LABEL,
  parseItemDetail,
  toKitEquipmentItems,
  unpackInventoryKitItems,
} from '~character-sheet/model';

const BASE_SUMMARY: ItemSummary = {
  url: 'rope',
  name: 'Верёвка',
  category: 'ITEM',
  typesLabel: '',
  cost: '1 зм',
  weight: 5,
  armor: null,
  weapon: null,
  activeEffects: [],
};

const HEALERS_KIT = buildInventoryItem({
  ...BASE_SUMMARY,
  url: 'healers-kit',
  name: 'Набор целителя',
  uses: 10,
});

const EXPLORERS_PACK: CharacterInventoryItem = {
  ...buildInventoryItem({
    ...BASE_SUMMARY,
    url: 'explorers-pack',
    name: 'Набор путешественника',
    contents: [
      { url: 'rope', name: 'Верёвка', quantity: 1, description: '' },
      { url: 'torch', name: 'Факел', quantity: 10, description: '' },
    ],
  }),
  quantity: 2,
};

const MENU_OPTIONS = {
  onRemove: () => undefined,
  twoHanded: false,
  attackAbility: null,
  rulesAttackAbility: null,
  attuned: false,
  active: false,
};

describe('использования предмета', () => {
  it('свежий предмет приходит с полным счётчиком вида «использования»', () => {
    expect(HEALERS_KIT.charges).toEqual({
      current: 10,
      max: 10,
      recovery: null,
      kind: 'uses',
    });
  });

  it('без использований счётчика нет', () => {
    expect(buildInventoryItem(BASE_SUMMARY).charges).toBeNull();
  });

  it('пункт восстановления подписан по виду счётчика', () => {
    const labels = getInventoryItemMenuItems({
      ...MENU_OPTIONS,
      onRestoreCharges: () => undefined,
      chargesKind: 'uses',
    }).map((menuItem) => menuItem.label);

    expect(labels).toContain(INVENTORY_CHARGES_KIND_LABELS.uses.restore);

    expect(labels).not.toContain(INVENTORY_CHARGES_KIND_LABELS.charges.restore);
  });
});

describe('деталь предмета', () => {
  it('читает использования и содержимое набора', () => {
    const summary = parseItemDetail({
      url: 'explorers-pack',
      name: { rus: 'Набор путешественника' },
      uses: 3,
      contents: [
        { url: 'torch', name: 'Факел', quantity: 10 },
        { name: 'Карта', description: 'древняя' },
        { url: null, name: '  ' },
      ],
    });

    expect(summary?.uses).toBe(3);

    expect(summary?.contents).toEqual([
      { url: 'torch', name: 'Факел', quantity: 10, description: '' },
      { url: null, name: 'Карта', quantity: 1, description: 'древняя' },
    ]);
  });

  it('предмет без полей набора читается как раньше', () => {
    const summary = parseItemDetail({ url: 'rope', name: { rus: 'Верёвка' } });

    expect(summary?.uses).toBe(0);
    expect(summary?.contents).toEqual([]);
    expect(buildInventoryItem(summary!)).not.toHaveProperty('kitContents');
  });
});

describe('распаковка набора', () => {
  it('меню предлагает распаковку только набору', () => {
    const withUnpack = getInventoryItemMenuItems({
      ...MENU_OPTIONS,
      onUnpack: () => undefined,
    }).map((menuItem) => menuItem.label);

    const withoutUnpack = getInventoryItemMenuItems(MENU_OPTIONS).map(
      (menuItem) => menuItem.label,
    );

    expect(withUnpack).toContain(INVENTORY_UNPACK_MENU_LABEL);
    expect(withoutUnpack).not.toContain(INVENTORY_UNPACK_MENU_LABEL);
  });

  it('позиции набора становятся позициями снаряжения', () => {
    expect(
      toKitEquipmentItems([
        { url: null, name: 'Карта', quantity: 1, description: 'древняя' },
      ]),
    ).toEqual([{ url: '', name: 'Карта', hint: 'древняя', quantity: 1 }]);
  });

  it('один набор из стопки уходит, позиции складываются с имеющимися', () => {
    const rope = { ...buildInventoryItem(BASE_SUMMARY), quantity: 2 };

    const torch = {
      ...buildInventoryItem({ ...BASE_SUMMARY, url: 'torch', name: 'Факел' }),
      quantity: 10,
    };

    const inventory = unpackInventoryKitItems(
      [rope, EXPLORERS_PACK],
      EXPLORERS_PACK.id,
      [{ ...rope, quantity: 1 }, torch],
    );

    expect(
      inventory.map((inventoryItem) => [
        inventoryItem.name,
        inventoryItem.quantity,
      ]),
    ).toEqual([
      ['Верёвка', 3],
      ['Набор путешественника', 1],
      ['Факел', 10],
    ]);
  });

  it('последний набор уходит из снаряжения целиком', () => {
    const inventory = unpackInventoryKitItems(
      [{ ...EXPLORERS_PACK, quantity: 1 }],
      EXPLORERS_PACK.id,
      [],
    );

    expect(inventory).toEqual([]);
  });

  it('набора уже нет — инвентарь не меняется', () => {
    const inventory = [buildInventoryItem(BASE_SUMMARY)];

    expect(unpackInventoryKitItems(inventory, 'item:missing', [])).toBe(
      inventory,
    );
  });
});
