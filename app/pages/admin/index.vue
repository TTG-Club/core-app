<script setup lang="ts">
  import type { AdminCharacterSheetStats } from '~admin/character-sheets/model';
  import type {
    AdminOnlineHistoryResponse,
    AdminOnlineStatsResponse,
  } from '~admin/online/model';
  import type { AdminSubscription } from '~admin/subscription-stats/model';
  import type { AdminVttgDownloadsResponse } from '~admin/vttg-downloads/model';

  import { FetchStatus } from '~/shared/consts';
  import {
    ADMIN_OLD_SITE_SHEET_STATS_API_URL,
    ADMIN_OLD_SITE_SHEET_STATS_DATA_KEY,
    ADMIN_OLD_SITE_SHEET_STATS_EDITION,
    ADMIN_SHEET_STATS_API_URL,
    ADMIN_SHEET_STATS_DATA_KEY,
    ADMIN_SHEET_STATS_EDITION,
    parseAdminCharacterSheetStats,
  } from '~admin/character-sheets/model';
  import { AdminCharacterSheetStatsTile } from '~admin/character-sheets/ui';
  import {
    ADMIN_DASHBOARD_PAGE_TITLE,
    ADMIN_DASHBOARD_REFRESH_ICON,
    ADMIN_DASHBOARD_REFRESH_LABEL,
    ADMIN_DASHBOARD_SECTIONS_TITLE,
    ADMIN_DASHBOARD_STATS_TITLE,
    ADMIN_DASHBOARD_TOTALS_TITLE,
  } from '~admin/dashboard/model';
  import { AdminDashboardPanel, AdminSectionGroup } from '~admin/dashboard/ui';
  import {
    ADMIN_GAME_STATISTICS_API_URL,
    ADMIN_GAME_STATISTICS_DATA_KEY,
    ADMIN_GAME_STATISTICS_REQUEST_TIMEOUT,
    parseAdminGameStatistics,
  } from '~admin/games/model';
  import { AdminGameStatisticsTile } from '~admin/games/ui';
  import {
    ADMIN_CONTENT_SECTION_GROUP,
    ADMIN_MODERATION_SECTION_GROUP,
    ADMIN_TOOLS_SECTION_GROUP,
    ADMIN_USERS_SECTION_GROUP,
    ADMIN_VTTG_SECTION_GROUP,
  } from '~admin/navigation/model';
  import {
    ADMIN_ONLINE_DM_SCREEN_USAGE,
    ADMIN_ONLINE_HISTORY_API_URL,
    ADMIN_ONLINE_HISTORY_DATA_KEY,
    ADMIN_ONLINE_HISTORY_REQUEST_DAYS,
    ADMIN_ONLINE_STATS_API_URL,
    ADMIN_ONLINE_STATS_DATA_KEY,
    parseAdminOnlineHistory,
    parseAdminOnlineStats,
  } from '~admin/online/model';
  import {
    AdminOnlineHistoryPanel,
    AdminOnlinePreferencesPanel,
    AdminOnlineSitesPanel,
    AdminOnlineSummary,
    AdminOnlineUsagePanel,
    AdminOnlineVttgPanel,
  } from '~admin/online/ui';
  import {
    parseAdminSubscriptions,
    SUBSCRIPTION_STATS_SUBSCRIPTIONS_API_PATH,
    SUBSCRIPTION_STATS_SUBSCRIPTIONS_DATA_KEY,
  } from '~admin/subscription-stats/model';
  import { AdminSubscribersTile } from '~admin/subscription-stats/ui';
  import { SubscriptionSalesSwitch } from '~admin/subscriptions/ui';
  import {
    ADMIN_USERS_API_PATH,
    ADMIN_USERS_DASHBOARD_DATA_KEY,
    ADMIN_USERS_DASHBOARD_PAGE_INDEX,
    ADMIN_USERS_DASHBOARD_PAGE_SIZE,
    parseAdminUsersTotal,
  } from '~admin/users/model';
  import { AdminUsersTotalTile } from '~admin/users/ui';
  import {
    ADMIN_VTTG_DOWNLOADS_API_URL,
    ADMIN_VTTG_DOWNLOADS_DATA_KEY,
    parseAdminVttgDownloads,
  } from '~admin/vttg-downloads/model';
  import { AdminVttgDownloadsPanel } from '~admin/vttg-downloads/ui';

  const {
    data: onlineStats,
    error: onlineStatsError,
    refresh: refreshOnlineStats,
    status: onlineStatsStatus,
  } = await useAsyncData<AdminOnlineStatsResponse>(
    ADMIN_ONLINE_STATS_DATA_KEY,
    async () => parseAdminOnlineStats(await $fetch(ADMIN_ONLINE_STATS_API_URL)),
  );

  const requestFetch = useRequestFetch();

  // server: false — приватные данные админки грузим на клиенте, где авторизация
  // (cookie → Bearer) гарантированно работает; lazy — чтобы первый рендер не ждал
  // ответа (карточка сама показывает скелетон).
  const {
    data: sheetStats,
    error: sheetStatsError,
    refresh: refreshSheetStats,
    status: sheetStatsStatus,
  } = await useAsyncData<AdminCharacterSheetStats>(
    ADMIN_SHEET_STATS_DATA_KEY,
    async () =>
      parseAdminCharacterSheetStats(
        await requestFetch(ADMIN_SHEET_STATS_API_URL),
      ),
    {
      server: false,
      lazy: true,
    },
  );

  // Листы сайта 2014 грузятся отдельно: он может не ответить, и это не должно
  // прятать число нашего сайта.
  const {
    data: oldSiteSheetStats,
    error: oldSiteSheetStatsError,
    refresh: refreshOldSiteSheetStats,
    status: oldSiteSheetStatsStatus,
  } = await useAsyncData<AdminCharacterSheetStats>(
    ADMIN_OLD_SITE_SHEET_STATS_DATA_KEY,
    async () =>
      parseAdminCharacterSheetStats(
        await requestFetch<unknown>(ADMIN_OLD_SITE_SHEET_STATS_API_URL),
      ),
    { server: false, lazy: true },
  );

  // Историю берём сразу за самый длинный период: короткие — её хвост.
  const {
    data: onlineHistory,
    error: onlineHistoryError,
    refresh: refreshOnlineHistory,
    status: onlineHistoryStatus,
  } = await useAsyncData<AdminOnlineHistoryResponse>(
    ADMIN_ONLINE_HISTORY_DATA_KEY,
    async () =>
      parseAdminOnlineHistory(
        await requestFetch(ADMIN_ONLINE_HISTORY_API_URL, {
          query: { days: ADMIN_ONLINE_HISTORY_REQUEST_DAYS },
        }),
      ),
    { server: false, lazy: true },
  );

  const isOnlineHistoryLoading = computed(
    () => onlineHistoryStatus.value === FetchStatus.Pending,
  );

  // Как у подписок: до старта запроса на клиенте статус 'idle', и пустота тогда —
  // ещё не ответ, а ожидание.
  const isOnlineHistoryPending = computed(
    () =>
      isOnlineHistoryLoading.value
      || onlineHistoryStatus.value === FetchStatus.Idle,
  );

  const hasOnlineHistoryError = computed(() => !!onlineHistoryError.value);

  const resolvedOnlineHistory = computed(() => onlineHistory.value ?? null);

  const isOnlineStatsLoading = computed(
    () => onlineStatsStatus.value === 'pending',
  );

  const hasOnlineStatsError = computed(() => !!onlineStatsError.value);

  const resolvedOnlineStats = computed(() => onlineStats.value ?? null);

  // Скелетон только пока ответа ждём: после ошибки ждать нечего — там прочерки.
  const isOnlineStatsPending = computed(
    () =>
      isOnlineStatsLoading.value
      || (!hasOnlineStatsError.value && !resolvedOnlineStats.value),
  );

  // Статус 'idle' (запрос ещё не стартовал на сервере и в первом клиентском рендере)
  // сюда не берём — иначе кнопка «Обновить» уезжала бы в SSR-разметку со спиннером.
  // Скелетон в это время держит сама карточка: данных ещё нет.
  const isSheetStatsLoading = computed(
    () => sheetStatsStatus.value === 'pending',
  );

  const hasSheetStatsError = computed(() => !!sheetStatsError.value);

  const resolvedSheetStats = computed(() => sheetStats.value ?? null);

  const isOldSiteSheetStatsLoading = computed(
    () => oldSiteSheetStatsStatus.value === FetchStatus.Pending,
  );

  const hasOldSiteSheetStatsError = computed(
    () => !!oldSiteSheetStatsError.value,
  );

  const resolvedOldSiteSheetStats = computed(
    () => oldSiteSheetStats.value ?? null,
  );

  const {
    data: gameStatistics,
    error: gameStatisticsError,
    refresh: refreshGameStatistics,
    status: gameStatisticsStatus,
  } = await useFetch(ADMIN_GAME_STATISTICS_API_URL, {
    key: ADMIN_GAME_STATISTICS_DATA_KEY,
    server: false,
    lazy: true,
    timeout: ADMIN_GAME_STATISTICS_REQUEST_TIMEOUT,
    transform: parseAdminGameStatistics,
  });

  const isGameStatisticsLoading = computed(
    () => gameStatisticsStatus.value === FetchStatus.Pending,
  );

  const hasGameStatisticsError = computed(() => !!gameStatisticsError.value);

  const resolvedGameStatistics = computed(() => gameStatistics.value ?? null);

  // Тот же ключ и те же опции, что на странице статистики подписок: при
  // переходе туда список уже в кэше и не грузится заново.
  const {
    data: subscriptions,
    error: subscriptionsError,
    refresh: refreshSubscriptions,
    status: subscriptionsStatus,
  } = await useAsyncData<AdminSubscription[]>(
    SUBSCRIPTION_STATS_SUBSCRIPTIONS_DATA_KEY,
    async () =>
      parseAdminSubscriptions(
        await requestFetch(SUBSCRIPTION_STATS_SUBSCRIPTIONS_API_PATH),
      ),
    { default: () => [], server: false, lazy: true },
  );

  const isSubscriptionsLoading = computed(
    () => subscriptionsStatus.value === FetchStatus.Pending,
  );

  // Пустой список по умолчанию не отличить от «подписок нет», поэтому плитка
  // ждёт и в 'idle': на клиенте запрос стартует после первого рендера.
  const isSubscriptionsPending = computed(
    () =>
      isSubscriptionsLoading.value
      || subscriptionsStatus.value === FetchStatus.Idle,
  );

  const hasSubscriptionsError = computed(() => !!subscriptionsError.value);

  // Число пользователей — итог первой страницы списка из auth-service.
  const {
    data: usersTotal,
    error: usersTotalError,
    refresh: refreshUsersTotal,
    status: usersTotalStatus,
  } = await useAsyncData<number>(
    ADMIN_USERS_DASHBOARD_DATA_KEY,
    async () =>
      parseAdminUsersTotal(
        await requestFetch<unknown>(ADMIN_USERS_API_PATH, {
          query: {
            page: ADMIN_USERS_DASHBOARD_PAGE_INDEX,
            size: ADMIN_USERS_DASHBOARD_PAGE_SIZE,
          },
        }),
      ),
    { server: false, lazy: true },
  );

  const isUsersTotalLoading = computed(
    () => usersTotalStatus.value === FetchStatus.Pending,
  );

  const hasUsersTotalError = computed(() => !!usersTotalError.value);

  const resolvedUsersTotal = computed(() => usersTotal.value ?? null);

  // Скачивания VTTG считает тот же сервис онлайна, но отдельной ручкой: до неё
  // доходят только админы, поэтому грузим на клиенте, как прочие приватные числа.
  const {
    data: vttgDownloads,
    error: vttgDownloadsError,
    refresh: refreshVttgDownloads,
    status: vttgDownloadsStatus,
  } = await useAsyncData<AdminVttgDownloadsResponse>(
    ADMIN_VTTG_DOWNLOADS_DATA_KEY,
    async () =>
      parseAdminVttgDownloads(await requestFetch(ADMIN_VTTG_DOWNLOADS_API_URL)),
    { server: false, lazy: true },
  );

  const isVttgDownloadsLoading = computed(
    () => vttgDownloadsStatus.value === FetchStatus.Pending,
  );

  // До старта запроса на клиенте статус 'idle': пустота тогда — ещё не ответ.
  const isVttgDownloadsPending = computed(
    () =>
      isVttgDownloadsLoading.value
      || vttgDownloadsStatus.value === FetchStatus.Idle,
  );

  const hasVttgDownloadsError = computed(() => !!vttgDownloadsError.value);

  const resolvedVttgDownloads = computed(() => vttgDownloads.value ?? null);

  const isStatsLoading = computed(
    () =>
      isOnlineStatsLoading.value
      || isVttgDownloadsLoading.value
      || isOnlineHistoryLoading.value
      || isUsersTotalLoading.value
      || isSheetStatsLoading.value
      || isOldSiteSheetStatsLoading.value
      || isGameStatisticsLoading.value
      || isSubscriptionsLoading.value,
  );

  /**
   * Обновляет все показатели общей кнопкой в заголовке статистики.
   */
  async function handleStatsRefresh(): Promise<void> {
    await Promise.all([
      refreshOnlineStats(),
      refreshOnlineHistory(),
      refreshSheetStats(),
      refreshOldSiteSheetStats(),
      refreshGameStatistics(),
      refreshSubscriptions(),
      refreshUsersTotal(),
      refreshVttgDownloads(),
    ]);
  }
