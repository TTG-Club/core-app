import type { ComputedRef, Ref } from 'vue';

import type {
  AbilityImprovementMode,
  AbilityKey,
  CharacterAbilities,
  CharacterClass,
  CharacterClassResource,
  CharacterFeature,
  CharacterSpell,
  ChoiceSpellSwap,
  ClassChoice,
  ClassFeatureRow,
  ClassOption,
  ClassSummary,
  FeatSelectOption,
  HitPointsGainMode,
  LevelUpAbilityImprovement,
  LevelUpClassPatch,
  LevelUpFeatChoice,
  LevelUpPayload,
  LevelUpStepDraft,
  LevelUpStepView,
  LevelUpTarget,
  LevelUpWizardStep,
  SheetChoiceControl,
  SheetChoiceOrigin,
} from '../model';

import { omit } from 'es-toolkit';

import { useDiceRoller } from '~dice-roller/composables';

import {
  ABILITY_IMPROVEMENT_LABELS,
  ABILITY_IMPROVEMENT_STEP_LABELS,
  ABILITY_LABELS,
  buildAbilityImprovementFeature,
  buildChoiceControl,
  buildFeatFeature,
  buildLevelClassFeatures,
  buildSubclassFeatures,
  CLASS_FEAT_CHOICE_ID_SEGMENT,
  CLASS_GRANTED_FEAT_ID_SEGMENT,
  CLASS_SOURCES_ASYNC_DATA_KEY,
  CLASSES_DETAIL_BASE_PATH,
  CLASSES_FILTERS_PATH,
  collectChoiceSelections,
  collectFeatAbilityIncreases,
  collectLinkedFeatAbilityIncreases,
  collectPickedFeatGrants,
  DEFAULT_ABILITY_IMPROVEMENT,
  deriveCantripsScaling,
  deriveClassResources,
  derivePreparedSpellsScaling,
  FEAT_SOURCES_ASYNC_DATA_KEY,
  FEATS_FILTERS_PATH,
  FEATS_SELECT_PATH,
  FEATURE_ORIGIN_LABELS,
  fetchFeatDetail,
  filterClassOptionsBySources,
  getAbilityImprovementSpent,
  getCasterMaxSpellLevel,
  getCharacterClasses,
  getCharacterMaxSpellLevel,
  getCharacterProficiencyBonus,
  getChosenProficientSkills,
  getEffectiveAbilities,
  getFeatChoiceOptions,
  getFeatUrlFromFeatureId,
  getHitDieFormula,
  getHitDieLabel,
  getHitPointsGainForMode,
  getLevelChoiceSpellReplacements,
  getLevelClassSpellListPicks,
  getLevelFeatureRows,
  getLevelHitPointsGain,
  getOwnedWeaponNames,
  getSelectedCasterType,
  getSpellChoicesKey,
  getTakenOptionValues,
  getToolNames,
  getVisibleFeatChoices,
  isAbilityImprovementComplete,
  isAbilityImprovementFeatChoice,
  isChoiceSpellSwapRemoveId,
  isClassSpellListPickId,
  LANGUAGE_PROFICIENCY_GROUPS,
  LEVEL_UP_WIZARD_LABELS,
  mergeAbilityIncreases,
  mergeCharacterFeatures,
  parseClassDetail,
  parseClassOptions,
  parseFeatSelectOptions,
  resolveChoiceOptions,
  SUBCLASS_SELECTION_MIN_LEVEL,
  toChosenClassListSpells,
  withAbilityImprovementStep,
  withChosenClassSpellList,
  withChosenFeatureSpells,
  withPendingAbilityIncreases,
  withStoredFeatureAnswers,
  withSwappedChoiceSpells,
} from '../model';
import { useLazyCatalogSourceQuery } from './useCatalogSourceQuery';
import { useCharacterSheet } from './useCharacterSheet';
import { useChoiceHints } from './useChoiceHints';
import { useChoiceSpellPools } from './useChoiceSpellPools';
import { usePickedFeatChoices } from './usePickedFeatChoices';
import { useToolCatalog } from './useToolCatalog';

/**
 * Заклинания списка класса, выбранные на шагах мастера: следующий шаг их уже
 * не предлагает.
 *
 * @param drafts черновики шагов.
 * @returns названия выбранных заклинаний.
 */
function getTakenClassSpellListNames(drafts: LevelUpStepDraft[]): Set<string> {
  return new Set(
    drafts.flatMap((draft) =>
      Object.entries(draft.selections).flatMap(([choiceId, names]) =>
        isClassSpellListPickId(choiceId) ? names : [],
      ),
    ),
  );
}

/**
 * Заклинания, убранные заменой на шагах мастера: следующий шаг их уже не
 * предлагает убрать.
 *
 * @param drafts черновики шагов.
 * @returns названия убранных заклинаний.
 */
function getSwapRemovedNames(drafts: LevelUpStepDraft[]): Set<string> {
  return new Set(
    drafts.flatMap((draft) =>
      Object.entries(draft.selections).flatMap(([choiceId, names]) =>
        isChoiceSpellSwapRemoveId(choiceId) ? names : [],
      ),
    ),
  );
}

/** Загруженные справочные данные класса, взятые в мастере. */
interface LoadedClass {
  /** Класс на листе — из него берутся кость хитов и уже выбранный подкласс. */
  entry: CharacterClass;

  /** Деталь класса из справочника. */
  detail: ClassSummary;

  /** Деталь подкласса; null — подкласс не выбран. */
  subclass: ClassSummary | null;

  /** Подклассы для выбора; пусто — выбор не нужен либо список не загрузился. */
  subclassOptions: ClassOption[];

  /**
   * Уровень В КЛАССЕ, на котором мастер предлагает подкласс; null — подкласс уже
   * выбран либо взятые уровни до порога не дотягивают.
   */
  subclassStepLevel: number | null;
}

/**
 * Черновики шагов по взятым уровням: прирост хитов по умолчанию средний — так
 * повышение проходит без бросков, если игрок не хочет их делать. Шаги идут по
 * классам в порядке их следования на листе, внутри класса — по возрастанию
 * уровня; общий уровень персонажа растёт сквозным счётом.
 *
 * @param targets повышения уровня по классам.
 * @param previousLevel общий уровень персонажа до повышения.
 * @returns черновики шагов по порядку.
 */
function buildLevelDrafts(
  targets: LevelUpTarget[],
  previousLevel: number,
): LevelUpStepDraft[] {
  const drafts: LevelUpStepDraft[] = [];

  let level = previousLevel;

  for (const target of targets) {
    for (
      let classLevel = target.from + 1;
      classLevel <= target.to;
      classLevel++
    ) {
      level += 1;

      drafts.push({
        classUrl: target.classUrl,
        classLevel,
        level,
        gainMode: 'average',
        roll: null,
        selections: {},
        notes: {},
        featChoices: {},
        abilityImprovements: {},
      });
    }
  }

  return drafts;
}

/**
 * Деталь класса или подкласса из справочника.
 *
 * @param url URL класса или подкласса.
 * @returns деталь класса; null — ответ неожиданной формы.
 */
async function fetchClassDetail(url: string): Promise<ClassSummary | null> {
  const response = await $fetch<unknown>(`${CLASSES_DETAIL_BASE_PATH}/${url}`, {
    method: 'GET',
    retry: 0,
  });

  return parseClassDetail(response);
}

/**
 * Записи словаря с известными ключами.
 *
 * @param entries словарь значений по идентификаторам.
 * @param knownIds идентификаторы, которые нужно оставить.
 * @returns словарь без записей с неизвестными ключами.
 */
function pickKnownEntries<Value>(
  entries: Record<string, Value>,
  knownIds: Set<string>,
): Record<string, Value> {
  return Object.fromEntries(
    Object.entries(entries).filter(([key]) => knownIds.has(key)),
  );
}

/**
 * Ключ подготовленных шагов: по нему возврат на форму и обратно не пересобирает
 * броски и выборы, а смена цели повышения — пересобирает.
 *
 * @param targets повышения уровня по классам.
 * @returns ключ цели.
 */
function getTargetsKey(targets: LevelUpTarget[]): string {
  return targets
    .map((target) => `${target.classUrl}:${target.from}-${target.to}`)
    .join('|');
}

/**
 * Незаконченная замена варианта умения: замена необязательна, но выбранное
 * «что убрать» без «на что заменить» (и наоборот) ничего не меняет на листе, и
 * игрок должен это увидеть до применения.
 *
 * @param row строка умения шага.
 * @param draft черновик шага.
 * @returns 1 — замена начата и не закончена; 0 — её нет или она полная.
 */
function getPendingReplacementCount(
  row: ClassFeatureRow,
  draft: LevelUpStepDraft,
): number {
  if (!row.optionReplacement) {
    return 0;
  }

  const [removed = '', taken = ''] =
    draft.selections[row.optionReplacement.id] ?? [];

  return Boolean(removed) === Boolean(taken) ? 0 : 1;
}

/**
 * Строки умений уровня с повышением характеристик: их выборы спрашиваются
 * отдельным шагом, а не карточкой умения среди остальных.
 *
 * @param step шаг мастера.
 * @returns строки повышения характеристик; пусто — уровень их не даёт.
 */
function getAbilityImprovementRows(step: LevelUpStepView): ClassFeatureRow[] {
  return step.features.filter((row) => row.abilityImprovement);
}

