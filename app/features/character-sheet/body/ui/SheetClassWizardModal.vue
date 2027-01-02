<script setup lang="ts">
  import type { TabsItem } from '@nuxt/ui';

  import type {
    AbilityImprovementMode,
    AbilityKey,
    CharacterAbilities,
    CharacterFeature,
    CharacterInventoryItem,
    CharacterSpell,
    ClassChoice,
    ClassOption,
    ClassSpellListMode,
    ClassSummary,
    ClassWizardTab,
    FeatSelectOption,
    LevelUpAbilityImprovement,
    LevelUpFeatChoice,
    SheetChoiceControl,
    SheetChoiceOption,
    SheetChoiceOrigin,
  } from '../../model';

  import { omit } from 'es-toolkit';

  import { ACTION_LABELS } from '~/shared/consts';
  import { ClassDrawer } from '~classes/drawer';
  import { MarkupRender } from '~ui/markup';

  import {
    useCatalogSourceQuery,
    useCharacterSheet,
    useChoiceHints,
    useChoiceSpellPools,
    usePickedFeatChoices,
    useSheetOverlay,
    useToolCatalog,
  } from '../../composables';
  import {
    ABILITY_IMPROVEMENT_LABELS,
    ABILITY_LABELS,
    buildAbilityImprovementFeature,
    buildChoiceControl,
    buildClassFeatures,
    buildFeatFeature,
    buildStartingEquipmentItems,
    CLASS_FEAT_CHOICE_ID_SEGMENT,
    CLASS_FEAT_INVALID_RESPONSE_ERROR,
    CLASS_GRANTED_FEAT_ID_SEGMENT,
    CLASS_SKILLS_CHOICE_ID,
    CLASS_SOURCES_ASYNC_DATA_KEY,
    CLASS_SPELL_LIST_DEFAULT_MODE,
    CLASS_WIZARD_LABELS,
    CLASS_WIZARD_TAB_LABELS,
    CLASS_WIZARD_TAB_ORDER,
    CLASSES_DETAIL_BASE_PATH,
    CLASSES_FILTERS_PATH,
    CLASSES_SEARCH_PATH,
    collectFeatAbilityIncreases,
    collectLinkedFeatAbilityIncreases,
    collectPickedFeatGrants,
    CUSTOM_CLASS_LABELS,
    CUSTOM_CLASS_URL_PREFIX,
    DEFAULT_ABILITY_IMPROVEMENT,
    deriveCantripsScaling,
    deriveClassResources,
    derivePreparedSpellsScaling,
    FEAT_SOURCES_ASYNC_DATA_KEY,
    FEATS_FILTERS_PATH,
    FEATS_SELECT_PATH,
    FEATURE_ORIGIN_LABELS,
    fetchFeatDetail,
    filterChoicesByLevel,
    getAbilityImprovementSpent,
    getCasterMaxSpellLevel,
    getCharacterClasses,
    getCharacterProficiencyBonus,
    getChoiceModalSubtitle,
    getChosenFeatureOptionKeys,
    getChosenOptionFeatUrls,
    getChosenProficientSkills,
    getClassFeatureChoices,
    getClassFeatureId,
    getClassListSpellPool,
    getClassMaxHitPoints,
    getClassOwnGrantsFeatureId,
    getClassSkillChoice,
    getClassSpellListPreparedHint,
    getClassToolChoice,
    getEffectiveAbilities,
    getFeatChoiceOptions,
    getFeatChoicesUpToLevel,
    getFeatUrlFromFeatureId,
    getHitDieAverage,
    getLevelFeatChoices,
    getLevelHitPointsGain,
    getMulticlassRequirementWarning,
    getSelectedCasterType,
    getSpellChoicesKey,
    getSubclassAvailableHint,
    getTakenOptionValues,
    getToolNames,
    getVisibleFeatChoices,
    getWeaponNamesForProficiencies,
    isAbilityImprovementComplete,
    isAbilityImprovementFeatChoice,
    LANGUAGE_PROFICIENCY_GROUPS,
    LEVEL_UP_WIZARD_LABELS,
    matchArmorProficiencies,
    matchClassProficiencies,
    matchToolProficiencies,
    mergeAbilityIncreases,
    MULTICLASS_PROFICIENCY_LABELS,
    parseClassDetail,
    parseClassOptions,
    parseFeatSelectOptions,
    resolveChoiceOptions,
    SHEET_CLASS_WIZARD_LIST_LABELS,
    SHEET_SEARCH_LABELS,
    SHEET_WIZARD_FEATURE_CARD_CLASS,
    SHEET_WIZARD_SECTION_CLASS,
    STARTING_EQUIPMENT_SKIP_VALUE,
    SUBCLASS_SELECTION_MIN_LEVEL,
    toChosenClassListSpells,
    toSpellPickerOptions,
    unionToolProficiencies,
    withAbilityImprovementStep,
    withChosenClassSpellList,
    withChosenFeatureSpells,
    withPendingAbilityIncreases,
  } from '../../model';
  import SheetAbilityImprovementChoice from './SheetAbilityImprovementChoice.vue';
  import SheetChoicePickerField from './SheetChoicePickerField.vue';
  import SheetClassSpellListChoice from './SheetClassSpellListChoice.vue';
  import SheetCustomClassModal from './SheetCustomClassModal.vue';
  import SheetFeatChoiceField from './SheetFeatChoiceField.vue';
  import SheetPickedFeatChoices from './SheetPickedFeatChoices.vue';
  import SheetSearchInput from './SheetSearchInput.vue';
  import SheetStartingEquipmentChoice from './SheetStartingEquipmentChoice.vue';

  type WizardStep = 'class' | 'review';

  /**
   * Загруженная черта умения класса — выбранная игроком (боевой стиль, черта за
   * повышение характеристик) либо выданная умением без выбора.
   */
  interface ClassFeatSelection {
    /** Идентификатор строки умения класса (`class:{featureKey}`). */
    rowId: string;

    /**
     * Название черты — идёт в подпись выбора у самого умения; у выданной без
     * выбора не нужно: выбора не было.
     */
    featName: string | null;

    /** Готовая запись особенности для листа. */
    feature: CharacterFeature;
  }

  const { sheetKey, mode = 'primary' } = defineProps<{
    /** Ключ открытого листа: с каким листом работает компонент. */
    sheetKey: string;

    /**
     * `primary` — выбор (или замена) основного класса, `add` — добавление
     * класса мультикласса первым уровнем.
     */
    mode?: 'primary' | 'add';
  }>();

  const emit = defineEmits<{
    close: [];
  }>();

  const toast = useToast();

  const overlay = useSheetOverlay();

  const { character, setClass, addClass } = useCharacterSheet(sheetKey);

  const isAddMode = computed(() => mode === 'add');

  const modalTitle = computed(() =>
    isAddMode.value
      ? CLASS_WIZARD_LABELS.addTitle
      : CLASS_WIZARD_LABELS.primaryTitle,
  );

  /**
   * Подсказка режима добавления: порог подкласса считается по уровню В КЛАССЕ,
   * поэтому число подставляется в шаблон подписи.
   */
  const addModeHint = computed(
    () =>
      `${CLASS_WIZARD_LABELS.addHint} ${CLASS_WIZARD_LABELS.addSubclassHint.replace(
        '{level}',
        String(SUBCLASS_SELECTION_MIN_LEVEL),
      )}`,
  );

  /** Классы, уже взятые персонажем: повторно их не предлагаем. */
  const takenClassUrls = computed(
    () =>
      new Set(getCharacterClasses(character.value).map((entry) => entry.url)),
  );

  // Дровер описания класса/подкласса с сайта; без destroyOnClose — повторный
  // open() после закрытия иначе падает («Overlay not found»).
  const classPreviewDrawer = overlay.create(ClassDrawer, {
    props: {
      url: '',
      onClose: () => classPreviewDrawer.close(),
    },
  });

  // Свой класс собирается в отдельной модалке поверх списка: сама она и
  // применяет его к листу, поэтому мастер после успеха только закрывается, а
  // отмена возвращает к списку каталога.
  const customClassModal = overlay.create(SheetCustomClassModal, {
    props: { sheetKey },
  });

  function handlePreview(url: string) {
    classPreviewDrawer.open({ url });
  }

  async function handleCustomClass() {
    const isCreated = await customClassModal.open();

    if (isCreated) {
      emit('close');
    }
  }

  const step = ref<WizardStep>('class');

  // Уровень, на который собирается класс: основной берёт свой прежний уровень
  // (у листа без класса — весь уровень персонажа), добавляемый начинается с
  // первого — дальше его поднимает мастер повышения.
  const level = computed(() =>
    isAddMode.value
      ? 1
      : (character.value.characterClass?.level ?? character.value.level),
  );

  // Источники берутся из глобальной настройки профиля — визард не показывает
  // классы из отключённых книг. Запрос ждём до списка: иначе первая выдача
  // пришла бы по всем источникам и мигнула лишними строками. Черты боевого
  // стиля отбираются теми же источниками, но их эндпоинт `/feats/select` по
  // источникам не фильтрует, поэтому отбор идёт на клиенте — в селекторе.
  // Оба набора фильтров грузятся параллельно: открытие визарда ждёт их обоих.
  const [{ sourceQuery }, { selectedSourceIds: featSourceIds }] =
    await Promise.all([
      useCatalogSourceQuery(CLASS_SOURCES_ASYNC_DATA_KEY, CLASSES_FILTERS_PATH),
      useCatalogSourceQuery(FEAT_SOURCES_ASYNC_DATA_KEY, FEATS_FILTERS_PATH),
    ]);

  // Полный список классов загружается сразу при открытии визарда.
  const { data: classList, status: listStatus } = await useAsyncData(
    'character-sheet:class-list',
    async () => {
      const response = await $fetch<unknown>(CLASSES_SEARCH_PATH, {
        method: 'GET',
        query: { ...sourceQuery.value },
        retry: 0,
      });

      return parseClassOptions(response);
    },
    { server: false },
  );

  const isListLoading = computed(() => listStatus.value === 'pending');

  const searchTerm = ref('');

  const selectedClass = ref<ClassOption | undefined>();

  const selectedSubclass = ref<ClassOption | null>(null);

  const expandedUrls = ref(new Set<string>());

  const subclassesByUrl = ref<Record<string, ClassOption[]>>({});

  const loadingSubclassesUrl = ref<string | null>(null);

  const classDetail = ref<ClassSummary | null>(null);

  const subclassDetail = ref<ClassSummary | null>(null);

  /** Ключевые характеристики уже взятых классов — для требований мультикласса. */
  const takenClassCharacteristics = ref<string[]>([]);

  const isStepLoading = ref(false);

  const choices = ref<Record<string, string>>({});

  /** Черновик выборов-селекторов по id выбора: id → выбранные значения. */
  const selections = ref<Record<string, string[]>>({});

  /** Выборы черт по идентификатору выбора умения. */
  const featSelections = ref<Record<string, LevelUpFeatChoice>>({});

  /** Ответы на повышения характеристик по идентификатору их выбора черты. */
  const abilityImprovements = ref<Record<string, LevelUpAbilityImprovement>>(
    {},
  );

  /**
   * Как игрок берёт «весь список класса» по идентификатору умения; умения нет
   * в словаре — режим по умолчанию.
   */
  const classSpellListModes = ref<Record<string, ClassSpellListMode>>({});

  /** Выбранные из списка класса заклинания (названия) по идентификатору умения. */
  const classSpellListSelections = ref<Record<string, string[]>>({});

  /** Каталог черт для выборов черты в умениях; грузится, когда они есть. */
  const featCatalog = ref<FeatSelectOption[]>([]);

  const isFeatsLoading = ref(false);

  const hasFeatsError = ref(false);

  /** Черты, уже взятые на листе: повторно не предлагаются. */
  const takenFeatUrls = computed(
    () =>
      new Set(
        character.value.features.flatMap((feature) => {
          const url = getFeatUrlFromFeatureId(feature.id);

          return url ? [url] : [];
        }),
      ),
  );

  /** Метка выбранного варианта стартового снаряжения (или «не добавлять»). */
  const startingEquipmentLabel = ref(STARTING_EQUIPMENT_SKIP_VALUE);

  const isApplying = shallowRef(false);

  const subclassAvailable = computed(
    () => level.value >= SUBCLASS_SELECTION_MIN_LEVEL,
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

  // Каталог инструментов грузится фоном: он нужен только на шаге владений, а
  // список классов не должен ждать ещё один запрос.
  const {
    catalogItems: toolCatalogItems,
    getToolNamesForGroups,
    resolveTools,
    load: loadToolCatalog,
  } = useToolCatalog();

  void loadToolCatalog();

  const filteredOptions = computed(() => {
    const query = searchTerm.value.trim().toLowerCase();

    // Класс, уровни в котором уже есть, добавляют не вторым слотом, а
    // повышением уровня — из списка добавления он уходит.
    const list = (classList.value ?? []).filter(
      (option) => !isAddMode.value || !takenClassUrls.value.has(option.url),
    );

    if (!query) {
      return list;
    }

    return list.filter((option) => option.name.toLowerCase().includes(query));
  });

  const displayRows = computed(() =>
    filteredOptions.value.map((option) => {
      const isExpanded = expandedUrls.value.has(option.url);

      const isSelected = selectedClass.value?.url === option.url;

      return {
        ...option,
        isExpanded,
        isSelected,
        isSubclassesLoading: loadingSubclassesUrl.value === option.url,
        rowClass: isSelected ? 'bg-elevated' : '',
        chevronClass: isExpanded ? 'rotate-90' : '',
        subclasses: (subclassesByUrl.value[option.url] ?? []).map(
          (subclass) => {
            const isSubclassSelected =
              selectedClass.value?.url === option.url
              && selectedSubclass.value?.url === subclass.url;

            return {
              url: subclass.url,
              name: subclass.name,
              // Источник обязателен в строке: одноимённые подклассы приходят из
              // разных книг (например, «Наследник троих» из FRHoF и UAFRS), и
              // без него они выглядят дубликатом.
              sourceLabel: subclass.sourceLabel,
              isSelectable: subclassAvailable.value,
              isSelected: isSubclassSelected,
              rowClass: isSubclassSelected ? 'bg-elevated' : '',
            };
          },
        ),
      };
    }),
  );

  const resultName = computed(() => {
    if (!classDetail.value) {
      return '';
    }

    return subclassDetail.value
      ? `${classDetail.value.name} (${subclassDetail.value.name})`
      : classDetail.value.name;
  });

  const hitDieLabel = computed(() =>
    classDetail.value ? `1${classDetail.value.hitDieLabel}` : '',
  );

  // Хиты, которые получит лист при применении: первый уровень — максимум кости,
  // следующие — среднее; модификатор Телосложения входит в каждый уровень.
  const maxHitPointsPreview = computed(() => {
    if (!classDetail.value) {
      return 0;
    }

    const modifier = getModifier(character.value.abilities.constitution);

    // Второй класс максимума кости на своём первом уровне не даёт (правило
    // 2024) — только среднее, и прибавляется оно к уже набранным хитам.
    if (isAddMode.value) {
      return (
        character.value.health.max
        + getLevelHitPointsGain(
          getHitDieAverage(classDetail.value.hitDie),
          modifier,
        )
      );
    }

    return getClassMaxHitPoints(
      classDetail.value.hitDie,
      level.value,
      modifier,
    );
  });

  /**
   * Владения, заявленные справочником структурой: категории брони и оружия,
   * оружие «по свойству», спасброски, навыки и языки. Разбор текста остаётся
   * только там, где справочник и сам хранит текст, — у инструментов и приписки
   * к броне.
   */
  const declaredProficiencies = computed(
    () => classDetail.value?.proficiencies ?? null,
  );

  const savingThrowLabels = computed(() =>
    (classDetail.value?.savingThrows ?? []).map((key) => ABILITY_LABELS[key]),
  );

  const matchedProficiencies = computed(() => {
    const detail = classDetail.value;

    if (!detail) {
      return { armor: [], weapons: [] };
    }

    const declared = declaredProficiencies.value;

    if (!declared) {
      return matchClassProficiencies(detail.proficiencyText);
    }

    // Категории брони приходят структурой, а приписка к ним — свободным
    // текстом: её и разбираем, потому что текст она и в справочнике. Оружие
    // «по свойству» (плут, монах) справочник отдаёт полем `propertyFilters`,
    // оно уже в заявленных владениях, и приписку к оружию лист не разбирает.
    const customArmor = matchArmorProficiencies(detail.proficiencyCustom.armor);

    return {
      armor: [...new Set([...declared.armor, ...customArmor])],
      weapons: declared.weapons,
    };
  });

  // Инструменты справочник хранит строкой даже структурой владений, поэтому их
  // по-прежнему сверяет с каталогом сайта разбор текста: найденное получает
  // ссылку, ненайденное остаётся своим инструментом игрока.
  const matchedTools = computed(() =>
    unionToolProficiencies(
      declaredProficiencies.value?.tools ?? [],
      classDetail.value
        ? matchToolProficiencies(
            classDetail.value.proficiencyText.tool,
            toolCatalogItems.value,
          )
        : [],
    ),
  );

  /**
   * Оружие, из которого выбирают оружейный приём: владения листа вместе с теми,
   * что даёт сам класс.
   *
   * Владения класса на лист ещё не легли — их кладёт применение мастера, — а
   * приём воин выбирает уже на первом уровне: без них пул был бы пуст, и выбор
   * висел бы «Выберите 0».
   */
  const ownedWeaponNames = computed(() =>
    getWeaponNamesForProficiencies([
      ...character.value.proficiencies.weapons,
      ...matchedProficiencies.value.weapons,
    ]),
  );

  const proficiencyChips = computed(() => [
    ...matchedProficiencies.value.armor,
    ...matchedProficiencies.value.weapons,
    ...getToolNames(matchedTools.value),
  ]);

  const derivedResources = computed(() => {
    if (!classDetail.value) {
      return [];
    }

    return deriveClassResources(
      classDetail.value.url,
      [...classDetail.value.table, ...(subclassDetail.value?.table ?? [])],
      level.value,
    );
  });

  // Стартовое снаряжение даёт только базовый класс: у подкласса своего набора
  // нет.
  // Стартовое снаряжение выдаёт только первый класс персонажа (правило 2024),
  // поэтому у добавляемого выбора набора нет.
  const startingEquipmentOptions = computed(() =>
    isAddMode.value ? [] : (classDetail.value?.startingEquipment ?? []),
  );

  const selectedStartingEquipmentOption = computed(() =>
    startingEquipmentOptions.value.find(
      (option) => option.label === startingEquipmentLabel.value,
    ),
  );

  // Выборы уровня класса: владения навыками и инструментами из прозы плюс то,
  // о чём спрашивает механика самой записи класса и подкласса, — заговор на
  // выбор при взятии класса задают у класса целиком, а не у одного умения.
  const classChoices = computed<ClassChoice[]>(() => {
    const base = classDetail.value;

    if (!base) {
      return [];
    }

    // Владения второго класса лист не выдаёт (урезанного набора справочник не
    // отдаёт), поэтому и выбирать их в мастере добавления нечего. Выборы
    // механики это не касается: заклинания класс даёт и при мультиклассе.
    //
    // Навыки спрашивает структура справочника (`skillChoice`); проза остаётся
    // запасным источником, пока бэкенд структуру не отдаёт. Инструменты
    // справочник хранит строкой, и они разбираются из неё всегда.
    const proficiencyChoices = isAddMode.value
      ? []
      : [
          base.skillChoice
            ?? (base.proficiencies
              ? null
              : getClassSkillChoice(
                  base.proficiencyText.skill,
                  skillNames.value,
                )),
          getClassToolChoice(base.proficiencyText.tool),
        ].filter((choice): choice is ClassChoice => choice !== null);

    // Выбор со своим уровнем открытия спрашивается, когда персонаж дорос: на
    // остальных уровнях его задаёт мастер повышения
    return [
      ...proficiencyChoices,
      ...filterChoicesByLevel(base.choices, level.value),
      ...filterChoicesByLevel(subclassDetail.value?.choices ?? [], level.value),
    ];
  });

  const featureRows = computed(() => {
    const base = classDetail.value;

    if (!base) {
      return [];
    }

    const rows: Array<{
      id: string;
      name: string;
      level: number;
      description: ClassSummary['features'][number]['description'];
      originLabel: string;

      /** Бейдж карточки: источник и уровень умения. */
      badgeLabel: string;

      /** Откуда выбор — для подзаголовка окна пикера. */
      origin: SheetChoiceOrigin;

      /** Подзаголовок окна выбора черты умения. */
      modalSubtitle: string;

      choiceControls: ClassChoice[];
      featChoices: ClassChoice[];

      /**
       * Выборы черт, которые спрашивает сама карточка: у повышения
       * характеристик свой раздел, и в карточке его черта не спрашивается.
       */
      visibleFeatChoices: ClassChoice[];

      grantedFeatUrls: string[];

      /** Умение даёт повышение характеристик — его спрашивает свой раздел. */
      abilityImprovement: boolean;

      /** Заклинания умения: среди них бывает «весь список класса». */
      spells: CharacterSpell[] | null;

      /**
       * Повышения умения по уровням: персонаж собирается сразу на нужном
       * уровне, и «Улучшение характеристик» спрашивает своё за каждый
       * пройденный уровень роста.
       */
      improvementChoices: Array<{ level: number; choices: ClassChoice[] }>;
    }> = [];

    const seenKeys = new Set<string>();

    const push = (
      summary: ClassSummary,
      originLabel: string,
      onlySubclass: boolean,
    ) => {
      for (const feature of summary.features) {
        if (
          feature.isSubclass !== onlySubclass
          || feature.level > level.value
          || seenKeys.has(feature.key)
        ) {
          continue;
        }

        seenKeys.add(feature.key);

        const id = getClassFeatureId(base.url, feature.key);

        // Вопросы и черты взятых вариантов идут строкой их умения: пока манёвр
        // не выбран, его «выбери навык» спрашивать не о чем
        const chosenOptionKeys = getChosenFeatureOptionKeys(
          feature.choices,
          selections.value,
        );

        const origin: SheetChoiceOrigin = {
          featureName: feature.name,
          originLabel,
          level: feature.level,
        };

        // Персонаж собирается сразу на нужном уровне: «Улучшение
        // характеристик» спрашивает своё за каждый пройденный уровень роста
        const featChoices = getFeatChoicesUpToLevel(
          feature,
          level.value,
          chosenOptionKeys,
        );

        rows.push({
          id,
          name: feature.name,
          level: feature.level,
          description: feature.description,
          originLabel,
          badgeLabel: `${originLabel} · ${feature.level} ${LEVEL_UP_WIZARD_LABELS.levelWord}`,
          origin,
          modalSubtitle: getChoiceModalSubtitle(origin, 1),
          choiceControls: getClassFeatureChoices(
            id,
            feature,
            level.value,
            chosenOptionKeys,
          ),
          featChoices,
          visibleFeatChoices: feature.abilityImprovement ? [] : featChoices,
          grantedFeatUrls: [
            ...feature.grantedFeatUrls,
            ...getChosenOptionFeatUrls(feature, chosenOptionKeys),
          ],
          abilityImprovement: feature.abilityImprovement,
          spells: feature.spells,
          improvementChoices: feature.abilityImprovement
            ? [feature.level, ...feature.scalingLevels]
                .filter((featureLevel) => featureLevel <= level.value)
                .map((featureLevel) => ({
                  level: featureLevel,
                  choices: getLevelFeatChoices(
                    feature,
                    featureLevel,
                    chosenOptionKeys,
                  ),
                }))
            : [],
        });
      }
    };

    push(base, `${FEATURE_ORIGIN_LABELS.class}: ${base.name}`, false);

    if (subclassDetail.value) {
      push(
        subclassDetail.value,
        `Подкласс: ${subclassDetail.value.name}`,
        true,
      );
    }

    return rows;
  });

  /**
   * Старший круг заклинаний класса на уровне, который берут в мастере: по нему
   * режутся список класса и выбор «не выше доступных ячеек». Считается по
   * таблице класса, а не по листу — класс на лист ещё не лёг.
   */
  const maxSpellLevel = computed(() => {
    const base = classDetail.value;

    return base
      ? getCasterMaxSpellLevel(
          getSelectedCasterType(base, subclassDetail.value),
          level.value,
        )
      : 0;
  });

  /**
   * Заклинания «весь список класса», открытые на этом уровне, по
   * идентификаторам умений. Умения без такой выдачи здесь не значатся: о выборе
   * списка спрашивают только их.
   */
  const classSpellListPools = computed<Record<string, CharacterSpell[]>>(() => {
    if (!classDetail.value) {
      return {};
    }

    return Object.fromEntries(
      featureRows.value.flatMap((row) => {
        const pool = getClassListSpellPool(
          row.spells,
          level.value,
          maxSpellLevel.value,
        );

        return pool.length ? [[row.id, pool]] : [];
      }),
    );
  });

  /** Заклинания списка вариантами пикера по идентификаторам умений. */
  const classSpellListOptions = computed<Record<string, SheetChoiceOption[]>>(
    () =>
      Object.fromEntries(
        Object.entries(classSpellListPools.value).map(([featureId, pool]) => [
          featureId,
          toSpellPickerOptions(pool),
        ]),
      ),
  );

  /**
   * Карточки умений на вкладке «Умения»: строка умения и её выбор «весь список
   * класса». Выбор лежит полем карточки, а не словарём рядом: шаблон проверяет
   * его у самой карточки, и у умения без такой выдачи поле пустое.
   */
  const featureCards = computed(() =>
    featureRows.value.map((row) => {
      const options = classSpellListOptions.value[row.id];

      return {
        ...row,
        spellListChoice: options
          ? {
              options,
              spellCount: options.length,
              mode: getClassSpellListMode(row.id),
              selected: classSpellListSelections.value[row.id] ?? [],
            }
          : null,
      };
    }),
  );

  /** Сколько готовят по таблице класса и подкласса на этом уровне. */
  const classSpellListPreparedHint = computed(() =>
    getClassSpellListPreparedHint(
      derivePreparedSpellsScaling([
        ...(classDetail.value?.table ?? []),
        ...(subclassDetail.value?.table ?? []),
      ]),
      level.value,
    ),
  );

  /**
   * Режим «весь список класса» умения.
   *
   * @param featureId идентификатор умения.
   * @returns выбранный игроком режим либо режим по умолчанию.
   */
  function getClassSpellListMode(featureId: string): ClassSpellListMode {
    return (
      classSpellListModes.value[featureId] ?? CLASS_SPELL_LIST_DEFAULT_MODE
    );
  }

  /**
   * Смена режима «весь список класса» у умения.
   *
   * @param featureId идентификатор умения.
   * @param mode выбранный режим.
   */
  function setClassSpellListMode(
    featureId: string,
    mode: ClassSpellListMode,
  ): void {
    classSpellListModes.value = {
      ...classSpellListModes.value,
      [featureId]: mode,
    };
  }

  /**
   * Выбор заклинаний из списка класса у умения.
   *
   * @param featureId идентификатор умения.
   * @param names названия выбранных заклинаний.
   */
  function setClassSpellListSelection(
    featureId: string,
    names: string[],
  ): void {
    classSpellListSelections.value = {
      ...classSpellListSelections.value,
      [featureId]: names,
    };
  }

  /**
   * Записи умений с учётом выбора списка класса: где игрок выбирает сам, список
   * с записи уходит, а выбранное ложится следом — {@link withChosenFeatureSpells}
   * иначе отбросил бы его как повтор списка.
   *
   * @param features записи умений, собранные из детали класса.
   * @returns записи умений с выбранным из списка.
   */
  function withClassSpellListChoices(
    features: CharacterFeature[],
  ): CharacterFeature[] {
    const chosenIds = new Set(
      Object.keys(classSpellListPools.value).filter(
        (featureId) => getClassSpellListMode(featureId) === 'chosen',
      ),
    );

    return withChosenFeatureSpells(
      features.map((feature) =>
        chosenIds.has(feature.id) ? withChosenClassSpellList(feature) : feature,
      ),
      Object.fromEntries(
        [...chosenIds].map((featureId) => [
          featureId,
          toChosenClassListSpells(
            classSpellListPools.value[featureId] ?? [],
            classSpellListSelections.value[featureId] ?? [],
          ),
        ]),
      ),
    );
  }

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

  /** Выборы самого класса и его умений — без выборов взятых черт. */
  const classOwnChoices = computed<ClassChoice[]>(() => [
    ...classChoices.value,
    ...featureRows.value.flatMap((row) => row.choiceControls),
  ]);

  /**
   * Все выборы мастера вместе с выборами взятых черт: по ним считается, что уже
   * взято из общего списка.
   */
  const allChoices = computed<ClassChoice[]>(() => [
    ...classOwnChoices.value,
    ...Object.values(pickedFeatChoices.value).flat(),
  ]);

  // Пул заклинаний собирается поиском по каталогу, а не лежит в записи класса:
  // «Маг» первобытного порядка друида даёт заговор из списка друида, и весь
  // список в умении устарел бы при первом же пополнении справочника
  const {
    getPool: getSpellPool,
    getSpellOptions,
    getStatus: getSpellPoolStatus,
    collectChosenSpells,
    load: loadSpellPools,
    retry: retrySpellPool,
  } = useChoiceSpellPools({
    sources: () => [
      { choices: classOwnChoices.value },
      // Черта — своей записью: заговоры «Посвящённого в магию» сужаются ответом
      // на её же выбор списка, а ищется он среди выборов той же записи
      ...Object.values(pickedFeatChoices.value).map((choices) => ({ choices })),
    ],
    answers: selections,
    maxSpellLevel: () => maxSpellLevel.value,
  });

  /**
   * Примета выборов заклинаний, которые мастер спрашивает сейчас: выбор
   * приходит вместе со взятым вариантом умения, поэтому пул догружается по его
   * появлению, а не один раз на загрузке класса.
   */
  const spellChoicesKey = computed(() => getSpellChoicesKey(allChoices.value));

  // Цикла нет: обработчик правит только пулы заклинаний, а примета считается по
  // выборам мастера — от загруженного пула она не меняется.
  watch(spellChoicesKey, handleSpellChoicesChange);

  /** Догружает пулы заклинаний под выборы, которые мастер спрашивает сейчас. */
  function handleSpellChoicesChange(): void {
    void loadSpellPools();
  }

  /**
   * Есть ли в умениях выбор черты — боевой стиль, черта за повышение
   * характеристик, черта взятого варианта умения. Выбор варианта приходит уже
   * после загрузки класса («Уроки первородных» колдуна дают черту
   * происхождения), поэтому каталог черт догружается по его появлению, а не
   * один раз на загрузке класса.
   */
  const hasFeatChoice = computed(() =>
    featureRows.value.some((row) => row.featChoices.length > 0),
  );

  // Запись класса в источнике — чтобы повторное «Далее» после сбоя каталога
  // запросило его снова: запись приходит заново, а примета остаётся прежней.
  // Цикла нет: обработчик правит только каталог черт, а ни примета, ни запись
  // класса от загруженного каталога не меняются.
  watch([hasFeatChoice, classDetail], handleFeatChoicePresenceChange);

  /**
   * Догружает каталог черт, когда в умениях появился выбор черты. Без выбора
   * черты каталог не запрашивается — иначе лишний запрос на каждое открытие
   * мастера, а пришедший или загружаемый не запрашивается повторно.
   *
   * @param watchedValues есть ли в умениях выбор черты и запись класса; запись
   *   нужна только источнику вотчера.
   */
  function handleFeatChoicePresenceChange([hasChoice]: [
    boolean,
    ClassSummary | null,
  ]): void {
    if (hasChoice && !featCatalog.value.length && !isFeatsLoading.value) {
      void loadFeats();
    }
  }

  /** Опции пикера выбора в зависимости от его типа. */
  function choiceOptions(choice: ClassChoice): string[] {
    // Заклинания приходят загруженным пулом, а не резолвятся по типу выбора:
    // в самой записи класса их нет.
    if (choice.kind === 'spell') {
      return getSpellOptions(choice);
    }

    return resolveChoiceOptions(choice, {
      skillNames: skillNames.value,
      proficientSkillNames: proficientSkillNames.value,
      // Навыки, уже выбранные в мастере: и в выборе класса, и в выборах умений.
      // Свой ответ выбор не вычитает — иначе выбранное пропадало бы из
      // собственного списка.
      chosenProficientSkills: getChosenProficientSkills(
        allChoices.value,
        selections.value,
        choice.id,
      ),
      knownLanguages: character.value.proficiencies.languages,
      knownTools: getToolNames(character.value.proficiencies.tools),
      allLanguages: allLanguages.value,
      // Опции выбора инструмента — из каталога сайта, сузженные до групп,
      // названных в прозе («один вид ремесленных инструментов»).
      allTools: getToolNamesForGroups(choice.toolGroups),
      // Пул оружейного приёма — оружие во владении: приём даётся только
      // знакомому оружию. Владения берущегося класса считаются своими: на
      // листе их ещё нет, а приём он даёт здесь же.
      ownedWeaponNames: ownedWeaponNames.value,
      // Спасброски самого класса лягут на лист вместе с чертой, поэтому уже
      // считаются владением: «Устойчивый» просит тот, которого нет
      proficientSavingThrowNames: [
        ...character.value.savingThrows
          .filter((savingThrow) => savingThrow.proficient)
          .map((savingThrow) => savingThrow.key),
        ...(classDetail.value?.savingThrows ?? []),
      ].map((key) => ABILITY_LABELS[key]),
      // Варианты, взятые на других ступенях того же списка: одно и то же
      // воззвание по правилам дважды не берут
      takenOptionValues: getTakenOptionValues(choice, selections.value),
    });
  }

  /**
   * Пометки опций: навыки, которыми персонаж уже владеет, и заклинания,
   * которые он уже знает.
   */
  const { getHints: choiceHints } = useChoiceHints({
    sheetKey,
    choices: allChoices,
    selections,
  });

  /**
   * Выбор для единого пикера: варианты, готовность пула, подписи поля и окна.
   * Заклинания приходят пулом со своей готовностью — пока пул в пути, выбор
   * не считается ни выполненным, ни пустым.
   *
   * @param choice выбор мастера.
   * @param origin умение и его источник — для подзаголовка окна.
   * @returns выбор для пикера.
   */
  function choiceControl(
    choice: ClassChoice,
    origin?: SheetChoiceOrigin,
  ): SheetChoiceControl {
    return buildChoiceControl(choice, {
      names: choiceOptions(choice),
      hints: choiceHints(choice),
      spellPool: getSpellPool(choice),
      status: choice.kind === 'spell' ? getSpellPoolStatus(choice) : 'ready',
      toolEntries: toolCatalogItems.value,
      proficiencyBonus: getCharacterProficiencyBonus(character.value),
      origin,
    });
  }

  /** Источник выборов самого класса — владения и заклинания при взятии. */
  const classChoiceOrigin = computed<SheetChoiceOrigin>(() => ({
    featureName: CLASS_WIZARD_LABELS.classOwnChoices,
    originLabel: `${FEATURE_ORIGIN_LABELS.class}: ${classDetail.value?.name ?? ''}`,
    level: null,
  }));

  /**
   * Выборы самого класса единым пикером. Пояснение подменяется только у
   * владений: у выбора заклинания оно собирается из фильтра пула и говорит,
   * какого круга и из чьего списка заклинание, — это точнее общей фразы.
   */
  const classChoiceControls = computed(() =>
    classChoices.value.map((choice) => {
      const control = choiceControl(choice, classChoiceOrigin.value);

      return choice.kind === 'spell'
        ? control
        : {
            ...control,
            explanation: CLASS_WIZARD_LABELS.classChoiceExplanation,
          };
    }),
  );

  /**
   * Выборы умений единым пикером по идентификаторам строк. Отдельным
   * computed, а не полем строки: пикер считает пул по всем выборам мастера, а
   * те собираются из самих строк — поле замкнуло бы круг.
   */
  const featureRowControls = computed<Record<string, SheetChoiceControl[]>>(
    () =>
      Object.fromEntries(
        featureRows.value.map((row) => [
          row.id,
          row.choiceControls.map((choice) => choiceControl(choice, row.origin)),
        ]),
      ),
  );

  /**
   * Собственные выборы взятых черт единым пикером по идентификатору выбора
   * черты. Только показанные: выбор заклинаний ждёт ответа про список, иначе
   * пул был бы собран не из того списка.
   */
  const pickedFeatControls = computed<Record<string, SheetChoiceControl[]>>(
    () =>
      Object.fromEntries(
        Object.entries(pickedFeats.value).map(([choiceId, summary]) => [
          choiceId,
          getVisibleFeatChoices(
            pickedFeatChoices.value[choiceId] ?? [],
            selections.value,
          ).map((ownChoice) =>
            choiceControl(ownChoice, {
              featureName: summary.name,
              originLabel: FEATURE_ORIGIN_LABELS.feat,
              level: null,
            }),
          ),
        ]),
      ),
  );

  /** Требуемое число опций с учётом готовности пула. */
  function choiceCount(choice: ClassChoice): number {
    return choiceControl(choice).requiredCount;
  }

  /** Обновление выбора с ограничением по требуемому количеству. */
  function updateSelection(choice: ClassChoice, values: string[]): void {
    const count = choiceCount(choice);

    selections.value = {
      ...selections.value,
      [choice.id]: count > 0 ? values.slice(0, count) : values,
    };
  }

  /** Пул заклинаний выбора не загрузился — запросить его заново. */
  function handleSpellPoolRetry(choice: ClassChoice): void {
    void retrySpellPool(choice);
  }

  /**
   * Требование мультиклассирования: 13 в ключевых характеристиках и взятых
   * классов, и добавляемого (D&D 2024). Предупреждение не блокирует — лист
   * инструмент, а не судья.
   */
  const requirementWarning = computed(() => {
    if (!isAddMode.value || !classDetail.value) {
      return '';
    }

    return getMulticlassRequirementWarning(character.value, [
      ...takenClassCharacteristics.value,
      classDetail.value.primaryCharacteristics,
    ]);
  });

  /**
   * Полный набор владений класса — справкой. Урезанный набор мультикласса
   * справочник не отдаёт (`multiclassProficiency` пустой у всех классов),
   * поэтому лист их не выдаёт: игрок отмечает нужное на панели владений.
   */
  const multiclassProficiencyRows = computed(() => {
    const proficiency = classDetail.value?.proficiencyText;

    if (!isAddMode.value || !proficiency) {
      return [];
    }

    return [
      {
        key: 'armor',
        label: MULTICLASS_PROFICIENCY_LABELS.armor,
        value: proficiency.armor,
      },
      {
        key: 'weapon',
        label: MULTICLASS_PROFICIENCY_LABELS.weapon,
        value: proficiency.weapon,
      },
      {
        key: 'tool',
        label: MULTICLASS_PROFICIENCY_LABELS.tool,
        value: proficiency.tool,
      },
      {
        key: 'skill',
        label: MULTICLASS_PROFICIENCY_LABELS.skill,
        value: proficiency.skill,
      },
    ].map((row) => ({
      ...row,
      value: row.value.trim() || MULTICLASS_PROFICIENCY_LABELS.empty,
    }));
  });

  const isNextDisabled = computed(() => !selectedClass.value);

  // ── Разделы второго шага ─────────────────────────────────────

  /** Подпись раздела умений с уровнем, до которого они набраны. */
  const featuresSectionTitle = computed(() =>
    CLASS_WIZARD_LABELS.features.replace('{level}', String(level.value)),
  );

  /**
   * Спасброски строкой справочника, когда разобрать их по характеристикам не
   * вышло; не разобрано и там — так и пишем.
   */
  const savingThrowsFallback = computed(
    () =>
      classDetail.value?.savingThrowsText
      || CLASS_WIZARD_LABELS.savingThrowsUnknown,
  );

  const reviewTab = ref<ClassWizardTab>('overview');

  /**
   * Незакрытые выборы списка: по ним считается счётчик на вкладке.
   *
   * @param choices выборы раздела.
   * @returns выборы, на которые ответов ещё не хватает.
   */
  function getPendingChoices(choices: ClassChoice[]): ClassChoice[] {
    return choices.filter(
      (choice) =>
        (selections.value[choice.id]?.length ?? 0) < choiceCount(choice),
    );
  }

  /**
   * Сколько ответов ещё ждёт сама взятая черта: её деталь в пути либо на её
   * выборы — список, заговоры, заклинание — ответили не до конца.
   *
   * @param choiceId идентификатор выбора черты.
   * @returns число незакрытых выборов черты; деталь в пути считается за один.
   */
  function getPickedFeatPendingCount(choiceId: string): number {
    if (isPickedFeatRequested(choiceId)) {
      return 1;
    }

    return getPendingChoices(
      (pickedFeatControls.value[choiceId] ?? []).map(
        (control) => control.choice,
      ),
    ).length;
  }

  /**
   * Незакрытые выборы черт: черта не названа, у неё не заполнены прибавки либо
   * не отвечены её собственные выборы.
   * Сбой каталога выбор снимает — там выбирать не из чего, и торопить не с чем
   * (по той же причине снимается запрет применения).
   *
   * @param choices выборы черты одного умения или всего мастера.
   * @returns выборы, на которые ответов ещё не хватает.
   */
  function getPendingFeatChoices(choices: ClassChoice[]): ClassChoice[] {
    if (hasFeatsError.value) {
      return [];
    }

    // Выборы повышения характеристик считает свой раздел: там у них два режима,
    // и требовать черту в режиме прибавок значило бы запереть применение.
    const improvementChoiceIds = new Set(
      featureRows.value
        .filter((row) => row.abilityImprovement)
        .flatMap((row) => row.featChoices.map((choice) => choice.id)),
    );

    return choices.filter((choice) => {
      if (improvementChoiceIds.has(choice.id)) {
        return false;
      }

      const selection = featSelections.value[choice.id];

      return (
        !selection?.featUrl
        || selection.abilities.includes(null)
        || getPickedFeatPendingCount(choice.id) > 0
      );
    });
  }

  const pendingFeatChoiceCount = computed(
    () =>
      getPendingFeatChoices(featureRows.value.flatMap((row) => row.featChoices))
        .length,
  );

  /** Итоговые характеристики персонажа — от них считаются прибавки и предел. */
  const abilityScores = computed(() => getEffectiveAbilities(character.value));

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
      ...Object.entries(abilityImprovements.value)
        .filter(
          ([id, improvement]) =>
            id !== excludedChoiceId && improvement.mode === 'abilities',
        )
        .map(([, improvement]) => improvement.increases),
      ...Object.entries(featSelections.value)
        .filter(([id]) => id !== excludedChoiceId)
        .map(([, selection]) =>
          collectFeatAbilityIncreases(selection.abilities),
        ),
    ]);
  }

  /**
   * Прибавки черт к характеристике, названной в другом их выборе («Устойчивый»
   * — к характеристике спасброска), по идентификатору выбора черты.
   */
  const linkedFeatIncreases = computed(() =>
    collectLinkedFeatAbilityIncreases(
      featSelections.value,
      pickedFeats.value,
      getSlotAbilityScores(),
      selections.value,
    ),
  );

  /**
   * Характеристики, от которых считается предел одного повышения: к итоговым
   * прибавляется всё, что уже разложено другими повышениями и выбранными
   * чертами мастера. Персонаж собирается сразу на нужном уровне, и без этого
   * повышения 4, 8 и 12 уровней подняли бы одну характеристику выше предела.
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
   * Блоки раздела «Характеристики»: по блоку на каждое повышение, которое даёт
   * взятый уровень. Спрашиваются отдельным разделом, а не в карточке умения:
   * повышений у высокого уровня несколько, и в карточке они терялись бы.
   */
  const abilityImprovementBlocks = computed(() =>
    featureRows.value
      .filter((row) => row.abilityImprovement)
      .flatMap((row) =>
        row.improvementChoices.flatMap((improvement) =>
          improvement.choices.map((choice) => ({
            id: choice.id,
            choice,
            scores: abilityScoresFor(choice.id),
            featureRowId: `${row.id}:${improvement.level}`,
            level: improvement.level,
            title: choice.label || row.name,
            badgeLabel: `${row.originLabel} · ${improvement.level} ${LEVEL_UP_WIZARD_LABELS.levelWord}`,
            improvement:
              abilityImprovements.value[choice.id]
              ?? DEFAULT_ABILITY_IMPROVEMENT,
          })),
        ),
      ),
  );

  /**
   * Незакрытые повышения характеристик: их число висит на своей вкладке. Сбой
   * каталога черт требование к черте снимает — выбирать там не из чего.
   */
  const pendingAbilityImprovementCount = computed(
    () =>
      abilityImprovementBlocks.value.filter((block) => {
        if (block.improvement.mode === 'feat' && hasFeatsError.value) {
          return false;
        }

        return (
          !isAbilityImprovementComplete(
            block.improvement,
            featSelections.value[block.id],
            block.scores,
          )
          // Черта вместо прибавок спрашивает и свои выборы
          || getPickedFeatPendingCount(block.id) > 0
        );
      }).length,
  );

  /**
   * Сколько ответов ждёт каждое умение: по нему у свёрнутой карточки висит
   * бейдж, и видно, какое умение разворачивать.
   */
  const pendingByFeatureRow = computed<Record<string, number>>(() =>
    Object.fromEntries(
      featureRows.value.map((row) => [
        row.id,
        getPendingChoices(row.choiceControls).length
          + getPendingFeatChoices(row.featChoices).length,
      ]),
    ),
  );

  /**
   * Раскрытые карточки умений по их идентификаторам. Своим набором, а не
   * аккордеоном: игрок сравнивает умения между собой. Идентификаторами, а не
   * номерами строк: смена класса, подкласса и уровня пересобирает список.
   */
  const expandedFeatureRows = ref<string[]>([]);

  /**
   * Раскрыта ли карточка умения.
   *
   * @param rowId идентификатор строки умения.
   * @returns true — тело карточки видно.
   */
  function isFeatureRowExpanded(rowId: string): boolean {
    return expandedFeatureRows.value.includes(rowId);
  }

  /**
   * Разворачивает или сворачивает карточку умения.
   *
   * @param rowId идентификатор строки умения.
   */
  function toggleFeatureRow(rowId: string): void {
    expandedFeatureRows.value = isFeatureRowExpanded(rowId)
      ? expandedFeatureRows.value.filter((id) => id !== rowId)
      : [...expandedFeatureRows.value, rowId];
  }

  /**
   * Значок свёртки карточки умения.
   *
   * @param rowId идентификатор строки умения.
   * @returns имя значка.
   */
  function getFeatureRowIcon(rowId: string): string {
    return isFeatureRowExpanded(rowId)
      ? 'tabler:chevron-up'
      : 'tabler:chevron-down';
  }

  /**
   * Сколько ответов раздел ещё ждёт: их число висит на вкладке.
   *
   * Снаряжение не считается: вариант предвыбран, и «Не добавлять» тоже ответ.
   */
  const pendingByTab = computed<Record<ClassWizardTab, number>>(() => ({
    overview: getPendingChoices(classChoices.value).length,
    equipment: 0,
    features:
      pendingFeatChoiceCount.value
      + getPendingChoices(
        featureRows.value.flatMap((row) => row.choiceControls),
      ).length,
    abilities: pendingAbilityImprovementCount.value,
  }));

  /** Сколько ответов мастер ещё ждёт во всех разделах вместе. */
  const pendingChoiceCount = computed(() =>
    CLASS_WIZARD_TAB_ORDER.reduce(
      (total, tab) => total + pendingByTab.value[tab],
      0,
    ),
  );

  /**
   * Применять рано, пока хоть один выбор не закрыт: владение навыками, черта за
   * повышение характеристик, вариант умения. Считается по тем же счётчикам, что
   * висят на вкладках, — по ним и видно, где недоотвечено (так же ведёт себя
   * мастер предыстории). Сбой каталога черт требование с них снимает: выбирать
   * там не из чего, и класс иначе было бы не применить.
   */
  const isApplyDisabled = computed(
    () => isApplying.value || pendingChoiceCount.value > 0,
  );

  /** Разделы, которым есть что показать: пустая вкладка только сбивает. */
  const shownReviewTabs = computed<ClassWizardTab[]>(() =>
    CLASS_WIZARD_TAB_ORDER.filter((tab) => {
      if (tab === 'equipment') {
        return startingEquipmentOptions.value.length > 0;
      }

      if (tab === 'features') {
        return featureRows.value.length > 0;
      }

      if (tab === 'abilities') {
        return abilityImprovementBlocks.value.length > 0;
      }

      return true;
    }),
  );

  const reviewTabItems = computed<TabsItem[]>(() =>
    shownReviewTabs.value.map((tab) => ({
      value: tab,
      label: CLASS_WIZARD_TAB_LABELS[tab],
      // Число нерешённого — подсказка, куда идти: раздел с ним и заблокировал
      // применение, а открыт может быть совсем другой
      badge: pendingByTab.value[tab]
        ? {
            label: String(pendingByTab.value[tab]),
            // На залитой акцентом открытой вкладке `warning` сливается с ней в
            // тёмной теме — там счётчик нейтральный (см. мастер предыстории)
            color: tab === reviewTab.value ? 'neutral' : 'warning',
            variant: 'subtle',
          }
        : undefined,
    })),
  );

  /**
   * Переключение раздела. `UTabs` отдаёт значение строкой, поэтому раздел
   * ищется среди своих же — так в состояние не попадёт чужое значение.
   *
   * @param value значение вкладки.
   */
  function handleReviewTabChange(value: string | number) {
    const tab = shownReviewTabs.value.find((shown) => shown === value);

    if (tab) {
      reviewTab.value = tab;
    }
  }

  /**
   * Разделы — те же шаги мастера: кнопка справа ведёт по ним вперёд и только на
   * последнем становится «Применить». Иначе игрок нажимал «Применить» с первой
   * вкладки, не открыв остальные, и упирался в заблокированную кнопку, не видя,
   * где именно недоотвечено.
   */
  const isLastReviewTab = computed(
    () => shownReviewTabs.value.at(-1) === reviewTab.value,
  );

  /** Переход на следующий раздел кнопкой «Далее». */
  function handleReviewNext() {
    const nextTab =
      shownReviewTabs.value[shownReviewTabs.value.indexOf(reviewTab.value) + 1];

    if (nextTab) {
      reviewTab.value = nextTab;
    }
  }

  function showLoadError() {
    toast.add({
      color: 'error',
      icon: 'tabler:alert-triangle',
      title: 'Не удалось загрузить данные класса',
    });
  }

  function showFeatError() {
    toast.add({
      color: 'error',
      icon: 'tabler:alert-triangle',
      title: ABILITY_IMPROVEMENT_LABELS.applyError,
    });
  }

  /**
   * Каталог черт для выборов в умениях. Список берётся целиком с `/select`:
   * только он отдаёт повторяемость и прибавки к характеристикам, а категории
   * и уже взятые черты отбираются на клиенте — как в мастере повышения.
   */
  async function loadFeats(): Promise<void> {
    isFeatsLoading.value = true;
    hasFeatsError.value = false;

    try {
      const response = await $fetch<unknown>(FEATS_SELECT_PATH, {
        method: 'GET',
        retry: 0,
      });

      featCatalog.value = parseFeatSelectOptions(response);
    } catch (error) {
      consola.error(ABILITY_IMPROVEMENT_LABELS.applyErrorLog, error);
      hasFeatsError.value = true;
    } finally {
      isFeatsLoading.value = false;
    }
  }

  /**
   * Черты, доступные выбору черты в умении: пул сужен категориями и перечнем
   * выбора, уже взятыми чертами и выбранными в других умениях мастера.
   *
   * @param choice выбор черты умения.
   * @returns черты для селектора.
   */
  function featOptions(choice: ClassChoice): FeatSelectOption[] {
    const selectedUrl = featSelections.value[choice.id]?.featUrl ?? '';

    const chosenElsewhere = Object.entries(featSelections.value)
      .filter(([id, entry]) => id !== choice.id && entry.featUrl)
      .map(([, entry]) => entry.featUrl);

    return getFeatChoiceOptions(
      featCatalog.value,
      choice,
      new Set([...takenFeatUrls.value, ...chosenElsewhere]),
      selectedUrl,
      featSourceIds.value,
      // У выбора за повышение характеристик сама черта «Улучшение
      // характеристик» из пула уходит: её прибавки — это режим раздела.
      isAbilityImprovementFeatChoice(choice),
    );
  }

  /**
   * Черта, выбранная в выборе умения.
   *
   * @param choiceId идентификатор выбора черты.
   * @returns опция черты; null — выбора не было либо черта не из каталога.
   */
  function selectedFeat(choiceId: string): FeatSelectOption | null {
    const featUrl = featSelections.value[choiceId]?.featUrl;

    return featUrl
      ? (featCatalog.value.find((feat) => feat.url === featUrl) ?? null)
      : null;
  }

  /**
   * Выбранные характеристики по слотам прибавок черты; пусто — черта не
   * выбрана либо прибавок не даёт.
   *
   * @param choiceId идентификатор выбора черты.
   * @returns характеристики по слотам.
   */
  function featAbilities(choiceId: string): Array<AbilityKey | null> {
    return featSelections.value[choiceId]?.abilities ?? [];
  }

  /**
   * Выбор черты в умении. Смена черты обнуляет выбранные характеристики: у
   * новой черты свой список и своё число прибавок.
   *
   * @param rowId идентификатор строки умения.
   * @param choiceId идентификатор выбора черты.
   * @param featUrl url выбранной черты; '' — выбор снят.
   */
  function setFeatChoice(rowId: string, choiceId: string, featUrl: string) {
    const option = featCatalog.value.find((feat) => feat.url === featUrl);

    featSelections.value = {
      ...featSelections.value,
      [choiceId]: {
        featureId: rowId,
        featUrl,
        abilities: Array.from<AbilityKey | null>({
          length: option?.abilityIncreaseCount ?? 0,
        }).fill(null),
      },
    };

    // Выборы самой черты спрашиваются тут же, под её полем
    void loadPickedFeat(choiceId, featUrl);
  }

  /**
   * Выбор характеристики в слоте прибавки выбранной черты.
   *
   * @param choiceId идентификатор выбора черты.
   * @param payload номер слота и выбранная характеристика.
   * @param payload.slot номер слота прибавки (с нуля).
   * @param payload.ability выбранная характеристика; null — выбор снят.
   */
  function setFeatAbility(
    choiceId: string,
    payload: { slot: number; ability: AbilityKey | null },
  ) {
    const selection = featSelections.value[choiceId];

    if (!selection) {
      return;
    }

    featSelections.value = {
      ...featSelections.value,
      [choiceId]: {
        ...selection,
        abilities: selection.abilities.map((current, slot) =>
          slot === payload.slot ? payload.ability : current,
        ),
      },
    };
  }

  /**
   * Смена режима повышения. Прежний ответ снимается целиком: прибавки и черта —
   * это два ответа на один выбор, и оставленный второй уехал бы на лист вместе
   * с первым.
   *
   * @param choiceId идентификатор выбора черты повышения.
   * @param mode новый режим.
   */
  function setAbilityImprovementMode(
    choiceId: string,
    mode: AbilityImprovementMode,
  ) {
    featSelections.value = omit(featSelections.value, [choiceId]);

    void loadPickedFeat(choiceId, '');

    abilityImprovements.value = {
      ...abilityImprovements.value,
      [choiceId]: { mode, increases: {} },
    };
  }

  /**
   * Шаг ± у характеристики в режиме прибавок.
   *
   * @param choiceId идентификатор выбора черты повышения.
   * @param payload характеристика и шаг изменения.
   * @param payload.ability ключ характеристики.
   * @param payload.delta шаг изменения (+1 или −1).
   */
  function stepAbilityImprovement(
    choiceId: string,
    payload: { ability: AbilityKey; delta: number },
  ) {
    const current =
      abilityImprovements.value[choiceId] ?? DEFAULT_ABILITY_IMPROVEMENT;

    abilityImprovements.value = {
      ...abilityImprovements.value,
      [choiceId]: {
        ...current,
        increases: withAbilityImprovementStep(
          abilityScoresFor(choiceId),
          current.increases,
          payload.ability,
          payload.delta,
        ),
      },
    };
  }

  /**
   * Выбор черты вместо повышения характеристик: черта ложится под запись того
   * же уровня, что и прибавки, — снятие класса заберёт её вместе с умением.
   *
   * @param block блок повышения характеристик.
   * @param block.id идентификатор выбора черты повышения.
   * @param block.featureRowId идентификатор строки умения с уровнем.
   * @param featUrl url выбранной черты; '' — выбор снят.
   */
  function setImprovementFeat(
    block: { id: string; featureRowId: string },
    featUrl: string,
  ) {
    setFeatChoice(block.featureRowId, block.id, featUrl);
  }

  /**
   * Сброс разложенных прибавок повышения.
   *
   * @param choiceId идентификатор выбора черты повышения.
   */
  function resetAbilityImprovement(choiceId: string) {
    const current = abilityImprovements.value[choiceId];

    if (!current) {
      return;
    }

    abilityImprovements.value = {
      ...abilityImprovements.value,
      [choiceId]: { ...current, increases: {} },
    };
  }

  function findClassOption(classUrl: string): ClassOption | undefined {
    return (classList.value ?? []).find((option) => option.url === classUrl);
  }

  async function fetchClassDetail(url: string): Promise<ClassSummary | null> {
    const response = await $fetch<unknown>(
      `${CLASSES_DETAIL_BASE_PATH}/${url}`,
      {
        method: 'GET',
        retry: 0,
      },
    );

    return parseClassDetail(response);
  }

  /**
   * Ключевые характеристики взятых классов. Своих классов в справочнике нет, а
   * сбой загрузки не мешает добавить класс: предупреждение лишь справочное.
   */
  async function fetchTakenClassCharacteristics(): Promise<string[]> {
    const catalogUrls = [...takenClassUrls.value].filter(
      (url) => !url.startsWith(CUSTOM_CLASS_URL_PREFIX),
    );

    const classResults = await Promise.allSettled(
      catalogUrls.map(fetchClassDetail),
    );

    return classResults.flatMap((classResult) => {
      if (classResult.status === 'rejected') {
        consola.error('Ошибка загрузки взятого класса:', classResult.reason);

        return [];
      }

      return classResult.value
        ? [classResult.value.primaryCharacteristics]
        : [];
    });
  }

  async function fetchSubclasses(url: string): Promise<ClassOption[]> {
    const response = await $fetch<unknown>(
      `${CLASSES_DETAIL_BASE_PATH}/${url}/subclasses`,
      { method: 'GET', retry: 0 },
    );

    return parseClassOptions(response, true);
  }

  async function toggleSubclasses(option: ClassOption) {
    if (expandedUrls.value.has(option.url)) {
      expandedUrls.value.delete(option.url);

      return;
    }

    if (!subclassesByUrl.value[option.url]) {
      loadingSubclassesUrl.value = option.url;

      try {
        subclassesByUrl.value[option.url] = await fetchSubclasses(option.url);
      } catch (error) {
        consola.error('Ошибка загрузки подклассов:', error);
        showLoadError();

        return;
      } finally {
        loadingSubclassesUrl.value = null;
      }
    }

    expandedUrls.value.add(option.url);
  }

  function handleClassSelect(classUrl: string) {
    const option = findClassOption(classUrl);

    if (!option) {
      return;
    }

    // Клик по названию выбирает базовый класс и сбрасывает подкласс.
    selectedClass.value = option;
    selectedSubclass.value = null;
  }

  function handleChevronClick(classUrl: string) {
    const option = findClassOption(classUrl);

    if (option) {
      void toggleSubclasses(option);
    }
  }

  function handleSubclassClick(classUrl: string, subclassUrl: string) {
    // Подкласс доступен только с порогового уровня.
    if (!subclassAvailable.value) {
      return;
    }

    const option = findClassOption(classUrl);

    const subclass = subclassesByUrl.value[classUrl]?.find(
      (subclassOption) => subclassOption.url === subclassUrl,
    );

    if (!option || !subclass) {
      return;
    }

    selectedClass.value = option;
    selectedSubclass.value = subclass;
  }

  async function handleNext() {
    const option = selectedClass.value;

    if (!option || isStepLoading.value || isNextDisabled.value) {
      return;
    }

    isStepLoading.value = true;

    try {
      const [loadedClassDetail, loadedCharacteristics] = await Promise.all([
        fetchClassDetail(option.url),
        isAddMode.value ? fetchTakenClassCharacteristics() : [],
      ]);

      classDetail.value = loadedClassDetail;
      takenClassCharacteristics.value = loadedCharacteristics;

      if (!classDetail.value) {
        showLoadError();

        return;
      }

      subclassDetail.value = selectedSubclass.value
        ? await fetchClassDetail(selectedSubclass.value.url)
        : null;

      if (selectedSubclass.value && !subclassDetail.value) {
        showLoadError();

        return;
      }

      choices.value = {};
      selections.value = {};
      featSelections.value = {};
      resetPickedFeats();
      abilityImprovements.value = {};
      classSpellListModes.value = {};
      classSpellListSelections.value = {};

      // Первый вариант снаряжения предлагается по умолчанию: лист чаще всего
      // заполняется на создании персонажа, где набор класса нужен целиком.
      startingEquipmentLabel.value =
        classDetail.value.startingEquipment[0]?.label
        ?? STARTING_EQUIPMENT_SKIP_VALUE;

      reviewTab.value = shownReviewTabs.value[0] ?? 'overview';
      step.value = 'review';
    } catch (error) {
      consola.error('Ошибка загрузки класса:', error);
      showLoadError();
    } finally {
      isStepLoading.value = false;
    }
  }

  function handleBack() {
    step.value = 'class';
  }

  /**
   * Загружает черты умений — выбранные игроком и выданные без выбора — и
   * делает их классовыми записями, чтобы смена класса удаляла их вместе с
   * умением. Выборы без ответа сюда не попадают: применение до полного выбора
   * блокирует `isApplyDisabled`.
   */
  function buildClassFeatFeatures(): Promise<Array<ClassFeatSelection>> {
    // У выбранной черты — идентификатор её выбора: по нему лежит деталь, на
    // которой игрок ответил на выборы самой черты. У выданной без выбора — null
    const entries: Array<{
      rowId: string;
      featUrl: string;
      segment: string;
      choiceId: string | null;
    }> = [];

    for (const [choiceId, selection] of Object.entries(featSelections.value)) {
      if (selection.featUrl) {
        entries.push({
          rowId: selection.featureId,
          featUrl: selection.featUrl,
          segment: CLASS_FEAT_CHOICE_ID_SEGMENT,
          choiceId,
        });
      }
    }

    for (const row of featureRows.value) {
      for (const featUrl of row.grantedFeatUrls) {
        entries.push({
          rowId: row.id,
          featUrl,
          segment: CLASS_GRANTED_FEAT_ID_SEGMENT,
          choiceId: null,
        });
      }
    }

    return Promise.all(
      entries.map(async (entry) => {
        const summary = entry.choiceId
          ? await resolvePickedFeat(entry.choiceId, entry.featUrl)
          : await fetchFeatDetail(entry.featUrl);

        if (!summary) {
          throw new Error(CLASS_FEAT_INVALID_RESPONSE_ERROR);
        }

        // Ответы на выборы самой черты ложатся в запись так же, как при
        // добавлении черты окном: владения — в снимок, заклинания — в список
        // записи, остальное лист хранит ответом. Выданная без выбора черта
        // своих выборов в мастере не спрашивает
        const ownChoices = entry.choiceId
          ? getPickedFeatOwnChoices(summary)
          : [];

        return {
          rowId: entry.rowId,
          featName: entry.choiceId ? summary.name : null,
          feature: {
            ...buildFeatFeature(summary, {
              ...collectPickedFeatGrants(
                summary,
                ownChoices,
                selections.value,
                proficientSkillNames.value,
              ),
              spells: collectChosenSpells({ choices: ownChoices }),
            }),
            id: `${entry.rowId}:${entry.segment}:${summary.url}`,
          },
        };
      }),
    );
  }

  /**
   * Загрузка выборов мастера и применение класса к листу.
   *
   * @param base деталь выбранного класса.
   */
  async function applyClass(base: ClassSummary) {
    // Под `try` только загрузка черт: ошибка сети не должна выглядеть как сбой
    // применения класса, а применение ниже — синхронное и не бросает.
    let classFeatFeatures: Array<ClassFeatSelection>;

    try {
      classFeatFeatures = await buildClassFeatFeatures();
    } catch (error) {
      consola.error(ABILITY_IMPROVEMENT_LABELS.applyErrorLog, error);

      showFeatError();

      return;
    }

    // Прибавки черт с повышением характеристик считаются здесь же — как в
    // мастере повышения уровня
    const abilityIncreases = mergeAbilityIncreases([
      ...Object.values(featSelections.value).map((selection) =>
        collectFeatAbilityIncreases(selection.abilities),
      ),
      ...Object.values(linkedFeatIncreases.value),
    ]);

    // Предметы выбранного варианта снаряжения догружаются до применения; их
    // неудачные запросы гасятся внутри, поэтому шаг не бросает.
    const startingEquipmentOption = selectedStartingEquipmentOption.value;

    const startingEquipmentItems: CharacterInventoryItem[] =
      startingEquipmentOption
        ? await buildStartingEquipmentItems(startingEquipmentOption)
        : [];

    const matched = matchedProficiencies.value;

    // Выбор владения навыками (уровень класса).
    const skillsChoice = classChoices.value.find(
      (choice) => choice.id === CLASS_SKILLS_CHOICE_ID,
    );

    const proficientSkills: string[] = skillsChoice
      ? (selections.value[CLASS_SKILLS_CHOICE_ID] ?? []).slice(
          0,
          choiceCount(skillsChoice),
        )
      : [];

    const chosenTools = selections.value['class-tools'] ?? [];

    const featureChoices: Record<string, string> = { ...choices.value };

    // У умения бывает не один выбор черты: подпись собирается из всех
    for (const selection of classFeatFeatures) {
      if (!selection.featName) {
        continue;
      }

      const previous = featureChoices[selection.rowId];

      featureChoices[selection.rowId] = previous
        ? `${previous}, ${selection.featName}`
        : selection.featName;
    }

    // Ответы на выборы умений идут в текст умения — чтобы выбранное было видно
    // на листе. Владения из этих ответов лист забирает не отсюда: их снимок
    // ложится на саму запись умения, и журнал выдач ведёт её так же, как черту.
    // Иначе одно и то же владение имело бы два хозяина, и снятие класса забрало
    // бы его лишь наполовину.
    const featureControls = featureRows.value.flatMap(
      (row) => row.choiceControls,
    );

    for (const control of featureControls) {
      const values = selections.value[control.id] ?? [];

      if (values.length) {
        featureChoices[control.id] = values.join(', ');
      }
    }

    // Ответы игрока, с которыми собирается снимок владений каждого умения
    const featureAnswers = {
      answers: selections.value,
      proficientSkillNames: proficientSkillNames.value,
    };

    const characterClass = {
      url: base.url,
      name: base.name,
      level: level.value,
      subclassUrl: selectedSubclass.value?.url ?? null,
      subclassName: subclassDetail.value?.name ?? null,
      casterType: getSelectedCasterType(base, subclassDetail.value),
      hitDie: base.hitDie,
      // Характеристика определяется по названию класса, пока игрок не задал
      // свою на вкладке заклинаний.
      spellcastingAbility: null,
      // Колонка подготовленных заклинаний бывает и у класса, и только у
      // подкласса (мистический рыцарь), поэтому таблицы просматриваются
      // вместе. Колонка заговоров живёт в той же таблице.
      preparedSpells: derivePreparedSpellsScaling([
        ...base.table,
        ...(subclassDetail.value?.table ?? []),
      ]),
      preparedCantrips: deriveCantripsScaling([
        ...base.table,
        ...(subclassDetail.value?.table ?? []),
      ]),
    };

    // Выбранные заклинания — на записи своих умений: лист ведёт их наравне с
    // выданными умением, и снятие класса забирает их вместе с ним. Заклинания,
    // выбранные в выборах самого класса, ложатся на запись даров класса — ту
    // же, что несёт его эффекты и ресурсы
    const chosenSpellsByFeature: Record<string, CharacterSpell[]> = {
      ...Object.fromEntries(
        featureRows.value.map((row) => [
          row.id,
          collectChosenSpells({ choices: row.choiceControls }),
        ]),
      ),
      [getClassOwnGrantsFeatureId(base.url)]: collectChosenSpells({
        choices: base.choices,
      }),
      ...(subclassDetail.value
        ? {
            [getClassOwnGrantsFeatureId(base.url, subclassDetail.value.url)]:
              collectChosenSpells({
                choices: subclassDetail.value.choices,
              }),
          }
        : {}),
    };

    const features = withChosenFeatureSpells(
      [
        ...withClassSpellListChoices(
          buildClassFeatures(
            base,
            subclassDetail.value,
            level.value,
            featureChoices,
            featureAnswers,
          ),
        ),
        ...classFeatFeatures.map((selection) => selection.feature),
        // Взятые повышения характеристик: прибавка приезжает на лист эффектом,
        // который видно во вкладке «Эффекты» и можно выключить
        ...abilityImprovementBlocks.value
          .filter(
            (block) =>
              block.improvement.mode === 'abilities'
              && getAbilityImprovementSpent(block.improvement.increases) > 0,
          )
          .map((block) =>
            buildAbilityImprovementFeature({
              featureRowId: block.featureRowId,
              className: base.name,
              classLevel: block.level,
              increases: block.improvement.increases,
            }),
          ),
      ],
      chosenSpellsByFeature,
    );

    // Навыки уровня класса: выборы умений сюда не идут — их владения ведёт
    // снимок на самой записи умения. Названные механикой навыки идут сюда же:
    // выдача без выбора и выбор игрока для листа — одно и то же владение.
    const skills = {
      proficient: [
        ...new Set([
          ...(declaredProficiencies.value?.skills ?? []),
          ...proficientSkills,
        ]),
      ],
      expertise: [],
    };

    // Урезанный набор владений мультикласса справочник не отдаёт, поэтому
    // добавленный класс не выдаёт ни брони с оружием, ни навыков прозы —
    // только то, что игрок выбрал сам в умениях уровня.
    if (isAddMode.value) {
      addClass({
        characterClass,
        hitDie: base.hitDie,
        skills,
        // Языки, названные в умениях, приходят снимком самой записи умения
        languages: [],
        classResources: derivedResources.value,
        features,
        abilityIncreases,
      });

      emit('close');

      return;
    }

    setClass({
      characterClass,
      savingThrows: base.savingThrows,
      hitDie: base.hitDie,
      proficiencies: {
        armor: matched.armor,
        weapons: matched.weapons,
        // Фиксированные инструменты уже сверены с каталогом, выбранные игроком
        // приходят названиями — их сверяет `resolveTools`.
        tools: unionToolProficiencies(
          matchedTools.value,
          resolveTools(chosenTools.map((name) => ({ name, url: null }))),
        ),
        // Языки самой записи класса — только заявленные механикой: названные в
        // умениях приходят снимком самой записи умения
        languages: declaredProficiencies.value?.languages ?? [],
      },
      skills,
      classResources: derivedResources.value,
      features,
      abilityIncreases,
      // Снаряжение применяется вместе с классом: лист сам снимет набор прошлого
      // выбора, поэтому повторный выбор класса не копит предметы и монеты.
      startingEquipment: startingEquipmentOption
        ? {
            items: startingEquipmentItems,
            coins: startingEquipmentOption.coins,
            coinKey: startingEquipmentOption.coinKey,
          }
        : null,
    });

    emit('close');
  }

  /** Применяет выбранный класс и все связанные с ним выборы к листу. */
  async function handleApply() {
    const base = classDetail.value;

    if (!base || isApplyDisabled.value) {
      return;
    }

    isApplying.value = true;

    try {
      await applyClass(base);
    } finally {
      isApplying.value = false;
    }
  }

  function handleCancel() {
    emit('close');
  }
