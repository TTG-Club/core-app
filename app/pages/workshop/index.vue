<script setup lang="ts">
  import {
    getWorkshopSectionCounters,
    parseWorkshopCounters,
    WORKSHOP_COUNTERS_API_URL,
    WORKSHOP_COUNTERS_DATA_KEY,
  } from '~workshop/counters/model';
  import {
    SectionBackgrounds,
    SectionBastions,
    SectionBestiary,
    SectionClasses,
    SectionFeats,
    SectionGlossary,
    SectionItem,
    SectionMagicItem,
    SectionSources,
    SectionSpecies,
    SectionSpells,
  } from '~workshop/section';

  // requestFetch, а не $fetch: на SSR он пробрасывает cookie входящего запроса,
  // без них core-api не узнает, чьи записи считать.
  const requestFetch = useRequestFetch();

  const { data: sectionCounters } = await useAsyncData(
    WORKSHOP_COUNTERS_DATA_KEY,
    async () =>
      parseWorkshopCounters(
        await requestFetch<unknown>(WORKSHOP_COUNTERS_API_URL),
      ),
    { lazy: true },
  );
</script>

<template>
  <NuxtLayout
    name="detail"
    title="Мастерская"
  >
    <div
      class="grid [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))] gap-4 sm:[grid-template-columns:repeat(auto-fit,minmax(360px,1fr))]"
    >
      <SectionSpecies
        :counters="getWorkshopSectionCounters(sectionCounters, 'species')"
      />

      <SectionClasses
        :counters="getWorkshopSectionCounters(sectionCounters, 'classes')"
      />

      <SectionSpells
        :counters="getWorkshopSectionCounters(sectionCounters, 'spells')"
      />

      <SectionFeats
        :counters="getWorkshopSectionCounters(sectionCounters, 'feats')"
      />

      <SectionGlossary
        :counters="getWorkshopSectionCounters(sectionCounters, 'glossary')"
      />

      <SectionBackgrounds
        :counters="getWorkshopSectionCounters(sectionCounters, 'backgrounds')"
      />

      <SectionMagicItem
        :counters="getWorkshopSectionCounters(sectionCounters, 'magic-items')"
      />

      <SectionBestiary
        :counters="getWorkshopSectionCounters(sectionCounters, 'bestiary')"
      />

      <SectionItem
        :counters="getWorkshopSectionCounters(sectionCounters, 'items')"
      />

      <SectionBastions
        :counters="getWorkshopSectionCounters(sectionCounters, 'bastions')"
      />

      <SectionSources
        :counters="getWorkshopSectionCounters(sectionCounters, 'sources')"
      />
    </div>
  </NuxtLayout>
</template>
