<script setup lang="ts">
  import { CalculatorEncounter } from '~calculator/encounter';
  import {
    ENCOUNTER_CALCULATOR_DESCRIPTION,
    ENCOUNTER_CALCULATOR_SUBTITLE,
    ENCOUNTER_CALCULATOR_TITLE,
  } from '~calculator/encounter/model';
  import { ToolCloseButton } from '~ui/tool-close';

  useSeoMeta({
    title: ENCOUNTER_CALCULATOR_TITLE,
    description: ENCOUNTER_CALCULATOR_DESCRIPTION,
  });
</script>

<template>
  <NuxtLayout
    name="detail"
    :title="ENCOUNTER_CALCULATOR_TITLE"
    :subtitle="ENCOUNTER_CALCULATOR_SUBTITLE"
  >
    <template #actions>
      <ToolCloseButton />
    </template>

    <ClientOnly>
      <CalculatorEncounter />

      <template #fallback>
        <div class="flex flex-col gap-6">
          <USkeleton class="h-40 w-full rounded-xl" />

          <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <USkeleton class="h-64 w-full rounded-xl" />

            <USkeleton class="h-64 w-full rounded-xl" />
          </div>
        </div>
      </template>
    </ClientOnly>
  </NuxtLayout>
</template>
