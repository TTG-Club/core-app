import type { MaybeRefOrGetter } from 'vue';

import type {
  CreateGameRegistrationRequest,
  ReceivedGameInvitation,
} from '../model';

import {
  acceptGameInvitation,
  declineGameInvitation,
  fetchGameInvitationByToken,
  fetchOwnGameInvitation,
} from '../model';

/**
 * Загружает приглашение: по токену из письма — даже гостю, иначе своё
 * приглашение по нику — только вошедшему.
 *
 * @param gameId Игра со страницы.
 * @param token Токен из адреса страницы.
 * @param isSignedIn Вошёл ли пользователь.
 */
async function loadInvitation(
  gameId: string,
  token: string | null,
  isSignedIn: boolean,
): Promise<ReceivedGameInvitation | null> {
  if (token) {
    const invitation = await fetchGameInvitationByToken(token);

    // Токен от другой игры к этой странице отношения не имеет.
    return invitation.gameId === gameId ? invitation : null;
  }

  return isSignedIn ? await fetchOwnGameInvitation(gameId) : null;
}

/**
 * Приглашение мастера глазами приглашённого на странице игры.
 *
 * Приглашение по почте находится по токену из ссылки письма, по нику — по
 * учётной записи. Принятое приглашение сразу вводит игрока в состав, отказ
 * освобождает место; мастер в обоих случаях получает уведомление.
 *
 * @param gameId Игра со страницы.
 * @param token Токен приглашения из адреса страницы; `null` — его нет.
 */
export function useReceivedGameInvitation(
  gameId: MaybeRefOrGetter<string>,
  token: MaybeRefOrGetter<string | null>,
) {
  const { isLoggedIn } = useUser();

  const currentGameId = computed(() => toValue(gameId));
  const currentToken = computed(() => toValue(token));

  const { data: invitation, refresh } = useAsyncData(
    () =>
      `find-game-received-invitation-${currentGameId.value}-${currentToken.value ?? 'own'}`,
    async () => {
      if (!currentGameId.value) {
        return null;
      }

      try {
        return await loadInvitation(
          currentGameId.value,
          currentToken.value,
          isLoggedIn.value,
        );
      } catch {
        // Неизвестный или чужой токен — просто нет приглашения: страница
        // игры от этого не ломается.
        return null;
      }
    },
    {
      watch: [currentGameId, currentToken, isLoggedIn],
      deep: false,
      server: false,
      default: () => null,
    },
  );

  const isPending = computed(() => invitation.value?.status === 'PENDING');

  /**
   * Принимает приглашение.
   * @param request Как игрок представил персонажа и как с ним связаться.
   */
  async function accept(request: CreateGameRegistrationRequest): Promise<void> {
    const current = invitation.value;

    if (!current) {
      return;
    }

    await acceptGameInvitation(current.id, currentToken.value, request);
    await refresh();
  }

  /** Отказывается от приглашения. */
  async function decline(): Promise<void> {
    const current = invitation.value;

    if (!current) {
      return;
    }

    await declineGameInvitation(current.id, currentToken.value);
    await refresh();
  }

  return {
    invitation,
    isPending,
    accept,
    decline,
  };
}
