import type { Character } from './types';
import type { SheetExportVttgItem } from './vttg-items';
import type { SheetExportVttgSpell } from './vttg-spells';

import { z } from '~/utils/zod';
import {
  SUBSCRIPTION_ACTIVE_STATUS,
  SUBSCRIPTION_MY_API_PATH,
} from '~profile/activation/model';

import { fetchExportVttgItems, restrictExportVttgItems } from './vttg-items';
import { fetchExportVttgSpells, restrictExportVttgSpells } from './vttg-spells';

/** Подписки пользователя: от ответа нужен только статус. */
const subscriptionsResponseSchema = z.array(
  z.looseObject({ status: z.string() }),
);

/** Записи VTTG, которые экспорт листа кладёт в JSON рядом с персонажем. */
export interface SheetExportVttgData {
  /** Каталожные заклинания персонажа. */
  vttgSpells: SheetExportVttgSpell[];
  /** Каталожные предметы инвентаря со ссылками листа. */
  vttgItems: SheetExportVttgItem[];
}

/**
 * Есть ли у пользователя действующая подписка. Спрашивается на каждый экспорт:
 * подписка могла закончиться с прошлой загрузки страницы. Ошибка запроса (гость,
 * сервис недоступен) — «подписки нет».
 *
 * @returns true — подписка действует.
 */
async function hasSubscriptionForExport(): Promise<boolean> {
  try {
    const response = await $fetch<unknown>(SUBSCRIPTION_MY_API_PATH, {
      retry: 0,
    });

    const parsed = subscriptionsResponseSchema.safeParse(response);

    // То же правило, что у `hasActiveSubscription`: действует хотя бы одна.
    return (
      parsed.success
      && parsed.data.some(
        (subscription) => subscription.status === SUBSCRIPTION_ACTIVE_STATUS,
      )
    );
  } catch {
    return false;
  }
}

/**
 * Заклинания и предметы персонажа целиком, в форме VTTG — для экспорта листа в
 * JSON: модуль импорта кладёт их на актёра, не ища в компендиуме мира.
 *
 * Подписка проверяется здесь, на сайте, перед экспортом — один раз на оба
 * списка. Без неё у записей вне SRD механика и активные эффекты в файл не
 * попадают; записи SRD уходят целиком всем.
 *
 * Функция не выбрасывает: что не загрузилось, того в файле не будет.
 *
 * @param character персонаж.
 * @returns заклинания и предметы в форме VTTG.
 */
export async function loadExportVttgData(
  character: Character,
): Promise<SheetExportVttgData> {
  const [isSubscriber, spells, items] = await Promise.all([
    hasSubscriptionForExport(),
    fetchExportVttgSpells(character),
    fetchExportVttgItems(character),
  ]);

  if (isSubscriber) {
    return { vttgSpells: spells, vttgItems: items };
  }

  return {
    vttgSpells: restrictExportVttgSpells(spells),
    vttgItems: restrictExportVttgItems(items),
  };
}
