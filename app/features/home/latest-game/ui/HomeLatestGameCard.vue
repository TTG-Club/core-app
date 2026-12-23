<script setup lang="ts">
  import type { Game } from '~find-game/model';

  import { useGameSystems, useParticipantNames } from '~find-game/composables';
  import {
    GAME_COST_TYPE_COLORS,
    GAME_COST_TYPE_ICONS,
    GAME_COST_TYPE_LABELS,
    GAME_MASTER_LABEL,
    GAME_NEXT_SESSION_EMPTY,
    GAME_NEXT_SESSION_SHORT_DATE_FORMAT,
    GAME_NEXT_SESSION_SHORT_LABEL,
    GAME_SEATS_LABEL,
    GAME_TYPE_ICONS,
    getGameFormatSummary,
    getGameFreeSeatsLabel,
    getGameRoute,
    getGameScheduleShortLabel,
    getGameSeatsHint,
    getGenresLabel,
  } from '~find-game/model';
  import { GameCover, ParticipantName } from '~find-game/ui';
  import { UserAvatar } from '~ui/user-avatar';

  const { game } = defineProps<{
    game: Game;
  }>();

  // Сервис игр знает только идентификатор мастера, имя приходит из core-api.
  const { getParticipantAvatarName } = useParticipantNames();

  /** Имя мастера; null — ещё грузится. */
  const masterName = computed(() => getParticipantAvatarName(game.masterId));

  const { format } = useDayjs();

  const gameRoute = computed(() => getGameRoute(game.id));
  const genresLabel = computed(() => getGenresLabel(game));

  const costBadgeColor = computed(() => GAME_COST_TYPE_COLORS[game.costType]);

  const costBadgeIcon = computed(() => GAME_COST_TYPE_ICONS[game.costType]);

  const costLabel = computed(() => GAME_COST_TYPE_LABELS[game.costType]);

  const formatIcon = computed(() => GAME_TYPE_ICONS[game.type]);

  const formatSummary = computed(() => getGameFormatSummary(game));

  const { getGameSystemLabel } = useGameSystems();
  const systemLabel = computed(() => getGameSystemLabel(game));

  /**
   * Своей даты у игры нет — время назначается встречам, поэтому показываем
   * ближайшую. Пока встреча не назначена, её место занимает обычное
   * расписание игры, а без него подпись прямо говорит, что даты нет.
   */
  const nextSessionLabel = computed(() => {
    const startsAt = game.nextSession?.startsAt;

    if (startsAt) {
      return format(startsAt, GAME_NEXT_SESSION_SHORT_DATE_FORMAT);
    }

    return game.schedule
      ? getGameScheduleShortLabel(game.schedule)
      : GAME_NEXT_SESSION_EMPTY;
  });

  /** Дата или расписание выделены, их отсутствие приглушено */
  const nextSessionClass = computed(() =>
    game.nextSession?.startsAt || game.schedule ? 'text-toned' : 'text-muted',
  );

  /** Подпись «Мастер» в строке заменена короной — полное имя остаётся в подсказке */
  const masterHint = computed(() =>
    masterName.value
      ? `${GAME_MASTER_LABEL}: ${masterName.value}`
      : GAME_MASTER_LABEL,
  );

  const seatsHint = computed(() => getGameSeatsHint(game));

  const freeSeatsLabel = computed(() => getGameFreeSeatsLabel(game));
</script>

<template>
  <!--
    Карточка целиком — одна ссылка на объявление: внутри нет своих кнопок,
    поэтому подложка-ссылка, как в каталоге, здесь не нужна.

    С xl ряд тянет панель до низа соседей, и разницу забирает обложка
    (`flex-1` поверх `min-h`). Ниже xl ряда нет — обложка живёт по своим
    пропорциям.
  -->
  <NuxtLink
    :to="gameRoute"
    class="group flex flex-1 flex-col no-underline"
  >
    <div
      class="relative aspect-video overflow-hidden sm:aspect-3/1 xl:aspect-auto xl:min-h-32 xl:flex-1"
    >
      <!-- Обложка вынута в слой: так она заполняет рамку любой пропорции, а
        не навязывает свои 16:9 (и заглушка остаётся по центру) -->
      <div class="absolute inset-0">
        <GameCover
          :image-url="game.imageUrl"
          :alt="game.title"
          :game-type="game.type"
          class="h-full transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-black/5"
      />

      <UBadge
        class="absolute top-2 right-2"
        size="sm"
        variant="solid"
        :color="costBadgeColor"
        :icon="costBadgeIcon"
        :label="costLabel"
      />

      <!-- Жанры переехали сюда из тела карточки: по смыслу они из той же
        строки «какая это игра», что формат и длительность -->
      <div
        class="absolute inset-x-0 bottom-0 flex items-center gap-1.5 px-3 pb-2.5 text-xs font-medium text-white"
      >
        <UIcon
          :name="formatIcon"
          class="size-4 shrink-0"
        />

        <span class="truncate [text-shadow:0_1px_3px_#000000a6]">
          {{ formatSummary }}

          <template v-if="genresLabel">
            <span
              aria-hidden="true"
              class="text-white/50"
            >
              ·
            </span>

            {{ genresLabel }}
          </template>
        </span>
      </div>
    </div>

    <!--
      Две строки вместо четырёх: название и система разнесены по краям, а
      дата, мастер и места идут одной строкой значков. Подписи к значкам
      остались для скринридера (`sr-only`) и в подсказках.
    -->
    <div class="flex flex-col gap-2 p-3">
      <div class="flex items-start justify-between gap-2">
        <h3
          class="line-clamp-2 min-w-0 text-base leading-snug font-semibold text-highlighted transition-colors group-hover:text-primary"
        >
          {{ game.title }}
        </h3>

        <UBadge
          class="mt-0.5 shrink-0"
          color="primary"
          variant="subtle"
          size="sm"
          :label="systemLabel"
        />
      </div>

      <div
        class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted"
      >
        <span class="flex max-w-full shrink-0 items-center gap-1.5">
          <UIcon
            name="tabler:calendar-event"
            class="size-4 shrink-0"
          />

          <span class="sr-only">{{ GAME_NEXT_SESSION_SHORT_LABEL }}:</span>

          <span
            class="truncate font-medium"
            :class="nextSessionClass"
          >
            {{ nextSessionLabel }}
          </span>
        </span>

        <span
          class="flex min-w-0 items-center gap-1.5"
          :title="masterHint"
        >
          <span class="sr-only">{{ GAME_MASTER_LABEL }}:</span>

          <!-- Аватарка встала на место значка короны и того же размера: строка
            тесная, и лишняя ширина обрезала бы имя мастера. «Мастер» остаётся
            в подсказке и для скринридера -->
          <UserAvatar
            :user-id="game.masterId"
            :name="masterName"
            size="3xs"
            class="shrink-0"
          />

          <span class="truncate font-medium text-toned">
            <ParticipantName :user-id="game.masterId" />
          </span>
        </span>

        <span
          class="ml-auto flex shrink-0 items-center gap-1.5 tabular-nums"
          :title="seatsHint"
        >
          <UIcon
            name="tabler:user"
            class="size-4 shrink-0"
          />

          <span class="sr-only">{{ GAME_SEATS_LABEL }}:</span>

          {{ freeSeatsLabel }}
        </span>
      </div>
    </div>
  </NuxtLink>
</template>
