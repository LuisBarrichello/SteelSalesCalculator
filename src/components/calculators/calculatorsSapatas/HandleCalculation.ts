import type {
    SapatasFormData,
    SapatasResult,
} from './CalculatorSapatas';
import {
    requirePositive,
    requirePositiveInteger,
} from '../../../utils/inputValidation.ts';

const REBAR_WEIGHTS: { [key: number]: number } = {
    4.2: 0.115,
    5: 0.157,
    6.3: 0.25,
    8: 0.398,
    10: 0.628,
    12.5: 0.985,
    16: 1.61,
    20: 2.55,
};

const OVERLAPS: { [key: number]: number } = {
    4.2: 5.5,
    5: 5.5,
    6.3: 6,
    8: 8,
    10: 10,
    12.5: 12,
    16: 16,
    20: 20,
};

export const calculateStirrupWeight = (
    side1: number,
    side2: number,
    gauge: number,
    stirrupsInDirection: number,
    qtySapatas: number,
): number => {
    const totalLength = side1 * 2 + side2 * 2 + OVERLAPS[gauge] * 2;

    const weight =
        (totalLength *
            REBAR_WEIGHTS[gauge] *
            stirrupsInDirection *
            qtySapatas) /
        100;

    return parseFloat(weight.toFixed(2));
};

export const calculateSapatas = (
    formData: SapatasFormData,
): SapatasResult => {
    const {
        width,
        length,
        height,
        gauge,
        ironBarsPerSapata,
        quantityOfSapatas,
    } = formData;

    requirePositive(width, 'A largura da sapata deve ser maior que zero.');
    requirePositive(
        length,
        'O comprimento da sapata deve ser maior que zero.',
    );
    // The second direction uses height - 2 cm, so height must exceed 2 cm
    // for that side to exist.
    if (!Number.isFinite(height) || height <= 2) {
        throw new Error('A altura da sapata deve ser maior que 2 cm.');
    }
    requirePositiveInteger(
        ironBarsPerSapata,
        'A quantidade de ferros por sapata deve ser um número inteiro maior que zero.',
    );
    requirePositiveInteger(
        quantityOfSapatas,
        'A quantidade de sapatas deve ser um número inteiro maior que zero.',
    );
    if (REBAR_WEIGHTS[gauge] === undefined || OVERLAPS[gauge] === undefined) {
        throw new Error('Bitola inválida. Selecione uma bitola da tabela.');
    }

    // Odd bar counts are valid: the bars cross between the two directions,
    // e.g. 5 bars = 3 in the first direction (width x height) and 2 in the
    // second (length x height - 2). The extra bar goes to the first
    // direction; even counts split evenly, as before.
    const stirrupsFirstDirection = Math.ceil(ironBarsPerSapata / 2);
    const stirrupsSecondDirection = Math.floor(ironBarsPerSapata / 2);

    const weightStirrups = calculateStirrupWeight(
        width,
        height,
        gauge,
        stirrupsFirstDirection,
        quantityOfSapatas,
    );

    const weightStirrupsLess2 = calculateStirrupWeight(
        length,
        height - 2,
        gauge,
        stirrupsSecondDirection,
        quantityOfSapatas,
    );

    const totalWeight = weightStirrups + weightStirrupsLess2;

    return {
        weightStirrups,
        weightStirrupsLess2,
        totalWeight,
        status: true,
    };
};
