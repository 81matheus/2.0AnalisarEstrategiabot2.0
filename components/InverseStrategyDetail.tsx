import React, { useMemo, useState } from 'react';
// FIX: SimulationType is exported from types.ts, not SimulationChart.tsx.
import { Match, StrategyStats, SimulationType } from '../types';
import { getInverseStrategyFullDetails } from '../services/analysisService';
import { ArrowLeft, BarChart, FileText, TrendingUp, Zap, ZapOff } from 'lucide-react';
import SimulationChart from './SimulationChart';

const baseButtonClass = "px-3 py-2 text-xs sm:px-4 sm:text-sm font-semibold rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800";

const secondaryFilterOptions: SimulationType[] = ['ma5', 'ma8', 'ma10', 'ma20', 'ma40', 'ma20_8', 'ma40_10'];

interface InverseStrategyDetailProps {
    strategy: StrategyStats;
    matches: Match[];
    onBack: () => void;
    onShowContrarianInverse: (strategy: StrategyStats) => void;
}

const getBarColor = (rate: number): string => {
    if (rate >= 60) return 'bg-green-500';
    if (rate >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
};

const InverseStrategyDetail: React.FC<InverseStrategyDetailProps> = ({ strategy, matches, onBack, onShowContrarianInverse }) => {
    const [primarySimulationType, setPrimarySimulationType] = useState<SimulationType>('base');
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
                <p>Ocorreu um erro ao carregar os detalhes da estratégia inversa.</p>
                <button onClick={onBack} className="mt-4 text-brand-primary hover:underline">Voltar ao Painel</button>
            </div>
        );
    }
    
    const { stats, breakEvenOdd, leaguePerformances, matchInstances } = details;

    const activeButtonClass = "bg-indigo-600 text-white";
    const inactiveButtonClass = "bg-gray-700 text-gray-300 hover:bg-gray-600";
    
    const getSimulationDescription = () => {
        let desc = '';
        const primaryDescMap = {
            'base': 'Simulação apostando em todas as ocorrências de falha da estratégia original.',
            'ma5': 'Aposta se a taxa de sucesso da falha das últimas 5 ocorrências for maior que a média.',
            'ma8': 'Aposta se a taxa de sucesso da falha das últimas 8 ocorrências for maior que a média.',
            'ma10': 'Aposta se a taxa de sucesso da falha das últimas 10 ocorrências for maior que a média.',
            'ma20': 'Aposta se a taxa de sucesso da falha das últimas 20 ocorrências for maior que a média.',
            'ma40': 'Aposta se a taxa de sucesso da falha das últimas 40 ocorrências for maior que a média.',
            'ma75': 'Aposta se a taxa de sucesso da falha das últimas 75 ocorrências for maior que a média.',
            'ma20_8': 'Aposta se as médias de falha das últimas 8 e 20 ocorrências forem maiores que a média.',
            'ma40_10': 'Aposta se as médias de falha das últimas 10 e 40 ocorrências forem maiores que a média.'
        };
        desc = primaryDescMap[primarySimulationType];

        if (secondarySimulationType) {
            const secondaryNum = secondarySimulationType.replace('ma', '').replace('_', '/');
            desc += ` Das entradas filtradas, aposta novamente se a condição da Média ${secondaryNum} for atendida.`
        }
        return desc;
    };


    return (
        <div className="animate-fade-in">
            <button onClick={onBack} className="flex items-center text-indigo-400 hover:text-indigo-300 mb-6 transition-colors">
                <ArrowLeft className="h-5 w-5 mr-2" />
                Voltar ao Painel
            </button>

            <div className="bg-gray-800 rounded-xl p-6 mb-6 border-2 border-indigo-700">
                <h2 className="text-3xl font-bold text-white flex items-center"><ZapOff className="h-8 w-8 mr-3 text-indigo-400" />{stats.name}</h2>
                <p className="text-gray-400 mt-1">{stats.description}</p>
                
                <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="bg-gray-700 p-4 rounded-lg">
                        <p className="text-sm text-gray-400">Taxa de Sucesso (Falha)</p>
                        <p className="text-3xl font-bold text-indigo-400">{stats.successRate.toFixed(2)}%</p>
                    </div>
                     <div className="bg-gray-700 p-4 rounded-lg">
                        <p className="text-sm text-gray-400">Ocorrências</p>
                        <p className="text-3xl font-bold text-white">{stats.occurrences}</p>
                    </div>
                     <div className="bg-gray-700 p-4 rounded-lg">
                        <p className="text-sm text-gray-400">Acertos (Falhas)</p>
                        <p className="text-3xl font-bold text-green-400">{stats.successes}</p>
                    </div>
                    <div className="bg-gray-700 p-4 rounded-lg">
                        <p className="text-sm text-gray-400">Odd Justa Mínima</p>
                        <p className="text-3xl font-bold text-yellow-400">{breakEvenOdd.toFixed(2)}</p>
                    </div>
                </div>

                <div className="mt-6">
                     <button
                        onClick={() => onShowContrarianInverse(strategy)}
                        className="w-full flex items-center justify-center px-4 py-2 bg-cyan-600 text-white font-semibold rounded-lg shadow-md hover:bg-cyan-700 transition-colors duration-300"
                    >
                        <Zap className="h-5 w-5 mr-2" />
                        Análise Contraria da Inversa
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gray-800 rounded-xl p-6">
                    <h3 className="text-xl font-bold text-white flex items-center mb-4">
                        <BarChart className="h-6 w-6 mr-2 text-indigo-400" />
                        Desempenho (Falha) por Campeonato
                    </h3>
                    <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                        {leaguePerformances.length > 0 ? leaguePerformances.map(league => (
                            <div key={league.league}>
                                <div className="flex justify-between items-center mb-1">
                                    <p className="text-sm font-medium text-gray-300 truncate">{league.league}</p>
                                    <p className="text-sm font-semibold text-indigo-400">{league.successRate.toFixed(2)}%</p>
                                </div>
                                <div className="w-full bg-gray-700 rounded-full h-2">
                                    <div
                                        className={`${getBarColor(league.successRate)} h-2 rounded-full`}
                                        style={{ width: `${league.successRate}%` }}
                                    ></div>
                                </div>
                                <p className="text-xs text-right text-gray-500 mt-1">{league.successes}/{league.occurrences}</p>
                            </div>
                        )) : <p className="text-gray-500">Nenhum dado de campeonato para exibir.</p>}
                    </div>
                </div>

                <div className="bg-gray-800 rounded-xl p-6">
                     <h3 className="text-xl font-bold text-white flex items-center mb-4">
                        <FileText className="h-6 w-6 mr-2 text-indigo-400" />
                        Histórico de Partidas (Falhas) ({matchInstances.length})
                    </h3>
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                        {matchInstances.map(({ match, isSuccess }) => (
                            <div key={match.id} className={`p-3 rounded-lg flex justify-between items-center ${isSuccess ? 'bg-green-900/50' : 'bg-red-900/50'}`}>
                                <div>
                                    <p className="text-sm font-semibold text-gray-200">{match.homeTeam} vs {match.awayTeam}</p>
                                    <p className="text-xs text-gray-400">{match.league}</p>
                                </div>
                                <div className="text-right">
                                    <p className={`text-sm font-bold ${isSuccess ? 'text-green-400' : 'text-red-400'}`}>Sucesso (Inverso)</p>
                                    <p className="text-xs text-gray-300">HT {match.htHomeGoals}-{match.htAwayGoals} | FT {match.ftHomeGoals}-{match.ftAwayGoals}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

             <div className="mt-6 bg-gray-800 rounded-xl p-6">
                <h3 className="text-xl font-bold text-white flex items-center mb-4">
                    <TrendingUp className="h-6 w-6 mr-2 text-indigo-400" />
                    Simulação de Aposta Inversa (1 unidade @ Odd Justa)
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
                                    className={`${baseButtonClass} ${secondarySimulationType === type ? 'bg-indigo-700 text-white' : inactiveButtonClass}`}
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
                    matchInstances={matchInstances}
                    breakEvenOdd={breakEvenOdd}
                    overallSuccessRate={stats.successRate}
                    primarySimulationType={primarySimulationType}
                    secondarySimulationType={secondarySimulationType}
                />
            </div>
        </div>
    );
};

export default InverseStrategyDetail;