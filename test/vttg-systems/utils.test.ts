import type { SystemSubmission } from '~vttg-systems/model';

import { describe, expect, it } from 'vitest';

import {
  canApproveSystemSubmission,
  canRejectSystemSubmission,
  getSystemCatalogDescription,
  getSystemCompatibilityLabel,
  parseSystemSubmissionsPage,
  prepareSystemSubmissionRequest,
} from '~vttg-systems/model';

/** Заявка в том виде, в каком её отдаёт vttg-system-registry. */
function createSubmission(
  overrides: Partial<SystemSubmission> = {},
): SystemSubmission {
  return {
    id: '3f1c1f7e-0000-4000-8000-000000000001',
    status: 'PENDING',
    authorId: '3f1c1f7e-0000-4000-8000-000000000002',
    authorName: 'admin',
    repositoryUrl: 'https://github.com/TTG-Club/dnd5e',
    manifestUrl:
      'https://github.com/TTG-Club/dnd5e/releases/latest/download/system.json',
    description: null,
    system: {
      id: 'dnd5e',
      name: 'D&D 5e',
      version: '1.0.0',
      author: 'TTG Club',
      description: 'Описание из манифеста',
      compatibility: { minimum: '0.9.602', verified: null, maximum: null },
      downloadUrl:
        'https://github.com/TTG-Club/dnd5e/releases/download/v1.0.0/dnd5e.zip',
      manifest: '{}',
      syncedAt: '2026-11-30T10:00:00Z',
    },
    moderation: null,
    linksLocked: false,
    approvedAt: null,
    createdAt: '2026-11-30T10:00:00Z',
    updatedAt: '2026-11-30T10:00:00Z',
    ...overrides,
  };
}

describe('версии VTTG у системы', () => {
  it('без границ — любые', () => {
    expect(
      getSystemCompatibilityLabel({
        minimum: null,
        verified: null,
        maximum: null,
      }),
    ).toBe('Версии VTTG: любые');
  });

  it('границы перечисляются по порядку', () => {
    expect(
      getSystemCompatibilityLabel({
        minimum: '0.9.602',
        verified: '0.9.700',
        maximum: '1.0.0',
      }),
    ).toBe('Версии VTTG: от 0.9.602, до 1.0.0, проверена на 0.9.700');
  });
});

describe('описание системы для каталога', () => {
  it('без описания в заявке берётся описание манифеста', () => {
    expect(getSystemCatalogDescription(createSubmission())).toBe(
      'Описание из манифеста',
    );
  });

  it('описание из заявки важнее манифеста', () => {
    expect(
      getSystemCatalogDescription(
        createSubmission({ description: 'Своё описание' }),
      ),
    ).toBe('Своё описание');
  });

  it('пустое описание формы уходит как null', () => {
    expect(
      prepareSystemSubmissionRequest({
        manifestUrl: '  https://github.com/a/b/blob/main/system.json ',
        description: '   ',
      }),
    ).toEqual({
      manifestUrl: 'https://github.com/a/b/blob/main/system.json',
      description: null,
    });
  });
});

describe('решение по заявке', () => {
  it('одобрить можно только заявку на рассмотрении', () => {
    expect(canApproveSystemSubmission('PENDING')).toBe(true);
    expect(canApproveSystemSubmission('APPROVED')).toBe(false);
  });

  it('систему из каталога можно снять, отозванную — нет', () => {
    expect(canRejectSystemSubmission('APPROVED')).toBe(true);
    expect(canRejectSystemSubmission('WITHDRAWN')).toBe(false);
  });
});

describe('разбор страницы заявок', () => {
  it('метаданные страницы берутся из page', () => {
    const page = parseSystemSubmissionsPage({
      content: [createSubmission()],
      page: { size: 20, number: 0, totalElements: 1, totalPages: 1 },
    });

    expect(page.totalElements).toBe(1);
    expect(page.content[0]?.system.id).toBe('dnd5e');
  });
});
