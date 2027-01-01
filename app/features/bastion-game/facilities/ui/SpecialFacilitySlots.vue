<script setup lang="ts">
  import type { CatalogFacility, SpecialFacilityDraft } from '../../model';

  import { fillTemplate } from '~bastions/model';

  import { FACILITY_SETUP_LABELS } from '../../model';

  /**
   * Места под специализированные сооружения: занятые — с названием и
   * крестиком, свободные — пунктиром. Мест всегда столько, сколько положено
   * по уровню, поэтому список рядом при выборе не сдвигается. Число столбцов
   * зависит от ширины каталога — контейнер задаёт `SpecialFacilityPicker`.
   */
  const { selections, facilities, limit } = defineProps<{
    selections: ReadonlyArray<SpecialFacilityDraft>;
    facilities: ReadonlyArray<CatalogFacility>;
    limit: number;
  }>();

  const emit = defineEmits<{
    /** Позиция убираемого сооружения в черновике. */
    remove: [index: number];
  }>();

  const counterText = computed(() =>
    fillTemplate(FACILITY_SETUP_LABELS.specialCounter, {
      count: selections.length,
      limit,
    }),
  );

  const filledSlots = computed(() => {
    const names = new Map(
      facilities.map((facility) => [facility.url, facility.name.rus]),
    );

    return selections.map((selection) => {
      const name = names.get(selection.facilityUrl) ?? selection.facilityUrl;

      return {
        name,
        removeLabel: fillTemplate(FACILITY_SETUP_LABELS.removeNamed, { name }),
      };
    });
  });

  const emptySlotCount = computed(() => Math.max(limit - selections.length, 0));
</script>

<template>
  <div class="flex flex-col gap-2">
    <span
      class="text-sm text-muted tabular-nums"
      aria-live="polite"
    >
      {{ counterText }}
    </span>

    <ul class="grid grid-cols-2 gap-1.5 @lg:grid-cols-3 @3xl:grid-cols-1">
      <li
        v-for="(slot, index) in filledSlots"
        :key="index"
        class="flex h-9 min-w-0 items-center gap-1 rounded-md border border-primary/50 bg-primary/10 pl-3"
      >
        <span
          class="min-w-0 grow truncate text-sm font-medium text-highlighted"
          :title="slot.name"
        >
          {{ slot.name }}
        </span>

        <UButton
          icon="tabler:x"
          color="neutral"
          variant="ghost"
          class="shrink-0"
          :aria-label="slot.removeLabel"
          @click.left.exact.prevent="emit('remove', index)"
        />
      </li>

      <li
        v-for="index in emptySlotCount"
        :key="`empty-${index}`"
        class="flex h-9 items-center rounded-md border border-dashed border-accented px-3 text-sm text-dimmed"
      >
        {{ FACILITY_SETUP_LABELS.emptySlot }}
      </li>
    </ul>
  </div>
</template>
