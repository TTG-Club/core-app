<script setup lang="ts">
  import { CalculatorAbilities } from '~calculator/abilities';
  import {
    ABILITY_CALCULATOR_DESCRIPTION,
    ABILITY_CALCULATOR_SUBTITLE,
    ABILITY_CALCULATOR_TITLE,
  } from '~calculator/abilities/model';
  import { ToolCloseButton } from '~ui/tool-close';

  useSeoMeta({
    title: ABILITY_CALCULATOR_TITLE,
    description: ABILITY_CALCULATOR_DESCRIPTION,
  });
</script>

<template>
  <NuxtLayout
    name="detail"
    :title="ABILITY_CALCULATOR_TITLE"
    :subtitle="ABILITY_CALCULATOR_SUBTITLE"
  >
    <template #actions>
      <ToolCloseButton />
    </template>

    <ClientOnly>
      <CalculatorAbilities />

      <template #fallback>
        <div class="flex flex-col gap-6">
          <USkeleton class="h-96 w-full rounded-xl" />

          <div class="grid gap-6 lg:grid-cols-2">
            <USkeleton class="h-64 w-full rounded-xl" />

            <USkeleton class="h-64 w-full rounded-xl" />
          </div>

          <USkeleton class="h-48 w-full rounded-xl" />
        </div>
      </template>
    </ClientOnly>
  </NuxtLayout>
</template>
