import type {
  CityOption,
  CopyGameSessionRequest,
  CreateGameInvitationsRequest,
  CreateGameRegistrationRequest,
  CreateGameReportRequest,
  CreateGameRequest,
  CreateGameReviewRequest,
  CreateGameSessionRequest,
  CreateGameSessionSeriesRequest,
  FavoriteGame,
  FindGameNotification,
  FindGameProblemDetail,
  FindGameUserProfile,
  Follow,
  Game,
  GameFinance,
  GameInvitation,
  GameParticipant,
  GamePersonalRole,
  GameRegistration,
  GameReport,
  GameReview,
  GameSearchFilter,
  GameSession,
  GameStatus,
  GameSystemOption,
  MasterPublicProfile,
  PendingReview,
  PlayerPublicProfile,
  ReceivedGameInvitation,
  RegistrationDecision,
  Reputation,
  ReviewTarget,
  SessionAttendanceStatus,
  SessionParticipant,
  SpringPage,
  UpdateFindGameProfileRequest,
  UpdateGameRequest,
  UpdateGameSessionRequest,
  UserByNickname,
} from './types';

import { StatusCodes } from 'http-status-codes';
import { FetchError } from 'ofetch';

import {
  BOOKMARKED_PLAYERS_API_PATH,
  CITIES_API_PATH,
  FAVORITE_GAMES_API_PATH,
  FIND_GAME_PROFILE_API_PATH,
  FIND_GAME_SESSION_EXPIRED_MESSAGE,
  FIND_GAME_UNKNOWN_ERROR_MESSAGE,
  FOLLOWED_MASTERS_API_PATH,
  GAME_FAVORITE_PATH_SUFFIX,
  GAME_REPORTS_API_PATH,
  GAME_SYSTEMS_API_PATH,
  GAMES_API_PATH,
  GENRES_API_PATH,
  INVITATIONS_API_PATH,
  MASTER_PROFILE_API_PATH,
  MODERATION_GAMES_API_PATH,
  NOTIFICATIONS_API_PATH,
  OWN_REPUTATION_API_PATH,
  PENDING_REVIEWS_API_PATH,
  PLAYER_BOOKMARK_API_PATH,
  PLAYER_PROFILE_API_PATH,
  RETRY_AFTER_PREFIX,
  USER_BY_NICKNAME_API_PATH,
} from './constants';
import { toGameSearchQuery } from './filters';
import {
  createGameReportRequestSchema,
  createGameRequestSchema,
  gameParticipantsSchema,
  parseCities,
  parseFavoriteGames,
  parseFindGameProfile,
  parseFollows,
  parseGame,
  parseGameInvitations,
  parseGameJoinLinkCode,
  parseGameRegistration,
  parseGameRegistrations,
  parseGameReportsPage,
  parseGameReview,
  parseGameReviews,
  parseGameSession,
  parseGameSessions,
  parseGamesPage,
  parseGameSystems,
  parseGenres,
  parseMasterProfile,
  parseNotification,
  parseNotificationsPage,
  parsePendingReviews,
  parsePlayerProfile,
  parseProblemDetail,
  parseReceivedGameInvitation,
  parseReputation,
  parseReviewTargets,
  parseSessionParticipant,
  parseSessionParticipants,
  parseUnreadNotifications,
  parseUserByNickname,
} from './schemas';
import { getWaitLabel } from './utils';

/* ------------------------------------------------------------------ */
/* Ошибки                                                              */
/* ------------------------------------------------------------------ */

/**
 * HTTP-статус отказа сервиса.
 * @param error Пойманная ошибка.
 */
export function getFindGameStatus(error: unknown): number | undefined {
  if (error instanceof FetchError) {
    return error.statusCode ?? error.response?.status;
  }

  return undefined;
}

/**
 * Разбирает тело отказа в `ProblemDetail`. Сервис отвечает по RFC 7807, и
 * готовый русский текст лежит в `detail`.
 * @param error Пойманная ошибка.
 */
function getFindGameProblem(error: unknown): FindGameProblemDetail {
  if (error instanceof FetchError) {
    return parseProblemDetail(error.data);
  }

  return parseProblemDetail(null);
}

/**
 * Человекочитаемое сообщение об ошибке сервиса.
 * @param error Пойманная ошибка.
 * @param fallback Текст, если сервис ничего внятного не прислал.
 */
export function getFindGameErrorMessage(
  error: unknown,
  fallback: string = FIND_GAME_UNKNOWN_ERROR_MESSAGE,
): string {
  const problem = getFindGameProblem(error);

  // Отказ по норме попыток сервис объясняет моментом «можно с такого-то
  // времени». Человеку нужен срок, а не дата в UTC.
  if (problem.availableAt) {
    const wait = getWaitLabel(problem.availableAt);

    if (wait) {
      return `${RETRY_AFTER_PREFIX} ${wait}`;
    }
  }

  if (problem.detail) {
    return problem.detail;
  }

  if (problem.title) {
    return problem.title;
  }

  // Отказ без тела (401 от сервиса, сбой прокси) объясняем сами: текст
  // `FetchError` — это метод, путь и статус запроса, человеку он ни о чём
  // не говорит.
  if (getFindGameStatus(error) === StatusCodes.UNAUTHORIZED) {
    return FIND_GAME_SESSION_EXPIRED_MESSAGE;
  }

  return fallback;
}

/* ------------------------------------------------------------------ */
/* Пути                                                                */
/* ------------------------------------------------------------------ */

/**
 * Путь одной игры.
 * @param gameId Идентификатор игры.
 */
function gamePath(gameId: string): string {
  return `${GAMES_API_PATH}/${gameId}`;
}

