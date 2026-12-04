<script setup lang="ts">
  import type { FeatChoiceScaling } from '../../model';

  import {
    CHOICE_COUNT_MAX,
    CHOICE_COUNT_MIN,
    CLASS_LEVEL_MAX,
    CLASS_LEVEL_MIN,
    FEAT_EDITOR_LABELS,
  } from '../../model';

  /**
   * Рост количества выбора по уровням: оружейных приёмов у воина три с первого
   * уровня, четыре с четвёртого, пять с десятого; заговоров у волшебника — так
   * же. Ступень называет, сколько всего выбрано к своему уровню, а не сколько
   * добавилось.
   *
   * Общий для строки дара и строки выбора заклинаний: ступени у них одной
   * модели, и вторая копия редактора разошлась бы с первой.
   */
  const { baseCount = undefined, baseLevel = undefined } = defineProps<{
    /**
     * Количество строки до ступеней: с него начинается первая ступень, чтобы
     * автору не набирать его второй раз.
     */
    baseCount?: number;

    /** Уровень открытия строки: с него начинается первая ступень. */
    baseLevel?: number;
  }>();

  const scaling = defineModel<Array<FeatChoiceScaling>>({ required: true });

  /**
   * Заводит ступень. Первая повторяет количество и уровень строки — при
   * ступенях лист читает только их, и без этого начальное число пропало бы.
   * Следующая начинается уровнем позже последней и даёт на один выбор больше.
   */
  function addStep() {
    const last = scaling.value.at(-1);

    const step: FeatChoiceScaling = last
      ? {
          level: Math.min(CLASS_LEVEL_MAX, last.level + 1),
          count: Math.min(CHOICE_COUNT_MAX, last.count + 1),
        }
      : {
          level: baseLevel ?? CLASS_LEVEL_MIN,
          count: Math.max(CHOICE_COUNT_MIN, baseCount ?? CHOICE_COUNT_MIN),
        };

    scaling.value = [...scaling.value, step];
  }

  /**
   * Заменяет ступень.
   *
   * @param index номер ступени.
   * @param step новая ступень.
   */
  function replaceStep(index: number, step: FeatChoiceScaling) {
    scaling.value = scaling.value.map((current, position) =>
      position === index ? step : current,
    );
  }

  /**
   * Убирает ступень.
   *
   * @param index номер ступени.
   */
  function removeStep(index: number) {
    scaling.value = scaling.value.filter((_, position) => position !== index);
  }
</script>

<template>
  <div class="flex flex-col gap-2">
    <span class="text-xs font-medium text-muted">
      {{ FEAT_EDITOR_LABELS.choiceScalingTitle }}
    </span>

    <p
      v-if="!scaling.length"
      class="text-xs text-dimmed italic"
    >
      {{ FEAT_EDITOR_LABELS.choiceScalingEmpty }}
    </p>

    <div class="flex flex-wrap items-end gap-2">
      <div
        v-for="(step, index) in scaling"
        :key="index"
        class="flex items-end gap-1 rounded-md border border-default p-1.5"
      >
        <UFormField
          class="w-28"
          :label="FEAT_EDITOR_LABELS.choiceScalingLevel"
        >
          <UInputNumber
            :model-value="step.level"
            :min="CLASS_LEVEL_MIN"
            :max="CLASS_LEVEL_MAX"
            class="w-full"
            @update:model-value="
              replaceStep(index, { ...step, level: $event ?? CLASS_LEVEL_MIN })
            "
          />
        </UFormField>

        <UFormField
          class="w-28"
          :label="FEAT_EDITOR_LABELS.choiceScalingCount"
        >
          <UInputNumber
            :model-value="step.count"
            :min="CHOICE_COUNT_MIN"
            :max="CHOICE_COUNT_MAX"
            class="w-full"
            @update:model-value="
              replaceStep(index, { ...step, count: $event ?? CHOICE_COUNT_MIN })
            "
          />
        </UFormField>

        <UButton
          icon="tabler:trash"
          color="error"
          variant="ghost"
          size="xs"
          class="mb-1.5"
          :aria-label="FEAT_EDITOR_LABELS.removeChoiceScaling"
          @click.left.exact.prevent="removeStep(index)"
        />
      </div>

      <UButton
        icon="tabler:plus"
        :label="FEAT_EDITOR_LABELS.addChoiceScaling"
        color="neutral"
        variant="soft"
        size="xs"
        class="mb-1.5"
        @click.left.exact.prevent="addStep"
      />
    </div>
  </div>
</template>
