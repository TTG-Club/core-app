<script setup lang="ts">
  import { SpeciesEditor } from '~species/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование вида"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          icon="tabler:x"
          variant="ghost"
          color="neutral"
          @click.left.exact.prevent="navigateTo('/species')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <SpeciesEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
