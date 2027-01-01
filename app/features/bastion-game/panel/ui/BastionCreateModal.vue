<script setup lang="ts">
  import type { StepperItem } from '@nuxt/ui';

  import type {
    BastionCreateStep,
    CreatePlayerBastionRequest,
    FacilitySetupDraft,
    FacilitySetupSection,
  } from '../../model';

  import { fillTemplate } from '~bastions/model';
  import { UiModalActions } from '~ui/modal-actions';

  import { FacilitySetupForm } from '../../facilities';
  import {
    BASTION_CREATE_STEP_ICONS,
    BASTION_CREATE_STEP_LABELS,
    BASTION_CREATE_STEPS,
    BASTION_FORM_LABELS,
    BASTION_NAME_MAX_LENGTH,
    BASTION_START_LEVEL,
    CHARACTER_LEVEL_MAX,
    CHARACTER_LEVEL_MIN,
    createEmptySetupDraft,
    FACILITY_SETUP_LABELS,
    getBastionLevelHint,
    getSpecialFacilityLimit,
    isBasicChosen,
    isBastionNameValid,
    NEW_BASTION_VERSION,
    toSetupRequest,
  } from '../../model';

  /**
   * Создание своего бастиона по шагам: название с персонажем владельца,
   * базовые сооружения, специализированные. Бастион начинает действовать
   * сразу, поэтому без двух базовых сооружений создать его нельзя.
   */
  const isOpen = defineModel<boolean>('open', { required: true });

  const { loading = false } = defineProps<{
    loading?: boolean;
  }>();

  const emit = defineEmits<{
    submit: [request: CreatePlayerBastionRequest];
  }>();

  const name = ref('');
  const characterName = ref('');
  const characterLevel = ref(BASTION_START_LEVEL);
  const draft = ref<FacilitySetupDraft>(createEmptySetupDraft());
  const step = ref<BastionCreateStep>('CHARACTER');

  const specialLimit = computed(() =>
    getSpecialFacilityLimit(characterLevel.value),
  );

  const isNameValid = computed(() => isBastionNameValid(name.value));

  /** Ошибка поля названия: только когда что-то введено, но не подходит. */
  const nameError = computed(() =>
    name.value && !isNameValid.value
      ? BASTION_FORM_LABELS.nameRequired
      : undefined,
  );

  /**
   * Что даёт уровень: сколько специализированных сооружений положено, а ниже
   * 5 уровня — что бастиона по правилам ещё нет.
   */
  const levelHint = computed(
    () =>
      getBastionLevelHint(characterLevel.value)
      ?? fillTemplate(BASTION_FORM_LABELS.specialLimit, {
        limit: specialLimit.value,
      }),
  );

  /** Можно ли открыть шаг: все обязательные поля до него заполнены. */
  const reachableSteps = computed<Record<BastionCreateStep, boolean>>(() => {
    const isBasicReachable = isNameValid.value;

    return {
      CHARACTER: true,
      BASIC: isBasicReachable,
      SPECIAL:
        isBasicReachable
        && isBasicChosen(draft.value)
        && specialLimit.value > 0,
    };
  });

  const stepItems = computed(() =>
    BASTION_CREATE_STEPS.map(
      (value) =>
        ({
          value,
          title: BASTION_CREATE_STEP_LABELS[value],
          icon: BASTION_CREATE_STEP_ICONS[value],
          disabled: loading || !reachableSteps.value[value],
        }) satisfies StepperItem,
    ),
  );

  /** Части формы сооружений на текущем шаге; на первом шаге их нет. */
  const facilitySections = computed<Array<FacilitySetupSection>>(() =>
    step.value === 'CHARACTER' ? [] : [step.value],
  );

  const previousStep = computed(
    () => BASTION_CREATE_STEPS[BASTION_CREATE_STEPS.indexOf(step.value) - 1],
  );

  /** Следующий шаг; ниже 5 уровня выбирать специализированные не из чего. */
  const nextStep = computed(() => {
    const next =
      BASTION_CREATE_STEPS[BASTION_CREATE_STEPS.indexOf(step.value) + 1];

    return next === 'SPECIAL' && !specialLimit.value ? undefined : next;
  });

  const isForwardAllowed = computed(() =>
    nextStep.value
      ? reachableSteps.value[nextStep.value]
      : isNameValid.value && isBasicChosen(draft.value),
  );

  const cancelLabel = computed(() =>
    previousStep.value ? BASTION_FORM_LABELS.back : BASTION_FORM_LABELS.cancel,
  );

  const submitLabel = computed(() =>
    nextStep.value ? BASTION_FORM_LABELS.next : BASTION_FORM_LABELS.create,
  );

  const submitIcon = computed(() =>
    nextStep.value ? undefined : 'tabler:check',
  );

  /** Сколько сооружений выбрано: на шаге каталога видно при любой прокрутке. */
  const counterText = computed(() =>
    step.value === 'SPECIAL'
      ? fillTemplate(FACILITY_SETUP_LABELS.specialCounter, {
          count: draft.value.special.length,
          limit: specialLimit.value,
        })
      : undefined,
  );

  // Каталог занимает постоянную высоту: иначе окно прыгало бы на каждую букву
  // поиска.
  const contentClass = computed(() =>
    step.value === 'SPECIAL' ? 'basis-[70dvh]' : '',
  );

  // При каждом открытии форма пустая.
  watch(isOpen, (opened) => {
    if (!opened) {
      return;
    }

    name.value = '';
    characterName.value = '';
    characterLevel.value = BASTION_START_LEVEL;
    draft.value = createEmptySetupDraft();
    step.value = 'CHARACTER';
  });

  /** Возвращает на шаг назад, а с первого шага закрывает окно. */
  function goBack(): void {
    if (previousStep.value) {
      step.value = previousStep.value;

      return;
    }

    isOpen.value = false;
  }

  /** Ведёт на следующий шаг, а с последнего отдаёт бастион родителю. */
  function goForward(): void {
    if (!isForwardAllowed.value) {
      return;
    }

    if (nextStep.value) {
      step.value = nextStep.value;

      return;
    }

    const { basic, special } = toSetupRequest(draft.value, NEW_BASTION_VERSION);

    emit('submit', {
      name: name.value.trim(),
      characterName: characterName.value.trim(),
      characterLevel: characterLevel.value,
      basic,
      special,
    });
  }
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="BASTION_FORM_LABELS.createTitle"
    :ui="{
      content: 'sm:max-w-4xl',
      body: 'flex flex-col overflow-hidden p-0 sm:p-0',
    }"
  >
    <template #body>
      <UStepper
        v-model="step"
        :items="stepItems"
        :linear="false"
        size="sm"
        class="shrink-0 border-b border-default px-4 py-3 sm:px-6"
        :ui="{ wrapper: 'hidden sm:block' }"
      />

      <!-- Ключ по шагу: новый шаг всегда открывается с начала, а не с места,
        до которого прокрутили предыдущий -->
      <div
        :key="step"
        class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"
        :class="contentClass"
      >
        <div
          v-if="step === 'CHARACTER'"
          class="flex flex-col gap-5"
        >
          <UFormField
            :label="BASTION_FORM_LABELS.name"
            :error="nameError"
          >
            <UInput
              id="new-bastion-name"
              v-model="name"
              :maxlength="BASTION_NAME_MAX_LENGTH"
              :placeholder="BASTION_FORM_LABELS.namePlaceholder"
              class="w-full"
            />
          </UFormField>

          <div class="flex flex-col gap-3">
            <div class="flex flex-col">
              <span class="text-sm font-medium text-highlighted">
                {{ BASTION_FORM_LABELS.owner }}
              </span>

              <span class="text-xs text-muted">
                {{ BASTION_FORM_LABELS.ownerHint }}
              </span>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <UFormField
                class="sm:col-span-2"
                :label="BASTION_FORM_LABELS.characterName"
              >
                <UInput
                  id="new-bastion-character"
                  v-model="characterName"
                  :placeholder="BASTION_FORM_LABELS.characterNamePlaceholder"
                  class="w-full"
                />
              </UFormField>

              <UFormField
                :label="BASTION_FORM_LABELS.characterLevel"
                :help="levelHint"
              >
                <UInputNumber
                  id="new-bastion-level"
                  v-model="characterLevel"
                  :min="CHARACTER_LEVEL_MIN"
                  :max="CHARACTER_LEVEL_MAX"
                  class="w-full"
                />
              </UFormField>
            </div>
          </div>
        </div>

        <FacilitySetupForm
          v-else
          v-model="draft"
          :sections="facilitySections"
          :character-level="characterLevel"
          :limit="specialLimit"
          id-prefix="new-bastion-facility"
        />
      </div>
    </template>

    <template #footer>
      <!-- На широком экране счётчик стоит рядом со списком -->
      <span
        v-if="counterText"
        class="shrink-0 text-sm text-muted tabular-nums lg:hidden"
      >
        {{ counterText }}
      </span>

      <UiModalActions
        :cancel-label
        :submit-label
        :submit-icon
        :loading
        :disabled="!isForwardAllowed"
        @cancel="goBack"
        @submit="goForward"
      />
    </template>
  </UModal>
</template>
