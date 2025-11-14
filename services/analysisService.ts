import { Match, StrategyStats, StrategyDetails, LeaguePerformance, MatchInstance, SimulationType, SimulationResult, AdvancedSimulationResult, PortfolioSuggestion } from '../types';

export const parseCSV = (csvText: string): Match[] => {
    const rows = csvText.replace(/\r/g, '').split('\n').filter(row => row.trim() !== '');
    if (rows.length < 2) {
        throw new Error("Arquivo CSV inválido. Deve conter um cabeçalho e pelo menos uma linha de dados.");
    }
    
    const header = rows[0].split(',').map(h => h.trim());
    
    const columnMapping = {
        league: 'LIGA',
        homeTeam: 'EQUIPA CASA',
        awayTeam: 'EQUIPA VISITANTE',
        htHomeGoals: 'RESULTADO HT CASA',
        htAwayGoals: 'RESULTADO HT FORA',
        ftHomeGoals: 'RESULTADO FT CASA',
        ftAwayGoals: 'RESULTADO FT FORA'
    };

    const indices = {
        league: header.indexOf(columnMapping.league),
        homeTeam: header.indexOf(columnMapping.homeTeam),
        awayTeam: header.indexOf(columnMapping.awayTeam),
        htHomeGoals: header.indexOf(columnMapping.htHomeGoals),
        htAwayGoals: header.indexOf(columnMapping.htAwayGoals),
        ftHomeGoals: header.indexOf(columnMapping.ftHomeGoals),
        ftAwayGoals: header.indexOf(columnMapping.ftAwayGoals)
    };

    const missingHeaders = Object.entries(indices)
      .filter(([, index]) => index === -1)
      .map(([key]) => columnMapping[key as keyof typeof columnMapping]);

    if (missingHeaders.length > 0) {
        throw new Error(`Cabeçalho do CSV inválido. Faltando colunas: ${missingHeaders.join(', ')}. As colunas necessárias são: ${Object.values(columnMapping).join(', ')}`);
    }

    const matches: Match[] = [];
    for (let i = 1; i < rows.length; i++) {
        const values = rows[i].split(',');
        if (values.length < Object.keys(indices).length) continue;

        const htHomeGoals = parseInt(values[indices.htHomeGoals], 10);
        const htAwayGoals = parseInt(values[indices.htAwayGoals], 10);
        const ftHomeGoals = parseInt(values[indices.ftHomeGoals], 10);
        const ftAwayGoals = parseInt(values[indices.ftAwayGoals], 10);

        if ([htHomeGoals, htAwayGoals, ftHomeGoals, ftAwayGoals].some(isNaN)) {
           continue; 
        }

        matches.push({
            id: i,
            league: values[indices.league] || 'N/A',
            homeTeam: values[indices.homeTeam],
            awayTeam: values[indices.awayTeam],
            htHomeGoals,
            htAwayGoals,
            ftHomeGoals,
            ftAwayGoals
        });
    }
    return matches;
};

type StrategyLogic = {
    description: string;
    preCondition: (match: Match) => boolean;
    successCondition: (match: Match) => boolean;
    isConditional: boolean;
};

