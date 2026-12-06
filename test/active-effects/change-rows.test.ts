import type {
  EffectChange,
  EffectModifierMenuItem,
} from '~active-effects/model';

import { describe, expect, it } from 'vitest';

import {
  ABILITY_CHECK_KEY,
  ACTIVE_EFFECT_LABELS,
  applyEffectChangeModeChoice,
  DEFAULT_EFFECT_CHANGE_PRIORITY,
  describeChangeOptionValue,
  describeEffectChange,
  describeEffectChangeCondition,
  describeEffectChangeValueError,
  describeEffectChangeValueHint,
  describeEffectScenario,
  EFFECT_CHANGE_MODE_OPTIONS,
  EFFECT_CONDITION_EXPR_SUGGESTIONS,
  EFFECT_FLAG_LABELS,
  EFFECT_FLAG_MENU,
  EFFECT_MODIFIER_MENU,
  EFFECT_TARGET_KEY_SUGGESTIONS,
  getChangeValueOptions,
  getEffectChangeModeChoice,
  getEffectChangeShownValue,
  getWeaponOverrideValueOptions,
  isEffectModifierSubmenu,
  isMultiOptionValueKey,
  isRollDiceEffectChange,
  isRollTimeDiceKey,
  joinWeaponOverrideList,
  listInertEffectFields,
  negateEffectFormula,
  normalizeActiveEffects,
  readEffectAreaTrigger,
  resolveEffectFormLayout,
  SNEAK_ATTACK_SAVE_DOUBLE_KEY,
  splitWeaponOverrideList,
  SUBTRACT_MODE_CHOICE,
  toStoredEffectChangeValue,
  upgradeEffectDraft,
  validateChangeOptionValue,
} from '~active-effects/model';

import {
  CONSTITUTION_SAVE,
  createEffect,
  POISON_DAMAGE,
  SHILLELAGH_DICE,
  SHILLELAGH_WEAPONS,
} from './fixtures';

/** Подпись раздела проверок в меню «Готовые». */
const CHECKS_GROUP_LABEL = 'Проверки и навыки';

/** Подпись раздела замен свойств оружия в меню «Готовые». */
const WEAPON_GROUP_LABEL = 'Оружие: замены';

/** Готовых строк «Дубинки» в разделе замен оружия. */
const SHILLELAGH_PRESET_COUNT = 3;

/** Готовых строк безоружного удара этапа 3 — следом за «Дубинкой». */
const UNARMED_PRESET_COUNT = 4;

/** Подпись раздела «Основное» в меню «Готовые». */
const CORE_GROUP_LABEL = 'Основное';

/** Условие «Оружие: безоружный удар». */
const UNARMED_STRIKE_WEAPON = 'weapon.baseType === "unarmed-strike"';

/** Условие «Боевых искусств»: безоружный удар без доспеха и без щита. */
const MARTIAL_ARTS_WEAPON =
  'weapon.baseType === "unarmed-strike" && self.armor === "none" && self.armor === "noShield"';

/**
 * Готовые строки с условием из раздела замен оружия.
 *
 * @returns пункты меню «Готовые» с условием.
 */
function listWeaponConditionPresets(): EffectModifierMenuItem[] {
  const weaponGroup = EFFECT_MODIFIER_MENU.find(
    (group) => group.label === WEAPON_GROUP_LABEL,
  );

  return (weaponGroup?.items ?? []).filter(
    (menuItem) =>
      !isEffectModifierSubmenu(menuItem) && menuItem.condition !== undefined,
  );
}

