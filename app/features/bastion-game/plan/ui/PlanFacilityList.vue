<script setup lang="ts">
  import type { PlanPaletteFacility } from '../../model';

  import { fillTemplate } from '~bastions/model';

  import {
    PLAN_FACILITY_DRAG_TYPE,
    PLAN_LABELS,
    toCssColor,
  } from '../../model';

  /**
   * Сооружения бастиона: цвет на плане и счётчик «занято / можно». Сооружение
   * назначается комнате в её карточке или перетаскивается на план готовой
   * обставленной комнатой — пока его ещё нет на плане. Там, где
   * перетаскивания нет (телефон, планшет), сооружение выбирают касанием, а
   * потом касаются места на плане.
   */
  const { facilities, canEdit, pickedId } = defineProps<{
    facilities: ReadonlyArray<PlanPaletteFacility>;
    canEdit: boolean;
    /** Сооружение, выбранное касанием: ждёт касания плана. */
    pickedId: string | undefined;
  }>();

  /** Подсказка нужна, пока есть что поставить на план. */
  const isHintShown = computed(
    () => canEdit && facilities.some((facility) => facility.used === 0),
  );

  const emit = defineEmits<{
    /** Сооружение выбрали касанием, чтобы поставить его на план. */
    'pick': [facility: PlanPaletteFacility];
    /** Сооружение взяли, чтобы перетащить на план. */
    'drag-start': [facility: PlanPaletteFacility];
    'drag-end': [];
  }>();

  /**
   * Можно ли перетащить сооружение на план: только если его там ещё нет,
   * иначе готовая комната превысила бы его площадь.
   *
   * @param facility Сооружение.
   * @returns true, если можно тянуть.
   */
  function isDraggable(facility: PlanPaletteFacility): boolean {
    return canEdit && facility.used === 0;
  }

  /**
   * Начинает перетаскивание сооружения на план.
   *
   * @param event Событие перетаскивания.
   * @param facility Сооружение.
   */
  function handleDragStart(
    event: DragEvent,
    facility: PlanPaletteFacility,
  ): void {
    if (!isDraggable(facility)) {
      event.preventDefault();

      return;
    }

    event.dataTransfer?.setData(PLAN_FACILITY_DRAG_TYPE, facility.id);

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }

    emit('drag-start', facility);
  }

  /**
   * Выбирает сооружение касанием, если его можно поставить на план.
   *
   * @param facility Сооружение.
   */
  function handlePick(facility: PlanPaletteFacility): void {
    if (isDraggable(facility)) {
      emit('pick', facility);
    }
  }

  /**
   * Оформление строки: перетаскиваемая отзывается на указатель, выбранная
   * касанием подсвечена.
   *
   * @param facility Сооружение.
   * @returns Классы строки.
   */
  function getRowClass(facility: PlanPaletteFacility): Array<string> {
    return [
      isDraggable(facility)
        ? 'cursor-grab hover:bg-elevated active:cursor-grabbing'
        : '',
      facility.id === pickedId ? 'bg-elevated ring-1 ring-primary' : '',
    ];
  }

  /**
   * Подпись площади сооружения.
   *
   * @param facility Сооружение.
   * @returns «12 / 16 кл.».
   */
  function getAreaText(facility: PlanPaletteFacility): string {
    return fillTemplate(PLAN_LABELS.areaLabel, {
      used: facility.used,
      max: facility.squares,
    });
  }

  /**
   * Цвет счётчика: красный, если сооружение заняло больше своего пространства.
   *
   * @param facility Сооружение.
   * @returns Класс цвета.
   */
  function getAreaClass(facility: PlanPaletteFacility): string {
    return facility.used > facility.squares ? 'text-error' : 'text-muted';
  }
</script>

<template>
  <section class="flex flex-col gap-2">
    <p
      v-if="!facilities.length"
      class="text-sm text-muted"
    >
      {{ PLAN_LABELS.noFacilities }}
    </p>

    <p
      v-if="isHintShown"
      class="text-sm text-muted"
    >
      {{ PLAN_LABELS.facilityDragHint }}
    </p>

    <div
      v-for="facility in facilities"
      :key="facility.id"
      class="flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors"
      :class="getRowClass(facility)"
      :draggable="isDraggable(facility)"
      @click.left.exact.prevent="handlePick(facility)"
      @dragstart="handleDragStart($event, facility)"
      @dragend="emit('drag-end')"
    >
      <span
        class="size-3 shrink-0 rounded-sm"
        :style="{ backgroundColor: toCssColor(facility.color) }"
      />

      <span class="flex min-w-0 flex-1 flex-col">
        <span class="truncate text-highlighted">{{ facility.name }}</span>

        <span class="truncate text-xs text-muted">
          {{ facility.characterName }}
        </span>
      </span>

      <span
        class="shrink-0 text-xs tabular-nums"
        :class="getAreaClass(facility)"
      >
        {{ getAreaText(facility) }}
      </span>

      <!-- Ручка — только у того, что ещё можно вытянуть на план -->
      <UIcon
        v-if="isDraggable(facility)"
        name="tabler:grip-vertical"
        class="size-4 shrink-0 text-dimmed"
      />
    </div>
  </section>
</template>
