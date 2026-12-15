<script setup lang="ts">
  import type { ReceivedGameInvitation } from '../model';

  import {
    RECEIVED_INVITATION_ACCEPT_LABEL,
    RECEIVED_INVITATION_CLOSED_TEXTS,
    RECEIVED_INVITATION_DECLINE_LABEL,
    RECEIVED_INVITATION_DESCRIPTION,
    RECEIVED_INVITATION_SIGN_IN_LABEL,
    RECEIVED_INVITATION_TITLE,
  } from '../model';

  /**
   * Приглашение мастера на странице игры глазами приглашённого: принять или
   * отказаться. Принять можно только войдя — принятый становится игроком
   * сайта; отказаться от приглашения по почте можно и гостем.
   */
  const {
    invitation,
    isSignedIn,
    busy = false,
  } = defineProps<{
    invitation: ReceivedGameInvitation;
    isSignedIn: boolean;
    busy?: boolean;
  }>();

  const emit = defineEmits<{
    'accept': [];
    'decline': [];
    'sign-in': [];
  }>();

  const isPending = computed(() => invitation.status === 'PENDING');

  /** Отказаться без входа можно только по токену из письма. */
  const canDecline = computed(() => isSignedIn || invitation.byEmail);

  const closedText = computed(() =>
    invitation.status === 'PENDING'
      ? ''
      : RECEIVED_INVITATION_CLOSED_TEXTS[invitation.status],
  );

  /** Сообщает странице о согласии. */
  function accept(): void {
    emit('accept');
  }

  /** Просит страницу открыть вход на сайт. */
  function signIn(): void {
    emit('sign-in');
  }

  /** Сообщает странице об отказе. */
  function decline(): void {
    emit('decline');
  }
</script>

<template>
  <UAlert
    v-if="isPending"
    color="primary"
    variant="subtle"
    icon="tabler:mail-plus"
    :title="RECEIVED_INVITATION_TITLE"
    :description="RECEIVED_INVITATION_DESCRIPTION"
  >
    <template #actions>
      <UButton
        v-if="isSignedIn"
        size="sm"
        icon="tabler:check"
        :label="RECEIVED_INVITATION_ACCEPT_LABEL"
        :loading="busy"
        @click.left.exact.prevent="accept"
      />

      <UButton
        v-else
        size="sm"
        icon="tabler:login"
        :label="RECEIVED_INVITATION_SIGN_IN_LABEL"
        @click.left.exact.prevent="signIn"
      />

      <UButton
        v-if="canDecline"
        size="sm"
        color="neutral"
        variant="soft"
        icon="tabler:x"
        :label="RECEIVED_INVITATION_DECLINE_LABEL"
        :disabled="busy"
        @click.left.exact.prevent="decline"
      />
    </template>
  </UAlert>

  <UAlert
    v-else
    color="neutral"
    variant="subtle"
    icon="tabler:mail"
    :title="closedText"
  />
</template>
