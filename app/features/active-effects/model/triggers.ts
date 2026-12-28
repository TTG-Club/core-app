/**
 * Чтение и запись срабатываний эффекта.
 *
 * Старые поля эффекта — урон каждый ход, повторный спасбросок, снятие после
 * атаки, спасбросок и урон срабатывания — читаются как срабатывания
 * `legacy.*`, явные `triggers` добавляются следом. Так весь код, которому нужно
 * «что эффект делает на событии», читает один список, а данные контента не
 * меняются.
 *
 * Запись идёт «сначала старые поля»: строка, которую выражает старое поле,
 * пишется в него — прежние версии VTTG читают такой контент как раньше. В
 * `triggers` уходит только то, чего старые поля не выражают (лимит, состояние
 * на ходу, ход источника, условие, второе однотипное срабатывание).
 *
 * Зеркало: dnd5-test-migrate/src/engine/effectTriggers.ts
 */

import type { SaveDcSource } from './saveDc';
import type {
  EffectTrigger,
  EffectTriggerAction,
  EffectTriggerActionGate,
  EffectTriggerAreaShiftKind,
  EffectTriggerBranchFields,
  EffectTriggerEvent,
  EffectTriggerSave,
  EffectTriggerVariant,
  LegacyTriggerKind,
} from './triggerTypes';
import type { ActiveEffect, EffectSaveTiming } from './types';

import {
  ACTIVATE_TRIGGER_EVENT,
  CONDITION_LOST_TRIGGER_EVENTS,
  DEFAULT_TRIGGER_VARIANT_LABEL,
  EFFECT_TRIGGER_AREA_SHIFT_KINDS,
  isEffectTag,
  LEGACY_TRIGGER_ID_PREFIX,
  LEGACY_TRIGGER_IDS,
  listTriggerBranches,
  MOVEMENT_TRIGGER_EVENTS,
  PATH_AREA_SHIFT_KINDS,
  POINT_AREA_SHIFT_KINDS,
  triggerHasVariants,
  TURN_TRIGGER_EVENTS,
} from './triggerTypes';

/** Приставка id нового срабатывания. */
const TRIGGER_ID_PREFIX = 'trigger';

/** Срабатывания эффекта уже прочитаны — эффект в форме не мутируется. */
const collectedTriggers = new WeakMap<ActiveEffect, readonly EffectTrigger[]>();

/**
 * Id нового срабатывания списка.
 *
 * @returns id.
 */
export function createEffectTriggerId(): string {
  return createEntityId(TRIGGER_ID_PREFIX);
}

/** Приставка id нового варианта срабатывания. */
const TRIGGER_VARIANT_ID_PREFIX = 'variant';

/**
 * Новый вариант срабатывания: подпись с номером, без действий.
 *
 * @param position номер варианта в списке, с единицы.
 * @param body спасбросок, действия и цена; нет — пустой вариант.
 * @returns вариант.
 */
function createTriggerVariant(
  position: number,
  body: EffectTriggerBranchFields = { actions: [] },
): EffectTriggerVariant {
  return {
    id: createEntityId(TRIGGER_VARIANT_ID_PREFIX),
    label: `${DEFAULT_TRIGGER_VARIANT_LABEL} ${position}`,
    actions: body.actions,
    ...(body.save ? { save: body.save } : {}),
    ...(body.pay ? { pay: body.pay } : {}),
  };
}

/**
 * Срабатывание с ещё одним вариантом в конце списка. Первый вариант забирает
 * собственные спасбросок, действия и цену срабатывания: у срабатывания с
 * вариантами их быть не должно, а настроенное терять нельзя.
 *
 * @param trigger срабатывание.
 * @returns срабатывание с вариантами.
 */
export function addTriggerVariant(trigger: EffectTrigger): EffectTrigger {
  const variants = trigger.variants ?? [];

  if (variants.length > 0) {
    return {
      ...trigger,
      variants: [...variants, createTriggerVariant(variants.length + 1)],
    };
  }

  const { save, pay, actions, ...common } = trigger;

  const hasOwnBody =
    actions.length > 0 || save !== undefined || pay !== undefined;

  const own = hasOwnBody
    ? [createTriggerVariant(1, { save, actions, pay })]
    : [];

  return {
    ...common,
    actions: [],
    variants: [...own, createTriggerVariant(own.length + 1)],
  };
}

