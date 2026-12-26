<script setup lang="ts">
  import type { CreatureDetailResponse } from '../model';

  import { pick } from 'es-toolkit';

  import { UiAction } from '~ui/action';
  import { UiCollapse } from '~ui/collapse';
  import { UiDetailLayout } from '~ui/detail-layout';
  import { UiGallery } from '~ui/gallery';
  import { MarkupRender } from '~ui/markup';
  import { RatingWidget } from '~ui/rating';

  import { DescriptionsBlock, StatsBlock, TopBar } from './ui';

  const { creature } = defineProps<{
    creature: CreatureDetailResponse;
  }>();

  const stats = computed(() =>
    pick(creature, [
      'ac',
      'cr',
      'initiative',
      'hit',
      'speed',
      'abilities',
      'skills',
      'equipments',
      'inventory',
      'inventoryText',
      'vulnerability',
      'resistance',
      'immunity',
      'sense',
      'languages',
    ]),
  );

  // Пустые поля логова и раздела приходят без ключа (либо `null` у описания
  // раздела), а `MarkupRender` и `v-for` ждут узел и массив, — поэтому
  // пустота отсеивается здесь, а не выражением в шаблоне.
  const lairDescription = computed(() => creature.lair.description);

  const lairEffects = computed(() => creature.lair.effects ?? []);

  const lairEnding = computed(() => creature.lair.ending);

  // Без своего описания выводится стандартный текст, поэтому пустой массив — тоже
  // «описания нет».
  const legendaryDescription = computed(() =>
    creature.legendary.description?.length
      ? creature.legendary.description
      : undefined,
  );

  const legendaryActions = computed(() => creature.legendary.actions ?? []);

  const mythicDescription = computed(() => creature.mythic?.description);

  const mythicActions = computed(() => creature.mythic?.actions ?? []);

  const hasMythic = computed(
    () =>
      Boolean(mythicDescription.value?.length)
      || mythicActions.value.length > 0,
  );

  const sectionDescription = computed(
    () => creature.section.description ?? undefined,
  );

  const hasLair = computed(
    () =>
      Boolean(lairDescription.value?.length) || lairEffects.value.length > 0,
  );

  const hasSection = computed(
    () =>
      sectionDescription.value?.length
      || creature.section.habitats
      || creature.section.treasures,
  );
</script>

<template>
  <UiDetailLayout>
    <template #aside>
      <div class="flex flex-col gap-3">
        <TopBar :header="creature.header" />

        <div :class="$style.block">
          <div :class="$style.portrait">
            <UiGallery
              :preview="creature.image || '/img/no-img.webp'"
              :preview-frame="creature.imageFrame"
              :images="creature.gallery"
            />
          </div>

          <RatingWidget
            section="bestiary"
            :url="creature.url"
          />
        </div>

        <StatsBlock v-bind="stats" />
      </div>
    </template>

    <div class="flex flex-col gap-6">
      <template v-if="creature.traits?.length">
        <UiCollapse default-open>
          <template #default> Особенности </template>

          <template #content>
            <UiAction
              v-for="trait in creature.traits"
              :key="trait.name.eng"
              :label="trait.name.rus"
              :text="trait.description"
            />
          </template>
        </UiCollapse>
      </template>

      <template v-if="creature.actions?.length">
        <UiCollapse default-open>
          <template #default> Действия </template>

          <template #content>
            <UiAction
              v-for="action in creature.actions"
              :key="action.name.eng"
              :label="action.name.rus"
              :text="action.description"
            />
          </template>
        </UiCollapse>
      </template>

      <template v-if="creature.bonusActions?.length">
        <UiCollapse default-open>
          <template #default> Бонусные действия </template>

          <template #content>
            <UiAction
              v-for="bonusAction in creature.bonusActions"
              :key="bonusAction.name.eng"
              :label="bonusAction.name.rus"
              :text="bonusAction.description"
            />
          </template>
        </UiCollapse>
      </template>

      <template v-if="creature.reactions?.length">
        <UiCollapse default-open>
          <template #default> Реакции </template>

          <template #content>
            <UiAction
              v-for="reaction in creature.reactions"
              :key="reaction.name.eng"
              :label="reaction.name.rus"
              :text="reaction.description"
            />
          </template>
        </UiCollapse>
      </template>

      <template v-if="legendaryActions.length">
        <UiCollapse default-open>
          <template #default> Легендарные действия </template>

          <template #content>
            <p class="mb-2">
              <strong>Использования легендарных действий:</strong>

              <span>&nbsp;{{ creature.legendary.count }}.</span>

              <span v-if="!legendaryDescription">
                Сразу после хода другого существа
                {{ creature.name.rus }} может потратить 1 использование, чтобы
                выполнить одно из следующих действий.
                {{ creature.name.rus }} восстанавливает все потраченные
                использования в начале своего хода.
              </span>
            </p>

            <MarkupRender
              v-if="legendaryDescription"
              :render-node="legendaryDescription"
            />

            <UiAction
              v-for="action in legendaryActions"
              :key="action.name.eng"
              :label="action.name.rus"
              :text="action.description"
            />
          </template>
        </UiCollapse>
      </template>

      <UiCollapse
        v-if="hasMythic"
        default-open
      >
        <template #default> Мифические действия </template>

        <template #content>
          <MarkupRender
            v-if="mythicDescription"
            :render-node="mythicDescription"
          />

          <UiAction
            v-for="action in mythicActions"
            :key="action.name.eng"
            :label="action.name.rus"
            :text="action.description"
          />
        </template>
      </UiCollapse>

      <UiCollapse
        v-if="creature.description"
        default-open
      >
        <template #default> Описание </template>

        <template #content>
          <DescriptionsBlock :description="creature.description" />
        </template>
      </UiCollapse>

      <template v-if="hasLair">
        <UiCollapse default-open>
          <template #default>
            {{ creature.lair.name || 'Описание логова' }}
          </template>

          <template #content>
            <MarkupRender
              v-if="lairDescription"
              :render-node="lairDescription"
            />

            <template v-if="lairEffects.length">
              <UiAction
                v-for="effect in lairEffects"
                :key="effect.name.eng"
                :label="effect.name.rus"
                :text="effect.description"
              />
            </template>

            <MarkupRender
              v-if="lairEnding"
              :render-node="lairEnding"
            />
          </template>
        </UiCollapse>
      </template>

      <UiCollapse
        v-if="hasSection"
        default-open
      >
        <template #default>
          {{ creature.section.name.rus }}

          <template v-if="creature.section.name.eng">
            [{{ creature.section.name.eng }}]
          </template>
        </template>

        <template
          v-if="creature.section.subtitle"
          #subtitle
        >
          {{ creature.section.subtitle }}
        </template>

        <template #content>
          <div
            v-if="creature.section?.habitats || creature.section?.treasures"
            class="mb-2"
          >
            <p v-if="creature.section?.habitats">
              <strong>Среда обитания: </strong>

              <span>{{ creature.section.habitats }}</span>
            </p>

            <p v-if="creature.section?.treasures">
              <strong>Сокровища: </strong>

              <span>{{ creature.section.treasures }}</span>
            </p>
          </div>

          <DescriptionsBlock
            v-if="sectionDescription"
            :description="sectionDescription"
          />
        </template>
      </UiCollapse>
    </div>
  </UiDetailLayout>
</template>

<style module lang="scss">
  .block {
    display: flex;
    gap: 12px;
    width: 100%;
  }

  .portrait {
    overflow: hidden;

    width: 110px;
    min-width: 110px;
    height: 110px;
    border: 1px solid var(--ui-border);
    border-radius: 8px;
  }
</style>
