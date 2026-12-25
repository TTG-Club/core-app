import type {
  CityOption,
  FavoriteGame,
  FindGameNotification,
  FindGameProblemDetail,
  FindGameUserProfile,
  Follow,
  Game,
  GameInvitation,
  GameRegistration,
  GameReport,
  GameReview,
  GameSession,
  GameSystemOption,
  MasterPublicProfile,
  PendingReview,
  PlayerPublicProfile,
  ReceivedGameInvitation,
  Reputation,
  ReviewTarget,
  SessionParticipant,
  SpringPage,
  UserByNickname,
} from './types';

import { z } from '~/utils/zod';

import {
  CONTACT_MESSENGERS,
  GAME_AGE_MAX,
  GAME_AGE_MIN,
  GAME_ALLOWED_SOURCE_MAX_LENGTH,
  GAME_ALLOWED_SOURCES_MAX_COUNT,
  GAME_CITY_MAX_LENGTH,
  GAME_COST_TYPES,
  GAME_CUSTOM_SYSTEM_CODE,
  GAME_CUSTOM_SYSTEM_MAX_LENGTH,
  GAME_DESCRIPTION_MAX_LENGTH,
  GAME_DURATION_TYPES,
  GAME_FORM_FREE_PRICE_ERROR,
  GAME_FORM_MASTER_CHAT_ERROR,
  GAME_FORM_REQUIRED_ERROR,
  GAME_GENRE_MAX_LENGTH,
  GAME_GENRES_MAX_COUNT,
  GAME_INVITATION_STATUSES,
  GAME_ONLINE_PLATFORMS,
  GAME_PLAYERS_MAX,
  GAME_PLAYERS_MIN,
  GAME_REPORT_MAX_DETAILS_LENGTH,
  GAME_REPORT_REASONS,
  GAME_REQUIREMENTS_MAX_LENGTH,
  GAME_SCHEDULE_FREQUENCIES,
  GAME_SCHEDULE_TIME_LENGTH,
  GAME_SCHEDULE_TIME_PATTERN,
  GAME_SESSION_STATUSES,
  GAME_STARTING_LEVEL_MAX,
  GAME_STARTING_LEVEL_MIN,
  GAME_STATUSES,
  GAME_TITLE_MAX_LENGTH,
  GAME_TYPES,
  GAME_URL_MAX_LENGTH,
  GAME_VENUE_MAX_LENGTH,
  GAME_VISIBILITIES,
  NOTIFICATION_TYPES,
  PROFILE_ABOUT_MAX_LENGTH,
  PROFILE_BIRTH_YEAR_MAX,
  PROFILE_BIRTH_YEAR_MIN,
  PROFILE_EXPERIENCE_MAX,
  PROFILE_EXPERIENCE_MIN,
  PROFILE_GENDERS,
  REVIEW_KINDS,
  SESSION_ATTENDANCE_STATUSES,
  SESSION_CURRENCY_PATTERN,
  SESSION_PAYMENT_TYPES,
  SESSION_PRICE_MIN,
  SESSION_REGISTRATION_STATUSES,
  SESSION_WEEKDAYS,
} from './constants';

export const gameParticipantsSchema = z.array(
  z.object({
    playerId: z.string().uuid(),
    characterName: z.string().nullable(),
    nextSession: z
      .object({
        id: z.string().uuid(),
        startsAt: z.string().datetime({ offset: true }),
        estimatedDurationMinutes: z.number().int().positive().nullable(),
        attendanceStatus: z.enum(SESSION_ATTENDANCE_STATUSES),
      })
      .nullable(),
  }),
);

/* ------------------------------------------------------------------ */
/* Примитивы                                                           */
/* ------------------------------------------------------------------ */

/**
 * Момент времени от сервиса. Jackson отдаёт `Instant` ISO-строкой, но при смене
 * настроек сериализации он может приехать числом (миллисекунды epoch), поэтому
 * оба варианта приводятся к ISO-строке. Непригодное значение становится пустой
 * строкой — дата просто не показывается, а форма значения пишется в консоль,
 * чтобы изменение контракта не потерялось молча.
 * @param value Сырое значение из ответа сервиса.
 */
function normalizeInstant(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }

  if (value != null) {
    consola.warn('[find-game] Неизвестный формат даты от сервиса:', value);
  }

  return '';
}

/**
 * `.optional()` здесь обязателен: `z.unknown()` с `transform` внутри объекта
 * считается обязательным ключом, и ответ без него не разбирается целиком.
 * А сервис ключи как раз опускает — `@JsonInclude(NON_NULL)` вырезает `paidAt`
 * у неоплаченной заявки и `availableAt` у любого отказа, кроме 429.
 */
const instantSchema = z.unknown().optional().transform(normalizeInstant);

const nullableInstantSchema = z
  .unknown()
  .optional()
  .transform((value) => (value == null ? null : normalizeInstant(value)));

const uuidSchema = z.string().min(1);

/**
 * Число от сервиса. `BigDecimal` Jackson отдаёт числом, но при
 * `WRITE_BIGDECIMAL_AS_PLAIN` — строкой, поэтому принимаем оба варианта.
 */
const decimalSchema = z.coerce.number().finite();

/* ------------------------------------------------------------------ */
/* Профиль мастера                                                     */
/* ------------------------------------------------------------------ */

const masterProfileResponseSchema = z.object({
  userId: uuidSchema,
  about: z.string().nullish().catch(null),
  tabletopExperienceYears: z.coerce.number().int().nullish().catch(null),
  recruitingGames: z.coerce.number().int().catch(0),
  closedGames: z.coerce.number().int().catch(0),
  cancelledGames: z.coerce.number().int().catch(0),
  completedSessions: z.coerce.number().int().catch(0),
  recommended: z.coerce.number().int().catch(0),
  reviews: z.coerce.number().int().catch(0),
});

/**
 * Разбирает публичный профиль мастера.
 * @param input Сырой ответ сервиса.
 */
