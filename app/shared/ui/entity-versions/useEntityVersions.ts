import type { ComputedRef } from 'vue';

import type { EntityVersion } from './schema';
import type { EntityPath } from './utils';

import {
  ENTITY_VERSIONS_API_PATH,
  ENTITY_VERSIONS_KEY_PREFIX,
} from './constants';
import { entityVersionListSchema } from './schema';

/**
 * Загружает версии записи. Ошибку не показывает: без версий шапка просто
 * остаётся с одним источником, как раньше.
 *
 * @param entity раздел и адрес записи.
 * @returns версии; пусто, если версия одна или ответ не разобрался.
 */
async function fetchEntityVersions(
  entity: EntityPath,
): Promise<Array<EntityVersion>> {
  try {
    const response = await $fetch<unknown>(
      `${ENTITY_VERSIONS_API_PATH}/${entity.section}/${encodeURIComponent(entity.url)}`,
    );

    const result = entityVersionListSchema.safeParse(response);

    return result.success ? result.data : [];
  } catch (error) {
    consola.warn('[useEntityVersions]', error);

    return [];
  }
}

/**
 * Версии открытой записи для переключателя в шапке: основа и записи,
 * сделанные на её основе (паладин из PHB и паладин из WoW).
 *
 * @param entity раздел и адрес записи; `undefined` — версий не бывает.
 * @returns версии записи, основа первой; пусто, если показывать нечего.
 */
export function useEntityVersions(
  entity: MaybeRefOrGetter<EntityPath | undefined>,
): ComputedRef<Array<EntityVersion>> {
  // Ключ — по самой записи: у соседних записей версии разные, а общий ключ
  // отдал бы им набор первой открытой
  const key = computed(() => {
    const current = toValue(entity);

    return current
      ? `${ENTITY_VERSIONS_KEY_PREFIX}:${current.section}:${current.url}`
      : ENTITY_VERSIONS_KEY_PREFIX;
  });

  const { data } = useAsyncData(
    key,
    () => {
      const current = toValue(entity);

      return current ? fetchEntityVersions(current) : Promise.resolve([]);
    },
    { default: () => [], lazy: true },
  );

  return computed(() => data.value ?? []);
}
