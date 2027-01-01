// Shared input guards for the legacy calculators. Messages are shown to
// sellers, so callers pass the Portuguese text for each field.

export const requirePositive = (value: number, message: string): number => {
    if (!Number.isFinite(value) || value <= 0) {
        throw new Error(message);
    }
    return value;
};

export const requirePositiveInteger = (
    value: number,
    message: string,
): number => {
    if (!Number.isFinite(value) || !Number.isInteger(value) || value <= 0) {
        throw new Error(message);
    }
    return value;
};

export const requireNonNegativeInteger = (
    value: number,
    message: string,
): number => {
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
        throw new Error(message);
    }
    return value;
};
