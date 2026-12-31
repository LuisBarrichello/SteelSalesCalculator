import assert from 'node:assert/strict';
import test from 'node:test';
import { handleCalculation } from '../src/components/calculators/calculatorBobininhas/HandleCalculation.ts';

// Characterization tests: expected values were computed by hand from the
// current formula and src/data/weightMetroLinearCoil.json (weight in kg per
// linear meter of the full 1200 mm coil). Without cuts, weight = meters *
// kg/m * coils. With cuts, each cut weighs kg/m / 1200 * cutWidthMm *
// meters * coils, rounded to 2 decimals per cut. The table below mirrors
// the JSON the component passes in.
const dataCoil = {
    bgl: [
        { thickness: '0.43', weight: 3.7 },
        { thickness: '0.50', weight: 4.4 },
        { thickness: '0.65', weight: 5.7 },
        { thickness: '0.80', weight: 7.43 },
    ],
    azul: [
        { thickness: '0.43', weight: 3.95 },
        { thickness: '0.50', weight: 4.65 },
    ],
    branca: [
        { thickness: '0.43', weight: 4 },
        { thickness: '0.50', weight: 4.65 },
    ],
};

const base = {
    quantityOfCuts: 0,
    qualityOfMaterial: 'bgl',
    thickness: 0.5,
    quantityOfMeters: 100,
    quantityOfCoil: 2,
    hasCuts: false,
    cuts: {},
};

test('bobininhas: full coil without cuts', () => {
    // 100 m * 4.40 kg/m * 2 coils = 880 kg
    assert.deepEqual(handleCalculation(base, dataCoil), [880]);
});

test('bobininhas: other material and thickness without cuts', () => {
    // 50 m * 3.95 kg/m * 1 coil = 197.5 kg
    assert.deepEqual(
        handleCalculation(
            {
                ...base,
                qualityOfMaterial: 'azul',
                thickness: 0.43,
                quantityOfMeters: 50,
                quantityOfCoil: 1,
            },
            dataCoil,
        ),
        [197.5],
    );
});

test('bobininhas: cuts split the coil weight by width', () => {
    // bgl 0.80 = 7.43 kg/m; 10 m, 1 coil:
    // 300 mm -> 7.43/1200*300*10 = 18.575 -> 18.57 (toFixed rounding)
    // 600 mm -> 7.43/1200*600*10 = 37.15
    assert.deepEqual(
        handleCalculation(
            {
                ...base,
                quantityOfCuts: 3,
                thickness: 0.8,
                quantityOfMeters: 10,
                quantityOfCoil: 1,
                hasCuts: true,
                cuts: { 0: 300, 1: 300, 2: 600 },
            },
            dataCoil,
        ),
        [18.57, 18.57, 37.15],
    );
});

test('bobininhas: single 1200 mm cut equals the full coil weight', () => {
    // 20 m * 4.65 kg/m * 3 coils = 279 kg
    assert.deepEqual(
        handleCalculation(
            {
                ...base,
                quantityOfCuts: 1,
                qualityOfMaterial: 'branca',
                quantityOfMeters: 20,
                quantityOfCoil: 3,
                hasCuts: true,
                cuts: { 0: 1200 },
            },
            dataCoil,
        ),
        [279],
    );
});

test('bobininhas: cuts are ignored when quantity of cuts is zero', () => {
    assert.deepEqual(
        handleCalculation({ ...base, cuts: { 0: 500 } }, dataCoil),
        [880],
    );
});

// Current behavior, documented for the future validation step: cuts that do
// not add up to 1200 mm throw a Portuguese error, while an unknown material
// or thickness silently returns undefined. These tests pin today's behavior
// only; the validation part may change them deliberately.
test('bobininhas: current behavior throws when cuts do not total 1200 mm', () => {
    assert.throws(
        () =>
            handleCalculation(
                {
                    ...base,
                    quantityOfCuts: 2,
                    hasCuts: true,
                    cuts: { 0: 500, 1: 500 },
                },
                dataCoil,
            ),
        /Largura dos cortes deve ser igual a 1200mm/,
    );
});

test('bobininhas: current behavior returns undefined for unknown material or thickness', () => {
    assert.equal(
        handleCalculation({ ...base, qualityOfMaterial: 'verde' }, dataCoil),
        undefined,
    );
    assert.equal(
        handleCalculation({ ...base, thickness: 0.9 }, dataCoil),
        undefined,
    );
});
