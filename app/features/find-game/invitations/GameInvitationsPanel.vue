<script setup lang="ts">
  import type {
    CreateGameInvitationsRequest,
    Game,
    GameInvitation,
  } from '../model';

  import { useFindGameToast, useGameInvitations } from '../composables';
  import {
    GAME_INVITATION_CANCEL_LABEL,
    GAME_INVITATION_CANCELLED_TOAST,
    GAME_INVITATION_STATUS_COLORS,
    GAME_INVITATION_STATUS_LABELS,
    GAME_INVITATION_WAITING_EMAIL,
    GAME_INVITATIONS_EMPTY,
    GAME_INVITATIONS_SENT_TOAST,
    GAME_INVITATIONS_TITLE,
    GAME_INVITE_NO_FREE_SEATS,
    GAME_INVITE_PLAYERS_LABEL,
  } from '../model';
  import { ParticipantName } from '../ui';
  import { GameInviteModal } from './ui';

  /**
   * Приглашения мастера в свою игру: кнопка «Пригласить игроков» и список
   * уже отправленных с ответами. Неотвеченное приглашение держит место,
   * поэтому любая правка здесь меняет и занятость игры — об этом панель
   * сообщает странице событием `changed`.
   */
  const { game } = defineProps<{
    game: Game;
  }>();

  const emit = defineEmits<{
    changed: [];
  }>();

  const { showError, showSuccess } = useFindGameToast();
  const { format } = useDayjs();

  const requestedGameId = computed(() => game.id);

  const { invitations, isLoading, invite, cancel } =
    useGameInvitations(requestedGameId);

  const isInviteOpen = ref(false);
  const isBusy = ref(false);

  const freeSeats = computed(() =>
    Math.max(game.maxPlayers - game.takenSeats, 0),
  );

  const canInvite = computed(
    () => game.status === 'OPEN' && freeSeats.value > 0,
  );

  const inviteHint = computed(() =>
    game.status === 'OPEN' && !freeSeats.value ? GAME_INVITE_NO_FREE_SEATS : '',
  );

  /**
   * Подпись даты приглашения: когда отправлено или когда на него ответили.
   * @param invitation Приглашение.
   */
  function getInvitationDate(invitation: GameInvitation): string {
    return format(invitation.respondedAt ?? invitation.createdAt, 'LLL');
  }

  /**
   * Значок приглашения: письмом или по нику.
   * @param invitation Приглашение.
   */
  function getInvitationIcon(invitation: GameInvitation): string {
    return invitation.email ? 'tabler:mail' : 'tabler:user';
  }

  /**
   * Выполняет действие мастера, показывая результат уведомлением.
   * @param successTitle Заголовок уведомления об успехе.
   * @param action Сам запрос к сервису.
   */
  async function runAction(
    successTitle: string,
    action: () => Promise<void>,
  ): Promise<boolean> {
    isBusy.value = true;

    try {
      await action();

      showSuccess(successTitle);
      emit('changed');

      return true;
    } catch (error) {
      showError(error);

      return false;
    } finally {
      isBusy.value = false;
    }
  }

  /** Открывает окно приглашения. */
  function openInvite(): void {
    isInviteOpen.value = true;
  }

  /**
   * Отправляет приглашения и закрывает окно.
   * @param request Адреса и игроки.
   */
  async function handleInvite(
    request: CreateGameInvitationsRequest,
  ): Promise<void> {
    const sent = await runAction(GAME_INVITATIONS_SENT_TOAST, () =>
      invite(request),
    );

    if (sent) {
      isInviteOpen.value = false;
    }
  }

  /**
   * Отзывает неотвеченное приглашение.
   * @param invitationId Идентификатор приглашения.
   */
  function handleCancel(invitationId: string): void {
    runAction(GAME_INVITATION_CANCELLED_TOAST, () => cancel(invitationId));
  }
</script>

<template>
  <section class="flex flex-col gap-3 rounded-xl border border-default p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-base font-semibold">{{ GAME_INVITATIONS_TITLE }}</h3>

      <UButton
        icon="tabler:user-plus"
        size="sm"
        :label="GAME_INVITE_PLAYERS_LABEL"
        :disabled="!canInvite || isBusy"
        @click.left.exact.prevent="openInvite"
      />
    </div>

    <p
      v-if="inviteHint"
      class="text-sm text-muted"
    >
      {{ inviteHint }}
    </p>

    <USkeleton
      v-if="isLoading"
      class="h-12 w-full rounded-md"
    />

    <p
      v-else-if="!invitations.length"
      class="text-sm text-muted"
    >
      {{ GAME_INVITATIONS_EMPTY }}
    </p>

    <ul
      v-else
      class="flex flex-col gap-2"
    >
      <li
        v-for="invitation in invitations"
        :key="invitation.id"
        class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-default px-3 py-2"
      >
        <UIcon
          :name="getInvitationIcon(invitation)"
          class="size-4 shrink-0 text-muted"
        />

        <span class="flex min-w-0 flex-1 flex-col">
          <span class="truncate text-sm">
            <ParticipantName
              v-if="invitation.playerId"
              :user-id="invitation.playerId"
            />

            <template v-else>{{ invitation.email }}</template>
          </span>

          <span class="truncate text-xs text-muted">
            <template v-if="invitation.playerId && invitation.email">
              {{ invitation.email }} ·
            </template>

            <template v-else-if="!invitation.playerId">
              {{ GAME_INVITATION_WAITING_EMAIL }} ·
            </template>

            {{ getInvitationDate(invitation) }}
          </span>
        </span>

        <UBadge
          :color="GAME_INVITATION_STATUS_COLORS[invitation.status]"
          variant="subtle"
          size="sm"
          :label="GAME_INVITATION_STATUS_LABELS[invitation.status]"
        />

        <UButton
          v-if="invitation.status === 'PENDING'"
          color="neutral"
          variant="ghost"
          size="xs"
          icon="tabler:x"
          :label="GAME_INVITATION_CANCEL_LABEL"
          :disabled="isBusy"
          @click.left.exact.prevent="handleCancel(invitation.id)"
        />
      </li>
    </ul>

    <GameInviteModal
      v-model:open="isInviteOpen"
      :free-seats="freeSeats"
      :master-id="game.masterId"
      :loading="isBusy"
      @submit="handleInvite"
    />
  </section>
</template>
