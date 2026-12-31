import assert from 'node:assert/strict';
import test from 'node:test';
import {
    calculatesNumberOfStirrupsPerColumns,
    calculatesTotalNumberOfBars,
    calculatesTotalNumberOfStirrups,
    calculatesTotalWeightOfBars,
    calculatesTotalWeightOfStirrups,
    calculatesTheTotalSizeOfOneStirrup,
} from '../src/components/calculators/calculatorColunas/HandleCalculation.ts';

// Characterization tests: expected values were computed by hand from the
// current formulas and src/data/rebarData.json (weights in kg/m, overlaps
// in cm). Stirrup count = metersWithStirrup / (spacingCm/100) * columns,
// rounded to a whole number; stirrup weight = count * sizeCm * kg/m / 100,
// rounded to 2 decimals. Bar weight is NOT rounded by the calculation.

const typical = {
    numberOfColumns: 10,
    numberOfIronBars: 4,
    gaugeIronBars: 10,
    metersOfColumns: 3,
    metersHaveStirrup: 3,
    stirrupSpacing: 15,
    stirrupMeasurements: {
        shape: 'rectangular',
        gauge: 4.2,
        lengthSides: { length1: 20, length2: 30 },
    },
    numberOfStirrupsPerColumns: 0,
};

test('colunas: total bars is columns times bars per column', () => {
    assert.equal(calculatesTotalNumberOfBars(typical), 40);
    assert.equal(
        calculatesTotalNumberOfBars({ ...typical, numberOfColumns: 1 }),
        4,
    );
});

test('colunas: bar weight uses gauge table and column meters', () => {
    // 40 bars * 0.628 kg/m * 3 m = 75.36 kg
    assert.equal(calculatesTotalWeightOfBars(typical), 75.36);
    // 6 columns * 6 bars * 0.985 kg/m (gauge 12.5) * 2.5 m = 88.65 kg
    assert.equal(
        calculatesTotalWeightOfBars({
            ...typical,
            numberOfColumns: 6,
            numberOfIronBars: 6,
            gaugeIronBars: 12.5,
            metersOfColumns: 2.5,
        }),
        88.65,
    );
});

test('colunas: stirrup count from spacing, rounded to whole stirrups', () => {
    // 3 m / 0.15 m * 10 columns = 200
    assert.equal(calculatesTotalNumberOfStirrups(typical), 200);
    assert.equal(calculatesNumberOfStirrupsPerColumns(typical), 20);
    // 2.5 m / 0.20 m * 3 columns = 37.5 -> 38; per column 38 / 3 -> 13
    const rounded = {
        ...typical,
        numberOfColumns: 3,
        metersHaveStirrup: 2.5,
        stirrupSpacing: 20,
    };
    assert.equal(calculatesTotalNumberOfStirrups(rounded), 38);
    assert.equal(calculatesNumberOfStirrupsPerColumns(rounded), 13);
});

test('colunas: stirrup size per shape includes twice the overlap', () => {
    // Rectangular: 2*20 + 2*30 + 2*5.5 = 111 cm
    assert.equal(calculatesTheTotalSizeOfOneStirrup(typical), 111);
    // Triangular: 3*25 + 2*5.5 = 86 cm
    assert.equal(
        calculatesTheTotalSizeOfOneStirrup({
            ...typical,
            stirrupMeasurements: {
                shape: 'triangular',
                gauge: 5,
                lengthSides: { length1: 25 },
            },
        }),
        86,
    );
    // Square (fallback branch): 4*20 + 2*8 = 96 cm
    assert.equal(
        calculatesTheTotalSizeOfOneStirrup({
            ...typical,
            stirrupMeasurements: {
                shape: 'square',
                gauge: 8,
                lengthSides: { length1: 20 },
            },
        }),
        96,
    );
    // Circular: 2*pi*15 + 2*6 = 106.2477... cm
    const circular = calculatesTheTotalSizeOfOneStirrup({
        ...typical,
        stirrupMeasurements: {
            shape: 'circular',
            gauge: 6.3,
            lengthSides: { radius: 15 },
        },
    });
    assert.ok(Math.abs(circular - 106.2478) < 0.001);
});

test('colunas: total stirrup weight', () => {
    // 200 stirrups * 111 cm * 0.115 kg/m / 100 = 25.53 kg
    assert.equal(calculatesTotalWeightOfStirrups(typical), 25.53);
});

test('colunas: missing fields default to zero', () => {
    const empty = { numberOfStirrupsPerColumns: 0 };
    assert.equal(calculatesTotalNumberOfBars(empty), 0);
    assert.equal(calculatesTotalWeightOfBars(empty), 0);
});

test('colunas: zero or negative stirrup spacing is a validation error', () => {
    assert.throws(
        () =>
            calculatesTotalNumberOfStirrups({
                ...typical,
                stirrupSpacing: 0,
            }),
        /O espaçamento dos estribos deve ser maior que zero/,
    );
    assert.throws(
        () =>
            calculatesTotalWeightOfStirrups({
                ...typical,
                stirrupSpacing: -15,
            }),
        /O espaçamento dos estribos deve ser maior que zero/,
    );
});

test('colunas: bar gauge outside the table is a validation error', () => {
    assert.throws(
        () => calculatesTotalWeightOfBars({ ...typical, gaugeIronBars: 7 }),
        /Bitola dos ferros inválida/,
    );
});

test('colunas: stirrup gauge outside the table is a validation error', () => {
    const data = {
        ...typical,
        stirrupMeasurements: {
            shape: 'rectangular',
            gauge: 7,
            lengthSides: { length1: 20, length2: 30 },
        },
    };
    assert.throws(
        () => calculatesTheTotalSizeOfOneStirrup(data),
        /Bitola do estribo inválida/,
    );
    assert.throws(
        () => calculatesTotalWeightOfStirrups(data),
        /Bitola do estribo inválida/,
    );
});

test('colunas: unknown stirrup shape is a validation error', () => {
    assert.throws(
        () =>
            calculatesTheTotalSizeOfOneStirrup({
                ...typical,
                stirrupMeasurements: {
                    shape: 'hexagonal',
                    gauge: 4.2,
                    lengthSides: { length1: 20 },
                },
            }),
        /Formato do estribo inválido/,
    );
});
