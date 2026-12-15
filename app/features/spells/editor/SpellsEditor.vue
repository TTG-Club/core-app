<script setup lang="ts">
  import type { TabsItem } from '@nuxt/ui';

  import type { SpellCreate } from '~spells/model';

  import { ActiveEffects } from '~active-effects/editor';
  import {
    EFFECT_FORM_CONTEXT,
    normalizeActiveEffects,
  } from '~active-effects/model';
  import {
    createEmptySpellEffect,
    getSpellFilterDamageTypes,
    getSpellManualDamageTypes,
    hasSpellArea,
    normalizeLoadedSpell,
    normalizeSpellEffect,
    SPELL_AFFILIATION_LABELS,
    SPELL_EDITOR_SECTIONS,
    SPELL_EDITOR_TABS,
    SPELL_MAIN_TAB_LABELS,
  } from '~spells/model';
  import { SpellPreview } from '~spells/preview';
  import { EDITOR_TABS_UI, EditorBaseInfo } from '~ui/editor';
  import { MARKUP_IMAGE_SECTIONS, MarkupEditor } from '~ui/markup-editor';
  import {
    SelectClassCatalog,
    SelectDamageType,
    SelectFeat,
    SelectLineageCatalog,
    SelectMagicSchool,
    SelectSpecies,
    SelectSpellLevel,
    SelectSubclassCatalog,
  } from '~ui/select';
  import { useWorkshopForm } from '~workshop/composable';
  import { REVISION_ENTITY_TYPES } from '~workshop/revision/model';
  import { WorkshopEditorFormControls } from '~workshop/revision/ui';

  import {
    SpellCastingTimes,
    SpellComponents,
    SpellDurations,
    SpellEffectEditor,
    SpellRanges,
    SpellUses,
  } from './ui';

  /**
   * Вкладки формы: чем заклинание является → как применяется → что делает в
   * бою → что оставляет после себя. Тот же порядок, что и в форме системы.
   */
  const tabItems: Array<TabsItem> = [
    { label: SPELL_EDITOR_TABS.main, slot: 'main' },
    { label: SPELL_EDITOR_TABS.usage, slot: 'usage' },
    { label: SPELL_EDITOR_TABS.combat, slot: 'combat' },
    { label: SPELL_EDITOR_TABS.effects, slot: 'effects' },
  ];

  function getInitialState(): SpellCreate {
    return {
      url: '',
      name: {
        rus: '',
        eng: '',
        alt: [],
      },
      source: {
        url: undefined,
        page: undefined,
      },
      srdVersion: undefined,
      description: '',
      upper: undefined,
      level: 0,
      school: {
        school: undefined,
        additionalType: undefined,
      },
      range: [],
      duration: [],
      castingTime: [],
      components: {
        v: false,
        s: false,
        m: undefined,
      },
      affiliations: {
        classes: [],
        subclasses: [],
        species: [],
        lineages: [],
        feats: [],
      },
      tags: [],
      effect: createEmptySpellEffect(),
      activeEffects: [],
    };
  }

  const { state, submitState, onError, onSubmit, revisionControl } =
    useWorkshopForm<SpellCreate>({
      actionUrl: '/api/v2/spells',
      getInitialState,
      revisionEntityType: REVISION_ENTITY_TYPES.SPELL,
      normalizeLoaded: normalizeLoadedSpell,
      transformBeforeSubmit: (formState) => {
        const normalizedEffect = normalizeSpellEffect(formState.effect);

        return {
          ...formState,
          effect: normalizedEffect ?? createEmptySpellEffect(),
          // Область передаётся так же, как форме: сохранение раскладывает
          // эффекты тем же знанием, что и показ
          activeEffects: normalizeActiveEffects(
            formState.activeEffects,
            EFFECT_FORM_CONTEXT.spell,
            { areaAvailable: hasSpellArea(formState.effect) },
          ),
        };
      },
    });

  /**
   * Есть ли у заклинания область: без неё доставке «зоной на месте области»
   * взяться неоткуда, и у таких эффектов форма покажет плашку.
   */
  const hasArea = computed(() => hasSpellArea(state.value.effect));

  /**
   * Типы урона для фильтра: к выбору автора всегда добавлены типы из формул
   * вкладки «Бой», поэтому снять формульный тип можно только правкой формулы.
   * В состоянии формы хранится лишь выбор сверх формул — объединение с ними
   * пишется при сохранении.
   */
  const filterDamageTypes = computed({
    get: () => getSpellFilterDamageTypes(state.value.effect),
    set: (selectedTypes: string | Array<string> | undefined) => {
      state.value.effect.damageTypes = getSpellManualDamageTypes(
        state.value.effect,
        Array.isArray(selectedTypes) ? selectedTypes : [],
      );
    },
  });
