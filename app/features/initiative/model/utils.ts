import type { Character, CharacterHealth } from '~character-sheet/model';

import type {
  ArmorClassModifier,
  ConditionKey,
  HitPointsState,
  ManualInitiativeMode,
  ManualInitiativeRange,
  ManualInitiativeUpdate,
  ParticipantColor,
  ParticipantCondition,
  ParticipantSheetLink,
  ParticipantType,
  SheetPlayerOption,
  TrackerParticipant,
} from './types';

import { clamp } from 'es-toolkit';

import {
  CHARACTER_SHEET_ROUTE,
  CHARACTER_SHEET_SHARED_ROUTE,
  clampHitPoints,
  getArmorClassValue,
  getClassesDisplayLabel,
  getDisplayLevel,
  getInitiativeBonus,
  getMaxHitPoints,
  HIT_POINTS_MAX,
  HIT_POINTS_MIN,
} from '~character-sheet/model';

import {
  CONDITION_CATALOG,
  MANUAL_INITIATIVE_MODE_TABS,
  MAX_ARMOR_CLASS,
  MAX_D20,
  MAX_INITIATIVE_BONUS,
  MAX_INITIATIVE_TOTAL,
  MAX_PARTICIPANT_NAME_LENGTH,
  MIN_ARMOR_CLASS,
  MIN_D20,
  MIN_INITIATIVE_BONUS,
  MIN_INITIATIVE_TOTAL,
  MIN_MAX_HIT_POINTS,
  PARTICIPANT_COLOR_CLASS,
  SHEET_PLAYER_FORM_LABELS,
} from './constants';

// Математика урона и лечения и разбор ввода «±число» общие с листом
// персонажа: синхронизация хитов листа и трекера считает их одинаково.
export {
  applyHitPointsDelta,
  clampHitPoints,
  parseHitPointsExpression,
} from '~character-sheet/model';

/**
 * Считает участников заданного типа.
 * @param participants Список участников.
 * @param type Тип участника.
 */
export function countParticipantsByType(
  participants: Array<TrackerParticipant>,
  type: ParticipantType,
): number {
  return participants.filter((participant) => participant.type === type).length;
}

/**
 * Форматирует бонус инициативы со знаком: `+2`, `0`, `-1`.
 * @param bonus Числовой бонус.
 */
export function formatInitiativeBonus(bonus: number): string {
  return bonus > 0 ? `+${bonus}` : String(bonus);
}

/**
 * Пределы числа в поле ручного ввода инициативы: в режиме броска — грани к20,
 * в режиме итога — общие пределы итога без привязки к бонусу.
 *
 * Итог уходит на сервер как есть (`initiativeTotal`), и тот выводит бросок
 * «итог − бонус», даже вне к20: призванное существо ходит на инициативе
 * призывателя, которую «к20 + бонус» может и не дать.
 * @param mode Режим ручного ввода.
 */
export function getManualInitiativeRange(
  mode: ManualInitiativeMode,
): ManualInitiativeRange {
  return mode === 'total'
    ? { min: MIN_INITIATIVE_TOTAL, max: MAX_INITIATIVE_TOTAL }
    : { min: MIN_D20, max: MAX_D20 };
}

/**
 * Число для поля ручного ввода по броску к20: в режиме итога — бросок вместе
 * с бонусом, в режиме броска — сам бросок.
 * @param mode Режим ручного ввода.
 * @param roll Бросок к20.
 * @param bonus Бонус инициативы участника.
 */
export function getManualInitiativeValue(
  mode: ManualInitiativeMode,
  roll: number,
  bonus: number,
): number {
  return mode === 'total' ? roll + bonus : roll;
}

/**
 * Правка инициативы по числу из поля ручного ввода. Итог уходит как есть
 * (`initiativeTotal`, сервер сам выводит бросок «итог − бонус»), поэтому он
 * не прижимается к «к20 + бонус» — только к общим пределам итога. Бросок
 * прижимается к граням к20.
 * @param mode Режим ручного ввода.
 * @param value Число из поля.
 */
export function getManualInitiativeUpdate(
  mode: ManualInitiativeMode,
  value: number,
): ManualInitiativeUpdate {
  return mode === 'total'
    ? {
        initiativeTotal: clamp(
          value,
          MIN_INITIATIVE_TOTAL,
          MAX_INITIATIVE_TOTAL,
        ),
      }
    : { initiativeRoll: clamp(value, MIN_D20, MAX_D20) };
}

/**
 * Меняет ли правка из поля ручного ввода инициативу участника. Итог-заглушка
 * без броска (0 у не бросавших при старте боя) с вписанным итогом не
 * совпадает: вписанный 0 делает его настоящим итогом.
 * @param update Правка из поля.
 * @param participant Участник.
 */
