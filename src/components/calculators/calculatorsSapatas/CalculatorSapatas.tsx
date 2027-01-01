import { useState } from 'react';
import Header from '../../common/Header';
import Footer from '../../common/Footer';
import FormCalculatorSapatas from './FormCalculatorSapatas';
import ResultsDisplay from './ResultsDisplay';
import {
    useCalculationHistory,
    CalculationHistoryItem,
} from '../../../hooks/useCalculationHistory';
import { CalculationHistory } from '../../common/CalculationHistory';
import { History } from 'lucide-react';
import { calculateSapatas } from './HandleCalculation';
import { formatNumber } from '../../../utils/formatNumber';

export interface SapatasFormData {
    width: number;
    length: number;
    height: number;
    ironBarsPerSapata: number;
    quantityOfSapatas: number;
    gauge: number;
}

export interface SapatasResult {
    weightStirrups: number;
    weightStirrupsLess2: number;
    totalWeight: number;
    status: boolean;
}

function CalculatorSapatas() {
    const initialFormData: SapatasFormData = {
        width: 0,
        length: 0,
        height: 0,
        ironBarsPerSapata: 0,
        quantityOfSapatas: 0,
        gauge: 4.2,
    };

    const [formData, setFormData] = useState<SapatasFormData>(initialFormData);

    const [results, setResults] = useState<SapatasResult>({
        weightStirrups: 0,
        weightStirrupsLess2: 0,
        totalWeight: 0,
        status: false,
    });

    const { history, addToHistory, removeFromHistory, clearHistory } =
        useCalculationHistory('sapatas');

    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    const handleInputChange = (field: keyof SapatasFormData, value: number) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = () => {
        let newResult;
        try {
            newResult = calculateSapatas(formData);
        } catch (error) {
            window.alert(
                error instanceof Error
                    ? error.message
                    : 'Dados inválidos para o cálculo. Verifique os campos e tente novamente.',
            );
            return;
        }

        const {
            width,
            length,
            height,
            gauge,
            ironBarsPerSapata,
            quantityOfSapatas,
        } = formData;
        const { totalWeight } = newResult;

        setResults(newResult);

        const summary = `${quantityOfSapatas} sapata(s) - ${width}x${length}x${height}cm - ${ironBarsPerSapata} ferros - Ø${gauge}mm - ${formatNumber(totalWeight)} kg`;

        addToHistory(formData, newResult, summary);

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const resetForm = () => {
        setFormData(initialFormData);
        setResults({
            weightStirrups: 0,
            weightStirrupsLess2: 0,
            totalWeight: 0,
            status: false,
        }); 
    };

    const loadCalculation = (item: CalculationHistoryItem) => {
        const data = item.data as Partial<
            Record<keyof SapatasFormData, unknown>
        >;
        const toNumber = (value: unknown, fallback: number) => {
            const parsed = Number(value);
            return Number.isFinite(parsed) ? parsed : fallback;
        };

        setFormData({
            width: toNumber(data.width, 0),
            length: toNumber(data.length, 0),
            height: toNumber(data.height, 0),
            ironBarsPerSapata: toNumber(data.ironBarsPerSapata, 0),
            quantityOfSapatas: toNumber(data.quantityOfSapatas, 0),
            gauge: toNumber(data.gauge, initialFormData.gauge),
        });

        const res = item.result as unknown as SapatasResult;
        setResults({
            weightStirrups: res.weightStirrups,
            weightStirrupsLess2: res.weightStirrupsLess2,
            totalWeight: res.totalWeight,
            status: true,
        });

        setIsHistoryOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <main className="grow bg-linear-to-br from-steel-50 to-primary-50 py-8">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="mb-4 flex justify-end print:hidden">
                        <button
                            onClick={() => setIsHistoryOpen(true)}
                            className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-white border-2 border-steel-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all shadow-sm">
                            <History className="w-5 h-5 text-steel-600" />
                            <span className="font-medium text-steel-700">
                                Histórico
                            </span>
                            {history.length > 0 && (
                                <span className="px-2 py-0.5 bg-primary-600 text-white text-xs rounded-full font-bold">
                                    {history.length}
                                </span>
                            )}
                        </button>
                    </div>

                    {results.status ? (
                        <ResultsDisplay
                            formData={formData}
                            results={results}
                            resetForm={resetForm}
                        />
                    ) : (
                        <FormCalculatorSapatas
                            formData={formData}
                            handleInputChange={handleInputChange}
                            handleSubmit={handleSubmit}
                        />
                    )}
                </div>
            </main>
            <Footer />

            <CalculationHistory
                history={history}
                onLoadCalculation={loadCalculation}
                onRemoveItem={removeFromHistory}
                onClearHistory={clearHistory}
                isOpen={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
            />
        </div>
    );
}

export default CalculatorSapatas;
