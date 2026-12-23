<script setup lang="ts">
  import { parseTime, Time } from '@internationalized/date';

  import { GAME_SCHEDULE_TIME_LENGTH } from '../model';

  /** Время начала игры строкой `HH:mm`; `null` — не указано. */
  const time = defineModel<string | null>({ required: true });

  const inputValue = computed(() =>
    time.value ? parseTime(time.value) : null,
  );

  /**
   * Сохраняет время как `HH:mm`; очищенное поле убирает его.
   * @param value Значение поля времени.
   */
  function updateTime(value: unknown): void {
    time.value =
      value instanceof Time
        ? value.toString().slice(0, GAME_SCHEDULE_TIME_LENGTH)
        : null;
  }
</script>

<template>
  <UInputTime
    :model-value="inputValue"
    :hour-cycle="24"
    @update:model-value="updateTime"
  />
</template>
