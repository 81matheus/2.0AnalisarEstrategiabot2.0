import React, { useMemo, useState } from 'react';
// FIX: SimulationType is exported from types.ts, not SimulationChart.tsx.
import { Match, StrategyStats, SimulationType } from '../types';
import { getInverseStrategyFullDetails } from '../services/analysisService';
import { ArrowLeft, TrendingUp, Zap } from 'lucide-react';
import SimulationChart from './SimulationChart';

const baseButtonClass = "px-3 py-2 text-xs sm:px-4 sm:text-sm font-semibold rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800";
const secondaryFilterOptions: SimulationType[] = ['ma5', 'ma8', 'ma10', 'ma20', 'ma40', 'ma20_8', 'ma40_10'];

interface ContrarianInverseStrategyDetailProps {
    strategy: StrategyStats;
    matches: Match[];
    onBack: () => void;
}

const ContrarianInverseStrategyDetail: React.FC<ContrarianInverseStrategyDetailProps> = ({ strategy, matches, onBack }) => {
    const [primarySimulationType, setPrimarySimulationType] = useState<SimulationType>('ma5'); // Default to a MA filter
    const [secondarySimulationType, setSecondarySimulationType] = useState<SimulationType | null>(null);

    const details = useMemo(() => {
        return getInverseStrategyFullDetails(matches, strategy.name);
    }, [matches, strategy.name]);

    const handlePrimaryFilterClick = (type: SimulationType) => {
        setPrimarySimulationType(type);
        setSecondarySimulationType(null);
    };

    if (!details) {
        return (
            <div className="text-center text-red-400">
                <p>Ocorreu um erro ao carregar os detalhes da estratégia.</p>
                <button onClick={onBack} className="mt-4 text-brand-primary hover:underline">Voltar</button>
            </div>
        );
    }
    
    const { stats, breakEvenOdd } = details;

    const activeButtonClass = "bg-cyan-600 text-white";
    const inactiveButtonClass = "bg-gray-700 text-gray-300 hover:bg-gray-600";
    
    const getSimulationDescription = () => {
         let desc = '';
        const primaryDescMap = {
            'base': 'Simulação apostando CONTRA a estratégia inversa em todas as ocorrências.',
            'ma5': 'Aposta CONTRA a inversa se a taxa de sucesso da inversa das últimas 5 ocorrências for maior que a média.',
            'ma8': 'Aposta CONTRA a inversa se a taxa de sucesso da inversa das últimas 8 ocorrências for maior que a média.',
            'ma10': 'Aposta CONTRA a inversa se a taxa de sucesso da inversa das últimas 10 ocorrências for maior que a média.',
            'ma20': 'Aposta CONTRA a inversa se a taxa de sucesso da inversa das últimas 20 ocorrências for maior que a média.',
            'ma40': 'Aposta CONTRA a inversa se a taxa de sucesso da inversa das últimas 40 ocorrências for maior que a média.',
            'ma75': 'Aposta CONTRA a inversa se a taxa de sucesso da inversa das últimas 75 ocorrências for maior que a média.',
            'ma20_8': 'Aposta CONTRA a inversa se as médias da inversa das últimas 8 e 20 ocorrências forem maiores que a média.',
            'ma40_10': 'Aposta CONTRA a inversa se as médias da inversa das últimas 10 e 40 ocorrências forem maiores que a média.'
        };
        desc = primaryDescMap[primarySimulationType];

        if (secondarySimulationType) {
            const secondaryNum = secondarySimulationType.replace('ma', '').replace('_', '/');
            desc += ` Das entradas filtradas, aposta CONTRA novamente se a condição da Média ${secondaryNum} for atendida.`
        }
        return desc;
    };

    return (
        <div className="animate-fade-in">
            <button onClick={onBack} className="flex items-center text-cyan-400 hover:text-cyan-300 mb-6 transition-colors">
                <ArrowLeft className="h-5 w-5 mr-2" />
                Voltar à Análise Inversa
            </button>

            <div className="bg-gray-800 rounded-xl p-6 mb-6 border-2 border-cyan-700">
                <h2 className="text-3xl font-bold text-white flex items-center">
                    <Zap className="h-8 w-8 mr-3 text-cyan-400" />
                    Análise Contraria da Inversa
                </h2>
                <p className="text-gray-400 mt-1">Análise dos resultados ao apostar **contra** a estratégia inversa (ou seja, a favor da original), especialmente quando a inversa está numa sequência de vitórias.</p>
                <p className="text-gray-500 text-sm mt-1">Contexto da Estratégia Inversa: "{stats.name}"</p>
                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="bg-gray-700/50 p-3 rounded-lg">
                        <p className="text-xs text-gray-400">Sucesso Inversa</p>
                        <p className="text-xl font-bold text-indigo-400">{stats.successRate.toFixed(2)}%</p>
                    </div>
                     <div className="bg-gray-700/50 p-3 rounded-lg">
                        <p className="text-xs text-gray-400">Ocorrências</p>
                        <p className="text-xl font-bold text-white">{stats.occurrences}</p>
                    </div>
                     <div className="bg-gray-700/50 p-3 rounded-lg">
                        <p className="text-xs text-gray-400">Acertos (Inversa)</p>
                        <p className="text-xl font-bold text-green-400">{stats.successes}</p>
                    </div>
                    <div className="bg-gray-700/50 p-3 rounded-lg">
                        <p className="text-xs text-gray-400">Odd Justa Inversa</p>
                        <p className="text-xl font-bold text-yellow-400">{breakEvenOdd.toFixed(2)}</p>
                    </div>
                </div>
            </div>

            <div className="mt-6 bg-gray-800 rounded-xl p-6">
                <h3 className="text-xl font-bold text-white flex items-center mb-4">
                    <TrendingUp className="h-6 w-6 mr-2 text-cyan-400" />
                    Simulação de Aposta Contraria da Inversa
                </h3>
                <div className="flex flex-wrap gap-2 mb-4 justify-center">
                    <button onClick={() => handlePrimaryFilterClick('base')} className={`${baseButtonClass} ${primarySimulationType === 'base' ? activeButtonClass : inactiveButtonClass}`}>Padrão</button>
                    <button onClick={() => handlePrimaryFilterClick('ma5')} className={`${baseButtonClass} ${primarySimulationType === 'ma5' ? activeButtonClass : inactiveButtonClass}`}>MA (5)</button>
                    <button onClick={() => handlePrimaryFilterClick('ma10')} className={`${baseButtonClass} ${primarySimulationType === 'ma10' ? activeButtonClass : inactiveButtonClass}`}>MA (10)</button>
                    <button onClick={() => handlePrimaryFilterClick('ma20')} className={`${baseButtonClass} ${primarySimulationType === 'ma20' ? activeButtonClass : inactiveButtonClass}`}>MA (20)</button>
                    <button onClick={() => handlePrimaryFilterClick('ma40')} className={`${baseButtonClass} ${primarySimulationType === 'ma40' ? activeButtonClass : inactiveButtonClass}`}>MA (40)</button>
                    <button onClick={() => handlePrimaryFilterClick('ma75')} className={`${baseButtonClass} ${primarySimulationType === 'ma75' ? activeButtonClass : inactiveButtonClass}`}>MA (75)</button>
                    <button onClick={() => handlePrimaryFilterClick('ma20_8')} className={`${baseButtonClass} ${primarySimulationType === 'ma20_8' ? activeButtonClass : inactiveButtonClass}`}>MA (20/8)</button>
                    <button onClick={() => handlePrimaryFilterClick('ma40_10')} className={`${baseButtonClass} ${primarySimulationType === 'ma40_10' ? activeButtonClass : inactiveButtonClass}`}>MA (40/10)</button>
                </div>
                
                {primarySimulationType !== 'base' && (
                    <div className="mt-4 pt-4 border-t border-gray-700">
                         <p className="text-center text-sm text-gray-400 mb-3">Refinar com 2ª Média:</p>
                         <div className="flex flex-wrap gap-2 mb-4 justify-center">
                            {secondaryFilterOptions.map(type => (
                                <button 
                                    key={type}
                                    onClick={() => setSecondarySimulationType(type)} 
                                    className={`${baseButtonClass} ${secondarySimulationType === type ? 'bg-cyan-700 text-white' : inactiveButtonClass}`}
                                >
                                    MA ({type.replace('ma','').replace('_','/')})
                                </button>
                            ))}
                         </div>
                    </div>
                )}

                 <p className="text-center text-sm text-gray-400 mb-6 min-h-[40px] px-4">
                   {getSimulationDescription()}
                </p>
                <SimulationChart 
                    matchInstances={details.matchInstances}
                    breakEvenOdd={breakEvenOdd}
                    overallSuccessRate={stats.successRate}
                    primarySimulationType={primarySimulationType}
                    secondarySimulationType={secondarySimulationType}
                    isContrarian={true}
                />
            </div>
            
        </div>
    );
};

export default ContrarianInverseStrategyDetail;