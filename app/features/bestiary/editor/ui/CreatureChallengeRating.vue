<script setup lang="ts">
  import type { CreateExperience } from '../../model';

  import { SelectChallengeRating } from '~ui/select';

  import {
    CREATURE_EXTRA_EXPERIENCE_EDITOR,
    CREATURE_EXTRA_EXPERIENCE_OPTIONS,
  } from '../constants';

  const model = defineModel<CreateExperience>({ required: true });

  const proficiencyBonus = defineModel<number>('proficiency-bonus', {
    required: true,
  });
</script>

<template>
  <UCard
    variant="subtle"
    class="col-span-full"
  >
    <template #header>
      <h2 class="truncate text-base text-highlighted">Уровень опасности</h2>
    </template>

    <UForm
      class="col-span-full grid grid-cols-1 gap-4 md:grid-cols-24"
      attach
      :state="model"
    >
      <UFormField
        class="col-span-full md:col-span-4"
        label="Показатель опасности"
        name="value"
      >
        <SelectChallengeRating
          v-model="model.value"
          v-model:proficiency-bonus="proficiencyBonus"
        />
      </UFormField>

      <UFormField
        class="col-span-full md:col-span-4"
        :label="CREATURE_EXTRA_EXPERIENCE_EDITOR.value"
        name="inLair"
      >
        <UInputNumber
          v-model="model.inLair"
          :min="0"
          :placeholder="CREATURE_EXTRA_EXPERIENCE_EDITOR.valuePlaceholder"
        />
      </UFormField>

      <UFormField
        class="col-span-full md:col-span-6"
        :label="CREATURE_EXTRA_EXPERIENCE_EDITOR.type"
        name="extraType"
      >
        <USelect
          v-model="model.extraType"
          :items="CREATURE_EXTRA_EXPERIENCE_OPTIONS"
          value-key="value"
          class="w-full"
        />
      </UFormField>

      <UFormField
        class="col-span-full md:col-span-10"
        label="Суффикс"
        name="suffix"
      >
        <UInput
          v-model="model.suffix"
          placeholder="Доп. текст"
        />
      </UFormField>
    </UForm>
  </UCard>
</template>
