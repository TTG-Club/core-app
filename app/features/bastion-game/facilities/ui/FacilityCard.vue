<script setup lang="ts">
  import type {
    BastionActivityOrder,
    PlayerBastionFacility,
  } from '../../model';

  import { fillTemplate } from '~bastions/model';

  import { useFacilityDrawer } from '../../composables';
  import {
    ACTIVITY_LABELS,
    FACILITY_SETUP_LABELS,
    formatFacilityChoices,
    formatFacilitySpace,
    formatMenagerieSpace,
    formatStableSpace,
    getArtisanToolIcon,
    getBastionFacilityRoute,
    getConstructionText,
    getFacilityIcon,
    getOrderSubject,
    getTurnsLeftText,
    isArtisanToolChoice,
    STABLE_LABELS,
  } from '../../model';

  /**
   * Карточка специализированного сооружения: название открывает описание из
   * справочника, рядом пространство, наёмники и сделанные выборы. Строка
   * состояния говорит, простаивает ли оно, чем занято или почему приказ сейчас
   * не отдать — без наведения, которого на телефоне нет.
   */
  const {
    facility,
    canConfirm = false,
    showPrerequisite = false,
    canAct = false,
    canRemove = false,
    activeOrder = undefined,
    areOrdersKnown = false,
    orderLock = undefined,
    bastionTurn = undefined,
  } = defineProps<{
    facility: PlayerBastionFacility;
    /** Мастер может подтвердить требование. */
    canConfirm?: boolean;
    /** Показывать требование и его подтверждение: только в режиме редактирования. */
    showPrerequisite?: boolean;
    /** Можно отдавать приказы и расширять: бастион запущен, это мастер или игрок персонажа. */
    canAct?: boolean;
    /** Можно убрать сооружение. */
    canRemove?: boolean;
    /** Приказ, который сооружение выполняет сейчас. */
    activeOrder?: BastionActivityOrder;
    /**
     * Журнал с приказами загружен: без него (просмотр по ссылке, загрузка)
     * неизвестно, простаивает сооружение или нет, и утверждать это нельзя.
     */
    areOrdersKnown?: boolean;
    /** Почему приказы пока не отдаются вовсе — например, бастион в закладке. */
    orderLock?: string;
    /** Текущий ход бастиона: в этот ход неработающее сооружение приказов не принимает. */
    bastionTurn?: number;
  }>();

  const emit = defineEmits<{
    'toggle-confirmation': [confirmed: boolean];
    'order': [];
    'enlarge': [];
    'menagerie': [];
    'stable': [];
    'remove': [];
  }>();

  // Описание открывается дровером поверх страницы бастиона; ссылка остаётся,
  // чтобы справочник можно было открыть и в новой вкладке.
  const { openFacilityDrawer } = useFacilityDrawer(facility.facilityUrl);

  const facilityIcon = computed(() => getFacilityIcon(facility));

  const hasOrders = computed(() => facility.orders.length > 0);

  /**
   * Кнопка приказа видна тому, кто отдаёт приказы, или с объяснением, когда
   * станет можно. Пока приказ выполняется, её нет: об этом говорит состояние.
   */
  const isOrderVisible = computed(
    () => hasOrders.value && !activeOrder && (canAct || !!orderLock),
  );

  /** Сооружение не работает после события бастиона: почему и в какой ход. */
  const unavailableText = computed(() =>
    facility.unavailableOnTurn == null
      ? ''
      : fillTemplate(ACTIVITY_LABELS.unavailable, {
          turn: facility.unavailableOnTurn,
          reason: facility.unavailableReason?.toLowerCase() ?? '',
        }),
  );

  /** Сооружение не работает в текущий ход: вместо кнопки приказа — отметка. */
  const isUnavailableNow = computed(
    () => !!unavailableText.value && facility.unavailableOnTurn === bastionTurn,
  );

  /** Есть хотя бы одно действие для подвала карточки. */
  const hasActions = computed(
    () =>
      isOrderVisible.value
      || (canAct && facility.enlargeable)
      || canRemove
      || !!facility.menagerie
      || !!facility.stable,
  );

  /** Почему приказ сейчас не отдать; undefined — можно. */
  const orderBlocker = computed(() => {
    if (orderLock) {
      return orderLock;
    }

    if (facility.status !== 'READY') {
      return ACTIVITY_LABELS.orderBuilding;
    }

    if (!facility.prerequisiteConfirmed) {
      return canConfirm
        ? ACTIVITY_LABELS.orderPrerequisiteManage
        : ACTIVITY_LABELS.orderPrerequisite;
    }

    return isUnavailableNow.value ? unavailableText.value : undefined;
  });

  /** Чем сооружение занято: простаивает или выполняет приказ, сколько ходов осталось. */
  const occupationText = computed(() => {
    if (!activeOrder) {
      return ACTIVITY_LABELS.idle;
    }

    const subject = getOrderSubject(activeOrder);

    const values = {
      order: activeOrder.order.name,
      option: subject,
      left: getTurnsLeftText(activeOrder.completesOnTurn, bastionTurn),
    };

    return subject
      ? fillTemplate(ACTIVITY_LABELS.busyOrderOption, values)
      : fillTemplate(ACTIVITY_LABELS.busyOrder, values);
  });

  const constructionText = computed(() =>
    getConstructionText(facility, bastionTurn),
  );

  /**
   * Состояние сооружения одной строкой. Сначала то, что мешает работать:
   * стройка и простой после события, затем приказ, затем требование.
   */
  const state = computed(() => {
    if (facility.status === 'BUILDING') {
      return {
        text: constructionText.value,
        icon: 'tabler:crane',
        class: 'text-info',
      };
    }

    if (!hasOrders.value) {
      return undefined;
    }

    if (isUnavailableNow.value) {
      return {
        text: unavailableText.value,
        icon: 'tabler:tools-off',
        class: 'text-warning',
      };
    }

    if (activeOrder) {
      return {
        text: occupationText.value,
        icon: 'tabler:progress',
        class: 'text-info',
      };
    }

    // В режиме редактирования требование с кнопкой показаны отдельной строкой
    if (!facility.prerequisiteConfirmed && !orderLock) {
      if (showPrerequisite) {
        return undefined;
      }

      return {
        text: orderBlocker.value ?? '',
        icon: 'tabler:lock',
        class: 'text-warning',
      };
    }

    if (!areOrdersKnown) {
      return undefined;
    }

    return {
      text: occupationText.value,
      icon: 'tabler:zzz',
      class: 'text-muted',
    };
  });

  /** Расширение идёт отдельной строкой: сооружение при этом работает. */
  const isEnlarging = computed(
    () => facility.status === 'READY' && !!constructionText.value,
  );

  /** Просит родителя переключить подтверждение требования. */
  function requestToggle(): void {
    emit('toggle-confirmation', !facility.prerequisiteConfirmed);
  }

  const spaceText = computed(() => formatFacilitySpace(facility.space));

  /** Наёмники видны и тогда, когда событие забрало всех: число станет 0. */
  const hasHirelings = computed(
    () => !!facility.hirelings || !!facility.hirelingsMissing,
  );

  /** Число наёмников подсвечено предупреждением, пока событие забрало часть из них. */
  const hirelingsClass = computed(() =>
    facility.hirelingsMissing ? 'text-warning' : 'text-toned',
  );

  const hirelingsHint = computed(() =>
    fillTemplate(
      facility.hirelingsMissing
        ? FACILITY_SETUP_LABELS.hirelingsMissing
        : FACILITY_SETUP_LABELS.hirelings,
      {
        count: facility.hirelings ?? 0,
        missing: facility.hirelingsMissing ?? 0,
      },
    ),
  );

  /** Барак: сколько защитников из скольких мест, вида «4/12»; пусто — не барак. */
  const defendersCount = computed(() =>
    facility.defenderCapacity
      ? `${facility.defenders ?? 0}/${facility.defenderCapacity}`
      : '',
  );

  /**
   * Зверинец: сколько больших мест занято из скольких, вида «1½/4»;
   * пусто — не зверинец.
   */
  const menagerieCount = computed(() => {
    const menagerie = facility.menagerie;

    return menagerie
      ? `${formatMenagerieSpace(menagerie.occupied)}/${formatMenagerieSpace(menagerie.capacity)}`
      : '';
  });

  /** Подсказка к значкам: кто в вольерах и сколько места свободно. */
  const menagerieHint = computed(() => {
    const menagerie = facility.menagerie;

    if (!menagerie) {
      return '';
    }

    const values = {
      names: menagerie.creatures
        .map((creature) =>
          creature.defender
            ? creature.name
            : fillTemplate(FACILITY_SETUP_LABELS.creatureNotDefender, {
                name: creature.name,
              }),
        )
        .join(', '),
      free: formatMenagerieSpace(
        Math.max(0, menagerie.capacity - menagerie.occupied),
      ),
      capacity: formatMenagerieSpace(menagerie.capacity),
    };

    return menagerie.creatures.length
      ? fillTemplate(FACILITY_SETUP_LABELS.creatures, values)
      : fillTemplate(FACILITY_SETUP_LABELS.creaturesEmpty, values);
  });

  /** Конюшня: сколько больших мест занято из скольких; пусто — не конюшня. */
  const stableCount = computed(() => {
    const stable = facility.stable;

    return stable
      ? `${formatStableSpace(stable.occupied)}/${formatStableSpace(stable.capacity)}`
      : '';
  });

  /** Подсказка к значку конюшни: кто в стойле и сколько места свободно. */
  const stableHint = computed(() => {
    const stable = facility.stable;

    if (!stable) {
      return '';
    }

    const values = {
      names: stable.animals.map((animal) => animal.name).join(', '),
      free: formatStableSpace(Math.max(0, stable.capacity - stable.occupied)),
      capacity: formatStableSpace(stable.capacity),
    };

    return stable.animals.length
      ? fillTemplate(STABLE_LABELS.hint, values)
      : fillTemplate(STABLE_LABELS.hintEmpty, values);
  });

  const defendersHint = computed(() =>
    fillTemplate(FACILITY_SETUP_LABELS.defenders, {
      count: facility.defenders ?? 0,
      capacity: facility.defenderCapacity ?? 0,
    }),
  );

  /**
   * Выборы, где каждый вариант — инструмент ремесленника, показываются
   * значками в ряду с наёмниками: длинный список инструментов мастерской
   * занимал полстроки. Название — в подсказке.
   */
  const toolIcons = computed(() =>
    facility.choices
      .filter((choice) => isArtisanToolChoice(choice.options))
      .flatMap((choice) =>
        choice.options.map((option) => ({
          name: option,
          icon: getArtisanToolIcon(option) ?? '',
        })),
      ),
  );

  const choicesText = computed(() => formatFacilityChoices(facility.choices));

  /** В правом верхнем углу есть что показать: значки или счётчики. */
  const hasCounters = computed(
    () =>
      toolIcons.value.length > 0
      || hasHirelings.value
      || !!defendersCount.value
      || !!menagerieCount.value
      || !!stableCount.value,
  );

  const prerequisiteColor = computed(() =>
    facility.prerequisiteConfirmed ? 'success' : 'warning',
  );

  const prerequisiteStatus = computed(() =>
    facility.prerequisiteConfirmed
      ? FACILITY_SETUP_LABELS.prerequisiteConfirmed
      : FACILITY_SETUP_LABELS.prerequisitePending,
  );

  const confirmLabel = computed(() =>
    facility.prerequisiteConfirmed
      ? FACILITY_SETUP_LABELS.unconfirm
      : FACILITY_SETUP_LABELS.confirm,
  );
