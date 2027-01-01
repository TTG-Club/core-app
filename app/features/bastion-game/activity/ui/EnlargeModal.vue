<script setup lang="ts">
  import type {
    EnlargementTerms,
    PlayerBastion,
    PlayerBastionFacility,
  } from '../../model';

  import { fillTemplate } from '~bastions/model';
  import { UiModalActions } from '~ui/modal-actions';

  import { useBastionAction } from '../../composables';
  import {
    ACTIVITY_LABELS,
    enlargeFacility,
    fetchEnlargementTerms,
    getEnlargementDurationText,
    SPACE_LABELS,
  } from '../../model';

  /**
   * Подтверждение расширения: до какого пространства, за сколько и сколько
   * останется в казне. Цена списывается сразу, поэтому без неё согласиться
   * нельзя.
   */
  const isOpen = defineModel<boolean>('open', { required: true });

  const { bastion, facility } = defineProps<{
    bastion: PlayerBastion;
    facility: PlayerBastionFacility;
  }>();

  const emit = defineEmits<{
    updated: [bastion: PlayerBastion];
  }>();

  const { isRunning, run } = useBastionAction();

  const terms = ref<EnlargementTerms>();
  const isLoading = ref(false);

  const title = computed(() =>
    fillTemplate(ACTIVITY_LABELS.enlargeTitle, { name: facility.name }),
  );

  /** Сколько останется в казне; меньше нуля — денег не хватает. */
  const rest = computed(() =>
    terms.value ? bastion.treasuryGp - terms.value.cost : 0,
  );

  const shortageText = computed(() =>
    rest.value < 0
      ? fillTemplate(ACTIVITY_LABELS.enlargeShortage, { shortage: -rest.value })
      : undefined,
  );

  /** Остаток казны, а когда денег не хватает — сколько в ней сейчас. */
  const treasuryRow = computed(() =>
    rest.value < 0
      ? {
          label: ACTIVITY_LABELS.enlargeTreasuryNow,
          value: `${bastion.treasuryGp} ${ACTIVITY_LABELS.gold}`,
        }
      : {
          label: ACTIVITY_LABELS.enlargeTreasury,
          value: `${rest.value} ${ACTIVITY_LABELS.gold}`,
        },
  );

  const rows = computed(() => {
    if (!terms.value) {
      return [];
    }

    const { space, cost, days } = terms.value;

    return [
      {
        label: ACTIVITY_LABELS.enlargeSpace,
        value: fillTemplate(ACTIVITY_LABELS.enlargeSpaceTerms, {
          from: facility.space.name,
          to: SPACE_LABELS[space],
        }),
      },
      {
        label: ACTIVITY_LABELS.enlargeCost,
        value: cost ? `${cost} ${ACTIVITY_LABELS.gold}` : ACTIVITY_LABELS.free,
      },
      {
        label: ACTIVITY_LABELS.enlargeDuration,
        value: getEnlargementDurationText(days),
      },
      treasuryRow.value,
    ];
  });

  const isSubmitDisabled = computed(
    () => isLoading.value || !terms.value || rest.value < 0,
  );

  /** Загружает условия; при сбое остаётся пусто, и окно предлагает повторить. */
  async function load(): Promise<void> {
    const facilityId = facility.id;

    terms.value = undefined;
    isLoading.value = true;

    const loaded = await fetchEnlargementTerms(facility).catch(() => undefined);

    // Пока шёл ответ, окно могли открыть для другого сооружения.
    if (facility.id === facilityId) {
      terms.value = loaded;
      isLoading.value = false;
    }
  }

  // Окно монтируется уже открытым — по выбору сооружения, поэтому первое
  // открытие ловится сразу.
  watch(
    [isOpen, () => facility.id],
    ([opened]) => {
      if (opened) {
        void load();
      }
    },
    { immediate: true },
  );

  /** Начинает расширение. */
  async function submit(): Promise<void> {
    if (isSubmitDisabled.value) {
      return;
    }

    const updated = await run(
      () => enlargeFacility(bastion.id, facility.id),
      ACTIVITY_LABELS.enlargeDone,
    );

    if (updated) {
      emit('updated', updated);
      isOpen.value = false;
    }
  }
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title
    :description="ACTIVITY_LABELS.enlargeHint"
  >
    <template #body>
      <USkeleton
        v-if="isLoading"
        class="h-28"
      />

      <div
        v-else-if="!terms"
        class="flex flex-col items-start gap-3"
      >
        <p class="text-sm text-error">
          {{ ACTIVITY_LABELS.enlargeLoadError }}
        </p>

        <UButton
          icon="tabler:reload"
          color="neutral"
          variant="subtle"
          @click.left.exact.prevent="load"
        >
          {{ ACTIVITY_LABELS.enlargeRetry }}
        </UButton>
      </div>

      <div
        v-else
        class="flex flex-col gap-3"
      >
        <dl class="flex flex-col gap-2 text-sm">
          <div
            v-for="row in rows"
            :key="row.label"
            class="flex flex-wrap justify-between gap-x-4"
          >
            <dt class="text-muted">{{ row.label }}</dt>

            <dd class="font-medium text-highlighted tabular-nums">
              {{ row.value }}
            </dd>
          </div>
        </dl>

        <p
          v-if="shortageText"
          class="text-sm text-error"
        >
          {{ shortageText }}
        </p>
      </div>
    </template>

    <template #footer>
      <UiModalActions
        :cancel-label="ACTIVITY_LABELS.cancelAction"
        :submit-label="ACTIVITY_LABELS.enlarge"
        submit-icon="tabler:arrows-maximize"
        :loading="isRunning"
        :disabled="isSubmitDisabled"
        @cancel="isOpen = false"
        @submit="submit"
      />
    </template>
  </UModal>
</template>
