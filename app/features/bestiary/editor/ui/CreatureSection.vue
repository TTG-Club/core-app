<script setup lang="ts">
  import type { CreateSection } from '../../model';

  import { MarkupEditor } from '~ui/markup-editor';
  import { SelectHabitat, SelectTreasure } from '~ui/select';

  import { CREATURE_UPLOAD_SECTION } from '../constants';

  const model = defineModel<CreateSection>({ required: true });
</script>

<template>
  <UCard
    variant="subtle"
    class="col-span-full"
  >
    <template #header>
      <h2 class="truncate text-base text-highlighted">Секция</h2>
    </template>

    <UForm
      class="grid grid-cols-1 gap-6 md:grid-cols-24"
      attach
      :state="model"
    >
      <div class="col-span-full grid grid-cols-1 gap-1 md:col-span-8">
        <UFormField
          label="Название секции"
          name="name.rus"
          help="Например, Золотые драконы"
        >
          <UInput
            v-model="model.name.rus"
            placeholder="Введи название секции"
          />
        </UFormField>

        <UFormField
          label="Название секции (англ.)"
          name="name.eng"
          help="Например, Gold Dragons"
        >
          <UInput
            v-model="model.name.eng"
            placeholder="Введи название секции"
          />
        </UFormField>

        <UFormField
          label="Подзаголовок"
          name="subtitle"
          help="Например, Драконы надежды и величия"
        >
          <UInput
            v-model="model.subtitle"
            placeholder="Введи подзаголовок"
          />
        </UFormField>
      </div>

      <div class="col-span-full flex flex-col gap-7 md:col-span-16">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <UFormField
            label="Среда обитания"
            name="habitats"
          >
            <SelectHabitat
              v-model="model.habitats"
              multiple
            />
          </UFormField>

          <UFormField
            label="Сокровища"
            name="treasures"
          >
            <SelectTreasure
              v-model="model.treasures"
              multiple
            />
          </UFormField>
        </div>

        <UFormField
          label="Описание секции"
          name="description"
          :ui="{ root: 'w-full', container: 'w-full' }"
        >
          <MarkupEditor
            v-model="model.description"
            :image-section="CREATURE_UPLOAD_SECTION"
            placeholder="Введи описание"
          />
        </UFormField>
      </div>
    </UForm>
  </UCard>
</template>
