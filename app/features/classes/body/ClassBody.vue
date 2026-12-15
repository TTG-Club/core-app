<script setup lang="ts">
  import type { RenderNode } from '~ui/markup';

  import type { ClassDetailResponse } from '../model';

  import { UiCollapse } from '~ui/collapse';
  import { UiDetailLayout } from '~ui/detail-layout';
  import { UiGallery } from '~ui/gallery';
  import { MarkupRender } from '~ui/markup';

  import { getClassEquipmentNode } from '../model';
  import {
    ClassAvailability,
    ClassEquipment,
    ClassPageNavigation,
    ClassProficiency,
    ClassRouting,
    ClassTable,
    FeatureCollapse,
    StatsBlock,
  } from './ui';
  import { CLASS_SECTION_ANCHOR, getSectionHeadingId } from './ui/constants';

  const {
    detail,
    hideGallery = false,
    navigateInPlace = false,
    inSplit = false,
    hideNavigation = false,
  } = defineProps<{
    detail: ClassDetailResponse;
    hideGallery?: boolean;

    /** Скрывает переходы к классу и подклассам (предпросмотр из листа). */
    hideNavigation?: boolean;
    /**
     * Включает inline-навигацию внутри текущего контейнера (drawer).
     */
    navigateInPlace?: boolean;
    /**
     * Отображается в сплит-панели (режиме просмотра во всю ширину).
     */
    inSplit?: boolean;
  }>();

  const emit = defineEmits<{
    /**
     * Навигация к другому классу/подклассу внутри текущего контейнера.
     * У подкласса вторым аргументом идёт класс, от которого он выбран: один
     * подкласс бывает доступен нескольким классам.
     */
    (event: 'navigate', entityUrl: string, contextClassUrl?: string): void;
  }>();

  /**
   * Передаёт навигацию контейнеру вместе с классом, от которого выбран
   * подкласс.
   *
   * @param entityUrl Адрес класса или подкласса.
   * @param contextClassUrl Класс, от которого показан подкласс.
   */
  function handleNavigate(entityUrl: string, contextClassUrl?: string): void {
    emit('navigate', entityUrl, contextClassUrl);
  }

  /**
   * Подкласс доступен нескольким классам: тогда страница перечисляет их, и
   * читатель видит, что из класса из другой книги его тоже можно взять.
   */
  const hasSeveralClasses = computed(
    () => (detail.availableFor?.length ?? 0) > 1,
  );

  /** Снаряжение: варианты «А или Б» либо прежний свободный текст. */
  const equipmentNode = computed<RenderNode>(() =>
    getClassEquipmentNode(detail),
  );

  /** Есть ли что показать: прежний текст приходит и пустым списком. */
  const hasEquipment = computed<boolean>(() =>
    Array.isArray(equipmentNode.value)
      ? equipmentNode.value.length > 0
      : Boolean(equipmentNode.value),
  );

  // Столбиком таблица класса получает всю ширину записи
  const isStacked = useSectionDetailStacked();

  // Картинка рядом со свойствами на всей ширине, а не только до 3xl
  const asideRowClass = computed(() =>
    isStacked.value ? '@min-md:flex-row' : '@min-md:@max-3xl:flex-row',
  );

  const galleryWidthClass = computed(() =>
    isStacked.value
      ? '@min-md:@max-xl:w-36 @min-xl:w-50'
      : '@min-md:@max-xl:w-36 @min-xl:@max-3xl:w-50',
  );
</script>

<template>
  <UiDetailLayout :stacked="isStacked">
    <template #aside>
      <!-- Растянута на высоту колонки, чтобы навигации было где липнуть -->
      <div :class="['flex grow flex-col gap-4', asideRowClass]">
        <UiGallery
          v-if="!hideGallery && detail.image"
          :class="['min-w-25 shrink-0', galleryWidthClass]"
          :preview="detail.image"
          :preview-frame="detail.imageFrame"
          :images="detail.gallery"
        />

        <StatsBlock
          :hit-dice="detail.hitDice"
          :saving-throws="detail.savingThrows"
          :primary-characteristics="detail.primaryCharacteristics"
        />

        <!-- Липнет к верху колонки, картинка и характеристики уезжают -->
        <ClassPageNavigation
          v-if="!navigateInPlace && !isStacked"
          class="max-lg:hidden @max-3xl:hidden"
          :features="detail.features"
          :has-equipment="hasEquipment"
          :has-description="!!detail.description"
        />
      </div>
    </template>

    <div class="flex flex-col gap-6">
      <div
        :id="CLASS_SECTION_ANCHOR.table"
        class="flex min-w-0 flex-col gap-2"
      >
        <!--
            Якорь на обёртке, а не на ClassRouting: тот асинхронный и появляется
            в DOM позже, чем навигация собирает отслеживаемые заголовки.
          -->
        <div :id="getSectionHeadingId(CLASS_SECTION_ANCHOR.table)">
          <ClassRouting
            :url="detail.url"
            :name="detail.name"
            :parent="detail.parent"
            :has-description="!!detail.description"
            :has-spells="detail.casterType !== 'NONE'"
            :navigate-in-place="navigateInPlace"
            :in-split="inSplit"
            :hide-navigation="hideNavigation"
            @navigate="handleNavigate"
          />
        </div>

        <ClassAvailability
          v-if="hasSeveralClasses"
          :url="detail.url"
          :available-for="detail.availableFor ?? []"
          :context-url="detail.parent?.url"
          :links-disabled="navigateInPlace || inSplit || hideNavigation"
        />

        <ClassTable
          :table="detail.table"
          :caster-type="detail.casterType"
          :features="detail.features"
        />
      </div>

      <ClassProficiency
        :id="CLASS_SECTION_ANCHOR.proficiency"
        :heading-id="getSectionHeadingId(CLASS_SECTION_ANCHOR.proficiency)"
        :proficiency="detail.proficiency"
        :saving-throws="detail.savingThrows"
      />

      <ClassEquipment
        v-if="hasEquipment"
        :id="CLASS_SECTION_ANCHOR.equipment"
        :heading-id="getSectionHeadingId(CLASS_SECTION_ANCHOR.equipment)"
        :equipment="equipmentNode"
      />

      <FeatureCollapse
        v-for="feature in detail.features"
        :key="feature.key"
        :feature
      />

      <div
        v-if="detail.description"
        :id="CLASS_SECTION_ANCHOR.description"
      >
        <UiCollapse
          default-open
          :heading-id="getSectionHeadingId(CLASS_SECTION_ANCHOR.description)"
        >
          <template #default>Описание</template>

          <template #content>
            <MarkupRender :render-node="detail.description" />
          </template>
        </UiCollapse>
      </div>
    </div>
  </UiDetailLayout>
</template>
