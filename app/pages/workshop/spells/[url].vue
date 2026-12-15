<script setup lang="ts">
  import { SpellsEditor } from '~spells/editor';
  import { WorkshopCopyButton } from '~workshop/copy/ui';
</script>

<template>
  <NuxtLayout
    title="Редактирование заклинания"
    name="detail"
  >
    <template #actions>
      <WorkshopCopyButton :edit-url="$route.path" />

      <UTooltip text="Закрыть">
        <UButton
          icon="tabler:x"
          variant="ghost"
          color="neutral"
          @click.left.exact.prevent="navigateTo('/spells')"
        />
      </UTooltip>
    </template>

    <template #default>
      <ClientOnly>
        <SpellsEditor />
      </ClientOnly>
    </template>
  </NuxtLayout>
</template>
