<script setup lang="ts">
  import { FeatsEditor } from '~feats/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование черты"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          icon="tabler:x"
          variant="ghost"
          color="neutral"
          @click.left.exact.prevent="navigateTo('/feats')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <FeatsEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
