import type { Character, CharacterSpell } from './types';

import { chunk } from 'es-toolkit';

import { z } from '~/utils/zod';
import {
  SUBSCRIPTION_ACTIVE_STATUS,
  SUBSCRIPTION_MY_API_PATH,
} from '~profile/activation/model';

import {
  SHEET_EXPORT_VTTG_SPELL_CARD_FIELDS,
  SHEET_EXPORT_VTTG_SPELLS_BATCH_SIZE,
  SHEET_EXPORT_VTTG_SPELLS_PATH,
} from './constants';
import { getAvailableInnateSpells, isCustomSpell } from './utils';

/** Заклинание в форме VTTG: опознавательные поля, остальное — как прислал сервер. */
const vttgSpellSchema = z.looseObject({
  id: z.string().min(1),
  isSRD: z.boolean().optional(),
});

/** Заклинание в форме VTTG, как его кладёт экспорт. */
export type SheetExportVttgSpell = z.infer<typeof vttgSpellSchema>;

/** Ответ сервера: заклинания по ссылкам. */
const vttgSpellsResponseSchema = z.array(z.unknown());

/** Подписки пользователя: от ответа нужен только статус. */
const subscriptionsResponseSchema = z.array(
  z.looseObject({ status: z.string() }),
);

/**
 * Ссылки каталожных заклинаний персонажа: книга, выданные видом, чертами и
 * классом, и заклинания на самих чертах. Свои заклинания (`custom:`) сюда не
 * идут — их поля и так лежат в листе.
 *
 * @param character персонаж.
 * @returns ссылки без повторов.
 */
function collectCatalogSpellUrls(character: Character): string[] {
  const spells: CharacterSpell[] = [
    ...character.spells,
    ...getAvailableInnateSpells(character),
    ...character.features.flatMap((feature) => feature.spells ?? []),
  ];

  return [
    ...new Set(
      spells.filter((spell) => !isCustomSpell(spell)).map((spell) => spell.url),
    ),
  ];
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
 * Оставляет у заклинания только карточку: название, круг, школу, время,
 * дистанцию, длительность, компоненты и текст. Механика и активные эффекты
 * вырезаются, а метка `automation: false` говорит модулю, что их убрали
 * намеренно.
 *
 * @param spell заклинание в форме VTTG.
 * @returns заклинание без механики.
 */
function toSpellCard(spell: SheetExportVttgSpell): SheetExportVttgSpell {
  const card = Object.fromEntries(
    Object.entries(spell).filter(([field]) =>
      SHEET_EXPORT_VTTG_SPELL_CARD_FIELDS.includes(field),
    ),
  );

  return { ...card, id: spell.id, automation: false };
}

/**
 * Загружает одну пачку заклинаний. Отказ не срывает экспорт: заклинаний пачки в
 * файле просто не будет, и модуль найдёт их в компендиуме мира, как раньше.
 *
 * @param urls ссылки заклинаний.
 * @returns заклинания пачки.
 */
async function fetchSpellBatch(
  urls: string[],
): Promise<SheetExportVttgSpell[]> {
  try {
    const response = await $fetch<unknown>(SHEET_EXPORT_VTTG_SPELLS_PATH, {
      query: { url: urls },
      retry: 0,
    });

    const parsed = vttgSpellsResponseSchema.safeParse(response);

    if (!parsed.success) {
      return [];
    }

    return parsed.data.flatMap((entry) => {
      const spell = vttgSpellSchema.safeParse(entry);

      return spell.success ? [spell.data] : [];
    });
  } catch (error) {
    consola.error(error);

    return [];
  }
}

/**
 * Заклинания персонажа целиком, в форме VTTG — для экспорта листа в JSON.
 *
 * Без действующей подписки у заклинаний вне SRD в файл попадает только
 * карточка: механика и активные эффекты — часть подписки (см.
 * {@link toSpellCard}). Заклинания SRD уходят целиком всем.
 *
 * Функция не выбрасывает: что не загрузилось, того в файле не будет.
 *
 * @param character персонаж.
 * @returns заклинания в форме VTTG.
 */
export async function loadExportVttgSpells(
  character: Character,
): Promise<SheetExportVttgSpell[]> {
  const urls = collectCatalogSpellUrls(character);

  if (urls.length === 0) {
    return [];
  }

  const [isSubscriber, batches] = await Promise.all([
    hasSubscriptionForExport(),
    Promise.all(
      chunk(urls, SHEET_EXPORT_VTTG_SPELLS_BATCH_SIZE).map((batch) =>
        fetchSpellBatch(batch),
      ),
    ),
  ]);

  const spells = batches.flat();

  if (isSubscriber) {
    return spells;
  }

  return spells.map((spell) =>
    spell.isSRD === true ? spell : toSpellCard(spell),
  );
}
