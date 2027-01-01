<script setup lang="ts">
  import type {
    CatalogFacility,
    FacilitySetupDraft,
    StartingBasicSpace,
  } from '../../model';

  import {
    getBasicFacilityIcon,
    STARTING_BASIC_SPACE_LABELS,
    STARTING_BASIC_SPACES,
  } from '../../model';

  /**
   * Выбор стартовых базовых сооружений плитками: одно тесное и одно
   * вместительное. Сооружений в справочнике мало, поэтому все видны сразу.
   */
  const draft = defineModel<FacilitySetupDraft>({ required: true });

  const { facilities, idPrefix } = defineProps<{
    facilities: ReadonlyArray<CatalogFacility>;
    /** Префикс id полей: на странице может быть несколько форм. */
    idPrefix: string;
  }>();

  const facilityOptions = computed(() =>
    facilities.map((facility) => ({
      label: facility.name.rus,
      value: facility.url,
      icon: getBasicFacilityIcon(facility.url),
    })),
  );

  /**
   * Запоминает сооружение для пространства.
   *
   * @param space Пространство.
   * @param facilityUrl Сооружение справочника.
   */
  function select(space: StartingBasicSpace, facilityUrl: string): void {
    draft.value = {
      ...draft.value,
      basic: { ...draft.value.basic, [space]: facilityUrl },
    };
  }
</script>

<template>
  <div class="@container flex flex-col gap-5">
    <URadioGroup
      v-for="space in STARTING_BASIC_SPACES"
      :id="`${idPrefix}-${space}`"
      :key="space"
      :model-value="draft.basic[space]"
      :items="facilityOptions"
      :legend="STARTING_BASIC_SPACE_LABELS[space]"
      value-key="value"
      variant="card"
      indicator="hidden"
      required
      :ui="{
        legend: 'mb-2',
        fieldset: 'grid grid-cols-3 gap-2 @2xl:grid-cols-6',
        item: 'px-1 py-3',
        icon: 'size-6 text-primary',
      }"
      @update:model-value="select(space, $event)"
    />
  </div>
</template>