/**
 * Срабатывание без варианта. Убран последний — его спасбросок, действия и
 * цена возвращаются самому срабатыванию: оно снова обычное.
 *
 * @param trigger срабатывание с вариантами.
 * @param index номер варианта.
 * @returns срабатывание.
 */
export function removeTriggerVariant(
  trigger: EffectTrigger,
  index: number,
): EffectTrigger {
  const variants = trigger.variants ?? [];
  const kept = variants.filter((_variant, entryIndex) => entryIndex !== index);

  if (kept.length > 0) {
    return { ...trigger, variants: kept };
  }

  const { variants: _variants, ...common } = trigger;
  const last = variants[index];

  return last
    ? {
        ...common,
        actions: last.actions,
        ...(last.save ? { save: last.save } : {}),
        ...(last.pay ? { pay: last.pay } : {}),
      }
    : common;
}

/**
 * Срабатывание с вариантом, переставленным на соседнее место: порядок
 * вариантов — порядок в вопросе владельцу.
 *
 * @param trigger срабатывание с вариантами.
 * @param index номер варианта.
 * @param offset куда: -1 — выше, 1 — ниже.
 * @returns срабатывание; за край списка — как было.
 */
export function moveTriggerVariant(
  trigger: EffectTrigger,
  index: number,
  offset: -1 | 1,
): EffectTrigger {
  const variants = [...(trigger.variants ?? [])];
  const target = index + offset;
  const moved = variants[index];
  const swapped = variants[target];

  if (!moved || !swapped) {
    return trigger;
  }

  variants[index] = swapped;
  variants[target] = moved;

  return { ...trigger, variants };
}

/**
 * Срабатывание с изменённым вариантом.
 *
 * @param trigger срабатывание с вариантами.
 * @param index номер варианта.
 * @param variant новый вариант.
 * @returns срабатывание.
 */
export function replaceTriggerVariant(
  trigger: EffectTrigger,
  index: number,
  variant: EffectTriggerVariant,
): EffectTrigger {
  return {
    ...trigger,
    variants: (trigger.variants ?? []).map((entry, entryIndex) =>
      entryIndex === index ? variant : entry,
    ),
  };
}

/**
 * Выведено ли срабатывание из старого поля эффекта.
 *
 * @param trigger срабатывание.
 * @returns `true` для id `legacy.*`.
 */
export function isLegacyTrigger(trigger: Pick<EffectTrigger, 'id'>): boolean {
  return trigger.id.startsWith(LEGACY_TRIGGER_ID_PREFIX);
}

/**
 * Гейт действия, если он не задан: при спасброске — провал, без него — всегда.
 * Урон «половина при успехе» по смыслу бьёт при любом исходе.
 *
 * @param trigger срабатывание.
 * @param action действие.
 * @returns гейт.
 */
export function resolveTriggerActionGate(
  trigger: Pick<EffectTrigger, 'save'>,
  action: EffectTriggerAction,
): EffectTriggerActionGate {
  if (action.on) {
    return action.on;
  }

  const halvesOnSave = action.type === 'damage' && action.halfOnSave === true;

  return trigger.save && !halvesOnSave ? 'failed' : 'always';
}

/** Гейты разового срабатывания по выбору «при успехе». */
interface EffectLandingGates {
  /** Когда бьёт урон эффекта. */
  damage: EffectTriggerActionGate;
  /** Урон при успехе — половина. */
  halfOnSave: boolean;
  /** Когда ложится сам эффект. */
  effect: EffectTriggerActionGate;
}

/**
 * Гейты разового срабатывания эффекта: пять исходов «при успехе» старых полей
 * (`applySave.onSuccess`, `applyOnSuccess`, `applyOnSuccessOnly`).
 *
 * @param effect эффект.
 * @returns гейты урона и наложения.
 */
function resolveEffectLandingGates(effect: ActiveEffect): EffectLandingGates {
  if (effect.applyOnSuccessOnly) {
    return { damage: 'saved', halfOnSave: false, effect: 'saved' };
  }

  const halfDamage = effect.applySave?.onSuccess === 'half';

  return {
    damage: halfDamage ? 'always' : 'failed',
    halfOnSave: halfDamage,
    effect: effect.applyOnSuccess ? 'always' : 'failed',
  };
}

