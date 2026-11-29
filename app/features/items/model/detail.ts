import type { SourceResponse } from '~/shared/types';

/** Позиция набора в ответе карточки: название уже актуальное. */
export interface ItemKitContentResponse {
  /** Слаг предмета раздела «Предметы»; пусто — свободное уточнение. */
  url?: string;
  name: string;
  /** Количество; пусто — одна штука. */
  quantity?: number;
  /** Уточнение к позиции («по вашему выбору»). */
  description?: string;
}

/**
 * Пояснение позиции набора для скобок после названия: «Факел (10)»,
 * «Мел (1 кусочек)». Единственный предмет числом не подписывают.
 *
 * @param entry позиция набора.
 * @returns пояснение; '' — скобки не нужны.
 */
export function formatItemKitNote(entry: ItemKitContentResponse): string {
  return [
    entry.quantity && entry.quantity > 1 ? String(entry.quantity) : undefined,
    entry.description,
  ]
    .filter(Boolean)
    .join(', ');
}

export interface ItemDetailResponse {
  url: string;
  name: {
    rus: string;
    eng: string;
  };
  image: string;
  subtitle: string;
  source: SourceResponse;
  description: Array<string>;
  updatedAt: string;
  types: string;
  cost: string | undefined; // стоимость
  weight: string | undefined; // вес
  /** Число использований; не задано — счётчика нет. */
  uses?: number;
  /** Содержимое набора; не задано — предмет не набор. */
  contents?: Array<ItemKitContentResponse>;
}