/**
 * Выборы черты повышения характеристик на шаге: у каждого свой ответ игрока.
 *
 * @param step шаг мастера.
 * @returns выборы черты строк повышения.
 */
function getAbilityImprovementChoices(step: LevelUpStepView): ClassChoice[] {
  return getAbilityImprovementRows(step).flatMap((row) => row.featChoices);
}

interface LevelUpWizard {
  /** Шаги мастера: по одному на каждый взятый уровень. */
  steps: ComputedRef<LevelUpStepView[]>;

  /**
   * Шаги в порядке показа: уровень, а следом — его повышение характеристик,
   * если уровень его даёт.
   */
  wizardSteps: ComputedRef<LevelUpWizardStep[]>;

  /** Черновики шагов: состояние контролов уровня (правятся только экшенами). */
  drafts: ComputedRef<LevelUpStepDraft[]>;

  /**
   * Характеристики, от которых считается предел повышения: итоговые плюс всё,
   * что уже разложено в мастере другими повышениями и чертами.
   */
  abilityScoresFor: (choiceId: string) => CharacterAbilities;

  /** Идёт загрузка деталей классов. */
  isLoading: Ref<boolean>;

  /** Детали класса загрузить не удалось — шаги недоступны. */
  hasLoadError: Ref<boolean>;

  /** Подклассы класса шага, разрешённые источниками профиля. */
  subclassOptions: (index: number) => ClassOption[];

  isSubclassLoading: Ref<boolean>;

  /** Список подклассов загрузить не удалось — выбор не обязателен. */
  hasSubclassError: Ref<boolean>;

  /** URL подкласса, выбранного в мастере для класса шага; null — выбора не было. */
  selectedSubclassUrl: (index: number) => string | null;

  /** Черты каталога загружаются — селектор выбора черты ещё пуст. */
  isFeatsLoading: Ref<boolean>;

  /** Список черт загрузить не удалось — выбор черты недоступен. */
  hasFeatsError: Ref<boolean>;

  prepare: (targets: LevelUpTarget[]) => Promise<boolean>;
  reset: () => void;
  setGainMode: (index: number, mode: HitPointsGainMode) => void;
  rollHitDie: (index: number) => void;
  setSelection: (index: number, choiceId: string, values: string[]) => void;
  setNote: (index: number, featureId: string, value: string) => void;
  setFeatChoice: (
    index: number,
    featureId: string,
    choiceId: string,
    featUrl: string,
  ) => void;
  setFeatAbility: (
    index: number,
    choiceId: string,
    slot: number,
    ability: AbilityKey | null,
  ) => void;

  /** Ответ на повышение характеристик шага; не задан — режим прибавок без прибавок. */
  abilityImprovement: (
    index: number,
    choiceId: string,
  ) => LevelUpAbilityImprovement;

  /** Смена режима повышения: прибавки к характеристикам или черта вместо них. */
  setAbilityImprovementMode: (
    index: number,
    choiceId: string,
    mode: AbilityImprovementMode,
  ) => void;

  /** Шаг ± у характеристики в режиме прибавок. */
  stepAbilityImprovement: (
    index: number,
    choiceId: string,
    ability: AbilityKey,
    delta: number,
  ) => void;

  /** Сброс разложенных прибавок повышения. */
  resetAbilityImprovement: (index: number, choiceId: string) => void;

  selectSubclass: (index: number, subclassUrl: string) => Promise<void>;

  /**
   * Выбор умения для единого пикера: варианты, готовность пула заклинаний,
   * подписи поля и окна.
   */
  choiceControl: (
    choice: ClassChoice,
    origin?: SheetChoiceOrigin,
  ) => SheetChoiceControl;

  /** Сколько выборов умения на шаге ещё не сделано — бейдж карточки. */
  getFeatureRowPendingCount: (
    row: ClassFeatureRow,
    draft: LevelUpStepDraft,
  ) => number;

  /**
   * Собственные выборы черты, взятой выбором черты, для единого пикера:
   * «Посвящённый в магию» просит список, заговоры и заклинание. Только
   * показанные — выбор заклинаний ждёт ответа про список.
   */
  pickedFeatControls: (choiceId: string) => SheetChoiceControl[];

  /** Сколько собственных выборов взятой черты ещё не сделано. */
  getPickedFeatPendingCount: (
    choiceId: string,
    draft: LevelUpStepDraft,
  ) => number;

  /** Перезапрашивает пул заклинаний выбора после сбоя. */
  retrySpellPool: (choice: ClassChoice) => Promise<void>;

  /** Черты, доступные выбору черты в умении шага. */
  featOptions: (index: number, choice: ClassChoice) => FeatSelectOption[];

  /** Выбранная черта; null — выбора не было либо черта неизвестна. */
  selectedFeat: (index: number, choiceId: string) => FeatSelectOption | null;

  isStepValid: (index: number) => boolean;

  /** Сколько выборов шага в порядке показа ещё не сделано — бейдж рельсы. */
  getStepPendingCount: (index: number) => number;

  /**
   * Сборка итога мастера: догружает описания выбранных черт, поэтому
   * асинхронна. null — детали классов не загружены или черта не догрузилась.
   */
  buildPayload: (experience: number) => Promise<LevelUpPayload | null>;
}

/**
 * Мастер повышения уровня: по шагу на каждый взятый уровень с собственным
 * приростом хитов, умениями класса и подкласса этого уровня и выбором подкласса
 * на пороговом уровне В КЛАССЕ. У мультикласса уровни разных классов идут
 * шагами подряд, каждый со своим классом.
 *
 * Состояние живёт с экземпляром модалки (обычные `ref`, не `useState`): мастер
 * открывается заново на каждое повышение.
 *
 * Справочники под выборы шагов мастер догружает сам, по мере их появления:
 * пулы заклинаний и каталог черт (`isFeatsLoading`, `hasFeatsError`). Выбор
 * приходит и после `prepare` — со взятым вариантом умения или подклассом.
 *
 * @param sheetKey ключ открытого листа.
 * @returns шаги мастера, действия по шагам и сборку итога для листа.
 */