export function isManualInitiativeChange(
  update: ManualInitiativeUpdate,
  participant: TrackerParticipant,
): boolean {
  if ('initiativeTotal' in update) {
    return (
      participant.initiativeRoll === undefined
      || update.initiativeTotal !== participant.initiativeTotal
    );
  }

  return update.initiativeRoll !== participant.initiativeRoll;
}

/**
 * Признак того, что значение — режим ручного ввода инициативы.
 * @param value Проверяемое значение.
 */
export function isManualInitiativeMode(
  value: unknown,
): value is ManualInitiativeMode {
  return MANUAL_INITIATIVE_MODE_TABS.some((tab) => tab.value === value);
}

/**
 * Признак того, что участнику уже прокинута инициатива.
 * @param participant Участник.
 */
export function isParticipantRolled(participant: TrackerParticipant): boolean {
  return typeof participant.initiativeTotal === 'number';
}

/**
 * Ссылка на статблок существа в бестиарии.
 * @param creatureUrl Слаг существа.
 */
export function getCreatureRoute(creatureUrl: string): string {
  return `/bestiary/${creatureUrl}`;
}

/**
 * Извлекает числовое значение КД из строки статблока:
 * `15 (кожаный доспех)` → `15`. Пустая строка — значение не распознано.
 * @param armorClass Строка КД из детального ответа бестиария.
 */
export function extractArmorClassValue(armorClass: string): string {
  return armorClass.match(/\d+/)?.[0] ?? '';
}

/**
 * Поправка КД одного наложенного состояния: из справочника или вписанная
 * мастером; у состояний, КД не меняющих, — `0`.
 * @param condition Наложенное состояние.
 */
export function getConditionArmorClass(
  condition: ParticipantCondition,
): number {
  const option = CONDITION_CATALOG[condition.key];

  if (option.isCustomArmorClass) {
    return condition.value ?? 0;
  }

  return option.armorClass ?? 0;
}

/**
 * Поправки КД от наложенных эффектов. Из одной группы (укрытие) остаётся
 * только наибольшая — по правилам такие бонусы не складываются.
 * @param conditions Наложенные состояния участника.
 */
export function getArmorClassModifiers(
  conditions: Array<ParticipantCondition>,
): Array<ArmorClassModifier> {
  const modifiers: Array<ArmorClassModifier> = [];
  const bestInGroup = new Map<string, number>();

  for (const condition of conditions) {
    const value = getConditionArmorClass(condition);

    if (value === 0) {
      continue;
    }

    const option = CONDITION_CATALOG[condition.key];
    const modifier = { key: condition.key, label: option.label, value };
    const group = option.armorClassGroup;

    if (!group) {
      modifiers.push(modifier);

      continue;
    }

    const index = bestInGroup.get(group);

    if (index === undefined) {
      bestInGroup.set(group, modifiers.length);
      modifiers.push(modifier);
    } else if (value > (modifiers[index]?.value ?? 0)) {
      modifiers[index] = modifier;
    }
  }

  return modifiers;
}

/**
 * Сумма поправок КД.
 * @param modifiers Поправки от наложенных эффектов.
 */
export function sumArmorClassModifiers(
  modifiers: Array<ArmorClassModifier>,
): number {
  return modifiers.reduce((total, modifier) => total + modifier.value, 0);
}

/**
 * Цвет итога КД в плитке: поднятый эффектами — зелёный, сниженный — красный.
 * @param bonus Сумма поправок КД.
 */
export function getArmorClassToneClass(bonus: number): string {
  if (bonus > 0) {
    return 'text-success';
  }

  return bonus < 0 ? 'text-error' : '';
}

/**
 * Расшифровка итога КД для подсказки: «15 +5 Щит +2 Укрытие на половину = 22».
 * @param base КД без эффектов.
 * @param modifiers Поправки от наложенных эффектов.
 */
export function formatArmorClassBreakdown(
  base: number,
  modifiers: Array<ArmorClassModifier>,
): string {
  const parts = modifiers.map(
    (modifier) => `${formatInitiativeBonus(modifier.value)} ${modifier.label}`,
  );

  const total = base + sumArmorClassModifiers(modifiers);

  return `${base} ${parts.join(' ')} = ${total}`;
}

/**
 * Клиентский бросок к20 — для бросков с преимуществом/помехой, где нужны две
 * кости сразу (обычный одиночный бросок делает бэк).
 */
export function rollD20(): number {
  return Math.floor(Math.random() * MAX_D20) + MIN_D20;
}

/**
 * Известен ли ключ состояния справочнику. Ключи приходят с сервера, а справочник
 * ведёт фронт: незнакомое состояние (запись из будущей версии) отбрасывается.
 * @param value Ключ состояния из ответа сервера.
 */
export function isConditionKey(value: string): value is ConditionKey {
  return Object.hasOwn(CONDITION_CATALOG, value);
}

/**
 * Известен ли цвет иконки участника палитре.
 * @param value Ключ цвета из ответа сервера.
 */
export function isParticipantColor(value: string): value is ParticipantColor {
  return Object.hasOwn(PARTICIPANT_COLOR_CLASS, value);
}