const STRATEGY_LOGICS: Record<string, StrategyLogic> = {
    // Basic FT results
    'Back Casa (FT)': { description: 'Apostar na vitória do time da casa no final do jogo.', preCondition: () => true, successCondition: m => m.ftHomeGoals > m.ftAwayGoals, isConditional: false },
    'Back Empate (FT)': { description: 'Apostar no empate no final do jogo.', preCondition: () => true, successCondition: m => m.ftHomeGoals === m.ftAwayGoals, isConditional: false },
    'Back Visitante (FT)': { description: 'Apostar na vitória do time visitante no final do jogo.', preCondition: () => true, successCondition: m => m.ftHomeGoals < m.ftAwayGoals, isConditional: false },
    
    // Basic HT results
    'Back Casa (HT)': { description: 'Apostar na vitória do time da casa no intervalo.', preCondition: () => true, successCondition: m => m.htHomeGoals > m.htAwayGoals, isConditional: false },
    'Back Empate (HT)': { description: 'Apostar no empate no intervalo.', preCondition: () => true, successCondition: m => m.htHomeGoals === m.htAwayGoals, isConditional: false },
    'Back Visitante (HT)': { description: 'Apostar na vitória do time visitante no intervalo.', preCondition: () => true, successCondition: m => m.htHomeGoals < m.htAwayGoals, isConditional: false },
    
    // Goal markets
    'Over 0.5 HT': { description: 'Pelo menos 1 gol marcado no primeiro tempo.', preCondition: () => true, successCondition: m => (m.htHomeGoals + m.htAwayGoals) > 0, isConditional: false },
    'Over 1.5 FT': { description: 'Pelo menos 2 gols marcados no jogo todo.', preCondition: () => true, successCondition: m => (m.ftHomeGoals + m.ftAwayGoals) > 1, isConditional: false },
    'Over 2.5 FT': { description: 'Pelo menos 3 gols marcados no jogo todo.', preCondition: () => true, successCondition: m => (m.ftHomeGoals + m.ftAwayGoals) > 2, isConditional: false },
    'Under 2.5 FT': { description: 'Menos de 3 gols marcados no jogo todo.', preCondition: () => true, successCondition: m => (m.ftHomeGoals + m.ftAwayGoals) < 3, isConditional: false },
    'Ambas Marcam (BTTS)': { description: 'Ambos os times marcam pelo menos um gol no jogo.', preCondition: () => true, successCondition: m => m.ftHomeGoals > 0 && m.ftAwayGoals > 0, isConditional: false },
    'Over 0.5 ST': { description: 'Pelo menos 1 gol marcado no segundo tempo.', preCondition: () => true, successCondition: m => (m.ftHomeGoals + m.ftAwayGoals) > (m.htHomeGoals + m.htAwayGoals), isConditional: false },

    // HT/FT combinations
    'Casa Vence ao Intervalo e Vence no Final': { description: 'Time da casa está ganhando no HT e vence a partida.', preCondition: m => m.htHomeGoals > m.htAwayGoals, successCondition: m => m.ftHomeGoals > m.ftAwayGoals, isConditional: true },
    'Visitante Vence ao Intervalo e Vence no Final': { description: 'Visitante está ganhando no HT e vence a partida.', preCondition: m => m.htHomeGoals < m.htAwayGoals, successCondition: m => m.ftHomeGoals < m.ftAwayGoals, isConditional: true },
    'Empate no Intervalo e Casa Vence no Final': { description: 'Jogo empatado no HT e o time da casa vence.', preCondition: m => m.htHomeGoals === m.htAwayGoals, successCondition: m => m.ftHomeGoals > m.ftAwayGoals, isConditional: true },
    'Empate no Intervalo e Visitante Vence no Final': { description: 'Jogo empatado no HT e o time visitante vence.', preCondition: m => m.htHomeGoals === m.htAwayGoals, successCondition: m => m.ftHomeGoals < m.ftAwayGoals, isConditional: true },
    'Empate HT / Empate FT': { description: 'Jogo empatado no HT e termina empatado no final.', preCondition: m => m.htHomeGoals === m.htAwayGoals, successCondition: m => m.ftHomeGoals === m.ftAwayGoals, isConditional: true },
    'Manutenção do Placar do HT no FT': { description: 'O placar final do jogo é exatamente o mesmo do intervalo.', preCondition: () => true, successCondition: m => m.ftHomeGoals === m.htHomeGoals && m.ftAwayGoals === m.htAwayGoals, isConditional: false },

    // Conditional scenarios based on HT score
    'Casa Vence (FT) após 1-0 (HT)': { description: 'Time da casa está ganhando por 1-0 no HT e vence a partida.', preCondition: m => m.htHomeGoals === 1 && m.htAwayGoals === 0, successCondition: m => m.ftHomeGoals > m.ftAwayGoals, isConditional: true },
    'Visitante Vence (FT) após 0-1 (HT)': { description: 'Time visitante está ganhando por 0-1 no HT e vence a partida.', preCondition: m => m.htHomeGoals === 0 && m.htAwayGoals === 1, successCondition: m => m.ftHomeGoals < m.ftAwayGoals, isConditional: true },
    'Casa Vence (FT) após 2-0 (HT)': { description: 'Time da casa está ganhando por 2-0 no HT e vence a partida.', preCondition: m => m.htHomeGoals === 2 && m.htAwayGoals === 0, successCondition: m => m.ftHomeGoals > m.ftAwayGoals, isConditional: true },
    'Visitante Vence (FT) após 0-2 (HT)': { description: 'Time visitante está ganhando por 0-2 no HT e vence a partida.', preCondition: m => m.htHomeGoals === 0 && m.htAwayGoals === 2, successCondition: m => m.ftHomeGoals < m.ftAwayGoals, isConditional: true },
    'Visitante Vence no HT por 1 gol e Vence no Final': { description: 'Visitante está ganhando no HT por 1 gol de diferença e vence a partida.', preCondition: m => m.htAwayGoals - m.htHomeGoals === 1, successCondition: m => m.ftHomeGoals < m.ftAwayGoals, isConditional: true },
};

