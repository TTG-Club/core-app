<script setup lang="ts">
  import type {
    BastionActivity,
    PlayerBastion,
    PlayerBastionFacility,
    PlayerBastionMember,
  } from '../model';

  import { fillTemplate } from '~bastions/model';
  import { ParticipantName } from '~find-game/ui';
  import { ConfirmDialog } from '~initiative/ui-kit';
  import { UserAvatar } from '~ui/user-avatar';

  import {
    AddSpecialModal,
    BuildBasicModal,
    EnlargeModal,
    MenagerieModal,
    OrderModal,
  } from '../activity';
  import { useBastionAction } from '../composables';
  import {
    ACTIVITY_LABELS,
    BASTION_CARD_UI,
    BASTION_OVERVIEW_LABELS,
    confirmFacilityPrerequisite,
    FACILITY_SETUP_LABELS,
    getActiveOrders,
    getBastionErrorMessage,
    removeBastionFacility,
  } from '../model';
  import {
    BasicFacilityCard,
    FacilityCard,
    FacilitySetupSlideover,
    StableModal,
  } from './ui';

  /**
   * Персонаж в бастионе и его сооружения: специализированные и базовые, с
   * подтверждением требований для мастера и кнопкой выбора для игрока. У
   * сооружения видно, простаивает оно или выполняет приказ. Строить, добавлять
   * и разрушать сооружения можно только в режиме редактирования.
   */
  const {
    bastion,
    member,
    activity = undefined,
    editing = false,
  } = defineProps<{
    bastion: PlayerBastion;
    member: PlayerBastionMember;
    /** Журнал бастиона: из него — приказы, которые сооружения выполняют. */
    activity?: BastionActivity;
    /** Включён режим редактирования бастиона. */
    editing?: boolean;
  }>();

  const emit = defineEmits<{
    updated: [bastion: PlayerBastion];
  }>();

  const toast = useToast();
  const { isRunning, run } = useBastionAction();

  const isSetupOpen = ref(false);
  const isBuildOpen = ref(false);
  const isAddSpecialOpen = ref(false);
  const isOrderOpen = ref(false);
  const isRemoveOpen = ref(false);
  const isEnlargeOpen = ref(false);
  const isMenagerieOpen = ref(false);
  const isStableOpen = ref(false);

  /** Сооружение, которому отдают приказ, которое расширяют или убирают. */
  const selected = ref<PlayerBastionFacility>();

  /** Зверинец, чьи вольеры открыты: берётся из свежего персонажа после правок. */
  const menagerieId = ref<string>();

  const menagerieFacility = computed(() =>
    member.facilities.find((facility) => facility.id === menagerieId.value),
  );

  /** Конюшня, чьё стойло открыто: берётся из свежего персонажа после правок. */
  const stableId = ref<string>();

  const stableFacility = computed(() =>
    member.facilities.find((facility) => facility.id === stableId.value),
  );

  const basicFacilities = computed(() =>
    member.facilities.filter(
      (facility) => facility.category?.value === 'BASIC',
    ),
  );

  const specialFacilities = computed(() =>
    member.facilities.filter(
      (facility) => facility.category?.value !== 'BASIC',
    ),
  );

  const specialCounter = computed(() =>
    fillTemplate(BASTION_OVERVIEW_LABELS.ratio, {
      count: specialFacilities.value.length,
      total: member.specialFacilityLimit,
    }),
  );

  const levelText = computed(() =>
    fillTemplate(FACILITY_SETUP_LABELS.levelGroup, {
      level: member.characterLevel,
    }),
  );

  /** Строить новые базовые можно в режиме редактирования. */
  const canBuild = computed(() => editing && member.canGiveOrders);

  /** Лимит специализированных по уровню ещё не выбран. */
  const canAddSpecial = computed(
    () =>
      editing
      && member.canGiveOrders
      && specialFacilities.value.length < member.specialFacilityLimit,
  );

  const isSetup = computed(() => bastion.status === 'SETUP');

  /** Животных забирают из стойла в запущенном бастионе. */
  const canManageStable = computed(
    () => bastion.status === 'ACTIVE' && member.canGiveOrders,
  );

  /**
   * Разрушить сооружение можно в режиме редактирования: в закладке — игроку
   * персонажа или тому, кто ведёт бастион, в запущенном — только тому, кто ведёт.
   */
  const canRemove = computed(
    () =>
      editing
      && (isSetup.value
        ? member.canEditFacilities
        : member.canGiveOrders && bastion.canManage),
  );

  /** Пока бастион в закладке, кнопка приказа видна, но объясняет, почему ждёт. */
  const orderLock = computed(() =>
    isSetup.value && member.canEditFacilities
      ? ACTIVITY_LABELS.orderAfterStart
      : undefined,
  );

  const activeOrders = computed(() => getActiveOrders(activity));
  const areOrdersKnown = computed(() => !!activity);

  /** Раздел виден и без сооружений, когда в него можно добавить. */
  const isSpecialShown = computed(
    () => specialFacilities.value.length > 0 || canAddSpecial.value,
  );

  /** Сооружения уже выбирали, но без обязательных базовых. */
  const isBasicMissing = computed(
    () => member.facilities.length > 0 && !member.basicComplete,
  );

  const isBasicShown = computed(
    () => basicFacilities.value.length > 0 || canBuild.value,
  );

  /**
   * Открывает приказ сооружению.
   *
   * @param facility Сооружение.
   */
  function openOrder(facility: PlayerBastionFacility): void {
    selected.value = facility;
    isOrderOpen.value = true;
  }

  /**
   * Открывает вольеры зверинца.
   *
   * @param facility Зверинец.
   */
  function openMenagerie(facility: PlayerBastionFacility): void {
    menagerieId.value = facility.id;
    isMenagerieOpen.value = true;
  }

  /**
   * Открывает стойло конюшни.
   *
   * @param facility Конюшня.
   */
  function openStable(facility: PlayerBastionFacility): void {
    stableId.value = facility.id;
    isStableOpen.value = true;
  }

  /**
   * Спрашивает, убрать ли сооружение.
   *
   * @param facility Сооружение.
   */
  function askRemove(facility: PlayerBastionFacility): void {
    selected.value = facility;
    isRemoveOpen.value = true;
  }

  /**
   * Спрашивает, расширять ли сооружение: показывает цену и срок.
   *
   * @param facility Сооружение.
   */
  function askEnlarge(facility: PlayerBastionFacility): void {
    selected.value = facility;
    isEnlargeOpen.value = true;
  }

  /** Убирает выбранное сооружение. */
  async function remove(): Promise<void> {
    const facilityId = selected.value?.id;

    if (!facilityId) {
      return;
    }

    const updated = await run(
      () => removeBastionFacility(bastion.id, facilityId),
      ACTIVITY_LABELS.removeDone,
    );

    isRemoveOpen.value = false;

    if (updated) {
      emit('updated', updated);
    }
  }

  /**
   * Мастер подтверждает требование сооружения или снимает подтверждение.
   *
   * @param facilityId Сооружение персонажа.
   * @param confirmed Новое состояние.
   */
  async function toggleConfirmation(
    facilityId: string,
    confirmed: boolean,
  ): Promise<void> {
    try {
      emit(
        'updated',
        await confirmFacilityPrerequisite(bastion.id, facilityId, confirmed),
      );
    } catch (error) {
      toast.add({
        title: FACILITY_SETUP_LABELS.saveError,
        description: getBastionErrorMessage(
          error,
          FACILITY_SETUP_LABELS.saveError,
        ),
        color: 'error',
      });
    }
  }
