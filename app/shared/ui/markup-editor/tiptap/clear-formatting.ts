import type { Editor } from '@tiptap/vue-3';

import type { MarkerNode } from '~ui/markup';

import { getNodeText, isMarkerNode, parse } from '~ui/markup';

/** Узел документа ProseMirror (без прямой зависимости от `@tiptap/pm`). */
type PmNode = Editor['state']['doc'];

/** Узел редактируемой ссылки (на раздел сайта или обычной `{@link}`). */
const SECTION_LINK_NODE = 'ttgSectionLink';

/** Атомарный инлайн-чип маркера `{@...}` (кубик, бейдж, клавиша и т.п.). */
const MARKER_NODE = 'ttgMarker';

/** Узел заголовка: при сбросе становится обычным абзацем. */
const HEADING_NODE = 'heading';

/** Узел абзаца — во что превращается заголовок. */
const PARAGRAPH_NODE = 'paragraph';

/** Узлы с атрибутом выравнивания `align` (null — выравнивание по умолчанию). */
const ALIGNABLE_NODES = new Set([
  PARAGRAPH_NODE,
  HEADING_NODE,
  'tableCell',
  'tableHeader',
]);

/** Замена узла простым текстом при сбросе форматирования. */
interface PlainReplacement {
  from: number;
  to: number;
  text: string;
}

/**
 * Простой текст чипа-маркера: для кубика — его подпись (`text`), если задана,
 * иначе формула; для остальных — текст содержимого без вложенной разметки.
 *
 * @param raw - Сырая строка маркера, например `{@dice 2к6}`
 * @returns Текст для замены либо null, если чип трогать не нужно: мягкий
 *   перенос `{@br}` — это структура, а не оформление; нераспознанный маркер и
 *   маркер без текста оставляем, чтобы не потерять данные
 */
function markerPlainText(raw: string): string | null {
  const marker = parse(raw).find((node): node is MarkerNode =>
    isMarkerNode(node),
  );

  if (!marker || marker.type === 'break') {
    return null;
  }

  const label = marker.attrs?.text;

  if (marker.type === 'roll' && label != null && String(label).trim()) {
    return String(label);
  }

  const text = getNodeText(marker.content ?? []);

  return text.trim() ? text : null;
}

/** Начало маркера `{@...}` в тексте. */
const MARKER_OPEN = '{@';

/** Конец маркера `{@...}` в тексте. */
const MARKER_CLOSE = '}';

/** Отрезок `[start, end)` строки, занятый маркером верхнего уровня. */
interface TextSpan {
  start: number;
  end: number;
}

/**
 * Находит в строке маркеры `{@...}` верхнего уровня, записанные обычным текстом
 * (набраны вручную или вставлены как текст в визуальном режиме). Вложенные
 * маркеры входят в отрезок внешнего; незакрытый маркер пропускается.
 *
 * @param text - Текст узла
 * @returns Отрезки маркеров в порядке следования
 */
function findMarkerSpans(text: string): TextSpan[] {
  const spans: TextSpan[] = [];

  let start = -1;
  let depth = 0;

  for (let i = 0; i < text.length; i++) {
    if (text.startsWith(MARKER_OPEN, i)) {
      if (depth === 0) {
        start = i;
      }

      depth++;
      i++;

      continue;
    }

    if (text[i] === MARKER_CLOSE && depth > 0) {
      depth--;

      if (depth === 0) {
        spans.push({ start, end: i + 1 });
      }
    }
  }

  return spans;
}

/**
 * Замены для маркеров, записанных текстом и задетых диапазоном `[from, to]`:
 * каждый такой маркер целиком становится своим простым текстом.
 *
 * @param node - Текстовый узел
 * @param pos - Позиция узла в документе
 * @param from - Начало выделения
 * @param to - Конец выделения
 */
function literalMarkerReplacements(
  node: PmNode,
  pos: number,
  from: number,
  to: number,
): PlainReplacement[] {
  const replacements: PlainReplacement[] = [];
  const source = node.text ?? '';

  for (const span of findMarkerSpans(source)) {
    const spanFrom = pos + span.start;
    const spanTo = pos + span.end;

    if (spanTo <= from || spanFrom >= to) {
      continue;
    }

    const text = markerPlainText(source.slice(span.start, span.end));

    if (text !== null) {
      replacements.push({ from: spanFrom, to: spanTo, text });
    }
  }

  return replacements;
}

/** Текст, которым заменяется инлайн-узел, либо null — узел не заменяется. */
function plainTextOf(node: PmNode): string | null {
  if (node.type.name === SECTION_LINK_NODE) {
    return node.textContent;
  }

  if (node.type.name === MARKER_NODE) {
    return markerPlainText(String(node.attrs.raw ?? ''));
  }

  return null;
}

/**
 * Превращает заголовки в диапазоне в абзацы и снимает выравнивание с абзацев,
 * заголовков и ячеек таблицы, которых касается диапазон. Размер узлов не
 * меняется, поэтому позиции в транзакции остаются прежними.
 */
function resetBlocks(
  tr: Editor['state']['tr'],
  from: number,
  to: number,
): void {
  const paragraph = tr.doc.type.schema.nodes[PARAGRAPH_NODE];

  tr.doc.nodesBetween(from, to, (node, pos) => {
    const name = node.type.name;

    if (name === HEADING_NODE && paragraph) {
      tr.setNodeMarkup(pos, paragraph, { align: null });

      return false;
    }

    if (ALIGNABLE_NODES.has(name) && node.attrs.align != null) {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, align: null });
    }

    return !node.isTextblock;
  });
}

/**
 * Сбрасывает форматирование выделенного текста: снимает все марки
 * (жирный, курсив, выделение и т.д.), а ссылки, кубики и прочие инлайн-чипы
 * `{@...}` заменяет их простым текстом — в том числе маркеры, записанные
 * прямо текстом (`{@glossary ослеплённый | url:…}` → `ослеплённый`). Ссылку
 * или маркер, задетые выделением частично, разворачивает целиком. Заголовки
 * превращает в абзацы, выравнивание абзацев, заголовков и ячеек таблицы
 * возвращает к умолчанию. Списки, цитаты, таблицы и мягкие переносы строки не
 * трогает. После сброса выделяет тот же текст.
 *
 * @param editor - Экземпляр редактора TipTap
 */
export function clearFormatting(editor: Editor): void {
  const { from, to, empty } = editor.state.selection;

  if (empty) {
    return;
  }

  const range = { from, to };

  editor
    .chain()
    .focus()
    .command(({ tr, state }) => {
      const replacements: PlainReplacement[] = [];

      state.doc.nodesBetween(from, to, (node, pos) => {
        if (node.isText) {
          replacements.push(...literalMarkerReplacements(node, pos, from, to));

          return false;
        }

        if (!node.isInline) {
          return true;
        }

        const text = plainTextOf(node);

        if (text !== null) {
          replacements.push({ from: pos, to: pos + node.nodeSize, text });
        }

        return false;
      });

      // С конца, чтобы позиции ещё не обработанных узлов не сдвигались.
      for (const item of replacements.reverse()) {
        tr.replaceWith(item.from, item.to, state.schema.text(item.text));
      }

      // Границу внутри развёрнутого узла относим к краю его текста.
      range.from = tr.mapping.map(from, -1);
      range.to = tr.mapping.map(to, 1);

      tr.removeMark(range.from, range.to);
      resetBlocks(tr, range.from, range.to);

      return true;
    })
    .command(({ commands }) => commands.setTextSelection(range))
    .run();
}
