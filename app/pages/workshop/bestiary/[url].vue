<script setup lang="ts">
  import { CreatureEditor } from '~bestiary/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование существа"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          icon="tabler:x"
          variant="ghost"
          color="neutral"
          @click.left.exact.prevent="navigateTo('/bestiary')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <CreatureEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