/**
 * Путь отметки игры в избранном.
 * @param gameId Идентификатор игры.
 */
function gameFavoritePath(gameId: string): string {
  return `${gamePath(gameId)}/${GAME_FAVORITE_PATH_SUFFIX}`;
}

/**
 * Путь сессий игры.
 * @param gameId Идентификатор игры.
 */
function sessionsPath(gameId: string): string {
  return `${gamePath(gameId)}/sessions`;
}

/**
 * Путь заявок в игру: игрок записывается в игру целиком.
 * @param gameId Идентификатор игры.
 */
function registrationsPath(gameId: string): string {
  return `${gamePath(gameId)}/registrations`;
}

/**
 * Путь жалоб на конкретную игру.
 * @param gameId Идентификатор игры.
 */
function gameReportsPath(gameId: string): string {
  return `${gamePath(gameId)}/reports`;
}

/**
 * Путь модераторских действий над одной игрой.
 * @param gameId Идентификатор игры.
 */
function gameModerationPath(gameId: string): string {
  return `${MODERATION_GAMES_API_PATH}/${gameId}`;
}

/**
 * Путь всех игр мастера, которому принадлежит указанная игра, — для
 * модераторского скрытия по жалобе.
 * @param gameId Идентификатор игры, на которую пожаловались.
 */
function masterGamesModerationPath(gameId: string): string {
  return `${gameModerationPath(gameId)}/master-games`;
}

/**
 * Путь состава сессии: присутствие и оплата живут у встречи.
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 */
function participantsPath(gameId: string, sessionId: string): string {
  return `${sessionsPath(gameId)}/${sessionId}/participants`;
}

/* ------------------------------------------------------------------ */
/* Игры                                                                */
/* ------------------------------------------------------------------ */

/**
 * Страница публичного каталога игр. Порядок задаёт сервис — на клиенте выдача
 * не пересортировывается.
 * @param filter Условия поиска.
 * @param page Номер страницы с нуля.
 * @param size Размер страницы.
 * @param fetcher Запросчик страницы: на сервере нужен `useRequestFetch()`,
 * иначе куки сессии не доедут до прокси и отбор по избранному вернёт пустую
 * выдачу — каталог гостю открыт, а список отметок личный.
 */
export async function fetchGames(
  filter: GameSearchFilter,
  page: number,
  size: number,
  fetcher: ReturnType<typeof useRequestFetch> = $fetch,
): Promise<SpringPage<Game>> {
  const response = await fetcher(GAMES_API_PATH, {
    method: 'GET',
    query: toGameSearchQuery(filter, page, size),
    retry: 0,
  });

  return parseGamesPage(response);
}

/**
 * Страница собственных игр мастера: и публичные, и приватные, в любом статусе.
 * Публичный поиск сюда не годится — приватные игры в него не попадают.
 * @param page Номер страницы с нуля.
 * @param size Размер страницы.
 */
export async function fetchMyGames(
  page: number,
  size: number,
  statuses: ReadonlyArray<GameStatus> = [],
  role: GamePersonalRole = 'ALL',
): Promise<SpringPage<Game>> {
  const response = await $fetch(`${GAMES_API_PATH}/my`, {
    method: 'GET',
    // Без отбора сервис не отдаёт отменённые: они не состоялись, и в общем
    // списке своих игр им место только по прямому запросу.
    query: {
      page,
      size,
      role,
      ...(statuses.length ? { status: statuses } : {}),
    },
    retry: 0,
  });

  return parseGamesPage(response);
}

/**
 * Одна игра. Для приватной игры обязателен код приглашения — без него сервис
 * отвечает 404, как и на несуществующую.
 * @param gameId Идентификатор игры.
 * @param inviteCode Код приглашения из адреса страницы.
 * @param fetcher Запросчик страницы: на сервере нужен `useRequestFetch()`,
 * чтобы прокси получил авторизационную cookie модератора.
 */
export async function fetchGame(
  gameId: string,
  inviteCode: string | null,
  fetcher: ReturnType<typeof useRequestFetch> = $fetch,
): Promise<Game> {
  const response = await fetcher(gamePath(gameId), {
    method: 'GET',
    query: { inviteCode: inviteCode || undefined },
    retry: 0,
  });

  return parseGame(response);
}

/**
 * Создаёт игру. Тело проверяется схемой перед отправкой: ограничения те же,
 * что у сервиса, поэтому очевидные ошибки видны сразу в форме.
 * @param request Параметры новой игры.
 */
export async function createGame(request: CreateGameRequest): Promise<Game> {
  const response = await $fetch(GAMES_API_PATH, {
    method: 'POST',
    body: createGameRequestSchema.parse(request),
    retry: 0,
  });

  return parseGame(response);
}

/**
 * Изменяет свою игру. Правки уходят целиком и проверяются той же схемой, что и
 * создание: форма у них общая, значит и ограничения совпадают.
 * @param gameId Идентификатор игры.
 * @param request Новые параметры игры.
 */
export async function updateGame(
  gameId: string,
  request: UpdateGameRequest,
): Promise<Game> {
  const response = await $fetch(gamePath(gameId), {
    method: 'PUT',
    body: createGameRequestSchema.parse(request),
    retry: 0,
  });

  return parseGame(response);
}

/**
 * Отмечает игру несостоявшейся. Отдельный исход, а не разновидность
 * завершения: по завершённым играм мастера видно, что он действительно провёл.
 * @param gameId Идентификатор игры.
 */
export async function cancelGame(gameId: string): Promise<void> {
  await $fetch(`${GAMES_API_PATH}/${gameId}/cancel`, {
    method: 'PATCH',
    retry: 0,
  });
}

