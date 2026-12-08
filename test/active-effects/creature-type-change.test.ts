import type { EffectChange, EffectChangeMode } from '~active-effects/model';

import { describe, expect, it } from 'vitest';

import {
  ACTIVE_EFFECT_LABELS,
  CREATURE_TYPE_CHANGE_KEY,
  CREATURE_TYPE_EXTRA_CHANGE_KEY,
  describeActiveEffect,
  describeEffectChange,
  describeEffectChangeValueError,
  EFFECT_MODIFIER_MENU,
  EFFECT_TARGET_KEY_SUGGESTIONS,
  getChangeValueOptions,
  isEffectModifierSubmenu,
  isMultiOptionValueKey,
  isOptionValueKey,
  normalizeActiveEffects,
  normalizeLoadedActiveEffects,
} from '~active-effects/model';

import { createEffect, createRawEffect, stripUndefinedKeys } from './fixtures';

/**
 * Строка модификатора «Тип существа» — выбор из справочника, как в системе
 * dnd5e-2024 (сценарий US42): `creatureType` / `creatureType.extra` — ключи со
 * списком вариантов, один выбор, проверка общая для ключей-списков, сводка
 * «Тип существа: нежить» без режима.
 */

/**
 * Справочник типов существ системы — `CREATURE_CATEGORIES` из
 * `src/engine/consts.ts` dnd5e-2024 0.12.20: порядок и подписи дословно.
 */
const SYSTEM_CREATURE_CATEGORIES = [
  { value: 'aberration', label: 'Аберрация' },
  { value: 'beast', label: 'Зверь' },
  { value: 'celestial', label: 'Небожитель' },
  { value: 'construct', label: 'Конструкт' },
  { value: 'dragon', label: 'Дракон' },
  { value: 'elemental', label: 'Элементаль' },
  { value: 'fey', label: 'Фея' },
  { value: 'fiend', label: 'Исчадие' },
  { value: 'giant', label: 'Великан' },
  { value: 'humanoid', label: 'Гуманоид' },
  { value: 'monstrosity', label: 'Чудовище' },
  { value: 'ooze', label: 'Слизь' },
  { value: 'plant', label: 'Растение' },
  { value: 'undead', label: 'Нежить' },
  { value: 'swarm', label: 'Рой' },
];

/** Ключи строк, чьё значение — тип существа. */
const CREATURE_TYPE_KEYS = [
  CREATURE_TYPE_CHANGE_KEY,
  CREATURE_TYPE_EXTRA_CHANGE_KEY,
];

/** Подпись ключа `creatureType.extra` в системе. */
const SYSTEM_EXTRA_KEY_LABEL = 'Тип существа: ещё один, в дополнение к своему';

/**
 * Строка модификатора с приоритетом по умолчанию.
 *
 * @param key ключ строки.
 * @param value значение.
 * @param mode режим строки.
 * @returns строка модификатора.
 */
function createChange(
  key: string,
  value: string,
  mode: EffectChangeMode = 'override',
): EffectChange {
  return { key, mode, value, priority: 20 };
}

/**
 * Эффект по кругу редактора: разбор ответа сервера и сохранение формой.
 *
 * @param rawEffect эффект, как его отдал сервер.
 * @returns данные эффекта после сохранения.
 */
function roundTripRawEffect(rawEffect: unknown): unknown {
  const [loadedEffect] = normalizeLoadedActiveEffects([rawEffect]);

  return loadedEffect
    ? stripUndefinedKeys(normalizeActiveEffects([loadedEffect], 'feature')[0])
    : undefined;
}

describe('тип существа: значение — выбор из справочника', () => {
  it.each(CREATURE_TYPE_KEYS)(
    '%s — ключ со списком, выбор один, варианты как в системе',
    (key) => {
      expect(isOptionValueKey(key)).toBe(true);
      expect(isMultiOptionValueKey(key)).toBe(false);
      expect(getChangeValueOptions(key)).toEqual(SYSTEM_CREATURE_CATEGORIES);
    },
  );

  it.each(CREATURE_TYPE_KEYS)(
    '%s: верный ключ проходит при любом режиме, неверный и пустой — ошибка',
    (key) => {
      for (const mode of ['override', 'add'] as const) {
        expect(
          describeEffectChangeValueError(createChange(key, 'undead', mode)),
        ).toBeUndefined();
      }

      // Подпись вместо ключа, неизвестный тип и пустое поле — «не из списка»
      for (const value of ['Нежить', 'zombie', '']) {
        expect(describeEffectChangeValueError(createChange(key, value))).toBe(
          ACTIVE_EFFECT_LABELS.changeWeaponOptionError,
        );
      }
    },
  );

  it('текст ошибки — общий для ключей-списков, как в системе', () => {
    expect(ACTIVE_EFFECT_LABELS.changeWeaponOptionError).toBe(
      'Выберите значение из списка',
    );
  });
});

