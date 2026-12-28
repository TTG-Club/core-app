<script setup lang="ts">
  import type { AreaOfEffect, AreaOfEffectSizeKey } from './area';

  import { getAreaOfEffectFields } from './area';
  import {
    AREA_OF_EFFECT_SIZE_MIN,
    AREA_OF_EFFECT_SIZE_PLACEHOLDER,
  } from './constants';

  /**
   * Поля размеров области: их набор и подписи зависят от выбранной формы. Сам
   * выбор формы остаётся у редактора-хозяина, а поля встают ячейками в его
   * сетку — поэтому обёртки здесь нет.
   */
  const { fieldNamePrefix, fieldClass } = defineProps<{
    /** Приставка имени поля формы — по ней подсвечивается ошибка. */
    fieldNamePrefix: string;
    /** Класс ячейки в сетке хозяина. */
    fieldClass: string;
  }>();

  const model = defineModel<AreaOfEffect>({ required: true });

  const sizeFields = computed(() =>
    getAreaOfEffectFields(model.value.type).map((field) => ({
      ...field,
      size: model.value[field.key],
      name: `${fieldNamePrefix}.${field.key}`,
      // Сравнение с `undefined`, а не проверка на пустоту: ноль — это размер
      help:
        model.value[field.key] === undefined
          ? (field.emptyHelp ?? field.help)
          : field.help,
    })),
  );

  /**
   * Записывает размер. Очищенное поле числа отдаёт пустое значение — в форме
   * оно хранится как `undefined`, наравне с незаполненным.
   *
   * @param sizeKey какой размер меняется.
   * @param enteredSize введённое число либо пустое значение.
   */
  function updateSize(
    sizeKey: AreaOfEffectSizeKey,
    enteredSize: number | null | undefined,
  ) {
    model.value = { ...model.value, [sizeKey]: enteredSize ?? undefined };
  }
</script>

<template>
  <UFormField
    v-for="field in sizeFields"
    :key="field.key"
    :class="fieldClass"
    :label="field.label"
    :help="field.help"
    :name="field.name"
  >
    <UInputNumber
      :model-value="field.size"
      :min="AREA_OF_EFFECT_SIZE_MIN"
      :placeholder="AREA_OF_EFFECT_SIZE_PLACEHOLDER"
      @update:model-value="updateSize(field.key, $event)"
    />
  </UFormField>
</template>
