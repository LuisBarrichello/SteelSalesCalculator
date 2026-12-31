import { isRecord } from '../utils/safeStorage.ts';
import type {
    CalculationHistoryItem,
    CalculatorType,
} from './useCalculationHistory';

const CALCULATOR_TYPES: readonly CalculatorType[] = [
    'bobininhas',
    'sapatas',
    'estribos',
    'colunas',
    'dobras',
    'cortes-especiais',
    'perfil-w',
];

export const MAX_HISTORY_ITEMS = 20;

function isCalculatorType(value: unknown): value is CalculatorType {
    return (
        typeof value === 'string' &&
        (CALCULATOR_TYPES as readonly string[]).includes(value)
    );
}

function isHistoryItem(value: unknown): value is CalculationHistoryItem {
    if (!isRecord(value)) return false;
    return (
        typeof value.id === 'string' &&
        typeof value.date === 'string' &&
        typeof value.timestamp === 'number' &&
        Number.isFinite(value.timestamp) &&
        isCalculatorType(value.type) &&
        isRecord(value.data) &&
        isRecord(value.result) &&
        typeof value.summary === 'string'
    );
}

/**
 * Parses the stored history, dropping anything that does not match the
 * saved shape instead of letting corrupted content break the screen.
 * Valid items, including ones saved by older versions, load unchanged.
 */
export function parseCalculationHistory(
    raw: string | null,
): CalculationHistoryItem[] {
    if (raw === null) return [];

    let parsed: unknown;
    try {
        parsed = JSON.parse(raw) as unknown;
    } catch {
        return [];
    }

    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isHistoryItem).slice(0, MAX_HISTORY_ITEMS);
}
