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
