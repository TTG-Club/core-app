import type { Character } from '~character-sheet/model';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as vue from 'vue';

import { useLevelUpWizard } from '~character-sheet/composables/useLevelUpWizard';
import {
  DEFAULT_CHARACTER,
  FEATS_SELECT_PATH,
  withFeatModifiers,
} from '~character-sheet/model';

const CLASS_URL = 'fighter-phb';
const FEAT_URL = 'resilient-phb';
const CONSTITUTION_LABEL = 'Телосложение';

/** Опыта персонажу тест не добавляет: проверяются только дары черты. */
const EXPERIENCE = 0;

/** Лист, с которым работает мастер: подменённый `useCharacterSheet` отдаёт его. */
const sheet = vi.hoisted(() => ({ character: { value: {} as unknown } }));

vi.mock('~dice-roller/composables', () => ({
  useDiceRoller: () => ({ rollValue: () => 1 }),
}));

vi.mock('~character-sheet/composables/useCharacterSheet', () => ({
  useCharacterSheet: () => sheet,
}));

vi.mock('~character-sheet/composables/useCatalogSourceQuery', () => ({
  useLazyCatalogSourceQuery: () => ({
    selectedSourceIds: { value: null },
    load: () => Promise.resolve(),
  }),
}));

vi.mock('~character-sheet/composables/useToolCatalog', () => ({
  useToolCatalog: () => ({
    getToolNamesForGroups: () => [],
    catalogItems: { value: [] },
    load: () => Promise.resolve(),
  }),
}));

/** «Устойчивый», как его отдаёт справочник. */
const RESILIENT_RESPONSE = {
  url: FEAT_URL,
  name: { rus: 'Устойчивый' },
  category: 'GENERAL',
  description: [],
  abilities: null,
  abilityScoreIncreaseOptions: 1,
  mechanics: {
    abilityBonuses: [
      { bonus: 1, upto: 20, count: 1, fromChoiceKey: 'saving-throw' },
    ],
    choices: [
      {
        key: 'saving-throw',
        type: 'SAVING_THROW',
        label: 'Спасбросок',
        count: 1,
        onlyIfNotProficient: true,
      },
    ],
  },
};

/** Класс, дающий на 4 уровне повышение характеристик. */
const CLASS_RESPONSE = {
  url: CLASS_URL,
  name: { rus: 'Воин' },
  hitDice: { label: 'к10', maxValue: 10 },
  features: [
    {
      key: 'ability-score-improvement',
      level: 4,
      name: 'Улучшение характеристик',
      description: [],
      abilityImprovement: true,
    },
  ],
};

/**
 * Ответ справочника на запрос мастера.
 *
 * @param path путь запроса.
 * @returns ответ бэкенда.
 */
function respond(path: string): Promise<unknown> {
  if (path === FEATS_SELECT_PATH) {
    return Promise.resolve([RESILIENT_RESPONSE]);
  }

  return Promise.resolve(
    path.includes(FEAT_URL) ? RESILIENT_RESPONSE : CLASS_RESPONSE,
  );
}

/**
 * Воин 3 уровня со владением спасброском Силы.
 *
 * @returns лист персонажа.
 */
function createFighter(): Character {
  const character = structuredClone(DEFAULT_CHARACTER);

  return {
    ...character,
    level: 3,
    abilities: { ...character.abilities, constitution: 14 },
    savingThrows: character.savingThrows.map((savingThrow) => ({
      ...savingThrow,
      proficient: savingThrow.key === 'strength',
    })),
    characterClass: {
      url: CLASS_URL,
      name: 'Воин',
      level: 3,
      subclassUrl: 'champion-phb',
      subclassName: 'Чемпион',
      casterType: null,
      hitDie: 10,
      spellcastingAbility: null,
      preparedSpells: [],
      preparedCantrips: [],
    },
  };
}

/**
 * Мастер на шаге повышения характеристик, где вместо прибавок взят «Устойчивый».
 *
 * @returns мастер и идентификатор выбора черты.
 */
async function openWizardWithResilient() {
  const wizard = useLevelUpWizard('sheet');

  await wizard.prepare([{ classUrl: CLASS_URL, from: 3, to: 4 }]);

  await vi.waitFor(() => expect(wizard.isFeatsLoading.value).toBe(false));

  const row = wizard.steps.value[0]?.features.find(
    (feature) => feature.featChoices.length > 0,
  );

  const choiceId = row?.featChoices[0]?.id;

  if (!row || !choiceId) {
    throw new Error('Мастер не предложил повышение характеристик');
  }

  wizard.setAbilityImprovementMode(0, choiceId, 'feat');
  wizard.setFeatChoice(0, row.id, choiceId, FEAT_URL);

  await vi.waitFor(() =>
    expect(wizard.pickedFeatControls(choiceId)).toHaveLength(1),
  );

  return { wizard, choiceId };
}

describe('«Устойчивый» в мастере повышения уровня', () => {
  beforeEach(() => {
    for (const name of [
      'computed',
      'nextTick',
      'ref',
      'shallowRef',
      'toValue',
      'watch',
    ] as const) {
      vi.stubGlobal(name, vue[name]);
    }

    vi.stubGlobal('useToast', () => ({ add: vi.fn() }));
    vi.stubGlobal('$fetch', respond);

    sheet.character = vue.ref(createFighter());
  });

  it('спрашивает только спасбросок, которым персонаж не владеет', async () => {
    const { wizard, choiceId } = await openWizardWithResilient();
    const [control] = wizard.pickedFeatControls(choiceId);
    const labels = control?.options.map((option) => option.label);

    expect(wizard.drafts.value[0]?.featChoices[choiceId]?.abilities).toEqual(
      [],
    );

    expect(labels).toContain(CONSTITUTION_LABEL);
    expect(labels).not.toContain('Сила');
  });

  it('одним ответом даёт и +1, и владение спасброском', async () => {
    const { wizard, choiceId } = await openWizardWithResilient();
    const [control] = wizard.pickedFeatControls(choiceId);

    if (!control) {
      throw new Error('Черта не спросила спасбросок');
    }

    wizard.setSelection(0, control.choice.id, [CONSTITUTION_LABEL]);

    const payload = await wizard.buildPayload(EXPERIENCE);

    const feature = payload?.features.find(
      (entry) => entry.proficiencies?.savingThrows?.length,
    );

    expect(payload?.abilityIncreases).toEqual({ constitution: 1 });
    expect(feature?.proficiencies?.savingThrows).toEqual(['constitution']);

    const before = createFighter();

    const after = withFeatModifiers(
      { ...before, features: payload?.features ?? [] },
      before,
    );

    expect(
      after.savingThrows
        .filter((savingThrow) => savingThrow.proficient)
        .map((savingThrow) => savingThrow.key)
        .sort(),
    ).toEqual(['constitution', 'strength']);
  });
});
