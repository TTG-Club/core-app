<script setup lang="ts">
  import type {
    ActiveEffect,
    EffectFormLayout,
    EffectSave,
    EffectSuccessOutcome,
  } from '../../model';

  import { InfoTooltip } from '~ui/tooltip';

  import {
    ACTIVE_EFFECT_FORM_LABELS,
    buildSuccessOutcomeOptions,
    DEFAULT_SAVE_FAIL_BY,
    EFFECT_ACTION_SAVE_SUCCESS_TITLES,
    EFFECT_SAVE_STEP_LABELS,
    EFFECT_SAVE_UNAVAILABLE_HINTS,
    MAX_SAVE_FAIL_BY,
    MIN_SAVE_FAIL_BY,
    NO_DC_SKILL,
    readEffectSuccessOutcome,
    SAVE_DC_SKILL_ITEMS,
    writeEffectSaveEnabled,
    writeEffectSuccessOutcome,
  } from '../../model';
  import EffectSaveFields from './EffectSaveFields.vue';

  /**
   * Шаг «Спасбросок»: нужен ли спасбросок, какой и что даёт успех. Там, где
   * спасброска быть не может, шаг объясняет, как его получить.
   */
  const { layout, applierSaveDc = undefined } = defineProps<{
    /** Раскладка формы. */
    layout: EffectFormLayout;
    /** Сл источника для «Авто», если форма её знает. */
    applierSaveDc?: number;
  }>();

  const effect = defineModel<ActiveEffect>('effect', { required: true });

  /** Заголовок выбора «при успехе» спасброска заклинания или действия. */
  const actionSaveSuccessTitle = computed(
    () => EFFECT_ACTION_SAVE_SUCCESS_TITLES[layout.context],
  );

  /**
   * Эффект на цели заклинания или действия: у них свой спасбросок, и
   * спасбросок эффекта — дополнительный.
   */
  const isActionTarget = computed(
    () =>
      layout.delivery === 'target'
      && actionSaveSuccessTitle.value !== undefined,
  );

  const toggleLabel = computed(() => {
    if (isActionTarget.value) {
      return EFFECT_SAVE_STEP_LABELS.ownToggle;
    }

    // У зоны и ауры бросает не цель атаки, а вошедший или вышедший
    return layout.showTrigger
      ? EFFECT_SAVE_STEP_LABELS.areaToggle
      : EFFECT_SAVE_STEP_LABELS.toggle;
  });

  const toggleHint = computed(() =>
    isActionTarget.value
      ? EFFECT_SAVE_STEP_LABELS.ownToggleHint
      : EFFECT_SAVE_STEP_LABELS.toggleHint,
  );

  const successTitle = computed(() =>
    layout.successOutcomeForActionSave
      ? (actionSaveSuccessTitle.value ?? EFFECT_SAVE_STEP_LABELS.successTitle)
      : EFFECT_SAVE_STEP_LABELS.successTitle,
  );

  const successOptions = computed(() => buildSuccessOutcomeOptions(layout));

  /** Выбирать есть из чего: единственный вариант «ничего» не показывается. */
  const showSuccessChoice = computed(() => successOptions.value.length > 1);

  const unavailableHint = computed(() =>
    layout.saveUnavailableReason
      ? EFFECT_SAVE_UNAVAILABLE_HINTS[layout.saveUnavailableReason]
      : '',
  );

  const hasSave = computed({
    get: () => effect.value.applySave !== undefined,
    set: (enabled: boolean) => {
      effect.value = writeEffectSaveEnabled(effect.value, enabled, layout);
    },
  });

  /**
   * Заменяет спасбросок эффекта.
   *
   * @param nextSave спасбросок с изменёнными характеристикой или Сл.
   */
  function updateSave(nextSave: EffectSave): void {
    effect.value = { ...effect.value, applySave: nextSave };
  }

  /**
   * Меняет отдельные поля спасброска эффекта.
   *
   * @param changes изменённые поля.
   */
  function patchSave(changes: Partial<EffectSave>): void {
    const { applySave } = effect.value;

    if (applySave) {
      updateSave({ ...applySave, ...changes });
    }
  }

  // Сл — итог проверки навыка применившего: «обычная Сл» в данных не пишется
  const saveDcSkill = computed({
    get: () => effect.value.applySave?.dcSkill ?? NO_DC_SKILL,
    set: (skillKey: string) =>
      patchSave({ dcSkill: skillKey === NO_DC_SKILL ? undefined : skillKey }),
  });

  // Галочка пишется только включённой: `allowWilling: true`
  const allowWilling = computed({
    get: () => effect.value.applySave?.allowWilling === true,
    set: (enabled: boolean) =>
      patchSave({ allowWilling: enabled ? true : undefined }),
  });

  /** Общий бросок бывает только у эффектов одной атаки или действия. */
  const canShareSave = computed(() => layout.delivery === 'target');

  const sharedSave = computed({
    get: () => effect.value.applySave?.shared === true,
    set: (enabled: boolean) =>
      patchSave({ shared: enabled ? true : undefined }),
  });

  const hasFailThreshold = computed({
    get: () => effect.value.applySave?.failBy !== undefined,
    set: (enabled: boolean) =>
      patchSave({ failBy: enabled ? DEFAULT_SAVE_FAIL_BY : undefined }),
  });

  // Очищенное поле числа отдаёт `undefined`: порога тогда нет
  const failBy = computed({
    get: () => effect.value.applySave?.failBy,
    set: (margin: number | null | undefined) =>
      patchSave({ failBy: margin ?? undefined }),
  });

  const successOutcome = computed({
    get: () => readEffectSuccessOutcome(effect.value),
    set: (outcome: EffectSuccessOutcome) => {
      effect.value = writeEffectSuccessOutcome(effect.value, outcome);
    },
  });