</script>

<template>
  <article
    class="flex flex-col gap-2 rounded-lg border border-default bg-elevated/40 p-3"
  >
    <!-- Счётчики людей и мест — в правом верхнем углу, рядом с названием -->
    <div class="flex items-start gap-3">
      <span
        class="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10"
      >
        <UIcon
          :name="facilityIcon"
          class="size-5 text-primary"
        />
      </span>

      <header class="flex min-w-0 grow flex-col gap-0.5">
        <ULink
          :to="getBastionFacilityRoute(facility.facilityUrl)"
          class="font-medium text-highlighted"
          @click.left.exact.prevent="openFacilityDrawer"
        >
          {{ facility.name }}
        </ULink>

        <span class="text-xs text-muted">{{ spaceText }}</span>
      </header>

      <!-- Значки сами по себе ничего не говорят вслух, поэтому число
      людей и мест идёт и подсказкой, и `aria-label` -->
      <div
        v-if="hasCounters"
        class="flex shrink-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm"
      >
        <UTooltip
          v-if="hasHirelings"
          :text="hirelingsHint"
        >
          <div
            class="flex items-center gap-1"
            role="img"
            :aria-label="hirelingsHint"
          >
            <UIcon
              name="tabler:user-filled"
              class="size-4 text-primary"
            />

            <span
              class="tabular-nums"
              :class="hirelingsClass"
            >
              {{ facility.hirelings ?? 0 }}
            </span>
          </div>
        </UTooltip>

        <UTooltip
          v-if="defendersCount"
          :text="defendersHint"
        >
          <div
            class="flex items-center gap-1"
            role="img"
            :aria-label="defendersHint"
          >
            <UIcon
              name="tabler:shield-filled"
              class="size-4 text-info"
            />

            <span class="text-toned tabular-nums">{{ defendersCount }}</span>
          </div>
        </UTooltip>

        <UTooltip
          v-if="menagerieCount"
          :text="menagerieHint"
        >
          <div
            class="flex items-center gap-1"
            role="img"
            :aria-label="menagerieHint"
          >
            <UIcon
              name="tabler:paw-filled"
              class="size-4 text-info"
            />

            <span class="text-toned tabular-nums">{{ menagerieCount }}</span>
          </div>
        </UTooltip>

        <UTooltip
          v-if="stableCount"
          :text="stableHint"
        >
          <div
            class="flex items-center gap-1"
            role="img"
            :aria-label="stableHint"
          >
            <UIcon
              name="tabler:horse"
              class="size-4 text-info"
            />

            <span class="text-toned tabular-nums">{{ stableCount }}</span>
          </div>
        </UTooltip>

        <div
          v-if="toolIcons.length"
          class="flex flex-wrap items-center gap-1"
        >
          <UTooltip
            v-for="tool in toolIcons"
            :key="tool.name"
            :text="tool.name"
          >
            <UIcon
              :name="tool.icon"
              class="size-4 text-toned"
              role="img"
              :aria-label="tool.name"
            />
          </UTooltip>
        </div>
      </div>
    </div>

    <p
      v-if="isEnlarging"
      class="flex items-start gap-1.5 text-sm text-info"
    >
      <UIcon
        name="tabler:crane"
        class="mt-0.5 size-4 shrink-0"
      />

      {{ constructionText }}
    </p>

    <p
      v-if="choicesText"
      class="text-sm text-toned"
    >
      {{ choicesText }}
    </p>

    <div
      v-if="showPrerequisite && facility.prerequisite"
      class="flex flex-wrap items-center gap-2"
    >
      <UBadge
        :color="prerequisiteColor"
        variant="subtle"
      >
        {{ prerequisiteStatus }}
      </UBadge>

      <span class="text-xs text-muted">{{ facility.prerequisite.name }}</span>

      <UButton
        v-if="canConfirm"
        color="neutral"
        variant="ghost"
        @click.left.exact.prevent="requestToggle"
      >
        {{ confirmLabel }}
      </UButton>
    </div>

    <p
      v-if="state"
      class="flex items-start gap-1.5 text-sm"
      :class="state.class"
    >
      <!-- Ключ обязателен: при смене имени до загрузки первого значка Nuxt Icon
        рисует прежний значок под новым именем -->
      <UIcon
        :key="state.icon"
        :name="state.icon"
        class="mt-0.5 size-4 shrink-0"
      />

      {{ state.text }}
    </p>

    <footer
      v-if="hasActions"
      class="mt-auto flex flex-wrap items-center gap-2 pt-1"
    >
      <UTooltip
        v-if="isOrderVisible"
        :text="orderBlocker"
        :disabled="!orderBlocker"
      >
        <UButton
          icon="tabler:send"
          variant="subtle"
          :disabled="!!orderBlocker"
          @click.left.exact.prevent="emit('order')"
        >
          {{ ACTIVITY_LABELS.submitOrder }}
        </UButton>
      </UTooltip>

      <UButton
        v-if="facility.menagerie"
        icon="tabler:paw"
        color="neutral"
        variant="subtle"
        @click.left.exact.prevent="emit('menagerie')"
      >
        {{ ACTIVITY_LABELS.menagerie }}
      </UButton>

      <UButton
        v-if="facility.stable"
        icon="tabler:horse"
        color="neutral"
        variant="subtle"
        @click.left.exact.prevent="emit('stable')"
      >
        {{ STABLE_LABELS.open }}
      </UButton>

      <UButton
        v-if="canAct && facility.enlargeable"
        icon="tabler:arrows-maximize"
        color="neutral"
        variant="subtle"
        @click.left.exact.prevent="emit('enlarge')"
      >
        {{ ACTIVITY_LABELS.enlarge }}
      </UButton>

      <UButton
        v-if="canRemove"
        icon="tabler:bulldozer"
        color="error"
        variant="ghost"
        class="ml-auto"
        @click.left.exact.prevent="emit('remove')"
      >
        {{ ACTIVITY_LABELS.remove }}
      </UButton>
    </footer>
  </article>
</template>