const calculateStats = (matches: Match[], logic: StrategyLogic): StrategyStats => {
    const applicableMatches = matches.filter(logic.preCondition);
    const successes = applicableMatches.filter(logic.successCondition).length;
    const occurrences = applicableMatches.length;
    const successRate = occurrences > 0 ? parseFloat(((successes / occurrences) * 100).toFixed(2)) : 0;
    const breakEvenOdd = successRate > 0 ? 100 / successRate : Infinity;
    
    return {
        name: '', // Will be filled in by the caller
        description: logic.description,
        occurrences,
        successes,
        successRate,
        breakEvenOdd,
    };
}

export const analyzeData = (matches: Match[]): StrategyStats[] => {
    const totalMatches = matches.length;
    if (totalMatches === 0) return [];

    const conditionalStrategies = Object.entries(STRATEGY_LOGICS)
        .filter(([, logic]) => logic.isConditional)
        .map(([name, logic]) => ({ ...calculateStats(matches, logic), name }));

    const unconditionalStrategies = Object.entries(STRATEGY_LOGICS)
        .filter(([, logic]) => !logic.isConditional)
        .map(([name, logic]) => {
            const successes = matches.filter(logic.successCondition).length;
            const successRate = totalMatches > 0 ? parseFloat(((successes / totalMatches) * 100).toFixed(2)) : 0;
            const breakEvenOdd = successRate > 0 ? 100 / successRate : Infinity;
            return {
                name,
                description: logic.description,
                occurrences: totalMatches,
                successes,
                successRate,
                breakEvenOdd,
            };
        });

    const results = [...conditionalStrategies, ...unconditionalStrategies];

    return results.sort((a, b) => b.successRate - a.successRate);
};

export const getStrategyDetails = (matches: Match[], strategyName: string): StrategyDetails | null => {
    const logic = STRATEGY_LOGICS[strategyName];
    if (!logic) return null;

    const applicableMatches = matches.filter(logic.preCondition);

    const stats = logic.isConditional
        ? calculateStats(matches, logic)
        : {
            name: strategyName,
            description: logic.description,
            occurrences: matches.length,
            successes: matches.filter(logic.successCondition).length,
            successRate: matches.length > 0 ? parseFloat(((matches.filter(logic.successCondition).length / matches.length) * 100).toFixed(2)) : 0,
            breakEvenOdd: 0 // will be recalculated
        };
    stats.name = strategyName;
    stats.breakEvenOdd = stats.successRate > 0 ? 100 / stats.successRate : Infinity;
    
    const breakEvenOdd = stats.breakEvenOdd;

    const matchInstances: MatchInstance[] = applicableMatches.map(match => ({
        match,
        isSuccess: logic.successCondition(match),
    }));

    const leagueGroups = applicableMatches.reduce((acc, match) => {
        acc[match.league] = acc[match.league] || [];
        acc[match.league].push(match);
        return acc;
    }, {} as Record<string, Match[]>);

    const leaguePerformances: LeaguePerformance[] = Object.entries(leagueGroups).map(([league, leagueMatches]) => {
        const successes = leagueMatches.filter(logic.successCondition).length;
        const occurrences = leagueMatches.length;
        return {
            league,
            occurrences,
            successes,
            successRate: occurrences > 0 ? parseFloat(((successes / occurrences) * 100).toFixed(2)) : 0,
        };
    }).sort((a, b) => b.successRate - a.successRate);

    return {
        stats,
        breakEvenOdd,
        leaguePerformances,
        matchInstances,
    };
};