/**
 * Событие хода по отметке времени хода.
 *
 * @param timing начало или конец хода.
 * @returns событие.
 */
function turnTriggerEventOf(timing: EffectSaveTiming): EffectTriggerEvent {
  return timing === 'startOfTurn' ? 'turnStart' : 'turnEnd';
}

/**
 * Отметка времени хода по событию хода — обратное к `turnTriggerEventOf`.
 *
 * @param event событие начала или конца хода.
 * @returns начало хода для `turnStart`, иначе конец хода.
 */
export function saveTimingOfTriggerEvent(
  event: EffectTriggerEvent,
): EffectSaveTiming {
  return event === 'turnStart' ? 'startOfTurn' : 'endOfTurn';
}

/**
 * Разовое срабатывание эффекта: спасбросок и урон при наложении на цель или при
 * входе и выходе.
 *
 * @param effect эффект.
 * @param event событие срабатывания.
 * @returns срабатывание: урон (если есть) и длящаяся копия эффекта.
 */
function readEffectLandingTrigger(
  effect: ActiveEffect,
  event: EffectTriggerEvent,
): EffectTrigger {
  const gates = resolveEffectLandingGates(effect);
  const actions: EffectTriggerAction[] = [];

  if (effect.damageParts && effect.damageParts.length > 0) {
    actions.push({
      type: 'damage',
      parts: effect.damageParts,
      on: gates.damage,
      ...(gates.halfOnSave ? { halfOnSave: true as const } : {}),
    });
  }

  actions.push({ type: 'applySelf', on: gates.effect });

  return {
    id: LEGACY_TRIGGER_IDS.landing,
    event,
    ...(effect.applySave
      ? {
          save: {
            ability: effect.applySave.ability,
            dc: effect.applySave.dc,
            ...pickSaveDcFormula(effect.applySave),
            ...pickSaveAltAbilities(effect.applySave),
          },
        }
      : {}),
    actions,
  };
}

/**
 * Переводит старый эффект зоны или ауры «пока внутри» со спасброском в «при
 * входе». Прежний редактор позволял собрать такую пару, но у «пока внутри»
 * спасброска нет: VTTG прежде клал эффект на каждого вошедшего без броска, а
 * теперь сам читает такой эффект как «при входе». Автор явно хотел
 * «спасбросок — и эффект при провале», а это и есть вход.
 *
 * Вызывать только для эффектов зоны или ауры: у эффекта «на цели» спасбросок
 * законный и момента срабатывания нет.
 *
 * @param effect эффект зоны или ауры.
 * @returns эффект с моментом «при входе» либо тот же эффект.
 */
export function upgradeStaySaveEffect(effect: ActiveEffect): ActiveEffect {
  if (!effect.applySave || (effect.areaTrigger ?? 'stay') !== 'stay') {
    return effect;
  }

  return { ...effect, areaTrigger: 'enter' };
}

/**
 * Разовое срабатывание в списке срабатываний эффекта. Событие — по доставке; у
 * эффекта «на носителе» и «пока внутри» разового срабатывания нет (поля там не
 * работают).
 *
 * @param effect эффект.
 * @returns срабатывание либо `null`.
 */
function readLandingTrigger(effect: ActiveEffect): EffectTrigger | null {
  const hasLanding =
    effect.applySave !== undefined
    || (effect.damageParts?.length ?? 0) > 0
    || effect.applyOnSuccess === true
    || effect.applyOnSuccessOnly === true;

  let event: EffectTriggerEvent | null = null;

  if (effect.effectTarget === 'target') {
    event = 'applied';
  } else if (effect.areaTrigger === 'enter' || effect.areaTrigger === 'exit') {
    event = effect.areaTrigger;
  }

  return hasLanding && event ? readEffectLandingTrigger(effect, event) : null;
}

/**
 * Срабатывания из старых полей хода и атаки.
 *
 * @param effect эффект.
 * @returns срабатывания в порядке полей.
 */
