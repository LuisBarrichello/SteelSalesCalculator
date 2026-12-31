import { Link } from 'react-router-dom';
import { Home, SearchX } from 'lucide-react';
import Header from './common/Header';
import Footer from './common/Footer';

function NotFound() {
    return (
        <div className="flex min-h-screen flex-col">
            <Header />

            <main className="flex grow items-center justify-center px-4 py-12">
                <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-primary-500 to-primary-700 shadow-lg">
                        <SearchX className="h-8 w-8 text-white" />
                    </div>
                    <p className="mb-2 text-sm font-semibold tracking-wide text-primary-600 uppercase">
                        Erro 404
                    </p>
                    <h1 className="mb-3 text-2xl font-bold text-steel-900">
                        Página não encontrada
                    </h1>
                    <p className="mb-8 text-steel-600">
                        O endereço acessado não existe ou foi alterado. Confira
                        o link ou volte para a página inicial para escolher uma
                        calculadora.
                    </p>
                    <Link
                        to="/"
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-sky-600 px-6 py-3 text-base font-medium text-white shadow-sm transition-all duration-200 hover:bg-sky-700 focus:ring-4 focus:ring-sky-200"
                    >
                        <Home className="h-5 w-5" />
                        Voltar para a página inicial
                    </Link>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default NotFound;