describe('режим «Вычесть» — только в форме', () => {
  it('смена знака затрагивает только сложение верхнего уровня', () => {
    const cases = [
      ['1к4', '-1к4'],
      ['-1к4', '1к4'],
      ['1к4+2', '-1к4-2'],
      ['1к4 - @prof', '-1к4 + @prof'],
      ['2*-1', '-2*-1'],
      ['max(1, @mod.str - 1)', '-max(1, @mod.str - 1)'],
      ['@prof', '-@prof'],
    ] as const;

    for (const [formula, negated] of cases) {
      expect(negateEffectFormula(formula), formula).toBe(negated);
      expect(negateEffectFormula(negated), negated).toBe(formula);
    }

    // Недописанная формула не прыгает, пока её набирают
    expect(negateEffectFormula(negateEffectFormula('1к4+'))).toBe('1к4+');
  });

  it('«Добавить» с минусом показывается как «Вычесть» без минуса', () => {
    const subtractChange = { mode: 'add', value: '-1к4' } as const;

    expect(getEffectChangeModeChoice(subtractChange)).toBe(
      SUBTRACT_MODE_CHOICE,
    );

    expect(getEffectChangeShownValue(subtractChange)).toBe('1к4');

    // Минус у другого режима — просто значение
    const overrideChange = { mode: 'override', value: '-2' } as const;

    expect(getEffectChangeModeChoice(overrideChange)).toBe('override');
    expect(getEffectChangeShownValue(overrideChange)).toBe('-2');
  });

  it('смена режима сохраняет число, которое видел автор; в данных — `add`', () => {
    const addChange = { mode: 'add', value: '1к4+2' } as const;

    const subtractChange = applyEffectChangeModeChoice(
      addChange,
      SUBTRACT_MODE_CHOICE,
    );

    expect(subtractChange).toEqual({ mode: 'add', value: '-1к4-2' });

    expect(applyEffectChangeModeChoice(subtractChange, 'add')).toEqual(
      addChange,
    );

    expect(applyEffectChangeModeChoice(subtractChange, 'multiply')).toEqual({
      mode: 'multiply',
      value: '1к4+2',
    });
  });

  it('поле «Вычесть» пишется с минусом и не теряет режим, пока пустое', () => {
    const subtractChange = { mode: 'add', value: '-1к4' } as const;

    expect(toStoredEffectChangeValue(subtractChange, '2')).toBe('-2');

    const emptiedChange = {
      mode: 'add',
      value: toStoredEffectChangeValue(subtractChange, ''),
    } as const;

    expect(getEffectChangeModeChoice(emptiedChange)).toBe(SUBTRACT_MODE_CHOICE);
    expect(getEffectChangeShownValue(emptiedChange)).toBe('');
  });

  it('«Вычесть» стоит в выборе режима, а сводка читает минус кости', () => {
    expect(EFFECT_CHANGE_MODE_OPTIONS.map((option) => option.value)).toContain(
      SUBTRACT_MODE_CHOICE,
    );

    expect(
      describeEffectChange({
        key: 'skill.perception',
        mode: 'add',
        value: '-1к4',
        priority: 20,
      }),
    ).toContain('−1к4');
  });
});

describe('кость в значении строки', () => {
  it('катается у атак, спасбросков, проверок, навыков и урона', () => {
    for (const changeKey of [
      'attack.melee',
      'save.dexterity',
      'save.concentration',
      'skill.perception',
      ABILITY_CHECK_KEY,
      'deathSave',
      'attacksAgainst',
      'damage.all',
    ]) {
      expect(isRollTimeDiceKey(changeKey), changeKey).toBe(true);
    }
  });

  it('у Класса доспеха, скорости и инициативы её никто не бросит', () => {
    for (const changeKey of ['armorClass', 'movement.walk', 'initiative']) {
      expect(isRollTimeDiceKey(changeKey), changeKey).toBe(false);
    }
  });

  it('кость у ключа без броска и в режиме не «Добавить» — ошибка', () => {
    expect(
      describeEffectChangeValueError({
        key: 'armorClass',
        mode: 'add',
        value: '1к4',
      }),
    ).toBe(ACTIVE_EFFECT_LABELS.changeDiceNotRolledError);

    expect(
      describeEffectChangeValueError({
        key: 'attack.melee',
        mode: 'override',
        value: '1к4',
      }),
    ).toBe(ACTIVE_EFFECT_LABELS.changeDiceModeError);

    // «Вычесть» в данных — `add` с минусом: кость в нём законна
    const subtractDice = {
      key: 'skill.perception',
      mode: 'add',
      value: '-1к4',
    } as const;

    expect(describeEffectChangeValueError(subtractDice)).toBeUndefined();
    expect(isRollDiceEffectChange(subtractDice)).toBe(true);

    // У урона кость — часть урона, а не кость к броску
    expect(
      isRollDiceEffectChange({ key: 'damage.all', mode: 'add', value: '1к6' }),
    ).toBe(false);

    expect(
      describeEffectChangeValueError({
        key: 'armorClass',
        mode: 'add',
        value: '',
      }),
    ).toBe(ACTIVE_EFFECT_LABELS.changeValueRequired);
  });

  it('в меню «Готовые» у каждой проверки — число, кость и бонус мастерства', () => {
    const checksGroup = EFFECT_MODIFIER_MENU.find(
      (group) => group.label === CHECKS_GROUP_LABEL,
    );

    const submenus = (checksGroup?.items ?? []).filter(isEffectModifierSubmenu);

    // «Все проверки» первыми, дальше навыки по алфавиту
    expect(submenus[0]?.key).toBe(ABILITY_CHECK_KEY);

    const skillLabels = submenus.slice(1).map((submenu) => submenu.label);

    expect(skillLabels).toEqual(
      [...skillLabels].sort((left, right) => left.localeCompare(right, 'ru')),
    );

    expect(
      submenus.find((submenu) => submenu.key === 'skill.perception')?.options,
    ).toEqual([
      { key: 'skill.perception', label: 'Число', mode: 'add', value: '1' },
      {
        key: 'skill.perception',
        label: 'Кость к броску',
        mode: 'add',
        value: '1к4',
      },
      {
        key: 'skill.perception',
        label: 'Бонус мастерства',
        mode: 'add',
        value: '@prof',
      },
    ]);
  });
});

