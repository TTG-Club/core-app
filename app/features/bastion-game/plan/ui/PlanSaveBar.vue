<script setup lang="ts">
  import { PLAN_LABELS } from '../../model';

  /**
   * Сохранение плана: что с правками сейчас и кнопка «Сохранить». Кнопка
   * подсвечена, только когда есть что сохранять.
   */
  const { canEdit, isConnected, isSaving, isDirty } = defineProps<{
    canEdit: boolean;
    /** Есть связь с соавторами. */
    isConnected: boolean;
    isSaving: boolean;
    /** Есть несохранённые правки. */
    isDirty: boolean;
  }>();

  const emit = defineEmits<{
    save: [];
  }>();

  const state = computed(() => {
    if (!canEdit) {
      return {
        label: PLAN_LABELS.readOnly,
        hint: undefined,
        icon: 'tabler:eye',
        class: 'text-muted',
      };
    }

    if (!isConnected) {
      return {
        label: PLAN_LABELS.offline,
        hint: PLAN_LABELS.offlineHint,
        icon: 'tabler:wifi-off',
        class: 'text-warning',
      };
    }

    if (isSaving) {
      return {
        label: PLAN_LABELS.saving,
        hint: undefined,
        icon: 'tabler:loader-2',
        class: 'text-muted',
      };
    }

    return isDirty
      ? {
          label: PLAN_LABELS.unsaved,
          hint: undefined,
          icon: 'tabler:pencil',
          class: 'text-warning',
        }
      : {
          label: PLAN_LABELS.allSaved,
          hint: undefined,
          icon: 'tabler:circle-check',
          class: 'text-muted',
        };
  });

  const buttonLook = computed(() =>
    isDirty
      ? { color: 'primary' as const, variant: 'solid' as const }
      : { color: 'neutral' as const, variant: 'subtle' as const },
  );
</script>

<template>
  <div class="flex min-w-0 items-center gap-3">
    <span
      class="flex min-w-0 items-center gap-1.5 text-sm"
      :class="state.class"
      :title="state.hint"
      aria-live="polite"
    >
      <UIcon
        :key="state.icon"
        :name="state.icon"
        class="size-4 shrink-0"
      />

      {{ state.label }}
    </span>

    <UButton
      v-if="canEdit"
      icon="tabler:device-floppy"
      v-bind="buttonLook"
      class="shrink-0"
      :loading="isSaving"
      :disabled="!isDirty"
      @click.left.exact.prevent="emit('save')"
    >
      {{ PLAN_LABELS.save }}
    </UButton>
  </div>
</template>
