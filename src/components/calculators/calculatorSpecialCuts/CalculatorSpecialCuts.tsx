import { useEffect, useRef, useState } from 'react';
import {
    Calculator,
    History,
    Plus,
    Printer,
    RotateCcw,
    Scissors,
    Trash2,
} from 'lucide-react';
import Header from '../../common/Header';
import { Button } from '../../common/buttons/Button';
import Footer from '../../common/Footer';
import { CalculationHistory } from '../../common/CalculationHistory';
import {
    CalculationHistoryItem,
    useCalculationHistory,
} from '../../../hooks/useCalculationHistory';
import { formatNumber } from '../../../utils/formatNumber';
import {
    parseDecimalInput,
    parseDecimalInputOrNaN,
} from '../../../utils/parseNumberInput';
import { formatNumberInputValue } from '../../../utils/numberInputDisplay';
import { useSelectAllOnFocus } from '../../../hooks/useSelectAllOnFocus';
import {
    calculateNesting,
    DEFAULT_NESTING_OPTIONS,
    MATERIAL_LABELS,
    MaterialType,
    NestingOptions,
    NestingResult,
    PieceInput,
    ProcessSuggestion,
    resolveThicknessSelection,
    SHEET_SIZES,
    suggestProcess,
    thicknessPresetsForMaterial,
    ThicknessSelection,
    WeightPerM2,
    weightPerM2,
} from './nesting';
import SheetPlanSvg from './SheetPlanSvg';

type SheetChoice = 'auto' | number;

interface SpecialCutsForm {
    material: MaterialType;
    thicknessMm: number;
    thicknessSelection: ThicknessSelection;
    sheetChoice: SheetChoice;
    pieces: PieceInput[];
    options: NestingOptions;
}

interface SpecialCutsResult {
    nesting: NestingResult;
    process: ProcessSuggestion;
    weight: WeightPerM2;
    calculatedAt: string;
}

let nextPieceId = 1;
function newPiece(partial: Partial<PieceInput> = {}): PieceInput {
    const id = `piece-${nextPieceId}`;
    nextPieceId += 1;
    return {
        id,
        name: 'Placa',
        widthMm: 300,
        lengthMm: 250,
        quantity: 1,
        hasHoles: false,
        ...partial,
    };
}

const INITIAL_FORM: SpecialCutsForm = {
    material: 'preta',
    thicknessMm: 9.5,
    thicknessSelection: 'preset',
    sheetChoice: 'auto',
    pieces: [newPiece({ quantity: 8 })],
    options: { ...DEFAULT_NESTING_OPTIONS },
};

// Same field styling as the legacy calculators' shared FormInput.
const inputClass =
    'w-full px-4 py-3 rounded-lg border-2 border-steel-200 hover:border-steel-300 transition-all bg-white text-steel-900 placeholder:text-steel-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent';
const selectClass = `${inputClass} cursor-pointer`;
const labelClass = 'block text-sm font-medium text-steel-700 mb-1';

interface NumberFieldProps {
    id: string;
    label: string;
    value: number;
    step?: string;
    min?: string;
    required?: boolean;
    onChange: (value: number) => void;
}