/**
 * Завершает свою игру: после этого мастер без подписки может создать следующую.
 * @param gameId Идентификатор игры.
 */
export async function closeGame(gameId: string): Promise<void> {
  await $fetch(`${gamePath(gameId)}/close`, { method: 'PATCH', retry: 0 });
}

/**
 * Поднимает свою открытую публичную игру в начало каталога.
 * При слишком раннем запросе сервис отвечает 429 и кладёт время следующей
 * попытки в `availableAt`.
 * @param gameId Идентификатор игры.
 */
export async function raiseGame(gameId: string): Promise<Game> {
  const response = await $fetch(`${gamePath(gameId)}/raise`, {
    method: 'PATCH',
    retry: 0,
  });

  return parseGame(response);
}

/**
 * Подтверждает, что своя игра ещё актуальна: снимает срок автоотмены.
 * @param gameId Идентификатор игры.
 */
export async function keepGameActive(gameId: string): Promise<Game> {
  const response = await $fetch(`${gamePath(gameId)}/keep-active`, {
    method: 'PATCH',
    retry: 0,
  });

  return parseGame(response);
}

/**
 * Публичный профиль мастера: рассказ о себе и счётчики его игр.
 * @param masterId Идентификатор мастера.
 */
export async function fetchMasterProfile(
  masterId: string,
): Promise<MasterPublicProfile> {
  const response = await $fetch(`${MASTER_PROFILE_API_PATH}/${masterId}`, {
    retry: 0,
  });

  return parseMasterProfile(response);
}

/**
 * Публичный профиль игрока: рассказ о себе и число сыгранных встреч.
 *
 * Оценок в нём нет: отзывы об игроках — разговор мастеров между собой, и
 * мастер читает их через заявку в свою игру.
 *
 * @param playerId Идентификатор игрока.
 */
export async function fetchPlayerProfile(
  playerId: string,
): Promise<PlayerPublicProfile> {
  const response = await $fetch(`${PLAYER_PROFILE_API_PATH}/${playerId}`, {
    retry: 0,
  });

  return parsePlayerProfile(response);
}

/**
 * Отзывы о мастере: их читают в его профиле до всякой заявки.
 * @param masterId Идентификатор мастера.
 */
export async function fetchMasterReviews(
  masterId: string,
): Promise<Array<GameReview>> {
  const response = await $fetch(
    `${MASTER_PROFILE_API_PATH}/${masterId}/reviews`,
    {
      retry: 0,
    },
  );

  return parseGameReviews(response);
}

/**
 * Своя репутация игрока: доля оценок без текстов и авторов.
 *
 * Игрок знает, где стоит, но не идёт выяснять отношения с конкретным
 * мастером — иначе отзывы стали бы осторожными и бесполезными.
 */
export async function fetchOwnReputation(): Promise<Reputation> {
  const response = await $fetch(OWN_REPUTATION_API_PATH, { retry: 0 });

  return parseReputation(response);
}

/**
 * Ставит оценку участнику игры; повторная правит свою же, пока та не
 * раскрыта.
 *
 * Пока не ответила вторая сторона, оценка видна только автору — иначе
 * увидевший первым отвечал бы тем же.
 *
 * @param gameId Идентификатор игры.
 * @param request Кого и как оценили.
 */
export async function submitGameReview(
  gameId: string,
  request: CreateGameReviewRequest,
): Promise<GameReview> {
  const response = await $fetch(`${GAMES_API_PATH}/${gameId}/reviews`, {
    method: 'POST',
    body: request,
    retry: 0,
  });

  return parseGameReview(response);
}

/**
 * Кого пользователь вправе оценить в игре, со своими оценками. Пусто —
 * оценивать пока некого.
 *
 * @param gameId Идентификатор игры.
 */
export async function fetchReviewTargets(
  gameId: string,
): Promise<Array<ReviewTarget>> {
  const response = await $fetch(`${GAMES_API_PATH}/${gameId}/reviews`, {
    retry: 0,
  });

  return parseReviewTargets(response);
}

/** Игры, где пользователь ещё не оценил тех, с кем играл. */
export async function fetchPendingReviews(): Promise<Array<PendingReview>> {
  const response = await $fetch(PENDING_REVIEWS_API_PATH, { retry: 0 });

  return parsePendingReviews(response);
}

/**
 * Репутация игрока для мастера, разбирающего его заявку. Сервис отдаёт её
 * только мастеру игры и только пока игрок в неё просится.
 *
 * @param gameId Идентификатор игры.
 * @param playerId Идентификатор игрока.
 */
export async function fetchPlayerReputation(
  gameId: string,
  playerId: string,
): Promise<Reputation> {
  const response = await $fetch(
    `${GAMES_API_PATH}/${gameId}/players/${playerId}/reputation`,
    { retry: 0 },
  );

  return parseReputation(response);
}

/**
 * Отзывы об игроке для мастера, разбирающего его заявку.
 * @param gameId Идентификатор игры.
 * @param playerId Идентификатор игрока.
 */
export async function fetchPlayerReviews(
  gameId: string,
  playerId: string,
): Promise<Array<GameReview>> {
  const response = await $fetch(
    `${GAMES_API_PATH}/${gameId}/players/${playerId}/reviews`,
    { retry: 0 },
  );

  return parseGameReviews(response);
}

/**
 * Отмечает мастера: его новые игры будут приходить уведомлением.
 * @param masterId Идентификатор мастера.
 */
export async function followMaster(masterId: string): Promise<void> {
  await $fetch(`${MASTER_PROFILE_API_PATH}/${masterId}/follow`, {
    method: 'PUT',
    retry: 0,
  });
}

