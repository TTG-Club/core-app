import type { RenderNode } from '~ui/markup';
import type { RatingValue } from '~ui/rating';

/** Ключ типа записи: новость или статья. */
export type ArticleType = 'NEWS' | 'ARTICLE';

/**
 * Ключ статуса записи в ОТВЕТАХ API (только для бейджа состояния). `SOCIAL_ONLY` — активная
 * запись, которая не показывается на сайте (`publishToSite: false`), а живёт
 * только в соцсетях.
 */
export type ArticleStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'ACTIVE'
  | 'SOCIAL_ONLY'
  | 'INACTIVE';

/** Режим активной публикации в редакторе: опубликовать сейчас / запланировать. */
export type ArticlePublishMode = 'now' | 'schedule';

/** Состояние публикации в редакторе (сегментированный выбор). */
export type ArticlePubState = 'draft' | 'active' | 'inactive';

/**
 * Вкладка списка в админ-панели:
 * - `published` — активные (на сайте), эндпоинт `/search`;
 * - `unpublished` — не на сайте (снятые + запланированные), `/search/unpublished`;
 * - `draft` — черновики, тот же `/search/unpublished` (разделение по `status`).
 */
export type ArticleAdminTab = 'published' | 'unpublished' | 'draft';

/**
 * Сортировка публичного листинга: по дате выхода (по умолчанию), по названию,
 * по рейтингу (средняя оценка, затем число оценок).
 */
export type ArticleSorting = 'DATE' | 'TITLE' | 'RATING';

/** Группировка листинга — у записей её нет, нужна только для меню представления. */
export type ArticleGrouping = 'NONE';

/** Значение фильтра по типу (включая «все»). */
export type ArticleTypeFilter = 'all' | ArticleType;

/** Ключ флага канала публикации в `ArticleRequest`: сайт или соцсеть. */
export type ArticlePublishChannel =
  | 'publishToSite'
  | 'publishToTelegram'
  | 'publishToDiscord'
  | 'publishToVk';

/**
 * Пинг участников Discord-канала при публикации: без пинга / `@everyone` / роль
 * server. Работает только вместе с `publishToDiscord` и только в первом сообщении
 * поста — правка новости повторно никого не пингует.
 */
export type ArticleDiscordMention = 'NONE' | 'EVERYONE' | 'SERVER';

/**
 * Вид поста в Telegram-канале:
 * - `INSTANT_VIEW` — одно сообщение с карточкой: обложка, заголовок и анонс, а полный
 *   текст открывается в Telegram по кнопке на карточке (длина поста не важна);
 * - `FULL_TEXT` — как было раньше: полный текст прямо в посте (при необходимости
 *   несколькими сообщениями), обложка над текстом или подписью к фото.
 *
 * Работает только вместе с `publishToTelegram`. `INSTANT_VIEW` без настроенного на бэке
 * шаблона Instant View автоматически публикуется как `FULL_TEXT`.
 */
export type ArticleTelegramFormat = 'INSTANT_VIEW' | 'FULL_TEXT';

