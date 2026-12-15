<script setup lang="ts">
  import { maxBy } from 'es-toolkit';

  import { useParticipantNames } from '~find-game/composables';
  import {
    createEmptyGameFilter,
    fetchGames,
    GAMES_ROUTE,
  } from '~find-game/model';
  import { HomeLoadError, HomePanel, useHomeLoadRetry } from '~home/ui-kit';

  import {
    HOME_LATEST_GAME_ALL_LABEL,
    HOME_LATEST_GAME_DATA_KEY,
    HOME_LATEST_GAME_EMPTY_TEXT,
    HOME_LATEST_GAME_ICON,
    HOME_LATEST_GAME_LABEL,
    HOME_LATEST_GAME_LOOKUP_PAGE,
    HOME_LATEST_GAME_LOOKUP_SIZE,
  } from './model';
  import { HomeLatestGameCard } from './ui';

  // Клиентская загрузка, как у новостей: блок ниже сгиба и не должен держать
  // ответ главной в ожидании сервиса игр.
  const {
    data: gamesPage,
    status,
    refresh,
  } = await useAsyncData(
    HOME_LATEST_GAME_DATA_KEY,
    () =>
      fetchGames(
        createEmptyGameFilter(),
        HOME_LATEST_GAME_LOOKUP_PAGE,
        HOME_LATEST_GAME_LOOKUP_SIZE,
      ),
    { lazy: true, server: false },
  );

  /**
   * Последняя созданная игра. Выдача каталога упорядочена по позиции в
   * списке, а не по дате создания (поднятая игра встаёт наверх), поэтому
   * самую свежую выбираем сами — см. `HOME_LATEST_GAME_LOOKUP_SIZE`.
   * Игры без загруженной обложки на главную не попадают: карточка панели
   * строится вокруг картинки, и пустая заглушка выглядит сломанной.
   */
  const latestGame = computed(
    () =>
      maxBy(
        (gamesPage.value?.content ?? []).filter((game) => !!game.imageUrl),
        (game) => Date.parse(game.createdAt),
      ) ?? null,
  );

  // idle тоже считаем загрузкой: при server:false до клиентского запроса
  // статус 'idle', и без этого на мгновение мелькала бы заглушка «игр нет».
  const isLoading = computed(
    () =>
      (status.value === 'pending' || status.value === 'idle')
      && !latestGame.value,
  );

  // Заглушка ошибки — только если игра так и не загрузилась. Панель не прячем,
  // как и при пустом каталоге: без неё в ряду со статьями дыра.
  const isError = computed(() => status.value === 'error' && !latestGame.value);

  const { retryNow } = useHomeLoadRetry(status, refresh);

  const { watchParticipantNames } = useParticipantNames();

  // Имя мастера живёт в core-api: сервис игр знает только идентификатор.
  watchParticipantNames(() =>
    latestGame.value ? [latestGame.value.masterId] : [],
  );
</script>

<template>
  <!--
    Панель не `fill`: высота карточки участвует в высоте ряда, поэтому она
    никогда не обрезается. С xl ряд тянет панель до низа соседей — VTTG и
    соцсетей (см. `pages/index.vue`), и разницу забирает обложка, а не
    пустота над подвалом.
  -->
  <HomePanel
    :label="HOME_LATEST_GAME_LABEL"
    :icon="HOME_LATEST_GAME_ICON"
    :to="GAMES_ROUTE"
    :link-label="HOME_LATEST_GAME_ALL_LABEL"
    body-class="flex flex-1 flex-col p-0"
  >
    <!-- Скелетон повторяет карточку — обложку и две строки, — чтобы ряд не
      прыгал, когда игра приедет -->
    <div
      v-if="isLoading"
      class="flex flex-1 flex-col"
    >
      <USkeleton
        class="aspect-video w-full rounded-none sm:aspect-3/1 xl:aspect-auto xl:min-h-32 xl:flex-1"
      />

      <div class="flex flex-col gap-2 p-3">
        <div class="flex items-center justify-between gap-2">
          <USkeleton class="h-5 w-1/2 rounded-md" />

          <USkeleton class="h-5 w-20 rounded-md" />
        </div>

        <USkeleton class="h-5 w-3/4 rounded-md" />
      </div>
    </div>

    <HomeLatestGameCard
      v-else-if="latestGame"
      :game="latestGame"
    />

    <HomeLoadError
      v-else-if="isError"
      class="m-3 flex-1"
      :retrying="status === 'pending'"
      @retry="retryNow"
    />

    <p
      v-else
      class="m-3 flex flex-1 items-center justify-center rounded-xl border border-dashed border-default px-3 py-8 text-center text-sm text-muted"
    >
      {{ HOME_LATEST_GAME_EMPTY_TEXT }}
    </p>
  </HomePanel>
</template>
