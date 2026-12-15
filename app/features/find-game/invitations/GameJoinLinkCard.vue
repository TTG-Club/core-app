<script setup lang="ts">
  import { useFindGameToast, useGameJoinLink } from '../composables';
  import {
    GAME_JOIN_LINK_COPY_LABEL,
    GAME_JOIN_LINK_CREATE_LABEL,
    GAME_JOIN_LINK_DESCRIPTION,
    GAME_JOIN_LINK_DISABLE_LABEL,
    GAME_JOIN_LINK_DISABLED_TOAST,
    GAME_JOIN_LINK_EMPTY,
    GAME_JOIN_LINK_RECRUITMENT_CLOSED,
    GAME_JOIN_LINK_REGENERATE_LABEL,
    GAME_JOIN_LINK_REGENERATED_TOAST,
    GAME_JOIN_LINK_TITLE,
    getGameJoinLink,
  } from '../model';

  /**
   * Ссылка быстрого входа в игру — только для мастера. Её копируют в чат с
   * игроками: перешедший после входа на сайт сразу попадает в состав на
   * свободное место. Утёкшую ссылку мастер заменяет новой или выключает.
   */
  const { gameId, inviteCode, recruitmentClosed } = defineProps<{
    gameId: string;
    /** Код приватной игры: без него перешедшему не открыть её страницу. */
    inviteCode: string | null;
    /** Мастер закрыл набор: ссылка не действует, пока набор не открыт. */
    recruitmentClosed: boolean;
  }>();

  const { copy } = useCopyAndShare();
  const { showError, showSuccess } = useFindGameToast();

  const requestedGameId = computed(() => gameId);

  const { code, isLoading, regenerate, disable } =
    useGameJoinLink(requestedGameId);

  const isBusy = ref(false);

  const joinLink = computed(() =>
    code.value ? getGameJoinLink(gameId, code.value, inviteCode) : '',
  );

  /** Копирует ссылку в буфер обмена. */
  function copyJoinLink(): void {
    copy(joinLink.value);
  }

  /**
   * Выполняет действие со ссылкой, показывая итог.
   * @param action Действие.
   * @param successText Текст успеха.
   */
  async function run(
    action: () => Promise<void>,
    successText: string,
  ): Promise<void> {
    if (isBusy.value) {
      return;
    }

    isBusy.value = true;

    try {
      await action();
      showSuccess(successText);
    } catch (error) {
      showError(error);
    } finally {
      isBusy.value = false;
    }
  }

  /** Выпускает новую ссылку взамен прежней. */
  function handleRegenerate(): void {
    void run(regenerate, GAME_JOIN_LINK_REGENERATED_TOAST);
  }

  /** Выключает ссылку. */
  function handleDisable(): void {
    void run(disable, GAME_JOIN_LINK_DISABLED_TOAST);
  }
</script>

<!--
  Карточка стоит в узком столбце сводки, как и ссылка-приглашение приватной
  игры: поле и кнопки идут друг под другом на любой ширине.
-->
<template>
  <div
    class="flex flex-col gap-3 rounded-xl border border-default bg-elevated p-4"
  >
    <div class="flex flex-col gap-1">
      <h3 class="flex items-center gap-2 font-semibold text-highlighted">
        <UIcon
          name="tabler:link-plus"
          class="size-4 text-muted"
        />
        {{ GAME_JOIN_LINK_TITLE }}
      </h3>

      <p class="text-sm text-muted">
        {{ GAME_JOIN_LINK_DESCRIPTION }}
      </p>
    </div>

    <UAlert
      v-if="recruitmentClosed"
      color="warning"
      variant="subtle"
      icon="tabler:lock"
      :description="GAME_JOIN_LINK_RECRUITMENT_CLOSED"
    />

    <USkeleton
      v-if="isLoading"
      class="h-8 w-full"
    />

    <div
      v-else-if="code"
      class="flex flex-col gap-2"
    >
      <UInput
        :model-value="joinLink"
        readonly
        class="w-full min-w-0"
        :ui="{ base: 'font-mono text-xs' }"
      />

      <UButton
        block
        color="neutral"
        variant="subtle"
        icon="tabler:copy"
        :label="GAME_JOIN_LINK_COPY_LABEL"
        @click.left.exact.prevent="copyJoinLink"
      />

      <div class="flex gap-2">
        <UButton
          class="flex-1"
          block
          color="neutral"
          variant="ghost"
          size="sm"
          icon="tabler:refresh"
          :label="GAME_JOIN_LINK_REGENERATE_LABEL"
          :loading="isBusy"
          @click.left.exact.prevent="handleRegenerate"
        />

        <UButton
          class="flex-1"
          block
          color="error"
          variant="ghost"
          size="sm"
          icon="tabler:link-off"
          :label="GAME_JOIN_LINK_DISABLE_LABEL"
          :disabled="isBusy"
          @click.left.exact.prevent="handleDisable"
        />
      </div>
    </div>

    <div
      v-else
      class="flex flex-col gap-2"
    >
      <p class="text-sm text-muted">
        {{ GAME_JOIN_LINK_EMPTY }}
      </p>

      <UButton
        block
        color="neutral"
        variant="subtle"
        icon="tabler:link-plus"
        :label="GAME_JOIN_LINK_CREATE_LABEL"
        :loading="isBusy"
        @click.left.exact.prevent="handleRegenerate"
      />
    </div>
  </div>
</template>
