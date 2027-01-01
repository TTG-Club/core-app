<script setup lang="ts">
  import type { PlayerBastionFacility } from '../../model';

  import { useFacilityDrawer } from '../../composables';
  import {
    ACTIVITY_LABELS,
    formatFacilitySpace,
    getBasicFacilityIcon,
    getBastionFacilityRoute,
    getConstructionText,
  } from '../../model';

  /**
   * Базовое сооружение одной строкой: приказов и наёмников у него нет, поэтому
   * полной карточке специализированного здесь нечего показать.
   */
  const {
    facility,
    canAct = false,
    canRemove = false,
    bastionTurn,
  } = defineProps<{
    facility: PlayerBastionFacility;
    /** Можно расширять: бастион запущен, это мастер или игрок персонажа. */
    canAct?: boolean;
    /** Можно разрушить сооружение. */
    canRemove?: boolean;
    bastionTurn: number;
  }>();

  const emit = defineEmits<{
    enlarge: [];
    remove: [];
  }>();

  // Описание открывается дровером поверх страницы бастиона; ссылка остаётся,
  // чтобы справочник можно было открыть и в новой вкладке.
  const { openFacilityDrawer } = useFacilityDrawer(facility.facilityUrl);

  const facilityIcon = computed(() =>
    getBasicFacilityIcon(facility.facilityUrl),
  );

  const spaceText = computed(() => formatFacilitySpace(facility.space));

  const constructionText = computed(() =>
    getConstructionText(facility, bastionTurn),
  );

  const isEnlargeShown = computed(() => canAct && facility.enlargeable);
</script>

<template>
  <article
    class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-default bg-elevated/40 px-3 py-2"
  >
    <UIcon
      :name="facilityIcon"
      class="size-5 shrink-0 text-muted"
    />

    <div class="flex min-w-0 grow flex-col">
      <ULink
        :to="getBastionFacilityRoute(facility.facilityUrl)"
        class="text-sm font-medium text-highlighted"
        @click.left.exact.prevent="openFacilityDrawer"
      >
        {{ facility.name }}
      </ULink>

      <span class="text-xs text-muted">{{ spaceText }}</span>

      <span
        v-if="constructionText"
        class="text-xs text-info"
      >
        {{ constructionText }}
      </span>
    </div>

    <div class="flex shrink-0 gap-1">
      <UButton
        v-if="isEnlargeShown"
        icon="tabler:arrows-maximize"
        color="neutral"
        variant="ghost"
        @click.left.exact.prevent="emit('enlarge')"
      >
        {{ ACTIVITY_LABELS.enlarge }}
      </UButton>

      <UButton
        v-if="canRemove"
        icon="tabler:bulldozer"
        color="error"
        variant="ghost"
        @click.left.exact.prevent="emit('remove')"
      >
        {{ ACTIVITY_LABELS.remove }}
      </UButton>
    </div>
  </article>
</template>
