import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
}

// Keeps a rendering error in one calculator from blanking the whole site:
// the seller sees a clear message with a way out instead of a white page.
// The error is still logged to the console so it is not hidden silently.
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { hasError: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('Erro de renderização capturado:', error, info);
    }

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (!this.state.hasError) {
            return this.props.children;
        }

        return (
            <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
                <div
                    className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl"
                    role="alert"
                >
                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-amber-500 to-orange-500 shadow-lg">
                        <TriangleAlert className="h-8 w-8 text-white" />
                    </div>
                    <h1 className="mb-3 text-2xl font-bold text-steel-900">
                        Algo deu errado
                    </h1>
                    <p className="mb-8 text-steel-600">
                        Esta calculadora encontrou um erro inesperado. Recarregue
                        a página ou volte para a página inicial e tente de novo.
                        Se o erro continuar, avise o responsável pela ferramenta.
                    </p>
                    <div className="flex flex-col justify-center gap-3 sm:flex-row">
                        <button
                            type="button"
                            onClick={this.handleReload}
                            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-base font-medium text-white shadow-sm transition-all duration-200 hover:bg-sky-700 focus:ring-4 focus:ring-sky-200"
                        >
                            Recarregar página
                        </button>
                        <Link
                            to="/"
                            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-steel-200 bg-transparent px-6 py-3 text-base font-medium text-steel-700 transition-all duration-200 hover:bg-steel-50"
                        >
                            Voltar para a página inicial
                        </Link>
                    </div>
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
