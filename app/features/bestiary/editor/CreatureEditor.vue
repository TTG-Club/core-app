<script setup lang="ts">
  import type { TabsItem } from '@nuxt/ui';

  import type { CreatureCreate } from '../model';

  import { z } from 'zod';

  import { DictionaryService } from '~/shared/api';
  import { ActiveEffects } from '~active-effects/editor';
  import { EFFECT_FORM_CONTEXT, EFFECT_ORIGIN } from '~active-effects/model';
  import { EDITOR_TABS_UI, EditorBaseInfo } from '~ui/editor';
  import { MarkupEditor } from '~ui/markup-editor';
  import { SelectAlignment, SelectCreature } from '~ui/select';
  import { UploadCover, UploadGallery } from '~ui/upload';
  import { useWorkshopForm } from '~workshop/composable';
  import { REVISION_ENTITY_TYPES } from '~workshop/revision/model';
  import { WorkshopEditorFormControls } from '~workshop/revision/ui';

  import {
    EXTRA_EXPERIENCE_TYPES,
    getInitialState,
    normalizeLoadedCreatureActions,
    normalizeLoadedCreatureSpellcasting,
    transformCreatureBeforeSubmit,
  } from '../model';
  import { CreaturePreview } from '../preview';
  import {
    CREATURE_EDITOR_TABS,
    CREATURE_GALLERY_FIELD_LABEL,
    CREATURE_IMAGE_SECTION_TITLE,
    CREATURE_UPLOAD_SECTION,
  } from './constants';
  import {
    CreatureAbilities,
    CreatureAction,
    CreatureChallengeRating,
    CreatureDefenses,
    CreatureHit,
    CreatureInitiative,
    CreatureInventory,
    CreatureLair,
    CreatureLanguages,
    CreatureLegendaryActions,
    CreatureMythicActions,
    CreatureSection,
    CreatureSenses,
    CreatureSize,
    CreatureSkills,
    CreatureSpeed,
    CreatureSpellcasting,
    CreatureType,
  } from './ui';

  /**
   * Опыт существа в ответе `/raw`. Разбирается схемой, а не приводится типом:
   * из всего блока нужно одно число, а ответ сервера здесь — `unknown`.
   */
  const loadedExperienceSchema = z.object({ value: z.number() });

  /**
   * Опыт из `/raw`: у существ, заведённых до появления выбора, тип
   * дополнительного опыта не задан — это опыт в логове.
   */
  const loadedExperienceBlockSchema = z
    .record(z.string(), z.unknown())
    .catch({})
    .transform((experience) => ({
      ...experience,
      extraType: z
        .enum(EXTRA_EXPERIENCE_TYPES)
        .catch('LAIR')
        .parse(experience.extraType),
    }));

  /** Спутники из `/raw`: у существ, заведённых до появления поля, там `null`. */
  const loadedCompanionsSchema = z.array(z.string()).catch([]);

  /**
   * Блок легендарных или мифических действий из `/raw`: разбирается только список
   * записей.
   */
  const loadedActionBlockSchema = z
    .record(z.string(), z.unknown())
    .catch({})
    .transform((block) => ({
      ...block,
      actions: normalizeLoadedCreatureActions(block.actions),
    }));

  /** Блок логова из `/raw`: разбирается только список эффектов. */
  const loadedLairSchema = z
    .record(z.string(), z.unknown())
    .catch({})
    .transform((lair) => ({
      ...lair,
      effects: normalizeLoadedCreatureActions(lair.effects),
    }));

  const { data: challengeRatings } = await useAsyncData(
    'dictionaries-challenge-rating',
    () => DictionaryService.challengeRating(),
    { dedupe: 'defer' },
  );

  /**
   * Восстанавливает бонус мастерства по показателю опасности.
   *
   * `/raw` его не возвращает — на бэкенде он выводится из ПО. Без этого форма
   * редактирования всегда стартовала с БМ +2 и пересчитывала зависимые поля
   * (пассивная внимательность, модификаторы навыков, инициатива) неверно для
   * всех существ с ПО 5 и выше.
   */
  function normalizeLoaded(
    raw: Record<string, unknown>,
  ): Record<string, unknown> {
    // Механику разбирают все семь списков боевого блока: без этого поля формы
    // остались бы пустыми, а сохранение стёрло бы уже заведённые числа.
    const result: Record<string, unknown> = {
      ...raw,
      traits: normalizeLoadedCreatureActions(raw.traits),
      actions: normalizeLoadedCreatureActions(raw.actions),
      bonusActions: normalizeLoadedCreatureActions(raw.bonusActions),
      reactions: normalizeLoadedCreatureActions(raw.reactions),
      experience: loadedExperienceBlockSchema.parse(raw.experience),
      legendary: loadedActionBlockSchema.parse(raw.legendary),
      mythic: loadedActionBlockSchema.parse(raw.mythic),
      lair: loadedLairSchema.parse(raw.lair),
      spellcasting: normalizeLoadedCreatureSpellcasting(raw.spellcasting),
      companions: loadedCompanionsSchema.parse(raw.companions),
    };

    const experience = loadedExperienceSchema.safeParse(raw.experience);

    if (!experience.success) {
      return result;
    }

    const option = challengeRatings.value?.find(
      (item) => item.value === experience.data.value,
    );

    return option ? { ...result, proficiencyBonus: option.pb } : result;
  }

  const { state, submitState, onError, onSubmit, revisionControl } =
    useWorkshopForm<CreatureCreate>({
      actionUrl: '/api/v2/bestiary',
      getInitialState,
      normalizeLoaded,
      revisionEntityType: REVISION_ENTITY_TYPES.CREATURE,
      transformBeforeSubmit: transformCreatureBeforeSubmit,
    });

  /** Само существо в спутники себе не годится: его слаг из выбора убран. */
  const companionExcludeUrls = computed(() =>
    state.value.url ? [state.value.url] : [],
  );

  const tabItems: Array<TabsItem> = [
    { label: CREATURE_EDITOR_TABS.main, slot: 'main' },
    { label: CREATURE_EDITOR_TABS.statblock, slot: 'statblock' },
    { label: CREATURE_EDITOR_TABS.inventory, slot: 'inventory' },
    { label: CREATURE_EDITOR_TABS.spells, slot: 'spells' },
    { label: CREATURE_EDITOR_TABS.traits, slot: 'traits' },
    { label: CREATURE_EDITOR_TABS.actions, slot: 'actions' },
    { label: CREATURE_EDITOR_TABS.effects, slot: 'effects' },
    { label: CREATURE_EDITOR_TABS.images, slot: 'images' },
  ];
