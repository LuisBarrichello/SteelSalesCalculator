import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateSapatas } from '../src/components/calculators/calculatorsSapatas/HandleCalculation.ts';

// Characterization tests: expected values were computed by hand from the
// current formula and tables. Each stirrup weighs
// (2*side1 + 2*side2 + 2*overlap) cm * kg/m * (bars/2) * quantity / 100,
// rounded to 2 decimals per direction; the total is the sum of the two
// already-rounded directions. The second direction uses height - 2 cm.
// Odd bar counts cross between directions: the extra bar goes to the first
// direction (width x height), e.g. 5 bars = 3 + 2 and 9 bars = 5 + 4.

test('sapatas: typical 80x80x30 cm footing, 8 bars, gauge 8 mm, quantity 10', () => {
    // Direction 1: (160 + 60 + 16) * 0.398 * 4 * 10 / 100 = 37.5712 -> 37.57
    // Direction 2: (160 + 56 + 16) * 0.398 * 4 * 10 / 100 = 36.9344 -> 36.93
    assert.deepEqual(
        calculateSapatas({
            width: 80,
            length: 80,
            height: 30,
            ironBarsPerSapata: 8,
            quantityOfSapatas: 10,
            gauge: 8,
        }),
        {
            weightStirrups: 37.57,
            weightStirrupsLess2: 36.93,
            totalWeight: 74.5,
            status: true,
        },
    );
});

test('sapatas: rectangular footing with thin gauge 4.2 mm', () => {
    // Direction 1: (120 + 50 + 11) * 0.115 * 3 * 5 / 100 = 3.12225 -> 3.12
    // Direction 2: (200 + 46 + 11) * 0.115 * 3 * 5 / 100 = 4.43325 -> 4.43
    assert.deepEqual(
        calculateSapatas({
            width: 60,
            length: 100,
            height: 25,
            ironBarsPerSapata: 6,
            quantityOfSapatas: 5,
            gauge: 4.2,
        }),
        {
            weightStirrups: 3.12,
            weightStirrupsLess2: 4.43,
            totalWeight: 7.55,
            status: true,
        },
    );
});

test('sapatas: large footing with gauge 12.5 mm', () => {
    // Direction 1: (240 + 80 + 24) * 0.985 * 6 * 2 / 100 = 40.6608 -> 40.66
    // Direction 2: (240 + 76 + 24) * 0.985 * 6 * 2 / 100 = 40.188 -> 40.19
    assert.deepEqual(
        calculateSapatas({
            width: 120,
            length: 120,
            height: 40,
            ironBarsPerSapata: 12,
            quantityOfSapatas: 2,
            gauge: 12.5,
        }),
        {
            weightStirrups: 40.66,
            weightStirrupsLess2: 40.19,
            totalWeight: 80.85,
            status: true,
        },
    );
});

test('sapatas: single footing, gauge 5 mm, 4 bars', () => {
    // Direction 1: (100 + 40 + 11) * 0.157 * 2 * 1 / 100 = 0.47414 -> 0.47
    // Direction 2: (100 + 36 + 11) * 0.157 * 2 * 1 / 100 = 0.46158 -> 0.46
    assert.deepEqual(
        calculateSapatas({
            width: 50,
            length: 50,
            height: 20,
            ironBarsPerSapata: 4,
            quantityOfSapatas: 1,
            gauge: 5,
        }),
        {
            weightStirrups: 0.47,
            weightStirrupsLess2: 0.46,
            // The total is the raw sum of the rounded directions, not
            // re-rounded: 0.47 + 0.46 = 0.9299999999999999 in floating point.
            // The screen formats it with toFixed(2), so sellers see 0.93.
            totalWeight: 0.47 + 0.46,
            status: true,
        },
    );
});

test('sapatas: zero or negative dimensions, bars or quantity are validation errors', () => {
    const base = {
        width: 80,
        length: 80,
        height: 30,
        ironBarsPerSapata: 8,
        quantityOfSapatas: 10,
        gauge: 8,
    };
    assert.throws(() => calculateSapatas({ ...base, width: 0 }));
    assert.throws(() => calculateSapatas({ ...base, length: -80 }));
    assert.throws(() => calculateSapatas({ ...base, height: 0 }));
    assert.throws(() => calculateSapatas({ ...base, ironBarsPerSapata: 0 }));
    assert.throws(() => calculateSapatas({ ...base, quantityOfSapatas: 0 }));
});

test('sapatas: odd bar count crosses 3 + 2 for 5 bars', () => {
    // Direction 1 (3 stirrups): (160 + 60 + 16) * 0.398 * 3 * 10 / 100
    //   = 28.1784 -> 28.18
    // Direction 2 (2 stirrups): (160 + 56 + 16) * 0.398 * 2 * 10 / 100
    //   = 18.4672 -> 18.47
    assert.deepEqual(
        calculateSapatas({
            width: 80,
            length: 80,
            height: 30,
            ironBarsPerSapata: 5,
            quantityOfSapatas: 10,
            gauge: 8,
        }),
        {
            weightStirrups: 28.18,
            weightStirrupsLess2: 18.47,
            totalWeight: 46.65,
            status: true,
        },
    );
});

test('sapatas: odd bar count crosses 5 + 4 for 9 bars', () => {
    // Direction 1 (5 stirrups): 236 * 0.398 * 5 * 10 / 100 = 46.964 -> 46.96
    // Direction 2 (4 stirrups): 232 * 0.398 * 4 * 10 / 100 = 36.9344 -> 36.93
    assert.deepEqual(
        calculateSapatas({
            width: 80,
            length: 80,
            height: 30,
            ironBarsPerSapata: 9,
            quantityOfSapatas: 10,
            gauge: 8,
        }),
        {
            weightStirrups: 46.96,
            weightStirrupsLess2: 36.93,
            totalWeight: 83.89,
            status: true,
        },
    );
});

test('sapatas: gauge outside the table is a validation error, not NaN', () => {
    assert.throws(
        () =>
            calculateSapatas({
                width: 80,
                length: 80,
                height: 30,
                ironBarsPerSapata: 8,
                quantityOfSapatas: 10,
                gauge: 7,
            }),
        /Bitola inválida/,
    );
});

test('sapatas: height of 2 cm or less is a validation error', () => {
    const base = {
        width: 80,
        length: 80,
        height: 30,
        ironBarsPerSapata: 8,
        quantityOfSapatas: 10,
        gauge: 8,
    };
    assert.throws(
        () => calculateSapatas({ ...base, height: 2 }),
        /altura da sapata deve ser maior que 2 cm/,
    );
    assert.throws(
        () => calculateSapatas({ ...base, height: 1 }),
        /altura da sapata deve ser maior que 2 cm/,
    );
});

test('sapatas: fractional bars or quantity are validation errors', () => {
    const base = {
        width: 80,
        length: 80,
        height: 30,
        ironBarsPerSapata: 8,
        quantityOfSapatas: 10,
        gauge: 8,
    };
    assert.throws(
        () => calculateSapatas({ ...base, ironBarsPerSapata: 5.5 }),
        /ferros por sapata/,
    );
    assert.throws(
        () => calculateSapatas({ ...base, quantityOfSapatas: 2.5 }),
        /quantidade de sapatas/,
    );
    assert.throws(
        () => calculateSapatas({ ...base, width: NaN }),
        /largura da sapata/,
    );
});
