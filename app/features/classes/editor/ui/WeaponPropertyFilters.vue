<script setup lang="ts">
  import type { WeaponPropertyFilterCreate } from '../../model';

  import { EditorArrayControls } from '~ui/editor';
  import { SelectWeaponProperty } from '~ui/select';

  import {
    WEAPON_GROUP_OPTIONS,
    WEAPON_PROPERTY_FILTERS_HINT,
  } from '../../model';

  const state = defineModel<Array<WeaponPropertyFilterCreate>>({
    required: true,
  });

  // Список выбора ждёт изменяемый массив, константа же только для чтения
  const groupOptions = Array.from(WEAPON_GROUP_OPTIONS);

  /**
   * Пустая строка «группа + свойство» — для добавления и сравнения в кнопках.
   *
   * @returns строка без группы и свойства.
   */
  function getEmptyFilter(): WeaponPropertyFilterCreate {
    return { group: undefined, property: undefined };
  }

  /**
   * Приводит выбор свойства к строке. Выбор одиночный, а общий селект
   * типизирован и под список: строку берём как есть, остальное — пустой выбор.
   *
   * @param value значение из селекта свойств.
   * @returns значение свойства или `undefined`.
   */
  function toProperty(value: unknown): string | undefined {
    return typeof value === 'string' && value ? value : undefined;
  }

  /**
   * Добавляет первую строку, когда список пуст.
   */
  function addFilter() {
    state.value.push(getEmptyFilter());
  }
</script>

<template>
  <div class="col-span-full flex flex-col gap-2">
    <div class="flex flex-col gap-1">
      <span class="text-sm font-medium text-default">
        Оружие со свойством
      </span>

      <span class="text-sm text-muted">
        {{ WEAPON_PROPERTY_FILTERS_HINT }}
      </span>
    </div>

    <div
      v-for="(row, index) in state"
      :key="index"
      class="grid grid-cols-1 gap-4 md:grid-cols-24"
    >
      <UFormField
        class="col-span-full md:col-span-8"
        label="Группа"
      >
        <USelect
          v-model="row.group"
          :items="groupOptions"
          placeholder="Выбери группу"
        />
      </UFormField>

      <UFormField
        class="col-span-full md:col-span-8"
        label="Свойство"
      >
        <SelectWeaponProperty
          :model-value="row.property"
          @update:model-value="row.property = toProperty($event)"
        />
      </UFormField>

      <EditorArrayControls
        v-model="state"
        :item="row"
        :empty-object="getEmptyFilter()"
        :index="index"
        cols="8"
        allow-remove-last
      />
    </div>

    <div v-if="!state.length">
      <UButton
        variant="subtle"
        icon="tabler:plus"
        @click.left.exact.prevent="addFilter"
      >
        Добавить оружие со свойством
      </UButton>
    </div>
  </div>
</template>