describe('старая зона «пока внутри» со спасброском', () => {
  const staySaveZone = createEffect({
    effectTarget: 'zone',
    applySave: CONSTITUTION_SAVE,
  });

  it('открывается и сохраняется «при входе»', () => {
    const upgradedEffect = upgradeEffectDraft(staySaveZone, 'spell');

    expect(readEffectAreaTrigger(upgradedEffect)).toBe('enter');

    expect(
      listInertEffectFields(
        upgradedEffect,
        resolveEffectFormLayout('spell', upgradedEffect),
      ),
    ).not.toContain('applySave');

    const [savedEffect] = normalizeActiveEffects([staySaveZone], 'spell');

    expect(savedEffect?.areaTrigger).toBe('enter');
  });

  it('без спасброска и не у зоны остаётся как есть', () => {
    const plainZone = createEffect({ effectTarget: 'zone' });

    expect(upgradeEffectDraft(plainZone, 'spell')).toBe(plainZone);

    const targetEffect = createEffect({
      effectTarget: 'target',
      applySave: CONSTITUTION_SAVE,
    });

    expect(upgradeEffectDraft(targetEffect, 'spell')).toBe(targetEffect);
  });
});

describe('сводка не обещает неработающее', () => {
  it('срабатывание не для этого места в сводку не попадает', () => {
    const workingTrigger = {
      id: 'trigger_turn',
      event: 'turnStart',
      actions: [{ type: 'damage', parts: POISON_DAMAGE }],
    } as const;

    const withWorkingTrigger = createEffect({
      effectTarget: 'zone',
      triggers: [workingTrigger],
    });

    const withInertTrigger = createEffect({
      effectTarget: 'zone',
      triggers: [
        workingTrigger,
        {
          id: 'trigger_attack',
          event: 'attackRoll',
          actions: [{ type: 'removeSelf' }],
        },
      ],
    });

    expect(describeEffectScenario(withInertTrigger, 'spell')).toBe(
      describeEffectScenario(withWorkingTrigger, 'spell'),
    );
  });
});

