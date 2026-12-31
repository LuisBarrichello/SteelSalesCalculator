import type {
    SapatasFormData,
    SapatasResult,
} from './CalculatorSapatas';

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
    barsPerStirrup: number,
    qtySapatas: number,
): number => {
    const stirrupsPerSapata = barsPerStirrup / 2;
    const totalLength = side1 * 2 + side2 * 2 + OVERLAPS[gauge] * 2;

    const weight =
        (totalLength *
            REBAR_WEIGHTS[gauge] *
            stirrupsPerSapata *
            qtySapatas) /
        100;

    return parseFloat(weight.toFixed(2));
};

export const calculateSapatas = (
    formData: SapatasFormData,
): SapatasResult | null => {
    const {
        width,
        length,
        height,
        gauge,
        ironBarsPerSapata,
        quantityOfSapatas,
    } = formData;

    if (
        width <= 0 ||
        length <= 0 ||
        height <= 0 ||
        ironBarsPerSapata <= 0 ||
        quantityOfSapatas <= 0
    ) {
        return null;
    }

    const weightStirrups = calculateStirrupWeight(
        width,
        height,
        gauge,
        ironBarsPerSapata,
        quantityOfSapatas,
    );

    const weightStirrupsLess2 = calculateStirrupWeight(
        length,
        height - 2,
        gauge,
        ironBarsPerSapata,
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