</script>

<template>
  <UForm
    :state
    class="grid grid-cols-1 gap-6 pb-24"
    @error="onError"
    @submit="onSubmit"
  >
    <EditorBaseInfo
      v-model="state"
      section="bestiary"
    />

    <!-- Вкладки не размонтируются: поля скрытых вкладок остаются в форме, и
      сохранение видит их наравне с открытой -->
    <!-- Лента вкладок прокручивается, а не переносится: восемь подписей
      целиком не влезают даже в планшет, а список без прокрутки распирал форму
      до 811px и на телефоне за экран уезжала вся страница, а не только он.
      `min-w-0` обязателен: ячейка сетки по умолчанию не ужимается ниже своего
      содержимого, и лента продолжала бы задавать ширину всей формы -->
    <UTabs
      :items="tabItems"
      variant="pill"
      class="min-w-0"
      :unmount-on-hide="false"
      :ui="EDITOR_TABS_UI"
    >
      <!-- ОСНОВНОЕ -->
      <template #main>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-24">
          <CreatureSection v-model="state.section" />

          <UCard
            variant="subtle"
            class="col-span-full"
          >
            <template #header>
              <h2 class="truncate text-base text-highlighted">Описание</h2>
            </template>

            <UFormField
              name="description"
              :ui="{ root: 'w-full', container: 'w-full' }"
            >
              <MarkupEditor
                v-model="state.description"
                :image-section="CREATURE_UPLOAD_SECTION"
                placeholder="Введи описание"
              />
            </UFormField>
          </UCard>

          <UCard
            variant="subtle"
            class="col-span-full"
          >
            <template #header>
              <h2 class="truncate text-base text-highlighted">Заголовок</h2>
            </template>

            <div class="flex flex-col gap-4">
              <div class="grid grid-cols-1 gap-4 md:grid-cols-24">
                <CreatureType v-model="state.types" />

                <UFormField
                  label="Мировоззрение существа"
                  class="col-span-full md:col-span-8"
                  name="alignment"
                >
                  <SelectAlignment v-model="state.alignment" />
                </UFormField>
              </div>

              <CreatureSize v-model="state.sizes" />
            </div>
          </UCard>

          <UCard
            variant="subtle"
            class="col-span-full"
          >
            <template #header>
              <h2 class="truncate text-base text-highlighted">Спутники</h2>
            </template>

            <UFormField
              name="companions"
              help="Существа, с которыми это обычно встречается: рыцарь — боевой конь, некромант — скелеты. Генератор столкновений охотнее берёт их в свиту."
            >
              <SelectCreature
                v-model="state.companions"
                multiple
                :exclude-urls="companionExcludeUrls"
              />
            </UFormField>
          </UCard>
        </div>
      </template>

      <!-- СТАТБЛОК -->
      <template #statblock>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-24">
          <UCard
            variant="subtle"
            class="col-span-full"
          >
            <template #header>
              <h2 class="truncate text-base text-highlighted">Статблок</h2>
            </template>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-24">
              <UFormField
                class="col-span-full md:col-span-3"
                label="КД"
                help="Класс доспеха"
                name="ac.value"
              >
                <UInput
                  v-model="state.ac.value"
                  type="number"
                  placeholder="Введи КД"
                  min="0"
                  step="1"
                />
              </UFormField>

              <UFormField
                class="col-span-full md:col-span-13"
                label="Текст к КД"
                name="ac.text"
              >
                <UInput
                  v-model="state.ac.text"
                  placeholder="Введи текст"
                />
              </UFormField>

              <CreatureInitiative
                v-model="state.initiative"
                :dex="state.abilities.dex"
                :proficiency-bonus="state.proficiencyBonus"
                class="col-span-full md:col-span-8"
              />

              <CreatureHit
                v-model="state.hit"
                :sizes="state.sizes"
                :constitution="state.abilities.con"
                class="col-span-full"
              />
            </div>
          </UCard>

          <CreatureSpeed v-model="state.speeds" />

          <CreatureAbilities
            v-model="state.abilities"
            :proficiency-bonus="state.proficiencyBonus"
          />

          <CreatureSkills
            v-model="state.skills"
            :abilities="state.abilities"
            :proficiency-bonus="state.proficiencyBonus"
          />

          <CreatureDefenses v-model="state.defenses" />

          <CreatureSenses
            v-model="state.senses"
            :wisdom="state.abilities.wis"
            :skills="state.skills"
            :proficiency-bonus="state.proficiencyBonus"
          />

          <CreatureLanguages v-model="state.languages" />

          <CreatureChallengeRating
            v-model="state.experience"
            v-model:proficiency-bonus="state.proficiencyBonus"
          />
        </div>
      </template>

      <!-- ИНВЕНТАРЬ -->
      <template #inventory>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-24">
          <CreatureInventory
            v-model="state.inventory"
            v-model:text="state.inventoryText"
            v-model:legacy-equipments="state.equipments"
          />
        </div>
      </template>

      <!-- ЗАКЛИНАНИЯ -->
      <template #spells>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-24">
          <CreatureSpellcasting v-model="state.spellcasting" />
        </div>
      </template>

      <!-- ОСОБЕННОСТИ -->
      <template #traits>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-24">
          <CreatureAction
            v-model="state.traits"
            name="traits"
          />
        </div>
      </template>

      <!-- ДЕЙСТВИЯ -->
      <template #actions>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-24">
          <CreatureAction
            v-model="state.actions"
            name="actions"
          />

          <CreatureAction
            v-model="state.bonusActions"
            name="bonusActions"
          />

          <CreatureAction
            v-model="state.reactions"
            name="reactions"
          />

          <CreatureLegendaryActions v-model="state.legendary" />

          <CreatureMythicActions v-model="state.mythic" />

          <CreatureLair v-model="state.lair" />
        </div>
      </template>

      <!-- ЭФФЕКТЫ -->
      <template #effects>
        <ActiveEffects
          v-model="state.activeEffects"
          :context="EFFECT_FORM_CONTEXT.ownEffects"
          :origin="EFFECT_ORIGIN.feature"
        />
      </template>

      <!-- ИЗОБРАЖЕНИЯ -->
      <template #images>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-24">
          <UCard
            variant="subtle"
            class="col-span-full"
          >
            <template #header>
              <h2 class="truncate text-base text-highlighted">
                {{ CREATURE_IMAGE_SECTION_TITLE }}
              </h2>
            </template>

            <div class="grid grid-cols-1 gap-4 md:grid-cols-24">
              <UFormField
                class="col-span-full md:col-span-8"
                label="Основное"
                help="Эта картинка отображается при просмотре страницы существа"
                name="image"
              >
                <UploadCover
                  v-model="state.image"
                  v-model:frame="state.imageFrame"
                  :section="CREATURE_UPLOAD_SECTION"
                  max-size="1024"
                  :alt="state.name.rus"
                />
              </UFormField>

              <UFormField
                class="col-span-full md:col-span-16"
                :label="CREATURE_GALLERY_FIELD_LABEL"
                name="gallery"
              >
                <UploadGallery
                  v-model="state.gallery"
                  :section="CREATURE_UPLOAD_SECTION"
                />
              </UFormField>
            </div>
          </UCard>
        </div>
      </template>
    </UTabs>

    <WorkshopEditorFormControls :revision-control>
      <template #preview="{ opened, changeVisibility }">
        <CreaturePreview
          :state="submitState"
          :open="opened"
          @update:open="changeVisibility"
        />
      </template>
    </WorkshopEditorFormControls>
  </UForm>
</template>

<style scoped>
  :deep([data-slot='root']:has(> textarea[data-slot='base'])) {
    display: flex;
    width: 100%;
  }

  :deep(textarea[data-slot='base']) {
    width: 100%;
  }
</style>
