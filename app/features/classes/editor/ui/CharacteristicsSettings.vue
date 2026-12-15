<script setup lang="ts">
  import type { AbilityKey } from '~/shared/types';

  import type {
    AbilityTemplateCreate,
    ClassPrimaryCharacteristicsCreate,
  } from '../../model';

  import { SelectAbilities, SelectClass, SelectDice } from '~ui/select';

  import { CLASS_EDITOR_LABELS } from '../../model';
  import { AbilityTemplate, PrimaryCharacteristics } from './characteristics';

  const parentUrl = defineModel<string | undefined>('parentUrl', {
    required: true,
  });

  const additionalParentUrls = defineModel<Array<string>>(
    'additionalParentUrls',
    { default: () => [], required: true },
  );

  /**
   * Родительский класс в списке дополнительных не нужен: он и так основной, и
   * выбрать его второй раз нельзя.
   */
  const excludedAdditionalParents = computed(() =>
    parentUrl.value ? [parentUrl.value] : [],
  );

  const hitDice = defineModel<string | undefined>('hitDice', {
    required: true,
  });

  const primaryCharacteristics = defineModel<ClassPrimaryCharacteristicsCreate>(
    'primaryCharacteristics',
    { required: true },
  );

  const savingThrows = defineModel<AbilityKey[]>('savingThrows', {
    default: () => [],
    required: true,
  });

  const abilityTemplate = defineModel<AbilityTemplateCreate | undefined>(
    'abilityTemplate',
    { required: true },
  );
</script>

<template>
  <UCard variant="subtle">
    <template #header>
      <h2 class="truncate text-base text-highlighted">
        Характеристики и родительский класс
      </h2>
    </template>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-24">
      <UFormField
        class="col-span-full md:col-span-12"
        label="Родительский класс"
        name="parentUrl"
      >
        <SelectClass v-model="parentUrl" />
      </UFormField>

      <UFormField
        v-if="parentUrl"
        class="col-span-full"
        :label="CLASS_EDITOR_LABELS.additionalParents"
        :help="CLASS_EDITOR_LABELS.additionalParentsHint"
        name="additionalParentUrls"
      >
        <SelectClass
          v-model="additionalParentUrls"
          :excluded-values="excludedAdditionalParents"
          multiple
        />
      </UFormField>

      <UFormField
        class="col-span-full md:col-span-12"
        label="Кость хитов"
        name="hitDice"
      >
        <SelectDice
          v-model="hitDice"
          placeholder="Выбери кость хитов"
        />
      </UFormField>

      <PrimaryCharacteristics v-model="primaryCharacteristics" />

      <UFormField
        class="col-span-full md:col-span-10"
        label="Спасброски"
        name="savingThrows"
      >
        <SelectAbilities
          v-model="savingThrows"
          :limit="2"
          multiple
        />
      </UFormField>

      <USeparator class="col-span-full my-2" />

      <div class="col-span-full">
        <AbilityTemplate v-model="abilityTemplate" />
      </div>
    </div>
  </UCard>
</template>
