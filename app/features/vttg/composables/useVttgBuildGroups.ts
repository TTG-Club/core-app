import type { VttgBuildId } from '#shared/types';

import { getVttgBuildGroupRows } from '../model';
import { useVttgBuilds } from './useVttgBuilds';

/**
 * Список сборок VTTG, готовый к показу: группы «на компьютер» и «сервер» со
 * строками платформ. Общий для кабинета и лендинга, чтобы версии, подписи и
 * состояние «Скоро» считались в одном месте. Запрос уходит после монтирования.
 *
 * @param detectedBuildId сборка под систему посетителя — её строка помечается.
 */
export function useVttgBuildGroups(
  detectedBuildId?: MaybeRefOrGetter<VttgBuildId | undefined>,
) {
  const { buildsById, status, error, load, refresh } = useVttgBuilds();

  // `idle` наравне с `pending`: до onMounted запрос ещё не ушёл, но список уже
  // рисуется — на сервере и на клиенте это должен быть один и тот же скелетон,
  // иначе гидратация ругается на несовпадение разметки.
  const isLoading = computed(
    () => status.value === 'idle' || status.value === 'pending',
  );

  const groups = computed(() =>
    getVttgBuildGroupRows(
      buildsById.value,
      isLoading.value,
      toValue(detectedBuildId),
    ),
  );

  onMounted(load);

  return { groups, isLoading, error, refresh };
}