function readLegacyListTriggers(effect: ActiveEffect): EffectTrigger[] {
  const triggers: EffectTrigger[] = [];
  const { recurringDamage, recurringSave, consumeOn } = effect;

  if (recurringDamage) {
    const { save } = recurringDamage;
    const isHalfDamage = save?.onSuccess === 'half';

    triggers.push({
      id: LEGACY_TRIGGER_IDS.recurringDamage,
      event: turnTriggerEventOf(recurringDamage.timing),
      ...(save
        ? {
            save: {
              ability: save.ability,
              dc: save.dc,
              ...pickSaveDcFormula(save),
              ...pickSaveAltAbilities(save),
            },
          }
        : {}),
      actions: [
        {
          type: 'damage',
          parts: recurringDamage.damageParts,
          on: save && !isHalfDamage ? 'failed' : 'always',
          ...(isHalfDamage ? { halfOnSave: true as const } : {}),
        },
      ],
    });
  }

  if (recurringSave) {
    triggers.push({
      id: LEGACY_TRIGGER_IDS.recurringSave,
      event: turnTriggerEventOf(recurringSave.timing),
      save: {
        ability: recurringSave.ability,
        dc: recurringSave.dc,
        ...pickSaveDcFormula(recurringSave),
      },
      actions: [{ type: 'removeSelf', on: 'saved' }],
    });
  }

  if (consumeOn) {
    triggers.push({
      id: LEGACY_TRIGGER_IDS.consumeOn,
      event: 'attackRoll',
      role: consumeOn === 'carrierAttack' ? 'attacker' : 'target',
      actions: [{ type: 'removeSelf', on: 'always' }],
    });
  }

  return triggers;
}

/**
 * Все срабатывания эффекта: разовое при наложении или входе, старые поля хода и
 * атаки, затем явные `triggers`.
 *
 * Результат кэшируется по объекту эффекта и не должен мутироваться.
 *
 * @param effect эффект.
 * @returns срабатывания.
 */
export function collectEffectTriggers(
  effect: ActiveEffect,
): readonly EffectTrigger[] {
  const cached = collectedTriggers.get(effect);

  if (cached) {
    return cached;
  }

  const landing = readLandingTrigger(effect);

  const triggers = [
    ...(landing ? [landing] : []),
    ...readLegacyListTriggers(effect),
    ...(effect.triggers ?? []),
  ];

  collectedTriggers.set(effect, triggers);

  return triggers;
}

/**
 * Срабатывания списка «Срабатывания» — всё, кроме разового при наложении или
 * входе: его настраивают шаги «Когда срабатывает», «Спасбросок» и «Урон».
 *
 * @param effect эффект.
 * @returns срабатывания списка.
 */
export function listEffectListTriggers(
  effect: ActiveEffect,
): readonly EffectTrigger[] {
  return collectEffectTriggers(effect).filter(
    (trigger) => trigger.id !== LEGACY_TRIGGER_IDS.landing,
  );
}

/**
 * Событие начала или конца хода: у него выбирается, чей это ход.
 *
 * @param event событие срабатывания.
 * @returns `true` для событий хода.
 */
export function isTurnTriggerEvent(event: EffectTriggerEvent): boolean {
  return TURN_TRIGGER_EVENTS.includes(event);
}

/**
 * Выбирается ли у события отдых: «после долгого», «после короткого».
 *
 * @param event событие срабатывания.
 * @returns `true` для события отдыха.
 */
export function triggerEventHasRestType(event: EffectTriggerEvent): boolean {
  return event === 'rest';
}

/**
 * Ключи отметок, которые ставят срабатывания: их предлагает условие «на
 * носителе отметка» того же эффекта.
 *
 * @param triggers срабатывания эффекта.
 * @returns годные ключи без повторов в порядке появления.
 */
export function listTriggerTags(triggers: readonly EffectTrigger[]): string[] {
  // Варианты «на выбор» ставят свои отметки — их условие тоже должно знать
  const tags = triggers
    .flatMap(listTriggerBranches)
    .flatMap((trigger) =>
      trigger.actions.flatMap((action) =>
        action.type === 'applyTag' && isEffectTag(action.tag)
          ? [action.tag]
          : [],
      ),
    );

  return [...new Set(tags)];
}

/**
 * Простое срабатывание: без роли, условия и лимита, ход — субъекта.
 *
 * Список закрытый и обязан расти вместе с полями срабатывания: то, чего старые
 * поля не выражают, нельзя в них записывать — настройка молча пропала бы при
 * сохранении, а форма после переоткрытия показала бы её пустой.
 *
 * @param trigger срабатывание.
 * @returns `true`, если ничего сверх события, спасброска и действий нет.
 */
