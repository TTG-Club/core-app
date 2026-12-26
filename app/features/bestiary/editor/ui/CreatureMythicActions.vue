<script setup lang="ts">
  import type { MythicActions } from '../../model';

  import { MarkupEditor } from '~ui/markup-editor';

  import { CREATURE_ACTION_EFFECT_CONTEXTS } from '../../model';
  import {
    CREATURE_ACTION_ADD_LABELS,
    CREATURE_ACTION_LIST_TITLES,
    CREATURE_MYTHIC_EDITOR,
    CREATURE_UPLOAD_SECTION,
  } from '../constants';
  import { CreatureActionList } from './action';

  const model = defineModel<MythicActions>({ required: true });
</script>

<template>
  <UCard
    variant="subtle"
    class="col-span-full"
  >
    <template #header>
      <h2 class="truncate text-base text-highlighted">
        {{ CREATURE_ACTION_LIST_TITLES.mythic }}
      </h2>
    </template>

    <div class="grid grid-cols-1 gap-6">
      <UFormField
        :label="CREATURE_MYTHIC_EDITOR.description"
        name="mythic.description"
        :ui="{ root: 'w-full', container: 'w-full' }"
      >
        <MarkupEditor
          v-model="model.description"
          :image-section="CREATURE_UPLOAD_SECTION"
          :placeholder="CREATURE_MYTHIC_EDITOR.descriptionPlaceholder"
        />
      </UFormField>

      <CreatureActionList
        v-model="model.actions"
        :add-label="CREATURE_ACTION_ADD_LABELS.mythic"
        path="mythic.actions"
        :effect-context="CREATURE_ACTION_EFFECT_CONTEXTS.mythic"
      />
    </div>
  </UCard>
</template>