export function parseMasterProfile(input: unknown): MasterPublicProfile {
  const parsed = masterProfileResponseSchema.parse(input);

  return {
    userId: parsed.userId,
    about: parsed.about ?? null,
    tabletopExperienceYears: parsed.tabletopExperienceYears ?? null,
    recruitingGames: parsed.recruitingGames,
    closedGames: parsed.closedGames,
    cancelledGames: parsed.cancelledGames,
    completedSessions: parsed.completedSessions,
    recommended: parsed.recommended,
    reviews: parsed.reviews,
  };
}

/* ------------------------------------------------------------------ */
/* Профиль игрока                                                      */
/* ------------------------------------------------------------------ */

const playerProfileResponseSchema = z.object({
  userId: uuidSchema,
  about: z.string().nullish().catch(null),
  tabletopExperienceYears: z.coerce.number().int().nullish().catch(null),
  playedSessions: z.coerce.number().int().catch(0),
});

/**
 * Разбирает публичный профиль игрока.
 * @param input Сырой ответ сервиса.
 */
export function parsePlayerProfile(input: unknown): PlayerPublicProfile {
  const parsed = playerProfileResponseSchema.parse(input);

  return {
    userId: parsed.userId,
    about: parsed.about ?? null,
    tabletopExperienceYears: parsed.tabletopExperienceYears ?? null,
    playedSessions: parsed.playedSessions,
  };
}

/* ------------------------------------------------------------------ */
/* Оценки за игру                                                      */
/* ------------------------------------------------------------------ */

const gameReviewResponseSchema = z.object({
  id: uuidSchema,
  gameId: uuidSchema,
  authorId: uuidSchema,
  targetId: uuidSchema,
  kind: z.enum(REVIEW_KINDS).catch('MASTER_REVIEW'),
  recommended: z.boolean().catch(false),
  comment: z.string().nullish().catch(null),
  createdAt: instantSchema,
});

const reputationResponseSchema = z.object({
  userId: uuidSchema,
  recommended: z.coerce.number().int().catch(0),
  total: z.coerce.number().int().catch(0),
});

const reviewTargetResponseSchema = z.object({
  targetId: uuidSchema,
  kind: z.enum(REVIEW_KINDS),
  review: gameReviewResponseSchema.nullish().catch(null),
  editable: z.boolean().catch(false),
});

const pendingReviewResponseSchema = z.object({
  gameId: uuidSchema,
  gameTitle: z.string(),
  kind: z.enum(REVIEW_KINDS),
  targetIds: z.array(uuidSchema).catch([]),
});

/**
 * Приводит разобранный ответ к доменной оценке.
 * @param parsed Результат разбора ответа сервиса.
 */
function toGameReview(
  parsed: z.infer<typeof gameReviewResponseSchema>,
): GameReview {
  return {
    id: parsed.id,
    gameId: parsed.gameId,
    authorId: parsed.authorId,
    targetId: parsed.targetId,
    kind: parsed.kind,
    recommended: parsed.recommended,
    comment: parsed.comment ?? null,
    createdAt: parsed.createdAt,
  };
}

/**
 * Разбирает одну оценку.
 * @param input Сырой ответ сервиса.
 */
export function parseGameReview(input: unknown): GameReview {
  return toGameReview(gameReviewResponseSchema.parse(input));
}

/**
 * Разбирает список оценок, отсеивая битые записи поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseGameReviews(input: unknown): Array<GameReview> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = gameReviewResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Оценка не прошла разбор:', item);

      return [];
    }

    return [toGameReview(parsed.data)];
  });
}

/**
 * Разбирает, кого пользователь вправе оценить в игре, отсеивая битые записи
 * поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseReviewTargets(input: unknown): Array<ReviewTarget> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = reviewTargetResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Цель оценки не прошла разбор:', item);

      return [];
    }

    return [
      {
        targetId: parsed.data.targetId,
        kind: parsed.data.kind,
        review: parsed.data.review ? toGameReview(parsed.data.review) : null,
        editable: parsed.data.editable,
      },
    ];
  });
}

/**
 * Разбирает игры, ждущие оценки, отсеивая битые записи поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parsePendingReviews(input: unknown): Array<PendingReview> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = pendingReviewResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Ждущая оценки игра не прошла разбор:', item);

      return [];
    }

    return [parsed.data];
  });
}

/* ------------------------------------------------------------------ */
/* Отметки участников                                                  */
/* ------------------------------------------------------------------ */

const followResponseSchema = z.object({
  userId: uuidSchema,
  createdAt: instantSchema,
});

/**
 * Разбирает список отметок, отсеивая битые записи поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseFollows(input: unknown): Array<Follow> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = followResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Отметка не прошла разбор:', item);

      return [];
    }

    return [parsed.data];
  });
}

const favoriteGameResponseSchema = z.object({
  gameId: uuidSchema,
  createdAt: instantSchema,
});

/**
 * Разбирает список избранных игр, отсеивая битые записи поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseFavoriteGames(input: unknown): Array<FavoriteGame> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = favoriteGameResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Отметка игры не прошла разбор:', item);

      return [];
    }

    return [parsed.data];
  });
}

/**
 * Разбирает репутацию участника.
 * @param input Сырой ответ сервиса.
 */
export function parseReputation(input: unknown): Reputation {
  return reputationResponseSchema.parse(input);
}

/* ------------------------------------------------------------------ */
/* Справочник городов                                                  */
/* ------------------------------------------------------------------ */

const cityResponseSchema = z.object({
  name: z.string().min(1),
  region: z.string().nullish().catch(null),
  country: z.string().catch(''),
});

/**
 * Разбирает подсказки городов. Битая запись выкидывается по одной: из-за неё
 * список подсказок не должен пропадать целиком.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseCities(input: unknown): Array<CityOption> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = cityResponseSchema.safeParse(item);

    return parsed.success
      ? [
          {
            name: parsed.data.name,
            region: parsed.data.region ?? null,
            country: parsed.data.country,
          },
        ]
      : [];
  });
}

/* ------------------------------------------------------------------ */
/* Справочник игровых систем                                          */
/* ------------------------------------------------------------------ */

