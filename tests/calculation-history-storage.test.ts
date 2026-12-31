import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCalculationHistory } from '../src/hooks/calculationHistoryStorage.ts';

const validItem = {
    id: '1',
    date: '31/12/2026, 16:00:00',
    timestamp: 1798747200000,
    type: 'sapatas',
    data: { width: 80, gauge: 8 },
    result: { totalWeight: 74.5 },
    summary: '10 sapata(s)',
};

test('history storage: missing or invalid JSON loads as empty', () => {
    assert.deepEqual(parseCalculationHistory(null), []);
    assert.deepEqual(parseCalculationHistory(''), []);
    assert.deepEqual(parseCalculationHistory('{not json'), []);
});

test('history storage: non-array content loads as empty', () => {
    assert.deepEqual(parseCalculationHistory('{}'), []);
    assert.deepEqual(parseCalculationHistory('"sapatas"'), []);
    assert.deepEqual(parseCalculationHistory('42'), []);
});

test('history storage: valid items are preserved unchanged', () => {
    assert.deepEqual(parseCalculationHistory(JSON.stringify([validItem])), [
        validItem,
    ]);
});

test('history storage: invalid items are dropped, valid ones kept', () => {
    const stored = JSON.stringify([
        validItem,
        null,
        'sapatas',
        { ...validItem, id: 2 },
        { ...validItem, type: 'unknown-calculator' },
        { ...validItem, data: null },
        { ...validItem, result: [1, 2] },
        { ...validItem, summary: undefined },
        { ...validItem, id: '2', type: 'perfil-w' },
    ]);
    const parsed = parseCalculationHistory(stored);
    assert.deepEqual(
        parsed.map((item) => item.id),
        ['1', '2'],
    );
});

test('history storage: load is capped at the maximum history size', () => {
    const stored = JSON.stringify(
        Array.from({ length: 25 }, (_, index) => ({
            ...validItem,
            id: String(index),
        })),
    );
    assert.equal(parseCalculationHistory(stored).length, 20);
});
