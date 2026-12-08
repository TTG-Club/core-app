<script setup lang="ts">
  import type { EffectTrigger, EffectTriggerVariant } from '../../model';

  import {
    addTriggerVariant,
    EFFECT_TRIGGER_VARIANT_LABELS,
    explainTriggerVariantsIssue,
    MAX_TRIGGER_VARIANTS,
    moveTriggerVariant,
    removeTriggerVariant,
    replaceTriggerVariant,
    TRIGGER_VARIANT_ERRORS,
    VARIANT_UNSUPPORTED_TRIGGER_EVENTS,
  } from '../../model';
  import EffectTriggerConditionPicker from './EffectTriggerConditionPicker.vue';

  /**
   * Раздел «Варианты на выбор» строки срабатывания: список вариантов —
   * добавить, переименовать, переставить, убрать, выбрать, какой правится.
   * Спасбросок, действия и цену выбранного варианта правят обычные поля строки
   * (`EffectTriggerRow`): вариант исполняется как обычное срабатывание. Что с
   * чем несовместимо, решает модель (`explainTriggerVariantsIssue`).
   *
   * Зеркало: dnd5-test-migrate/src/client/ui/effect/form/EffectTriggerVariantsSection.vue
   */
  const { knownTags } = defineProps<{
    /** Отметки, которые ставят срабатывания эффекта. */
    knownTags: readonly string[];
  }>();

  /** Срабатывание: раздел заменяет его целиком при каждой правке. */
  const trigger = defineModel<EffectTrigger>('trigger', { required: true });

  /** Номер варианта, который правят поля строки. */
  const selected = defineModel<number>('selected', { required: true });

  const variants = computed(() => trigger.value.variants ?? []);

  /** На событии без вопроса владельцу варианты не работают. */
  const eventForbidsVariants = computed(() =>
    VARIANT_UNSUPPORTED_TRIGGER_EVENTS.includes(trigger.value.event),
  );

  const canAdd = computed(
    () =>
      !eventForbidsVariants.value
      && variants.value.length < MAX_TRIGGER_VARIANTS,
  );

  /** Помеха записи — текстом модели; у срабатывания без вариантов её нет. */
  const issue = computed(() =>
    variants.value.length > 0
      ? explainTriggerVariantsIssue(trigger.value)
      : null,
  );

  /** Правимый вариант. */
  const activeVariant = computed(() => variants.value.at(selected.value));

  /** Добавляет вариант и сразу открывает его для правки. */
  function addVariant(): void {
    const next = addTriggerVariant(trigger.value);

    trigger.value = next;
    selected.value = (next.variants?.length ?? 1) - 1;
  }

  /**
   * Убирает вариант.
   *
   * @param index номер варианта.
   */
  function removeVariant(index: number): void {
    trigger.value = removeTriggerVariant(trigger.value, index);

    // Убран вариант выше правимого — правимый сдвинулся на место вверх
    const shiftedSelected =
      index < selected.value ? selected.value - 1 : selected.value;

    selected.value = Math.max(
      0,
      Math.min(shiftedSelected, variants.value.length - 1),
    );
  }

  /**
   * Переставляет вариант на соседнее место; правится он же.
   *
   * @param index номер варианта.
   * @param offset куда: -1 — выше, 1 — ниже.
   */
  function moveVariant(index: number, offset: -1 | 1): void {
    trigger.value = moveTriggerVariant(trigger.value, index, offset);

    if (selected.value === index) {
      selected.value = index + offset;
    }
  }

  /**
   * Меняет вариант.
   *
   * @param index номер варианта.
   * @param patch изменённые поля.
   */
  function updateVariant(
    index: number,
    patch: Partial<EffectTriggerVariant>,
  ): void {
    const variant = variants.value[index];

    if (variant) {
      trigger.value = replaceTriggerVariant(trigger.value, index, {
        ...variant,
        ...patch,
      });
    }
  }

  /**
   * Переименовывает вариант.
   *
   * @param index номер варианта.
   * @param label подпись.
   */
  function renameVariant(index: number, label: string | number): void {
    updateVariant(index, { label: String(label) });
  }

  /**
   * Открывает вариант для правки.
   *
   * @param index номер варианта.
   */
  function selectVariant(index: number): void {
    selected.value = index;
  }

  /**
   * Оформление кнопки выбора варианта: правимый выделен.
   *
   * @param index номер варианта.
   * @returns вариант оформления кнопки.
   */
  function getSelectVariantStyle(index: number): 'solid' | 'outline' {
    return index === selected.value ? 'solid' : 'outline';
  }

  /**
   * Подпись кнопки выбора варианта.
   *
   * @param index номер варианта.
   * @returns подпись.
   */
  function getSelectVariantLabel(index: number): string {
    return index === selected.value
      ? EFFECT_TRIGGER_VARIANT_LABELS.editing
      : EFFECT_TRIGGER_VARIANT_LABELS.edit;
  }

  /** Пояснение раздела: почему вариантов нет, как они работают либо что их нет. */
  const introText = computed(() => {
    if (eventForbidsVariants.value) {
      return TRIGGER_VARIANT_ERRORS.event;
    }

    return variants.value.length > 0
      ? EFFECT_TRIGGER_VARIANT_LABELS.hint
      : EFFECT_TRIGGER_VARIANT_LABELS.empty;
  });

  /** Заголовок условия: чьё оно. */
  const conditionTitle = computed(
    () =>
      `${EFFECT_TRIGGER_VARIANT_LABELS.condition}${EFFECT_TRIGGER_VARIANT_LABELS.titleJoiner}«${activeVariant.value?.label ?? ''}»`,
  );

  /** Своё условие правимого варианта. */
  const variantCondition = computed({
    get: () => activeVariant.value?.condition,
    set: (nextCondition: string | undefined) =>
      updateVariant(selected.value, {
        condition: nextCondition?.trim() || undefined,
      }),
  });