const gameSystemResponseSchema = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(120),
});

/**
 * Разбирает игровые системы из сервиса. Некорректная отдельная запись не
 * должна скрывать остальные варианты выбора.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseGameSystems(input: unknown): Array<GameSystemOption> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((entry) => {
    const parsed = gameSystemResponseSchema.safeParse(entry);

    return parsed.success ? [parsed.data] : [];
  });
}

/* ------------------------------------------------------------------ */
/* Справочник жанров                                                   */
/* ------------------------------------------------------------------ */

const genreResponseSchema = z.object({
  name: z.string().trim().min(1).max(GAME_GENRE_MAX_LENGTH),
});

/**
 * Разбирает список жанров. Битая запись выкидывается по одной: из-за неё не
 * должны пропасть остальные варианты выбора.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseGenres(input: unknown): Array<string> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((entry) => {
    const parsed = genreResponseSchema.safeParse(entry);

    return parsed.success ? [parsed.data.name] : [];
  });
}

/* ------------------------------------------------------------------ */
/* Игра                                                                */
/* ------------------------------------------------------------------ */

/**
 * Ближайшая встреча в ответе об игре. Сборки сервиса без этого подсчёта поля
 * не отдают, поэтому вся запись необязательна: карточка тогда показывает
 * «дата не назначена», а не ломается. А вот испорченная дата запись роняет:
 * по ней считается расписание, и подставлять вместо неё пустое место значит
 * молча показывать не тот день.
 */
const nextGameSessionSchema = z.object({
  id: uuidSchema,
  startsAt: z.string().datetime({ offset: true }).nullable(),
  estimatedDurationMinutes: z.coerce.number().int().nullish().catch(null),
  priceAmount: decimalSchema.nullish().catch(null),
  priceCurrency: z.string().nullish().catch(null),
});

/** Обычное расписание игры. Незнакомый день или время строку не роняют. */
const gameScheduleSchema = z.object({
  frequency: z.enum(GAME_SCHEDULE_FREQUENCIES),
  daysOfWeek: z.array(z.enum(SESSION_WEEKDAYS)).nullish().catch(null),
  timeOfDay: z
    .string()
    .regex(GAME_SCHEDULE_TIME_PATTERN)
    .transform((time) => time.slice(0, GAME_SCHEDULE_TIME_LENGTH))
    .nullish()
    .catch(null),
});

const gameResponseSchema = z.object({
  myRegistrationStatus: z.enum(SESSION_REGISTRATION_STATUSES).nullish(),
  // Без идентификаторов запись бесполезна: по ним строятся ссылки и права.
  id: uuidSchema,
  masterId: uuidSchema,
  title: z.string().catch(''),
  system: z.string().min(1).catch(''),
  customSystem: z.string().nullish().catch(null),
  imageUrl: z.string().nullish().catch(null),
  virtualTableUrl: z.string().nullish().catch(null),
  // Сборки сервиса, которые ещё отдают ссылку на стол всем, признака не
  // присылают: ссылка тогда видна и так, а пояснение не нужно.
  hasVirtualTable: z.boolean().catch(false),
  onlinePlatform: z.enum(GAME_ONLINE_PLATFORMS).nullish().catch(null),
  masterChatUrl: z.string().nullish().catch(null),
  gameChatUrl: z.string().nullish().catch(null),
  genres: z.array(z.string()).nullish().catch(null),
  customGenre: z.string().nullish().catch(null),
  description: z.string().catch(''),
  requirements: z.string().catch(''),
  allowedSources: z.array(z.string()).nullish().catch(null),
  type: z.enum(GAME_TYPES).catch('ONLINE'),
  city: z.string().nullish().catch(null),
  venue: z.string().nullish().catch(null),
  playersToStart: z.coerce.number().int().catch(GAME_PLAYERS_MIN),
  maxPlayers: z.coerce.number().int().catch(GAME_PLAYERS_MIN),
  // Занятые места ближайшей сессии. Сборки сервиса без этого подсчёта поля
  // не отдают — тогда карточка показывает пустые места, а не ломается.
  takenSeats: z.coerce.number().int().nullish().catch(null),
  approvedSeats: z.coerce.number().int().nullish().catch(null),
  minAge: z.coerce.number().int().nullish().catch(null),
  maxAge: z.coerce.number().int().nullish().catch(null),
  startingLevel: z.coerce.number().int().catch(GAME_STARTING_LEVEL_MIN),
  crossplayAllowed: z.boolean().catch(false),
  requiresCompletePlayerProfile: z.boolean().catch(false),
  // У игр, заведённых до выбора мессенджеров, и на старой сборке сервиса
  // списка нет — контакты в заявке тогда не нужны.
  contactMessengers: z.array(z.enum(CONTACT_MESSENGERS)).nullish().catch(null),
  recruitmentClosed: z.boolean().catch(false),
  status: z.enum(GAME_STATUSES).catch('OPEN'),
  durationType: z.enum(GAME_DURATION_TYPES).catch('CAMPAIGN'),
  // Старые сборки сервиса и игры, заведённые до расписания, его не отдают.
  schedule: gameScheduleSchema.nullish().catch(null),
  costType: z.enum(GAME_COST_TYPES).catch('FREE'),
  visibility: z.enum(GAME_VISIBILITIES).catch('PUBLIC'),
  // Публичные ответы код приглашения вырезают — здесь он появляется только
  // при создании игры и в собственной выдаче мастера.
  inviteCode: z.string().nullish().catch(null),
  // Цена игры по умолчанию. Старые сборки сервиса и игры, заведённые до неё,
  // поля не отдают — тогда карточка пишет «Не указано».
  priceAmount: decimalSchema.nullish().catch(null),
  priceCurrency: z.string().nullish().catch(null),
  paymentType: z.enum(SESSION_PAYMENT_TYPES).nullish().catch(null),
  nextSession: nextGameSessionSchema.nullish(),
  createdAt: instantSchema,
  // Поле сборок сервиса с поднятием игр: на старой сборке его просто нет.
  listPositionAt: nullableInstantSchema,
  updatedAt: instantSchema,
  // Срок автоотмены брошенной игры. Приходит только мастеру и только когда
  // ему задан вопрос об актуальности.
  autoCancelAt: nullableInstantSchema,
});

