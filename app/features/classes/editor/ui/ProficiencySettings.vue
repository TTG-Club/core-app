<script setup lang="ts">
  import type { ClassProficiencyCreate } from '../../model';

  import {
    SelectArmorCategory,
    SelectSkills,
    SelectWeaponCategory,
  } from '~ui/select';

  import WeaponPropertyFilters from './WeaponPropertyFilters.vue';

  const state = defineModel<ClassProficiencyCreate>({ required: true });
</script>

<template>
  <UForm
    :state
    attach
  >
    <UCard variant="subtle">
      <template #header>
        <h2 class="truncate text-base text-highlighted">Владения</h2>
      </template>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-24">
        <UFormField
          class="col-span-full md:col-span-12"
          label="Виды доспехов"
          name="armor.category"
        >
          <SelectArmorCategory
            v-model="state.armor.category"
            multiple
          />
        </UFormField>

        <UFormField
          class="col-span-full md:col-span-12"
          label="Дополнительно"
          name="armor.custom"
        >
          <UInput
            v-model="state.armor.custom"
            placeholder="Например: только щиты"
          />
        </UFormField>

        <UFormField
          class="col-span-full md:col-span-12"
          label="Виды оружия"
          name="weapon.category"
        >
          <SelectWeaponCategory
            v-model="state.weapon.category"
            multiple
          />
        </UFormField>

        <UFormField
          class="col-span-full md:col-span-12"
          label="Дополнительно"
          name="weapon.custom"
        >
          <UInput
            v-model="state.weapon.custom"
            placeholder="Например: длинные мечи"
          />
        </UFormField>

        <WeaponPropertyFilters v-model="state.weapon.propertyFilters" />

        <UFormField
          class="col-span-full"
          label="Инструменты"
          name="tool"
        >
          <UInput
            v-model="state.tool"
            placeholder="Например: набор вора"
          />
        </UFormField>

        <UFormField
          class="col-span-full md:col-span-4"
          label="Кол-во навыков"
          name="skill.count"
        >
          <UInputNumber
            v-model="state.skill.count"
            :min="0"
          />
        </UFormField>

        <UFormField
          class="col-span-full md:col-span-20"
          label="Навыки на выбор"
          name="skill.skills"
        >
          <SelectSkills
            v-model="state.skill.skills"
            multiple
          />
        </UFormField>
      </div>
    </UCard>
  </UForm>
</template>