/**
 * Снимает отметку с мастера.
 * @param masterId Идентификатор мастера.
 */
export async function unfollowMaster(masterId: string): Promise<void> {
  await $fetch(`${MASTER_PROFILE_API_PATH}/${masterId}/follow`, {
    method: 'DELETE',
    retry: 0,
  });
}

/**
 * Отмечает игрока, чтобы звать его в свои игры. Сервис принимает отметку
 * только о том, кто уже просился в игру этого мастера.
 * @param playerId Идентификатор игрока.
 */
export async function bookmarkPlayer(playerId: string): Promise<void> {
  await $fetch(`${PLAYER_BOOKMARK_API_PATH}/${playerId}/bookmark`, {
    method: 'PUT',
    retry: 0,
  });
}

/**
 * Снимает отметку с игрока.
 * @param playerId Идентификатор игрока.
 */
export async function unbookmarkPlayer(playerId: string): Promise<void> {
  await $fetch(`${PLAYER_BOOKMARK_API_PATH}/${playerId}/bookmark`, {
    method: 'DELETE',
    retry: 0,
  });
}

/**
 * Откладывает игру в избранное. Повторная отметка сервису не мешает: он
 * отвечает тем же успехом, ничего не меняя.
 * @param gameId Идентификатор игры.
 */
export async function addFavoriteGame(gameId: string): Promise<void> {
  await $fetch(gameFavoritePath(gameId), {
    method: 'PUT',
    retry: 0,
  });
}

/**
 * Убирает игру из избранного. Снятие отсутствующей отметки сервис тоже
 * принимает: звёздочку гасят и на игре, которой уже нет.
 * @param gameId Идентификатор игры.
 */
export async function removeFavoriteGame(gameId: string): Promise<void> {
  await $fetch(gameFavoritePath(gameId), {
    method: 'DELETE',
    retry: 0,
  });
}

/** Отмеченные игры — свежие сверху; только идентификаторы, без карточек. */
export async function fetchFavoriteGames(): Promise<Array<FavoriteGame>> {
  const response = await $fetch(FAVORITE_GAMES_API_PATH, { retry: 0 });

  return parseFavoriteGames(response);
}

/** Отмеченные мастера — свежие сверху. */
export async function fetchFollowedMasters(): Promise<Array<Follow>> {
  const response = await $fetch(FOLLOWED_MASTERS_API_PATH, { retry: 0 });

  return parseFollows(response);
}

/** Отмеченные игроки — свежие сверху. */
export async function fetchBookmarkedPlayers(): Promise<Array<Follow>> {
  const response = await $fetch(BOOKMARKED_PLAYERS_API_PATH, { retry: 0 });

  return parseFollows(response);
}

/**
 * Зовёт отмеченного игрока в свою игру.
 *
 * Приглашение — уведомление со ссылкой, а не место в составе: заявку игрок
 * подаёт сам.
 *
 * @param gameId Идентификатор игры.
 * @param playerId Идентификатор игрока.
 */
export async function invitePlayer(
  gameId: string,
  playerId: string,
): Promise<void> {
  await $fetch(`${GAMES_API_PATH}/${gameId}/invites`, {
    method: 'POST',
    body: { playerId },
    retry: 0,
  });
}

/**
 * Подсказки городов из справочника сервиса.
 *
 * Пустой запрос отдаёт крупнейшие города — с них и начинают выбор.
 *
 * @param query Начало названия города.
 */
export async function fetchCities(query: string): Promise<Array<CityOption>> {
  const response = await $fetch(CITIES_API_PATH, {
    query: query ? { q: query } : undefined,
    retry: 0,
  });

  return parseCities(response);
}

/**
 * Загружает весь список жанров: запрос без начала названия сервис отдаёт
 * целиком. Жанра не из списка в нём нет — его мастер пишет отдельным полем.
 */
export async function fetchGenres(): Promise<Array<string>> {
  const response = await $fetch(GENRES_API_PATH);

  return parseGenres(response);
}

/** Загружает все игровые системы, доступные для создания и поиска игр. */
export async function fetchGameSystems(): Promise<Array<GameSystemOption>> {
  const response = await $fetch(GAME_SYSTEMS_API_PATH);

  return parseGameSystems(response);
}

/**
 * Закрывает набор в игру досрочно: группа собрана, и новые заявки мастеру не
 * нужны. Сервис отвечает 400, пока не набран минимум для старта.
 * @param gameId Идентификатор игры.
 */
export async function closeGameRecruitment(gameId: string): Promise<Game> {
  const response = await $fetch(`${gamePath(gameId)}/recruitment/close`, {
    method: 'PATCH',
    retry: 0,
  });

  return parseGame(response);
}

/**
 * Открывает набор снова. Сервис отвечает 400, если свободных мест нет.
 * @param gameId Идентификатор игры.
 */
export async function openGameRecruitment(gameId: string): Promise<Game> {
  const response = await $fetch(`${gamePath(gameId)}/recruitment/open`, {
    method: 'PATCH',
    retry: 0,
  });

  return parseGame(response);
}

/**
 * Мягко удаляет игру (администратор или модератор): игра исчезает из поиска и
 * становится недоступна по прямой ссылке и коду приглашения.
 * @param gameId Идентификатор игры.
 * @param reason Причина для административного аудита.
 */
export async function deleteGame(
  gameId: string,
  reason: string,
): Promise<void> {
  await $fetch(gamePath(gameId), {
    method: 'DELETE',
    body: { reason },
    retry: 0,
  });
}

