import { describe, expect, it } from 'vitest';

import { getSubclassPath } from '~classes/model';

describe('getSubclassPath', () => {
  it('адрес подкласса вложен в адрес класса', () => {
    expect(getSubclassPath('paladin', 'oath-of-devotion')).toBe(
      '/classes/paladin/oath-of-devotion',
    );
  });

  it('у каждого класса подкласса свой адрес', () => {
    expect(getSubclassPath('paladin-wow', 'silver-hand')).toBe(
      '/classes/paladin-wow/silver-hand',
    );

    expect(getSubclassPath('paladin', 'silver-hand')).toBe(
      '/classes/paladin/silver-hand',
    );
  });
});