describe('тип существа: сводка эффекта', () => {
  it('«Тип существа: нежить» — без режима и сырого ключа', () => {
    for (const mode of ['override', 'add'] as const) {
      expect(
        describeEffectChange(
          createChange(CREATURE_TYPE_CHANGE_KEY, 'undead', mode),
        ),
      ).toBe('Тип существа: нежить');
    }
  });

  it('второй тип — подписью ключа системы', () => {
    expect(
      EFFECT_TARGET_KEY_SUGGESTIONS.find(
        (suggestion) => suggestion.value === CREATURE_TYPE_EXTRA_CHANGE_KEY,
      )?.label,
    ).toBe(SYSTEM_EXTRA_KEY_LABEL);

    const extra = describeEffectChange(
      createChange(CREATURE_TYPE_EXTRA_CHANGE_KEY, 'fiend', 'add'),
    );

    expect(extra).toBe(`${SYSTEM_EXTRA_KEY_LABEL}: исчадие`);
    expect(extra).not.toMatch(/fiend|добавить/u);
  });

  it('сводка всего эффекта читает тип по-русски', () => {
    const summary = describeActiveEffect(
      createEffect({
        changes: [createChange(CREATURE_TYPE_CHANGE_KEY, 'undead', 'add')],
      }),
    );

    expect(summary).toContain('Тип существа: нежить');
    expect(summary).not.toContain('+undead');
  });
});

describe('тип существа: старые записи', () => {
  /** Эффект со строками обоих ключей, как его сохранил прежний редактор. */
  const STORED_EFFECT = createRawEffect({
    changes: [
      createChange(CREATURE_TYPE_CHANGE_KEY, 'undead', 'add'),
      createChange(CREATURE_TYPE_EXTRA_CHANGE_KEY, 'fiend', 'override'),
    ],
  });

  it('«открыл → сохранил» без правок даёт те же данные, режим не меняется', () => {
    expect(roundTripRawEffect(STORED_EFFECT)).toEqual(
      stripUndefinedKeys(STORED_EFFECT),
    );
  });

  it('неверное значение открывается, показывает ошибку и не затирается', () => {
    const brokenEffect = createRawEffect({
      changes: [createChange(CREATURE_TYPE_CHANGE_KEY, 'Нежить')],
    });

    const [loadedEffect] = normalizeLoadedActiveEffects([brokenEffect]);
    const [loadedChange] = loadedEffect?.changes ?? [];

    expect(loadedChange?.value).toBe('Нежить');

    expect(loadedChange && describeEffectChangeValueError(loadedChange)).toBe(
      ACTIVE_EFFECT_LABELS.changeWeaponOptionError,
    );

    expect(roundTripRawEffect(brokenEffect)).toEqual(
      stripUndefinedKeys(brokenEffect),
    );
  });

  it('пункты меню с типом существа: без готового значения, со значением — проходят проверку', () => {
    const presets = EFFECT_MODIFIER_MENU.flatMap((menuGroup) =>
      menuGroup.items.flatMap((menuItem) =>
        isEffectModifierSubmenu(menuItem) ? menuItem.options : [menuItem],
      ),
    ).filter((preset) => CREATURE_TYPE_KEYS.includes(preset.key));

    // Простой пункт ключа, как в системе, значения не несёт: тип автор
    // выбирает в списке сам
    expect(presets.map((preset) => preset.key)).toEqual(CREATURE_TYPE_KEYS);

    const presetsWithValue = presets.filter(
      (preset) => preset.value !== undefined,
    );

    for (const preset of presetsWithValue) {
      expect(
        describeEffectChangeValueError({
          key: preset.key,
          mode: preset.mode,
          value: preset.value ?? '',
        }),
        preset.label,
      ).toBeUndefined();
    }
  });
});
