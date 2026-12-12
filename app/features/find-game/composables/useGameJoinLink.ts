import type { MaybeRefOrGetter } from 'vue';

import {
  disableGameJoinLink,
  fetchGameJoinLink,
  regenerateGameJoinLink,
} from '../model';

/**
 * Ссылка быстрого входа своей игры глазами мастера: прочитать, выпустить
 * новую взамен прежней или выключить.
 *
 * @param gameId Игра мастера; `null` — не запрашивать.
 */
export function useGameJoinLink(gameId: MaybeRefOrGetter<string | null>) {
  const currentGameId = computed(() => toValue(gameId));

  const {
    data: code,
    status,
    refresh,
  } = useAsyncData(
    () => `find-game-join-link-${currentGameId.value ?? 'none'}`,
    async () => {
      const game = currentGameId.value;

      if (!game) {
        return null;
      }

      return await fetchGameJoinLink(game);
    },
    {
      watch: [currentGameId],
      deep: false,
      server: false,
      default: () => null,
    },
  );

  const isLoading = computed(
    () => status.value !== 'success' && status.value !== 'error',
  );

  /** Выпускает новую ссылку; прежняя перестаёт работать. */
  async function regenerate(): Promise<void> {
    const game = currentGameId.value;

    if (!game) {
      return;
    }

    code.value = await regenerateGameJoinLink(game);
  }

  /** Выключает ссылку. */
  async function disable(): Promise<void> {
    const game = currentGameId.value;

    if (!game) {
      return;
    }

    await disableGameJoinLink(game);
    code.value = null;
  }

  return {
    code,
    isLoading,
    refresh,
    regenerate,
    disable,
  };
}
