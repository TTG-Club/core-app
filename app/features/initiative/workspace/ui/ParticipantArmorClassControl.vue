<script setup lang="ts">
  import type { ArmorClassModifier } from '~initiative/model';

  import { clamp } from 'es-toolkit';

  import {
    DEFAULT_ARMOR_CLASS,
    formatArmorClassBreakdown,
    getArmorClassToneClass,
    MAX_ARMOR_CLASS,
    MIN_ARMOR_CLASS,
    sumArmorClassModifiers,
  } from '~initiative/model';

  import ParticipantStatTile from './ParticipantStatTile.vue';

  const {
    current = undefined,
    modifiers = [],
    disabled = false,
  } = defineProps<{
    /** КД игрока (нет записи — не задан, в плитке прочерк). */
    current?: number;
    /** Временные поправки КД от наложенных эффектов: в плитке итог с ними. */
    modifiers?: Array<ArmorClassModifier>;
    disabled?: boolean;
  }>();

  const emit = defineEmits<{
    change: [value: number];
  }>();

  const isOpen = ref(false);

  const bonus = computed(() => sumArmorClassModifiers(modifiers));

  const toneClass = computed(() => getArmorClassToneClass(bonus.value));

  const display = computed(() =>
    current !== undefined ? String(current + bonus.value) : '—',
  );

  // В попапе правится КД без эффектов, поэтому под полем — во что он
  // превращается с наложенными эффектами.
  const breakdown = computed(() =>
    current !== undefined && bonus.value !== 0
      ? formatArmorClassBreakdown(current, modifiers)
      : '',
  );

  const draft = ref<number | null>(DEFAULT_ARMOR_CLASS);

  // Черновик следует за актуальным значением при каждом открытии попапа.
  watch(
    () => isOpen.value,
    (open) => {
      if (open) {
        draft.value = current ?? DEFAULT_ARMOR_CLASS;
      }
    },
  );

  /** Применяет КД из черновика; пустое поле закрывает попап без изменений. */
  function applyDraft(): void {
    isOpen.value = false;

    if (typeof draft.value !== 'number') {
      return;
    }

    const clamped = clamp(draft.value, MIN_ARMOR_CLASS, MAX_ARMOR_CLASS);

    if (clamped !== current) {
      emit('change', clamped);
    }
  }
</script>

<template>
  <UPopover
    v-model:open="isOpen"
    class="w-full"
  >
    <!-- Триггер — плитка КД: клик открывает попап ввода значения. -->
    <button
      type="button"
      class="w-full cursor-pointer rounded-lg transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
      :disabled
      aria-label="Изменить КД"
    >
      <ParticipantStatTile
        label="КД"
        class="w-full transition-colors hover:border-accented"
      >
        <span :class="toneClass">{{ display }}</span>
      </ParticipantStatTile>
    </button>

    <template #content>
      <div class="flex w-56 flex-col gap-1 p-3">
        <div class="flex items-center gap-2">
          <UInputNumber
            v-model="draft"
            :min="MIN_ARMOR_CLASS"
            :max="MAX_ARMOR_CLASS"
            class="flex-1"
            aria-label="КД игрока"
            @keydown.enter.prevent="applyDraft"
          />

          <UButton
            color="neutral"
            variant="subtle"
            @click.left.exact.prevent="applyDraft"
          >
            ОК
          </UButton>
        </div>

        <span
          v-if="breakdown"
          class="text-xs text-dimmed"
        >
          Без эффектов. С ними: {{ breakdown }}
        </span>
      </div>
    </template>
  </UPopover>
</template>