/**
 * Лист персонажа как вариант добавления игрока: имя, бонус инициативы, КД и
 * хиты лист считает сам, поэтому трекер берёт их готовыми. Значения приводятся
 * к пределам трекера — иначе бэк отклонил бы слишком длинное имя, а контролы
 * строки не показали бы бонус или КД за границей своего диапазона.
 *
 * Максимум хитов — итоговый, как его показывает лист (Телосложение с учётом
 * эффектов, прибавки предметов и умений), а не записанный `health.max`.
 * @param character Персонаж листа.
 * @param link Идентификация листа: id, источник и токен ссылки.
 */
export function buildSheetPlayerOption(
  character: Character,
  link: Omit<ParticipantSheetLink, 'avatarUrl'>,
): SheetPlayerOption {
  const classes = getClassesDisplayLabel(character);
  const maxHitPoints = Math.max(0, getMaxHitPoints(character));

  return {
    ...link,
    name: character.name.slice(0, MAX_PARTICIPANT_NAME_LENGTH),
    subtitle:
      classes
      || `${SHEET_PLAYER_FORM_LABELS.level} ${getDisplayLevel(character)}`,
    initiativeBonus: clamp(
      getInitiativeBonus(character),
      MIN_INITIATIVE_BONUS,
      MAX_INITIATIVE_BONUS,
    ),
    armorClass: clamp(
      getArmorClassValue(character),
      MIN_ARMOR_CLASS,
      MAX_ARMOR_CLASS,
    ),
    maxHitPoints,
    currentHitPoints: clamp(character.health.current, 0, maxHitPoints),
    temporaryHitPoints: Math.max(0, character.health.temporary),
    avatarUrl: character.avatarUrl,
  };
}

/**
 * Привязка участника к листу персонажа — то, что остаётся в localStorage после
 * добавления (сам вариант выбора трекеру больше не нужен).
 * @param option Выбранный вариант листа персонажа.
 */
export function toParticipantSheetLink(
  option: SheetPlayerOption,
): ParticipantSheetLink {
  return {
    sheetId: option.sheetId,
    source: option.source,
    shareToken: option.shareToken,
    savedId: option.savedId ?? null,
    avatarUrl: option.avatarUrl,
  };
}

/**
 * Ссылка на привязанный лист персонажа: свой открывается по идентификатору,
 * чужой — по токену ссылки «поделиться». Пустая строка — открывать нечем
 * (сохранённая запись осталась без токена).
 * @param link Привязка участника к листу персонажа.
 */
export function getSheetPlayerRoute(link: ParticipantSheetLink): string {
  if (link.source === 'own') {
    return `${CHARACTER_SHEET_ROUTE}/${link.sheetId}`;
  }

  return link.shareToken
    ? `${CHARACTER_SHEET_SHARED_ROUTE}/${link.shareToken}`
    : '';
}

/**
 * Временные хиты не складываются: новое значение заменяет прежнее, только
 * если оно больше.
 * @param current Временные хиты, что уже есть.
 * @param incoming Новые временные хиты.
 */
export function mergeTemporaryHitPoints(
  current: number,
  incoming: number,
): number {
  return Math.max(current, incoming, 0);
}

/**
 * Хиты игрока после смены максимума: текущие сохраняются и лишь зажимаются
 * новым максимумом — уже полученный урон не пропадает. Если текущие ещё не
 * заданы, игрок стоит на полных. Максимум держится в допустимых пределах.
 * @param value Новый максимум хитов.
 * @param current Текущие хиты игрока, если заданы.
 */
export function resolveMaxHitPointsChange(
  value: number,
  current?: number,
): { maxHitPoints: number; currentHitPoints: number } {
  const maxHitPoints = clamp(value, MIN_MAX_HIT_POINTS, HIT_POINTS_MAX);

  return {
    maxHitPoints,
    currentHitPoints: Math.min(current ?? maxHitPoints, maxHitPoints),
  };
}

/**
 * Здоровье листа персонажа с хитами из боя: текущие зажимаются итоговым
 * максимумом листа (`getMaxHitPoints` — с Телосложением под эффектами и
 * прибавками предметов, а не записанный `health.max`) по правилу самого листа
 * (`clampHitPoints`: максимум `0` — неизвестен, сверху не режет), временные —
 * не ниже нуля. Максимум считает лист, трекер может прислать устаревшее.
 * Остальные поля здоровья остаются листа.
 * @param character Персонаж из свежего документа листа.
 * @param hitPoints Текущие и временные хиты из трекера.
 */
export function applyTrackerHitPointsToHealth(
  character: Character,
  hitPoints: HitPointsState,
): CharacterHealth {
  return {
    ...character.health,
    current: clampHitPoints(hitPoints.current, getMaxHitPoints(character)),
    temporary: Math.max(HIT_POINTS_MIN, hitPoints.temporary),
  };
}