describe('замены свойств оружия («Дубинка»)', () => {
  /**
   * Строка замены в режиме «Заменить» с условием «Дубинки».
   *
   * @param key ключ замены.
   * @param changeValue значение.
   * @returns строка модификатора.
   */
  function createOverrideChange(
    key: string,
    changeValue: string,
  ): EffectChange {
    return {
      key,
      mode: 'override',
      value: changeValue,
      condition: SHILLELAGH_WEAPONS,
      priority: DEFAULT_EFFECT_CHANGE_PRIORITY,
    };
  }

  it('значения из своего списка без ошибки, чужие — с ошибкой списка', () => {
    for (const [changeKey, changeValue] of [
      ['weapon.attackAbility', 'spell'],
      ['weapon.attackAbility', 'wisdom'],
      ['weapon.damageType', 'force'],
    ] as const) {
      expect(
        describeEffectChangeValueError(
          createOverrideChange(changeKey, changeValue),
        ),
        `${changeKey}: ${changeValue}`,
      ).toBeUndefined();
    }

    for (const [changeKey, changeValue] of [
      ['weapon.attackAbility', 'force'],
      ['weapon.attackAbility', '@mod.wis'],
      ['weapon.damageType', 'spell'],
      ['weapon.damageType', 'wisdom'],
    ] as const) {
      expect(
        describeEffectChangeValueError(
          createOverrideChange(changeKey, changeValue),
        ),
        `${changeKey}: ${changeValue}`,
      ).toBe(ACTIVE_EFFECT_LABELS.changeWeaponOptionError);
    }
  });

  it('кость урона: любая кость, в том числе грань выражением; число — ошибка', () => {
    for (const diceValue of ['1к8', '2d6', SHILLELAGH_DICE]) {
      expect(
        describeEffectChangeValueError(
          createOverrideChange('weapon.damageDice', diceValue),
        ),
        diceValue,
      ).toBeUndefined();
    }

    expect(
      describeEffectChangeValueError(
        createOverrideChange('weapon.damageDice', '8'),
      ),
    ).toBe(ACTIVE_EFFECT_LABELS.changeWeaponDiceError);
  });

  it('список характеристик начинается с заклинательной, у кости списка нет', () => {
    expect(getWeaponOverrideValueOptions('weapon.attackAbility')?.[0]).toEqual({
      value: 'spell',
      label: 'Заклинательная характеристика',
    });

    expect(getWeaponOverrideValueOptions('weapon.damageType')).toContainEqual({
      value: 'force',
      label: 'Силовое поле',
    });

    expect(getWeaponOverrideValueOptions('weapon.damageDice')).toBeUndefined();
    expect(getWeaponOverrideValueOptions('armorClass')).toBeUndefined();
  });

  it('сводка читает значение и условие словами', () => {
    expect(
      describeEffectChange(
        createOverrideChange('weapon.attackAbility', 'spell'),
      ),
    ).toBe(
      'Оружие: характеристика атаки заменить: Заклинательная характеристика '
        + '(только: Оружие: дубинка или боевой посох (Дубинка))',
    );

    expect(
      describeEffectChangeValueHint(
        createOverrideChange('weapon.damageType', 'force'),
      ),
    ).toBe('заменить: Силовое поле');

    const diceHint = describeEffectChangeValueHint(
      createOverrideChange('weapon.damageDice', SHILLELAGH_DICE),
    );

    expect(diceHint).not.toContain('@');
    expect(diceHint).toContain('уровень');
  });

  it('раздел «Оружие: замены» начинается с трёх готовых строк «Дубинки»', () => {
    const weaponGroup = EFFECT_MODIFIER_MENU.find(
      (group) => group.label === WEAPON_GROUP_LABEL,
    );

    const presets = (weaponGroup?.items ?? []).filter(
      (menuItem) =>
        !isEffectModifierSubmenu(menuItem) && menuItem.condition !== undefined,
    );

    expect(presets.slice(0, SHILLELAGH_PRESET_COUNT)).toEqual([
      {
        key: 'weapon.damageDice',
        label: 'Дубинка: кость к8 → 2к6 по уровню',
        mode: 'override',
        value: SHILLELAGH_DICE,
        condition: SHILLELAGH_WEAPONS,
      },
      {
        key: 'weapon.attackAbility',
        label: 'Дубинка: заклинательная характеристика',
        mode: 'override',
        value: 'spell',
        condition: SHILLELAGH_WEAPONS,
      },
      {
        key: 'weapon.damageType',
        label: 'Дубинка: силовой урон',
        mode: 'override',
        value: 'force',
        condition: SHILLELAGH_WEAPONS,
      },
    ]);

    // Простые пункты раздела — «Заменить» со значением по смыслу, а не единица
    const plainItems = (weaponGroup?.items ?? []).filter(
      (menuItem) =>
        !isEffectModifierSubmenu(menuItem) && menuItem.condition === undefined,
    );

    expect(plainItems).toEqual([
      expect.objectContaining({
        key: 'weapon.damageDice',
        mode: 'override',
        value: '1к8',
      }),
      expect.objectContaining({
        key: 'weapon.attackAbility',
        mode: 'override',
        value: 'spell',
      }),
      expect.objectContaining({
        key: 'weapon.damageType',
        mode: 'override',
        value: 'force',
      }),
    ]);
  });

  it('«открыл и сохранил» не трогает слова вместо формулы', () => {
    const changes = [
      createOverrideChange('weapon.damageDice', SHILLELAGH_DICE),
      createOverrideChange('weapon.attackAbility', 'spell'),
      createOverrideChange('weapon.damageType', 'force'),
    ];

    const [savedEffect] = normalizeActiveEffects(
      [createEffect({ effectTarget: 'self', changes })],
      'spell',
    );

    expect(savedEffect?.changes).toEqual(changes);
  });
});

