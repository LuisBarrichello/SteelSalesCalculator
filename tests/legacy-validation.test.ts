import assert from 'node:assert/strict';
import test from 'node:test';
import {
    calculatesTheTotalSizeOfOneStirrup,
    validateColunasInput,
} from '../src/components/calculators/calculatorColunas/HandleCalculation.ts';
import { handleCalculation as calculateBobininhas } from '../src/components/calculators/calculatorBobininhas/HandleCalculation.ts';
import { handleCalculation as calculateBending } from '../src/components/calculators/calculatorDobrasEspeciais/HandleCalculation.ts';

// Part 8: remaining input validations for the legacy calculators. Valid
// inputs keep the exact values pinned by the characterization tests; these
// tests only cover inputs that used to produce NaN, Infinity, negative or
// silently wrong results.

const typicalColumn = {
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

test('colunas: valid input passes validation', () => {
    assert.doesNotThrow(() => validateColunasInput(typicalColumn));
});

test('colunas: zero, negative or fractional counts are validation errors', () => {
    assert.throws(
        () => validateColunasInput({ ...typicalColumn, numberOfColumns: 0 }),
        /quantidade de colunas/,
    );
    assert.throws(
        () =>
            validateColunasInput({ ...typicalColumn, numberOfIronBars: 2.5 }),
        /ferros por coluna/,
    );
    assert.throws(
        () => validateColunasInput({ ...typicalColumn, metersOfColumns: 0 }),
        /metros das colunas/,
    );
    assert.throws(
        () => validateColunasInput({ ...typicalColumn, metersHaveStirrup: -1 }),
        /metros com estribo/,
    );
});

test('colunas: stirrup meters cannot exceed column meters', () => {
    assert.throws(
        () =>
            validateColunasInput({
                ...typicalColumn,
                metersOfColumns: 3,
                metersHaveStirrup: 4,
            }),
        /não podem ser maiores/,
    );
});

test('colunas: zero or negative stirrup sides are validation errors', () => {
    assert.throws(
        () =>
            calculatesTheTotalSizeOfOneStirrup({
                ...typicalColumn,
                stirrupMeasurements: {
                    shape: 'rectangular',
                    gauge: 4.2,
                    lengthSides: { length1: 20, length2: 0 },
                },
            }),
        /lados do estribo/,
    );
    assert.throws(
        () =>
            calculatesTheTotalSizeOfOneStirrup({
                ...typicalColumn,
                stirrupMeasurements: {
                    shape: 'circular',
                    gauge: 4.2,
                    lengthSides: { radius: 0 },
                },
            }),
        /raio do estribo/,
    );
});

const dataCoil = {
    bgl: [
        { thickness: '0.43', weight: 3.7 },
        { thickness: '0.50', weight: 4.4 },
    ],
};

const coilBase = {
    quantityOfCuts: 0,
    qualityOfMaterial: 'bgl',
    thickness: 0.5,
    quantityOfMeters: 100,
    quantityOfCoil: 2,
    hasCuts: false,
    cuts: {},
};

test('bobininhas: zero or negative meters and coils are validation errors', () => {
    assert.throws(
        () => calculateBobininhas({ ...coilBase, quantityOfMeters: 0 }, dataCoil),
        /quantidade de metros/,
    );
    assert.throws(
        () => calculateBobininhas({ ...coilBase, quantityOfCoil: 0 }, dataCoil),
        /quantidade de bobinas/,
    );
    assert.throws(
        () => calculateBobininhas({ ...coilBase, quantityOfCoil: 1.5 }, dataCoil),
        /quantidade de bobinas/,
    );
    assert.throws(
        () => calculateBobininhas({ ...coilBase, quantityOfCuts: -1 }, dataCoil),
        /quantidade de cortes/,
    );
});

test('bobininhas: negative cut cannot hide inside a 1200 mm total', () => {
    // 1300 + (-100) = 1200 used to pass the sum check and produce a
    // negative weight for the second cut.
    assert.throws(
        () =>
            calculateBobininhas(
                {
                    ...coilBase,
                    quantityOfCuts: 2,
                    hasCuts: true,
                    cuts: { 0: 1300, 1: -100 },
                },
                dataCoil,
            ),
        /largura de cada corte/,
    );
});

test('bobininhas: missing cut widths are a validation error', () => {
    assert.throws(
        () =>
            calculateBobininhas(
                {
                    ...coilBase,
                    quantityOfCuts: 3,
                    hasCuts: true,
                    cuts: { 0: 600, 1: 600 },
                },
                dataCoil,
            ),
        /largura de todos os cortes/,
    );
});

const bendingBase = {
    profileType: 'udc' as const,
    thickness: 3,
    length: 6,
    quantity: 1,
    B: 50,
    A: 50,
    a: 0,
    L1: 0,
    L2: 0,
};

test('dobras: valid UDC keeps the known result', () => {
    // Developed width 50 + 50 + 50 - 4*3 = 138 mm; weight/m2 = ceil(23.55)
    // = 24; unit weight 138 * 24 * 6 / 1000 = 19.872 kg.
    const result = calculateBending(bendingBase);
    assert.equal(result.developedWidth, 138);
    assert.equal(result.unitWeight, 19.872);
    assert.equal(result.totalWeight, 19.87);
});

test('dobras: unknown profile and thickness are validation errors', () => {
    assert.throws(
        () =>
            calculateBending({
                ...bendingBase,
                profileType: 'z' as typeof bendingBase.profileType,
            }),
        /Tipo de perfil inválido/,
    );
    assert.throws(
        () => calculateBending({ ...bendingBase, thickness: 5 }),
        /Espessura inválida/,
    );
});

test('dobras: length, quantity and dimensions are validated', () => {
    assert.throws(
        () => calculateBending({ ...bendingBase, length: 0 }),
        /comprimento deve ser maior que zero/,
    );
    assert.throws(
        () => calculateBending({ ...bendingBase, length: 7 }),
        /Comprimento máximo: 6 metros/,
    );
    assert.throws(
        () => calculateBending({ ...bendingBase, quantity: 0 }),
        /quantidade deve ser um número inteiro/,
    );
    assert.throws(
        () => calculateBending({ ...bendingBase, quantity: 1.5 }),
        /quantidade deve ser um número inteiro/,
    );
    assert.throws(
        () => calculateBending({ ...bendingBase, B: 0 }),
        /base \(B\)/,
    );
    assert.throws(
        () =>
            calculateBending({
                ...bendingBase,
                profileType: 'enrijecido',
                a: 0,
            }),
        /flange \(a\)/,
    );
    assert.throws(
        () =>
            calculateBending({
                ...bendingBase,
                profileType: 'l',
                L1: 50,
                L2: 0,
            }),
        /medida L2/,
    );
});

test('dobras: profile too small for the thickness is a validation error', () => {
    // Gross width 10 + 10 + 10 = 30 mm, discount 4 * 9.5 = 38 mm would
    // give a negative developed width and negative weight.
    assert.throws(
        () =>
            calculateBending({
                ...bendingBase,
                thickness: 9.5,
                B: 10,
                A: 10,
            }),
        /pequenas demais para a espessura/,
    );
});
