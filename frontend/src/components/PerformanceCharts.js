import React from 'react';
import styled from 'styled-components';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const ChartsContainer = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  
  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const ChartPanel = styled.div`
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 15px;
  padding: 20px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
`;

const ChartTitle = styled.h3`
  font-size: 1.2rem;
  margin-bottom: 15px;
  color: #fff;
  text-align: center;
  font-weight: 600;
`;

const WideChartPanel = styled(ChartPanel)`
  grid-column: 1 / -1;
`;

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: '10px',
        borderRadius: '8px',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        color: 'white'
      }}>
        <p style={{ marginBottom: '5px' }}>Time: {new Date(label).toLocaleTimeString()}</p>
        {payload.map((entry, index) => (
          <p key={index} style={{ color: entry.color, margin: '2px 0' }}>
            {`${entry.dataKey}: ${typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}${entry.unit || ''}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const LoadingPlaceholder = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 1rem;
`;

const PerformanceCharts = ({ history, currentResults, loading }) => {
  // Prepare data for time-series charts
  const chartData = history.map((point, index) => ({
    ...point,
    index,
    time: new Date(point.timestamp).toLocaleTimeString()
  }));

  // Current performance breakdown for pie chart
  const performanceBreakdown = currentResults ? [
    { name: 'Thrust', value: Math.round(currentResults.thrust), color: '#ff6b6b' },
    { name: 'Temperature', value: Math.round(currentResults.exhaust_temperature - 273), color: '#feca57' },
    { name: 'Efficiency', value: Math.round(currentResults.efficiency * 10), color: '#48dbfb' },
    { name: 'Fuel Rate', value: Math.round(currentResults.fuel_consumption * 100000), color: '#ff9ff3' }
  ] : [];

  // Component comparison data
  const componentData = currentResults ? [
    {
      name: 'Compressor',
      temperature: Math.round(currentResults.compressor_exit_temp - 273),
      pressure: Math.round(currentResults.ambient_pressure / 1000)
    },
    {
      name: 'Combustor',
      temperature: Math.round(currentResults.combustor_exit_temp - 273),
      pressure: Math.round(currentResults.ambient_pressure / 1000)
    },
    {
      name: 'Turbine',
      temperature: Math.round(currentResults.turbine_exit_temp - 273),
      pressure: Math.round(currentResults.ambient_pressure / 1000)
    }
  ] : [];

  if (loading && !currentResults) {
    return (
      <ChartsContainer>
        <ChartPanel>
          <LoadingPlaceholder>Loading thrust data...</LoadingPlaceholder>
        </ChartPanel>
        <ChartPanel>
          <LoadingPlaceholder>Loading temperature data...</LoadingPlaceholder>
        </ChartPanel>
      </ChartsContainer>
    );
  }

  return (
    <ChartsContainer>
      {/* Real-time Thrust Chart */}
      <ChartPanel>
        <ChartTitle>🚀 Thrust Output</ChartTitle>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.2)" />
            <XAxis 
              dataKey="index" 
              stroke="rgba(255,255,255,0.7)"
              fontSize={12}
            />
            <YAxis 
              stroke="rgba(255,255,255,0.7)"
              fontSize={12}
              tickFormatter={(value) => `${(value/1000).toFixed(0)}k`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area 
              type="monotone" 
              dataKey="thrust" 
              stroke="#ff6b6b" 
              fill="url(#thrustGradient)"
              strokeWidth={2}
            />
            <defs>
              <linearGradient id="thrustGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ff6b6b" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#ff6b6b" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
          </AreaChart>
        </ResponsiveContainer>
      </ChartPanel>

      {/* Real-time Temperature Chart */}
      <ChartPanel>
        <ChartTitle>🌡️ Exhaust Temperature</ChartTitle>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.2)" />
            <XAxis 
              dataKey="index" 
              stroke="rgba(255,255,255,0.7)"
              fontSize={12}
            />
            <YAxis 
              stroke="rgba(255,255,255,0.7)"
              fontSize={12}
              tickFormatter={(value) => `${Math.round(value-273)}°C`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line 
              type="monotone" 
              dataKey="exhaust_temperature" 
              stroke="#feca57" 
              strokeWidth={3}
              dot={{ fill: '#feca57', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, stroke: '#feca57', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartPanel>

      {/* Engine Component Temperatures */}
      <ChartPanel>
        <ChartTitle>🔥 Component Temperatures</ChartTitle>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={componentData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.2)" />
            <XAxis 
              dataKey="name" 
              stroke="rgba(255,255,255,0.7)"
              fontSize={12}
            />
            <YAxis 
              stroke="rgba(255,255,255,0.7)"
              fontSize={12}
              tickFormatter={(value) => `${value}°C`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="temperature" 
              fill="url(#temperatureGradient)"
              radius={[4, 4, 0, 0]}
            />
            <defs>
              <linearGradient id="temperatureGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ff9f43" stopOpacity={0.9}/>
                <stop offset="95%" stopColor="#ff6348" stopOpacity={0.7}/>
              </linearGradient>
            </defs>
          </BarChart>
        </ResponsiveContainer>
      </ChartPanel>

      {/* Performance Efficiency Over Time */}
      <ChartPanel>
        <ChartTitle>⚡ Thermal Efficiency</ChartTitle>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.2)" />
            <XAxis 
              dataKey="index" 
              stroke="rgba(255,255,255,0.7)"
              fontSize={12}
            />
            <YAxis 
              stroke="rgba(255,255,255,0.7)"
              fontSize={12}
              tickFormatter={(value) => `${value.toFixed(1)}%`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area 
              type="monotone" 
              dataKey="efficiency" 
              stroke="#48dbfb" 
              fill="url(#efficiencyGradient)"
              strokeWidth={2}
            />
            <defs>
              <linearGradient id="efficiencyGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#48dbfb" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#48dbfb" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
          </AreaChart>
        </ResponsiveContainer>
      </ChartPanel>

      {/* Combined Performance Overview */}
      <WideChartPanel>
        <ChartTitle>📊 Complete Performance Profile</ChartTitle>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.2)" />
            <XAxis 
              dataKey="time" 
              stroke="rgba(255,255,255,0.7)"
              fontSize={11}
            />
            <YAxis 
              yAxisId="left"
              stroke="rgba(255,255,255,0.7)"
              fontSize={11}
              tickFormatter={(value) => `${(value/1000).toFixed(0)}k`}
            />
            <YAxis 
              yAxisId="right" 
              orientation="right"
              stroke="rgba(255,255,255,0.7)"
              fontSize={11}
              tickFormatter={(value) => `${Math.round(value-273)}°C`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            
            <Line 
              yAxisId="left"
              type="monotone" 
              dataKey="thrust" 
              stroke="#ff6b6b" 
              strokeWidth={2}
              name="Thrust (N)"
            />
            <Line 
              yAxisId="right"
              type="monotone" 
              dataKey="exhaust_temperature" 
              stroke="#feca57" 
              strokeWidth={2}
              name="Exhaust Temp (K)"
            />
            <Line 
              yAxisId="left"
              type="monotone" 
              dataKey="efficiency" 
              stroke="#48dbfb" 
              strokeWidth={2}
              name="Efficiency (%)"
              strokeDasharray="5 5"
            />
          </LineChart>
        </ResponsiveContainer>
      </WideChartPanel>
    </ChartsContainer>
  );
};

export default PerformanceCharts;
