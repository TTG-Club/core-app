<script setup lang="ts">
  import { BackgroundsEditor } from '~backgrounds/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование предыстории"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          icon="tabler:x"
          variant="ghost"
          color="neutral"
          @click.left.exact.prevent="navigateTo('/backgrounds')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <BackgroundsEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