export function useLevelUpWizard(sheetKey: string): LevelUpWizard {
  const toast = useToast();

  const { character } = useCharacterSheet(sheetKey);

  // Кость хитов катится напрямую роллером: значение нужно здесь, чтобы
  // прибавить модификатор Телосложения именно к этому уровню.
  const { rollValue } = useDiceRoller();

  // Источники профиля грузятся вместе со списком подклассов: модалка опыта
  // должна открываться мгновенно, без ожидания сети.
  const { selectedSourceIds, load: loadSources } = useLazyCatalogSourceQuery(
    CLASS_SOURCES_ASYNC_DATA_KEY,
    CLASSES_FILTERS_PATH,
  );

  // Источники черт живут в своём разделе, поэтому и фильтры у них свои. Ключ
  // общий с модалкой черт — ответ переиспользуется.
  const { selectedSourceIds: selectedFeatSourceIds, load: loadFeatSources } =
    useLazyCatalogSourceQuery(FEAT_SOURCES_ASYNC_DATA_KEY, FEATS_FILTERS_PATH);

  /** Загруженные классы по их URL. */
  const loadedClasses = ref<Record<string, LoadedClass>>({});

  const drafts = ref<LevelUpStepDraft[]>([]);

  const isLoading = ref(false);

  const hasLoadError = ref(false);

  const isSubclassLoading = ref(false);

  const hasSubclassError = ref(false);

  /** Выбранные в мастере подклассы по URL класса. */
  const selectedSubclasses = ref<Record<string, string>>({});

  /** Черты каталога для выбора за улучшение характеристик. */
  const featCatalog = ref<FeatSelectOption[]>([]);

  const isFeatsLoading = ref(false);

  const hasFeatsError = ref(false);

  /** Цель, под которую уже собраны шаги: возврат «Назад» их не пересобирает. */
  const preparedKey = ref<string | null>(null);

  const constitutionModifier = computed(() =>
    getModifier(character.value.abilities.constitution),
  );

  const skillNames = computed(() =>
    character.value.skills.map((skill) => skill.name),
  );

  const proficientSkillNames = computed(() =>
    character.value.skills
      .filter((skill) => skill.proficiency !== 'none')
      .map((skill) => skill.name),
  );

  const allLanguages = computed(() =>
    LANGUAGE_PROFICIENCY_GROUPS.flatMap((group) => group.items),
  );

  // Инструменты умения уровня не выдают, но контекст резолва выборов общий —
  // список берём из каталога сайта, своего перечня инструментов у листа нет.
  const {
    getToolNamesForGroups,
    catalogItems: toolCatalogItems,
    load: loadToolCatalog,
  } = useToolCatalog();

  void loadToolCatalog();

  /** Url черт, уже взятых на листе: повторно они не предлагаются. */
  const takenFeatUrls = computed(
    () =>
      new Set(
        character.value.features.flatMap((feature) => {
          const url = getFeatUrlFromFeatureId(feature.id);

          return url ? [url] : [];
        }),
      ),
  );

  /** Все выборы черт мастера по идентификаторам умений (ключи сквозные). */
  const allFeatChoices = computed<Record<string, LevelUpFeatChoice>>(() =>
    drafts.value.reduce<Record<string, LevelUpFeatChoice>>(
      (result, draft) => ({ ...result, ...draft.featChoices }),
      {},
    ),
  );

  /** Все выборы пикеров по идентификаторам: ключи умений сквозные между шагами. */
  const allSelections = computed<Record<string, string[]>>(() =>
    drafts.value.reduce<Record<string, string[]>>(
      (result, draft) => ({ ...result, ...draft.selections }),
      {},
    ),
  );

  /** Свободный текст выбора по идентификаторам умений. */
  const allNotes = computed<Record<string, string>>(() =>
    drafts.value.reduce<Record<string, string>>(
      (result, draft) => ({ ...result, ...draft.notes }),
      {},
    ),
  );

  /**
   * Ответы мастера, дополненные ответами прошлых уровней с самих записей листа.
   *
   * Умение, у которого на этом уровне открывается ещё одна ступень выбора,
   * пересобирается целиком и заменяет прежнюю запись: без прежних ответов оно
   * потеряло бы и выбранное раньше — воззвания первого уровня у колдуна,
   * оружейные приёмы первого уровня у воина.
   */
  const allAnswers = computed<Record<string, string[]>>(() =>
    Object.values(loadedClasses.value).reduce<Record<string, string[]>>(
      (result, loaded) =>
        withStoredFeatureAnswers(
          result,
          character.value.features,
          loaded.entry.url,
          [...loaded.detail.features, ...(loaded.subclass?.features ?? [])],
        ),
      allSelections.value,
    ),
  );

  const steps = computed<LevelUpStepView[]>(() =>
    drafts.value.map((draft, index) => {
      const loaded = loadedClasses.value[draft.classUrl];

      const hitDie = loaded?.entry.hitDie ?? 0;

      return {
        index,
        level: draft.level,
        classUrl: draft.classUrl,
        className: loaded?.entry.name ?? '',
        classLevel: draft.classLevel,
        hitDie,
        features: loaded
          ? getLevelFeatureRows(
              loaded.detail,
              loaded.subclass,
              draft.classLevel,
              allAnswers.value,
            )
          : [],
        isSubclassStep: draft.classLevel === loaded?.subclassStepLevel,
        classSpellListPicks: loaded
          ? getLevelClassSpellListPicks({
              base: loaded.detail,
              subclass: loaded.subclass,
              classUrl: draft.classUrl,
              classLevel: draft.classLevel,
              casterType: getSelectedCasterType(loaded.detail, loaded.subclass),
              preparedSpells: derivePreparedSpellsScaling([
                ...loaded.detail.table,
                ...(loaded.subclass?.table ?? []),
              ]),
              features: character.value.features,
              takenNames: getTakenClassSpellListNames(
                drafts.value.slice(0, index),
              ),
            })
          : [],
        choiceSpellReplacements: loaded
          ? getLevelChoiceSpellReplacements({
              base: loaded.detail,
              subclass: loaded.subclass,
              classUrl: draft.classUrl,
              classLevel: draft.classLevel,
              features: character.value.features,
              removedNames: getSwapRemovedNames(drafts.value.slice(0, index)),
            })
          : [],
        hitPointsGain:
          hitDie > 0
            ? getHitPointsGainForMode(
                draft.gainMode,
                hitDie,
                constitutionModifier.value,
                draft.roll?.rolled ?? null,
              )
            : 0,
      };
    }),
  );

  /**
   * Шаги в порядке показа: повышение характеристик идёт своим шагом сразу за
   * уровнем, который его дал, — так карточки умений уровня остаются
   * компактными, а повышение спрашивается целиком и на виду.
   */
  const wizardSteps = computed<LevelUpWizardStep[]>(() =>
    steps.value.flatMap((step) => {
      // Подпись шага — класс и уровень В КЛАССЕ: у мультикласса «Колдун ·
      // 3 уровень» говорит больше, чем общий пятый
      const levelTitle = `${step.className} · ${step.classLevel} ${LEVEL_UP_WIZARD_LABELS.levelWord}`;

      // Повышение характеристик спрашивается своим шагом, и среди умений
      // уровня его строка не значится
      const featureNames = step.features
        .filter(
          (feature) =>
            !feature.abilityImprovement || feature.featChoices.length === 0,
        )
        .map((feature) => feature.name);

      const contents = [
        ...(step.hitDie > 0 ? [LEVEL_UP_WIZARD_LABELS.hitPointsShort] : []),
        ...(step.isSubclassStep
          ? [LEVEL_UP_WIZARD_LABELS.subclassTitle.toLowerCase()]
          : []),
        ...featureNames,
      ];

      const levelStep: LevelUpWizardStep = {
        key: 'level',
        draftIndex: step.index,
        level: step.level,
        title: levelTitle,
        subtitle: contents.length
          ? contents.join(' · ')
          : LEVEL_UP_WIZARD_LABELS.levelStepSubtitleEmpty,
      };

      if (getAbilityImprovementChoices(step).length === 0) {
        return [levelStep];
      }

      return [
        levelStep,
        {
          key: 'abilities',
          draftIndex: step.index,
          level: step.level,
          title: ABILITY_IMPROVEMENT_STEP_LABELS.title,
          subtitle: levelTitle,
        },
      ];
    }),
  );

  /** Итоговые характеристики персонажа: от них считаются прибавки и предел. */
  const abilityScores = computed(() => getEffectiveAbilities(character.value));

  // Собственные выборы черт, взятых выбором черты: «Посвящённый в магию»
  // просит список, заговоры и заклинание так же, как в окне добавления черты
  const {
    pickedFeats,
    choicesByPick: pickedFeatChoices,
    isRequested: isPickedFeatRequested,
    getChoices: getPickedFeatOwnChoices,
    load: loadPickedFeat,
    resolve: resolvePickedFeat,
    reset: resetPickedFeats,
  } = usePickedFeatChoices();

  /** Выборы умений шагов — без выборов взятых черт. */
  const stepChoices = computed<ClassChoice[]>(() =>
    steps.value.flatMap((step) => step.features.flatMap((row) => row.choices)),
  );

  /**
   * Все выборы мастера вместе с выборами взятых черт: по ним считается, что уже
   * взято из общего списка.
   */
  const allChoices = computed<ClassChoice[]>(() => [
    ...stepChoices.value,
    ...Object.values(pickedFeatChoices.value).flat(),
  ]);

  /**
   * Выборы «что взять взамен» у замен заклинаний: пул у них тот же, что у
   * исходного выбора, и грузится вместе с остальными.
   */
  const swapTakeChoices = computed<ClassChoice[]>(() =>
    steps.value.flatMap((step) =>
      step.choiceSpellReplacements.map((replacement) => replacement.takeChoice),
    ),
  );

  /**
   * Старший круг заклинаний по выборам: у каждого шага свой — заклинание «не
   * выше доступных ячеек» на 6 уровне барда ограничено 3 кругом, а на 7 — уже
   * четвёртым.
   */
  const maxSpellLevelByChoiceId = computed<Record<string, number>>(() =>
    Object.fromEntries(
      steps.value.flatMap((step) => {
        const loaded = loadedClasses.value[step.classUrl];

        const maxSpellLevel = loaded
          ? getCasterMaxSpellLevel(
              getSelectedCasterType(loaded.detail, loaded.subclass),
              step.classLevel,
            )
          : 0;

        return [
          ...step.features.flatMap((row) => row.choices),
          ...step.choiceSpellReplacements.map(
            (replacement) => replacement.takeChoice,
          ),
        ].map((choice) => [choice.id, maxSpellLevel]);
      }),
    ),
  );

  /**
   * Ответы пикеров одним словарём: пулы заклинаний их и читают, и чистят, а
   * лежат ответы по черновикам шагов — каждый со своими ключами. Ключей, за
   * которыми нет ни одного шага, запись не заводит: ответ без своего шага
   * мастеру некуда показать.
   */
  const spellAnswers = computed<Record<string, string[]>>({
    get: () => allSelections.value,
    set: (next) => {
      drafts.value = drafts.value.map((draft) => ({
        ...draft,
        selections: Object.fromEntries(
          Object.entries(draft.selections).map(([id, values]) => [
            id,
            next[id] ?? values,
          ]),
        ),
      }));
    },
  });

  // Пул заклинаний собирается поиском по каталогу, а не лежит в записи класса:
  // «Таинственный арканум» колдуна просит заклинание своего круга из списка
  // колдуна, и перечень в самом умении устарел бы при первом же пополнении
  // справочника
  const {
    getPool: spellPool,
    getSpellOptions,
    getStatus: spellPoolStatus,
    collectChosenSpells,
    load: loadSpellPools,
    retry: retrySpellPool,
  } = useChoiceSpellPools({
    sources: () => [
      { choices: [...stepChoices.value, ...swapTakeChoices.value] },
      // Черта — своей записью: заговоры «Посвящённого в магию» сужаются ответом
      // на её же выбор списка, а ищется он среди выборов той же записи
      ...Object.values(pickedFeatChoices.value).map((choices) => ({ choices })),
    ],
    answers: spellAnswers,
    // Выборы взятых черт к шагу не привязаны: им круг считается по листу
    maxSpellLevel: (choice) =>
      maxSpellLevelByChoiceId.value[choice.id]
      ?? getCharacterMaxSpellLevel(character.value),
  });

  /**
   * Пометки опций пикера: навыки, которыми персонаж уже владеет, и заклинания,
   * которые он уже знает — выбранное на прошлых уровнях остаётся в пуле и без
   * пометки предлагалось бы заново.
   */
  const { getHints: choiceHints } = useChoiceHints({
    sheetKey,
    choices: allChoices,
    selections: allAnswers,
  });

  /**
   * Примета выборов заклинаний, которые мастер спрашивает сейчас: шаги
   * собираются уже после загрузки классов, а выбор приходит ещё и вместе с
   * подклассом, взятым прямо здесь, — поэтому пул догружается по её смене, а не
   * один раз на загрузке.
   */
  const spellChoicesKey = computed(() =>
    getSpellChoicesKey([...allChoices.value, ...swapTakeChoices.value]),
  );

  // Цикла нет: обработчик правит только пулы заклинаний, а примета считается по
  // выборам мастера — от загруженного пула она не меняется.
  watch(spellChoicesKey, handleSpellChoicesChange);

  /** Догружает пулы заклинаний под выборы, которые мастер спрашивает сейчас. */
  function handleSpellChoicesChange(): void {
    void loadSpellPools();
  }

  /**
   * Есть ли на шагах выбор черты — боевой стиль, черта за повышение
   * характеристик, черта взятого варианта умения. Выбор варианта приходит уже
   * после сборки шагов («Уроки первородных» колдуна дают черту происхождения),
   * а выбор черты подкласса — вместе с подклассом, взятым прямо здесь, поэтому
   * каталог черт догружается по его появлению, а не один раз на загрузке
   * классов.
   */
  const hasFeatChoice = computed(() =>
    steps.value.some((step) =>
      step.features.some((row) => row.featChoices.length > 0),
    ),
  );

  // Цикла нет: обработчик правит только каталог черт, а примета считается по
  // выборам умений — от загруженного каталога она не меняется.
  watch(hasFeatChoice, handleFeatChoicePresenceChange);

  /**
   * Догружает каталог черт, когда на шагах появился выбор черты. Без выбора
   * черты каталог не запрашивается — иначе лишний запрос на каждое повышение, а
   * пришедший или загружаемый не запрашивается повторно.
   *
   * @param hasChoice на шагах есть выбор черты.
   */
  function handleFeatChoicePresenceChange(hasChoice: boolean): void {
    if (hasChoice && !featCatalog.value.length && !isFeatsLoading.value) {
      void loadFeats();
    }
  }

  /** Подсказка о неудачной загрузке справочника класса. */
  function showLoadError(): void {
    toast.add({
      color: 'error',
      icon: 'tabler:alert-triangle',
      title: LEVEL_UP_WIZARD_LABELS.loadError,
    });
  }

  /**
   * Загрузка подклассов класса. Ручка `/subclasses` источники не фильтрует,
   * поэтому список отбирается на клиенте по настройке профиля.
   *
   * @param classUrl URL базового класса.
   * @returns опции подклассов; пусто — загрузить не удалось.
   */
  async function loadSubclasses(classUrl: string): Promise<ClassOption[]> {
    isSubclassLoading.value = true;

    try {
      const [response] = await Promise.all([
        $fetch<unknown>(`${CLASSES_DETAIL_BASE_PATH}/${classUrl}/subclasses`, {
          method: 'GET',
          retry: 0,
        }),
        loadSources(),
      ]);

      return parseClassOptions(response, true);
    } catch (error) {
      consola.error('Ошибка загрузки подклассов:', error);
      hasSubclassError.value = true;

      return [];
    } finally {
      isSubclassLoading.value = false;
    }
  }

  /**
   * Загрузка каталога черт для умений улучшения характеристик. Список берётся
   * целиком с `/select`: только он отдаёт повторяемость и прибавки к
   * характеристикам, а фильтрация категорий и уже взятых черт идёт на клиенте.
   */
  async function loadFeats(): Promise<void> {
    isFeatsLoading.value = true;
    hasFeatsError.value = false;

    try {
      const [response] = await Promise.all([
        $fetch<unknown>(FEATS_SELECT_PATH, { method: 'GET', retry: 0 }),
        loadFeatSources(),
      ]);

      featCatalog.value = parseFeatSelectOptions(response);
    } catch (error) {
      consola.error(ABILITY_IMPROVEMENT_LABELS.applyErrorLog, error);
      hasFeatsError.value = true;
    } finally {
      isFeatsLoading.value = false;
    }
  }

  /**
   * Загрузка справочных данных одного класса, уровень в котором растёт.
   *
   * @param target повышение уровня в классе.
   * @returns загруженный класс; null — класса нет на листе либо ответ битый.
   */
  async function loadClass(target: LevelUpTarget): Promise<LoadedClass | null> {
    const entry = getCharacterClasses(character.value).find(
      (characterClass) => characterClass.url === target.classUrl,
    );

    if (!entry) {
      return null;
    }

    const [detail, subclass] = await Promise.all([
      fetchClassDetail(entry.url),
      entry.subclassUrl ? fetchClassDetail(entry.subclassUrl) : null,
    ]);

    if (!detail) {
      return null;
    }

    // Подкласс предлагается на первом взятом уровне не ниже порогового: класс,
    // переваливший порог без подкласса, получает выбор на первом же шаге, а не
    // теряет его совсем.
    const subclassStepLevel = entry.subclassUrl
      ? null
      : (Array.from(
          { length: target.to - target.from },
          (_step, index) => target.from + index + 1,
        ).find((classLevel) => classLevel >= SUBCLASS_SELECTION_MIN_LEVEL)
        ?? null);

    return {
      entry,
      detail,
      subclass,
      subclassOptions:
        subclassStepLevel === null ? [] : await loadSubclasses(entry.url),
      subclassStepLevel,
    };
  }

  /**
   * Подготовка шагов: грузит детали классов, уровень в которых растёт, детали
   * уже выбранных подклассов и, если подкласс ещё не выбран, списки подклассов.
   *
   * @param targets повышения уровня по классам.
   * @returns true — шаги готовы; false — классов нет либо загрузка не удалась.
   */
  async function prepare(targets: LevelUpTarget[]): Promise<boolean> {
    const growing = targets.filter((target) => target.to > target.from);

    if (!growing.length) {
      return false;
    }

    const key = getTargetsKey(growing);

    // Шаги под эту цель уже собраны: возврат с шага на форму и обратно не
    // должен стирать броски и выборы.
    if (preparedKey.value === key) {
      return true;
    }

    isLoading.value = true;
    hasLoadError.value = false;
    hasSubclassError.value = false;

    try {
      const loaded = await Promise.all(growing.map(loadClass));

      if (loaded.includes(null)) {
        showLoadError();
        hasLoadError.value = true;

        return false;
      }

      loadedClasses.value = Object.fromEntries(
        loaded
          .filter((entry): entry is LoadedClass => entry !== null)
          .map((entry) => [entry.entry.url, entry]),
      );

      selectedSubclasses.value = {};
      resetPickedFeats();
      drafts.value = buildLevelDrafts(growing, character.value.level);
      preparedKey.value = key;

      return true;
    } catch (error) {
      consola.error('Ошибка загрузки данных класса:', error);
      showLoadError();
      hasLoadError.value = true;

      return false;
    } finally {
      isLoading.value = false;
    }
  }

  /** Сброс шагов: цель повышения изменилась или мастер закрыт. */
  function reset(): void {
    drafts.value = [];
    loadedClasses.value = {};
    selectedSubclasses.value = {};
    preparedKey.value = null;
    hasLoadError.value = false;
    hasSubclassError.value = false;
    featCatalog.value = [];
    hasFeatsError.value = false;
    resetPickedFeats();
  }

  /**
   * Правка черновика шага; остальные шаги не трогаются.
   *
   * @param index номер шага.
   * @param patch изменённые поля черновика.
   */
  function updateDraft(index: number, patch: Partial<LevelUpStepDraft>): void {
    drafts.value = drafts.value.map((draft, draftIndex) =>
      draftIndex === index ? { ...draft, ...patch } : draft,
    );
  }

  /**
   * Выбор способа прироста хитов на шаге.
   *
   * @param index номер шага.
   * @param mode способ прироста максимума хитов.
   */
  function setGainMode(index: number, mode: HitPointsGainMode): void {
    // Смена способа обнуляет бросок: прежнее значение к новому способу не
    // относится, а в режиме броска шаг снова ждёт кость.
    updateDraft(index, { gainMode: mode, roll: null });
  }

  /**
   * Бросок кости хитов за уровень шага; повторный бросок заменяет прежний.
   *
   * @param index номер шага.
   */
  function rollHitDie(index: number): void {
    const hitDie = steps.value[index]?.hitDie ?? 0;

    if (hitDie <= 0) {
      return;
    }

    const rolled = rollValue(getHitDieFormula(hitDie));

    updateDraft(index, {
      roll: {
        id: crypto.randomUUID(),
        label: getHitDieLabel(hitDie),
        rolled,
        formattedModifier: getFormattedModifier(
          character.value.abilities.constitution,
        ),
        restored: getLevelHitPointsGain(rolled, constitutionModifier.value),
      },
    });
  }

  /**
   * Значения пикера выбора внутри умения.
   *
   * @param index номер шага.
   * @param choiceId идентификатор выбора (он же идентификатор умения).
   * @param values выбранные значения.
   */
  function setSelection(
    index: number,
    choiceId: string,
    values: string[],
  ): void {
    const draft = drafts.value[index];

    if (!draft) {
      return;
    }

    updateDraft(index, {
      selections: { ...draft.selections, [choiceId]: values },
    });
  }

  /**
   * Свободный текст выбора в умении без распознанного пикера.
   *
   * @param index номер шага.
   * @param featureId идентификатор умения.
   * @param value текст выбора.
   */
  function setNote(index: number, featureId: string, value: string): void {
    const draft = drafts.value[index];

    if (!draft) {
      return;
    }

    updateDraft(index, { notes: { ...draft.notes, [featureId]: value } });
  }

  /**
   * Выбор черты в умении. Смена черты обнуляет выбранные характеристики: у
   * новой черты свой список и своё число прибавок.
   *
   * @param index номер шага.
   * @param featureId идентификатор классового умения.
   * @param choiceId идентификатор выбора черты внутри умения.
   * @param featUrl url выбранной черты; '' — выбор снят.
   */
  function setFeatChoice(
    index: number,
    featureId: string,
    choiceId: string,
    featUrl: string,
  ): void {
    const draft = drafts.value[index];

    if (!draft) {
      return;
    }

    const option = featCatalog.value.find((feat) => feat.url === featUrl);

    updateDraft(index, {
      featChoices: {
        ...draft.featChoices,
        [choiceId]: {
          featureId,
          featUrl,
          abilities: Array.from<AbilityKey | null>({
            length: option?.abilityIncreaseCount ?? 0,
          }).fill(null),
        },
      },
    });

    // Выборы самой черты спрашиваются тут же, под её полем
    void loadPickedFeat(choiceId, featUrl);
  }

  /**
   * Выбор характеристики в слоте прибавки выбранной черты.
   *
   * @param index номер шага.
   * @param choiceId идентификатор выбора черты.
   * @param slot номер слота прибавки (с нуля).
   * @param ability выбранная характеристика; null — выбор снят.
   */
  function setFeatAbility(
    index: number,
    choiceId: string,
    slot: number,
    ability: AbilityKey | null,
  ): void {
    const draft = drafts.value[index];

    const choice = draft?.featChoices[choiceId];

    if (!draft || !choice) {
      return;
    }

    updateDraft(index, {
      featChoices: {
        ...draft.featChoices,
        [choiceId]: {
          ...choice,
          abilities: choice.abilities.map((current, currentSlot) =>
            currentSlot === slot ? ability : current,
          ),
        },
      },
    });
  }

  /**
   * Характеристики с прибавками, которые игрок разложил сам: повышениями и
   * слотами черт. Прибавки, привязанные к другим выборам черт, сюда не входят —
   * они сами считаются от этих значений.
   *
   * @param excludedChoiceId выбор, чьи прибавки не учитываются.
   * @returns характеристики с разложенными прибавками.
   */
  function getSlotAbilityScores(excludedChoiceId?: string): CharacterAbilities {
    return withPendingAbilityIncreases(abilityScores.value, [
      ...drafts.value.flatMap((draft) =>
        Object.entries(draft.abilityImprovements)
          .filter(
            ([id, improvement]) =>
              id !== excludedChoiceId && improvement.mode === 'abilities',
          )
          .map(([, improvement]) => improvement.increases),
      ),
      ...Object.entries(allFeatChoices.value)
        .filter(([id]) => id !== excludedChoiceId)
        .map(([, choice]) => collectFeatAbilityIncreases(choice.abilities)),
    ]);
  }

  /**
   * Прибавки черт к характеристике, названной в другом их выборе («Устойчивый»
   * — к характеристике спасброска), по идентификатору выбора черты.
   */
  const linkedFeatIncreases = computed(() =>
    collectLinkedFeatAbilityIncreases(
      allFeatChoices.value,
      pickedFeats.value,
      getSlotAbilityScores(),
      allSelections.value,
    ),
  );

  /**
   * Характеристики, от которых считается предел одного повышения: к итоговым
   * прибавляется всё, что уже разложено в мастере другими повышениями и
   * выбранными чертами. Без этого повышение сразу на несколько уровней подняло
   * бы одну характеристику выше предела.
   *
   * @param choiceId идентификатор выбора, для которого считается предел.
   * @returns характеристики с прибавками мастера.
   */
  function abilityScoresFor(choiceId: string): CharacterAbilities {
    return withPendingAbilityIncreases(getSlotAbilityScores(choiceId), [
      ...Object.entries(linkedFeatIncreases.value)
        .filter(([id]) => id !== choiceId)
        .map(([, increases]) => increases),
    ]);
  }

  /**
   * Ответ на повышение характеристик шага.
   *
   * @param index номер шага.
   * @param choiceId идентификатор выбора черты повышения.
   * @returns ответ игрока; по умолчанию — режим прибавок без прибавок.
   */
  function abilityImprovement(
    index: number,
    choiceId: string,
  ): LevelUpAbilityImprovement {
    return (
      drafts.value[index]?.abilityImprovements[choiceId]
      ?? DEFAULT_ABILITY_IMPROVEMENT
    );
  }

  /**
   * Смена режима повышения. Прежний ответ снимается целиком: прибавки и черта
   * — это два ответа на один и тот же выбор, и оставленный второй уехал бы на
   * лист вместе с первым.
   *
   * @param index номер шага.
   * @param choiceId идентификатор выбора черты повышения.
   * @param mode новый режим.
   */
  function setAbilityImprovementMode(
    index: number,
    choiceId: string,
    mode: AbilityImprovementMode,
  ): void {
    const draft = drafts.value[index];

    if (!draft) {
      return;
    }

    updateDraft(index, {
      featChoices: omit(draft.featChoices, [choiceId]),
      abilityImprovements: {
        ...draft.abilityImprovements,
        [choiceId]: { mode, increases: {} },
      },
    });

    void loadPickedFeat(choiceId, '');
  }

  /**
   * Шаг ± у характеристики в режиме прибавок.
   *
   * @param index номер шага.
   * @param choiceId идентификатор выбора черты повышения.
   * @param ability ключ характеристики.
   * @param delta шаг изменения (+1 или −1).
   */
  function stepAbilityImprovement(
    index: number,
    choiceId: string,
    ability: AbilityKey,
    delta: number,
  ): void {
    const draft = drafts.value[index];

    if (!draft) {
      return;
    }

    const current = abilityImprovement(index, choiceId);

    updateDraft(index, {
      abilityImprovements: {
        ...draft.abilityImprovements,
        [choiceId]: {
          ...current,
          increases: withAbilityImprovementStep(
            abilityScoresFor(choiceId),
            current.increases,
            ability,
            delta,
          ),
        },
      },
    });
  }

  /**
   * Сброс разложенных прибавок повышения.
   *
   * @param index номер шага.
   * @param choiceId идентификатор выбора черты повышения.
   */
  function resetAbilityImprovement(index: number, choiceId: string): void {
    const draft = drafts.value[index];

    if (!draft) {
      return;
    }

    updateDraft(index, {
      abilityImprovements: {
        ...draft.abilityImprovements,
        [choiceId]: { ...abilityImprovement(index, choiceId), increases: {} },
      },
    });
  }

  /**
   * Подклассы класса шага, разрешённые источниками профиля.
   *
   * @param index номер шага.
   * @returns опции подклассов.
   */
  function subclassOptions(index: number): ClassOption[] {
    const classUrl = drafts.value[index]?.classUrl;

    return filterClassOptionsBySources(
      classUrl ? (loadedClasses.value[classUrl]?.subclassOptions ?? []) : [],
      selectedSourceIds.value,
    );
  }

  /**
   * Подкласс, выбранный в мастере для класса шага.
   *
   * @param index номер шага.
   * @returns URL подкласса; null — выбора не было.
   */
  function selectedSubclassUrl(index: number): string | null {
    const classUrl = drafts.value[index]?.classUrl;

    return classUrl ? (selectedSubclasses.value[classUrl] ?? null) : null;
  }

  /**
   * Выбор подкласса на его шаге: догружает деталь, после чего шаги пересобирают
   * умения подкласса. Выборы, чьи умения исчезли вместе с прежним подклассом,
   * снимаются.
   *
   * @param index номер шага.
   * @param subclassUrl URL выбранного подкласса.
   */
  async function selectSubclass(
    index: number,
    subclassUrl: string,
  ): Promise<void> {
    const classUrl = drafts.value[index]?.classUrl;

    const loaded = classUrl ? loadedClasses.value[classUrl] : undefined;

    if (
      !classUrl
      || !loaded
      || selectedSubclasses.value[classUrl] === subclassUrl
    ) {
      return;
    }

    isSubclassLoading.value = true;

    try {
      const detail = await fetchClassDetail(subclassUrl);

      if (!detail) {
        showLoadError();

        return;
      }

      loadedClasses.value = {
        ...loadedClasses.value,
        [classUrl]: { ...loaded, subclass: detail },
      };

      selectedSubclasses.value = {
        ...selectedSubclasses.value,
        [classUrl]: subclassUrl,
      };

      pruneSelections();
    } catch (error) {
      consola.error('Ошибка загрузки подкласса:', error);
      showLoadError();
    } finally {
      isSubclassLoading.value = false;
    }
  }

  /**
   * Снятие ответов, вопросов которых больше нет среди шагов: смена подкласса
   * уносит его умения, а с ними и выбранное в них.
   *
   * Ответы пикеров лежат под идентификатором ВЫБОРА (`<умение>:<ключ>`), а
   * подписи — под идентификатором умения, поэтому наборов ключей два. Один на
   * оба словаря вычищал ответы выборов до единого: выбор подкласса на третьем
   * уровне забирал воззвания, выбранные шагом раньше.
   */
  function pruneSelections(): void {
    const rows = steps.value.flatMap((step) => step.features);

    const knownFeatureIds = new Set(rows.map((row) => row.id));

    // Добор списка класса лежит среди ответов пикеров, но выбором умения не
    // значится — без него смена подкласса стирала бы и добор
    const knownChoiceIds = new Set([
      ...rows.flatMap((row) => row.choices.map((choice) => choice.id)),
      // Замена варианта выбором умения не значится, а ответ у неё свой
      ...rows.flatMap((row) =>
        row.optionReplacement ? [row.optionReplacement.id] : [],
      ),
      // Ответы на выборы взятых черт лежат там же, а выбором умения не значатся
      ...Object.values(pickedFeatChoices.value)
        .flat()
        .map((choice) => choice.id),
      ...steps.value.flatMap((step) =>
        step.classSpellListPicks.map((pick) => pick.id),
      ),
      // Замена заклинаний тоже лежит среди ответов пикеров, а выбором умения
      // не значится
      ...steps.value.flatMap((step) =>
        step.choiceSpellReplacements.flatMap((replacement) => [
          replacement.removeId,
          replacement.takeChoice.id,
        ]),
      ),
    ]);

    drafts.value = drafts.value.map((draft) => ({
      ...draft,
      selections: pickKnownEntries(draft.selections, knownChoiceIds),
      notes: pickKnownEntries(draft.notes, knownFeatureIds),
    }));
  }

  /**
   * Опции пикера по типу выбора: навыки, компетентность, языки, инструменты.
   *
   * @param choice распознанный выбор внутри умения.
   * @returns опции для селектора.
   */
  function choiceOptions(choice: ClassChoice): string[] {
    // Заклинания приходят загруженным пулом, а не резолвятся по типу выбора: в
    // самой записи класса их нет.
    if (choice.kind === 'spell') {
      return getSpellOptions(choice);
    }

    return resolveChoiceOptions(choice, {
      skillNames: skillNames.value,
      proficientSkillNames: proficientSkillNames.value,
      chosenProficientSkills: getChosenProficientSkills(
        allChoices.value,
        allSelections.value,
        choice.id,
      ),
      knownLanguages: character.value.proficiencies.languages,
      knownTools: getToolNames(character.value.proficiencies.tools),
      allLanguages: allLanguages.value,
      allTools: getToolNamesForGroups(choice.toolGroups),
      // Пул оружейного приёма — оружие во владении: приём даётся только
      // знакомому оружию.
      ownedWeaponNames: getOwnedWeaponNames(character.value),
      proficientSavingThrowNames: character.value.savingThrows
        .filter((savingThrow) => savingThrow.proficient)
        .map((savingThrow) => ABILITY_LABELS[savingThrow.key]),
      // Варианты, взятые на прошлых уровнях и на других ступенях этого мастера:
      // одно и то же воззвание по правилам дважды не берут
      takenOptionValues: getTakenOptionValues(choice, allAnswers.value),
    });
  }

  /**
   * Бонус мастерства, который персонаж получит по итогам повышения: выбор
   * «по бонусу мастерства» спрашивается на новом уровне, а не на прежнем.
   */
  const levelUpProficiencyBonus = computed(() =>
    getCharacterProficiencyBonus({
      ...character.value,
      level: Math.max(
        character.value.level,
        ...drafts.value.map((draft) => draft.level),
      ),
    }),
  );

  /**
   * Выбор умения для единого пикера: варианты, готовность пула, подписи поля
   * и окна. Заклинания приходят пулом со своей готовностью — пока пул в пути,
   * выбор не считается ни выполненным, ни пустым.
   *
   * @param choice распознанный выбор внутри умения.
   * @param origin умение, его источник и уровень — для подзаголовка окна.
   * @returns выбор для пикера.
   */
  function choiceControl(
    choice: ClassChoice,
    origin?: SheetChoiceOrigin,
  ): SheetChoiceControl {
    return buildChoiceControl(choice, {
      names: choiceOptions(choice),
      hints: choiceHints(choice),
      spellPool: spellPool(choice),
      status: choice.kind === 'spell' ? spellPoolStatus(choice) : 'ready',
      toolEntries: toolCatalogItems.value,
      proficiencyBonus: levelUpProficiencyBonus.value,
      origin,
    });
  }

  /**
   * Собственные выборы взятой черты единым пикером. Только показанные: выбор
   * заклинаний ждёт ответа про список, иначе пул был бы собран не из того
   * списка.
   *
   * @param choiceId идентификатор выбора черты.
   * @returns выборы черты для пикера; пусто — деталь черты ещё не пришла.
   */
  function pickedFeatControls(choiceId: string): SheetChoiceControl[] {
    const summary = pickedFeats.value[choiceId];

    if (!summary) {
      return [];
    }

    const origin: SheetChoiceOrigin = {
      featureName: summary.name,
      originLabel: FEATURE_ORIGIN_LABELS.feat,
      level: null,
    };

    return getVisibleFeatChoices(
      pickedFeatChoices.value[choiceId] ?? [],
      allSelections.value,
    ).map((ownChoice) => choiceControl(ownChoice, origin));
  }

  /**
   * Черты, доступные выбору черты в умении шага: из каталога уходят черты вне
   * категорий и списка выбора, уже взятые на листе и выбранные на других
   * шагах мастера.
   *
   * @param index номер шага.
   * @param choice выбор черты внутри умения.
   * @returns черты для селектора.
   */
  function featOptions(index: number, choice: ClassChoice): FeatSelectOption[] {
    const selectedUrl = drafts.value[index]?.featChoices[choice.id]?.featUrl;

    // Черты, занятые другими выборами этого же мастера, тоже недоступны:
    // повышение на несколько уровней даёт выбор не по одному разу.
    const chosenElsewhere = Object.entries(allFeatChoices.value)
      .filter(([id, entry]) => id !== choice.id && entry.featUrl)
      .map(([, entry]) => entry.featUrl);

    return getFeatChoiceOptions(
      featCatalog.value,
      choice,
      new Set([...takenFeatUrls.value, ...chosenElsewhere]),
      selectedUrl ?? '',
      selectedFeatSourceIds.value,
      // У выбора за повышение характеристик сама черта «Улучшение
      // характеристик» из пула уходит: её прибавки — это режим шага.
      isAbilityImprovementFeatChoice(choice),
    );
  }

  /**
   * Черта, выбранная в умении шага.
   *
   * @param index номер шага.
   * @param choiceId идентификатор выбора черты.
   * @returns опция черты; null — выбора не было либо черта не из каталога.
   */
  function selectedFeat(
    index: number,
    choiceId: string,
  ): FeatSelectOption | null {
    const featUrl = drafts.value[index]?.featChoices[choiceId]?.featUrl;

    if (!featUrl) {
      return null;
    }

    return featCatalog.value.find((feat) => feat.url === featUrl) ?? null;
  }

  /**
   * Незаполненные выборы черт на шаге: у каждого выбора черты в умениях уровня
   * должна быть выбрана черта, а у черты с прибавками — заполнены все слоты
   * характеристик. Неудачная загрузка каталога требование снимает — иначе шаг
   * стал бы тупиком.
   *
   * @param step шаг мастера.
   * @param draft черновик шага.
   * @returns сколько выборов черт ещё не заполнено.
   */
  function getIncompleteFeatChoiceCount(
    step: LevelUpStepView,
    draft: LevelUpStepDraft,
  ): number {
    if (hasFeatsError.value) {
      return 0;
    }

    // Выборы повышения характеристик проверяет свой шаг: на шаге уровня их
    // карточек нет вовсе, и требовать там черту значило бы запереть уровень.
    const improvementChoiceIds = new Set(
      getAbilityImprovementChoices(step).map((choice) => choice.id),
    );

    const incomplete = step.features
      .flatMap((row) => row.featChoices)
      .filter((featChoice) => !improvementChoiceIds.has(featChoice.id))
      .filter((featChoice) => {
        const choice = draft.featChoices[featChoice.id];

        if (!choice?.featUrl) {
          return true;
        }

        return (
          choice.abilities.includes(null)
          || getPickedFeatPendingCount(featChoice.id, draft) > 0
        );
      });

    return incomplete.length;
  }

  /**
   * Незакрытые выборы шага повышения характеристик: у каждого его выбора должны
   * быть разложены прибавки либо взята черта со всеми слотами. Неудачная
   * загрузка каталога требование к черте снимает — иначе шаг стал бы тупиком.
   *
   * @param index номер шага уровня.
   * @returns сколько повышений ещё не закрыто.
   */
  function getAbilityImprovementPendingCount(index: number): number {
    const step = steps.value[index];

    const draft = drafts.value[index];

    if (!step || !draft) {
      return 0;
    }

    return getAbilityImprovementChoices(step).filter((choice) => {
      const improvement = abilityImprovement(index, choice.id);

      if (improvement.mode === 'feat' && hasFeatsError.value) {
        return false;
      }

      return (
        !isAbilityImprovementComplete(
          improvement,
          draft.featChoices[choice.id],
          abilityScoresFor(choice.id),
        )
        // Черта вместо прибавок спрашивает и свои выборы
        || getPickedFeatPendingCount(choice.id, draft) > 0
      );
    }).length;
  }

  /**
   * Незакрытые выборы среди собранных для пикера.
   *
   * Пул заклинаний в пути или не загрузился — выбор не закрыт: иначе игрок
   * прошёл бы шаг с «Выберите 0» и без заклинания, которое ему положено. Пустой
   * готовый пул требование снимает — так у выбора оружейного приёма без оружия
   * во владении шаг не становится тупиком.
   *
   * @param controls выборы для пикера.
   * @param draft черновик шага.
   * @returns сколько выборов ещё не сделано.
   */
  function getPendingControlCount(
    controls: SheetChoiceControl[],
    draft: LevelUpStepDraft,
  ): number {
    return controls.filter((control) => {
      if (control.status !== 'ready') {
        return true;
      }

      if (!control.options.length) {
        return false;
      }

      return (
        (draft.selections[control.choice.id] ?? []).length
        < control.requiredCount
      );
    }).length;
  }

  /**
   * Незакрытые выборы одного умения на шаге: по ним карточка умения и рельса
   * показывают счётчик.
   *
   * @param row строка умения.
   * @param draft черновик шага.
   * @returns сколько выборов умения ещё не сделано.
   */
  function getFeatureRowPendingCount(
    row: ClassFeatureRow,
    draft: LevelUpStepDraft,
  ): number {
    return (
      getPendingControlCount(
        row.choices.map((choice) => choiceControl(choice)),
        draft,
      ) + getPendingReplacementCount(row, draft)
    );
  }

  /**
   * Сколько ответов ещё ждёт сама взятая черта: её деталь в пути либо на её
   * выборы — список, заговоры, заклинание — ответили не до конца.
   *
   * @param choiceId идентификатор выбора черты.
   * @param draft черновик шага, на котором черту взяли.
   * @returns число незакрытых выборов черты; деталь в пути считается за один.
   */
  function getPickedFeatPendingCount(
    choiceId: string,
    draft: LevelUpStepDraft,
  ): number {
    if (isPickedFeatRequested(choiceId)) {
      return 1;
    }

    return getPendingControlCount(pickedFeatControls(choiceId), draft);
  }

  /**
   * Незакрытые выборы шага уровня: бросок кости хитов в режиме броска, выборы
   * умений, выборы черт и подкласс на шаге подкласса (если список подклассов
   * загрузился непустым).
   *
   * @param index номер шага уровня.
   * @returns сколько выборов ещё не сделано; 0 — можно идти дальше.
   */
  function getLevelStepPendingCount(index: number): number {
    const step = steps.value[index];

    const draft = drafts.value[index];

    if (!step || !draft) {
      return 0;
    }

    const rollPending =
      step.hitDie > 0 && draft.gainMode === 'roll' && !draft.roll ? 1 : 0;

    const choicesPending = step.features.reduce(
      (total, row) => total + getFeatureRowPendingCount(row, draft),
      0,
    );

    const subclassPending =
      step.isSubclassStep
      && subclassOptions(index).length > 0
      && !selectedSubclassUrl(index)
        ? 1
        : 0;

    // Замена необязательна, но наполовину сделанная — это недоделка: убранное
    // без взятого взамен лист потерял бы молча
    const swapsPending = step.choiceSpellReplacements.filter(
      (replacement) =>
        !draft.selections[replacement.removeId]?.length
        !== !draft.selections[replacement.takeChoice.id]?.length,
    ).length;

    return (
      rollPending
      + choicesPending
      + getIncompleteFeatChoiceCount(step, draft)
      + subclassPending
      + swapsPending
    );
  }

  /**
   * Незакрытые выборы шага в порядке показа: уровень и его повышение
   * характеристик считаются каждый своим правилом.
   *
   * @param viewIndex номер шага среди показываемых.
   * @returns сколько выборов ещё не сделано; 0 — шаг закрыт.
   */
  function getStepPendingCount(viewIndex: number): number {
    const view = wizardSteps.value[viewIndex];

    if (!view) {
      return 0;
    }

    return view.key === 'abilities'
      ? getAbilityImprovementPendingCount(view.draftIndex)
      : getLevelStepPendingCount(view.draftIndex);
  }

  /**
   * Готовность шага в порядке показа.
   *
   * @param viewIndex номер шага среди показываемых.
   * @returns true — можно идти дальше.
   */
  function isStepValid(viewIndex: number): boolean {
    return (
      wizardSteps.value[viewIndex] !== undefined
      && getStepPendingCount(viewIndex) === 0
    );
  }

  /**
   * Особенности черт, выбранных в умениях и выданных ими без выбора: описание
   * черты догружается из справочника (в каталоге `/select` его нет).
   * Идентификатор привязан к классовому умению, поэтому снятие уровня забирает
   * черту вместе с умением, а повторный выбор той же черты на другом уровне
   * не схлопывается.
   *
   * @returns особенности черт и подписи выбора по идентификаторам умений.
   */
  async function buildChosenFeatFeatures(): Promise<{
    features: CharacterFeature[];
    choiceLabels: Record<string, string>;
  }> {
    // Уровень берётся из шага, на котором сделан выбор: по нему снятие уровня
    // забирает черту вместе с давшим её умением.
    const entries = drafts.value.flatMap((draft, index) => [
      // У выбранной черты — идентификатор её выбора: по нему лежит деталь, на
      // которой игрок ответил на выборы самой черты
      ...Object.entries(draft.featChoices)
        .filter(([, choice]) => choice.featUrl)
        .map(([choiceId, choice]) => ({
          featureId: choice.featureId,
          featUrl: choice.featUrl,
          level: draft.classLevel,
          segment: CLASS_FEAT_CHOICE_ID_SEGMENT,
          choiceId,
        })),
      // Черты без выбора умение выдаёт на своём уровне — как черту
      // происхождения предыстория
      ...(steps.value[index]?.features ?? []).flatMap((row) =>
        row.grantedFeatUrls.map((featUrl) => ({
          featureId: row.id,
          featUrl,
          level: draft.classLevel,
          segment: CLASS_GRANTED_FEAT_ID_SEGMENT,
          choiceId: '',
        })),
      ),
    ]);

    const summaries = await Promise.all(
      entries.map((entry) =>
        entry.choiceId
          ? resolvePickedFeat(entry.choiceId, entry.featUrl)
          : fetchFeatDetail(entry.featUrl),
      ),
    );

    const features: CharacterFeature[] = [];
    const choiceLabels: Record<string, string> = {};

    for (const [index, entry] of entries.entries()) {
      const summary = summaries[index];

      if (!summary) {
        continue;
      }

      // Ответы на выборы самой черты ложатся в запись так же, как при
      // добавлении черты окном: владения — в снимок, заклинания — в список
      // записи, остальное лист хранит ответом. Выданная без выбора черта своих
      // выборов в мастере не спрашивает
      const ownChoices = entry.choiceId ? getPickedFeatOwnChoices(summary) : [];

      features.push({
        ...buildFeatFeature(summary, {
          ...collectPickedFeatGrants(
            summary,
            ownChoices,
            allSelections.value,
            proficientSkillNames.value,
          ),
          spells: collectChosenSpells({ choices: ownChoices }),
        }),
        id: `${entry.featureId}:${entry.segment}:${summary.url}`,
        level: entry.level,
      });

      // У умения бывает не один выбор черты: подпись собирается из всех
      const previous = choiceLabels[entry.featureId];

      choiceLabels[entry.featureId] = previous
        ? `${previous}, ${summary.name}`
        : summary.name;
    }

    return { features, choiceLabels };
  }

  /**
   * Записи листа о взятых повышениях характеристик: по записи на каждое
   * повышение, где игрок разложил прибавки. Режим черты сюда не идёт — черта
   * приезжает своим путём, вместе с остальными выборами умений.
   *
   * @returns особенности с эффектами повышения; пусто — повышений не было.
   */
  function buildAbilityImprovementFeatures(): CharacterFeature[] {
    return drafts.value.flatMap((draft, index) => {
      const step = steps.value[index];

      if (!step) {
        return [];
      }

      const className = loadedClasses.value[draft.classUrl]?.entry.name ?? '';

      return getAbilityImprovementRows(step).flatMap((row) =>
        row.featChoices.flatMap((choice) => {
          const improvement = draft.abilityImprovements[choice.id];

          if (
            improvement?.mode !== 'abilities'
            || getAbilityImprovementSpent(improvement.increases) === 0
          ) {
            return [];
          }

          return [
            buildAbilityImprovementFeature({
              featureRowId: row.id,
              className,
              classLevel: draft.classLevel,
              increases: improvement.increases,
            }),
          ];
        }),
      );
    });
  }

  /**
   * Сборка итога мастера. Умения берутся за взятые уровни каждого класса;
   * выбранный здесь подкласс приносит и свои умения более ранних уровней.
   * Выбранные черты догружаются из справочника, поэтому сборка асинхронна.
   *
   * @param experience суммарный опыт персонажа.
   * @returns итог для листа; null — детали классов не загружены либо черту
   *   загрузить не удалось.
   */
  async function buildPayload(
    experience: number,
  ): Promise<LevelUpPayload | null> {
    const loaded = Object.values(loadedClasses.value);

    if (!loaded.length) {
      return null;
    }

    const chosenFeatCount = Object.values(allFeatChoices.value).filter(
      (choice) => choice.featUrl,
    ).length;

    let featFeatures: CharacterFeature[] = [];
    let featChoiceLabels: Record<string, string> = {};

    try {
      const chosen = await buildChosenFeatFeatures();

      featFeatures = chosen.features;
      featChoiceLabels = chosen.choiceLabels;
    } catch (error) {
      consola.error(ABILITY_IMPROVEMENT_LABELS.applyErrorLog, error);

      return null;
    }

    // Часть черт не загрузилась: применять повышение с потерянной чертой
    // нельзя — игрок остался бы без выбранного и без предупреждения.
    if (featFeatures.length < chosenFeatCount) {
      return null;
    }

    const rows = steps.value.flatMap((step) => step.features);

    // Выбранные заклинания — на записи своих умений: лист ведёт их наравне с
    // выданными умением, и снятие класса забирает их вместе с ним.
    //
    // Складываются по всем шагам, а не берутся с последнего: «Таинственный
    // арканум» просит заклинание на 11, 13, 15 и 17 уровнях, а запись умения у
    // всех четырёх одна.
    // Заклинания, уже лежащие на записях листа: запись, которую уровень
    // пересобирает, заменяет прежнюю целиком, и без них заклинание, выбранное
    // на прошлом уровне, пропало бы — «Таинственный арканум» на 13 уровне
    // потерял бы заклинание 6 круга, взятое на 11
    const storedSpellsByFeature = character.value.features.reduce<
      Record<string, CharacterSpell[]>
    >(
      (result, feature) =>
        feature.spells?.length
          ? { ...result, [feature.id]: [...feature.spells] }
          : result,
      {},
    );

    // Добор списка класса ложится на запись своего умения тем же путём, что и
    // выбранное в выборах умений
    const classSpellListPicks = steps.value.flatMap((step) =>
      step.classSpellListPicks.map((pick) => ({
        featureId: pick.featureId,
        spells: toChosenClassListSpells(
          pick.pool,
          drafts.value[step.index]?.selections[pick.id] ?? [],
        ),
      })),
    );

    const chosenSpellsByFeature = [
      ...rows.map((row) => ({
        featureId: row.id,
        spells: collectChosenSpells({ choices: row.choices }),
      })),
      ...classSpellListPicks,
    ].reduce<Record<string, CharacterSpell[]>>(
      (result, featureSpells) => ({
        ...result,
        [featureSpells.featureId]: [
          ...(result[featureSpells.featureId] ?? []),
          ...featureSpells.spells,
        ],
      }),
      storedSpellsByFeature,
    );

    // Из ответов берётся только текст выбора: владения ведёт снимок на самой
    // записи умения — так же, как у черты. Два хозяина у одного владения
    // означали бы, что снятие класса заберёт его лишь наполовину.
    const { featureChoices } = collectChoiceSelections(
      rows,
      allSelections.value,
    );

    // Ответы игрока, с которыми собирается снимок владений каждого умения:
    // вместе с ответами прошлых уровней — пересобранное умение заменяет запись
    // целиком, и без них выбранное раньше пропало бы
    const featureAnswers = {
      answers: allAnswers.value,
      proficientSkillNames: proficientSkillNames.value,
    };

    const choices = {
      ...allNotes.value,
      ...featureChoices,
      ...featChoiceLabels,
    };

    // Новые уровни классов: у каждого — максимальный взятый в мастере уровень.
    const classLevels: Record<string, number> = {};

    for (const draft of drafts.value) {
      classLevels[draft.classUrl] = Math.max(
        classLevels[draft.classUrl] ?? 0,
        draft.classLevel,
      );
    }

    const classPatches: Record<string, LevelUpClassPatch> = {};

    const classFeatures: CharacterFeature[] = [];
    const classResources: CharacterClassResource[] = [];

    for (const entry of loaded) {
      const { detail, subclass } = entry;

      const table = [...detail.table, ...(subclass?.table ?? [])];

      const level = classLevels[entry.entry.url] ?? entry.entry.level;

      const levelFeatures = drafts.value
        .filter((draft) => draft.classUrl === entry.entry.url)
        .flatMap((draft) =>
          buildLevelClassFeatures(
            detail,
            subclass,
            draft.classLevel,
            choices,
            featureAnswers,
          ),
        );

      const chosenSubclassUrl = selectedSubclasses.value[entry.entry.url];

      // Подкласс, выбранный прямо здесь, приносит и умения более ранних уровней.
      classFeatures.push(
        ...(chosenSubclassUrl && subclass
          ? mergeCharacterFeatures(
              levelFeatures,
              buildSubclassFeatures(
                entry.entry.url,
                subclass,
                level,
                choices,
                featureAnswers,
              ),
            )
          : levelFeatures),
      );

      classResources.push(
        ...deriveClassResources(entry.entry.url, table, level),
      );

      classPatches[entry.entry.url] = {
        subclass:
          chosenSubclassUrl && subclass
            ? {
                url: chosenSubclassUrl,
                name: subclass.name,
                casterType: getSelectedCasterType(detail, subclass),
              }
            : null,
        preparedSpells: derivePreparedSpellsScaling(table),
        preparedCantrips: deriveCantripsScaling(table),
      };
    }

    // Умение, где игрок выбирает список класса сам, при пересборке снова
    // приходит со всем списком — список уходит, выбранное раньше вернёт
    // `storedSpellsByFeature`
    const chosenListFeatureIds = new Set(
      character.value.features
        .filter((feature) => feature.classSpellListMode === 'chosen')
        .map((feature) => feature.id),
    );

    const rebuiltFeatureIds = new Set(
      classFeatures.map((feature) => feature.id),
    );

    // Умение, которое этот уровень не пересобирает, в итог не попало бы вовсе,
    // и добирать было бы не на что: оно идёт своей записью с листа
    const pickedFeatureIds = new Set(
      classSpellListPicks
        .filter((pick) => pick.spells.length > 0)
        .map((pick) => pick.featureId),
    );

    // Замены заклинаний: берутся только целые — убранное и взятое взамен.
    // Взятое приходит записью пула с отметками исходного выбора
    const swaps = steps.value.flatMap((step) =>
      step.choiceSpellReplacements.flatMap<ChoiceSpellSwap>((replacement) => {
        const selections = drafts.value[step.index]?.selections ?? {};
        const removeName = selections[replacement.removeId]?.[0];

        const [spell] = collectChosenSpells({
          choices: [replacement.takeChoice],
        });

        return removeName && spell
          ? [
              {
                featureId: replacement.featureId,
                choiceKey: replacement.choiceKey,
                removeName,
                spell,
              },
            ]
          : [];
      }),
    );

    // Умение, которое этот уровень не пересобирает, в итог не попало бы вовсе,
    // и менять было бы не на чём: оно идёт своей записью с листа
    const swappedFeatureIds = new Set(swaps.map((swap) => swap.featureId));

    const pickedStoredFeatures = character.value.features.filter(
      (feature) =>
        (pickedFeatureIds.has(feature.id) || swappedFeatureIds.has(feature.id))
        && !rebuiltFeatureIds.has(feature.id),
    );

    return {
      experience,
      classLevels,
      hitPointsGains: steps.value.map((step) => ({
        classUrl: step.classUrl,
        amount: step.hitPointsGain,
      })),
      classPatches,
      features: withSwappedChoiceSpells(
        withChosenFeatureSpells(
          [
            ...classFeatures.map((feature) =>
              chosenListFeatureIds.has(feature.id)
                ? withChosenClassSpellList(feature)
                : feature,
            ),
            ...pickedStoredFeatures,
            ...featFeatures,
            ...buildAbilityImprovementFeatures(),
          ],
          chosenSpellsByFeature,
        ),
        swaps,
      ),
      classResources,
      // Навыки и языки, названные в умениях, приходят снимком самой записи
      // умения: здесь их нет вовсе
      skills: {
        proficient: [],
        expertise: [],
      },
      languages: [],
      abilityIncreases: mergeAbilityIncreases([
        ...Object.values(allFeatChoices.value).map((choice) =>
          collectFeatAbilityIncreases(choice.abilities),
        ),
        ...Object.values(linkedFeatIncreases.value),
      ]),
    };
  }

  return {
    steps,
    wizardSteps,
    drafts: computed(() => drafts.value),
    abilityScoresFor,
    isLoading,
    hasLoadError,
    subclassOptions,
    isSubclassLoading,
    hasSubclassError,
    selectedSubclassUrl,
    isFeatsLoading,
    hasFeatsError,
    prepare,
    reset,
    setGainMode,
    rollHitDie,
    setSelection,
    setNote,
    setFeatChoice,
    setFeatAbility,
    abilityImprovement,
    setAbilityImprovementMode,
    stepAbilityImprovement,
    resetAbilityImprovement,
    selectSubclass,
    choiceControl,
    getFeatureRowPendingCount,
    pickedFeatControls,
    getPickedFeatPendingCount,
    retrySpellPool,
    featOptions,
    selectedFeat,
    isStepValid,
    getStepPendingCount,
    buildPayload,
  };
}
