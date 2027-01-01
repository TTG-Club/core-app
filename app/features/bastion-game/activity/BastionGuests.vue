<script setup lang="ts">
  import type { BastionGuest, PlayerBastion } from '../model';

  import { fillTemplate } from '~bastions/model';

  import { useBastionAction } from '../composables';
  import {
    BASTION_CARD_UI,
    BASTION_GUEST_ICONS,
    canGiveBastionOrders,
    dismissBastionGuest,
    EVENT_LABELS,
    getGuestDismissLabel,
    getTurnsSpanText,
  } from '../model';

  /**
   * Гости бастиона из событий: известные личности, наёмники, дружественные
   * монстры и беженцы. Мастер и игроки бастиона могут отослать гостя или
   * найти беженцам новый дом.
   */
  const { bastion } = defineProps<{
    bastion: PlayerBastion;
  }>();

  const emit = defineEmits<{
    updated: [bastion: PlayerBastion];
  }>();

  const { isRunning, run } = useBastionAction();

  const guests = computed(() => bastion.guests ?? []);

  const canDismiss = computed(() => canGiveBastionOrders(bastion));

  /**
   * Имя гостя; у группы — с числом: «Беженцы: 5».
   *
   * @param guest Гость.
   * @returns Имя.
   */
  function getGuestName(guest: BastionGuest): string {
    return guest.count > 1
      ? fillTemplate(EVENT_LABELS.guestCount, {
          name: guest.name,
          count: guest.count,
        })
      : guest.name;
  }

  /**
   * Сроки гостя: с какого хода он здесь и когда уедет.
   *
   * @param guest Гость.
   * @returns Подпись.
   */
  function getGuestTerms(guest: BastionGuest): string {
    const terms = fillTemplate(EVENT_LABELS.guestTerms, {
      turn: guest.arrivedOnTurn,
    });

    return guest.leavesOnTurn
      ? terms
          + fillTemplate(EVENT_LABELS.guestLeaves, {
            left: getTurnsSpanText(guest.leavesOnTurn, bastion.turn),
          })
      : terms;
  }

  /**
   * Отсылает гостя.
   *
   * @param guestId Гость.
   */
  async function dismiss(guestId: string): Promise<void> {
    const updated = await run(
      () => dismissBastionGuest(bastion.id, guestId),
      EVENT_LABELS.dismissed,
    );

    if (updated) {
      emit('updated', updated);
    }
  }
</script>

<template>
  <UCard
    v-if="guests.length"
    variant="subtle"
    :ui="BASTION_CARD_UI"
  >
    <template #header>
      <h2 class="text-base font-semibold text-highlighted">
        {{ EVENT_LABELS.guestsTitle }}
      </h2>
    </template>

    <ul class="flex flex-col gap-2">
      <li
        v-for="guest in guests"
        :key="guest.id"
        class="flex items-center gap-3 text-sm"
      >
        <!-- Значок стоит в строке имени, сроки идут под именем -->
        <div class="flex min-w-0 grow items-start gap-2">
          <UTooltip :text="guest.kind.name">
            <UIcon
              :name="BASTION_GUEST_ICONS[guest.kind.value]"
              class="mt-0.5 size-4 shrink-0 text-info"
            />
          </UTooltip>

          <div class="flex min-w-0 flex-col">
            <span class="font-medium text-highlighted">
              {{ getGuestName(guest) }}
            </span>

            <span class="text-muted">{{ getGuestTerms(guest) }}</span>
          </div>
        </div>

        <UButton
          v-if="canDismiss"
          color="neutral"
          variant="subtle"
          class="shrink-0"
          :loading="isRunning"
          @click.left.exact.prevent="dismiss(guest.id)"
        >
          {{ getGuestDismissLabel(guest) }}
        </UButton>
      </li>
    </ul>
  </UCard>
</template>