/**
 * Отправляет жалобу на чужое объявление.
 * @param gameId Идентификатор игры.
 * @param request Причина и комментарий жалобы.
 */
export async function reportGame(
  gameId: string,
  request: CreateGameReportRequest,
): Promise<void> {
  await $fetch(gameReportsPath(gameId), {
    method: 'POST',
    body: createGameReportRequestSchema.parse(request),
    retry: 0,
  });
}

/**
 * Загружает очередь жалоб на объявления для модератора.
 *
 * @param page Номер страницы, считая с нуля.
 * @param size Размер страницы.
 * @param fetcher Запросчик страницы: на сервере нужен `useRequestFetch()`,
 * иначе куки сессии не доедут до прокси и очередь придёт пустой с 401.
 */
export async function fetchGameReports(
  page: number,
  size: number,
  fetcher: ReturnType<typeof useRequestFetch> = $fetch,
): Promise<SpringPage<GameReport>> {
  const response = await fetcher(GAME_REPORTS_API_PATH, {
    query: { page, size },
    retry: 0,
  });

  return parseGameReportsPage(response);
}

/**
 * Скрывает все активные игры мастера, которому принадлежит указанная игра.
 * @param gameId Идентификатор игры, на которую пожаловались.
 */
export async function deleteAllMasterGamesByReport(
  gameId: string,
): Promise<void> {
  await $fetch(masterGamesModerationPath(gameId), {
    method: 'DELETE',
    retry: 0,
  });
}

/**
 * Отменяет модераторское скрытие игры.
 * @param gameId Идентификатор игры.
 */
export async function restoreGameByReport(gameId: string): Promise<void> {
  await $fetch(`${gameModerationPath(gameId)}/restore`, {
    method: 'PATCH',
    retry: 0,
  });
}

/* ------------------------------------------------------------------ */
/* Сессии                                                              */
/* ------------------------------------------------------------------ */

/**
 * Сессии игры. Требует входа: гостю сервис список сессий не отдаёт.
 * Для приватной игры не-владельцу нужен код приглашения.
 * @param gameId Идентификатор игры.
 * @param inviteCode Код приглашения из адреса страницы.
 */
export async function fetchGameSessions(
  gameId: string,
  inviteCode: string | null,
): Promise<Array<GameSession>> {
  const response = await $fetch(sessionsPath(gameId), {
    method: 'GET',
    query: { inviteCode: inviteCode || undefined },
    retry: 0,
  });

  return parseGameSessions(response);
}

/**
 * Создаёт сессию игры (только мастер-владелец).
 * @param gameId Идентификатор игры.
 * @param request Параметры сессии.
 */
export async function createGameSession(
  gameId: string,
  request: CreateGameSessionRequest,
): Promise<GameSession> {
  const response = await $fetch(sessionsPath(gameId), {
    method: 'POST',
    body: request,
    retry: 0,
  });

  return parseGameSession(response);
}

/**
 * Создаёт серию сессий по расписанию (только мастер-владелец).
 * @param gameId Идентификатор игры.
 * @param request Расписание серии.
 * @returns Созданные встречи в порядке времени.
 */
export async function createGameSessionSeries(
  gameId: string,
  request: CreateGameSessionSeriesRequest,
): Promise<Array<GameSession>> {
  const response = await $fetch(`${sessionsPath(gameId)}/series`, {
    method: 'POST',
    body: request,
    retry: 0,
  });

  return parseGameSessions(response);
}

/**
 * Создаёт сессию копированием предыдущей. Переносятся стоимость, условия
 * оплаты и принятые игроки; присутствие каждого сбрасывается на «не буду».
 * @param gameId Идентификатор игры.
 * @param sourceSessionId Сессия-источник.
 * @param request Дата новой сессии и необязательное название.
 */
export async function copyGameSession(
  gameId: string,
  sourceSessionId: string,
  request: CopyGameSessionRequest,
): Promise<GameSession> {
  const response = await $fetch(
    `${sessionsPath(gameId)}/${sourceSessionId}/copy`,
    { method: 'POST', body: request, retry: 0 },
  );

  return parseGameSession(response);
}

/**
 * Правит назначенную сессию: название, время и длительность. При смене
 * времени сервис сбрасывает отметки присутствия и уведомляет игроков.
 *
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 * @param request Новые название, время и длительность.
 */
export async function updateGameSession(
  gameId: string,
  sessionId: string,
  request: UpdateGameSessionRequest,
): Promise<GameSession> {
  const response = await $fetch(`${sessionsPath(gameId)}/${sessionId}`, {
    method: 'PATCH',
    body: request,
    retry: 0,
  });

  return parseGameSession(response);
}

/**
 * Переводит сессию в «идёт».
 *
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 */
export async function startGameSession(
  gameId: string,
  sessionId: string,
): Promise<GameSession> {
  const response = await $fetch(`${sessionsPath(gameId)}/${sessionId}/start`, {
    method: 'PATCH',
    retry: 0,
  });

  return parseGameSession(response);
}

/**
 * Отменяет сессию: она не состоялась. От завершения отличается только
 * исходом, но игроку разница важна — по завершённым видно, что было сыграно.
 *
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 */
export async function cancelGameSession(
  gameId: string,
  sessionId: string,
): Promise<GameSession> {
  const response = await $fetch(`${sessionsPath(gameId)}/${sessionId}/cancel`, {
    method: 'PATCH',
    retry: 0,
  });

  return parseGameSession(response);
}

/**
 * Завершает сессию: она сыграна. Сессия уходит из предстоящих, и места в ней
 * больше не заняты.
 *
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 */
export async function completeGameSession(
  gameId: string,
  sessionId: string,
): Promise<GameSession> {
  const response = await $fetch(
    `${sessionsPath(gameId)}/${sessionId}/complete`,
    { method: 'PATCH', retry: 0 },
  );

  return parseGameSession(response);
}