function isPlainTrigger(trigger: EffectTrigger): boolean {
  return (
    trigger.condition === undefined
    // Вариантов на выбор старые поля не знают
    && !triggerHasVariants(trigger)
    && trigger.limit === undefined
    // Получателя старые поля не знают: урон каждый ход всегда про носителя
    && trigger.recipient === undefined
    && (trigger.turnOf === undefined || trigger.turnOf === 'subject')
    // Цены, вопроса человеку и шанса срабатывания у старых полей нет
    && trigger.cost === undefined
    && trigger.ask === undefined
    && trigger.pay === undefined
    && trigger.chancePercent === undefined
    && isPlainTriggerSave(trigger.save)
  );
}

/**
 * Формула Сл старого поля для срабатывания и обратно — только если она есть:
 * пустое поле в данных не пишется.
 *
 * @param save Сл старого поля или срабатывания.
 * @returns поле формулы либо ничего.
 */
function pickSaveDcFormula(
  save: SaveDcSource,
): Pick<SaveDcSource, 'dcFormula'> {
  return save.dcFormula ? { dcFormula: save.dcFormula } : {};
}

/** Характеристики на выбор бросающего у спасброска. */
type SaveAltAbilities = Pick<EffectTriggerSave, 'altAbilities'>;

/**
 * Характеристики на выбор старого поля для срабатывания и обратно — только
 * если они есть. Их знают спасбросок при наложении и спасбросок против урона
 * каждый ход; у повторного спасброска, снимающего эффект, такого поля нет.
 *
 * @param save спасбросок старого поля или срабатывания.
 * @returns поле характеристик либо ничего.
 */
function pickSaveAltAbilities(save: SaveAltAbilities): SaveAltAbilities {
  return save.altAbilities?.length ? { altAbilities: save.altAbilities } : {};
}

/**
 * Простой спасбросок срабатывания: без режима по условию и без
 * автоматического исхода — их старые поля тоже не выражают.
 *
 * @param save спасбросок срабатывания.
 * @returns `true`, если спасброска нет или он простой.
 */
function isPlainTriggerSave(save: EffectTriggerSave | undefined): boolean {
  return (
    save === undefined
    || (save.modeIf === undefined
      && save.autoSuccessIf === undefined
      && save.autoFailIf === undefined)
  );
}

/**
 * Выбирается ли у события состояние: «когда состояние снимается» слушает одно
 * состояние или любое.
 *
 * @param event событие срабатывания.
 * @returns `true` для события снятия состояния.
 */
export function triggerEventHasConditionKey(
  event: EffectTriggerEvent,
): boolean {
  return CONDITION_LOST_TRIGGER_EVENTS.includes(event);
}

/**
 * Событие перемещения: у него выбирается шаг пути — «за каждые N футов».
 *
 * @param event событие срабатывания.
 * @returns `true` для события перемещения.
 */
export function triggerEventHasPathFeet(event: EffectTriggerEvent): boolean {
  return MOVEMENT_TRIGGER_EVENTS.includes(event);
}

/**
 * Какие виды сдвига зоны возможны на событии. «За носителем» — только на
 * событии пути: смещение берётся у фишки носителя, на других событиях его нет.
 * «В выбранную точку» — только на событии «При действии»: точку показывает
 * нажавший кнопку.
 *
 * @param event событие срабатывания; нет — событие неизвестно.
 * @returns виды сдвига в порядке показа.
 */
export function listAreaShiftKinds(
  event: EffectTriggerEvent | undefined,
): EffectTriggerAreaShiftKind[] {
  return EFFECT_TRIGGER_AREA_SHIFT_KINDS.filter((shiftKind) => {
    if (PATH_AREA_SHIFT_KINDS.includes(shiftKind)) {
      return event !== undefined && triggerEventHasPathFeet(event);
    }

    return (
      !POINT_AREA_SHIFT_KINDS.includes(shiftKind)
      || event === ACTIVATE_TRIGGER_EVENT
    );
  });
}

/**
 * Какое старое поле выражает срабатывание без потерь.
 *
 * @param trigger срабатывание.
 * @returns вид старого поля либо `null`.
 */
