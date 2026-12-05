import { describe, expect, it } from 'vitest';

import {
  FAQ_ITEMS,
  getVttgFaqHeadings,
  getVttgFaqLinkButtons,
  VTTG_FAQ_GROUPS,
} from '~vttg/model';

describe('страница частых вопросов VTTG', () => {
  it('якоря разделов и ключи вопросов не повторяются', () => {
    const groupIds = VTTG_FAQ_GROUPS.map((faqGroup) => faqGroup.id);

    const entryValues = VTTG_FAQ_GROUPS.flatMap((faqGroup) =>
      faqGroup.entries.map((faqEntry) => faqEntry.value),
    );

    expect(new Set(groupIds).size).toBe(groupIds.length);
    expect(new Set(entryValues).size).toBe(entryValues.length);
  });

  it('у каждого вопроса есть ответ', () => {
    const entries = VTTG_FAQ_GROUPS.flatMap((faqGroup) => faqGroup.entries);

    for (const faqEntry of entries) {
      expect(faqEntry.paragraphs.length).toBeGreaterThan(0);
    }
  });

  it('в таблицах требований заполнены все ячейки', () => {
    const requirementRows = VTTG_FAQ_GROUPS.flatMap((faqGroup) =>
      faqGroup.entries.flatMap((faqEntry) =>
        (faqEntry.requirementTables ?? []).flatMap(
          (requirementTable) => requirementTable.rows,
        ),
      ),
    );

    expect(requirementRows.length).toBeGreaterThan(0);

    for (const requirementRow of requirementRows) {
      expect(requirementRow.label).not.toBe('');
      expect(requirementRow.minimum).not.toBe('');
      expect(requirementRow.recommended).not.toBe('');
    }
  });

  it('оглавление — по пункту на раздел', () => {
    expect(getVttgFaqHeadings(VTTG_FAQ_GROUPS)).toEqual(
      VTTG_FAQ_GROUPS.map((faqGroup) => ({
        id: faqGroup.id,
        text: faqGroup.title,
        depth: 2,
      })),
    );
  });
});

describe('ссылки под ответом', () => {
  it('внешняя ссылка открывается в новой вкладке, своя — нет', () => {
    const [externalButton, siteButton] = getVttgFaqLinkButtons([
      { label: 'Демо', to: 'https://example.com', isExternal: true },
      { label: 'Соглашение', to: '/vttg/eula' },
    ]);

    expect(externalButton).toMatchObject({
      label: 'Демо',
      to: 'https://example.com',
      target: '_blank',
      rel: 'noopener noreferrer',
    });

    expect(siteButton).toMatchObject({ label: 'Соглашение', to: '/vttg/eula' });
    expect(siteButton).not.toHaveProperty('target');
  });
});

describe('короткий список на лендинге', () => {
  it('берёт отмеченные вопросы со страницы целиком', () => {
    const featuredEntries = VTTG_FAQ_GROUPS.flatMap(
      (faqGroup) => faqGroup.entries,
    ).filter((faqEntry) => faqEntry.isFeatured);

    expect(FAQ_ITEMS).toEqual(
      featuredEntries.map((faqEntry) => ({
        label: faqEntry.label,
        content: faqEntry.paragraphs.join(' '),
      })),
    );

    expect(FAQ_ITEMS.length).toBeGreaterThan(0);
  });
});
