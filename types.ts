
export interface Match {
    id: number;
    league: string;
    homeTeam: string;
    awayTeam: string;
    htHomeGoals: number;
    htAwayGoals: number;
    ftHomeGoals: number;
    ftAwayGoals: number;
}

export interface StrategyStats {
    name: string;
    description: string;
    occurrences: number;
    successes: number;
    successRate: number;
    breakEvenOdd: number;
}

export interface LeaguePerformance {
    league: string;
    occurrences: number;
    successes: number;
    successRate: number;
}

export interface MatchInstance {
    match: Match;
    isSuccess: boolean;
}

export interface StrategyDetails {
    stats: StrategyStats;
    breakEvenOdd: number;
    leaguePerformances: LeaguePerformance[];
    matchInstances: MatchInstance[];
}

export interface ReverseStrategyStats {
    name: string;
    description: string;
    stats: StrategyStats;
    breakEvenOdd: number;
}

export type SimulationType = 'base' | 'ma5' | 'ma8' | 'ma10' | 'ma20' | 'ma40' | 'ma75' | 'ma20_8' | 'ma40_10';

export interface SimulationResult {
    chartData: { match: number, balance: number }[];
    finalBalance: number;
    totalBets: number;
    profitPerBet: number;
    drawdownRatioText: string;
    maxDrawdown: number;
}

export interface AdvancedSimulationResult extends SimulationResult {
    strategyName: string;
    analysisType: 'Padrão' | 'Inversa' | 'Contrária' | 'Contrária Inversa';
    primaryFilter: SimulationType;
    secondaryFilter: SimulationType | null;
}

export interface PortfolioSuggestion {
    strategyA: AdvancedSimulationResult;
    strategyB: AdvancedSimulationResult;
    combinedResult: SimulationResult;
}