export function classifyLegacyTrigger(
  trigger: EffectTrigger,
): LegacyTriggerKind | null {
  const [action] = trigger.actions;

  if (!isPlainTrigger(trigger) || trigger.actions.length !== 1 || !action) {
    return null;
  }

  const isTurn = isTurnTriggerEvent(trigger.event);
  const gate = resolveTriggerActionGate(trigger, action);

  if (isTurn && trigger.role === undefined && action.type === 'damage') {
    if (!trigger.save) {
      return gate === 'always' && !action.halfOnSave ? 'recurringDamage' : null;
    }

    const negatesOnSuccess = gate === 'failed' && !action.halfOnSave;
    const halvesOnSuccess = gate === 'always' && action.halfOnSave === true;

    return negatesOnSuccess || halvesOnSuccess ? 'recurringDamage' : null;
  }

  if (
    isTurn
    && trigger.role === undefined
    && trigger.save
    // Характеристик на выбор у старого повторного спасброска нет
    && trigger.save.altAbilities === undefined
    && action.type === 'removeSelf'
    && gate === 'saved'
  ) {
    return 'recurringSave';
  }

  if (
    trigger.event === 'attackRoll'
    && trigger.role !== undefined
    && trigger.turnOf === undefined
    && !trigger.save
    && action.type === 'removeSelf'
    && gate === 'always'
  ) {
    return 'consumeOn';
  }

  return null;
}

/**
 * Старое поле по срабатыванию, которое оно выражает.
 *
 * @param kind вид старого поля.
 * @param trigger срабатывание того же вида.
 * @returns поля эффекта.
 */
function toLegacyFields(
  kind: LegacyTriggerKind,
  trigger: EffectTrigger,
): Pick<ActiveEffect, 'recurringDamage' | 'recurringSave' | 'consumeOn'> {
  const [action] = trigger.actions;
  const timing = saveTimingOfTriggerEvent(trigger.event);

  if (kind === 'recurringDamage' && action?.type === 'damage') {
    return {
      recurringDamage: {
        damageParts: action.parts,
        timing,
        ...(trigger.save
          ? {
              save: {
                ability: trigger.save.ability,
                dc: trigger.save.dc,
                ...pickSaveDcFormula(trigger.save),
                ...pickSaveAltAbilities(trigger.save),
                onSuccess: action.halfOnSave ? 'half' : 'negate',
              },
            }
          : {}),
      },
    };
  }

  if (kind === 'recurringSave' && trigger.save) {
    return {
      recurringSave: {
        ability: trigger.save.ability,
        dc: trigger.save.dc,
        ...pickSaveDcFormula(trigger.save),
        timing,
      },
    };
  }

  return {
    consumeOn: trigger.role === 'target' ? 'attackOnCarrier' : 'carrierAttack',
  };
}

/**
 * Записывает список «Срабатывания» в эффект: выражаемое старым полем — в него,
 * остальное — в `triggers`. Разовое срабатывание при наложении или входе список
 * не трогает. Старые поля, которых в списке больше нет, снимаются.
 *
 * @param effect эффект.
 * @param triggers строки списка.
 * @returns новый эффект.
 */
export function writeEffectTriggers(
  effect: ActiveEffect,
  triggers: readonly EffectTrigger[],
): ActiveEffect {
  let legacy: Pick<
    ActiveEffect,
    'recurringDamage' | 'recurringSave' | 'consumeOn'
  > = {};

  const explicit: EffectTrigger[] = [];

  for (const trigger of triggers) {
    if (trigger.id === LEGACY_TRIGGER_IDS.landing) {
      continue;
    }

    const kind = classifyLegacyTrigger(trigger);

    if (kind && legacy[kind] === undefined) {
      legacy = { ...legacy, ...toLegacyFields(kind, trigger) };

      continue;
    }

    explicit.push(
      isLegacyTrigger(trigger)
        ? { ...trigger, id: createEffectTriggerId() }
        : trigger,
    );
  }

  return {
    ...effect,
    recurringDamage: legacy.recurringDamage,
    recurringSave: legacy.recurringSave,
    consumeOn: legacy.consumeOn,
    triggers: explicit.length > 0 ? explicit : undefined,
  };
}
