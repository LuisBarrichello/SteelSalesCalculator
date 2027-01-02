import { FocusEvent, MouseEvent, useRef } from 'react';
import { shouldSuppressMouseUpAfterFocus } from '../utils/numberInputDisplay';

// Selects the whole content when a numeric field gains focus, so the
// seller can type over the current value without deleting it first.
// Only the focus moment selects: clicking again inside an already
// focused field places the cursor normally for fixing a single digit.
export function useSelectAllOnFocus() {
    const focusedAtRef = useRef(0);

    return {
        onFocus: (event: FocusEvent<HTMLInputElement>) => {
            focusedAtRef.current = Date.now();
            event.currentTarget.select();
        },
        onMouseUp: (event: MouseEvent<HTMLInputElement>) => {
            if (
                shouldSuppressMouseUpAfterFocus(
                    focusedAtRef.current,
                    Date.now(),
                )
            ) {
                // The click that focused the field must not collapse
                // the selection made on focus.
                event.preventDefault();
            }
            focusedAtRef.current = 0;
        },
    };
}
