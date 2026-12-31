/**
 * Formats a number for display in Brazilian Portuguese: comma as the
 * decimal separator and a dot as the thousands separator, always with
 * exactly `digits` fraction digits (2 by default).
 *
 * Display only: never feed the result back into calculations, parsing
 * or stored history data.
 */
export function formatNumber(value: number, digits = 2): string {
    return value.toLocaleString('pt-BR', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    });
}
