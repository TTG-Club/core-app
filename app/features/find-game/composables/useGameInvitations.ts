import type { MaybeRefOrGetter } from 'vue';

import type { CreateGameInvitationsRequest } from '../model';

import {
  cancelGameInvitation,
  createGameInvitations,
  fetchGameInvitations,
} from '../model';

/**
 * Приглашения своей игры глазами мастера: список, отправка новых и отзыв
 * неотвеченных. Каждое неотвеченное приглашение держит свободное место,
 * поэтому после любой правки вызывающий перечитывает и саму игру.
 *
 * @param gameId Игра мастера; `null` — не запрашивать.
 */
export function useGameInvitations(gameId: MaybeRefOrGetter<string | null>) {
  const currentGameId = computed(() => toValue(gameId));

  const {
    data: invitations,
    status,
    refresh,
  } = useAsyncData(
    () => `find-game-invitations-${currentGameId.value ?? 'none'}`,
    async () => {
      const game = currentGameId.value;

      if (!game) {
        return [];
      }

      return await fetchGameInvitations(game);
    },
    {
      watch: [currentGameId],
      deep: false,
      server: false,
      default: () => [],
    },
  );

  const isLoading = computed(
    () => status.value !== 'success' && status.value !== 'error',
  );

  /**
   * Отправляет приглашения и перечитывает список.
   * @param request Адреса и игроки.
   */
  async function invite(request: CreateGameInvitationsRequest): Promise<void> {
    const game = currentGameId.value;

    if (!game) {
      return;
    }

    await createGameInvitations(game, request);
    await refresh();
  }

  /**
   * Отзывает неотвеченное приглашение и перечитывает список.
   * @param invitationId Идентификатор приглашения.
   */
  async function cancel(invitationId: string): Promise<void> {
    const game = currentGameId.value;

    if (!game) {
      return;
    }

    await cancelGameInvitation(game, invitationId);
    await refresh();
  }

  return {
    invitations,
    isLoading,
    invite,
    cancel,
    refresh,
  };
}
