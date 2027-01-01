import assert from 'node:assert/strict';
import test from 'node:test';
import { handleCalculation } from '../src/components/calculators/calculatorEstribos/HandleCalculation.ts';

// Characterization tests: expected values were computed by hand from the
// current formula. Weight (kg) = quantity * (perimeter + 2*overlap) cm
// * kg/m / 100, returned as a string rounded to 2 decimals with toFixed.
// Tables below mirror src/data/rebarData.json, which the form passes in.
const rebarData = {
    weights: {
        '4.2': 0.115,
        '5': 0.157,
        '6.3': 0.25,
        '8': 0.398,
        '10': 0.628,
        '12.5': 0.985,
        '16': 1.61,
        '20': 2.55,
    },
    transpasses: {
        '4.2': 5.5,
        '5': 5.5,
        '6.3': 6,
        '8': 8,
        '10': 10,
        '12.5': 12,
        '16': 16,
        '20': 20,
    },
};

test('estribos: square 20 cm, gauge 4.2 mm, quantity 100', () => {
    // 100 * (4*20 + 11) * 0.115 / 100 = 10.465 -> "10.46" (toFixed rounding)
    assert.equal(
        handleCalculation(rebarData, {
            shape: 'square',
            quantitySide: 1,
            gauge: 4.2,
            lengthSides: { 0: 20 },
            quantityTotal: 100,
        }),
        '10.46',
    );
});

test('estribos: rectangular 20x30 cm, gauge 5 mm, quantity 50', () => {
    // 50 * (2*20 + 2*30 + 11) * 0.157 / 100 = 8.7135 -> "8.71"
    assert.equal(
        handleCalculation(rebarData, {
            shape: 'rectangular',
            quantitySide: 2,
            gauge: 5,
            lengthSides: { 0: 20, 1: 30 },
            quantityTotal: 50,
        }),
        '8.71',
    );
});

test('estribos: triangular side 25 cm, gauge 6.3 mm, quantity 40', () => {
    // 40 * (3*25 + 12) * 0.25 / 100 = 8.7 -> "8.70"
    assert.equal(
        handleCalculation(rebarData, {
            shape: 'triangular',
            quantitySide: 1,
            gauge: 6.3,
            lengthSides: { 0: 25 },
            quantityTotal: 40,
        }),
        '8.70',
    );
});

test('estribos: circular radius 15 cm, gauge 8 mm, quantity 20', () => {
    // 20 * (2*pi*15 + 16) * 0.398 / 100 = 8.7757... -> "8.78"
    assert.equal(
        handleCalculation(rebarData, {
            shape: 'circular',
            quantitySide: 1,
            gauge: 8,
            lengthSides: { 0: 15 },
            quantityTotal: 20,
        }),
        '8.78',
    );
});

test('estribos: heavier gauge 12.5 mm square', () => {
    // 10 * (4*30 + 24) * 0.985 / 100 = 14.184 -> "14.18"
    assert.equal(
        handleCalculation(rebarData, {
            shape: 'square',
            quantitySide: 1,
            gauge: 12.5,
            lengthSides: { 0: 30 },
            quantityTotal: 10,
        }),
        '14.18',
    );
});

test('estribos: zero or fractional quantity is a validation error', () => {
    const base = {
        shape: 'square',
        quantitySide: 1,
        gauge: 5,
        lengthSides: { 0: 20 },
        quantityTotal: 10,
    };
    assert.throws(
        () => handleCalculation(rebarData, { ...base, quantityTotal: 0 }),
        /quantidade de estribos/,
    );
    assert.throws(
        () => handleCalculation(rebarData, { ...base, quantityTotal: 2.5 }),
        /quantidade de estribos/,
    );
});

test('estribos: zero, negative or missing sides are validation errors', () => {
    assert.throws(
        () =>
            handleCalculation(rebarData, {
                shape: 'square',
                quantitySide: 1,
                gauge: 5,
                lengthSides: { 0: 0 },
                quantityTotal: 10,
            }),
        /lados do estribo/,
    );
    assert.throws(
        () =>
            handleCalculation(rebarData, {
                shape: 'rectangular',
                quantitySide: 2,
                gauge: 5,
                lengthSides: { 0: 20 },
                quantityTotal: 10,
            }),
        /lados do estribo/,
    );
    assert.throws(
        () =>
            handleCalculation(rebarData, {
                shape: 'circular',
                quantitySide: 1,
                gauge: 5,
                lengthSides: { 0: -15 },
                quantityTotal: 10,
            }),
        /raio do estribo/,
    );
});

test('estribos: unknown shape is a validation error, not circular', () => {
    assert.throws(
        () =>
            handleCalculation(rebarData, {
                shape: 'hexagonal',
                quantitySide: 1,
                gauge: 8,
                lengthSides: { 0: 15 },
                quantityTotal: 20,
            }),
        /Formato do estribo inválido/,
    );
});

test('estribos: gauge outside the table is a validation error', () => {
    assert.throws(
        () =>
            handleCalculation(rebarData, {
                shape: 'square',
                quantitySide: 1,
                gauge: 7,
                lengthSides: { 0: 20 },
                quantityTotal: 10,
            }),
        /Bitola inválida/,
    );
});
