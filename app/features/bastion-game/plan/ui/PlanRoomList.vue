<script setup lang="ts">
  import type { PlanRoom } from '../../model';

  import { fillTemplate } from '~bastions/model';

  import { PLAN_LABELS, toCssColor } from '../../model';

  /**
   * Комнаты текущего этажа; щелчок выбирает комнату. Метка слева — цвета
   * сооружения комнаты, как на плане; у комнаты без сооружения она пустая.
   */
  const { rooms, facilityColors } = defineProps<{
    rooms: ReadonlyArray<PlanRoom>;
    /** Цвет сооружения на плане по его идентификатору. */
    facilityColors: ReadonlyMap<string, number>;
  }>();

  const selectedRoomId = defineModel<string | undefined>('selected', {
    required: true,
  });

  /**
   * Классы строки: выбранная подсвечена.
   *
   * @param room Комната.
   * @returns Классы.
   */
  function getRowClass(room: PlanRoom): string {
    return room.id === selectedRoomId.value
      ? 'bg-elevated ring-1 ring-primary'
      : '';
  }

  /**
   * Заливка метки: цвет сооружения комнаты.
   *
   * @param room Комната.
   * @returns Стиль метки или undefined, если сооружения нет.
   */
  function getSwatchStyle(
    room: PlanRoom,
  ): { backgroundColor: string } | undefined {
    const color = room.facilityId
      ? facilityColors.get(room.facilityId)
      : undefined;

    return color === undefined
      ? undefined
      : { backgroundColor: toCssColor(color) };
  }

  /**
   * Площадь комнаты в клетках.
   *
   * @param room Комната.
   * @returns «56 кл.».
   */
  function getCellsText(room: PlanRoom): string {
    return fillTemplate(PLAN_LABELS.roomCells, { cells: room.cells.length });
  }

  /**
   * Выбирает комнату.
   *
   * @param room Комната.
   */
  function select(room: PlanRoom): void {
    selectedRoomId.value = room.id;
  }
</script>

<template>
  <section class="flex flex-col gap-1">
    <p
      v-if="!rooms.length"
      class="text-sm text-muted"
    >
      {{ PLAN_LABELS.noRooms }}
    </p>

    <button
      v-for="room in rooms"
      :key="room.id"
      type="button"
      class="flex min-h-9 items-center gap-2 rounded-md px-2 py-1 text-left text-sm transition-colors hover:bg-elevated"
      :class="getRowClass(room)"
      @click.left.exact.prevent="select(room)"
    >
      <span
        class="size-3 shrink-0 rounded-sm border border-accented"
        :style="getSwatchStyle(room)"
      />

      <span class="min-w-0 grow truncate text-highlighted">
        {{ room.name }}
      </span>

      <span class="shrink-0 text-xs text-muted tabular-nums">
        {{ getCellsText(room) }}
      </span>
    </button>
  </section>
</template>
