import React, { useState, useEffect, useMemo } from 'react';
import { Match, StrategyStats, AdvancedSimulationResult, SimulationResult } from '../types';
import { performAdvancedAnalysis } from '../services/analysisService';
import { Loader2, TrendingUp, ShieldCheck, Combine, Info, ArrowDown, ArrowUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface AdvancedAnalysisProps {
    matches: Match[];
    strategies: StrategyStats[];
}

const getAnalysisTypeColor = (type: string) => {
    switch (type) {
        case 'Padrão': return 'text-green-400';
        case 'Inversa': return 'text-indigo-400';
        case 'Contrária': return 'text-cyan-400';
        case 'Contrária Inversa': return 'text-amber-400';
        default: return 'text-gray-400';
    }
}

const formatFilter = (p: string, s: string | null) => {
    let text = p.replace('ma', 'MA ').replace('_', '/');
    if (s) {
        text += ` -> ${s.replace('ma', 'MA ').replace('_', '/')}`;
    }
    return text;
};

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-gray-900 border border-gray-700 p-3 rounded-lg shadow-lg">
                <p className="text-gray-200 font-semibold">{`Ocorrência: ${label}`}</p>
                {payload.map((p: any) => (
                    p.value !== undefined && <p key={p.name} style={{ color: p.stroke }}>{`${p.name}: ${p.value.toFixed(2)}`}</p>
                ))}
            </div>
        );
    }
    return null;
};

type SortableKeys = 'finalBalance' | 'totalBets' | 'drawdownRatioText';