</script>

<template>
  <template v-if="layout.showSave">
    <USwitch
      v-model="hasSave"
      :label="toggleLabel"
      :description="toggleHint"
    />

    <template v-if="effect.applySave">
      <div class="flex flex-wrap items-end gap-3">
        <EffectSaveFields
          :save="effect.applySave"
          :layout="layout"
          :applier-save-dc="applierSaveDc"
          :ability-label="ACTIVE_EFFECT_FORM_LABELS.ability"
          :save-dc-label="ACTIVE_EFFECT_FORM_LABELS.saveDc"
          :alt-abilities-label="EFFECT_SAVE_STEP_LABELS.altAbilities"
          @update:save="updateSave"
        />

        <!-- Проверку бросает применивший — она есть только у применения -->
        <UFormField
          v-if="layout.useActivated"
          class="w-full sm:w-64"
        >
          <template #label>
            <InfoTooltip
              :text="EFFECT_SAVE_STEP_LABELS.dcSkillHint"
              icon="tabler:info-circle-filled"
            >
              <span>{{ EFFECT_SAVE_STEP_LABELS.dcSkill }}</span>
            </InfoTooltip>
          </template>

          <USelect
            v-model="saveDcSkill"
            :items="SAVE_DC_SKILL_ITEMS"
            value-key="value"
            size="sm"
            class="w-full"
          />
        </UFormField>

        <USwitch
          v-model="allowWilling"
          class="mb-2"
          :label="EFFECT_SAVE_STEP_LABELS.allowWilling"
          :description="EFFECT_SAVE_STEP_LABELS.allowWillingHint"
        />
      </div>

      <USwitch
        v-if="canShareSave"
        v-model="sharedSave"
        :label="EFFECT_SAVE_STEP_LABELS.shared"
        :description="EFFECT_SAVE_STEP_LABELS.sharedHint"
      />

      <USwitch
        v-model="hasFailThreshold"
        :label="EFFECT_SAVE_STEP_LABELS.failBy"
        :description="EFFECT_SAVE_STEP_LABELS.failByHint"
      />

      <UFormField
        v-if="hasFailThreshold"
        :label="EFFECT_SAVE_STEP_LABELS.failByValue"
        class="w-full sm:w-64"
      >
        <UInputNumber
          v-model="failBy"
          :min="MIN_SAVE_FAIL_BY"
          :max="MAX_SAVE_FAIL_BY"
          size="sm"
          class="w-full"
        />
      </UFormField>
    </template>
  </template>

  <p
    v-else-if="unavailableHint"
    class="text-xs text-muted"
  >
    {{ unavailableHint }}
  </p>

  <div
    v-if="showSuccessChoice"
    class="flex flex-col gap-1.5"
  >
    <span class="text-xs font-medium text-muted">
      {{ successTitle }}
    </span>

    <URadioGroup
      v-model="successOutcome"
      :items="successOptions"
      value-key="value"
      variant="card"
      size="sm"
      :ui="{ fieldset: 'grid grid-cols-1 gap-2 sm:grid-cols-2' }"
    />
  </div>
</template>
