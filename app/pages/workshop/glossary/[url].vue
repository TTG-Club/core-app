<script setup lang="ts">
  import { GlossaryEditor } from '~glossary/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование записи глоссария"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          variant="ghost"
          color="neutral"
          icon="tabler:x"
          @click.left.exact.prevent="navigateTo('/glossary')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <GlossaryEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