/* ------------------------------------------------------------------ */
/* Уведомления                                                         */
/* ------------------------------------------------------------------ */

/**
 * Лента уведомлений: свежие сверху.
 * @param page Номер страницы с нуля.
 * @param size Размер страницы.
 */
export async function fetchNotifications(
  page: number,
  size: number,
): Promise<SpringPage<FindGameNotification>> {
  const response = await $fetch(NOTIFICATIONS_API_PATH, {
    query: { page, size },
  });

  return parseNotificationsPage(response);
}

/** Сколько уведомлений не прочитано — для значка на колокольчике. */
export async function fetchUnreadNotifications(): Promise<number> {
  const response = await $fetch(`${NOTIFICATIONS_API_PATH}/unread-count`);

  return parseUnreadNotifications(response);
}

/**
 * Отмечает уведомление прочитанным.
 * @param notificationId Идентификатор уведомления.
 */
export async function markNotificationRead(
  notificationId: string,
): Promise<FindGameNotification> {
  const response = await $fetch(
    `${NOTIFICATIONS_API_PATH}/${notificationId}/read`,
    { method: 'PATCH', retry: 0 },
  );

  return parseNotification(response);
}

/** Отмечает прочитанной всю ленту. */
export async function markAllNotificationsRead(): Promise<void> {
  await $fetch(`${NOTIFICATIONS_API_PATH}/read`, {
    method: 'PATCH',
    retry: 0,
  });
}

/* ------------------------------------------------------------------ */
/* Заявки в игру                                                       */
/* ------------------------------------------------------------------ */

/**
 * Подаёт заявку в игру. Одну на игру: принятый игрок попадает во все её
 * запланированные сессии.
 *
 * @param gameId Идентификатор игры.
 * @param request Как игрок представил персонажа: лист, ссылка или имя.
 * @param inviteCode Код приглашения из адреса страницы.
 */
export async function createGameRegistration(
  gameId: string,
  request: CreateGameRegistrationRequest,
  inviteCode: string | null,
): Promise<GameRegistration> {
  const response = await $fetch(registrationsPath(gameId), {
    method: 'POST',
    query: { inviteCode: inviteCode || undefined },
    body: request,
    retry: 0,
  });

  return parseGameRegistration(response);
}

/**
 * Собственная заявка игрока.
 *
 * Отсутствие заявки сервис отдаёт как 204 — здесь это `null`, а не ошибка:
 * «заявки ещё не было» для интерфейса такое же нормальное состояние, как
 * `PENDING` или `REJECTED`.
 *
 * @param gameId Идентификатор игры.
 * @param inviteCode Код приглашения из адреса страницы.
 */
export async function fetchOwnGameRegistration(
  gameId: string,
  inviteCode: string | null,
): Promise<GameRegistration | null> {
  try {
    const response: unknown = await $fetch(`${registrationsPath(gameId)}/me`, {
      method: 'GET',
      query: { inviteCode: inviteCode || undefined },
      retry: 0,
    });

    return response === undefined ? null : parseGameRegistration(response);
  } catch (error) {
    // Старый API до обновления возвращает 404, когда заявки ещё нет.
    if (getFindGameStatus(error) === StatusCodes.NOT_FOUND) {
      return null;
    }

    throw error;
  }
}

/**
 * Отзывает собственную заявку или выводит принятого игрока из состава игры.
 *
 * @param gameId Идентификатор игры.
 */
export async function withdrawGameRegistration(gameId: string): Promise<void> {
  await $fetch(`${registrationsPath(gameId)}/me`, {
    method: 'DELETE',
    retry: 0,
  });
}

/**
 * Заявки игры со ссылками на листы персонажей (только мастер-владелец).
 * @param gameId Идентификатор игры.
 */
export async function fetchGameRegistrations(
  gameId: string,
): Promise<Array<GameRegistration>> {
  const response = await $fetch(registrationsPath(gameId), {
    method: 'GET',
    retry: 0,
  });

  return parseGameRegistrations(response);
}

/** Загружает состав для принятого игрока, не раскрывая приватные сведения заявок. */
export async function fetchGameParticipants(
  gameId: string,
): Promise<GameParticipant[]> {
  const response: unknown = await $fetch(
    `${registrationsPath(gameId)}/participants`,
    {
      method: 'GET',
      retry: 0,
    },
  );

  return gameParticipantsSchema.parse(response);
}

/**
 * Принимает или отклоняет заявку (только мастер-владелец).
 * @param gameId Идентификатор игры.
 * @param registrationId Идентификатор заявки.
 * @param decision Решение мастера.
 * @param reason Причина отказа; необязательна и осмысленна только при отказе.
 */
export async function reviewGameRegistration(
  gameId: string,
  registrationId: string,
  decision: RegistrationDecision,
  reason?: string,
): Promise<GameRegistration> {
  const response = await $fetch(
    `${registrationsPath(gameId)}/${registrationId}`,
    {
      method: 'PATCH',
      body: { decision, reason: reason || undefined },
      retry: 0,
    },
  );

  return parseGameRegistration(response);
}

/* ------------------------------------------------------------------ */
/* Участие в сессии                                                    */
/* ------------------------------------------------------------------ */

/**
 * Состав сессии (только мастер-владелец).
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 */
export async function fetchSessionParticipants(
  gameId: string,
  sessionId: string,
): Promise<Array<SessionParticipant>> {
  const response = await $fetch(participantsPath(gameId, sessionId), {
    method: 'GET',
    retry: 0,
  });

  return parseSessionParticipants(response);
}

