<script setup lang="ts">
  import { ItemEditor } from '~items/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование предмета"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          icon="tabler:x"
          variant="ghost"
          color="neutral"
          @click.left.exact.prevent="navigateTo('/items')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <ItemEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