/**
 * Тело запроса на создание/редактирование/предпросмотр записи, а также ответ
 * `GET /articles/{url}/raw` (форма для редактирования). Поля `preview` и
 * `content` — строки хранимой разметки (модель `MarkupEditor`).
 *
 * Публикация задаётся ДВУМЯ независимыми флагами (не `status`):
 * - `draft` — черновик: виден только в списке черновиков, недоступен на сайте и по ссылке;
 * - `active` — активность ОПУБЛИКОВАННОЙ записи (при `draft=false`): true — в общем
 *   доступе (с учётом даты), false — снята с сайта, но остаётся опубликованной (не черновик);
 * - `publishDateTime` — при `draft=false, active=true` будущая дата = запланирована,
 *   не задана = «сейчас»;
 * - `accessibleByLink` — при `draft=false, active=false` (неактивна) открыть по прямой ссылке;
 * - `publishToSite` — показывать запись на сайте. false — запись уходит только в
 *   отмеченные соцсети, в ленте сайта её нет и по адресу на сайте она не открывается;
 * - `publishToTelegram` — при сохранении продублировать новость в Telegram-канал;
 * - `telegramFormat` — вид поста в Telegram (учитывается при `publishToTelegram`);
 * - `telegramSummaryEnabled` — добавить под карточку Instant View короткую выжимку
 *   (учитывается при `telegramFormat: 'INSTANT_VIEW'`; в `FULL_TEXT` смысла нет —
 *   там весь текст новости и так в посте);
 * - `telegramSummary` — текст этой выжимки (учитывается при `telegramSummaryEnabled`).
 *   Обычный текст, НЕ разметка редактора: переносы строк сохраняются, дополнительно
 *   работают `**жирный**`, `*курсив*` и маркеры `{@...}`;
 * - `publishToDiscord` — при сохранении продублировать новость в Discord через вебхук;
 * - `discordMention` — пинг в Discord-канале при публикации (учитывается при `publishToDiscord`);
 * - `discordCompact` — компактный пост в Discord: вместо анонса и содержания уходит
 *   `discordCompactText`, а в конце поста бэк сам добавляет ссылку на новость на сайте
 *   (учитывается при `publishToDiscord`);
 * - `discordCompactText` — текст компактного поста (учитывается при `discordCompact`). Обычный
 *   текст, как у `telegramSummary`; пустой — в посте останутся заголовок и ссылка на сайт;
 * - `publishToVk` — при сохранении продублировать новость в сообщество ВКонтакте;
 * - `tags` — произвольные теги статьи (лор, механика, местность…); бэк хранит их
 *   без лишних пробелов, в нижнем регистре и без повторов;
 * - `videoUrl` — ролик YouTube / ВК Видео вместо обложки (нормализованная ссылка,
 *   см. `parseVideoUrl`); обложка `previewImageUrl` остаётся его заставкой.
 */
export interface ArticleRequest {
  url: string;
  type: ArticleType;
  draft: boolean;
  active: boolean;
  accessibleByLink: boolean;
  publishToSite: boolean;
  publishToTelegram: boolean;
  telegramFormat: ArticleTelegramFormat;
  telegramSummaryEnabled: boolean;
  telegramSummary: string;
  publishToDiscord: boolean;
  discordMention: ArticleDiscordMention;
  discordCompact: boolean;
  discordCompactText: string;
  publishToVk: boolean;
  tags: string[];
  title: string;
  previewImageUrl: string | null;
  videoUrl: string | null;
  publishDateTime: string | null;
  preview: string;
  content: string;
}

/** Элемент списков (`/search` и `/search/unpublished`). */
export interface ArticleShortResponse {
  id: string;
  url: string;
  type: ArticleType;
  typeName: string;
  draft: boolean;
  active: boolean;
  status: ArticleStatus;
  statusName: string;
  accessibleByLink: boolean;
  publishToSite: boolean;
  title: string;
  publishDateTime: string | null;
  previewImageUrl: string | null;
  videoUrl: string | null;
  preview: RenderNode;
  tags: string[];
  /** Рейтинг записи; заполнен только в публичном листинге (`/search`). */
  rating: RatingValue | null;
}

/**
 * Полная запись для страницы чтения и предпросмотра. Поля `preview` и `content`
 * приходят разобранными в AST (`RenderNode`) и передаются в `MarkupRender`.
 */
export interface ArticleDetailedResponse {
  id: string;
  url: string;
  type: ArticleType;
  typeName: string;
  draft: boolean;
  active: boolean;
  status: ArticleStatus;
  statusName: string;
  accessibleByLink: boolean;
  publishToSite: boolean;
  title: string;
  previewImageUrl: string | null;
  videoUrl: string | null;
  publishDateTime: string | null;
  preview: RenderNode;
  content: RenderNode;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}