/**
 * Собственное участие игрока в сессии; `null` — игрок не в составе.
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 * @param inviteCode Код приглашения из адреса страницы.
 */
export async function fetchOwnSessionParticipation(
  gameId: string,
  sessionId: string,
  inviteCode: string | null,
): Promise<SessionParticipant | null> {
  try {
    const response = await $fetch(`${participantsPath(gameId, sessionId)}/me`, {
      method: 'GET',
      query: { inviteCode: inviteCode || undefined },
      retry: 0,
    });

    return parseSessionParticipant(response);
  } catch (error) {
    if (getFindGameStatus(error) === StatusCodes.NOT_FOUND) {
      return null;
    }

    throw error;
  }
}

/**
 * Меняет собственное присутствие в сессии.
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 * @param attendanceStatus Новый статус присутствия.
 */
export async function updateSessionAttendance(
  gameId: string,
  sessionId: string,
  attendanceStatus: SessionAttendanceStatus,
): Promise<SessionParticipant> {
  const response = await $fetch(
    `${participantsPath(gameId, sessionId)}/me/attendance`,
    { method: 'PATCH', body: { attendanceStatus }, retry: 0 },
  );

  return parseSessionParticipant(response);
}

/**
 * Отмечает оплату участника или снимает ошибочную отметку. Доступно только
 * мастеру платной игры.
 *
 * @param gameId Идентификатор игры.
 * @param sessionId Идентификатор сессии.
 * @param playerId Идентификатор игрока.
 * @param paid Оплачено или нет.
 */
export async function updateParticipantPayment(
  gameId: string,
  sessionId: string,
  playerId: string,
  paid: boolean,
): Promise<SessionParticipant> {
  const response = await $fetch(
    `${participantsPath(gameId, sessionId)}/${playerId}/payment`,
    { method: 'PATCH', body: { paid }, retry: 0 },
  );

  return parseSessionParticipant(response);
}

/** Финансы всех участников доступны только мастеру платной игры. */
export async function fetchGameFinance(gameId: string): Promise<GameFinance> {
  return await $fetch(`${GAMES_API_PATH}/${gameId}/finance`, { retry: 0 });
}

/** Личный счёт игрока не раскрывает сведения остальных участников. */
export async function fetchOwnGameFinance(
  gameId: string,
): Promise<GameFinance> {
  return await $fetch(`${GAMES_API_PATH}/${gameId}/finance/me`, { retry: 0 });
}

/** Пополнение счёта у мастера. */
export async function topUpGameAccount(
  gameId: string,
  playerId: string,
  amount: number,
  currency: string,
): Promise<void> {
  await $fetch(
    `${GAMES_API_PATH}/${gameId}/finance/players/${playerId}/entries`,
    {
      method: 'POST',
      body: {
        operationId: crypto.randomUUID(),
        amount,
        currency,
        kind: 'TOP_UP',
      },
      retry: 0,
    },
  );
}

/** Игрок резервирует стоимость встречи из доступного депозита. */
export async function paySessionFromBalance(
  gameId: string,
  sessionId: string,
): Promise<void> {
  await $fetch(
    `${GAMES_API_PATH}/${gameId}/finance/sessions/${sessionId}/balance`,
    { method: 'POST', retry: 0 },
  );
}

/** Игрок сообщает мастеру о внешнем переводе. */
export async function claimSessionPayment(
  gameId: string,
  sessionId: string,
): Promise<void> {
  await $fetch(
    `${GAMES_API_PATH}/${gameId}/finance/sessions/${sessionId}/claim`,
    { method: 'POST', retry: 0 },
  );
}

/** Мастер подтверждает или отклоняет заявленную оплату. */
export async function confirmSessionPayment(
  gameId: string,
  sessionId: string,
  playerId: string,
  confirmed: boolean,
): Promise<void> {
  await $fetch(
    `${GAMES_API_PATH}/${gameId}/finance/sessions/${sessionId}/players/${playerId}/confirmation`,
    {
      method: 'POST',
      query: { confirmed },
      retry: 0,
    },
  );
}

/* ------------------------------------------------------------------ */
/* Профиль                                                             */
/* ------------------------------------------------------------------ */

/**
 * Профиль поиска игр. Первый запрос создаёт профиль на стороне сервиса,
 * поэтому отдельного «создать» не существует.
 */
export async function fetchFindGameProfile(): Promise<FindGameUserProfile> {
  const response = await $fetch(FIND_GAME_PROFILE_API_PATH, {
    method: 'GET',
    retry: 0,
  });

  return parseFindGameProfile(response);
}

/**
 * Сохраняет профиль. Анкеты Мастера и Игрока независимы, но сервис принимает
 * их только вместе, поэтому обе уходят в каждом запросе.
 * @param request Тело обновления профиля.
 */
export async function updateFindGameProfile(
  request: UpdateFindGameProfileRequest,
): Promise<FindGameUserProfile> {
  const response = await $fetch(FIND_GAME_PROFILE_API_PATH, {
    method: 'PUT',
    body: request,
    retry: 0,
  });

  return parseFindGameProfile(response);
}

/* ------------------------------------------------------------------ */
/* Приглашения мастера                                                 */
/* ------------------------------------------------------------------ */

/**
 * Путь к приглашениям игры.
 * @param gameId Идентификатор игры.
 */
function invitationsPath(gameId: string): string {
  return `${gamePath(gameId)}/invitations`;
}

