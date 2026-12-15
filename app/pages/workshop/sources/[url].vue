<script setup lang="ts">
  import { SourceEditor } from '~sources/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование источника"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          icon="tabler:x"
          variant="ghost"
          color="neutral"
          @click.left.exact.prevent="navigateTo('/sources')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <SourceEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