/**
 * Приводит разобранный ответ к доменной игре: `null` вместо `undefined` и
 * массив источников вместо необязательного поля.
 * @param parsed Результат разбора ответа сервиса.
 */
function toGame(parsed: z.infer<typeof gameResponseSchema>): Game {
  return {
    myRegistrationStatus: parsed.myRegistrationStatus ?? null,
    id: parsed.id,
    masterId: parsed.masterId,
    title: parsed.title,
    system: parsed.system,
    customSystem: parsed.customSystem ?? null,
    imageUrl: parsed.imageUrl ?? null,
    virtualTableUrl: parsed.virtualTableUrl ?? null,
    hasVirtualTable: parsed.hasVirtualTable,
    onlinePlatform: parsed.onlinePlatform ?? null,
    masterChatUrl: parsed.masterChatUrl ?? null,
    gameChatUrl: parsed.gameChatUrl ?? null,
    genres: parsed.genres ?? [],
    customGenre: parsed.customGenre ?? null,
    description: parsed.description,
    requirements: parsed.requirements,
    allowedSources: parsed.allowedSources ?? [],
    type: parsed.type,
    city: parsed.city ?? null,
    venue: parsed.venue ?? null,
    playersToStart: parsed.playersToStart,
    maxPlayers: parsed.maxPlayers,
    takenSeats: parsed.takenSeats ?? 0,
    approvedSeats: parsed.approvedSeats ?? 0,
    minAge: parsed.minAge ?? null,
    maxAge: parsed.maxAge ?? null,
    startingLevel: parsed.startingLevel,
    crossplayAllowed: parsed.crossplayAllowed,
    requiresCompletePlayerProfile: parsed.requiresCompletePlayerProfile,
    contactMessengers: parsed.contactMessengers ?? [],
    recruitmentClosed: parsed.recruitmentClosed,
    status: parsed.status,
    durationType: parsed.durationType,
    schedule: parsed.schedule
      ? {
          frequency: parsed.schedule.frequency,
          daysOfWeek: parsed.schedule.daysOfWeek ?? [],
          timeOfDay: parsed.schedule.timeOfDay ?? null,
        }
      : null,
    costType: parsed.costType,
    visibility: parsed.visibility,
    inviteCode: parsed.inviteCode ?? null,
    priceAmount: parsed.priceAmount ?? null,
    priceCurrency: parsed.priceCurrency ?? null,
    paymentType: parsed.paymentType ?? null,
    nextSession: parsed.nextSession
      ? {
          id: parsed.nextSession.id,
          startsAt: parsed.nextSession.startsAt,
          estimatedDurationMinutes:
            parsed.nextSession.estimatedDurationMinutes ?? null,
          priceAmount: parsed.nextSession.priceAmount ?? null,
          priceCurrency: parsed.nextSession.priceCurrency ?? null,
        }
      : null,
    createdAt: parsed.createdAt,
    listPositionAt: parsed.listPositionAt,
    updatedAt: parsed.updatedAt,
    autoCancelAt: parsed.autoCancelAt,
  };
}

/**
 * Разбирает одну игру.
 * @param input Сырой ответ сервиса.
 */
export function parseGame(input: unknown): Game {
  return toGame(gameResponseSchema.parse(input));
}

/**
 * Разбирает список игр поэлементно: битая запись выкидывается по одной и
 * сообщается в консоль. `catch` на всём массиве отдал бы пустой каталог из-за
 * одной игры без идентификатора — на экране это выглядит как «ничего не
 * нашлось» при непустом счётчике.
 * @param input Сырой массив из ответа сервиса.
 */
function parseGameList(input: unknown): Array<Game> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = gameResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Игра не прошла разбор:', item);

      return [];
    }

    return [toGame(parsed.data)];
  });
}

/** Счётчики страницы: сколько всего, какая по счёту и какого размера. */
const pageMetaSchema = z.object({
  totalElements: z.coerce.number().catch(0),
  totalPages: z.coerce.number().catch(0),
  number: z.coerce.number().catch(0),
  size: z.coerce.number().catch(0),
});

/**
 * Схема страницы Spring-пагинации.
 *
 * Счётчики читаются из двух мест: Spring Boot 4 отдаёт их вложенным объектом
 * `page`, а прежние сборки клали те же поля рядом с `content`. Разбирать нужно
 * оба вида — иначе на одной из версий сервиса каталог показывает «0 игр» и
 * никогда не рисует пагинацию, хотя игры на экране есть.
 *
 * `first` и `last` в новой форме не приходят вовсе, поэтому выводятся из
 * номера страницы и их общего числа.
 *
 * @param parseContent Разбор содержимого страницы.
 */
function createPageSchema<Item>(parseContent: (input: unknown) => Array<Item>) {
  return z
    .object({
      content: z.unknown().transform(parseContent),
      page: pageMetaSchema.nullish(),
      totalElements: z.coerce.number().nullish().catch(null),
      totalPages: z.coerce.number().nullish().catch(null),
      number: z.coerce.number().nullish().catch(null),
      size: z.coerce.number().nullish().catch(null),
    })
    .transform((parsed) => {
      const meta = parsed.page;

      const totalElements = meta?.totalElements ?? parsed.totalElements ?? 0;
      const totalPages = meta?.totalPages ?? parsed.totalPages ?? 0;
      const number = meta?.number ?? parsed.number ?? 0;
      const size = meta?.size ?? parsed.size ?? 0;

      return {
        content: parsed.content,
        totalElements,
        totalPages,
        number,
        size,
        first: number <= 0,
        last: totalPages === 0 || number >= totalPages - 1,
      };
    })
    .catch({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 0,
      first: true,
      last: true,
    });
}

const gamesPageSchema = createPageSchema(parseGameList);

