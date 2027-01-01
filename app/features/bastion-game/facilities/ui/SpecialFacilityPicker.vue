<script setup lang="ts">
  import type {
    CatalogFacility,
    CatalogFacilityChoice,
    FacilitySetupDraft,
    SpecialFacilityDraft,
  } from '../../model';

  import { fillTemplate } from '~bastions/model';

  import {
    canAddSpecial,
    FACILITY_FILTER_ALL,
    FACILITY_SETUP_LABELS,
    filterSpecialFacilities,
    getCatalogFacilityChoices,
    getCatalogFacilityDetails,
    getFacilityOrderOptions,
    groupFacilitiesByLevel,
    limitChoiceOptions,
  } from '../../model';
  import SpecialFacilitySlots from './SpecialFacilitySlots.vue';

  /**
   * Каталог специализированных сооружений, доступных персонажу: места по
   * лимиту, поиск с фильтрами и карточки по уровням. Выборы добавленного
   * сооружения (тип сада и т.п.) — в его карточке.
   */
  const { facilities, limit, idPrefix } = defineProps<{
    facilities: ReadonlyArray<CatalogFacility>;
    limit: number;
    /** Префикс id полей: на странице может быть несколько форм. */
    idPrefix: string;
  }>();

  const draft = defineModel<FacilitySetupDraft>({ required: true });

  const levels = computed(() =>
    groupFacilitiesByLevel(facilities).map((group) => String(group.level)),
  );

  const query = ref('');
  const order = ref<string>(FACILITY_FILTER_ALL);
  const withoutPrerequisite = ref(false);

  /** Уровень, выбранный в фильтре; пока не трогали — не задан. */
  const selectedLevel = ref<string>();

  /**
   * Открытый уровень каталога. На высоких уровнях карточек больше
   * шестидесяти, поэтому сначала показан один уровень, а «Все» — по выбору.
   */
  const activeLevel = computed(() => {
    const level = selectedLevel.value ?? levels.value[0];

    return level && levels.value.includes(level) ? level : FACILITY_FILTER_ALL;
  });

  const isLevelFilterShown = computed(() => levels.value.length > 1);

  const levelItems = computed(() => [
    ...levels.value.map((level) => ({ label: level, value: level })),
    { label: FACILITY_SETUP_LABELS.levelAll, value: FACILITY_FILTER_ALL },
  ]);

  const orderItems = computed(() => [
    { label: FACILITY_SETUP_LABELS.orderAll, value: FACILITY_FILTER_ALL },
    ...getFacilityOrderOptions(facilities),
  ]);

  const filteredFacilities = computed(() =>
    filterSpecialFacilities(facilities, {
      query: query.value,
      level:
        activeLevel.value === FACILITY_FILTER_ALL
          ? undefined
          : Number(activeLevel.value),
      order: order.value === FACILITY_FILTER_ALL ? undefined : order.value,
      withoutPrerequisite: withoutPrerequisite.value,
    }),
  );

  /**
   * Добавленные экземпляры сооружения вместе с их номерами в черновике.
   *
   * @param facility Сооружение справочника.
   * @returns Экземпляры с позициями в черновике.
   */
  function getSelections(
    facility: CatalogFacility,
  ): Array<{ index: number; selection: SpecialFacilityDraft }> {
    return draft.value.special.flatMap((selection, index) =>
      selection.facilityUrl === facility.url ? [{ index, selection }] : [],
    );
  }

  /**
   * Карточка каталога: всё, что шаблон спрашивает у сооружения, посчитано
   * один раз.
   *
   * @param facility Сооружение справочника.
   * @returns Данные карточки.
   */
  function createCard(facility: CatalogFacility) {
    const selections = getSelections(facility);
    const isSelected = selections.length > 0;
    const name = facility.name.rus;

    return {
      facility,
      selections,
      isSelected,
      details: getCatalogFacilityDetails(facility),
      // Выбор без вариантов на старте (count = 0) заполнить нельзя
      choices: getCatalogFacilityChoices(facility).filter(
        (choice) => choice.count > 0,
      ),
      countLabel:
        selections.length > 1
          ? fillTemplate(FACILITY_SETUP_LABELS.selectedTimes, {
              count: selections.length,
            })
          : '',
      isAddShown: !!facility.repeatable || !isSelected,
      canAdd: canAddSpecial(draft.value, facility, limit),
      cardClass: isSelected
        ? 'border-primary/50 bg-primary/5'
        : 'border-default',
      addLabel: fillTemplate(FACILITY_SETUP_LABELS.addNamed, { name }),
      removeLabel: fillTemplate(FACILITY_SETUP_LABELS.removeNamed, { name }),
    };
  }

  const groups = computed(() =>
    groupFacilitiesByLevel(filteredFacilities.value).map((group) => ({
      level: group.level,
      title: fillTemplate(FACILITY_SETUP_LABELS.levelGroup, {
        level: group.level,
      }),
      cards: group.facilities.map(createCard),
    })),
  );

  /**
   * Меняет строку поиска. Ищут по всему каталогу, поэтому фильтр уровня
   * снимается: иначе сооружение другого уровня «не нашлось» бы.
   *
   * @param value Строка поиска.
   */
  function search(value: string): void {
    query.value = value;

    if (value.trim()) {
      selectedLevel.value = FACILITY_FILTER_ALL;
    }
  }

  /**
   * Переключает уровень каталога.
   *
   * @param value Уровень или «все».
   */
  function selectLevel(value: string | number): void {
    selectedLevel.value = String(value);
  }

  /** Снимает все фильтры. */
  function resetFilter(): void {
    query.value = '';
    order.value = FACILITY_FILTER_ALL;
    withoutPrerequisite.value = false;
    selectedLevel.value = FACILITY_FILTER_ALL;
  }

  /**
   * Добавляет сооружение в черновик.
   *
   * @param facility Сооружение справочника.
   */
  function add(facility: CatalogFacility): void {
    draft.value = {
      ...draft.value,
      special: [
        ...draft.value.special,
        { facilityUrl: facility.url, choices: {} },
      ],
    };
  }

  /**
   * Убирает сооружение из черновика.
   *
   * @param index Позиция в черновике.
   */
  function removeAt(index: number): void {
    draft.value = {
      ...draft.value,
      special: draft.value.special.filter((_, position) => position !== index),
    };
  }

  /**
   * Убирает последний добавленный экземпляр сооружения.
   *
   * @param facility Сооружение справочника.
   */
  function remove(facility: CatalogFacility): void {
    const last = getSelections(facility).at(-1);

    if (last) {
      removeAt(last.index);
    }
  }

  /**
   * Варианты выбора одного экземпляра для селекта: одиночный выбор хранится
   * массивом из одного элемента, как и множественный.
   *
   * @param selection Экземпляр сооружения.
   * @param choiceName Название выбора.
   * @returns Выбранные варианты.
   */
  function getChoiceValue(
    selection: SpecialFacilityDraft,
    choiceName: string,
  ): Array<string> {
    return selection.choices[choiceName] ?? [];
  }

  /**
   * Запоминает выбранные варианты, не больше положенного числа.
   *
   * @param index Позиция экземпляра в черновике.
   * @param choice Выбор: название и сколько вариантов можно взять.
   * @param options Выбранные варианты.
   */
  function setChoice(
    index: number,
    choice: CatalogFacilityChoice,
    options: Array<string>,
  ): void {
    draft.value = {
      ...draft.value,
      special: draft.value.special.map((selection, position) =>
        position === index
          ? {
              ...selection,
              choices: {
                ...selection.choices,
                [choice.name]: limitChoiceOptions(options, choice.count),
              },
            }
          : selection,
      ),
    };
  }