</script>

<template>
  <!-- Окно шире обычной модалки листа (`sm:max-w-2xl`, 672px) на 200px: во
  втором шаге у класса разделы с бейджами выборов и карточками умений, и в
  стандартной ширине подписи вариантов ломались на две строки -->
  <UModal
    :title="modalTitle"
    :ui="{ content: 'sm:max-w-218' }"
  >
    <template #body>
      <div class="flex min-h-48 flex-col gap-4">
        <template v-if="step === 'class'">
          <SheetSearchInput
            v-model="searchTerm"
            :placeholder="SHEET_SEARCH_LABELS.byNamePlaceholder"
          />

          <div
            v-if="isListLoading"
            class="flex justify-center py-10"
          >
            <UIcon
              name="tabler:loader-2"
              class="size-6 animate-spin text-muted"
            />
          </div>

          <div
            v-else
            class="flex max-h-96 flex-col gap-1 overflow-y-auto pr-1"
          >
            <template
              v-for="row in displayRows"
              :key="row.url"
            >
              <div
                class="relative flex items-center gap-1 rounded-md pr-2 transition-colors hover:bg-elevated/60"
                :class="row.rowClass"
              >
                <UButton
                  v-if="row.hasSubclasses"
                  icon="tabler:chevron-right"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  square
                  class="relative z-10 shrink-0"
                  :aria-label="`${SHEET_CLASS_WIZARD_LIST_LABELS.expandAria}: ${row.name}`"
                  :ui="{
                    leadingIcon: `transition-transform ${row.chevronClass}`,
                  }"
                  @click.left.exact.prevent="handleChevronClick(row.url)"
                />

                <span
                  v-else
                  class="size-7 shrink-0"
                />

                <button
                  type="button"
                  class="flex min-w-0 grow cursor-pointer items-center gap-2 py-2 pr-1 text-left"
                  :aria-label="`${SHEET_CLASS_WIZARD_LIST_LABELS.pickAria}: ${row.name}`"
                  @click.left.exact.prevent="handleClassSelect(row.url)"
                >
                  <span
                    class="grow truncate text-sm font-medium text-highlighted"
                  >
                    {{ row.name }}
                  </span>
                </button>

                <UBadge
                  v-if="row.sourceLabel"
                  size="sm"
                  color="neutral"
                  variant="subtle"
                  class="shrink-0"
                >
                  {{ row.sourceLabel }}
                </UBadge>

                <UTooltip :text="SHEET_CLASS_WIZARD_LIST_LABELS.preview">
                  <UButton
                    icon="tabler:layout-sidebar-right-expand"
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    square
                    class="relative z-10 shrink-0"
                    :aria-label="`${SHEET_CLASS_WIZARD_LIST_LABELS.previewAria}: ${row.name}`"
                    @click.left.exact.prevent="handlePreview(row.url)"
                  />
                </UTooltip>

                <UIcon
                  v-if="row.isSelected"
                  name="tabler:check"
                  class="size-4 shrink-0 text-primary"
                />
              </div>

              <div
                v-if="row.isExpanded || row.isSubclassesLoading"
                class="ml-5 flex flex-col gap-1 border-l border-default/50 pl-2"
              >
                <span
                  v-if="row.isSubclassesLoading"
                  class="flex items-center gap-2 px-3 py-1.5 text-xs text-muted"
                >
                  <UIcon
                    name="tabler:loader-2"
                    class="size-3.5 animate-spin"
                  />

                  {{ CLASS_WIZARD_LABELS.subclassesLoading }}
                </span>

                <div
                  v-for="subclass in row.subclasses"
                  :key="subclass.url"
                  class="relative flex items-center gap-1 rounded-md pr-2 transition-colors hover:bg-elevated/60"
                  :class="subclass.rowClass"
                >
                  <button
                    v-if="subclass.isSelectable"
                    type="button"
                    class="flex min-w-0 grow cursor-pointer items-center px-3 py-1.5 text-left after:absolute after:inset-0 after:cursor-pointer"
                    :aria-label="`${SHEET_CLASS_WIZARD_LIST_LABELS.subclassPickAria}: ${subclass.name}`"
                    @click.left.exact.prevent="
                      handleSubclassClick(row.url, subclass.url)
                    "
                  >
                    <span class="grow truncate text-sm text-toned">
                      {{ subclass.name }}
                    </span>
                  </button>

                  <span
                    v-else
                    class="flex min-w-0 grow items-center px-3 py-1.5 text-left"
                  >
                    <span class="grow truncate text-sm text-dimmed">
                      {{ subclass.name }}
                    </span>
                  </span>

                  <UBadge
                    v-if="subclass.sourceLabel"
                    size="sm"
                    color="neutral"
                    variant="subtle"
                    class="relative z-10 shrink-0"
                  >
                    {{ subclass.sourceLabel }}
                  </UBadge>

                  <UTooltip
                    :text="SHEET_CLASS_WIZARD_LIST_LABELS.subclassPreview"
                  >
                    <UButton
                      icon="tabler:layout-sidebar-right-expand"
                      color="neutral"
                      variant="ghost"
                      size="xs"
                      square
                      class="relative z-10 shrink-0"
                      :aria-label="`${SHEET_CLASS_WIZARD_LIST_LABELS.subclassPreviewAria}: ${subclass.name}`"
                      @click.left.exact.prevent="handlePreview(subclass.url)"
                    />
                  </UTooltip>

                  <UIcon
                    v-if="subclass.isSelected"
                    name="tabler:check"
                    class="size-4 shrink-0 text-primary"
                  />
                </div>

                <span
                  v-if="!subclassAvailable && row.subclasses.length"
                  class="px-3 py-1 text-xs text-dimmed italic"
                >
                  {{ getSubclassAvailableHint(SUBCLASS_SELECTION_MIN_LEVEL) }}
                </span>
              </div>
            </template>

            <span
              v-if="!displayRows.length"
              class="px-3 py-6 text-center text-sm text-dimmed"
            >
              {{ CLASS_WIZARD_LABELS.empty }}
            </span>
          </div>

          <span
            v-if="isAddMode"
            class="text-xs text-muted"
          >
            {{ addModeHint }}
          </span>

          <span
            v-else
            class="text-xs text-muted"
          >
            {{ CLASS_WIZARD_LABELS.listHint }}
          </span>
        </template>

        <template v-else>
          <UAlert
            v-if="requirementWarning"
            color="warning"
            variant="subtle"
            icon="tabler:alert-triangle"
            :description="requirementWarning"
          />

          <div class="flex flex-wrap items-center gap-2 text-sm">
            <span class="text-muted">
              {{ CLASS_WIZARD_LABELS.resultPrefix }}
            </span>

            <span class="font-bold text-highlighted">{{ resultName }}</span>
          </div>

          <!-- Лента вкладок: подписи разделов не сокращаются, поэтому на узком
            экране ряд не ужимается, а прокручивается -->
          <div class="-mx-1 hidden-scrollbar overflow-x-auto px-1">
            <UTabs
              :items="reviewTabItems"
              :model-value="reviewTab"
              :content="false"
              color="primary"
              variant="pill"
              :ui="{ list: 'w-max min-w-full', trigger: 'shrink-0' }"
              @update:model-value="handleReviewTabChange"
            />
          </div>

          <!-- Высота раздела задана снизу: без неё модалка прыгала бы на
            каждом переключении вкладки -->
          <div class="flex min-h-56 flex-col gap-3">
            <template v-if="reviewTab === 'overview'">
              <div :class="SHEET_WIZARD_SECTION_CLASS">
                <div class="flex flex-wrap gap-4">
                  <div class="flex flex-col gap-1">
                    <span
                      class="text-[10px] font-bold tracking-wider text-muted uppercase"
                    >
                      {{ CLASS_WIZARD_LABELS.hitDie }}
                    </span>

                    <span class="text-sm font-medium text-highlighted">
                      {{ hitDieLabel }}
                    </span>
                  </div>

                  <div class="flex flex-col gap-1">
                    <span
                      class="text-[10px] font-bold tracking-wider text-muted uppercase"
                    >
                      {{ CLASS_WIZARD_LABELS.hitPoints }}
                    </span>

                    <span class="text-sm font-medium text-highlighted">
                      {{ maxHitPointsPreview }}
                    </span>
                  </div>

                  <div
                    v-if="!isAddMode"
                    class="flex flex-col gap-1"
                  >
                    <span
                      class="text-[10px] font-bold tracking-wider text-muted uppercase"
                    >
                      {{ CLASS_WIZARD_LABELS.savingThrows }}
                    </span>

                    <div class="flex flex-wrap gap-2">
                      <UBadge
                        v-for="label in savingThrowLabels"
                        :key="label"
                        size="lg"
                        color="primary"
                        variant="subtle"
                      >
                        {{ label }}
                      </UBadge>

                      <span
                        v-if="!savingThrowLabels.length"
                        class="text-sm text-dimmed italic"
                      >
                        {{ savingThrowsFallback }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-if="multiclassProficiencyRows.length"
                :class="SHEET_WIZARD_SECTION_CLASS"
              >
                <span
                  class="text-[10px] font-bold tracking-wider text-muted uppercase"
                >
                  {{ MULTICLASS_PROFICIENCY_LABELS.title }}
                </span>

                <span class="text-xs text-dimmed">
                  {{ MULTICLASS_PROFICIENCY_LABELS.hint }}
                </span>

                <div
                  v-for="row in multiclassProficiencyRows"
                  :key="row.key"
                  class="flex flex-col gap-0.5"
                >
                  <span class="text-xs text-muted">{{ row.label }}</span>

                  <span class="text-sm text-toned">{{ row.value }}</span>
                </div>
              </div>

              <div
                v-else-if="proficiencyChips.length"
                :class="SHEET_WIZARD_SECTION_CLASS"
              >
                <span
                  class="text-[10px] font-bold tracking-wider text-muted uppercase"
                >
                  {{ CLASS_WIZARD_LABELS.proficiencies }}
                </span>

                <div class="flex flex-wrap gap-2">
                  <UBadge
                    v-for="chip in proficiencyChips"
                    :key="chip"
                    size="lg"
                    color="neutral"
                    variant="subtle"
                  >
                    {{ chip }}
                  </UBadge>
                </div>
              </div>

              <div
                v-if="classChoices.length"
                :class="SHEET_WIZARD_SECTION_CLASS"
              >
                <span
                  class="text-[10px] font-bold tracking-wider text-muted uppercase"
                >
                  {{ CLASS_WIZARD_LABELS.classOwnChoices }}
                </span>

                <SheetChoicePickerField
                  v-for="control in classChoiceControls"
                  :key="control.choice.id"
                  :title="control.title"
                  :explanation="control.explanation"
                  :modal-title="control.modalTitle"
                  :modal-subtitle="control.modalSubtitle"
                  :options="control.options"
                  :count="control.requiredCount"
                  :status="control.status"
                  :warning="control.warning"
                  :model-value="selections[control.choice.id] ?? []"
                  @update:model-value="updateSelection(control.choice, $event)"
                />
              </div>
            </template>

            <template v-else-if="reviewTab === 'equipment'">
              <SheetStartingEquipmentChoice
                v-model="startingEquipmentLabel"
                :options="startingEquipmentOptions"
              />
            </template>

            <template v-else-if="reviewTab === 'features'">
              <div class="flex flex-col gap-2">
                <span
                  class="text-[10px] font-bold tracking-wider text-muted uppercase"
                >
                  {{ featuresSectionTitle }}
                </span>

                <span class="text-xs text-dimmed">
                  {{ CLASS_WIZARD_LABELS.featureToggleHint }}
                </span>

                <div
                  v-for="row in featureCards"
                  :key="row.id"
                  :class="SHEET_WIZARD_FEATURE_CARD_CLASS"
                >
                  <!-- Умения свёрнуты: их много, а разговор идёт о немногих —
                  тех, что о чём-то спрашивают. На них висит бейдж.

                  Отступы шапки принадлежат самой кнопке, а не карточке: иначе
                  вокруг заголовка оставалась бы неактивная рамка, и нажатие
                  мимо строки ничего не разворачивало -->
                  <button
                    type="button"
                    class="flex w-full cursor-pointer flex-wrap items-center gap-2 rounded-lg p-3 text-left transition-colors hover:bg-elevated/40"
                    :aria-expanded="isFeatureRowExpanded(row.id)"
                    @click.left.exact.prevent="toggleFeatureRow(row.id)"
                  >
                    <UIcon
                      :name="getFeatureRowIcon(row.id)"
                      class="size-4 shrink-0 text-muted"
                    />

                    <span
                      class="min-w-0 grow text-sm font-bold text-highlighted"
                    >
                      {{ row.name }}
                    </span>

                    <UBadge
                      v-if="pendingByFeatureRow[row.id]"
                      size="sm"
                      color="warning"
                      variant="subtle"
                      class="shrink-0"
                    >
                      {{ CLASS_WIZARD_LABELS.featurePendingBadge }}
                    </UBadge>

                    <UBadge
                      size="sm"
                      color="neutral"
                      variant="subtle"
                      class="shrink-0"
                    >
                      {{ row.badgeLabel }}
                    </UBadge>
                  </button>

                  <div
                    v-if="isFeatureRowExpanded(row.id)"
                    class="flex flex-col gap-3 border-t border-default/50 p-3"
                  >
                    <!-- Выборы черты — боевой стиль и подобные — тем же
                полем, что в мастере повышения. Выборы повышения
                характеристик спрашивает свой раздел -->
                    <template
                      v-for="choice in row.visibleFeatChoices"
                      :key="choice.id"
                    >
                      <SheetFeatChoiceField
                        :title="choice.label"
                        :modal-subtitle="row.modalSubtitle"
                        :options="featOptions(choice)"
                        :selected="selectedFeat(choice.id)"
                        :abilities="featAbilities(choice.id)"
                        :scores="character.abilities"
                        :is-loading="isFeatsLoading"
                        :has-error="hasFeatsError"
                        @update:feat="setFeatChoice(row.id, choice.id, $event)"
                        @update:ability="setFeatAbility(choice.id, $event)"
                      />

                      <SheetPickedFeatChoices
                        :controls="pickedFeatControls[choice.id]"
                        :selections="selections"
                        @update:selection="updateSelection"
                        @retry="handleSpellPoolRetry"
                      />
                    </template>

                    <SheetChoicePickerField
                      v-for="control in featureRowControls[row.id]"
                      :key="control.choice.id"
                      :title="control.title"
                      :explanation="control.explanation"
                      :modal-title="control.modalTitle"
                      :modal-subtitle="control.modalSubtitle"
                      :options="control.options"
                      :count="control.requiredCount"
                      :status="control.status"
                      :warning="control.warning"
                      :model-value="selections[control.choice.id] ?? []"
                      @update:model-value="
                        updateSelection(control.choice, $event)
                      "
                      @retry="handleSpellPoolRetry(control.choice)"
                    />

                    <SheetClassSpellListChoice
                      v-if="row.spellListChoice"
                      :spell-count="row.spellListChoice.spellCount"
                      :options="row.spellListChoice.options"
                      :prepared-hint="classSpellListPreparedHint"
                      :mode="row.spellListChoice.mode"
                      :model-value="row.spellListChoice.selected"
                      @update:mode="setClassSpellListMode(row.id, $event)"
                      @update:model-value="
                        setClassSpellListSelection(row.id, $event)
                      "
                    />

                    <UInput
                      v-if="
                        !row.featChoices.length && !row.choiceControls.length
                      "
                      v-model="choices[row.id]"
                      size="sm"
                      :placeholder="CLASS_WIZARD_LABELS.featureNotePlaceholder"
                    />

                    <MarkupRender
                      :render-node="row.description"
                      class="text-sm"
                    />
                  </div>
                </div>
              </div>
            </template>

            <!-- Повышения характеристик — своим разделом: у высокого уровня их
              несколько, и в карточках умений они терялись бы -->
            <template v-else>
              <div class="flex flex-col gap-3">
                <SheetAbilityImprovementChoice
                  v-for="block in abilityImprovementBlocks"
                  :key="block.id"
                  :title="block.title"
                  :badge-label="block.badgeLabel"
                  :mode="block.improvement.mode"
                  :increases="block.improvement.increases"
                  :scores="block.scores"
                  :feat-options="featOptions(block.choice)"
                  :selected-feat="selectedFeat(block.id)"
                  :feat-abilities="featAbilities(block.id)"
                  :is-feats-loading="isFeatsLoading"
                  :has-feats-error="hasFeatsError"
                  @update:mode="setAbilityImprovementMode(block.id, $event)"
                  @step="stepAbilityImprovement(block.id, $event)"
                  @update:feat="setImprovementFeat(block, $event)"
                  @update:feat-ability="setFeatAbility(block.id, $event)"
                  @reset="resetAbilityImprovement(block.id)"
                >
                  <SheetPickedFeatChoices
                    :controls="pickedFeatControls[block.id]"
                    :selections="selections"
                    @update:selection="updateSelection"
                    @retry="handleSpellPoolRetry"
                  />
                </SheetAbilityImprovementChoice>
              </div>
            </template>
          </div>
        </template>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-between gap-2">
        <UButton
          v-if="step === 'review'"
          :label="ACTION_LABELS.back"
          icon="tabler:arrow-left"
          color="neutral"
          variant="ghost"
          @click.left.exact.prevent="handleBack"
        />

        <UButton
          v-else
          :label="CUSTOM_CLASS_LABELS.openButton"
          icon="tabler:plus"
          color="neutral"
          variant="subtle"
          @click.left.exact.prevent="handleCustomClass"
        />

        <div class="ml-auto flex gap-2">
          <UButton
            :label="ACTION_LABELS.cancel"
            color="neutral"
            variant="ghost"
            @click.left.exact.prevent="handleCancel"
          />

          <UButton
            v-if="step === 'review' && isLastReviewTab"
            :label="ACTION_LABELS.apply"
            color="primary"
            :loading="isApplying"
            :disabled="isApplyDisabled"
            @click.left.exact.prevent="handleApply"
          />

          <UButton
            v-else-if="step === 'review'"
            :label="ACTION_LABELS.next"
            icon="tabler:arrow-right"
            color="primary"
            @click.left.exact.prevent="handleReviewNext"
          />

          <UButton
            v-else
            :label="ACTION_LABELS.next"
            icon="tabler:arrow-right"
            color="primary"
            :loading="isStepLoading"
            :disabled="isNextDisabled"
            @click.left.exact.prevent="handleNext"
          />
        </div>
      </div>
    </template>
  </UModal>
</template>