/**
 * Разбирает страницу игр.
 * @param input Сырой ответ сервиса.
 */
export function parseGamesPage(input: unknown): SpringPage<Game> {
  return gamesPageSchema.parse(input);
}

const gameReportResponseSchema = z.object({
  id: uuidSchema,
  gameId: uuidSchema,
  gameTitle: z.string().catch(''),
  gameDeleted: z.boolean().catch(false),
  reporterId: uuidSchema.nullable(),
  reason: z.enum(GAME_REPORT_REASONS).nullable(),
  details: z.string().nullish().catch(null),
  createdAt: instantSchema,
  gameDeletedAt: nullableInstantSchema,
  gameDeletionReason: z.string().nullish().catch(null),
});

/** Разбирает одну запись очереди жалоб. */
function toGameReport(
  parsed: z.infer<typeof gameReportResponseSchema>,
): GameReport {
  return {
    id: parsed.id,
    gameId: parsed.gameId,
    gameTitle: parsed.gameTitle,
    gameDeleted: parsed.gameDeleted,
    reporterId: parsed.reporterId,
    reason: parsed.reason,
    details: parsed.details ?? null,
    createdAt: parsed.createdAt,
    gameDeletedAt: parsed.gameDeletedAt,
    gameDeletionReason: parsed.gameDeletionReason ?? null,
  };
}

/** Разбирает жалобы по одной, не пряча всю очередь из-за битой записи. */
function parseGameReportList(input: unknown): Array<GameReport> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((report) => {
    const parsed = gameReportResponseSchema.safeParse(report);

    if (!parsed.success) {
      consola.warn('[find-game] Жалоба на игру не прошла разбор:', report);

      return [];
    }

    return [toGameReport(parsed.data)];
  });
}

const gameReportsPageSchema = createPageSchema(parseGameReportList);

/** Разбирает страницу жалоб на игры для панели модератора. */
export function parseGameReportsPage(input: unknown): SpringPage<GameReport> {
  return gameReportsPageSchema.parse(input);
}

/** Проверяет данные жалобы до отправки сервису. */
export const createGameReportRequestSchema = z.object({
  reason: z.enum(GAME_REPORT_REASONS),
  details: z.string().trim().max(GAME_REPORT_MAX_DETAILS_LENGTH).nullable(),
});

/* ------------------------------------------------------------------ */
/* Сессии                                                              */
/* ------------------------------------------------------------------ */

const gameSessionResponseSchema = z.object({
  id: uuidSchema,
  gameId: uuidSchema,
  title: z.string().catch(''),
  // Пусто у набора с открытой датой — мастер назначит время после набора.
  startsAt: nullableInstantSchema,
  estimatedDurationMinutes: z.coerce.number().int().nullish().catch(null),
  status: z.enum(GAME_SESSION_STATUSES).catch('SCHEDULED'),
  priceAmount: decimalSchema.nullish().catch(null),
  priceCurrency: z.string().nullish().catch(null),
  paymentType: z.enum(SESSION_PAYMENT_TYPES).nullish().catch(null),
  // Приходит только у завершённых встреч: от неё считается окно на оценку.
  completedAt: nullableInstantSchema,
  registeredPlayerIds: z.array(z.string()).nullish().catch(null),
  // Приходит только мастеру и участникам: по нему видно, можно ли начинать.
  confirmedPlayerIds: z.array(z.string()).nullish().catch(null),
});

/**
 * Приводит разобранный ответ к доменной сессии.
 * @param parsed Результат разбора ответа сервиса.
 */
function toGameSession(
  parsed: z.infer<typeof gameSessionResponseSchema>,
): GameSession {
  return {
    id: parsed.id,
    gameId: parsed.gameId,
    title: parsed.title,
    startsAt: parsed.startsAt,
    estimatedDurationMinutes: parsed.estimatedDurationMinutes ?? null,
    status: parsed.status,
    priceAmount: parsed.priceAmount ?? null,
    priceCurrency: parsed.priceCurrency ?? null,
    paymentType: parsed.paymentType ?? null,
    completedAt: parsed.completedAt,
    registeredPlayerIds: parsed.registeredPlayerIds ?? [],
    confirmedPlayerIds: parsed.confirmedPlayerIds ?? [],
  };
}

/**
 * Разбирает одну сессию.
 * @param input Сырой ответ сервиса.
 */
export function parseGameSession(input: unknown): GameSession {
  return toGameSession(gameSessionResponseSchema.parse(input));
}

/**
 * Разбирает список сессий, отсеивая битые записи поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseGameSessions(input: unknown): Array<GameSession> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = gameSessionResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Сессия не прошла разбор:', item);

      return [];
    }

    return [toGameSession(parsed.data)];
  });
}

/* ------------------------------------------------------------------ */
/* Заявки                                                              */
/* ------------------------------------------------------------------ */

const gameRegistrationResponseSchema = z.object({
  id: uuidSchema,
  gameId: uuidSchema,
  playerId: uuidSchema,
  characterSheetUrl: z.string().nullish().catch(null),
  characterName: z.string().nullish().catch(null),
  status: z.enum(SESSION_REGISTRATION_STATUSES).catch('PENDING'),
  rejectionReason: z.string().nullish().catch(null),
  contacts: z
    .partialRecord(z.enum(CONTACT_MESSENGERS), z.string())
    .nullish()
    .catch(null),
  createdAt: instantSchema,
  updatedAt: instantSchema,
});

/**
 * Приводит заявку к доменному виду.
 * @param parsed Результат разбора ответа сервиса.
 */
function toGameRegistration(
  parsed: z.infer<typeof gameRegistrationResponseSchema>,
): GameRegistration {
  return {
    id: parsed.id,
    gameId: parsed.gameId,
    playerId: parsed.playerId,
    characterSheetUrl: parsed.characterSheetUrl ?? null,
    characterName: parsed.characterName ?? null,
    status: parsed.status,
    rejectionReason: parsed.rejectionReason ?? null,
    contacts: parsed.contacts ?? {},
    createdAt: parsed.createdAt,
    updatedAt: parsed.updatedAt,
  };
}

