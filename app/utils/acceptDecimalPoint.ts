const DECIMAL_POINT = '.';
const DECIMAL_COMMA = ',';

/** Ввод, в котором точка может быть только разделителем дробной части. */
const DECIMAL_INPUT_PATTERN = /^\d*\.\d*$/;

/**
 * Принимает точку как разделитель дробной части в числовом поле. В русской
 * локали `UInputNumber` признаёт только запятую и молча отбрасывает точку:
 * набранное «0.05» превращалось в «005», то есть в 5.
 *
 * Вешается на `@beforeinput` поля. Вставленное из буфера число с точкой
 * обрабатывается так же; прочий ввод остаётся самому полю.
 *
 * @param event событие `beforeinput` поля ввода.
 */
export function acceptDecimalPoint(event: InputEvent): void {
  const input = event.target;
  const insertedText = event.data?.trim() ?? '';

  if (
    event.isComposing
    || !(input instanceof HTMLInputElement)
    || !DECIMAL_INPUT_PATTERN.test(insertedText)
  ) {
    return;
  }

  event.preventDefault();

  const selectionStart = input.selectionStart ?? input.value.length;
  const selectionEnd = input.selectionEnd ?? selectionStart;

  const keptText =
    input.value.slice(0, selectionStart) + input.value.slice(selectionEnd);

  // Второй разделитель сделал бы число нечитаемым — поле сбросило бы ввод.
  if (keptText.includes(DECIMAL_COMMA)) {
    return;
  }

  input.setRangeText(
    insertedText.replace(DECIMAL_POINT, DECIMAL_COMMA),
    selectionStart,
    selectionEnd,
    'end',
  );

  // Программная правка не шлёт `input`, а по нему поле узнаёт новый текст.
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
