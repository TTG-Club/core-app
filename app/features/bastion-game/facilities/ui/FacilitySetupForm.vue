<script setup lang="ts">
  import type { FacilitySetupDraft, FacilitySetupSection } from '../../model';

  import { useFacilityCatalog } from '../../composables';
  import {
    FACILITY_SETUP_LABELS,
    FACILITY_SETUP_SECTIONS,
    FACILITY_SKELETON_COUNT,
    fitSpecialToLevel,
    getAvailableSpecialFacilities,
    getBasicFacilities,
  } from '../../model';
  import BasicFacilityPicker from './BasicFacilityPicker.vue';
  import SpecialFacilityPicker from './SpecialFacilityPicker.vue';

  /**
   * Выбор стартовых сооружений персонажа: два базовых (тесное и вместительное)
   * и специализированные по уровню. Общий для создания бастиона, где части
   * разнесены по шагам, и панели персонажа, где они показаны вместе; правила
   * повторяют проверку сервера.
   */
  const draft = defineModel<FacilitySetupDraft>({ required: true });

  const {
    characterLevel,
    limit,
    idPrefix,
    sections = FACILITY_SETUP_SECTIONS,
  } = defineProps<{
    characterLevel: number;
    /** Лимит специализированных сооружений персонажа. */
    limit: number;
    /** Префикс id полей: на странице может быть несколько форм. */
    idPrefix: string;
    /** Какие части показать; по умолчанию обе. */
    sections?: ReadonlyArray<FacilitySetupSection>;
  }>();

  const { catalog, status: catalogStatus } = useFacilityCatalog();

  const isBasicShown = computed(() => sections.includes('BASIC'));
  const isSpecialShown = computed(() => sections.includes('SPECIAL'));

  /**
   * Единственную часть на широком экране уже называет шаг над формой, а на
   * узком подписи шагов скрыты, и заголовок нужен.
   */
  const titleClass = computed(() => (sections.length === 1 ? 'sm:hidden' : ''));

  const basicFacilities = computed(() => getBasicFacilities(catalog.value));

  const specialFacilities = computed(() =>
    getAvailableSpecialFacilities(catalog.value, characterLevel),
  );

  const isCatalogLoading = computed(
    () => catalogStatus.value === 'pending' || catalogStatus.value === 'idle',
  );

  // Уровень понизили после выбора: лишнее и недоступное убирается, иначе
  // сервер отверг бы запрос. Проверка и при показе формы: в окне создания
  // уровень меняют на другом шаге, когда её на экране нет. Пока справочник не
  // загружен, сверять не с чем.
  watch(
    [() => characterLevel, () => limit, catalogStatus],
    () => {
      if (catalogStatus.value !== 'success') {
        return;
      }

      const fitted = fitSpecialToLevel(
        draft.value,
        specialFacilities.value,
        limit,
      );

      if (fitted.length !== draft.value.special.length) {
        draft.value = { ...draft.value, special: fitted };
      }
    },
    { immediate: true },
  );
</script>

<template>
  <div
    v-if="isCatalogLoading"
    class="flex flex-col gap-3"
  >
    <USkeleton
      v-for="index in FACILITY_SKELETON_COUNT"
      :key="index"
      class="h-16"
    />
  </div>

  <p
    v-else-if="catalogStatus === 'error'"
    class="text-sm text-error"
  >
    {{ FACILITY_SETUP_LABELS.catalogError }}
  </p>

  <div
    v-else
    class="flex flex-col gap-8"
  >
    <section
      v-if="isBasicShown"
      class="flex flex-col gap-3"
    >
      <div class="flex flex-col gap-1">
        <h3
          class="text-base font-semibold text-highlighted"
          :class="titleClass"
        >
          {{ FACILITY_SETUP_LABELS.basicTitle }}
        </h3>

        <p class="text-sm text-muted">
          {{ FACILITY_SETUP_LABELS.basicHint }}
        </p>
      </div>

      <BasicFacilityPicker
        v-model="draft"
        :facilities="basicFacilities"
        :id-prefix
      />
    </section>

    <section
      v-if="isSpecialShown"
      class="flex flex-col gap-3"
    >
      <h3
        class="text-base font-semibold text-highlighted"
        :class="titleClass"
      >
        {{ FACILITY_SETUP_LABELS.specialTitle }}
      </h3>

      <p
        v-if="!limit"
        class="text-sm text-muted"
      >
        {{ FACILITY_SETUP_LABELS.specialNone }}
      </p>

      <SpecialFacilityPicker
        v-else
        v-model="draft"
        :facilities="specialFacilities"
        :limit
        :id-prefix
      />
    </section>
  </div>
</template>
