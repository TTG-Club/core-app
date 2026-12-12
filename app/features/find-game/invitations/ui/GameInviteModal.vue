<script setup lang="ts">
  import type {
    CreateGameInvitationsRequest,
    GameInvitationTarget,
  } from '../../model';

  import { UiModalActions } from '~ui/modal-actions';

  import { useFindGameToast } from '../../composables';
  import {
    CANCEL_LABEL,
    findUserByNickname,
    GAME_INVITATION_MAX_TARGETS,
    GAME_INVITE_ADD_LABEL,
    GAME_INVITE_DUPLICATE,
    GAME_INVITE_EMAIL_HINT,
    GAME_INVITE_EMAIL_INVALID,
    GAME_INVITE_EMAIL_LABEL,
    GAME_INVITE_EMAIL_PLACEHOLDER,
    GAME_INVITE_FREE_SEATS_LABEL,
    GAME_INVITE_NICKNAME_HINT,
    GAME_INVITE_NICKNAME_LABEL,
    GAME_INVITE_NICKNAME_NOT_FOUND,
    GAME_INVITE_NICKNAME_PLACEHOLDER,
    GAME_INVITE_PLAYERS_DESCRIPTION,
    GAME_INVITE_PLAYERS_TITLE,
    GAME_INVITE_REMOVE_TARGET_LABEL,
    GAME_INVITE_SEATS_EXCEEDED,
    GAME_INVITE_SELF,
    GAME_INVITE_SUBMIT_LABEL,
    GAME_INVITE_TARGETS_LABEL,
    isInvitationEmail,
  } from '../../model';

  /**
   * Ключ строки списка: один адрес или один игрок — одна строка.
   * @param target Адресат приглашения.
   */
  function getTargetKey(target: GameInvitationTarget): string {
    return target.kind === 'email'
      ? `email:${target.email}`
      : `player:${target.userId}`;
  }

  /**
   * Окно мастера «Пригласить игроков»: адреса почты и ники игроков сайта
   * собираются в один список, не длиннее числа свободных мест, и уходят
   * одним запросом.
   */
  const isOpen = defineModel<boolean>('open', { required: true });

  const {
    freeSeats,
    masterId,
    loading = false,
  } = defineProps<{
    /** Сколько мест можно занять приглашениями. */
    freeSeats: number;
    /** Мастер игры: себя не зовут. */
    masterId: string;
    loading?: boolean;
  }>();

  const emit = defineEmits<{
    submit: [request: CreateGameInvitationsRequest];
  }>();

  const { showError } = useFindGameToast();

  const emailDraft = ref('');
  const nicknameDraft = ref('');
  const emailError = ref('');
  const nicknameError = ref('');
  const isResolvingNickname = ref(false);
  const targets = ref<Array<GameInvitationTarget>>([]);

  const seatLimit = computed(() =>
    Math.min(freeSeats, GAME_INVITATION_MAX_TARGETS),
  );

  const isFull = computed(() => targets.value.length >= seatLimit.value);

  const seatsLabel = computed(
    () =>
      `${GAME_INVITE_FREE_SEATS_LABEL}: ${seatLimit.value - targets.value.length}`,
  );

  const targetItems = computed(() =>
    targets.value.map((target) =>
      target.kind === 'email'
        ? {
            key: getTargetKey(target),
            icon: 'tabler:mail',
            label: target.email,
          }
        : {
            key: getTargetKey(target),
            icon: 'tabler:user',
            label: target.displayName,
          },
    ),
  );

  const request = computed<CreateGameInvitationsRequest>(() => ({
    emails: targets.value.flatMap((target) =>
      target.kind === 'email' ? [target.email] : [],
    ),
    playerIds: targets.value.flatMap((target) =>
      target.kind === 'player' ? [target.userId] : [],
    ),
  }));

  /**
   * Есть ли уже такой адресат в списке.
   * @param key Ключ строки списка.
   */
  function hasTarget(key: string): boolean {
    return targetItems.value.some((item) => item.key === key);
  }

  /** Добавляет адрес почты из поля ввода. */
  function addEmail(): void {
    const email = emailDraft.value.trim().toLowerCase();

    if (!email) {
      return;
    }

    if (!isInvitationEmail(email)) {
      emailError.value = GAME_INVITE_EMAIL_INVALID;

      return;
    }

    if (hasTarget(`email:${email}`)) {
      emailError.value = GAME_INVITE_DUPLICATE;

      return;
    }

    if (isFull.value) {
      emailError.value = GAME_INVITE_SEATS_EXCEEDED;

      return;
    }

    targets.value = [...targets.value, { kind: 'email', email }];
    emailDraft.value = '';
  }

  /** Находит игрока по нику из поля ввода и добавляет его в список. */
  async function addNickname(): Promise<void> {
    const nickname = nicknameDraft.value.trim();

    if (!nickname) {
      return;
    }

    if (isFull.value) {
      nicknameError.value = GAME_INVITE_SEATS_EXCEEDED;

      return;
    }

    isResolvingNickname.value = true;

    try {
      const user = await findUserByNickname(nickname);

      if (!user) {
        nicknameError.value = GAME_INVITE_NICKNAME_NOT_FOUND;

        return;
      }

      if (user.userId === masterId) {
        nicknameError.value = GAME_INVITE_SELF;

        return;
      }

      if (hasTarget(`player:${user.userId}`)) {
        nicknameError.value = GAME_INVITE_DUPLICATE;

        return;
      }

      targets.value = [
        ...targets.value,
        { kind: 'player', userId: user.userId, displayName: user.displayName },
      ];

      nicknameDraft.value = '';
    } catch (error) {
      showError(error);
    } finally {
      isResolvingNickname.value = false;
    }
  }

  /**
   * Убирает адресата из списка.
   * @param key Ключ строки списка.
   */
  function removeTarget(key: string): void {
    targets.value = targets.value.filter(
      (target) => getTargetKey(target) !== key,
    );
  }

  /** Закрывает окно, никого не приглашая. */
  function close(): void {
    isOpen.value = false;
  }

  /** Отправляет собранный список. */
  function submit(): void {
    if (!targets.value.length) {
      return;
    }

    emit('submit', request.value);
  }

  // Ошибка поля относится к тому, что было введено: новый ввод её снимает.
  watch(emailDraft, () => {
    emailError.value = '';
  });

  watch(nicknameDraft, () => {
    nicknameError.value = '';
  });

  // Список чистится на каждом открытии: прошлый набор адресатов либо уже
  // приглашён, либо был отменён.
  watch(isOpen, (opened) => {
    if (opened) {
      targets.value = [];
      emailDraft.value = '';
      nicknameDraft.value = '';
    }
  });
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="GAME_INVITE_PLAYERS_TITLE"
    :description="GAME_INVITE_PLAYERS_DESCRIPTION"
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <UBadge
          class="self-start"
          color="neutral"
          variant="subtle"
          icon="tabler:armchair"
          :label="seatsLabel"
        />

        <UFormField
          :label="GAME_INVITE_EMAIL_LABEL"
          :hint="GAME_INVITE_EMAIL_HINT"
          :error="emailError || undefined"
        >
          <div class="flex gap-2">
            <UInput
              v-model="emailDraft"
              type="email"
              autocomplete="off"
              :placeholder="GAME_INVITE_EMAIL_PLACEHOLDER"
              :disabled="isFull"
              class="w-full"
              @keydown.enter.prevent="addEmail"
            />

            <UButton
              icon="tabler:plus"
              color="neutral"
              variant="soft"
              :label="GAME_INVITE_ADD_LABEL"
              :disabled="isFull || !emailDraft.trim()"
              @click.left.exact.prevent="addEmail"
            />
          </div>
        </UFormField>

        <UFormField
          :label="GAME_INVITE_NICKNAME_LABEL"
          :hint="GAME_INVITE_NICKNAME_HINT"
          :error="nicknameError || undefined"
        >
          <div class="flex gap-2">
            <UInput
              v-model="nicknameDraft"
              autocomplete="off"
              :placeholder="GAME_INVITE_NICKNAME_PLACEHOLDER"
              :disabled="isFull"
              class="w-full"
              @keydown.enter.prevent="addNickname"
            />

            <UButton
              icon="tabler:plus"
              color="neutral"
              variant="soft"
              :label="GAME_INVITE_ADD_LABEL"
              :loading="isResolvingNickname"
              :disabled="isFull || !nicknameDraft.trim()"
              @click.left.exact.prevent="addNickname"
            />
          </div>
        </UFormField>

        <div
          v-if="targetItems.length"
          class="flex flex-col gap-2"
        >
          <span class="text-sm font-medium">{{
            GAME_INVITE_TARGETS_LABEL
          }}</span>

          <ul class="flex flex-col gap-1">
            <li
              v-for="item in targetItems"
              :key="item.key"
              class="flex items-center gap-2 rounded-md border border-default px-3 py-1.5"
            >
              <UIcon
                :name="item.icon"
                class="size-4 shrink-0 text-muted"
              />

              <span class="min-w-0 flex-1 truncate text-sm">{{
                item.label
              }}</span>

              <UButton
                icon="tabler:x"
                color="neutral"
                variant="ghost"
                size="xs"
                :aria-label="GAME_INVITE_REMOVE_TARGET_LABEL"
                @click.left.exact.prevent="removeTarget(item.key)"
              />
            </li>
          </ul>
        </div>
      </div>
    </template>

    <template #footer>
      <UiModalActions
        :cancel-label="CANCEL_LABEL"
        :submit-label="GAME_INVITE_SUBMIT_LABEL"
        submit-icon="tabler:send"
        :loading="loading"
        :disabled="!targetItems.length"
        @cancel="close"
        @submit="submit"
      />
    </template>
  </UModal>
</template>
