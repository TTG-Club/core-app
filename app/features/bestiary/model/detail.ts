import type { ImageFrame, SourceResponse } from '~/shared/types';

import type { CreatureInventorySection } from './create';

/** Позиция инвентаря существа в ответе карточки. */
export interface CreatureInventoryItemResponse {
  section?: CreatureInventorySection;
  url?: string;
  name?: string;
  quantity?: number;
  description?: string;
}

export interface CreatureDetailResponse {
  url: string;
  name: {
    rus: string;
    eng: string;
  };
  image: string;
  /** Кадр обложки; null — не настроен, картинка стоит по центру. */
  imageFrame?: ImageFrame | null;
  gallery?: Array<string>;
  source: SourceResponse;
  description: Array<string>;
  updatedAt: string;
  header: string;
  initiative: {
    label: string;
    value: string;
  };
  ac: string;
  cr: string;
  hit: CreatureHitResponse;
  speed: string;
  abilities: CreatureAbilitiesResponse;
  skills?: Array<Skill>;
  equipments?: string;
  inventory?: Array<CreatureInventoryItemResponse>;
  inventoryText?: string;
  vulnerability?: string;
  resistance?: string;
  immunity?: string;
  languages?: string;
  sense?: string;
  traits: Array<CreatureTraitResponse>;
  actions: Array<CreatureActionResponse>;
  reactions: Array<CreatureActionResponse>;
  bonusActions: Array<CreatureActionResponse>;
  legendary: {
    /**
     * Пустоту бэкенд не присылает вовсе: `LegendaryActionResponse` помечен
     * `@JsonInclude(NON_NULL)`, поэтому у существа без легендарных действий
     * ключа в ответе нет. Отсюда `?`, а не `| null`.
     */
    actions?: Array<CreatureActionResponse>;
    count: string;
    /** Тоже `NON_NULL`: у большинства существ описания нет и ключа нет. */
    description?: Array<string>;
  };
  /**
   * Мифические действия. У существ без них бэкенд присылает `null`, а в ответах,
   * закэшированных до появления поля, ключа нет вовсе.
   */
  mythic?: {
    /** См. `legendary.actions`: `CreatureMythicResponse` тоже `NON_NULL`. */
    description?: Array<string>;
    /** См. `legendary.actions`: `CreatureMythicResponse` тоже `NON_NULL`. */
    actions?: Array<CreatureActionResponse>;
  } | null;
  lair: {
    name: string;
    /** См. `legendary.actions`: `CreatureLairResponse` тоже `NON_NULL`. */
    description?: Array<string>;
    /** См. `legendary.actions`: `CreatureLairResponse` тоже `NON_NULL`. */
    effects?: Array<CreatureActionResponse>;
    /** См. `legendary.actions`: `CreatureLairResponse` тоже `NON_NULL`. */
    ending?: Array<string>;
  };
  section: CreatureSection;
}
export interface Skill {
  label: string;
  value: string;
}
export interface CreatureSection {
  name: {
    rus: string;
    eng: string;
  };
  subtitle: string;
  habitats: string;
  treasures: string;
  /**
   * Здесь именно `null`, а не пропуск ключа: `CreatureSectionResponse` —
   * единственный из трёх без `@JsonInclude(NON_NULL)`, поэтому пустое
   * описание приезжает значением.
   */
  description: Array<string> | null;
}

export interface CreatureAbilitiesResponse {
  str: CreatureAbilityResponse;
  dex: CreatureAbilityResponse;
  con: CreatureAbilityResponse;
  int: CreatureAbilityResponse;
  wis: CreatureAbilityResponse;
  chr: CreatureAbilityResponse;
}

export interface CreatureHitResponse {
  /** `null` у призванных существ: их хиты описаны в `text` (`avatar-of-death-dmg`). */
  hit: number | null;
  formula: string;
  /** Пояснение к хитам; у обычных существ приходит `null`. */
  text: string | null;
}

export interface CreatureAbilityResponse {
  /** Значение характеристики API отдаёт числом, в отличие от `mod` и `sav`. */
  value: number;
  mod: string;
  sav: string;
}

export interface CreatureTraitResponse {
  name: {
    rus: string;
    eng: string;
  };
  english: string;
  description: Array<string>;
}

export interface CreatureActionResponse {
  name: {
    rus: string;
    eng: string;
  };
  english: string;
  description: Array<string>;
}