describe('безоружный удар', () => {
  /**
   * Строка замены свойства безоружного удара.
   *
   * @param key ключ замены.
   * @param changeValue значение.
   * @param mode режим строки.
   * @returns строка модификатора.
   */
  function createUnarmedChange(
    key: string,
    changeValue: string,
    mode: EffectChange['mode'] = 'override',
  ): EffectChange {
    return {
      key,
      mode,
      value: changeValue,
      condition: UNARMED_STRIKE_WEAPON,
      priority: DEFAULT_EFFECT_CHANGE_PRIORITY,
    };
  }

  it('список через запятую режется, обрезается и пишется через «, »', () => {
    expect(
      splitWeaponOverrideList(' strength,dexterity , strength,, '),
    ).toEqual(['strength', 'dexterity']);

    expect(splitWeaponOverrideList('force')).toEqual(['force']);
    expect(splitWeaponOverrideList('')).toEqual([]);

    expect(joinWeaponOverrideList(['strength', 'dexterity'])).toBe(
      'strength, dexterity',
    );

    expect(joinWeaponOverrideList(['wisdom'])).toBe('wisdom');
  });

  it('несколько пунктов — только у характеристики и типа урона оружия', () => {
    expect(isMultiOptionValueKey('weapon.attackAbility')).toBe(true);
    expect(isMultiOptionValueKey('weapon.damageType')).toBe(true);
    expect(isMultiOptionValueKey('weapon.damageDice')).toBe(false);
    expect(isMultiOptionValueKey('spell.damageType')).toBe(false);
    expect(isMultiOptionValueKey(SNEAK_ATTACK_SAVE_DOUBLE_KEY)).toBe(false);
  });

  it('списки из своих пунктов без ошибки, чужой пункт и пустой список — с ошибкой', () => {
    for (const [changeKey, changeValue] of [
      ['weapon.attackAbility', 'strength, dexterity'],
      ['weapon.attackAbility', 'spell, wisdom'],
      ['weapon.damageType', 'force, weapon'],
    ] as const) {
      expect(
        describeEffectChangeValueError(
          createUnarmedChange(changeKey, changeValue),
        ),
        `${changeKey}: ${changeValue}`,
      ).toBeUndefined();
    }

    for (const [changeKey, changeValue] of [
      ['weapon.attackAbility', 'strength, luck'],
      ['weapon.attackAbility', 'weapon'],
      ['weapon.attackAbility', ', '],
    ] as const) {
      expect(
        describeEffectChangeValueError(
          createUnarmedChange(changeKey, changeValue),
        ),
        `${changeKey}: ${changeValue}`,
      ).toBe(ACTIVE_EFFECT_LABELS.changeWeaponOptionError);
    }

    // Совсем пустое поле строка ловит раньше — «без значения»; сам список
    // пустым тоже не принимает
    expect(validateChangeOptionValue('weapon.damageType', '')).toBe(
      ACTIVE_EFFECT_LABELS.changeWeaponOptionError,
    );
  });

  it('«Свой тип оружия» — последним у типа урона оружия, у заклинаний его нет', () => {
    expect(getWeaponOverrideValueOptions('weapon.damageType')?.at(-1)).toEqual({
      value: 'weapon',
      label: 'Свой тип оружия',
    });

    expect(
      getChangeValueOptions('spell.damageType')?.map(
        (valueOption) => valueOption.value,
      ),
    ).not.toContain('weapon');
  });

  it('подписи списков: «лучшая из» и «на выбор», незнакомый пункт — без подписи', () => {
    expect(
      describeChangeOptionValue('weapon.attackAbility', 'strength, dexterity'),
    ).toBe('лучшая из: Сила, Ловкость');

    expect(
      describeChangeOptionValue('weapon.damageType', 'force, weapon'),
    ).toBe('на выбор: Силовое поле, Свой тип оружия');

    expect(describeChangeOptionValue('weapon.attackAbility', 'wisdom')).toBe(
      'Мудрость',
    );

    expect(
      describeChangeOptionValue('weapon.attackAbility', 'strength, luck'),
    ).toBeUndefined();

    expect(
      describeEffectChangeValueHint(
        createUnarmedChange('weapon.attackAbility', 'strength, dexterity'),
      ),
    ).toBe('заменить: лучшая из: Сила, Ловкость');
  });

  it('кость «Повысить до» читается словом режима, а не прибавкой', () => {
    const summary = describeEffectChange(
      createUnarmedChange('weapon.damageDice', '1к4', 'upgrade'),
    );

    expect(summary).toContain('повысить до 1к4');
    expect(summary).not.toContain('+');
  });

  it('четыре новых условия подписаны словами, условие «Боевых искусств» — по частям', () => {
    const conditionLabels = new Map(
      EFFECT_CONDITION_EXPR_SUGGESTIONS.map((suggestion) => [
        suggestion.value,
        suggestion.label,
      ]),
    );

    expect(conditionLabels.get('attack.unarmed === true')).toBe(
      'Атака: безоружный удар',
    );

    expect(conditionLabels.get('attack.unarmed === false')).toBe(
      'Атака: не безоружный удар',
    );

    expect(conditionLabels.get(UNARMED_STRIKE_WEAPON)).toBe(
      'Оружие: безоружный удар',
    );

    expect(conditionLabels.get(MARTIAL_ARTS_WEAPON)).toBe(
      'Оружие: безоружный удар без доспеха и без щита (Боевые искусства)',
    );

    expect(describeEffectChangeCondition(MARTIAL_ARTS_WEAPON)).toBe(
      'Оружие: безоружный удар и Носитель: без доспеха и Носитель: без щита',
    );

    expect(describeEffectChangeCondition('attack.unarmed === false')).toBe(
      'Атака: не безоружный удар',
    );
  });

  it('флаг удара бонусным действием подписан и есть в меню флагов', () => {
    const flagLabel =
      'Безоружный удар бонусным действием в свой ход (Боевые искусства)';

    expect(EFFECT_FLAG_LABELS['unarmed.bonusAction']).toBe(flagLabel);

    const menuFlagKeys = EFFECT_FLAG_MENU.flatMap((group) => [
      ...group.items,
      ...(group.groups ?? []).flatMap((subgroup) => subgroup.items),
    ]).map((flagItem) => flagItem.key);

    expect(menuFlagKeys).toContain('unarmed.bonusAction');
  });

  it('четыре заготовки безоружного удара — после «Дубинки», как в системе', () => {
    expect(
      listWeaponConditionPresets().slice(
        SHILLELAGH_PRESET_COUNT,
        SHILLELAGH_PRESET_COUNT + UNARMED_PRESET_COUNT,
      ),
    ).toEqual([
      {
        key: 'weapon.damageDice',
        label:
          'Безоружный удар: кость Боевых искусств к6 → к12 по уровню монаха',
        mode: 'upgrade',
        value: '1к(6 + 2 * steps(@classLevel, 5, 11, 17))',
        condition: MARTIAL_ARTS_WEAPON,
      },
      {
        key: 'weapon.damageDice',
        label: 'Безоружный удар: кость не меньше к4 (Драчун в таверне)',
        mode: 'upgrade',
        value: '1к4',
        condition: UNARMED_STRIKE_WEAPON,
      },
      {
        key: 'weapon.attackAbility',
        label: 'Безоружный удар: лучшая из Силы и Ловкости',
        mode: 'override',
        value: 'strength, dexterity',
        condition: MARTIAL_ARTS_WEAPON,
      },
      {
        key: 'weapon.damageType',
        label:
          'Безоружный удар: силовой урон или свой — на выбор (Усиленные удары)',
        mode: 'override',
        value: 'force, weapon',
        condition: UNARMED_STRIKE_WEAPON,
      },
    ]);
  });
});