export const getInverseStrategyFullDetails = (matches: Match[], strategyName: string): StrategyDetails | null => {
    const originalLogic = STRATEGY_LOGICS[strategyName];
    if (!originalLogic) return null;

    const reverseLogic: StrategyLogic = {
        ...originalLogic,
        successCondition: (match) => !originalLogic.successCondition(match),
    };

    const applicableMatches = matches.filter(reverseLogic.preCondition);
    
    const stats = originalLogic.isConditional
        ? calculateStats(matches, reverseLogic)
        : {
            name: `Inverso de: ${strategyName}`,
            description: `Análise da falha da estratégia '${strategyName}'.`,
            occurrences: matches.length,
            successes: matches.filter(reverseLogic.successCondition).length,
            successRate: matches.length > 0 ? parseFloat(((matches.filter(reverseLogic.successCondition).length / matches.length) * 100).toFixed(2)) : 0,
            breakEvenOdd: 0 // will be recalculated
        };
    stats.name = `Inverso de: ${strategyName}`;
    stats.description = `Análise da falha da estratégia '${strategyName}'.`;
    stats.breakEvenOdd = stats.successRate > 0 ? 100 / stats.successRate : Infinity;

    const breakEvenOdd = stats.breakEvenOdd;

    const matchInstances: MatchInstance[] = applicableMatches.map(match => ({
        match,
        isSuccess: reverseLogic.successCondition(match),
    }));

    const leagueGroups = applicableMatches.reduce((acc, match) => {
        acc[match.league] = acc[match.league] || [];
        acc[match.league].push(match);
        return acc;
    }, {} as Record<string, Match[]>);

    const leaguePerformances: LeaguePerformance[] = Object.entries(leagueGroups).map(([league, leagueMatches]) => {
        const successes = leagueMatches.filter(reverseLogic.successCondition).length;
        const occurrences = leagueMatches.length;
        return {
            league,
            occurrences,
            successes,
            successRate: occurrences > 0 ? parseFloat(((successes / occurrences) * 100).toFixed(2)) : 0,
        };
    }).sort((a, b) => b.successRate - a.successRate);

    return {
        stats,
        breakEvenOdd,
        leaguePerformances,
        matchInstances,
    };
};


// --- ADVANCED ANALYSIS ---

const parseMovingAverageWindows = (type: SimulationType): [number, number] => {
    switch (type) {
        case 'ma5': return [5, 0];
        case 'ma8': return [8, 0];
        case 'ma10': return [10, 0];
        case 'ma20': return [20, 0];
        case 'ma40': return [40, 0];
        case 'ma75': return [75, 0];
        case 'ma20_8': return [20, 8];
        case 'ma40_10': return [40, 10];
        default: return [0, 0]; // base case
    }
};

export const runSimulation = (
    matchInstances: MatchInstance[],
    breakEvenOdd: number,
    overallSuccessRate: number,
    primaryFilter: SimulationType,
    secondaryFilter: SimulationType | null,
    isContrarian: boolean
): SimulationResult => {
    let balance = 0;
    let betsPlaced = 0;
    let peakBalance = 0;
    let maxDrawdown = 0;
    const data: { match: number, balance: number }[] = [];
    
    const [primaryLong, primaryShort] = parseMovingAverageWindows(primaryFilter);
    const [secondaryLong, secondaryShort] = secondaryFilter ? parseMovingAverageWindows(secondaryFilter) : [0, 0];

    const profit = isFinite(breakEvenOdd) ? breakEvenOdd - 1 : 0;
    const loss = -1;

    const contrarianSuccessRate = 100 - overallSuccessRate;
    const contrarianBreakEvenOdd = contrarianSuccessRate > 0 ? 100 / contrarianSuccessRate : Infinity;
    const contrarianProfit = isFinite(contrarianBreakEvenOdd) ? contrarianBreakEvenOdd - 1 : 0;
    
    const primaryHistory: boolean[] = [];
    const secondaryHistory: boolean[] = [];
    const betHistory: { betOn: boolean, isSuccess: boolean }[] = [];

    const checkCondition = (history: boolean[], longWindow: number, shortWindow: number, overallRate: number) => {
         if (history.length < Math.max(longWindow, shortWindow)) return false;
         if (shortWindow === 0) {
            const recentSuccesses = history.slice(-longWindow).filter(s => s).length;
            return ((recentSuccesses / longWindow) * 100) > overallRate;
        } else {
            const longSuccesses = history.slice(-longWindow).filter(s => s).length;
            const shortSuccesses = history.slice(-shortWindow).filter(s => s).length;
            const longRate = (longSuccesses / longWindow) * 100;
            const shortRate = (shortSuccesses / shortWindow) * 100;
            return longRate > overallRate && shortRate > overallRate;
        }
    };

    for (let i = 0; i < matchInstances.length; i++) {
        const instance = matchInstances[i];
        let shouldBet = false;

        const passesPrimary = primaryFilter === 'base' || checkCondition(primaryHistory, primaryLong, primaryShort, overallSuccessRate);
        
        if (passesPrimary) {
            const passesSecondary = !secondaryFilter || checkCondition(secondaryHistory, secondaryLong, secondaryShort, overallSuccessRate);
            if (passesSecondary) {
                shouldBet = true;
            }
            secondaryHistory.push(instance.isSuccess);
        }
        
        if (shouldBet) {
            betsPlaced++;
            if (isContrarian) {
                balance += !instance.isSuccess ? contrarianProfit : loss;
            } else {
                balance += instance.isSuccess ? profit : loss;
            }
        }

        betHistory.push({ betOn: shouldBet, isSuccess: instance.isSuccess });
        peakBalance = Math.max(peakBalance, balance);
        maxDrawdown = Math.max(maxDrawdown, peakBalance - balance);
        
        data.push({ match: i + 1, balance });
        primaryHistory.push(instance.isSuccess);
    }

    let drawdownRatioText = 'N/A';
    if (balance > 0) {
        if (maxDrawdown > 0) {
            drawdownRatioText = (balance / maxDrawdown).toFixed(2);
        } else {
            drawdownRatioText = 'Perfeito';
        }
    }

    return {
        chartData: data,
        finalBalance: balance,
        totalBets: betsPlaced,
        profitPerBet: betsPlaced > 0 ? (balance / betsPlaced) * 100 : 0,
        drawdownRatioText,
        maxDrawdown,
    };
};

