import { describe, expect, it } from 'vitest';

import {
  getCustomInventoryItemDraft,
  NEW_CUSTOM_INVENTORY_ITEM,
  toCustomInventoryItem,
  toUpdatedCustomInventoryItem,
} from '~character-sheet/model';

const ITEM_URL = 'custom:arrow';

describe('вес своего предмета', () => {
  it.each([0.02, 0.05, 0.075, 0.5, 1.25])(
    'сохраняет дробный вес %d после правки',
    (weight) => {
      const inventoryItem = toCustomInventoryItem(ITEM_URL, {
        ...NEW_CUSTOM_INVENTORY_ITEM,
        name: 'Стрела',
      });

      if (!inventoryItem) {
        throw new Error('Предмет с названием должен создаваться');
      }

      const updatedItem = toUpdatedCustomInventoryItem(inventoryItem, {
        ...getCustomInventoryItemDraft(inventoryItem),
        weight,
      });

      expect(updatedItem?.weight).toBe(weight);
    },
  );
});
