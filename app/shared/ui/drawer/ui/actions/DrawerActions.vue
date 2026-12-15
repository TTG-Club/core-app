<script setup lang="ts">
  import { DmScreenAddButton } from '~dm-screen/add-button';
  import { CopyButton, CopyMarkdownButton } from '~ui/copy-button';
  import { WorkshopCopyButton } from '~workshop/copy/ui';

  defineEmits<{
    (e: 'close'): void;
  }>();

  defineProps<{
    url?: string;
    /** Название открытой записи: с ним она встаёт на ширму Мастера. */
    title?: string;
    editUrl?: string;
    /**
     * Геттер Markdown сущности; пока сущность не загружена — `undefined`, и
     * кнопка копирования не показывается. Именно геттер, а не строка: сборка
     * разбирает всю разметку сущности и идёт по клику, а не на рендер.
     */
    markdown?: () => string;
  }>();

  const { canEditEntities } = useUserRoles();
</script>

<template>
  <UTooltip
    v-if="editUrl && canEditEntities"
    text="Редактировать"
  >
    <UButton
      v-if="editUrl"
      :href="editUrl"
      variant="ghost"
      target="_blank"
      color="neutral"
      icon="tabler:pencil"
      size="sm"
    />
  </UTooltip>

  <WorkshopCopyButton
    v-if="editUrl"
    :edit-url="editUrl"
    size="sm"
  />

  <UTooltip
    v-if="url"
    text="Открыть в новой вкладке"
  >
    <UButton
      :href="url"
      variant="ghost"
      target="_blank"
      color="neutral"
      icon="tabler:external-link"
      size="sm"
    />
  </UTooltip>

  <DmScreenAddButton
    v-if="url"
    :url
    :title
    size="sm"
  />

  <CopyMarkdownButton
    v-if="markdown"
    :text="markdown"
    size="sm"
  />

  <CopyButton
    v-if="url"
    :url
    size="sm"
  />

  <UButton
    variant="ghost"
    color="neutral"
    icon="tabler:x"
    size="sm"
    @click.left.exact.prevent="$emit('close')"
  />
</template>
