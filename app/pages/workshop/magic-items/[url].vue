<script setup lang="ts">
  import { MagicItemEditor } from '~magic-items/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование магического предмета"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          icon="tabler:x"
          variant="ghost"
          color="neutral"
          @click.left.exact.prevent="navigateTo('/magic-items')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <MagicItemEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
