<script setup lang="ts">
  import type { PlayerBastion } from '../model';

  import { fillTemplate } from '~bastions/model';

  import {
    BASTION_CARD_UI,
    DEFENSE_WALL_LABELS,
    getTurnsLeftText,
  } from '../model';
  import { DefenseWallModal } from './ui';

  /**
   * Защитные стены бастиона: сколько блоков построено и строится, окружён ли
   * бастион. В режиме редактирования отсюда заказывают новые блоки.
   */
  const { bastion, editing = false } = defineProps<{
    bastion: PlayerBastion;
    /** Включён режим редактирования бастиона. */
    editing?: boolean;
  }>();

  const emit = defineEmits<{
    updated: [bastion: PlayerBastion];
  }>();

  const isBuildOpen = ref(false);

  const walls = computed(() => bastion.defenseWalls);

  const isBuilding = computed(() => !!walls.value?.building);

  /** Подсказка у кнопки стройки: идёт ли уже стройка. */
  const buildTooltip = computed(() =>
    isBuilding.value ? DEFENSE_WALL_LABELS.busy : DEFENSE_WALL_LABELS.hint,
  );

  /** Стены строит тот, кто может править запущенный бастион. */
  const canBuild = computed(
    () => editing && bastion.canEdit && bastion.status === 'ACTIVE',
  );

  /** Вне редактирования раздел виден, только когда стены уже есть. */
  const isVisible = computed(
    () =>
      !!walls.value
      && (canBuild.value || walls.value.built > 0 || isBuilding.value),
  );

  const builtText = computed(() =>
    walls.value?.built
      ? fillTemplate(DEFENSE_WALL_LABELS.built, { count: walls.value.built })
      : DEFENSE_WALL_LABELS.none,
  );

  const buildingText = computed(() =>
    walls.value?.building
      ? fillTemplate(DEFENSE_WALL_LABELS.building, {
          count: walls.value.building,
          left: getTurnsLeftText(walls.value.readyOnTurn, bastion.turn),
        })
      : undefined,
  );
</script>

<template>
  <UCard
    v-if="isVisible"
    variant="subtle"
    :ui="BASTION_CARD_UI"
  >
    <template #header>
      <h2 class="text-base font-semibold text-highlighted">
        {{ DEFENSE_WALL_LABELS.title }}
      </h2>
    </template>

    <div class="flex flex-wrap items-center gap-3 text-sm">
      <span class="flex items-center gap-1.5 text-toned">
        <UIcon
          name="tabler:wall"
          class="size-4 text-muted"
        />
        {{ builtText }}
      </span>

      <span
        v-if="buildingText"
        class="text-info"
      >
        {{ buildingText }}
      </span>

      <UBadge
        v-if="walls?.enclosed"
        color="success"
        variant="subtle"
        icon="tabler:shield-check"
      >
        {{ DEFENSE_WALL_LABELS.enclosed }}
      </UBadge>

      <UTooltip
        v-if="canBuild"
        :text="buildTooltip"
        :ui="{ content: 'max-w-sm h-auto' }"
      >
        <UButton
          icon="tabler:wall"
          variant="subtle"
          :disabled="isBuilding"
          @click.left.exact.prevent="isBuildOpen = true"
        >
          {{ DEFENSE_WALL_LABELS.build }}
        </UButton>
      </UTooltip>
    </div>

    <DefenseWallModal
      v-if="canBuild"
      v-model:open="isBuildOpen"
      :bastion
      @updated="emit('updated', $event)"
    />
  </UCard>
</template>