</script>

<template>
  <div class="@container">
    <div
      class="flex flex-col gap-4 @3xl:grid @3xl:grid-cols-[14rem_1fr] @3xl:gap-6"
    >
      <!-- На широком экране места и фильтры стоят сбоку и не уезжают вместе со
        списком, на узком идут над ним -->
      <div
        class="flex flex-col gap-4 self-stretch @3xl:sticky @3xl:top-0 @3xl:self-start"
      >
        <SpecialFacilitySlots
          :selections="draft.special"
          :facilities
          :limit
          @remove="removeAt"
        />

        <div class="grid gap-3 @lg:grid-cols-2 @3xl:grid-cols-1">
          <UInput
            :id="`${idPrefix}-search`"
            :model-value="query"
            icon="tabler:search"
            :placeholder="FACILITY_SETUP_LABELS.searchPlaceholder"
            :aria-label="FACILITY_SETUP_LABELS.searchPlaceholder"
            @update:model-value="search"
          />

          <USelect
            :id="`${idPrefix}-order`"
            v-model="order"
            :items="orderItems"
            value-key="value"
            :aria-label="FACILITY_SETUP_LABELS.orderFilter"
          />

          <UFormField
            v-if="isLevelFilterShown"
            :label="FACILITY_SETUP_LABELS.levelFilter"
          >
            <UTabs
              :model-value="activeLevel"
              :items="levelItems"
              :content="false"
              :aria-label="FACILITY_SETUP_LABELS.levelFilter"
              @update:model-value="selectLevel"
            />
          </UFormField>

          <USwitch
            :id="`${idPrefix}-without-prerequisite`"
            v-model="withoutPrerequisite"
            class="self-center @lg:self-end @lg:pb-2 @3xl:pb-0"
            :label="FACILITY_SETUP_LABELS.withoutPrerequisite"
          />
        </div>
      </div>

      <div class="flex min-w-0 flex-col gap-4">
        <div
          v-if="!groups.length"
          class="flex flex-col items-center gap-3 rounded-lg border border-dashed border-default p-6"
        >
          <p class="text-sm text-muted">
            {{ FACILITY_SETUP_LABELS.nothingFound }}
          </p>

          <UButton
            icon="tabler:filter-off"
            color="neutral"
            variant="subtle"
            @click.left.exact.prevent="resetFilter"
          >
            {{ FACILITY_SETUP_LABELS.resetFilter }}
          </UButton>
        </div>

        <section
          v-for="group in groups"
          :key="group.level"
          class="flex flex-col gap-2"
        >
          <h4 class="text-sm font-medium text-muted">
            {{ group.title }}
          </h4>

          <ul class="grid gap-2 @lg:grid-cols-2">
            <li
              v-for="card in group.cards"
              :key="card.facility.url"
              class="flex flex-col gap-2 rounded-lg border p-3 transition-colors"
              :class="card.cardClass"
            >
              <div class="flex items-start gap-2">
                <div class="flex min-w-0 grow flex-col gap-0.5">
                  <span class="text-sm font-medium text-highlighted">
                    {{ card.facility.name.rus }}
                    <span
                      v-if="card.countLabel"
                      class="text-primary tabular-nums"
                    >
                      {{ card.countLabel }}
                    </span>
                  </span>

                  <span class="text-xs text-muted">{{ card.details }}</span>

                  <span
                    v-if="card.facility.prerequisite"
                    class="text-xs text-muted"
                  >
                    <span class="text-warning"
                      >{{ FACILITY_SETUP_LABELS.prerequisite }}:</span
                    >
                    {{ card.facility.prerequisite.name }}
                  </span>
                </div>

                <div class="flex shrink-0 gap-1">
                  <UButton
                    v-if="card.isSelected"
                    icon="tabler:trash"
                    color="error"
                    variant="subtle"
                    :aria-label="card.removeLabel"
                    @click.left.exact.prevent="remove(card.facility)"
                  />

                  <UButton
                    v-if="card.isAddShown"
                    icon="tabler:plus"
                    variant="subtle"
                    :disabled="!card.canAdd"
                    :aria-label="card.addLabel"
                    @click.left.exact.prevent="add(card.facility)"
                  />
                </div>
              </div>

              <template v-if="card.choices.length">
                <div
                  v-for="{ index, selection } in card.selections"
                  :key="index"
                  class="flex flex-col gap-2"
                >
                  <UFormField
                    v-for="choice in card.choices"
                    :key="choice.name"
                    :label="choice.name"
                  >
                    <USelectMenu
                      :model-value="getChoiceValue(selection, choice.name)"
                      :items="choice.items"
                      :placeholder="FACILITY_SETUP_LABELS.choicePlaceholder"
                      value-key="value"
                      multiple
                      class="w-full"
                      @update:model-value="setChoice(index, choice, $event)"
                    />
                  </UFormField>
                </div>
              </template>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>