function NumberField({
    id,
    label,
    value,
    step,
    min,
    required,
    onChange,
}: NumberFieldProps) {
    // Keep the typed text locally so "4," survives while typing; sync
    // when the value changes from outside (history restore, reset).
    const [text, setText] = useState(() => formatNumberInputValue(value));
    const selectAllOnFocus = useSelectAllOnFocus();
    useEffect(() => {
        setText((previous) => {
            if (!Number.isFinite(value)) {
                // Reset/restore to an unset value clears the field,
                // but text still being typed is left alone.
                return parseDecimalInput(previous) === null ? previous : '';
            }
            return parseDecimalInput(previous) === value
                ? previous
                : formatNumberInputValue(value);
        });
    }, [value]);
    return (
        <div>
            <label htmlFor={id} className={labelClass}>
                {label}
                {required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
                id={id}
                type="text"
                inputMode={step === '1' ? 'numeric' : 'decimal'}
                className={inputClass}
                value={text}
                placeholder="0"
                {...selectAllOnFocus}
                step={step ?? 'any'}
                min={min ?? '0'}
                onChange={(event) => {
                    setText(event.target.value);
                    onChange(parseDecimalInputOrNaN(event.target.value));
                }}
            />
        </div>
    );
}

function CalculatorSpecialCuts() {
    const [form, setForm] = useState<SpecialCutsForm>(INITIAL_FORM);
    const [result, setResult] = useState<SpecialCutsResult | null>(null);
    const [resultForm, setResultForm] = useState<SpecialCutsForm | null>(null);
    const [errors, setErrors] = useState<string[]>([]);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const resultRef = useRef<HTMLDivElement>(null);

    const { history, addToHistory, removeFromHistory, clearHistory } =
        useCalculationHistory('cortes-especiais');

    const updatePiece = (id: string, patch: Partial<PieceInput>) => {
        setForm((current) => ({
            ...current,
            pieces: current.pieces.map((piece) =>
                piece.id === id ? { ...piece, ...patch } : piece,
            ),
        }));
    };

    const removePiece = (id: string) => {
        setForm((current) => ({
            ...current,
            pieces:
                current.pieces.length > 1
                    ? current.pieces.filter((piece) => piece.id !== id)
                    : current.pieces,
        }));
    };

    const updateOptions = (patch: Partial<NestingOptions>) => {
        setForm((current) => ({
            ...current,
            options: { ...current.options, ...patch },
        }));
    };

    const updateMaterial = (material: MaterialType) => {
        setForm((current) => ({
            ...current,
            material,
            // Preserve the numeric thickness; it only remains a preset when
            // the new material has that exact table value.
            thicknessSelection: resolveThicknessSelection(
                material,
                current.thicknessMm,
                current.thicknessSelection,
            ),
        }));
    };

    const updateThicknessSelection = (value: string) => {
        if (value === 'custom') {
            setForm((current) => ({
                ...current,
                thicknessSelection: 'custom',
            }));
            return;
        }
        setForm((current) => ({
            ...current,
            thicknessMm: Number(value),
            thicknessSelection: 'preset',
        }));
    };

    const handleCalculate = () => {
        const validationErrors: string[] = [];
        if (!(form.thicknessMm > 0)) {
            validationErrors.push('Informe uma espessura maior que zero.');
        }
        const validPieces = form.pieces.filter(
            (piece) =>
                piece.widthMm > 0 &&
                piece.lengthMm > 0 &&
                Math.floor(piece.quantity) > 0,
        );
        if (validPieces.length === 0) {
            validationErrors.push(
                'Informe ao menos uma peça com largura, comprimento e quantidade maiores que zero.',
            );
        }
        setErrors(validationErrors);
        if (validationErrors.length > 0) {
            setResult(null);
            return;
        }

        const sheet =
            form.sheetChoice === 'auto'
                ? 'auto'
                : SHEET_SIZES[form.sheetChoice];
        const nesting = calculateNesting(form.pieces, sheet, form.options);
        const process = suggestProcess(
            form.thicknessMm,
            validPieces.some((piece) => piece.hasHoles),
        );
        const weight = weightPerM2(form.material, form.thicknessMm);
        const calculated: SpecialCutsResult = {
            nesting,
            process,
            weight,
            calculatedAt: new Date().toLocaleString('pt-BR'),
        };
        setResult(calculated);
        setResultForm(form);

        const totalPieces = validPieces.reduce(
            (sum, piece) => sum + Math.floor(piece.quantity),
            0,
        );
        addToHistory(
            form,
            calculated,
            `${totalPieces} peça(s) | ${MATERIAL_LABELS[form.material]} ${formatNumber(form.thicknessMm)} mm | ${process.label} — ${nesting.sheetCount} chapa(s) ${nesting.sheetSize.label}, aproveitamento ${formatNumber(nesting.utilizationPct, 1)}%`,
        );
        window.setTimeout(
            () => resultRef.current?.scrollIntoView({ behavior: 'smooth' }),
            50,
        );
    };

    const resetForm = () => {
        setForm({ ...INITIAL_FORM, pieces: [newPiece({ quantity: 8 })] });
        setResult(null);
        setResultForm(null);
        setErrors([]);
    };

    const loadCalculation = (item: CalculationHistoryItem) => {
        const savedForm = item.data as unknown as SpecialCutsForm;
        const normalizedForm: SpecialCutsForm = {
            ...savedForm,
            // History saved before the dropdown has no selection field.
            // Infer it without changing the saved numeric thickness.
            thicknessSelection: resolveThicknessSelection(
                savedForm.material,
                savedForm.thicknessMm,
                savedForm.thicknessSelection,
            ),
        };
        setForm(normalizedForm);
        setResultForm(normalizedForm);
        setResult(item.result as unknown as SpecialCutsResult);
        setErrors([]);
        setIsHistoryOpen(false);
    };

    const thicknessPresets = thicknessPresetsForMaterial(form.material);
    const isCustomThickness = form.thicknessSelection === 'custom';

    return (
        <div className="min-h-screen flex flex-col print:min-h-0">
            <Header />
            <main className="grow bg-linear-to-br from-steel-50 to-primary-50 py-8 print:bg-none print:py-0">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 print:max-w-none print:px-0">
                    <div className="mb-4 flex justify-end print:hidden">
                        <button
                            type="button"
                            onClick={() => setIsHistoryOpen(true)}
                            className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-white border-2 border-steel-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-all shadow-sm"
                        >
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

                    {/* Form */}
                    <section
                        aria-label="Dados do corte"
                        className="print:hidden bg-white rounded-2xl shadow-xl overflow-hidden mb-6"
                    >
                        <div className="bg-linear-to-r from-steel-700 to-steel-900 px-6 py-8 sm:px-8">
                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                                    <Scissors className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold text-white">
                                        Cortes Especiais
                                    </h1>
                                    <p className="text-steel-300 mt-1">
                                        Quantas chapas, como as placas se
                                        distribuem, aproveitamento, sobras e
                                        plano de corte.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 sm:p-8 space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                            <div>
                                <label
                                    htmlFor="material"
                                    className={labelClass}
                                >
                                    Material
                                    <span className="text-red-500 ml-1">*</span>
                                </label>
                                <select
                                    id="material"
                                    className={selectClass}
                                    value={form.material}
                                    onChange={(event) =>
                                        updateMaterial(
                                            event.target.value as MaterialType,
                                        )
                                    }
                                >
                                    {(
                                        Object.keys(
                                            MATERIAL_LABELS,
                                        ) as MaterialType[]
                                    ).map((material) => (
                                        <option key={material} value={material}>
                                            {MATERIAL_LABELS[material]}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label
                                    htmlFor="thickness"
                                    className={labelClass}
                                >
                                    Espessura
                                    <span className="text-red-500 ml-1">*</span>
                                </label>
                                <select
                                    id="thickness"
                                    className={selectClass}
                                    value={
                                        isCustomThickness
                                            ? 'custom'
                                            : String(form.thicknessMm)
                                    }
                                    onChange={(event) =>
                                        updateThicknessSelection(
                                            event.target.value,
                                        )
                                    }
                                >
                                    {thicknessPresets.map((entry) => (
                                        <option
                                            key={entry.thicknessMm}
                                            value={entry.thicknessMm}
                                        >
                                            {entry.designation} —{' '}
                                            {formatNumber(entry.thicknessMm)}{' '}
                                            mm
                                        </option>
                                    ))}
                                    <option value="custom">
                                        Outra espessura
                                    </option>
                                </select>
                                {isCustomThickness && (
                                    <div className="mt-3">
                                        <NumberField
                                            id="custom-thickness"
                                            label="Outra espessura (mm)"
                                            required
                                            value={form.thicknessMm}
                                            onChange={(thicknessMm) =>
                                                setForm((current) => ({
                                                    ...current,
                                                    thicknessMm,
                                                    thicknessSelection:
                                                        'custom',
                                                }))
                                            }
                                        />
                                        {form.material === 'xadrez' && (
                                            <p className="mt-1 text-xs text-steel-500">
                                                Sem tabela de espessuras
                                                confirmada para chapa xadrez;
                                                informe a espessura
                                                manualmente.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                            <div>
                                <label
                                    htmlFor="sheet-size"
                                    className={labelClass}
                                >
                                    Tamanho da chapa
                                    <span className="text-red-500 ml-1">*</span>
                                </label>
                                <select
                                    id="sheet-size"
                                    className={selectClass}
                                    value={String(form.sheetChoice)}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            sheetChoice:
                                                event.target.value === 'auto'
                                                    ? 'auto'
                                                    : Number(
                                                          event.target.value,
                                                      ),
                                        }))
                                    }
                                >
                                    <option value="auto">
                                        Automático (menor área total)
                                    </option>
                                    {SHEET_SIZES.map((sheet, index) => (
                                        <option key={sheet.label} value={index}>
                                            {sheet.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                        <h2 className="text-lg font-semibold text-steel-900 mb-4 flex items-center gap-2 print:mb-2 print:text-sm">
                            <div className="w-1 h-6 bg-steel-600 rounded-full print:h-4"></div>
                            Peças
                        </h2>
                        <div className="space-y-4">
                            {form.pieces.map((piece, index) => (
                                <fieldset
                                    key={piece.id}
                                    className="bg-steel-50 border-2 border-steel-200 rounded-xl p-4"
                                >
                                    <legend className="px-1 text-sm font-medium text-steel-700">
                                        Peça {index + 1}
                                    </legend>
                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                        <div className="col-span-2 md:col-span-1">
                                            <label
                                                htmlFor={`${piece.id}-name`}
                                                className={labelClass}
                                            >
                                                Nome
                                            </label>
                                            <input
                                                id={`${piece.id}-name`}
                                                type="text"
                                                className={inputClass}
                                                value={piece.name}
                                                onChange={(event) =>
                                                    updatePiece(piece.id, {
                                                        name: event.target
                                                            .value,
                                                    })
                                                }
                                            />
                                        </div>
                                        <NumberField
                                            id={`${piece.id}-width`}
                                            label="Largura (mm)"
                                            required
                                            value={piece.widthMm}
                                            onChange={(value) =>
                                                updatePiece(piece.id, {
                                                    widthMm: value,
                                                })
                                            }
                                        />
                                        <NumberField
                                            id={`${piece.id}-length`}
                                            label="Comprimento (mm)"
                                            required
                                            value={piece.lengthMm}
                                            onChange={(value) =>
                                                updatePiece(piece.id, {
                                                    lengthMm: value,
                                                })
                                            }
                                        />
                                        <NumberField
                                            id={`${piece.id}-quantity`}
                                            label="Quantidade"
                                            required
                                            value={piece.quantity}
                                            step="1"
                                            min="1"
                                            onChange={(value) =>
                                                updatePiece(piece.id, {
                                                    quantity: value,
                                                })
                                            }
                                        />
                                        <div className="flex items-end gap-2">
                                            <label
                                                htmlFor={`${piece.id}-holes`}
                                                className="cursor-pointer flex items-center gap-2 text-sm font-medium text-steel-700 pb-2"
                                            >
                                                <input
                                                    id={`${piece.id}-holes`}
                                                    type="checkbox"
                                                    className="cursor-pointer w-4 h-4"
                                                    checked={piece.hasHoles}
                                                    onChange={(event) =>
                                                        updatePiece(piece.id, {
                                                            hasHoles:
                                                                event.target
                                                                    .checked,
                                                        })
                                                    }
                                                />
                                                Tem furos
                                            </label>
                                            <button
                                                type="button"
                                                aria-label={`Remover peça ${index + 1}`}
                                                onClick={() =>
                                                    removePiece(piece.id)
                                                }
                                                className="cursor-pointer ml-auto p-2 text-steel-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                    {piece.hasHoles && (
                                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-3">
                                            <NumberField
                                                id={`${piece.id}-hole-count`}
                                                label="Qtd. de furos"
                                                value={piece.holeCount ?? NaN}
                                                step="1"
                                                onChange={(value) =>
                                                    updatePiece(piece.id, {
                                                        holeCount: value,
                                                    })
                                                }
                                            />
                                            <NumberField
                                                id={`${piece.id}-hole-diameter`}
                                                label="Diâmetro do furo (mm)"
                                                value={
                                                    piece.holeDiameterMm ?? NaN
                                                }
                                                onChange={(value) =>
                                                    updatePiece(piece.id, {
                                                        holeDiameterMm: value,
                                                    })
                                                }
                                            />
                                            <p className="col-span-2 md:col-span-3 text-sm text-steel-500 self-end pb-2">
                                                Peça com furos vai para o
                                                plasma. O plano usa o retângulo
                                                da placa; a posição dos furos
                                                não é desenhada.
                                            </p>
                                        </div>
                                    )}
                                </fieldset>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setForm((current) => ({
                                    ...current,
                                    pieces: [...current.pieces, newPiece()],
                                }))
                            }
                            className="cursor-pointer mt-4 flex items-center gap-2 px-4 py-2 border-2 border-dashed border-steel-300 rounded-lg text-steel-700 hover:border-steel-500 hover:bg-steel-50 hover:text-steel-900 transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Adicionar peça
                        </button>
                        </div>

                        <details className="border border-steel-200 bg-steel-50 rounded-lg p-4">
                            <summary className="cursor-pointer font-medium text-steel-900">
                                Premissas avançadas (validar com o PCP/produção)
                            </summary>
                            <p className="mt-2 text-sm text-steel-600">
                                Kerf, margem de borda, rotação e tamanho mínimo
                                de sobra ainda não foram confirmados. Os valores
                                abaixo são premissas editáveis e aparecem no
                                relatório.
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                                <NumberField
                                    id="kerf"
                                    label="Kerf / perda de corte (mm)"
                                    value={form.options.kerfMm}
                                    onChange={(value) =>
                                        updateOptions({ kerfMm: value })
                                    }
                                />
                                <NumberField
                                    id="edge-margin"
                                    label="Margem de borda (mm)"
                                    value={form.options.edgeMarginMm}
                                    onChange={(value) =>
                                        updateOptions({ edgeMarginMm: value })
                                    }
                                />
                                <NumberField
                                    id="min-remnant-width"
                                    label="Sobra mínima — largura (mm)"
                                    value={form.options.minRemnantWidthMm}
                                    onChange={(value) =>
                                        updateOptions({
                                            minRemnantWidthMm: value,
                                        })
                                    }
                                />
                                <NumberField
                                    id="min-remnant-length"
                                    label="Sobra mínima — comprimento (mm)"
                                    value={form.options.minRemnantLengthMm}
                                    onChange={(value) =>
                                        updateOptions({
                                            minRemnantLengthMm: value,
                                        })
                                    }
                                />
                            </div>
                            <label
                                htmlFor="allow-rotation"
                                className="cursor-pointer mt-4 flex items-center gap-2 text-sm font-medium text-steel-700"
                            >
                                <input
                                    id="allow-rotation"
                                    type="checkbox"
                                    className="cursor-pointer w-4 h-4"
                                    checked={form.options.allowRotation}
                                    onChange={(event) =>
                                        updateOptions({
                                            allowRotation: event.target.checked,
                                        })
                                    }
                                />
                                Permitir girar a peça 90° na chapa
                            </label>
                        </details>

                        {errors.length > 0 && (
                            <div
                                role="alert"
                                className="mt-4 border border-red-200 bg-red-50 text-red-800 rounded-lg p-4"
                            >
                                <ul className="list-disc list-inside">
                                    {errors.map((error) => (
                                        <li key={error}>{error}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="pt-4 flex flex-col sm:flex-row gap-4">
                            <Button
                                onClick={handleCalculate}
                                variant="primary"
                                size="lg"
                                className="w-full sm:flex-1"
                                icon={<Calculator className="w-5 h-5" />}>
                                Calcular
                            </Button>
                            <Button
                                onClick={resetForm}
                                variant="outline"
                                size="lg"
                                className="w-full sm:w-auto"
                                icon={<RotateCcw className="w-5 h-5" />}>
                                Limpar
                            </Button>
                        </div>
                        </div>
                    </section>

                    {/* Result / production report */}
                    {result && resultForm && (
                        <section
                            ref={resultRef}
                            aria-label="Resultado e relatório de produção"
                            className="bg-white rounded-2xl shadow-xl overflow-hidden print:rounded-none print:shadow-none"
                        >
                            <div className="bg-linear-to-r from-steel-800 to-steel-900 px-6 py-8 sm:px-8 print:px-4 print:py-3">
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm print:p-2">
                                            <Scissors className="w-8 h-8 text-white print:h-5 print:w-5" />
                                        </div>
                                        <div>
                                            <h2 className="text-2xl sm:text-3xl font-bold text-white print:text-lg">
                                                Relatório de produção — Cortes
                                                Especiais
                                            </h2>
                                            <p className="text-steel-300 mt-1 print:mt-0 print:text-xs">
                                                Calculado em{' '}
                                                {result.calculatedAt}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => window.print()}
                                        className="cursor-pointer print:hidden flex items-center gap-2 px-4 py-2 bg-white text-steel-900 font-medium rounded-lg shadow-sm hover:bg-steel-100 transition-colors"
                                    >
                                        <Printer className="w-5 h-5" />
                                        Imprimir relatório
                                    </button>
                                </div>
                            </div>

                            <div className="p-6 sm:p-8 print:p-4">

                            <dl className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-sm print:grid-cols-4 print:gap-2 print:mb-2 print:text-xs">
                                <div className="bg-steel-50 border border-steel-200 rounded-lg p-3 print:p-2">
                                    <dt className="text-steel-500 font-medium">Material</dt>
                                    <dd className="font-bold text-steel-900">
                                        {MATERIAL_LABELS[resultForm.material]}
                                    </dd>
                                </div>
                                <div className="bg-steel-50 border border-steel-200 rounded-lg p-3 print:p-2">
                                    <dt className="text-steel-500 font-medium">
                                        Espessura
                                    </dt>
                                    <dd className="font-bold text-steel-900">
                                        {formatNumber(resultForm.thicknessMm)}{' '}
                                        mm
                                    </dd>
                                </div>
                                <div className="bg-steel-50 border border-steel-200 rounded-lg p-3 print:p-2">
                                    <dt className="text-steel-500 font-medium">Chapa</dt>
                                    <dd className="font-bold text-steel-900">
                                        {result.nesting.sheetSize.label}
                                        {resultForm.sheetChoice === 'auto'
                                            ? ' (automático)'
                                            : ''}
                                    </dd>
                                </div>
                                <div className="bg-steel-50 border border-steel-200 rounded-lg p-3 print:p-2">
                                    <dt className="text-steel-500 font-medium">Processo</dt>
                                    <dd className="font-bold text-steel-900">
                                        {result.process.label}
                                    </dd>
                                </div>
                            </dl>
                            <p className="text-sm text-steel-600 mb-4 print:mb-2 print:text-xs">
                                {result.process.reason}
                            </p>

                            {result.nesting.unplaced.length > 0 && (
                                <div
                                    role="alert"
                                    className="mb-4 border border-red-200 bg-red-50 text-red-800 rounded-lg p-4 print:mb-2 print:p-2 print:text-xs"
                                >
                                    <p className="font-semibold">
                                        Peças que não couberam:
                                    </p>
                                    <ul className="list-disc list-inside">
                                        {result.nesting.unplaced.map((item) => (
                                            <li key={item.name}>
                                                {item.quantity}× {item.name} —{' '}
                                                {item.reason}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {result.nesting.warnings.length > 0 && (
                                <div className="mb-4 border border-amber-200 bg-amber-50 text-amber-900 rounded-lg p-4 print:mb-2 print:p-2 print:text-xs">
                                    <ul className="list-disc list-inside">
                                        {result.nesting.warnings.map(
                                            (warning) => (
                                                <li key={warning}>{warning}</li>
                                            ),
                                        )}
                                    </ul>
                                </div>
                            )}

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6 print:grid-cols-4 print:gap-2 print:mb-2">
                                {[
                                    {
                                        label: 'Chapas necessárias',
                                        value: String(
                                            result.nesting.sheetCount,
                                        ),
                                    },
                                    {
                                        label: 'Aproveitamento',
                                        value: `${formatNumber(result.nesting.utilizationPct, 1)}%`,
                                    },
                                    {
                                        label: 'Área das peças',
                                        value: `${formatNumber(result.nesting.piecesAreaM2)} m²`,
                                    },
                                    {
                                        label: 'Área total das chapas',
                                        value: `${formatNumber(result.nesting.totalSheetAreaM2)} m²`,
                                    },
                                    {
                                        label: 'Desperdício',
                                        value: `${formatNumber(result.nesting.wasteAreaM2)} m²`,
                                    },
                                    {
                                        label: 'Sobra reaproveitável',
                                        value: `${formatNumber(result.nesting.reusableRemnantAreaM2)} m²`,
                                    },
                                    {
                                        label: 'Peso estimado das peças',
                                        value: `${formatNumber(result.nesting.piecesAreaM2 * result.weight.kgPerM2, 1)} kg`,
                                    },
                                    {
                                        label: 'Peso estimado das chapas',
                                        value: `${formatNumber(result.nesting.totalSheetAreaM2 * result.weight.kgPerM2, 1)} kg`,
                                    },
                                ].map((metric) => (
                                    <div
                                        key={metric.label}
                                        className="bg-white border border-steel-200 rounded-xl p-4 text-center print:p-2"
                                    >
                                        <p className="flex items-center justify-center gap-2 text-sm font-medium text-steel-600 print:text-xs">
                                            <span className="w-2 h-2 bg-steel-500 rounded-full shrink-0"></span>
                                            {metric.label}
                                        </p>
                                        <p className="mt-2 text-xl font-bold text-steel-900 wrap-break-word print:mt-1 print:text-base">
                                            {metric.value}
                                        </p>
                                    </div>
                                ))}
                            </div>
                            <p className="text-sm text-steel-500 mb-6 print:mb-3 print:text-xs">
                                Peso calculado com{' '}
                                {formatNumber(result.weight.kgPerM2)} kg/m² (
                                {result.weight.source === 'tabela'
                                    ? 'tabela da empresa'
                                    : 'estimativa pela densidade do aço, 7,85 kg/m² por mm'}
                                ).
                            </p>

                            <h3 className="text-lg font-semibold text-steel-900 mb-4 flex items-center gap-2 print:mb-2 print:text-sm">
                                <div className="w-1 h-6 bg-steel-600 rounded-full print:h-4"></div>
                                Peças solicitadas
                            </h3>
                            <div className="overflow-x-auto mb-6 print:mb-3 print:overflow-visible">
                                <table className="w-full text-sm print:text-xs print:[&_td]:py-1 print:[&_th]:py-1">
                                    <thead>
                                        <tr className="text-left text-sm font-semibold text-steel-700 border-b-2 border-steel-200">
                                            <th className="py-2 pr-3">Peça</th>
                                            <th className="py-2 pr-3">
                                                Medida (mm)
                                            </th>
                                            <th className="py-2 pr-3">Qtd.</th>
                                            <th className="py-2">Furos</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {resultForm.pieces.map((piece) => (
                                            <tr
                                                key={piece.id}
                                                className="border-b border-steel-100 hover:bg-steel-50 transition-colors"
                                            >
                                                <td className="py-2 pr-3 font-medium text-steel-900">
                                                    {piece.name}
                                                </td>
                                                <td className="py-2 pr-3">
                                                    {formatNumber(
                                                        piece.widthMm,
                                                        1,
                                                    )}{' '}
                                                    ×{' '}
                                                    {formatNumber(
                                                        piece.lengthMm,
                                                        1,
                                                    )}
                                                </td>
                                                <td className="py-2 pr-3">
                                                    {Math.floor(piece.quantity)}
                                                </td>
                                                <td className="py-2">
                                                    {piece.hasHoles
                                                        ? `${piece.holeCount || 0}× Ø${formatNumber(piece.holeDiameterMm || 0, 1)} mm`
                                                        : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <h3 className="text-lg font-semibold text-steel-900 mb-4 flex items-center gap-2 print:mb-2 print:text-sm">
                                <div className="w-1 h-6 bg-steel-600 rounded-full print:h-4"></div>
                                Premissas do cálculo
                            </h3>
                            <ul className="list-disc list-inside text-sm text-steel-600 mb-6 print:mb-3 print:text-xs">
                                <li>
                                    Kerf/perda de corte:{' '}
                                    {formatNumber(resultForm.options.kerfMm, 1)}{' '}
                                    mm; margem de borda:{' '}
                                    {formatNumber(
                                        resultForm.options.edgeMarginMm,
                                        1,
                                    )}{' '}
                                    mm.
                                </li>
                                <li>
                                    Rotação de 90°{' '}
                                    {resultForm.options.allowRotation
                                        ? 'permitida'
                                        : 'não permitida'}
                                    ; sobra reaproveitável a partir de{' '}
                                    {formatNumber(
                                        resultForm.options.minRemnantWidthMm,
                                        0,
                                    )}{' '}
                                    ×{' '}
                                    {formatNumber(
                                        resultForm.options.minRemnantLengthMm,
                                        0,
                                    )}{' '}
                                    mm.
                                </li>
                                <li>
                                    Plano retangular compatível com cortes retos
                                    de guilhotina; furos e contornos irregulares
                                    não são desenhados. Confirmar as premissas
                                    com o PCP/produção antes de liberar a
                                    produção.
                                </li>
                            </ul>

                            <div className="space-y-8 print:space-y-4">
                                {result.nesting.sheets.map((plan) => (
                                    <div
                                        key={plan.sheetIndex}
                                        className="break-inside-avoid"
                                    >
                                        <SheetPlanSvg plan={plan} />
                                    </div>
                                ))}
                            </div>
                            </div>
                        </section>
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

export default CalculatorSpecialCuts;
