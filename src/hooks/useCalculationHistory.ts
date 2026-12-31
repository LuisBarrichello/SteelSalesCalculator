import { useEffect, useState } from 'react';
import {
    readStoredText,
    removeStored,
    writeStoredJson,
} from '../utils/safeStorage';
import {
    MAX_HISTORY_ITEMS,
    parseCalculationHistory,
} from './calculationHistoryStorage';

export type CalculationData = Record<string, unknown>;

export type CalculationResult = Record<string, unknown>;

export type CalculatorType =
    | 'bobininhas'
    | 'sapatas'
    | 'estribos'
    | 'colunas'
    | 'dobras'
    | 'cortes-especiais'
    | 'perfil-w';

export interface CalculationHistoryItem {
    id: string;
    date: string;
    timestamp: number;
    type: CalculatorType;
    data: CalculationData;
    result: CalculationResult;
    summary: string;
}

export function useCalculationHistory(calculatorType: CalculatorType) {
    const storageKey = `ssc_history_${calculatorType}`;

    const [history, setHistory] = useState<CalculationHistoryItem[]>([]);

    useEffect(() => {
        setHistory(parseCalculationHistory(readStoredText(storageKey)));
    }, [storageKey]);

    const addToHistory = (data: object, result: object, summary: string) => {
        const newItem: CalculationHistoryItem = {
            id: Date.now().toString(),
            date: new Date().toLocaleString('pt-BR'),
            timestamp: Date.now(),
            type: calculatorType,
            data: { ...data },
            result: { ...result },
            summary,
        };

        const updatedHistory = [newItem, ...history].slice(
            0,
            MAX_HISTORY_ITEMS,
        );

        setHistory(updatedHistory);
        writeStoredJson(storageKey, updatedHistory);
    };

    const removeFromHistory = (id: string) => {
        const updatedHistory = history.filter((item) => item.id !== id);
        setHistory(updatedHistory);
        writeStoredJson(storageKey, updatedHistory);
    };

    const clearHistory = () => {
        setHistory([]);
        removeStored(storageKey);
    };

    const getHistoryItem = (id: string) => {
        return history.find((item) => item.id === id);
    };

    return {
        history,
        addToHistory,
        removeFromHistory,
        clearHistory,
        getHistoryItem,
    };
}
