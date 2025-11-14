
import React, { useState, useCallback } from 'react';
import { StrategyStats, Match, AdvancedSimulationResult, PortfolioSuggestion } from './types';
import { analyzeData, parseCSV, performAdvancedAnalysis } from './services/analysisService';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import DataUploader from './components/DataUploader';
import StrategyDetail from './components/StrategyDetail';
import InverseStrategyDetail from './components/InverseStrategyDetail';
import ContrarianStrategyDetail from './components/ContrarianStrategyDetail';
import ContrarianInverseStrategyDetail from './components/ContrarianInverseStrategyDetail';
import AdvancedAnalysis from './components/AdvancedAnalysis';
import { Loader2 } from 'lucide-react';


const App: React.FC = () => {
    const [analysisResults, setAnalysisResults] = useState<StrategyStats[]>([]);
    const [allMatches, setAllMatches] = useState<Match[]>([]);
    const [totalMatches, setTotalMatches] = useState<number>(0);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedStrategy, setSelectedStrategy] = useState<StrategyStats | null>(null);
    
    // Main view controller: 'dashboard' for manual exploration, 'advanced' for automated results
    const [mainView, setMainView] = useState<'dashboard' | 'advanced'>('dashboard');
    // Page view controller within the dashboard flow
    const [pageView, setPageView] = useState<'dashboard' | 'detail' | 'inverseDetail' | 'contrarianDetail' | 'contrarianInverseDetail'>('dashboard');


    const handleFileProcess = useCallback(async (file: File) => {
        setIsLoading(true);
        setError(null);
        setAnalysisResults([]);
        setTotalMatches(0);
        setAllMatches([]);
        setSelectedStrategy(null);
        setMainView('dashboard');
        setPageView('dashboard');

        try {
            const text = await file.text();
            if (!text) {
                throw new Error("O arquivo CSV está vazio.");
            }
            
            const matches = parseCSV(text);
            if (matches.length === 0) {
                throw new Error("Nenhuma partida válida encontrada no arquivo. Verifique o formato e o conteúdo do CSV.");
            }
            
            const results = analyzeData(matches);
            setAllMatches(matches);
            setAnalysisResults(results);
            setTotalMatches(matches.length);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, []);
    
    const handleSelectStrategy = useCallback((strategy: StrategyStats) => {
        setSelectedStrategy(strategy);
        setPageView('detail');
    }, []);
    
    const handleShowInverse = useCallback((strategy: StrategyStats) => {
        setSelectedStrategy(strategy);
        setPageView('inverseDetail');
    }, []);

    const handleShowContrarian = useCallback((strategy: StrategyStats) => {
        setSelectedStrategy(strategy);
        setPageView('contrarianDetail');
    }, []);
    
    const handleShowContrarianInverse = useCallback((strategy: StrategyStats) => {
        setSelectedStrategy(strategy);
        setPageView('contrarianInverseDetail');
    }, []);

    const handleBackToDashboard = useCallback(() => {
        setSelectedStrategy(null);
        setPageView('dashboard');
    }, []);
    
    const handleBackToDetail = useCallback(() => {
        setPageView('detail');
    }, []);
    
    const handleBackToInverseDetail = useCallback(() => {
        setPageView('inverseDetail');
    }, []);

    const renderDashboardContent = () => {
        if (pageView === 'detail' && selectedStrategy) {
            return (
                <StrategyDetail 
                    strategy={selectedStrategy}
                    matches={allMatches}
                    onBack={handleBackToDashboard}
                    onShowInverse={handleShowInverse}
                    onShowContrarian={handleShowContrarian}
                />
            );
        }
        
        if (pageView === 'inverseDetail' && selectedStrategy) {
             return (
                <InverseStrategyDetail 
                    strategy={selectedStrategy}
                    matches={allMatches}
                    onBack={handleBackToDashboard}
                    onShowContrarianInverse={handleShowContrarianInverse}
                />
            );
        }

        if (pageView === 'contrarianDetail' && selectedStrategy) {
            return (
                <ContrarianStrategyDetail 
                    strategy={selectedStrategy}
                    matches={allMatches}
                    onBack={handleBackToDetail}
                />
            );
        }

        if (pageView === 'contrarianInverseDetail' && selectedStrategy) {
            return (
                <ContrarianInverseStrategyDetail 
                    strategy={selectedStrategy}
                    matches={allMatches}
                    onBack={handleBackToInverseDetail}
                />
            );
        }

        return (
            <Dashboard 
                results={analysisResults} 
                totalMatches={totalMatches}
                onSelectStrategy={handleSelectStrategy}
            />
        );
    }

    const renderContent = () => {
        if (analysisResults.length === 0) {
            if (isLoading) {
                return (
                    <div className="flex justify-center items-center my-10">
                        <Loader2 className="h-12 w-12 text-brand-primary animate-spin" />
                        <p className="ml-4 text-xl">Analisando dados do arquivo...</p>
                    </div>
                );
            }
            return <DataUploader onFileProcess={handleFileProcess} isLoading={isLoading} />;
        }
        
        return (
            <>
                <div className="mb-8 border-b border-gray-700 flex">
                    <button 
                        onClick={() => setMainView('dashboard')}
                        className={`py-3 px-6 text-lg font-semibold transition-colors duration-300 ${mainView === 'dashboard' ? 'border-b-2 border-brand-primary text-brand-primary' : 'text-gray-400 hover:text-white'}`}
                    >
                        Dashboard
                    </button>
                    <button 
                        onClick={() => setMainView('advanced')}
                        className={`py-3 px-6 text-lg font-semibold transition-colors duration-300 ${mainView === 'advanced' ? 'border-b-2 border-brand-primary text-brand-primary' : 'text-gray-400 hover:text-white'}`}
                    >
                        Análise Avançada
                    </button>
                </div>

                {mainView === 'dashboard' ? renderDashboardContent() : <AdvancedAnalysis matches={allMatches} strategies={analysisResults} />}
            </>
        )
    };


    return (
        <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
            <Header />
            <main className="container mx-auto p-4 md:p-8">
                
                {error && (
                    <div className="my-6 bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative" role="alert">
                        <strong className="font-bold">Erro: </strong>
                        <span className="block sm:inline">{error}</span>
                    </div>
                )}
                
                {renderContent()}

            </main>
            <footer className="text-center p-4 text-gray-500 text-sm">
                Desenvolvido para encontrar os melhores ranges para bots de apostas.
            </footer>
        </div>
    );
};

export default App;