/**
 * Разбирает одну заявку.
 * @param input Сырой ответ сервиса.
 */
export function parseGameRegistration(input: unknown): GameRegistration {
  return toGameRegistration(gameRegistrationResponseSchema.parse(input));
}

/**
 * Разбирает список заявок, отсеивая битые записи поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseGameRegistrations(
  input: unknown,
): Array<GameRegistration> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = gameRegistrationResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Заявка не прошла разбор:', item);

      return [];
    }

    return [toGameRegistration(parsed.data)];
  });
}

const sessionParticipantResponseSchema = z.object({
  id: uuidSchema,
  sessionId: uuidSchema,
  playerId: uuidSchema,
  attendanceStatus: z.enum(SESSION_ATTENDANCE_STATUSES).nullish().catch(null),
  paid: z.boolean().catch(false),
  paidAt: nullableInstantSchema,
  createdAt: instantSchema,
  updatedAt: instantSchema,
});

/**
 * Приводит участие к доменному виду.
 * @param parsed Результат разбора ответа сервиса.
 */
function toSessionParticipant(
  parsed: z.infer<typeof sessionParticipantResponseSchema>,
): SessionParticipant {
  return {
    id: parsed.id,
    sessionId: parsed.sessionId,
    playerId: parsed.playerId,
    attendanceStatus: parsed.attendanceStatus ?? 'UNMARKED',
    paid: parsed.paid,
    paidAt: parsed.paidAt,
    createdAt: parsed.createdAt,
    updatedAt: parsed.updatedAt,
  };
}

/**
 * Разбирает одно участие.
 * @param input Сырой ответ сервиса.
 */
export function parseSessionParticipant(input: unknown): SessionParticipant {
  return toSessionParticipant(sessionParticipantResponseSchema.parse(input));
}

/**
 * Разбирает состав сессии, отсеивая битые записи поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseSessionParticipants(
  input: unknown,
): Array<SessionParticipant> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = sessionParticipantResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Участие не прошло разбор:', item);

      return [];
    }

    return [toSessionParticipant(parsed.data)];
  });
}

/* ------------------------------------------------------------------ */
/* Уведомления                                                         */
/* ------------------------------------------------------------------ */

const notificationResponseSchema = z.object({
  id: uuidSchema,
  type: z.enum(NOTIFICATION_TYPES),
  gameId: uuidSchema,
  gameTitle: z.string().catch(''),
  sessionId: uuidSchema.nullish().catch(null),
  sessionTitle: z.string().nullish().catch(null),
  readAt: nullableInstantSchema,
  createdAt: instantSchema,
});

/**
 * Приводит уведомление к доменному виду.
 * @param parsed Результат разбора ответа сервиса.
 */
function toNotification(
  parsed: z.infer<typeof notificationResponseSchema>,
): FindGameNotification {
  return {
    id: parsed.id,
    type: parsed.type,
    gameId: parsed.gameId,
    gameTitle: parsed.gameTitle,
    sessionId: parsed.sessionId ?? null,
    sessionTitle: parsed.sessionTitle ?? null,
    readAt: parsed.readAt,
    createdAt: parsed.createdAt,
  };
}

/**
 * Разбирает одно уведомление.
 * @param input Сырой ответ сервиса.
 */
export function parseNotification(input: unknown): FindGameNotification {
  return toNotification(notificationResponseSchema.parse(input));
}

/**
 * Разбирает список уведомлений, отсеивая битые записи поштучно: одно
 * непонятное уведомление не должно ронять всю ленту.
 * @param input Сырой массив из ответа сервиса.
 */
function parseNotificationList(input: unknown): Array<FindGameNotification> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = notificationResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Уведомление не прошло разбор:', item);

      return [];
    }

    return [toNotification(parsed.data)];
  });
}

const notificationsPageSchema = createPageSchema(parseNotificationList);

/**
 * Разбирает страницу уведомлений.
 * @param input Сырой ответ сервиса.
 */
export function parseNotificationsPage(
  input: unknown,
): SpringPage<FindGameNotification> {
  return notificationsPageSchema.parse(input);
}

const unreadNotificationsSchema = z.object({
  unread: z.coerce.number().int().catch(0),
});

/**
 * Разбирает счётчик непрочитанных.
 * @param input Сырой ответ сервиса.
 */
export function parseUnreadNotifications(input: unknown): number {
  return unreadNotificationsSchema.parse(input).unread;
}

/* ------------------------------------------------------------------ */
/* Профиль                                                             */
/* ------------------------------------------------------------------ */

const userProfileResponseSchema = z.object({
  userId: uuidSchema,
  birthYear: z.coerce.number().int().nullish().catch(null),
  gender: z.enum(PROFILE_GENDERS).nullish().catch(null),
  tabletopExperienceYears: z.coerce.number().int().nullish().catch(null),
  master: z.object({ about: z.string().nullish().catch(null) }).nullish(),
  player: z.object({ about: z.string().nullish().catch(null) }).nullish(),
  createdAt: instantSchema,
  updatedAt: instantSchema,
});

/**
 * Разбирает профиль поиска игр. Две анкеты независимы, поэтому пустой `about`
 * одной из них не должен ронять разбор второй.
 * @param input Сырой ответ сервиса.
 */
export function parseFindGameProfile(input: unknown): FindGameUserProfile {
  const parsed = userProfileResponseSchema.parse(input);

  return {
    userId: parsed.userId,
    birthYear: parsed.birthYear ?? null,
    gender: parsed.gender ?? null,
    tabletopExperienceYears: parsed.tabletopExperienceYears ?? null,
    masterAbout: parsed.master?.about ?? '',
    playerAbout: parsed.player?.about ?? '',
    createdAt: parsed.createdAt,
    updatedAt: parsed.updatedAt,
  };
}

/* ------------------------------------------------------------------ */
/* Тела запросов                                                       */
/* ------------------------------------------------------------------ */