</script>

<template>
  <NuxtLayout
    name="detail"
    :title="ADMIN_DASHBOARD_PAGE_TITLE"
    wide
  >
    <!-- Разделы — то, ради чего в админку заходят, поэтому они не под
         статистикой: до 2xl — над ней, на широком экране — колонкой справа -->
    <div class="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_20rem] 2xl:items-start">
      <section class="space-y-3 2xl:col-start-2 2xl:row-start-1">
        <h2 class="text-sm font-semibold text-muted">
          {{ ADMIN_DASHBOARD_SECTIONS_TITLE }}
        </h2>

        <!-- Группы сложены стопками так, чтобы колонки выходили вровень: две
             до xl, четыре на xl, одна — в боковой колонке -->
        <div class="grid items-start gap-3 sm:grid-cols-2 2xl:grid-cols-1">
          <!-- Первая шире: иначе «Оплата подписки» рядом с выключателем
               обрезается -->
          <div
            class="grid items-start gap-3 xl:grid-cols-[1.2fr_1fr] 2xl:grid-cols-1"
          >
            <AdminSectionGroup :group="ADMIN_USERS_SECTION_GROUP">
              <SubscriptionSalesSwitch />
            </AdminSectionGroup>

            <AdminSectionGroup :group="ADMIN_CONTENT_SECTION_GROUP" />
          </div>

          <div class="grid items-start gap-3 xl:grid-cols-2 2xl:grid-cols-1">
            <AdminSectionGroup :group="ADMIN_MODERATION_SECTION_GROUP" />

            <div class="grid gap-3">
              <AdminSectionGroup :group="ADMIN_TOOLS_SECTION_GROUP" />

              <AdminSectionGroup :group="ADMIN_VTTG_SECTION_GROUP" />
            </div>
          </div>
        </div>
      </section>

      <section class="min-w-0 space-y-3 2xl:col-start-1 2xl:row-start-1">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 class="text-sm font-semibold text-muted">
            {{ ADMIN_DASHBOARD_STATS_TITLE }}
          </h2>

          <AdminOnlineSummary
            :stats="resolvedOnlineStats"
            :is-pending="isOnlineStatsPending"
          />

          <UButton
            :icon="ADMIN_DASHBOARD_REFRESH_ICON"
            color="neutral"
            variant="ghost"
            size="xs"
            class="ml-auto"
            :loading="isStatsLoading"
            @click.left.exact.prevent="handleStatsRefresh"
          >
            {{ ADMIN_DASHBOARD_REFRESH_LABEL }}
          </UButton>
        </div>

        <!-- Панели стоят рядами, и в каждом ряду — одинаковые по высоте: иначе
             короткая тянется за длинной соседкой и пустеет -->
        <AdminDashboardPanel :title="ADMIN_DASHBOARD_TOTALS_TITLE">
          <!-- Линии между плитками — их верхние и левые рамки; крайние уходят
               за край панели, поэтому при любом числе колонок лишних нет -->
          <div
            class="-mt-px -ml-px grid grid-cols-2 lg:grid-cols-5 [&>*]:border-t [&>*]:border-l [&>*]:border-default"
          >
            <!-- Плиток пять: в две колонки первая занимает весь ряд -->
            <AdminUsersTotalTile
              class="col-span-2 lg:col-span-1"
              :total="resolvedUsersTotal"
              :is-loading="isUsersTotalLoading"
              :has-error="hasUsersTotalError"
            />

            <ClientOnly>
              <AdminCharacterSheetStatsTile
                :edition="ADMIN_SHEET_STATS_EDITION"
                :stats="resolvedSheetStats"
                :is-loading="isSheetStatsLoading"
                :has-error="hasSheetStatsError"
              />

              <AdminCharacterSheetStatsTile
                :edition="ADMIN_OLD_SITE_SHEET_STATS_EDITION"
                :stats="resolvedOldSiteSheetStats"
                :is-loading="isOldSiteSheetStatsLoading"
                :has-error="hasOldSiteSheetStatsError"
              />

              <template #fallback>
                <AdminCharacterSheetStatsTile
                  :edition="ADMIN_SHEET_STATS_EDITION"
                  :stats="null"
                  is-loading
                  :has-error="false"
                />

                <AdminCharacterSheetStatsTile
                  :edition="ADMIN_OLD_SITE_SHEET_STATS_EDITION"
                  :stats="null"
                  is-loading
                  :has-error="false"
                />
              </template>
            </ClientOnly>

            <AdminGameStatisticsTile
              :statistics="resolvedGameStatistics"
              :is-loading="isGameStatisticsLoading"
              :has-error="hasGameStatisticsError"
            />

            <AdminSubscribersTile
              :subscriptions="subscriptions"
              :is-pending="isSubscriptionsPending"
              :has-error="hasSubscriptionsError"
            />
          </div>
        </AdminDashboardPanel>

        <!-- Ширма шире соседей: иначе её период переносится под заголовок, и
             весь ряд становится выше -->
        <div class="grid gap-3 lg:grid-cols-[1fr_1fr_1.2fr]">
          <AdminOnlineSitesPanel
            :stats="resolvedOnlineStats"
            :is-pending="isOnlineStatsPending"
            :has-error="hasOnlineStatsError"
          />

          <AdminOnlineVttgPanel
            :stats="resolvedOnlineStats"
            :is-pending="isOnlineStatsPending"
          />

          <AdminOnlineUsagePanel
            :section="ADMIN_ONLINE_DM_SCREEN_USAGE"
            :stats="resolvedOnlineStats"
            :is-pending="isOnlineStatsPending"
          />
        </div>

        <div class="grid gap-3 lg:grid-cols-2">
          <AdminOnlineHistoryPanel
            :history="resolvedOnlineHistory"
            :is-pending="isOnlineHistoryPending"
            :has-error="hasOnlineHistoryError"
          />

          <AdminVttgDownloadsPanel
            :downloads="resolvedVttgDownloads"
            :is-pending="isVttgDownloadsPending"
            :has-error="hasVttgDownloadsError"
          />
        </div>

        <AdminOnlinePreferencesPanel
          :stats="resolvedOnlineStats"
          :is-pending="isOnlineStatsPending"
        />
      </section>
    </div>
  </NuxtLayout>
</template>
