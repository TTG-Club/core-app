<script setup lang="ts">
  import { useVttgDocsAccess } from '~vttg-docs/composables';

  import { VTTG_RESOURCES, VTTG_RESOURCES_HEADING } from '../model';
  import VttgSectionHeading from './VttgSectionHeading.vue';

  const { docsPath } = useVttgDocsAccess();

  /**
   * Карточки страниц раздела. Документация открыта не всем: её карточка
   * появляется только вместе с адресом доступного посетителю канала.
   */
  const resources = computed(() =>
    VTTG_RESOURCES.flatMap((resource) => {
      const resourcePath = resource.isDocs ? docsPath.value : resource.to;

      return resourcePath ? [{ ...resource, to: resourcePath }] : [];
    }),
  );
</script>

<template>
  <section class="py-20">
    <div class="mx-auto px-6 lg:max-w-330 lg:px-8">
      <VttgSectionHeading
        :title="VTTG_RESOURCES_HEADING.title"
        :subtitle="VTTG_RESOURCES_HEADING.subtitle"
      />

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        <UPageCard
          v-for="resource in resources"
          :key="resource.title"
          :title="resource.title"
          :description="resource.description"
          :icon="resource.icon"
          :to="resource.to"
          variant="subtle"
          spotlight
        />
      </div>
    </div>
  </section>
</template>