/** Необязательная строка: пустая и пробельная превращаются в `undefined`. */
function optionalTrimmed(max: number) {
  return z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || undefined)
    .optional();
}

/**
 * Похожа ли строка на полную ссылку, по которой можно перейти. Ник вроде
 * `@master` и адрес без протокола не подходят: в объявлении контакт — ссылка.
 * @param value Проверяемая строка.
 */
function isWebLink(value: string): boolean {
  if (!URL.canParse(value)) {
    return false;
  }

  const { protocol, hostname } = new URL(value);

  return /^https?:$/.test(protocol) && /[^.]\.[^.]/.test(hostname);
}

/** Поля цены игры по умолчанию: у платной игры нужны все, у бесплатной ни одного. */
const GAME_PRICE_FIELDS = [
  'priceAmount',
  'priceCurrency',
  'paymentType',
] as const;

export const createGameRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(GAME_TITLE_MAX_LENGTH),
    system: z.string().trim().min(1).max(30),
    customSystem: optionalTrimmed(GAME_CUSTOM_SYSTEM_MAX_LENGTH),
    imageUrl: optionalTrimmed(GAME_URL_MAX_LENGTH),
    virtualTableUrl: optionalTrimmed(GAME_URL_MAX_LENGTH),
    onlinePlatform: z.enum(GAME_ONLINE_PLATFORMS).optional(),
    masterChatUrl: z
      .string()
      .trim()
      .min(1, { abort: true })
      .max(GAME_URL_MAX_LENGTH)
      .refine(isWebLink, GAME_FORM_MASTER_CHAT_ERROR),
    gameChatUrl: optionalTrimmed(GAME_URL_MAX_LENGTH),
    genres: z
      .array(z.string().trim().min(1).max(GAME_GENRE_MAX_LENGTH))
      .max(GAME_GENRES_MAX_COUNT)
      .optional(),
    customGenre: optionalTrimmed(GAME_GENRE_MAX_LENGTH),
    description: z.string().trim().min(1).max(GAME_DESCRIPTION_MAX_LENGTH),
    requirements: z.string().trim().min(1).max(GAME_REQUIREMENTS_MAX_LENGTH),
    allowedSources: z
      .array(z.string().trim().min(1).max(GAME_ALLOWED_SOURCE_MAX_LENGTH))
      .max(GAME_ALLOWED_SOURCES_MAX_COUNT)
      .optional(),
    type: z.enum(GAME_TYPES),
    city: optionalTrimmed(GAME_CITY_MAX_LENGTH),
    venue: optionalTrimmed(GAME_VENUE_MAX_LENGTH),
    playersToStart: z
      .number()
      .int()
      .min(GAME_PLAYERS_MIN)
      .max(GAME_PLAYERS_MAX),
    maxPlayers: z.number().int().min(GAME_PLAYERS_MIN).max(GAME_PLAYERS_MAX),
    minAge: z.number().int().min(GAME_AGE_MIN).max(GAME_AGE_MAX).optional(),
    maxAge: z.number().int().min(GAME_AGE_MIN).max(GAME_AGE_MAX).optional(),
    startingLevel: z
      .number()
      .int()
      .min(GAME_STARTING_LEVEL_MIN)
      .max(GAME_STARTING_LEVEL_MAX),
    crossplayAllowed: z.boolean(),
    requiresCompletePlayerProfile: z.boolean(),
    contactMessengers: z
      .array(z.enum(CONTACT_MESSENGERS))
      .max(CONTACT_MESSENGERS.length)
      .optional(),
    durationType: z.enum(GAME_DURATION_TYPES),
    schedule: z
      .object({
        frequency: z.enum(GAME_SCHEDULE_FREQUENCIES).optional(),
        daysOfWeek: z.array(z.enum(SESSION_WEEKDAYS)).optional(),
        timeOfDay: z.string().regex(GAME_SCHEDULE_TIME_PATTERN).optional(),
      })
      .optional(),
    costType: z.enum(GAME_COST_TYPES),
    visibility: z.enum(GAME_VISIBILITIES),
    priceAmount: z.number().int().min(SESSION_PRICE_MIN).optional(),
    priceCurrency: z.string().regex(SESSION_CURRENCY_PATTERN).optional(),
    paymentType: z.enum(SESSION_PAYMENT_TYPES).optional(),
  })
  .check((context) => {
    const game = context.value;

    // Цену платной игры видно до первой встречи, поэтому сервис требует её
    // целиком; у бесплатной игры цены нет вовсе, и сервис такую цену отвергает.
    const isPaid = game.costType === 'PAID';

    for (const field of GAME_PRICE_FIELDS) {
      const isSet = game[field] !== undefined;

      if (isPaid === isSet) {
        continue;
      }

      context.issues.push({
        code: 'custom',
        input: game[field],
        path: [field],
        message: isPaid ? GAME_FORM_REQUIRED_ERROR : GAME_FORM_FREE_PRICE_ERROR,
      });
    }

    // Без названия своей системы игроку не понять, во что играют: сервис
    // такую игру отвергает.
    if (game.system === GAME_CUSTOM_SYSTEM_CODE && !game.customSystem) {
      context.issues.push({
        code: 'custom',
        input: game.customSystem,
        path: ['customSystem'],
        message: GAME_FORM_REQUIRED_ERROR,
      });
    }

    if (game.playersToStart > game.maxPlayers) {
      context.issues.push({
        code: 'custom',
        input: game.playersToStart,
        path: ['playersToStart'],
        message: 'Для старта нужно не больше игроков, чем максимум',
      });
    }

    if (
      game.minAge != null
      && game.maxAge != null
      && game.minAge > game.maxAge
    ) {
      context.issues.push({
        code: 'custom',
        input: game.minAge,
        path: ['minAge'],
        message: 'Минимальный возраст не может превышать максимальный',
      });
    }

    // Город — признак офлайн-игры: сервис отвергает его у ONLINE, а у TEXT
    // он смысла не имеет, поэтому и там не пропускаем.
    if (game.type !== 'OFFLINE' && game.city) {
      context.issues.push({
        code: 'custom',
        input: game.city,
        path: ['city'],
        message: 'Город указывается только для игр вживую',
      });
    }
  });