describe('безоружный удар, этапы 5–6', () => {
  /** Условие листа «без доспеха и без щита». */
  const noArmorNoShield = 'self.armor === "none" && self.armor === "noShield"';

  /** Оружие монаха: простое рукопашное. */
  const monkSimpleWeapon =
    'weapon.category === "simple" && weapon.rangeType === "melee"';

  /** Оружие монаха: воинское рукопашное лёгкое. */
  const monkMartialLightWeapon =
    'weapon.category === "martial" && weapon.rangeType === "melee" && weapon.property === "light"';

  /** Стиль «Безоружный бой»: кулак, в руках нет оружия и щита. */
  const freeHandsUnarmed = `${UNARMED_STRIKE_WEAPON} && self.weapon === "none" && self.armor === "noShield"`;

  /** Кость «Боевых искусств». */
  const martialArtsDice = '1к(6 + 2 * steps(@classLevel, 5, 11, 17))';

  it('три новых ключа — в библиотеке «что меняется» с подписями системы', () => {
    const keyLabels = new Map(
      EFFECT_TARGET_KEY_SUGGESTIONS.map((suggestion) => [
        suggestion.value,
        suggestion.label,
      ]),
    );

    expect(keyLabels.get('damageDice.reroll')).toBe(
      'Кости урона оружия: переброс до числа (один раз)',
    );

    expect(keyLabels.get('damageDice.minDie')).toBe(
      'Кости урона оружия: наименьшее значение',
    );

    expect(keyLabels.get('unarmed.freeStrikes')).toBe(
      'Безоружный удар: запас бесплатных ударов (Шквал ударов)',
    );

    // Порядок системы: сразу за заменами оружия, перед типом урона заклинаний
    const keyOrder = EFFECT_TARGET_KEY_SUGGESTIONS.map(
      (suggestion) => suggestion.value,
    );

    const weaponDamageTypeIndex = keyOrder.indexOf('weapon.damageType');

    expect(
      keyOrder.slice(weaponDamageTypeIndex + 1, weaponDamageTypeIndex + 5),
    ).toEqual([
      'damageDice.reroll',
      'damageDice.minDie',
      'unarmed.freeStrikes',
      'spell.damageType',
    ]);
  });

  it('значения новых строк — числа и формулы, без ошибки', () => {
    for (const [changeKey, changeValue] of [
      ['damageDice.reroll', '1'],
      ['damageDice.minDie', '3'],
      ['unarmed.freeStrikes', '2 + steps(@classLevel, 10)'],
    ] as const) {
      expect(
        describeEffectChangeValueError({
          key: changeKey,
          mode: 'add',
          value: changeValue,
        }),
        changeKey,
      ).toBeUndefined();
    }
  });

  it('одиннадцать новых условий — в библиотеке с подписями системы', () => {
    const conditionLabels = new Map(
      EFFECT_CONDITION_EXPR_SUGGESTIONS.map((suggestion) => [
        suggestion.value,
        suggestion.label,
      ]),
    );

    for (const [condition, conditionLabel] of [
      ['attack.flurry === true', 'Атака: удар из запаса (Шквал ударов)'],
      ['weapon.category === "simple"', 'Оружие: простое'],
      ['weapon.category === "martial"', 'Оружие: воинское'],
      ['weapon.rangeType === "melee"', 'Оружие: рукопашное'],
      ['weapon.property === "light"', 'Оружие: лёгкое'],
      [monkSimpleWeapon, 'Оружие монаха: простое рукопашное'],
      [monkMartialLightWeapon, 'Оружие монаха: воинское рукопашное лёгкое'],
      [
        freeHandsUnarmed,
        'Оружие: безоружный удар, в руках нет оружия и щита (Безоружный бой)',
      ],
      ['self.weapon === "none"', 'Носитель: без оружия в руках'],
      ['self.weapon === "any"', 'Носитель: с оружием в руках'],
      ['target.grappledBySelf', 'Цель схвачена мной (Борец)'],
    ] as const) {
      expect(conditionLabels.get(condition), condition).toBe(conditionLabel);
    }

    // Составные условия читаются частями, как у системы
    expect(describeEffectChangeCondition(monkSimpleWeapon)).toBe(
      'Оружие: простое и Оружие: рукопашное',
    );

    expect(
      describeEffectChangeCondition(
        `${monkSimpleWeapon} && ${noArmorNoShield}`,
      ),
    ).toBe(
      'Оружие: простое и Оружие: рукопашное и Носитель: без доспеха и Носитель: без щита',
    );
  });

  it('порядок новых условий броска — как в библиотеке системы', () => {
    const rollConditions = EFFECT_CONDITION_EXPR_SUGGESTIONS.filter(
      (suggestion) => suggestion.section === 'Бросок и атака',
    ).map((suggestion) => suggestion.value);

    const firstIndex = rollConditions.indexOf('attack.unarmed === true');

    expect(rollConditions.slice(firstIndex)).toEqual([
      'attack.unarmed === true',
      'attack.unarmed === false',
      'attack.flurry === true',
      'weapon.category === "simple"',
      'weapon.category === "martial"',
      'weapon.rangeType === "melee"',
      'weapon.property === "light"',
      monkSimpleWeapon,
      monkMartialLightWeapon,
      SHILLELAGH_WEAPONS,
      UNARMED_STRIKE_WEAPON,
      freeHandsUnarmed,
      MARTIAL_ARTS_WEAPON,
    ]);
  });

  it('заготовки оружия монаха и стиля «Безоружный бой» — после безоружного удара', () => {
    expect(
      listWeaponConditionPresets().slice(
        SHILLELAGH_PRESET_COUNT + UNARMED_PRESET_COUNT,
      ),
    ).toEqual([
      {
        key: 'weapon.damageDice',
        label: 'Оружие монаха (простое): кость Боевых искусств',
        mode: 'upgrade',
        value: martialArtsDice,
        condition: `${monkSimpleWeapon} && ${noArmorNoShield}`,
      },
      {
        key: 'weapon.attackAbility',
        label: 'Оружие монаха (простое): лучшая из Силы и Ловкости',
        mode: 'override',
        value: 'strength, dexterity',
        condition: `${monkSimpleWeapon} && ${noArmorNoShield}`,
      },
      {
        key: 'weapon.damageDice',
        label: 'Оружие монаха (воинское лёгкое): кость Боевых искусств',
        mode: 'upgrade',
        value: martialArtsDice,
        condition: `${monkMartialLightWeapon} && ${noArmorNoShield}`,
      },
      {
        key: 'weapon.attackAbility',
        label: 'Оружие монаха (воинское лёгкое): лучшая из Силы и Ловкости',
        mode: 'override',
        value: 'strength, dexterity',
        condition: `${monkMartialLightWeapon} && ${noArmorNoShield}`,
      },
      {
        key: 'weapon.damageDice',
        label: 'Безоружный бой: кость к6',
        mode: 'upgrade',
        value: '1к6',
        condition: UNARMED_STRIKE_WEAPON,
      },
      {
        key: 'weapon.damageDice',
        label: 'Безоружный бой: кость к8, если в руках нет оружия и щита',
        mode: 'upgrade',
        value: '1к8',
        condition: freeHandsUnarmed,
      },
    ]);
  });

  it('заготовки переброса, наименьшей кости и Шквала ударов — в «Основном»', () => {
    const coreGroup = EFFECT_MODIFIER_MENU.find(
      (group) => group.label === CORE_GROUP_LABEL,
    );

    const corePresets = (coreGroup?.items ?? []).filter(
      (menuItem) =>
        !isEffectModifierSubmenu(menuItem)
        && [
          'damageDice.reroll',
          'damageDice.minDie',
          'unarmed.freeStrikes',
        ].includes(menuItem.key)
        && menuItem.value !== undefined,
    );

    expect(corePresets).toEqual([
      {
        key: 'damageDice.reroll',
        label:
          'Безоружный удар: переброс единиц на костях урона (Драчун в таверне)',
        mode: 'add',
        value: '1',
        condition: 'attack.unarmed === true',
      },
      {
        key: 'damageDice.minDie',
        label: 'Кости урона оружия: 1 и 2 считаются за 3',
        mode: 'add',
        value: '3',
      },
      {
        key: 'unarmed.freeStrikes',
        label: 'Шквал ударов: 2 бесплатных удара, 3 с 10-го уровня монаха',
        mode: 'add',
        value: '2 + steps(@classLevel, 10)',
      },
    ]);
  });
});
