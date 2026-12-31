import { useState, useEffect } from 'react';
import type { RestrictionsMap, CustomerRestriction } from '../types';
import { cleanCode } from '../utils/formatters';
import { parseStoredRestrictions } from '../utils/storedRoutes';
import { readStoredJson, writeStoredJson } from '../../../utils/safeStorage';

export function useRestrictions() {
    const [restrictions, setRestrictions] = useState<RestrictionsMap>({});
    const [isRestrictionsModalOpen, setIsRestrictionsModalOpen] =
        useState(false);

    useEffect(() => {
        setRestrictions(
            parseStoredRestrictions(readStoredJson('customerRestrictions')),
        );
    }, []);

    const saveRestriction = (form: CustomerRestriction) => {
        if (!form.code.trim()) return;
        const cleanedCode = cleanCode(form.code);
        const updated = {
            ...restrictions,
            [cleanedCode]: { ...form, code: cleanedCode },
        };
        setRestrictions(updated);
        writeStoredJson('customerRestrictions', updated);
    };

    const deleteRestriction = (code: string) => {
        const updated = { ...restrictions };
        delete updated[code];
        setRestrictions(updated);
        writeStoredJson('customerRestrictions', updated);
    };

    return {
        restrictions,
        isRestrictionsModalOpen,
        setIsRestrictionsModalOpen,
        saveRestriction,
        deleteRestriction,
    };
}
