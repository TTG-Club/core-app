import type { Editor as VueEditor } from '@tiptap/vue-3';

import { Editor } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Text from '@tiptap/extension-text';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clearFormatting } from '~ui/markup-editor/tiptap/clear-formatting';
import { ttgFormatMarks } from '~ui/markup-editor/tiptap/marks';
import { ttgHeadingExtensions } from '~ui/markup-editor/tiptap/ttg-heading';
import { TtgMarker } from '~ui/markup-editor/tiptap/ttg-marker';
import { ttgParagraphExtensions } from '~ui/markup-editor/tiptap/ttg-paragraph';
import { TtgSectionLink } from '~ui/markup-editor/tiptap/ttg-section-link';

// Чипы маркеров тянут компоненты Nuxt UI; без Nuxt их модуля нет, а тесту
// отрисовка не нужна.
vi.mock('#components', () => ({ UIcon: {} }));

let editor: Editor | undefined;

type JsonNode = Record<string, unknown>;

/** Редактор без DOM с переданными блоками документа. */
function createDocEditor(blocks: JsonNode[]): Editor {
  editor = new Editor({
    element: null,
    extensions: [
      Document,
      ...ttgParagraphExtensions,
      ...ttgHeadingExtensions,
      Text,
      ...ttgFormatMarks,
      TtgMarker,
      TtgSectionLink,
    ],
    content: { type: 'doc', content: blocks },
  });

  return editor;
}

/** Редактор без DOM с абзацем из переданных инлайн-узлов. */
function createEditor(content: JsonNode[]): Editor {
  return createDocEditor([{ type: 'paragraph', content }]);
}

/** Выделяет весь документ и сбрасывает форматирование. */
function clearAll(instance: Editor): void {
  instance.commands.setTextSelection({
    from: 1,
    to: instance.state.doc.content.size - 1,
  });

  clearFormatting(instance as unknown as VueEditor);
}

/** Инлайн-содержимое первого абзаца в JSON. */
function paragraphContent(instance: Editor): unknown {
  return instance.getJSON().content?.[0]?.content;
}

afterEach(() => {
  editor?.destroy();
  editor = undefined;
});

describe('сброс форматирования выделения', () => {
  it('снимает все марки', () => {
    const instance = createEditor([
      { type: 'text', text: 'жирный ', marks: [{ type: 'ttgBold' }] },
      {
        type: 'text',
        text: 'курсив',
        marks: [{ type: 'ttgItalic' }, { type: 'ttgHighlight' }],
      },
    ]);

    clearAll(instance);

    expect(paragraphContent(instance)).toEqual([
      { type: 'text', text: 'жирный курсив' },
    ]);
  });

  it('заменяет ссылку и кубик простым текстом', () => {
    const instance = createEditor([
      {
        type: 'ttgSectionLink',
        attrs: { kind: 'spell', url: 'fireball-phb' },
        content: [{ type: 'text', text: 'Огненный шар' }],
      },
      { type: 'text', text: ' и ' },
      { type: 'ttgMarker', attrs: { raw: '{@dice 8к6}' } },
      { type: 'text', text: ' ' },
      { type: 'ttgMarker', attrs: { raw: '{@dice 1к20 | text:бросок}' } },
    ]);

    clearAll(instance);

    expect(paragraphContent(instance)).toEqual([
      { type: 'text', text: 'Огненный шар и 8к6 бросок' },
    ]);
  });

  it('оставляет мягкий перенос строки', () => {
    const instance = createEditor([
      { type: 'text', text: 'а', marks: [{ type: 'ttgBold' }] },
      { type: 'ttgMarker', attrs: { raw: '{@br}' } },
      { type: 'text', text: 'б' },
    ]);

    clearAll(instance);

    expect(paragraphContent(instance)).toEqual([
      { type: 'text', text: 'а' },
      { type: 'ttgMarker', attrs: { raw: '{@br}' } },
      { type: 'text', text: 'б' },
    ]);
  });

  it('не трогает текст за пределами выделения', () => {
    const instance = createEditor([
      { type: 'text', text: 'раз', marks: [{ type: 'ttgBold' }] },
      { type: 'text', text: 'два', marks: [{ type: 'ttgBold' }] },
    ]);

    instance.commands.setTextSelection({ from: 4, to: 7 });
    clearFormatting(instance as unknown as VueEditor);

    expect(paragraphContent(instance)).toEqual([
      { type: 'text', text: 'раз', marks: [{ type: 'ttgBold' }] },
      { type: 'text', text: 'два' },
    ]);
  });

  it('превращает заголовок в абзац и снимает выравнивание', () => {
    const instance = createDocEditor([
      {
        type: 'heading',
        attrs: { level: 2, align: 'center' },
        content: [{ type: 'text', text: 'Заголовок' }],
      },
      {
        type: 'paragraph',
        attrs: { align: 'right' },
        content: [{ type: 'text', text: 'Абзац' }],
      },
    ]);

    clearAll(instance);

    expect(
      instance.getJSON().content?.map((block) => ({
        type: block.type,
        align: block.attrs?.align ?? null,
      })),
    ).toEqual([
      { type: 'paragraph', align: null },
      { type: 'paragraph', align: null },
    ]);
  });

  it('заменяет маркеры, записанные текстом', () => {
    const instance = createEditor([
      {
        type: 'text',
        text:
          'Цель {@glossary ослеплённый | url:blinded-phb} и '
          + '{@b {@glossary оглушённый | url:stunned-phb}}, {@br} остаётся',
      },
    ]);

    clearAll(instance);

    expect(paragraphContent(instance)).toEqual([
      { type: 'text', text: 'Цель ослеплённый и оглушённый, {@br} остаётся' },
    ]);
  });

  it('разворачивает маркер-текст, задетый выделением частично', () => {
    const instance = createEditor([
      { type: 'text', text: 'а {@glossary ослеплённый | url:blinded-phb} б' },
    ]);

    // Выделено только слово «ослеплённый» внутри маркера.
    instance.commands.setTextSelection({ from: 14, to: 25 });
    clearFormatting(instance as unknown as VueEditor);

    expect(paragraphContent(instance)).toEqual([
      { type: 'text', text: 'а ослеплённый б' },
    ]);
  });
});
