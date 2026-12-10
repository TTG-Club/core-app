import type { Character, CharacterInventoryItem } from './types';

import { chunk } from 'es-toolkit';

import { z } from '~/utils/zod';

import {
  SHEET_EXPORT_VTTG_ITEM_MECHANICS_FIELDS,
  SHEET_EXPORT_VTTG_ITEMS_BATCH_SIZE,
  SHEET_EXPORT_VTTG_ITEMS_PATH,
} from './constants';
import { isCustomInventoryItem } from './utils';

/** Раздел сайта, из которого предмет попал в инвентарь. */
const vttgItemOriginSchema = z.enum(['item', 'magic-item']);

/**
 * Предмет в форме VTTG вместе со ссылкой листа: `id` записи VTTG не всегда
 * совпадает со ссылкой сайта, поэтому модуль сопоставляет запись с предметом
 * инвентаря по разделу и ссылке.
 */
const vttgInventoryItemSchema = z.object({
  origin: vttgItemOriginSchema,
  url: z.string().min(1),
  item: z.looseObject({
    id: z.string().min(1),
    isSRD: z.boolean().optional(),
  }),
});

/** Предмет в форме VTTG, как его кладёт экспорт. */
export type SheetExportVttgItem = z.infer<typeof vttgInventoryItemSchema>;

/** Ответ сервера: предметы по ссылкам. */
const vttgItemsResponseSchema = z.array(z.unknown());

/** Ссылки инвентаря по разделам сайта. */
interface InventoryUrls {
  items: string[];
  magicItems: string[];
}

/**
 * Ссылки каталожных предметов инвентаря по разделам. Свои предметы (`custom:`)
 * сюда не идут — их поля и так лежат в листе.
 *
 * @param inventory инвентарь персонажа.
 * @returns ссылки обычных и магических предметов без повторов.
 */
function collectInventoryUrls(
  inventory: CharacterInventoryItem[],
): InventoryUrls {
  const catalog = inventory.filter(
    (inventoryItem) => !isCustomInventoryItem(inventoryItem),
  );

  const urlsOf = (isMagic: boolean): string[] => [
    ...new Set(
      catalog
        .filter(
          (inventoryItem) =>
            (inventoryItem.category === 'MAGIC_ITEM') === isMagic,
        )
        .map((inventoryItem) => inventoryItem.url),
    ),
  ];

  return { items: urlsOf(false), magicItems: urlsOf(true) };
}

/**
 * Загружает одну пачку предметов. Отказ не срывает экспорт: предметов пачки в
 * файле просто не будет, и модуль соберёт их из полей листа, как раньше.
 *
 * @param urls ссылки пачки по разделам.
 * @returns предметы пачки.
 */
async function fetchItemBatch(
  urls: InventoryUrls,
): Promise<SheetExportVttgItem[]> {
  try {
    const response = await $fetch<unknown>(SHEET_EXPORT_VTTG_ITEMS_PATH, {
      query: { item: urls.items, magicItem: urls.magicItems },
      retry: 0,
    });

    const parsed = vttgItemsResponseSchema.safeParse(response);

    if (!parsed.success) {
      return [];
    }

    return parsed.data.flatMap((entry) => {
      const inventoryItem = vttgInventoryItemSchema.safeParse(entry);

      return inventoryItem.success ? [inventoryItem.data] : [];
    });
  } catch (error) {
    consola.error(error);

    return [];
  }
}

/**
 * Предметы инвентаря целиком, в форме VTTG — для экспорта листа в JSON.
 * Подписку функция не учитывает: это делает {@link restrictExportVttgItems}.
 *
 * Функция не выбрасывает: что не загрузилось, того в файле не будет.
 *
 * @param character персонаж.
 * @returns предметы в форме VTTG со ссылками листа.
 */
export async function fetchExportVttgItems(
  character: Character,
): Promise<SheetExportVttgItem[]> {
  const urls = collectInventoryUrls(character.inventory);

  const batches = [
    ...chunk(urls.items, SHEET_EXPORT_VTTG_ITEMS_BATCH_SIZE).map(
      (batch): InventoryUrls => ({ items: batch, magicItems: [] }),
    ),
    ...chunk(urls.magicItems, SHEET_EXPORT_VTTG_ITEMS_BATCH_SIZE).map(
      (batch): InventoryUrls => ({ items: [], magicItems: batch }),
    ),
  ];

  const loaded = await Promise.all(
    batches.map((batch) => fetchItemBatch(batch)),
  );

  return loaded.flat();
}

/**
 * Убирает у предмета механику (см. {@link SHEET_EXPORT_VTTG_ITEM_MECHANICS_FIELDS}),
 * а метка `automation: false` говорит модулю, что её убрали намеренно.
 *
 * @param entry предмет в форме VTTG.
 * @returns предмет без механики.
 */
function withoutItemMechanics(entry: SheetExportVttgItem): SheetExportVttgItem {
  const item = Object.fromEntries(
    Object.entries(entry.item).filter(
      ([field]) => !SHEET_EXPORT_VTTG_ITEM_MECHANICS_FIELDS.includes(field),
    ),
  );

  return {
    ...entry,
    item: { ...item, id: entry.item.id, automation: false },
  };
}

/**
 * Предметы для пользователя без подписки: у предметов вне SRD механика и
 * активные эффекты в файл не попадают (см. {@link withoutItemMechanics}).
 * Предметы SRD уходят целиком всем.
 *
 * @param items предметы в форме VTTG.
 * @returns те же предметы, у предметов вне SRD — без механики.
 */
export function restrictExportVttgItems(
  items: SheetExportVttgItem[],
): SheetExportVttgItem[] {
  return items.map((entry) =>
    entry.item.isSRD === true ? entry : withoutItemMechanics(entry),
  );
}
