
import React, { useMemo } from 'react';
import { MatchInstance, SimulationType } from '../types';
import { runSimulation } from '../services/analysisService';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';

interface SimulationChartProps {
    matchInstances: MatchInstance[];
    breakEvenOdd: number;
    overallSuccessRate: number;
    primarySimulationType: SimulationType;
    secondarySimulationType?: SimulationType | null;
    isContrarian?: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-gray-900 border border-gray-700 p-3 rounded-lg shadow-lg">
                <p className="text-gray-200 font-semibold">{`Ocorrência: ${label}`}</p>
                <p style={{ color: payload[0].stroke }}>{`${payload[0].name}: ${payload[0].value.toFixed(2)} unidades`}</p>
            </div>
        );
    }
    return null;
};


const SimulationChart: React.FC<SimulationChartProps> = ({ matchInstances, breakEvenOdd, overallSuccessRate, primarySimulationType, secondarySimulationType = null, isContrarian = false }) => {
    const { chartData, finalBalance, totalBets, profitPerBet, drawdownRatioText } = useMemo(() => {
        return runSimulation(
            matchInstances,
            breakEvenOdd,
            overallSuccessRate,
            primarySimulationType,
            secondarySimulationType,
            isContrarian
        );
    }, [matchInstances, breakEvenOdd, overallSuccessRate, primarySimulationType, secondarySimulationType, isContrarian]);

    if (matchInstances.length === 0) {
        return <p className="text-gray-500 text-center py-8">Não há dados de partidas suficientes para a simulação.</p>;
    }
    
    const lineColor = isContrarian ? '#22D3EE' : '#10B981'; // Cyan for contrarian, Green for standard

    return (
        <div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-center">
                <div className="bg-gray-700 p-3 rounded-lg">
                    <p className="text-sm text-gray-400">Saldo Final</p>
                    <p className={`text-2xl font-bold ${finalBalance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {finalBalance.toFixed(2)}
                    </p>
                </div>
                <div className="bg-gray-700 p-3 rounded-lg">
                    <p className="text-sm text-gray-400">Total de Apostas</p>
                    <p className="text-2xl font-bold text-white">{totalBets}</p>
                </div>
                <div className="bg-gray-700 p-3 rounded-lg">
                    <p className="text-sm text-gray-400">ROI (por aposta)</p>
                    <p className={`text-2xl font-bold ${profitPerBet >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {profitPerBet.toFixed(2)}%
                    </p>
                </div>
                <div className="bg-gray-700 p-3 rounded-lg">
                    <p className="text-sm text-gray-400">Lucro / Drawdown</p>
                    <p className={`text-2xl font-bold ${finalBalance > 0 ? 'text-green-400' : 'text-gray-400'}`}>
                        {drawdownRatioText}
                    </p>
                </div>
            </div>

            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="match" tick={{ fontSize: 12, fill: '#9CA3AF' }} label={{ value: 'Nº de Ocorrências', position: 'insideBottom', offset: -5, fill: '#9CA3AF', fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} domain={['auto', 'auto']} label={{ value: 'Unidades', angle: -90, position: 'insideLeft', fill: '#9CA3AF', fontSize: 12 }}/>
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: lineColor, strokeWidth: 1 }} />
                    <Legend verticalAlign="top" wrapperStyle={{paddingBottom: '10px'}} />
                    <ReferenceLine y={0} stroke="#6B7280" strokeDasharray="3 3" />
                    <Line type="monotone" dataKey="balance" name="Saldo" stroke={lineColor} strokeWidth={2} dot={false} />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

export default SimulationChart;
