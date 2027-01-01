// Shared parser for numeric text typed by sellers. Accepts a comma or a
// dot as the decimal separator ("4,5" and "4.5" both mean 4.5) and
// surrounding spaces. Returns null for empty or invalid text so callers
// can show a validation message instead of silently treating it as zero.
// Thousands separators and multiple separators are rejected as ambiguous:
// "1.234,56" could be read two ways, so the seller is asked to retype it.

export const INVALID_NUMBER_MESSAGE =
    'Informe um número válido, usando vírgula ou ponto para os decimais (ex.: 4,5).';

const DECIMAL_PATTERN = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/;

export const parseDecimalInput = (text: string): number | null => {
    const trimmed = text.trim();
    if (!DECIMAL_PATTERN.test(trimmed)) {
        return null;
    }
    const value = Number(trimmed.replace(',', '.'));
    return Number.isFinite(value) ? value : null;
};

// For form state that stores numbers: empty/invalid text becomes NaN,
// which the existing validation guards reject with a Portuguese message.
export const parseDecimalInputOrNaN = (text: string): number =>
    parseDecimalInput(text) ?? NaN;