const AdvancedAnalysis: React.FC<AdvancedAnalysisProps> = ({ matches, strategies }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [results, setResults] = useState<AdvancedSimulationResult[]>([]);
    const [sortConfig, setSortConfig] = useState<{ key: SortableKeys, direction: 'ascending' | 'descending' }>({ key: 'drawdownRatioText', direction: 'descending' });
    const [selectedStrategies, setSelectedStrategies] = useState<AdvancedSimulationResult[]>([]);
    
    useEffect(() => {
        const runAnalysis = async () => {
            setIsLoading(true);
            setSelectedStrategies([]);
            const { rankedSimulations } = await performAdvancedAnalysis(matches, strategies);
            setResults(rankedSimulations);
            setIsLoading(false);
        };
        if(matches.length > 0 && strategies.length > 0) {
            runAnalysis();
        }
    }, [matches, strategies]);

    const requestSort = (key: SortableKeys) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        } else if (sortConfig.key === key && sortConfig.direction === 'descending') {
            direction = 'ascending';
        }
        setSortConfig({ key, direction });
    };

    const sortedResults = useMemo(() => {
        let sortableItems = [...results];
        sortableItems.sort((a, b) => {
            let aValue: number;
            let bValue: number;

            if (sortConfig.key === 'drawdownRatioText') {
                aValue = a.drawdownRatioText === 'Perfeito' ? Infinity : parseFloat(a.drawdownRatioText);
                bValue = b.drawdownRatioText === 'Perfeito' ? Infinity : parseFloat(b.drawdownRatioText);
            } else {
                aValue = a[sortConfig.key];
                bValue = b[sortConfig.key];
            }

            if (aValue < bValue) {
                return sortConfig.direction === 'ascending' ? -1 : 1;
            }
            if (aValue > bValue) {
                return sortConfig.direction === 'ascending' ? 1 : -1;
            }
            return 0;
        });
        return sortableItems;
    }, [results, sortConfig]);

    const handleStrategySelection = (strategy: AdvancedSimulationResult) => {
        setSelectedStrategies(prev => {
            const isSelected = prev.some(s => 
                s.strategyName === strategy.strategyName && 
                s.analysisType === strategy.analysisType && 
                s.primaryFilter === strategy.primaryFilter && 
                s.secondaryFilter === strategy.secondaryFilter
            );
            if (isSelected) {
                return prev.filter(s => !(s.strategyName === strategy.strategyName && s.analysisType === strategy.analysisType && s.primaryFilter === strategy.primaryFilter && s.secondaryFilter === strategy.secondaryFilter));
            } else {
                return [...prev, strategy];
            }
        });
    };
    
    const combinedPortfolio = useMemo<SimulationResult | null>(() => {
        if (selectedStrategies.length === 0) return null;

        const maxLength = Math.max(0, ...selectedStrategies.map(s => s.chartData.length));
        if (maxLength === 0) return null;

        const combinedData: { match: number; balance: number; [key: string]: number }[] = [];
        let combinedBalance = 0;
        let peakBalance = 0;
        let maxDrawdown = 0;

        for (let i = 0; i < maxLength; i++) {
            let stepProfit = 0;
            const stepData: { match: number; balance: number; [key: string]: number; } = { match: i + 1, balance: 0 };

            selectedStrategies.forEach((strat, index) => {
                const stratKey = `balance_${index}`;
                const prevBalance = strat.chartData[i - 1]?.balance || 0;
                const currentBalance = strat.chartData[i]?.balance ?? prevBalance;
                stepProfit += (currentBalance - prevBalance);
                stepData[stratKey] = currentBalance;
            });

            combinedBalance += stepProfit;
            peakBalance = Math.max(peakBalance, combinedBalance);
            maxDrawdown = Math.max(maxDrawdown, peakBalance - combinedBalance);
            stepData.balance = combinedBalance;
            combinedData.push(stepData);
        }

        const totalBets = selectedStrategies.reduce((sum, s) => sum + s.totalBets, 0);
        let drawdownRatioText = 'N/A';
        if (combinedBalance > 0) {
            drawdownRatioText = maxDrawdown > 0 ? (combinedBalance / maxDrawdown).toFixed(2) : 'Perfeito';
        }

        return {
            chartData: combinedData,
            finalBalance: combinedBalance,
            totalBets,
            profitPerBet: totalBets > 0 ? (combinedBalance / totalBets) * 100 : 0,
            drawdownRatioText,
            maxDrawdown,
        };
    }, [selectedStrategies]);

    const portfolioColors = ['#60A5FA', '#F87171', '#FBBF24', '#A78BFA', '#34D399', '#FB923C', '#EC4899', '#22D3EE'];
    
    const renderSortArrow = (key: SortableKeys) => {
        if (sortConfig.key !== key) return null;
        return sortConfig.direction === 'ascending' ? <ArrowUp size={12} className="inline ml-1" /> : <ArrowDown size={12} className="inline ml-1" />;
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center text-center my-16 bg-gray-800 p-8 rounded-xl">
                <Loader2 className="h-16 w-16 text-brand-primary animate-spin" />
                <h2 className="mt-6 text-2xl font-bold text-white">Realizando Análise Avançada...</h2>
                <p className="mt-2 text-gray-400 max-w-md">
                    Estamos simulando milhares de combinações de estratégias e filtros para encontrar as configurações mais lucrativas e estáveis. Este processo é intenso e pode levar um momento.
                </p>
            </div>
        );
    }
    
    if (results.length === 0) {
        return (
             <div className="flex flex-col items-center justify-center text-center my-16 bg-gray-800 p-8 rounded-xl">
                <ShieldCheck className="h-16 w-16 text-red-500" />
                <h2 className="mt-6 text-2xl font-bold text-white">Nenhuma Estratégia Robusta Encontrada</h2>
                <p className="mt-2 text-gray-400 max-w-md">
                    Após a análise, nenhuma configuração atendeu aos critérios mínimos (saldo positivo com mais de 80 apostas). Tente com um conjunto de dados diferente ou maior.
                </p>
            </div>
        )
    }

    return (
        <div className="animate-fade-in space-y-8">
             <div className="bg-gray-800 rounded-xl p-6 border-2 border-brand-primary">
                <h2 className="text-3xl font-bold text-white flex items-center mb-4">
                    <Combine className="h-8 w-8 mr-3 text-brand-primary" />
                    Construtor de Portfólio
                </h2>
                {selectedStrategies.length === 0 ? (
                    <p className="text-gray-400">Selecione estratégias na tabela abaixo para combiná-las e ver o desempenho do portfólio.</p>
                ) : (
                    <>
                        <p className="text-gray-400 mb-6">Desempenho combinado das {selectedStrategies.length} estratégias selecionadas.</p>
                        {combinedPortfolio && (
                             <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-center">
                                <div className="bg-gray-700 p-3 rounded-lg">
                                    <p className="text-sm text-gray-400">Saldo Final</p>
                                    <p className={`text-2xl font-bold ${combinedPortfolio.finalBalance >= 0 ? 'text-green-400' : 'text-red-400'}`}>{combinedPortfolio.finalBalance.toFixed(2)}</p>
                                </div>
                                <div className="bg-gray-700 p-3 rounded-lg">
                                    <p className="text-sm text-gray-400">Total de Apostas</p>
                                    <p className="text-2xl font-bold text-white">{combinedPortfolio.totalBets}</p>
                                </div>
                                <div className="bg-gray-700 p-3 rounded-lg">
                                    <p className="text-sm text-gray-400">ROI (por aposta)</p>
                                    <p className={`text-2xl font-bold ${combinedPortfolio.profitPerBet >= 0 ? 'text-green-400' : 'text-red-400'}`}>{combinedPortfolio.profitPerBet.toFixed(2)}%</p>
                                </div>
                                <div className="bg-gray-700 p-3 rounded-lg">
                                    <p className="text-sm text-gray-400">Lucro / Drawdown</p>
                                    <p className={`text-2xl font-bold ${combinedPortfolio.finalBalance > 0 ? 'text-green-400' : 'text-gray-400'}`}>{combinedPortfolio.drawdownRatioText}</p>
                                </div>
                            </div>
                        )}
                        {combinedPortfolio && (
                            <ResponsiveContainer width="100%" height={350}>
                                <LineChart data={combinedPortfolio.chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                    <XAxis dataKey="match" tick={{ fontSize: 12, fill: '#9CA3AF' }} />
                                    <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} domain={['auto', 'auto']} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Legend />
                                    <Line type="monotone" dataKey="balance" name="Portfólio Combinado" stroke="#10B981" strokeWidth={3} dot={false} />
                                    {selectedStrategies.map((strat, index) => (
                                        <Line 
                                            key={`${strat.strategyName}-${strat.analysisType}-${strat.primaryFilter}-${strat.secondaryFilter}`}
                                            type="monotone" 
                                            dataKey={`balance_${index}`} 
                                            name={`${strat.strategyName.substring(0, 15)}... (${strat.analysisType.substring(0, 1)})`} 
                                            stroke={portfolioColors[index % portfolioColors.length]}
                                            strokeWidth={1} 
                                            dot={false} 
                                        />
                                    ))}
                                </LineChart>
                            </ResponsiveContainer>
                        )}
                    </>
                )}
            </div>
            
            <div className="bg-gray-800 rounded-xl p-6">
                <h2 className="text-3xl font-bold text-white flex items-center mb-2">
                    <TrendingUp className="h-8 w-8 mr-3 text-brand-primary" />
                    Melhores Configurações Individuais
                </h2>
                <p className="text-gray-400 mb-6 flex items-center"><Info className="h-4 w-4 mr-2" />Exibindo as {Math.min(200, sortedResults.length)} melhores configurações com mais de 80 apostas. Clique nos cabeçalhos para reclassificar.</p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="text-xs text-gray-400 uppercase bg-gray-700">
                            <tr>
                                <th className="p-3 w-12"><span className="sr-only">Selecionar</span></th>
                                <th className="p-3">Rank</th>
                                <th className="p-3">Estratégia</th>
                                <th className="p-3">Tipo de Análise</th>
                                <th className="p-3">Filtros (MA)</th>
                                <th className="p-3 text-right cursor-pointer hover:text-white" onClick={() => requestSort('finalBalance')}>Saldo Final {renderSortArrow('finalBalance')}</th>
                                <th className="p-3 text-right cursor-pointer hover:text-white" onClick={() => requestSort('totalBets')}>Apostas {renderSortArrow('totalBets')}</th>
                                <th className="p-3 text-right cursor-pointer hover:text-white" onClick={() => requestSort('drawdownRatioText')}>Lucro / Drawdown {renderSortArrow('drawdownRatioText')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedResults.slice(0, 200).map((r, index) => {
                                 const isSelected = selectedStrategies.some(s => 
                                    s.strategyName === r.strategyName && 
                                    s.analysisType === r.analysisType && 
                                    s.primaryFilter === r.primaryFilter && 
                                    s.secondaryFilter === r.secondaryFilter
                                );
                                return (
                                <tr key={`${r.strategyName}-${r.analysisType}-${r.primaryFilter}-${r.secondaryFilter}`} className="border-b border-gray-700 hover:bg-gray-700/50">
                                     <td className="p-3">
                                        <input 
                                            type="checkbox" 
                                            checked={isSelected} 
                                            onChange={() => handleStrategySelection(r)} 
                                            className="form-checkbox h-5 w-5 bg-gray-900 border-gray-600 rounded text-brand-primary focus:ring-brand-primary focus:ring-offset-gray-800"
                                        />
                                     </td>
                                    <td className="p-3 font-bold text-lg">{index + 1}</td>
                                    <td className="p-3 font-semibold text-white truncate max-w-[200px]">{r.strategyName}</td>
                                    <td className={`p-3 font-semibold ${getAnalysisTypeColor(r.analysisType)}`}>{r.analysisType}</td>
                                    <td className="p-3 text-gray-300 text-sm">{formatFilter(r.primaryFilter, r.secondaryFilter)}</td>
                                    <td className="p-3 text-right font-bold text-green-400">{r.finalBalance.toFixed(2)}</td>
                                    <td className="p-3 text-right text-gray-300">{r.totalBets}</td>
                                    <td className={`p-3 text-right font-bold ${r.drawdownRatioText === 'Perfeito' ? 'text-green-300' : 'text-green-400'}`}>{r.drawdownRatioText}</td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default AdvancedAnalysis;