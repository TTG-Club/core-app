<script setup lang="ts">
  import { HIT_POINTS_MAX } from '~character-sheet/model';
  import {
    DEFAULT_ARMOR_CLASS,
    MAX_ARMOR_CLASS,
    MAX_HIT_POINTS_LABELS,
    MAX_INITIATIVE_BONUS,
    MAX_PARTICIPANT_NAME_LENGTH,
    MAX_PLAYERS,
    MIN_ARMOR_CLASS,
    MIN_INITIATIVE_BONUS,
    MIN_MAX_HIT_POINTS,
  } from '~initiative/model';

  const {
    disabled = false,
    loading = false,
    count = 0,
  } = defineProps<{
    disabled?: boolean;
    loading?: boolean;
    count?: number;
  }>();

  const emit = defineEmits<{
    add: [
      name: string,
      bonus: number,
      armorClass: number,
      maxHitPoints?: number,
    ];
  }>();

  const name = ref('');
  const bonus = ref(0);
  // У игрока нет статблока — КД задаёт мастер; дефолт совпадает с контролом КД
  // в строке участника.
  const armorClass = ref(DEFAULT_ARMOR_CLASS);
  // Максимум хитов необязателен: пустое поле — игрок без известного максимума.
  const maxHitPoints = ref<number | null>(null);

  const canSubmit = computed(() => Boolean(name.value.trim()) && !disabled);

  // Счётчик краснеет, когда лимит игроков исчерпан (форма недоступна).
  const countColorClass = computed(() =>
    disabled ? 'text-error' : 'text-muted',
  );

  function submit(): void {
    if (!canSubmit.value || loading) {
      return;
    }

    emit(
      'add',
      name.value.trim(),
      bonus.value,
      armorClass.value,
      maxHitPoints.value ?? undefined,
    );

    name.value = '';
    bonus.value = 0;
    armorClass.value = DEFAULT_ARMOR_CLASS;
    maxHitPoints.value = null;
  }
</script>

<template>
  <form
    class="flex flex-col gap-3 rounded-xl border border-default bg-muted p-4"
    @submit.prevent="submit"
  >
    <div class="flex items-center gap-2 text-sm font-semibold text-highlighted">
      <UIcon
        name="tabler:user-plus"
        class="size-5 text-primary"
      />
      Игрок

      <span
        class="ml-auto shrink-0 text-xs font-normal tabular-nums"
        :class="countColorClass"
      >
        {{ count }} / {{ MAX_PLAYERS }}
      </span>
    </div>

    <div class="flex flex-wrap items-end gap-2">
      <UFormField
        label="Имя игрока"
        class="min-w-24 flex-1"
      >
        <UInput
          v-model="name"
          placeholder="Арагорн"
          :maxlength="MAX_PARTICIPANT_NAME_LENGTH"
          :disabled
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="MAX_HIT_POINTS_LABELS.field"
        class="shrink-0"
      >
        <UInputNumber
          v-model="maxHitPoints"
          :min="MIN_MAX_HIT_POINTS"
          :max="HIT_POINTS_MAX"
          :placeholder="MAX_HIT_POINTS_LABELS.fieldPlaceholder"
          :disabled
          class="w-24"
        />
      </UFormField>

      <UFormField
        label="КД"
        class="shrink-0"
      >
        <UInputNumber
          v-model="armorClass"
          :min="MIN_ARMOR_CLASS"
          :max="MAX_ARMOR_CLASS"
          :disabled
          class="w-24"
        />
      </UFormField>

      <UFormField
        label="Бонус"
        class="shrink-0"
      >
        <UInputNumber
          v-model="bonus"
          :min="MIN_INITIATIVE_BONUS"
          :max="MAX_INITIATIVE_BONUS"
          :disabled
          class="w-24"
        />
      </UFormField>

      <!-- На узком экране кнопка не влезает в строку полей и переносится —
           там она растягивается на всю ширину, чтобы не висеть огрызком. -->
      <UButton
        type="submit"
        icon="tabler:plus"
        class="shrink-0 max-sm:grow max-sm:justify-center"
        :loading
        :disabled="!canSubmit || loading"
        aria-label="Добавить игрока"
      />
    </div>
  </form>
</template>
