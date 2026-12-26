import type { RenderNode } from '~ui/markup';

import type {
  AnonTrackerSlot,
  CreatureOption,
  CreatureSummary,
  TrackerDetailed,
  TrackerListItem,
} from './types';

import { z } from '~/utils/zod';
import { renderNodeSchema } from '~ui/markup';

import { DEFAULT_CONDITION_EXPIRY, DEFAULT_TRACKER_NAME } from './constants';
import { isConditionKey, isParticipantColor } from './utils';

/**
 * Схема одного участника. Числовые поля приведены (`coerce`) и снабжены
 * `catch`-дефолтами: бэк ещё не развёрнут, поэтому валидация должна быть
 * устойчивой к мелким расхождениям типов, а не падать на них.
 */
const conditionSchema = z.object({
  key: z.string().refine(isConditionKey),
  expiresAtRound: z.coerce.number().nullable().catch(null),
  // Момента нет у записей прежних версий — они спадали в начале своего хода.
  expiresOn: z
    .enum(['round-end', 'turn-start', 'turn-end'])
    .catch(DEFAULT_CONDITION_EXPIRY),
  value: z.coerce.number().int().nullable().optional().catch(null),
});

/**
 * Состояния участника: неизвестный ключ (состояние из будущей версии справочника
 * или чужой клиент) отбрасывается поштучно — ронять из-за него разбор всего
 * участника нельзя.
 */
const conditionsSchema = z
  .array(z.unknown())
  .catch([])
  .transform((items) =>
    items.flatMap((item) => {
      const parsed = conditionSchema.safeParse(item);

      return parsed.success ? [parsed.data] : [];
    }),
  );

const sheetLinkSchema = z.object({
  sheetId: z.string(),
  source: z.enum(['own', 'saved']).catch('own'),
  shareToken: z.string().nullable().catch(null),
  savedId: z.string().nullable().catch(null),
  avatarUrl: z.string().nullable().catch(null),
});

const participantSchema = z.object({
  id: z.string(),
  type: z.enum(['PLAYER', 'CREATURE']).catch('CREATURE'),
  typeName: z.string().catch(''),
  name: z.string().catch(''),
  dead: z.boolean().catch(false),
  initiativeBonus: z.coerce.number().catch(0),
  initiativeRoll: z.coerce.number().optional(),
  initiativeTotal: z.coerce.number().optional(),
  creatureUrl: z.string().optional(),
  currentHitPoints: z.coerce.number().optional(),
  maxHitPoints: z.coerce.number().optional(),
  temporaryHitPoints: z.coerce.number().optional(),
  armorClass: z.coerce.number().optional(),
  color: z
    .string()
    .optional()
    .transform((value) =>
      value && isParticipantColor(value) ? value : undefined,
    ),
  sheetLink: sheetLinkSchema.optional(),
  conditions: conditionsSchema,
});

/** Схема полного состояния трекера (ответ мутаций и `GET /{id}`). */
const trackerDetailedSchema = z.object({
  id: z.string(),
  name: z.string().catch(DEFAULT_TRACKER_NAME),
  status: z.enum(['PREPARING', 'ACTIVE']).catch('PREPARING'),
  statusName: z.string().catch(''),
  round: z.coerce.number().catch(0),
  rerollEachRound: z.boolean().catch(false),
  currentParticipantId: z.string().optional(),
  accessKey: z.string().optional(),
  createdAt: z.string().catch(''),
  updatedAt: z.string().catch(''),
  participants: z.array(participantSchema).catch([]),
});

/** Схема короткого объекта трекера из списка `GET /`. */
const trackerListItemSchema = z.object({
  id: z.string(),
  name: z.string().catch(DEFAULT_TRACKER_NAME),
  status: z.enum(['PREPARING', 'ACTIVE']).catch('PREPARING'),
  statusName: z.string().catch(''),
  round: z.coerce.number().catch(0),
  rerollEachRound: z.boolean().catch(false),
  deleted: z.boolean().catch(false),
  createdAt: z.string().catch(''),
  updatedAt: z.string().catch(''),
});

const trackerListSchema = z.array(trackerListItemSchema);

/**
 * Валидирует и нормализует полное состояние трекера из ответа API.
 * @param input Сырой ответ сервера.
 */
export function parseTrackerDetailed(input: unknown): TrackerDetailed {
  return trackerDetailedSchema.parse(input);
}

/**
 * Валидирует список трекеров из ответа `GET /`.
 * @param input Сырой ответ сервера.
 */