export const findGameProfileRequestSchema = z.object({
  birthYear: z
    .number()
    .int()
    .min(PROFILE_BIRTH_YEAR_MIN)
    .max(PROFILE_BIRTH_YEAR_MAX)
    .nullable(),
  gender: z.enum(PROFILE_GENDERS),
  tabletopExperienceYears: z
    .number()
    .int()
    .min(PROFILE_EXPERIENCE_MIN)
    .max(PROFILE_EXPERIENCE_MAX)
    .nullable(),
  master: z.object({ about: z.string().max(PROFILE_ABOUT_MAX_LENGTH) }),
  player: z.object({ about: z.string().max(PROFILE_ABOUT_MAX_LENGTH) }),
});

/* ------------------------------------------------------------------ */
/* ProblemDetail                                                       */
/* ------------------------------------------------------------------ */

const problemDetailSchema = z.object({
  type: z.string().nullish().catch(null),
  title: z.string().nullish().catch(null),
  status: z.coerce.number().nullish().catch(null),
  detail: z.string().nullish().catch(null),
  errors: z.record(z.string(), z.string()).nullish().catch(null),
  availableAt: nullableInstantSchema,
});

/**
 * Разбирает тело ошибки сервиса. Тело может быть чем угодно (пустым, HTML от
 * прокси), поэтому разбор не бросает — вызывающий получит пустой
 * `ProblemDetail` и покажет общий текст.
 * @param input Сырое тело ответа с ошибкой.
 */
export function parseProblemDetail(input: unknown): FindGameProblemDetail {
  const parsed = problemDetailSchema.safeParse(input);

  if (!parsed.success) {
    return {
      type: null,
      title: null,
      status: null,
      detail: null,
      errors: null,
      availableAt: null,
    };
  }

  return {
    type: parsed.data.type ?? null,
    title: parsed.data.title ?? null,
    status: parsed.data.status ?? null,
    detail: parsed.data.detail ?? null,
    errors: parsed.data.errors ?? null,
    availableAt: parsed.data.availableAt,
  };
}

/* ------------------------------------------------------------------ */
/* Приглашения мастера                                                 */
/* ------------------------------------------------------------------ */

const gameInvitationResponseSchema = z.object({
  id: uuidSchema,
  gameId: uuidSchema,
  playerId: uuidSchema.nullish().catch(null),
  email: z.string().nullish().catch(null),
  status: z.enum(GAME_INVITATION_STATUSES),
  createdAt: instantSchema,
  respondedAt: nullableInstantSchema,
});

/**
 * Приводит приглашение к доменному виду.
 * @param parsed Результат разбора ответа сервиса.
 */
function toGameInvitation(
  parsed: z.infer<typeof gameInvitationResponseSchema>,
): GameInvitation {
  return {
    id: parsed.id,
    gameId: parsed.gameId,
    playerId: parsed.playerId ?? null,
    email: parsed.email ?? null,
    status: parsed.status,
    createdAt: parsed.createdAt,
    respondedAt: parsed.respondedAt,
  };
}

/**
 * Разбирает список приглашений, отсеивая битые записи поштучно.
 * @param input Сырой массив из ответа сервиса.
 */
export function parseGameInvitations(input: unknown): Array<GameInvitation> {
  if (!Array.isArray(input)) {
    return [];
  }

  return input.flatMap((item) => {
    const parsed = gameInvitationResponseSchema.safeParse(item);

    if (!parsed.success) {
      consola.warn('[find-game] Приглашение не прошло разбор:', item);

      return [];
    }

    return [toGameInvitation(parsed.data)];
  });
}

const receivedGameInvitationResponseSchema = z.object({
  id: uuidSchema,
  gameId: uuidSchema,
  gameTitle: z.string().catch(''),
  masterId: uuidSchema,
  inviteCode: uuidSchema.nullish().catch(null),
  status: z.enum(GAME_INVITATION_STATUSES),
  byEmail: z.boolean().catch(false),
  createdAt: instantSchema,
});

/**
 * Разбирает приглашение глазами приглашённого.
 * @param input Сырой ответ сервиса.
 */
export function parseReceivedGameInvitation(
  input: unknown,
): ReceivedGameInvitation {
  const parsed = receivedGameInvitationResponseSchema.parse(input);

  return {
    id: parsed.id,
    gameId: parsed.gameId,
    gameTitle: parsed.gameTitle,
    masterId: parsed.masterId,
    inviteCode: parsed.inviteCode ?? null,
    status: parsed.status,
    byEmail: parsed.byEmail,
    createdAt: parsed.createdAt,
  };
}

const userByNicknameResponseSchema = z.object({
  userId: uuidSchema,
  displayName: z.string(),
  avatarUrl: z.string().nullish().catch(null),
});

/**
 * Разбирает пользователя, найденного по нику.
 * @param input Сырой ответ core-api.
 */
export function parseUserByNickname(input: unknown): UserByNickname {
  const parsed = userByNicknameResponseSchema.parse(input);

  return {
    userId: parsed.userId,
    displayName: parsed.displayName,
    avatarUrl: parsed.avatarUrl ?? null,
  };
}

const gameJoinLinkResponseSchema = z.object({
  code: uuidSchema.nullish(),
});

/**
 * Разбирает ссылку быстрого входа глазами мастера.
 * @param input Сырой ответ сервиса.
 * @returns Код ссылки; `null` — ссылка выключена.
 */
export function parseGameJoinLinkCode(input: unknown): string | null {
  return gameJoinLinkResponseSchema.parse(input).code ?? null;
}

/** Адрес почты для приглашения — с тем же пределом длины, что и у сервиса. */
const invitationEmailSchema = z.email().max(320);

/**
 * Годится ли строка как адрес для приглашения по почте.
 * @param value Адрес, который ввёл мастер.
 */
export function isInvitationEmail(value: string): boolean {
  return invitationEmailSchema.safeParse(value).success;
}
