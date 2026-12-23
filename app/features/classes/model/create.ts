import type { AbilityKey, ImageFrame } from '~/shared/types';
import type { ActiveEffect } from '~active-effects/model';
import type { FeatEditorRows, FeatMechanics } from '~feats/model';
import type { EditorBaseInfoState, EquipmentOptionCreate } from '~ui/editor';

/**
 * Что колонка таблицы прогрессии означает для мастера повышения уровня.
 *
 * Зеркало `ClassTableColumnPurpose` из core-api. Колонка «Известные заговоры» и
 * колонка «Скрытая атака» выглядят одинаково — подпись и значения по уровням, —
 * но означают разное: по первой мастер спрашивает выбор заговоров, вторая только
 * показывается. Угадывать назначение по подписи нельзя: на переведённом или
 * самописном классе она любая.
 */
export type ClassTableColumnPurpose =
  | 'NONE'
  | 'CANTRIPS_KNOWN'
  | 'SPELLS_KNOWN'
  | 'PREPARED_SPELLS';

export type AbilityDelimiter = 'AND' | 'OR';

export interface ClassFeatureScalingCreate {
  level: number;
  name: string;
  description: string;
  additional: string;
  hideInSubclasses: boolean | undefined;
}

/**
 * Когда при повышении уровня класса можно заменить один ранее выбранный
 * вариант на другой: `EVERY_LEVEL` — на любом новом уровне класса,
 * `CHOICE_LEVELS` — только на уровнях ступеней выбора (уровень умения и уровни
 * `scaling`). Зеркало поля `replacement` из core-api.
 */
export type ClassFeatureOptionsReplacement = 'EVERY_LEVEL' | 'CHOICE_LEVELS';

/**
 * Ступень количества выбора вариантов: с какого уровня сколько выбирают ВСЕГО.
 *
 * Ступень называет итог, а не прибавку: воззваний у колдуна одно с первого
 * уровня и три со второго — значит, на втором игрок выбирает два новых. Так же
 * читается ступень выбора в механике (`FeatChoiceScaling`), и второе правило
 * для того же смысла разошлось бы с первым.
 */
export interface ClassFeatureOptionsScalingCreate {
  level: number;
  count: number;
}

/**
 * Настройка выбора из списка вариантов умения: воззвания колдуна, манёвры
 * воина, метамагия чародея.
 *
 * Само наличие блока и означает, что список выбираемый: без него варианты
 * остаются справкой на странице класса, и лист персонажа о них не спрашивает.
 * Пул выбора — сами `options` умения, а доступность варианта по уровню задаёт
 * его собственный `requiredClassLevel`: второго списка ради выбора автор не
 * набирает.
 */
export interface ClassFeatureOptionsChoiceCreate {
  /** Подпись выбора; пусто — название списка вариантов умения. */
  label: string | undefined;

  /** Сколько вариантов выбирают на уровне умения; пусто — один. */
  count: number | undefined;

  /** Ступени количества по уровням класса; пусто — количество не растёт. */
  scaling: Array<ClassFeatureOptionsScalingCreate>;

  /**
   * Замена одного ранее выбранного варианта при повышении уровня класса; пусто
   * — замены нет. Замена всегда одна и всегда необязательна.
   */
  replacement: ClassFeatureOptionsReplacement | undefined;
}

/**
 * Носитель даров: и умение класса, и его вариант.
 *
 * Одной моделью, потому что и то, и другое делает с листом персонажа одно и то
 * же — выдаёт владения, заводит ресурс, даёт заклинание, — и вторая копия тех же
 * полей разошлась бы с первой при первой же правке.
 */
export interface ClassMechanicsHolderCreate {
  /**
   * Дары моделью черты — той же, что лежит в core-api: набор даров у черты,
   * умения класса и его варианта один.
   */
  mechanics: FeatMechanics | undefined;

  /** Активные эффекты в вокабуляре VTTG. */
  activeEffects: Array<ActiveEffect>;

  /**
   * Строки редактора даров. Форма правит их, а не блоки механики; перед
   * отправкой из них пересобирается `mechanics`, а само поле обнуляется.
   */
  editorRows: FeatEditorRows | undefined;
}

export interface ClassFeatureOptionCreate extends ClassMechanicsHolderCreate {
  key?: string;
  name: {
    rus: string;
    eng: string;
  };
  description: string;
  additional: string | undefined;
  prerequisite: string | undefined;
  requiredClassLevel: number | undefined;
  hideInSubclasses: boolean | undefined;

  /**
   * Адрес источника варианта; пусто — источник тот же, что у класса. Своим
   * источником помечают варианты, которыми книга дополняет чужой класс: «Мир
   * Варкрафта» добавляет колдуну новые воззвания.
   */
  sourceUrl: string | undefined;

  /**
   * Вариант берут повторно: на следующей ступени выбора он снова в списке, хотя
   * игрок его уже брал. Без галочки взятый вариант из списка уходит — по
   * правилам одно и то же воззвание дважды не берут, и в списке он бы только
   * путал.
   */
  repeatable: boolean | undefined;
}

export interface ClassFeatureCreate extends ClassMechanicsHolderCreate {
  level: number;
  name: string;
  optionsName: string | undefined;
  description: string;
  additional: string;
  hideInSubclasses: boolean | undefined;

