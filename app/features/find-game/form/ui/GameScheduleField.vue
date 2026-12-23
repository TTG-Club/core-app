<script setup lang="ts">
  import type {
    GameSchedule,
    GameScheduleFrequency,
    SessionWeekday,
  } from '../../model';

  import { parseTime, Time } from '@internationalized/date';

  import {
    GAME_FIELD_SCHEDULE_DAYS_LABEL,
    GAME_FIELD_SCHEDULE_FREQUENCY_LABEL,
    GAME_FIELD_SCHEDULE_HINT,
    GAME_FIELD_SCHEDULE_PREVIEW_LABEL,
    GAME_FIELD_SCHEDULE_TIME_LABEL,
    GAME_SCHEDULE_EMPTY_LABEL,
    GAME_SCHEDULE_EMPTY_VALUE,
    GAME_SCHEDULE_FREQUENCIES,
    GAME_SCHEDULE_FREQUENCY_LABELS,
    GAME_SCHEDULE_TIME_LENGTH,
    getGameScheduleLabel,
    SESSION_WEEKDAY_LABELS,
    SESSION_WEEKDAYS,
  } from '../../model';

  type FrequencyOption =
    | GameScheduleFrequency
    | typeof GAME_SCHEDULE_EMPTY_VALUE;

  /** Обычное расписание игры; `null` — мастер его не указал. */
  const schedule = defineModel<GameSchedule | null>({ required: true });

  const frequencyItems: Array<{ value: FrequencyOption; label: string }> = [
    { value: GAME_SCHEDULE_EMPTY_VALUE, label: GAME_SCHEDULE_EMPTY_LABEL },
    ...GAME_SCHEDULE_FREQUENCIES.map((value) => ({
      value,
      label: GAME_SCHEDULE_FREQUENCY_LABELS[value],
    })),
  ];

  const weekdayItems = SESSION_WEEKDAYS.map((value) => ({
    value,
    label: SESSION_WEEKDAY_LABELS[value],
  }));

  /**
   * Дни недели имеют смысл только у недельного ритма — у остальных сервис их
   * отвергает.
   * @param frequency Как часто собирается игра.
   */
  function hasWeekdays(frequency: GameScheduleFrequency): boolean {
    return frequency === 'WEEKLY' || frequency === 'BIWEEKLY';
  }

  const frequency = computed<FrequencyOption>({
    get: () => schedule.value?.frequency ?? GAME_SCHEDULE_EMPTY_VALUE,
    set: (value) => {
      if (value === GAME_SCHEDULE_EMPTY_VALUE) {
        schedule.value = null;

        return;
      }

      schedule.value = {
        frequency: value,
        daysOfWeek: hasWeekdays(value)
          ? (schedule.value?.daysOfWeek ?? [])
          : [],
        timeOfDay: schedule.value?.timeOfDay ?? null,
      };
    },
  });

  const areWeekdaysVisible = computed(
    () => !!schedule.value && hasWeekdays(schedule.value.frequency),
  );

  const weekdays = computed<Array<SessionWeekday>>({
    get: () => schedule.value?.daysOfWeek ?? [],
    set: (daysOfWeek) => {
      if (schedule.value) {
        schedule.value = { ...schedule.value, daysOfWeek };
      }
    },
  });

  const startTime = computed(() =>
    schedule.value?.timeOfDay ? parseTime(schedule.value.timeOfDay) : null,
  );

  /**
   * Сохраняет время как `HH:mm`; очищенное поле убирает его из расписания.
   * @param value Значение поля времени.
   */
  function updateStartTime(value: unknown): void {
    if (!schedule.value) {
      return;
    }

    schedule.value = {
      ...schedule.value,
      timeOfDay:
        value instanceof Time
          ? value.toString().slice(0, GAME_SCHEDULE_TIME_LENGTH)
          : null,
    };
  }

  const preview = computed(() =>
    schedule.value ? getGameScheduleLabel(schedule.value) : null,
  );
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <UFormField :label="GAME_FIELD_SCHEDULE_FREQUENCY_LABEL">
        <USelect
          v-model="frequency"
          :items="frequencyItems"
          class="w-full"
        />
      </UFormField>

      <UFormField
        v-if="schedule"
        name="schedule.timeOfDay"
        :label="GAME_FIELD_SCHEDULE_TIME_LABEL"
      >
        <UInputTime
          :model-value="startTime"
          :hour-cycle="24"
          class="w-full"
          @update:model-value="updateStartTime"
        />
      </UFormField>
    </div>

    <UFormField
      v-if="areWeekdaysVisible"
      name="schedule.daysOfWeek"
      :label="GAME_FIELD_SCHEDULE_DAYS_LABEL"
    >
      <UCheckboxGroup
        v-model="weekdays"
        :items="weekdayItems"
        orientation="horizontal"
        value-key="value"
        :ui="{ fieldset: 'flex-wrap gap-y-2' }"
      />
    </UFormField>

    <p
      v-if="preview"
      class="text-sm text-toned"
    >
      {{ GAME_FIELD_SCHEDULE_PREVIEW_LABEL }}
      <span class="font-medium text-highlighted">{{ preview }}</span>
    </p>

    <p class="text-xs text-muted">{{ GAME_FIELD_SCHEDULE_HINT }}</p>
  </div>
</template>
