<script setup lang="ts">
  import {
    JOIN_BY_LINK_DESCRIPTION,
    JOIN_BY_LINK_SIGN_IN_LABEL,
    JOIN_BY_LINK_TITLE,
  } from '../model';

  /**
   * Гостю, пришедшему по ссылке быстрого входа: войти на сайт. Вошедшего
   * страница вводит в состав сама, без формы заявки.
   */
  const emit = defineEmits<{
    'sign-in': [];
  }>();

  /** Просит страницу открыть вход. */
  function signIn(): void {
    emit('sign-in');
  }
</script>

<template>
  <UAlert
    color="primary"
    variant="subtle"
    icon="tabler:link-plus"
    :title="JOIN_BY_LINK_TITLE"
    :description="JOIN_BY_LINK_DESCRIPTION"
  >
    <template #actions>
      <UButton
        size="sm"
        icon="tabler:login"
        :label="JOIN_BY_LINK_SIGN_IN_LABEL"
        @click.left.exact.prevent="signIn"
      />
    </template>
  </UAlert>
</template>
