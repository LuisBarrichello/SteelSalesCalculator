import { useEffect, useId, useState } from 'react';
import { parseDecimalInput } from '../../../utils/parseNumberInput';

interface FormInputProps {
    label: string;
    type?: 'text' | 'number' | 'select';
    value: string | number;
    onChange: (value: string) => void;
    min?: number;
    step?: string;
    error?: boolean;
    errorMessage?: string;
    required?: boolean;
    children?: React.ReactNode;
    disabled?: boolean;
    inputMode?: 'decimal' | 'numeric';
}

export function FormInput({
    label,
    type = 'text',
    value,
    onChange,
    min,
    step,
    error,
    errorMessage,
    required,
    children,
    disabled,
    inputMode,
}: FormInputProps) {
    const fieldId = useId();
    const errorId = `${fieldId}-error`;
    const showError = Boolean(error && errorMessage);
    // Numeric fields keep the typed text locally so intermediate states
    // like "4," survive while the seller types; the parent receives the
    // raw text and parses it with parseDecimalInput. The display syncs
    // when the value changes from outside (history restore, reset).
    const [text, setText] = useState(() =>
        typeof value === 'number' && Number.isFinite(value)
            ? String(value).replace('.', ',')
            : String(value ?? ''),
    );
    useEffect(() => {
        if (type !== 'number') return;
        setText((previous) => {
            if (typeof value === 'number') {
                if (!Number.isFinite(value)) return previous;
                return parseDecimalInput(previous) === value
                    ? previous
                    : String(value).replace('.', ',');
            }
            return value === '' ? '' : previous;
        });
    }, [type, value]);
    const baseInputClasses = `
        w-full px-4 py-3 rounded-lg border-2 transition-all
        bg-white disabled:bg-steel-50 disabled:cursor-not-allowed
        focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
        ${
            error
                ? 'border-red-300 focus:ring-red-500'
                : 'border-steel-200 hover:border-steel-300'
        }
    `;

    return (
        <div className="space-y-2">
            <label
                htmlFor={fieldId}
                className="block text-sm font-medium text-steel-700">
                {label}
                {required && (
                    <span aria-hidden="true" className="text-red-500 ml-1">
                        *
                    </span>
                )}
            </label>

            {type === 'select' ? (
                <select
                    id={fieldId}
                    aria-required={required || undefined}
                    aria-invalid={showError || undefined}
                    aria-describedby={showError ? errorId : undefined}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={`${baseInputClasses} cursor-pointer`}
                    disabled={disabled}>
                    {children}
                </select>
            ) : (
                <input
                    id={fieldId}
                    aria-required={required || undefined}
                    aria-invalid={showError || undefined}
                    aria-describedby={showError ? errorId : undefined}
                    type={type === 'number' ? 'text' : type}
                    inputMode={
                        type === 'number'
                            ? (inputMode ?? 'decimal')
                            : undefined
                    }
                    value={type === 'number' ? text : value}
                    onChange={(e) => {
                        if (type === 'number') setText(e.target.value);
                        onChange(e.target.value);
                    }}
                    min={min}
                    step={step}
                    className={baseInputClasses}
                    disabled={disabled}
                />
            )}

            {showError && (
                <p
                    id={errorId}
                    className="text-sm text-red-600 flex items-center gap-1">
                    <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20">
                        <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                        />
                    </svg>
                    {errorMessage}
                </p>
            )}
        </div>
    );
}
