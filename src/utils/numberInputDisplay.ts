// Display helpers for numeric fields. An unset value (NaN, the state
// empty/invalid text parses to) renders as an empty field with a
// placeholder instead of a literal "0" or "NaN" the seller must delete
// before typing. Real values render with a comma decimal separator,
// matching what parseDecimalInput accepts back.

export const formatNumberInputValue = (value: number): string =>
    Number.isFinite(value) ? String(value).replace('.', ',') : '';

// When a field gains focus its content is selected so typing replaces
// it. A mouse click that caused the focus would undo that selection on
// mouse-up, so that first mouse-up is suppressed; later clicks (to fix
// a single digit) behave normally.
export const SELECT_ON_FOCUS_MOUSE_UP_WINDOW_MS = 500;

export const shouldSuppressMouseUpAfterFocus = (
    focusedAtMs: number,
    mouseUpAtMs: number,
): boolean =>
    focusedAtMs > 0 &&
    mouseUpAtMs - focusedAtMs >= 0 &&
    mouseUpAtMs - focusedAtMs < SELECT_ON_FOCUS_MOUSE_UP_WINDOW_MS;
