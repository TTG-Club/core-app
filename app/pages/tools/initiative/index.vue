<script setup lang="ts">
  import { InitiativeTrackerList } from '~initiative/list';
  import {
    INITIATIVE_TOOL_SEO,
    INITIATIVE_TOOL_SUBTITLE,
    INITIATIVE_TOOL_TITLE,
  } from '~initiative/model';

  useSeoMeta({
    title: INITIATIVE_TOOL_SEO.title,
    description: INITIATIVE_TOOL_SEO.description,
  });
</script>

<template>
  <NuxtLayout
    name="detail"
    :title="INITIATIVE_TOOL_TITLE"
    :subtitle="INITIATIVE_TOOL_SUBTITLE"
  >
    <ClientOnly>
      <InitiativeTrackerList />

      <template #fallback>
        <div class="flex justify-center py-16">
          <UIcon
            name="tabler:loader-2"
            class="size-8 animate-spin text-muted"
          />
        </div>
      </template>
    </ClientOnly>
  </NuxtLayout>
</template>