</script>

<template>
  <UCard
    variant="subtle"
    :ui="BASTION_CARD_UI"
  >
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <UserAvatar
            :user-id="member.userId"
            :name="member.characterName"
            size="lg"
          />

          <div class="flex min-w-0 flex-col">
            <h2 class="truncate text-base font-semibold text-highlighted">
              {{ member.characterName }}
            </h2>

            <span class="text-sm text-muted">
              {{ levelText }} · <ParticipantName :user-id="member.userId" />
            </span>
          </div>
        </div>

        <UButton
          v-if="member.canEditFacilities"
          icon="tabler:building-castle"
          variant="subtle"
          @click.left.exact.prevent="isSetupOpen = true"
        >
          {{ FACILITY_SETUP_LABELS.choose }}
        </UButton>
      </div>
    </template>

    <div class="flex flex-col gap-5">
      <p
        v-if="!member.facilities.length"
        class="text-sm text-muted"
      >
        {{ FACILITY_SETUP_LABELS.empty }}
      </p>

      <section
        v-if="isSpecialShown"
        class="flex flex-col gap-2"
      >
        <div class="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 class="text-sm font-medium text-toned">
            {{ FACILITY_SETUP_LABELS.specialTitle }}
          </h3>

          <span class="text-sm text-muted tabular-nums">
            {{ specialCounter }}
          </span>
        </div>

        <div class="grid gap-3 md:grid-cols-2">
          <FacilityCard
            v-for="facility in specialFacilities"
            :key="facility.id"
            :facility
            :can-confirm="bastion.canManage"
            :show-prerequisite="editing"
            :can-act="member.canGiveOrders"
            :can-remove
            :active-order="activeOrders.get(facility.id)"
            :are-orders-known="areOrdersKnown"
            :order-lock="orderLock"
            :bastion-turn="bastion.turn"
            @toggle-confirmation="toggleConfirmation(facility.id, $event)"
            @order="openOrder(facility)"
            @menagerie="openMenagerie(facility)"
            @stable="openStable(facility)"
            @enlarge="askEnlarge(facility)"
            @remove="askRemove(facility)"
          />

          <UButton
            v-if="canAddSpecial"
            icon="tabler:plus"
            color="neutral"
            variant="ghost"
            class="min-h-24 justify-center rounded-lg border border-dashed border-accented"
            @click.left.exact.prevent="isAddSpecialOpen = true"
          >
            {{ ACTIVITY_LABELS.addSpecial }}
          </UButton>
        </div>
      </section>

      <p
        v-if="isBasicMissing"
        class="text-sm text-warning"
      >
        {{ FACILITY_SETUP_LABELS.basicMissing }}
      </p>

      <section
        v-if="isBasicShown"
        class="flex flex-col gap-2"
      >
        <h3 class="text-sm font-medium text-toned">
          {{ FACILITY_SETUP_LABELS.basicTitle }}
        </h3>

        <div class="grid gap-3 md:grid-cols-2">
          <BasicFacilityCard
            v-for="facility in basicFacilities"
            :key="facility.id"
            :facility
            :can-act="member.canGiveOrders"
            :can-remove
            :bastion-turn="bastion.turn"
            @enlarge="askEnlarge(facility)"
            @remove="askRemove(facility)"
          />

          <UButton
            v-if="canBuild"
            icon="tabler:hammer"
            color="neutral"
            variant="ghost"
            class="min-h-13 justify-center rounded-lg border border-dashed border-accented"
            @click.left.exact.prevent="isBuildOpen = true"
          >
            {{ ACTIVITY_LABELS.build }}
          </UButton>
        </div>
      </section>
    </div>

    <FacilitySetupSlideover
      v-if="member.canEditFacilities"
      v-model:open="isSetupOpen"
      :bastion
      :member
      @saved="emit('updated', $event)"
    />

    <template v-if="member.canGiveOrders">
      <BuildBasicModal
        v-model:open="isBuildOpen"
        :bastion
        :member
        @updated="emit('updated', $event)"
      />

      <AddSpecialModal
        v-model:open="isAddSpecialOpen"
        :bastion
        :member
        @updated="emit('updated', $event)"
      />

      <OrderModal
        v-if="selected"
        v-model:open="isOrderOpen"
        :bastion
        :facility="selected"
        :character-level="member.characterLevel"
        @updated="emit('updated', $event)"
      />

      <EnlargeModal
        v-if="selected"
        v-model:open="isEnlargeOpen"
        :bastion
        :facility="selected"
        @updated="emit('updated', $event)"
      />
    </template>

    <MenagerieModal
      v-if="menagerieFacility"
      v-model:open="isMenagerieOpen"
      :bastion
      :facility="menagerieFacility"
      :can-manage="member.canGiveOrders"
      @updated="emit('updated', $event)"
    />

    <StableModal
      v-if="stableFacility"
      v-model:open="isStableOpen"
      :bastion
      :facility="stableFacility"
      :can-manage="canManageStable"
      @updated="emit('updated', $event)"
    />

    <ConfirmDialog
      v-if="canRemove"
      v-model:open="isRemoveOpen"
      :title="ACTIVITY_LABELS.removeTitle"
      :description="ACTIVITY_LABELS.removeDescription"
      :confirm-label="ACTIVITY_LABELS.remove"
      confirm-color="error"
      confirm-icon="tabler:trash"
      :loading="isRunning"
      @confirm="remove"
    />
  </UCard>
</template>
