<script setup lang="ts">
  import type { BastionActivity, BastionRatio, PlayerBastion } from '../model';

  import { fillTemplate } from '~bastions/model';

  import {
    BASTION_GAME_LABELS,
    BASTION_OVERVIEW_LABELS,
    getBastionDefenders,
    getBastionWorkload,
    isBastionStatusShown,
    PLAYER_BASTION_STATUS_COLORS,
    PLAYER_BASTION_STATUS_LABELS,
  } from '../model';
  import { TreasuryModal } from './ui';

  /**
   * Сводка бастиона: ход, казна, сколько сооружений занято приказами и сколько
   * защитников. Под показателями — действия страницы из слота `actions`.
   */
  const { bastion, activity = undefined } = defineProps<{
    bastion: PlayerBastion;
    /** Журнал бастиона; без него (просмотр по ссылке) занятость не показать. */
    activity?: BastionActivity;
  }>();

  const emit = defineEmits<{
    updated: [bastion: PlayerBastion];
  }>();

  const isTreasuryOpen = ref(false);

  const isStatusShown = computed(() => isBastionStatusShown(bastion.status));

  /** Казну меняет тот, кто ведёт запущенный бастион. */
  const canEditTreasury = computed(
    () => bastion.canManage && bastion.status === 'ACTIVE',
  );

  /**
   * Подпись «2 из 4».
   *
   * @param ratio Сколько из скольких.
   * @returns Подпись или undefined, если считать нечего.
   */
  function getRatioText(ratio: BastionRatio | undefined): string | undefined {
    return ratio?.total
      ? fillTemplate(BASTION_OVERVIEW_LABELS.ratio, { ...ratio })
      : undefined;
  }

  const workloadText = computed(() =>
    activity ? getRatioText(getBastionWorkload(bastion, activity)) : undefined,
  );

  const defendersText = computed(() =>
    getRatioText(getBastionDefenders(bastion)),
  );

  const indicators = computed(() =>
    [
      {
        key: 'workload',
        icon: 'tabler:clipboard-list',
        label: BASTION_OVERVIEW_LABELS.workload,
        value: workloadText.value,
      },
      {
        key: 'defenders',
        icon: 'tabler:shield',
        label: BASTION_OVERVIEW_LABELS.defenders,
        value: defendersText.value,
      },
    ].filter((indicator) => !!indicator.value),
  );
</script>

<template>
  <section
    class="divide-y divide-default rounded-lg border border-default bg-elevated/40"
  >
    <div class="flex flex-col gap-3 p-4">
      <div
        v-if="isStatusShown || $slots.badges"
        class="flex flex-wrap gap-2"
      >
        <UBadge
          v-if="isStatusShown"
          :color="PLAYER_BASTION_STATUS_COLORS[bastion.status]"
          variant="subtle"
        >
          {{ PLAYER_BASTION_STATUS_LABELS[bastion.status] }}
        </UBadge>

        <slot name="badges" />
      </div>

      <dl class="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap sm:gap-x-10">
        <div class="flex min-w-0 flex-col gap-1">
          <dt class="flex items-center gap-1.5 text-xs text-muted">
            <UIcon
              name="tabler:hourglass"
              class="size-4 shrink-0 text-primary"
            />

            {{ BASTION_OVERVIEW_LABELS.turn }}
          </dt>

          <dd
            class="flex min-h-8 items-center text-lg font-semibold text-highlighted tabular-nums"
          >
            {{ bastion.turn }}
          </dd>
        </div>

        <div class="flex min-w-0 flex-col gap-1">
          <dt class="flex items-center gap-1.5 text-xs text-muted">
            <UIcon
              name="tabler:coins"
              class="size-4 shrink-0 text-primary"
            />

            {{ BASTION_OVERVIEW_LABELS.treasury }}
          </dt>

          <dd
            class="flex min-h-8 flex-wrap items-center gap-x-2 text-lg font-semibold text-highlighted tabular-nums"
          >
            {{ bastion.treasuryGp }} {{ BASTION_GAME_LABELS.gold }}

            <UButton
              v-if="canEditTreasury"
              color="neutral"
              variant="subtle"
              @click.left.exact.prevent="isTreasuryOpen = true"
            >
              {{ BASTION_OVERVIEW_LABELS.treasuryEdit }}
            </UButton>
          </dd>
        </div>

        <div
          v-for="indicator in indicators"
          :key="indicator.key"
          class="flex min-w-0 flex-col gap-1"
        >
          <dt class="flex items-center gap-1.5 text-xs text-muted">
            <UIcon
              :name="indicator.icon"
              class="size-4 shrink-0 text-primary"
            />

            {{ indicator.label }}
          </dt>

          <dd
            class="flex min-h-8 items-center text-lg font-semibold text-highlighted tabular-nums"
          >
            {{ indicator.value }}
          </dd>
        </div>
      </dl>
    </div>

    <!-- На телефоне кнопки — сеткой в два столбца, чтобы в них попадал палец -->
    <div
      class="grid grid-cols-2 gap-2 p-3 *:justify-center sm:flex sm:flex-wrap sm:items-center"
    >
      <slot name="actions" />
    </div>

    <TreasuryModal
      v-if="canEditTreasury"
      v-model:open="isTreasuryOpen"
      :bastion
      @updated="emit('updated', $event)"
    />
  </section>
</template>