</script>

<template>
  <div class="flex flex-col gap-2 rounded-md border border-default/60 p-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="flex items-center gap-1 text-xs font-medium text-default">
        <UIcon :name="EFFECT_TRIGGER_VARIANT_LABELS.icon" />
        {{ EFFECT_TRIGGER_VARIANT_LABELS.title }}
      </span>

      <UButton
        v-if="canAdd"
        color="primary"
        variant="soft"
        size="xs"
        icon="tabler:plus"
        :label="EFFECT_TRIGGER_VARIANT_LABELS.add"
        @click.left.exact.prevent="addVariant"
      />
    </div>

    <p class="text-xs text-muted">
      {{ introText }}
    </p>

    <div
      v-for="(variant, index) in variants"
      :key="variant.id"
      class="flex flex-wrap items-end gap-2"
    >
      <UFormField
        :label="EFFECT_TRIGGER_VARIANT_LABELS.label"
        class="w-full sm:w-56"
      >
        <UInput
          :model-value="variant.label"
          size="sm"
          class="w-full"
          @update:model-value="renameVariant(index, $event)"
        />
      </UFormField>

      <UButton
        color="primary"
        :variant="getSelectVariantStyle(index)"
        size="sm"
        icon="tabler:pencil"
        :label="getSelectVariantLabel(index)"
        @click.left.exact.prevent="selectVariant(index)"
      />

      <UButton
        color="neutral"
        variant="ghost"
        size="sm"
        icon="tabler:arrow-up"
        :disabled="index === 0"
        :title="EFFECT_TRIGGER_VARIANT_LABELS.moveUp"
        :aria-label="EFFECT_TRIGGER_VARIANT_LABELS.moveUp"
        @click.left.exact.prevent="moveVariant(index, -1)"
      />

      <UButton
        color="neutral"
        variant="ghost"
        size="sm"
        icon="tabler:arrow-down"
        :disabled="index === variants.length - 1"
        :title="EFFECT_TRIGGER_VARIANT_LABELS.moveDown"
        :aria-label="EFFECT_TRIGGER_VARIANT_LABELS.moveDown"
        @click.left.exact.prevent="moveVariant(index, 1)"
      />

      <UButton
        color="error"
        variant="ghost"
        size="sm"
        icon="tabler:x"
        :title="EFFECT_TRIGGER_VARIANT_LABELS.remove"
        :aria-label="EFFECT_TRIGGER_VARIANT_LABELS.remove"
        @click.left.exact.prevent="removeVariant(index)"
      />
    </div>

    <template v-if="activeVariant">
      <EffectTriggerConditionPicker
        v-model:condition="variantCondition"
        :event="trigger.event"
        :known-tags="knownTags"
        :title="conditionTitle"
        :empty-text="EFFECT_TRIGGER_VARIANT_LABELS.conditionEmpty"
      />

      <p class="text-xs text-muted">
        {{ EFFECT_TRIGGER_VARIANT_LABELS.ownFieldsHint }}
      </p>
    </template>

    <p
      v-if="issue"
      class="text-sm text-error"
    >
      {{ issue }}
    </p>
  </div>
</template>