/**
 * Находит пользователя сайта по нику — отображаемому имени или логину.
 * Имена живут в core-api, поэтому и спрашиваем его, а не find-game-api.
 *
 * @param nickname Ник, который ввёл мастер.
 * @returns Пользователь; `null`, если такого ника нет.
 */
export async function findUserByNickname(
  nickname: string,
): Promise<UserByNickname | null> {
  try {
    const response = await $fetch(USER_BY_NICKNAME_API_PATH, {
      query: { nickname },
      retry: 0,
    });

    return parseUserByNickname(response);
  } catch (error) {
    if (getFindGameStatus(error) === StatusCodes.NOT_FOUND) {
      return null;
    }

    throw error;
  }
}

/**
 * Зовёт людей в свою игру: по почте уходит письмо, игрокам сайта —
 * уведомление. Каждое приглашение держит свободное место, пока на него не
 * ответят.
 *
 * @param gameId Идентификатор игры.
 * @param request Адреса и игроки.
 */
export async function createGameInvitations(
  gameId: string,
  request: CreateGameInvitationsRequest,
): Promise<Array<GameInvitation>> {
  const response = await $fetch(invitationsPath(gameId), {
    method: 'POST',
    body: request,
    retry: 0,
  });

  return parseGameInvitations(response);
}

/**
 * Приглашения своей игры: свежие сверху.
 * @param gameId Идентификатор игры.
 */
export async function fetchGameInvitations(
  gameId: string,
): Promise<Array<GameInvitation>> {
  const response = await $fetch(invitationsPath(gameId), { retry: 0 });

  return parseGameInvitations(response);
}

/**
 * Отзывает неотвеченное приглашение, освобождая место.
 * @param gameId Идентификатор игры.
 * @param invitationId Идентификатор приглашения.
 */
export async function cancelGameInvitation(
  gameId: string,
  invitationId: string,
): Promise<void> {
  await $fetch(`${invitationsPath(gameId)}/${invitationId}`, {
    method: 'DELETE',
    retry: 0,
  });
}

/**
 * Своё неотвеченное приглашение в игру — по нику. Отсутствие сервис отдаёт
 * как 204, здесь это `null`.
 *
 * @param gameId Идентификатор игры.
 */
export async function fetchOwnGameInvitation(
  gameId: string,
): Promise<ReceivedGameInvitation | null> {
  const response: unknown = await $fetch(`${invitationsPath(gameId)}/me`, {
    retry: 0,
  });

  return response === undefined || response === null || response === ''
    ? null
    : parseReceivedGameInvitation(response);
}

/**
 * Приглашение по токену из письма. Читается и без входа на сайт.
 * @param token Токен из ссылки.
 */
export async function fetchGameInvitationByToken(
  token: string,
): Promise<ReceivedGameInvitation> {
  const response = await $fetch(`${INVITATIONS_API_PATH}/by-token`, {
    query: { token },
    retry: 0,
  });

  return parseReceivedGameInvitation(response);
}

/**
 * Принимает приглашение: игрок сразу входит в состав игры.
 *
 * @param invitationId Идентификатор приглашения.
 * @param token Токен из письма; у приглашения по нику — `null`.
 * @param request Как игрок представил персонажа и как с ним связаться.
 */
export async function acceptGameInvitation(
  invitationId: string,
  token: string | null,
  request: CreateGameRegistrationRequest,
): Promise<GameRegistration> {
  const response = await $fetch(
    `${INVITATIONS_API_PATH}/${invitationId}/accept`,
    {
      method: 'POST',
      query: { token: token || undefined },
      body: request,
      retry: 0,
    },
  );

  return parseGameRegistration(response);
}

/**
 * Отказывается от приглашения, освобождая место. По токену из письма — и
 * без входа на сайт.
 *
 * @param invitationId Идентификатор приглашения.
 * @param token Токен из письма; у приглашения по нику — `null`.
 */
export async function declineGameInvitation(
  invitationId: string,
  token: string | null,
): Promise<void> {
  await $fetch(`${INVITATIONS_API_PATH}/${invitationId}/decline`, {
    method: 'POST',
    query: { token: token || undefined },
    retry: 0,
  });
}

/**
 * Ссылка быстрого входа своей игры.
 * @param gameId Игра мастера.
 * @returns Код ссылки; `null` — ссылка выключена.
 */
export async function fetchGameJoinLink(
  gameId: string,
): Promise<string | null> {
  const response = await $fetch(`${gamePath(gameId)}/join-link`);

  return parseGameJoinLinkCode(response);
}

/**
 * Выпускает новую ссылку быстрого входа; прежняя перестаёт работать.
 * @param gameId Игра мастера.
 * @returns Код новой ссылки.
 */
export async function regenerateGameJoinLink(
  gameId: string,
): Promise<string | null> {
  const response = await $fetch(`${gamePath(gameId)}/join-link`, {
    method: 'POST',
    retry: 0,
  });

  return parseGameJoinLinkCode(response);
}

/**
 * Выключает ссылку быстрого входа.
 * @param gameId Игра мастера.
 */
export async function disableGameJoinLink(gameId: string): Promise<void> {
  await $fetch(`${gamePath(gameId)}/join-link`, {
    method: 'DELETE',
    retry: 0,
  });
}

/**
 * Входит в игру по ссылке быстрого входа: игрок сразу принят, без листа
 * персонажа и контактов.
 *
 * @param gameId Игра.
 * @param code Код из ссылки.
 */
export async function joinGameByLink(
  gameId: string,
  code: string,
): Promise<GameRegistration> {
  const response = await $fetch(`${registrationsPath(gameId)}/join`, {
    method: 'POST',
    query: { code },
    retry: 0,
  });

  return parseGameRegistration(response);
}
