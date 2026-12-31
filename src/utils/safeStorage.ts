// localStorage access that never throws: a full quota, a blocked storage
// or corrupted content must not break a calculation or a screen.

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readStoredText(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch (error) {
        console.error(`Failed to read "${key}" from localStorage:`, error);
        return null;
    }
}

export function readStoredJson(key: string): unknown {
    const raw = readStoredText(key);
    if (raw === null) return null;
    try {
        return JSON.parse(raw) as unknown;
    } catch (error) {
        console.error(`Failed to parse "${key}" from localStorage:`, error);
        return null;
    }
}

export function writeStoredText(key: string, value: string): boolean {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch (error) {
        console.error(`Failed to write "${key}" to localStorage:`, error);
        return false;
    }
}

export function writeStoredJson(key: string, value: unknown): boolean {
    return writeStoredText(key, JSON.stringify(value));
}

export function removeStored(key: string): void {
    try {
        localStorage.removeItem(key);
    } catch (error) {
        console.error(`Failed to remove "${key}" from localStorage:`, error);
    }
}
