<script setup lang="ts">
  import type { PlanTool } from '../../model';

  import { PLAN_TOOL_OPTIONS } from '../../model';

  /**
   * Выбранный инструмент в боковой панели: название, как им пользоваться и
   * его настройки из слота. На узком экране подсказка лежит поверх холста —
   * панель там ниже плана, и текст в ней не увидели бы.
   */
  const { tool } = defineProps<{
    tool: PlanTool;
    hint: string;
  }>();

  const option = computed(() => PLAN_TOOL_OPTIONS.get(tool));
</script>

<template>
  <section class="flex flex-col gap-3">
    <div class="flex flex-col gap-1">
      <h3
        v-if="option"
        class="flex items-center gap-2 text-sm font-semibold text-highlighted"
      >
        <UIcon
          :key="option.icon"
          :name="option.icon"
          class="size-5 shrink-0 text-primary"
        />

        {{ option.label }}
      </h3>

      <p class="hidden text-sm text-muted lg:block">
        {{ hint }}
      </p>
    </div>

    <slot />
  </section>
</template>
