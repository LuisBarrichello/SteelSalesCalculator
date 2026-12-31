import { Suspense, lazy } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Home from './components/Home';
import NotFound from './components/NotFound';
import ErrorBoundary from './components/common/ErrorBoundary';

// Route-level code splitting: each calculator (and Routes, which pulls in
// Leaflet and pdf.js) loads in its own chunk, so opening one calculator no
// longer downloads the code for all the others.
const CalculatorSapatas = lazy(
    () =>
        import('./components/calculators/calculatorsSapatas/CalculatorSapatas'),
);
const CalculatorBobininhas = lazy(
    () =>
        import(
            './components/calculators/calculatorBobininhas/CalculatorBobininhas'
        ),
);
const CalculatorEstribos = lazy(
    () =>
        import('./components/calculators/calculatorEstribos/CalculatorEstribos'),
);
const CalculatorColunas = lazy(
    () =>
        import('./components/calculators/calculatorColunas/CalculatorColunas'),
);
const CalculatorDobrasEspeciais = lazy(
    () =>
        import(
            './components/calculators/calculatorDobrasEspeciais/CalculatorDobrasEspeciais'
        ),
);
const CalculatorSpecialCuts = lazy(
    () =>
        import(
            './components/calculators/calculatorSpecialCuts/CalculatorSpecialCuts'
        ),
);
const CalculatorWProfile = lazy(
    () =>
        import('./components/calculators/calculatorWProfile/CalculatorWProfile'),
);
const RoutesPage = lazy(() => import('./components/routes/RoutesPage'));

function RouteLoadingFallback() {
    return (
        <div
            className="flex min-h-[50vh] items-center justify-center px-4"
            role="status"
            aria-live="polite"
        >
            <p className="text-sm text-steel-600">Carregando calculadora…</p>
        </div>
    );
}

function App() {
    const location = useLocation();

    return (
        <div className="min-h-screen bg-linear-to-br from-steel-50 to-primary-50">
            {/* Keyed by path so navigating away from a crashed calculator
                resets the boundary instead of keeping the error screen. */}
            <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<RouteLoadingFallback />}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route
                        path="/calculator-sapatas"
                        element={<CalculatorSapatas />}
                    />
                    <Route
                        path="/calculator-bobininhas"
                        element={<CalculatorBobininhas />}
                    />
                    <Route
                        path="/calculator-estribos"
                        element={<CalculatorEstribos />}
                    />
                    <Route
                        path="/calculator-colunas"
                        element={<CalculatorColunas />}
                    />
                    <Route
                        path="/calculator-dobras-especiais"
                        element={<CalculatorDobrasEspeciais />}
                    />
                    <Route
                        path="/calculator-cortes-especiais"
                        element={<CalculatorSpecialCuts />}
                    />
                    <Route
                        path="/calculator-perfil-w"
                        element={<CalculatorWProfile />}
                    />
                    <Route path="/routes" element={<RoutesPage />} />
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </Suspense>
            </ErrorBoundary>
        </div>
    );
}

export default App;