</script>

<template>
  <UForm
    ref="formRef"
    :state
    class="grid grid-cols-1 gap-8 pb-24"
    @error="onError"
    @submit="onSubmit"
  >
    <!-- Основная информация стоит над вкладками: название и источник нужны на
      любой из них, а её вложенная форма со схемой обязана быть смонтирована в
      момент сохранения -->
    <EditorBaseInfo
      v-model="state"
      section="spells"
    />

    <!-- Вкладки не размонтируются: поля скрытых вкладок остаются в форме, и
      сохранение видит их наравне с открытой -->
    <UTabs
      :items="tabItems"
      variant="pill"
      class="min-w-0"
      :unmount-on-hide="false"
      :ui="EDITOR_TABS_UI"
    >
      <!-- ОСНОВНОЕ -->
      <template #main>
        <div class="grid grid-cols-1 gap-8">
          <UCard variant="subtle">
            <template #header>
              <h2 class="truncate text-base text-highlighted">
                {{ SPELL_EDITOR_SECTIONS.basics }}
              </h2>
            </template>

            <div class="grid grid-cols-24 gap-4">
              <UFormField
                class="col-span-full md:col-span-12"
                :label="SPELL_MAIN_TAB_LABELS.level"
                name="level"
              >
                <SelectSpellLevel v-model="state.level" />
              </UFormField>

              <UFormField
                class="col-span-full md:col-span-12"
                :label="SPELL_MAIN_TAB_LABELS.school"
                name="school"
              >
                <SelectMagicSchool v-model="state.school.school" />
              </UFormField>

              <UFormField
                class="col-span-full"
                :label="SPELL_MAIN_TAB_LABELS.additionalType"
                name="additionalType"
              >
                <UInput
                  v-model="state.school.additionalType"
                  :placeholder="SPELL_MAIN_TAB_LABELS.additionalTypePlaceholder"
                />
              </UFormField>

              <!-- Фильтр каталога смотрит только в это поле: типы из формул
                вкладки «Бой» стоят в нём сами, автор добавляет то, чего по
                формулам не видно, — урон на выбор, поочерёдные части -->
              <UFormField
                class="col-span-full"
                :label="SPELL_MAIN_TAB_LABELS.damageTypes"
                :help="SPELL_MAIN_TAB_LABELS.damageTypesHint"
                name="effect.damageTypes"
              >
                <SelectDamageType
                  v-model="filterDamageTypes"
                  multiple
                />
              </UFormField>
            </div>
          </UCard>

          <UCard variant="subtle">
            <template #header>
              <h2 class="truncate text-base text-highlighted">
                {{ SPELL_EDITOR_SECTIONS.description }}
              </h2>
            </template>

            <div class="grid grid-cols-24 gap-4">
              <UFormField
                class="col-span-full"
                :label="SPELL_MAIN_TAB_LABELS.description"
                name="description"
              >
                <MarkupEditor
                  v-model="state.description"
                  :image-section="MARKUP_IMAGE_SECTIONS.spells"
                  :placeholder="SPELL_MAIN_TAB_LABELS.descriptionPlaceholder"
                />
              </UFormField>

              <UFormField
                class="col-span-full"
                :label="SPELL_MAIN_TAB_LABELS.upper"
                name="upper"
              >
                <MarkupEditor
                  v-model="state.upper"
                  :placeholder="SPELL_MAIN_TAB_LABELS.descriptionPlaceholder"
                />
              </UFormField>
            </div>
          </UCard>

          <UCard variant="subtle">
            <template #header>
              <h2 class="truncate text-base text-highlighted">
                {{ SPELL_EDITOR_SECTIONS.affiliations }}
              </h2>
            </template>

            <div class="grid grid-cols-24 gap-4">
              <UFormField
                class="col-span-full md:col-span-12 xl:col-span-6"
                :label="SPELL_AFFILIATION_LABELS.classes"
                name="affiliations.classes"
              >
                <SelectClassCatalog
                  v-model="state.affiliations.classes"
                  multiple
                />
              </UFormField>

              <UFormField
                class="col-span-full md:col-span-12 xl:col-span-6"
                :label="SPELL_AFFILIATION_LABELS.subclasses"
                name="affiliations.subclasses"
              >
                <SelectSubclassCatalog
                  v-model="state.affiliations.subclasses"
                  multiple
                />
              </UFormField>

              <UFormField
                class="col-span-full md:col-span-12 xl:col-span-6"
                :label="SPELL_AFFILIATION_LABELS.species"
                name="affiliations.species"
              >
                <SelectSpecies
                  v-model="state.affiliations.species"
                  multiple
                />
              </UFormField>

              <UFormField
                class="col-span-full md:col-span-12 xl:col-span-6"
                :label="SPELL_AFFILIATION_LABELS.lineages"
                name="affiliations.lineages"
              >
                <SelectLineageCatalog
                  v-model="state.affiliations.lineages"
                  multiple
                />
              </UFormField>

              <UFormField
                class="col-span-full md:col-span-12 xl:col-span-6"
                :label="SPELL_AFFILIATION_LABELS.feats"
                name="affiliations.feats"
              >
                <SelectFeat
                  v-model="state.affiliations.feats"
                  multiple
                />
              </UFormField>
            </div>
          </UCard>
        </div>
      </template>

      <!-- ПРИМЕНЕНИЕ -->
      <template #usage>
        <div class="grid grid-cols-1 gap-8">
          <UCard variant="subtle">
            <template #header>
              <h2 class="truncate text-base text-highlighted">
                {{ SPELL_EDITOR_SECTIONS.castingTime }}
              </h2>
            </template>

            <div class="grid grid-cols-24 gap-4">
              <SpellCastingTimes v-model="state.castingTime" />
            </div>
          </UCard>

          <UCard variant="subtle">
            <template #header>
              <h2 class="truncate text-base text-highlighted">
                {{ SPELL_EDITOR_SECTIONS.range }}
              </h2>
            </template>

            <div class="grid grid-cols-24 gap-4">
              <SpellRanges v-model="state.range" />
            </div>
          </UCard>

          <UCard variant="subtle">
            <template #header>
              <div class="flex min-w-0 flex-col">
                <h2 class="truncate text-base text-highlighted">
                  {{ SPELL_EDITOR_SECTIONS.components }}
                </h2>

                <span class="text-xs text-muted">
                  {{ SPELL_EDITOR_SECTIONS.componentsHint }}
                </span>
              </div>
            </template>

            <div class="grid grid-cols-24 gap-4">
              <SpellComponents v-model="state.components" />
            </div>
          </UCard>

          <UCard variant="subtle">
            <template #header>
              <h2 class="truncate text-base text-highlighted">
                {{ SPELL_EDITOR_SECTIONS.duration }}
              </h2>
            </template>

            <div class="grid grid-cols-24 gap-4">
              <SpellDurations v-model="state.duration" />
            </div>
          </UCard>

          <UCard variant="subtle">
            <template #header>
              <div class="flex min-w-0 flex-col">
                <h2 class="truncate text-base text-highlighted">
                  {{ SPELL_EDITOR_SECTIONS.uses }}
                </h2>

                <span class="text-xs text-muted">
                  {{ SPELL_EDITOR_SECTIONS.usesHint }}
                </span>
              </div>
            </template>

            <SpellUses v-model="state.effect.uses" />
          </UCard>
        </div>
      </template>

      <!-- БОЙ -->
      <template #combat>
        <SpellEffectEditor
          v-model="state.effect"
          :level="state.level"
        />
      </template>

      <!-- ЭФФЕКТЫ -->
      <template #effects>
        <ActiveEffects
          v-model="state.activeEffects"
          :context="EFFECT_FORM_CONTEXT.spell"
          :area-available="hasArea"
        />
      </template>
    </UTabs>

    <WorkshopEditorFormControls :revision-control>
      <template #preview="{ opened, changeVisibility }">
        <SpellPreview
          :open="opened"
          :state="submitState"
          @update:open="changeVisibility"
        />
      </template>
    </WorkshopEditorFormControls>
  </UForm>
</template>