  /**
   * Умение даёт выбор черты за повышение характеристик и умение даёт выбор
   * боевого стиля — флаги прежних лет. Форма их не показывает: и то, и другое
   * описано строками даров (выбор черты нужной категории), а флаги выводятся
   * из строк при сохранении — их читают потребители, не знающие о выборе черты.
   */
  abilityImprovement: boolean | undefined;
  fightingStyleChoice: boolean | undefined;

  scaling: Array<ClassFeatureScalingCreate>;
  options: Array<ClassFeatureOptionCreate>;

  /**
   * Настройка выбора из вариантов; `undefined` — список только справочный.
   */
  optionsChoice: ClassFeatureOptionsChoiceCreate | undefined;

  /**
   * Прибавка характеристик умением 20 уровня («Первобытный чемпион»). Своим
   * блоком, а не строкой даров: у механики класса блока повышений нет.
   */
  abilityBonus?: ClassFeatureAbilityBonusCreate;

  /**
   * Умение только информирует и в лист персонажа не попадает: строка таблицы
   * прогрессии вроде «Подкласс» или «Улучшение характеристик» нужна в книге, но
   * записью умения на листе она была бы шумом.
   */
  informationalOnly: boolean | undefined;
}

export interface ClassFeatureAbilityBonusCreate {
  abilities: Array<AbilityKey>;
  bonus: number;
  upto: number;
}

export interface ClassColumnScalingCreate {
  level: number;
  value: string;
}

/**
 * Колонка таблицы прогрессии.
 *
 * Ресурсом колонка больше не бывает: ярость, кости превосходства и применения
 * «Второго дыхания» заводятся строкой ресурса в дарах класса или его умения —
 * там у ресурса есть и формула максимума, и нижняя граница, и порция короткого
 * отдыха, которых у колонки не было. Колонка осталась тем, чем и была в
 * книге, — рядом значений по уровням.
 */
export interface ClassColumnCreate {
  name: string;
  scaling: Array<ClassColumnScalingCreate>;

  /**
   * Стабильный ключ колонки. Пусто — ключ выводится из подписи, как было до его
   * появления; заполняют его, когда подпись переводят или меняют: по ключу
   * колонку узнаёт потребитель таблицы.
   */
  key: string | undefined;

  /** Что колонка означает для мастера повышения уровня. */
  purpose: ClassTableColumnPurpose | undefined;
}

export interface ArmorProficiencyCreate {
  category: Array<string>;
  custom: string | undefined;
}

/** Группа оружия для владения «по свойству»: простое или воинское. */
export type WeaponGroup = 'SIMPLE' | 'MARTIAL';

/**
 * Владение оружием группы со свойством: «воинское со свойством Фехтовальное».
 * Несколько строк читаются через «или».
 */
export interface WeaponPropertyFilterCreate {
  group: WeaponGroup | undefined;

  /** Значение справочника `weapon-properties`. */
  property: string | undefined;
}

export interface WeaponProficiencyCreate {
  category: Array<string>;
  propertyFilters: Array<WeaponPropertyFilterCreate>;
  custom: string | undefined;
}

export interface SkillProficiencyCreate {
  count: number;
  skills: Array<string>;
}

export interface ClassProficiencyCreate {
  armor: ArmorProficiencyCreate;
  weapon: WeaponProficiencyCreate;
  tool: string | undefined;
  skill: SkillProficiencyCreate;
}

export interface ClassMulticlassProficiencyCreate {
  armor: ArmorProficiencyCreate;
  weapon: WeaponProficiencyCreate;
  toolProficiency: string | undefined;
  skills: number;
}

export interface ClassPrimaryCharacteristicsCreate {
  values: Array<AbilityKey> | undefined;
  delimiter: AbilityDelimiter | undefined;
}

export interface ClassCreate
  extends EditorBaseInfoState, ClassMechanicsHolderCreate {
  gallery: Array<string>;
  description: string | undefined;
  parentUrl: string | undefined;

  /**
   * Дополнительные классы подкласса, кроме основного `parentUrl`: подкласс из
   * одного источника можно брать и классом из другого. У класса — пусто.
   */
  additionalParentUrls: Array<string>;
  hitDice: string | undefined;
  savingThrows: Array<AbilityKey>;
  proficiency: ClassProficiencyCreate;
  multiclassProficiency: ClassMulticlassProficiencyCreate;
  equipment: string | undefined;
  startingEquipment: Array<EquipmentOptionCreate>;
  features: Array<ClassFeatureCreate>;
  table: Array<ClassColumnCreate>;
  casterType: string | undefined;
  image: string | undefined;
  /** Кадр обложки; null — не настроен, картинка стоит по центру. */
  imageFrame: ImageFrame | null;
  primaryCharacteristics: ClassPrimaryCharacteristicsCreate;
  abilityTemplate: AbilityTemplateCreate | undefined;

  /**
   * Характеристика, которой класс колдует.
   *
   * До её появления потребители выводили характеристику по каноническому ключу
   * класса, и у самописного или переведённого класса она молча пропадала.
   */
  spellcastingAbility: AbilityKey | undefined;

  /** Уровень класса, с которого работает заклинательство; пусто — с первого. */
  spellcastingStartLevel: number | undefined;

  /** Подпись группы подклассов: «Воинский архетип», «Магическая традиция». */
  subclassLabel: string | undefined;

  /** Уровень, на котором выбирается подкласс. */
  subclassLevel: number | undefined;
}

export type AbilityTemplateCreate = [
  number,
  number,
  number,
  number,
  number,
  number,
];