export function parseTrackerList(input: unknown): Array<TrackerListItem> {
  return trackerListSchema.parse(input);
}

/**
 * Схема слота анонимного трекера в localStorage. Чужое или битое значение
 * (иная форма, обрезанный JSON) не должно приниматься на веру.
 */
const anonTrackerSlotSchema = z.object({
  trackerId: z.string().min(1),
  accessKey: z.string().min(1),
});

/**
 * Валидирует слот анонимного трекера, прочитанный из localStorage.
 * @param input Сырое значение из хранилища.
 * @returns Слот либо `null`, если значение отсутствует или повреждено.
 */
export function parseAnonTrackerSlot(input: unknown): AnonTrackerSlot | null {
  const result = anonTrackerSlotSchema.safeParse(input);

  return result.success ? result.data : null;
}

/**
 * Схема ссылки на существо из поиска бестиария. Валидируем только поля, что
 * реально используем в автокомплите; пропущенные подписи не роняют разбор.
 */
const creatureLinkSchema = z.object({
  url: z.string(),
  name: z.object({ rus: z.string().catch('') }),
  challengeRailing: z.string().catch(''),
  experience: z.number().nullish().catch(null),
  experienceInLair: z.number().nullish().catch(null),
  experienceMythic: z.number().nullish().catch(null),
});

/**
 * Приводит опыт из поиска бестиария к числу: отсутствующее или отрицательное
 * значение (так бэкенд помечает неизвестный опыт) даёт `undefined`.
 * @param value Сырое значение опыта.
 */
export function toCreatureExperience(
  value: number | null | undefined,
): number | undefined {
  return typeof value === 'number' && value >= 0 ? value : undefined;
}

/** Ответ поиска бестиария: плоский массив или страница `{ value, Count }`. */
const creatureSearchResponseSchema = z
  .union([
    z.array(creatureLinkSchema),
    z.object({ value: z.array(creatureLinkSchema) }),
  ])
  .catch([]);

/**
 * Валидирует ответ `/api/v2/bestiary/search` и приводит его к плоскому списку
 * опций автокомплита. Битый или неожиданный ответ даёт пустой список, а не
 * бросок исключения.
 * @param input Сырой ответ бестиария.
 */
export function parseCreatureOptions(input: unknown): Array<CreatureOption> {
  const parsed = creatureSearchResponseSchema.parse(input);
  const list = Array.isArray(parsed) ? parsed : parsed.value;

  return list.map((creature) => ({
    url: creature.url,
    label: creature.name.rus,
    challengeRating: creature.challengeRailing,
    experience: toCreatureExperience(creature.experience),
    experienceInLair: toCreatureExperience(creature.experienceInLair),
    experienceMythic: toCreatureExperience(creature.experienceMythic),
  }));
}

/**
 * Схема детального ответа существа — строке трекера нужны лишь картинка
 * аватара (`image`), строка КД статблока (`ac`), показатель опасности (`cr`),
 * средний максимум хитов (`hit.hit`) и формула броска хитов (`hit.formula`).
 */
const creatureSummarySchema = z
  .object({
    image: z.string().catch(''),
    ac: z.string().catch(''),
    cr: z.string().catch(''),
    hit: z
      .object({
        hit: z.coerce.number().catch(0),
        formula: z.string().catch(''),
      })
      .catch({ hit: 0, formula: '' }),
  })
  .catch({ image: '', ac: '', cr: '', hit: { hit: 0, formula: '' } });

/**
 * Валидирует детальный ответ `GET /api/v2/bestiary/{url}` и возвращает сводку
 * существа для строки трекера (пустые строки и `0` хитов — поля нет либо ответ
 * неожиданный).
 * @param input Сырой детальный ответ бестиария.
 */
export function parseCreatureSummary(input: unknown): CreatureSummary {
  const parsed = creatureSummarySchema.parse(input);

  return {
    image: parsed.image,
    armorClass: parsed.ac,
    challengeRating: parsed.cr,
    maxHitPoints: parsed.hit.hit,
    hitFormula: parsed.hit.formula,
  };
}

/** Описание из статьи глоссария `GET /api/v2/glossary/{url}`. */
const conditionDescriptionSchema = z.object({
  description: z.array(renderNodeSchema),
});

/**
 * Валидирует статью глоссария и возвращает описание состояния разметкой.
 * @param input Сырой ответ глоссария.
 */
export function parseConditionDescription(input: unknown): Array<RenderNode> {
  return conditionDescriptionSchema.parse(input).description;
}
