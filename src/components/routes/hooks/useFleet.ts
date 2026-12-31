import { useState, useEffect } from 'react';
import type { VehicleType } from '../utils/parseErpReport';
import { parseStoredFleet } from '../utils/storedRoutes';
import {
    readStoredJson,
    removeStored,
    writeStoredJson,
} from '../../../utils/safeStorage';

export function useFleet() {
    const [fleet, setFleet] = useState<VehicleType[]>([]);
    const [isFleetModalOpen, setIsFleetModalOpen] = useState(false);

    useEffect(() => {
        setFleet(parseStoredFleet(readStoredJson('logistics_fleet')));
    }, []);

    const saveFleet = (newFleet: VehicleType[]) => {
        setFleet(newFleet);
        writeStoredJson('logistics_fleet', newFleet);
    };

    const clearFleet = () => {
        setFleet([]);
        removeStored('logistics_fleet');
    };

    return {
        fleet,
        isFleetModalOpen,
        setIsFleetModalOpen,
        saveFleet,
        clearFleet,
    };
}