export const performAdvancedAnalysis = async (matches: Match[], strategies: StrategyStats[]): Promise<{
    rankedSimulations: AdvancedSimulationResult[]
}> => {
    return new Promise(resolve => {
        const allSimulations: AdvancedSimulationResult[] = [];
        const primaryFilters: SimulationType[] = ['base', 'ma5', 'ma10', 'ma20', 'ma40', 'ma75', 'ma20_8', 'ma40_10'];
        const secondaryFilters: (SimulationType | null)[] = [null, 'ma5', 'ma8', 'ma10', 'ma20', 'ma40', 'ma20_8', 'ma40_10'];

        for (const strategy of strategies) {
            // 1. Standard
            const standardDetails = getStrategyDetails(matches, strategy.name);
            if (standardDetails) {
                 for (const pFilter of primaryFilters) {
                    for (const sFilter of secondaryFilters) {
                        if(pFilter === 'base' && sFilter) continue; // No secondary for base
                        const result = runSimulation(standardDetails.matchInstances, standardDetails.breakEvenOdd, standardDetails.stats.successRate, pFilter, sFilter, false);
                        allSimulations.push({ ...result, strategyName: strategy.name, analysisType: 'Padrão', primaryFilter: pFilter, secondaryFilter: sFilter });
                    }
                }
            }

            // 2. Inverse
            const inverseDetails = getInverseStrategyFullDetails(matches, strategy.name);
            if (inverseDetails) {
                 for (const pFilter of primaryFilters) {
                    for (const sFilter of secondaryFilters) {
                        if(pFilter === 'base' && sFilter) continue;
                        const result = runSimulation(inverseDetails.matchInstances, inverseDetails.breakEvenOdd, inverseDetails.stats.successRate, pFilter, sFilter, false);
                        allSimulations.push({ ...result, strategyName: strategy.name, analysisType: 'Inversa', primaryFilter: pFilter, secondaryFilter: sFilter });
                    }
                }
            }
            
            // 3. Contrarian Standard
            if (standardDetails) {
                 for (const pFilter of primaryFilters.filter(f => f !== 'base')) { // Contrarian requires a filter
                    for (const sFilter of secondaryFilters) {
                        const result = runSimulation(standardDetails.matchInstances, standardDetails.breakEvenOdd, standardDetails.stats.successRate, pFilter, sFilter, true);
                        allSimulations.push({ ...result, strategyName: strategy.name, analysisType: 'Contrária', primaryFilter: pFilter, secondaryFilter: sFilter });
                    }
                }
            }

            // 4. Contrarian Inverse
            if (inverseDetails) {
                 for (const pFilter of primaryFilters.filter(f => f !== 'base')) { // Contrarian requires a filter
                    for (const sFilter of secondaryFilters) {
                        const result = runSimulation(inverseDetails.matchInstances, inverseDetails.breakEvenOdd, inverseDetails.stats.successRate, pFilter, sFilter, true);
                        allSimulations.push({ ...result, strategyName: strategy.name, analysisType: 'Contrária Inversa', primaryFilter: pFilter, secondaryFilter: sFilter });
                    }
                }
            }
        }

        const rankedSimulations = allSimulations
            .filter(s => s.finalBalance > 0 && s.totalBets > 80) // Filter for profitable and robust results
            .sort((a, b) => {
                const aRatio = a.drawdownRatioText === 'Perfeito' ? Infinity : parseFloat(a.drawdownRatioText);
                const bRatio = b.drawdownRatioText === 'Perfeito' ? Infinity : parseFloat(b.drawdownRatioText);
                
                if (bRatio !== aRatio) {
                    return bRatio - aRatio;
                }
                 if (b.finalBalance !== a.finalBalance) {
                    return b.finalBalance - a.finalBalance;
                }
                return b.totalBets - a.totalBets;
            });

        resolve({ rankedSimulations });
    });
};