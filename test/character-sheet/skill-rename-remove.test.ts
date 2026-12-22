import type {
  Character,
  CharacterSkill,
  ProficiencyGrant,
} from '~character-sheet/model';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_CHARACTER,
  getInventoryBonusTargetGroups,
  getRemovedDefaultSkills,
  getSkillDisplayName,
  getSkillRows,
  hasSkillName,
  mergeCharacterSheets,
  parseCharacter,
} from '~character-sheet/model';

const SHEET_ID = 'sheet';

const ATHLETICS = 'Атлетика';

const PERCEPTION = 'Внимательность';

/** Название, которое в алфавите стоит далеко от исходного. */
const RENAMED_ATHLETICS = 'Физподготовка';

/**
 * Персонаж с заданными навыками.
 *
 * @param skills навыки персонажа.
 * @returns персонаж, разобранный схемой листа.
 */
function createCharacter(skills: CharacterSkill[]): Character {
  return parseCharacter(
    { ...structuredClone(DEFAULT_CHARACTER), skills },
    SHEET_ID,
  );
}

/**
 * Навыки по правилам с правкой одного из них.
 *
 * @param skillName исходное название навыка.
 * @param changes изменённые поля.
 * @returns навыки персонажа.
 */
function withSkill(
  skillName: string,
  changes: Partial<CharacterSkill>,
): CharacterSkill[] {
  return DEFAULT_CHARACTER.skills.map((skill) =>
    skill.name === skillName ? { ...skill, ...changes } : skill,
  );
}

/**
 * Навыки по правилам без одного из них.
 *
 * @param skillName исходное название навыка.
 * @returns навыки персонажа.
 */
function withoutSkill(skillName: string): CharacterSkill[] {
  return DEFAULT_CHARACTER.skills.filter((skill) => skill.name !== skillName);
}

describe('переименование навыков листа', () => {
  const renamed = withSkill(ATHLETICS, { customName: RENAMED_ATHLETICS });

  it('лист без своих названий читается с исходными', () => {
    const legacySkills = DEFAULT_CHARACTER.skills.map(
      ({ customName, ...skill }) => skill,
    );

    const character = parseCharacter(
      { ...structuredClone(DEFAULT_CHARACTER), skills: legacySkills },
      SHEET_ID,
    );

    expect(character.skills.map(getSkillDisplayName)).toEqual(
      DEFAULT_CHARACTER.skills.map((skill) => skill.name),
    );
  });

  it('строка показывает новое название, стоит по нему и хранит ключ', () => {
    const rows = getSkillRows(createCharacter(renamed));

    expect(rows.at(-1)).toMatchObject({
      name: ATHLETICS,
      displayName: RENAMED_ATHLETICS,
    });
  });

  it('цель бонуса предмета подписана новым названием, а хранит исходное', () => {
    const options = getInventoryBonusTargetGroups(
      createCharacter(renamed),
    ).flatMap((group) => group.items);

    const option = options.find((candidate) =>
      candidate.label.includes(RENAMED_ATHLETICS),
    );

    expect(option?.value).toContain(ATHLETICS);
  });

  it('у переименованного навыка заняты оба названия', () => {
    expect(hasSkillName(renamed, RENAMED_ATHLETICS.toLowerCase())).toBe(true);
    expect(hasSkillName(renamed, ATHLETICS)).toBe(true);
    expect(hasSkillName(renamed, 'Пилотирование')).toBe(false);
  });

  it('одновременное переименование и чужое владение не смешивают навыки', () => {
    const merged = mergeCharacterSheets(
      createCharacter(DEFAULT_CHARACTER.skills),
      createCharacter(renamed),
      createCharacter(withSkill(PERCEPTION, { proficiency: 'proficient' })),
    );

    expect(merged.skills).toEqual(
      renamed.map((skill) =>
        skill.name === PERCEPTION
          ? { ...skill, proficiency: 'proficient' }
          : skill,
      ),
    );
  });
});

describe('удаление навыков листа', () => {
  it('удалённый навык не возвращается при чтении листа', () => {
    const character = createCharacter(withoutSkill(ATHLETICS));

    expect(hasSkillName(character.skills, ATHLETICS)).toBe(false);
    expect(createCharacter([]).skills).toEqual([]);
  });

  it('вернуть можно только удалённые навыки по правилам', () => {
    expect(getRemovedDefaultSkills(DEFAULT_CHARACTER.skills, [])).toEqual([]);

    expect(
      getRemovedDefaultSkills(withoutSkill(ATHLETICS), []).map(
        (skill) => skill.name,
      ),
    ).toEqual([ATHLETICS]);
  });

  it('навык, выданный классом, возвращается с владением', () => {
    const grant: ProficiencyGrant = {
      source: 'class:fighter',
      armor: [],
      weapons: [],
      tools: [],
      languages: [],
      weaponMasteries: [],
      masteryProperties: [],
      savingThrows: [],
      skills: [ATHLETICS],
      expertiseSkills: [],
    };

    expect(
      getRemovedDefaultSkills(withoutSkill(ATHLETICS), [grant])[0]?.proficiency,
    ).toBe('proficient');
  });

  it('замена навыка другим не смешивается с чужой правкой', () => {
    const mine: CharacterSkill[] = [
      ...withoutSkill(ATHLETICS),
      {
        name: 'Пилотирование',
        customName: '',
        ability: 'dexterity',
        proficiency: 'none',
        bonuses: [],
      },
    ];

    const merged = mergeCharacterSheets(
      createCharacter(DEFAULT_CHARACTER.skills),
      createCharacter(mine),
      createCharacter(withSkill(PERCEPTION, { proficiency: 'proficient' })),
    );

    expect(merged.skills).toEqual(mine);
  });
});
