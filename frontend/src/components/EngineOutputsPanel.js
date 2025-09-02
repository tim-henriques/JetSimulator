/**
 * Engine Outputs Panel Component - NASA EngineSim Style
 * ====================================================
 * 
 * Clean, card-based layout for displaying key engine performance metrics
 * in a scientific instrument style similar to NASA Glenn's EngineSim.
 */

import React from 'react';
import styled from 'styled-components';

// Styled Components
const OutputsContainer = styled.div`
  background: #f8f9fa;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 24px;
  font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif;
`;

const SectionHeader = styled.h3`
  color: #1e293b;
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 20px 0;
  padding-bottom: 8px;
  border-bottom: 2px solid #10b981;
`;

const MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
`;

const MetricCard = styled.div`
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 20px;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
  
  &:hover {
    border-color: #10b981;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.1);
    transform: translateY(-1px);
  }
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 4px;
    height: 100%;
    background: ${props => props.color || '#10b981'};
  }
`;

const MetricLabel = styled.div`
  font-size: 12px;
  font-weight: 500;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
  line-height: 1.2;
`;

const MetricValue = styled.div`
  font-size: 24px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 4px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
`;

const MetricUnit = styled.span`
  font-size: 14px;
  font-weight: 500;
  color: #10b981;
  margin-left: 4px;
`;

const MetricSubtext = styled.div`
  font-size: 11px;
  color: #9ca3af;
  line-height: 1.3;
`;

const StatusIndicator = styled.div`
  position: absolute;
  top: 16px;
  right: 16px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => {
    switch (props.status) {
      case 'optimal': return '#10b981';
      case 'warning': return '#f59e0b';
      case 'critical': return '#ef4444';
      default: return '#6b7280';
    }
  }};
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
  
  ${props => props.status === 'optimal' && `
    animation: pulse 2s infinite;
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  `}
`;

const PerformanceBar = styled.div`
  width: 100%;
  height: 4px;
  background: #f3f4f6;
  border-radius: 2px;
  margin-top: 12px;
  overflow: hidden;
`;

const PerformanceFill = styled.div`
  height: 100%;
  width: ${props => Math.min(100, Math.max(0, props.percentage))}%;
  background: linear-gradient(90deg, ${props => props.color}, ${props => props.color}AA);
  border-radius: 2px;
  transition: width 0.8s ease;
`;

// Utility functions
const formatNumber = (value, decimals = 1) => {
  if (value === null || value === undefined || isNaN(value)) return '--';
  
  if (Math.abs(value) >= 1000000) {
    return (value / 1000000).toFixed(decimals) + 'M';
  } else if (Math.abs(value) >= 1000) {
    return (value / 1000).toFixed(decimals) + 'K';
  } else {
    return value.toFixed(decimals);
  }
};

const getStatusForMetric = (value, metric) => {
  switch (metric) {
    case 'thrust':
      if (value > 80000) return 'optimal';
      if (value > 40000) return 'warning';
      return 'critical';
    case 'efficiency':
      if (value > 25) return 'optimal';
      if (value > 15) return 'warning';
      return 'critical';
    case 'tsfc':
      if (value < 0.8) return 'optimal';
      if (value < 1.2) return 'warning';
      return 'critical';
    case 'exhaust_temp':
      if (value < 1200) return 'optimal';
      if (value < 1600) return 'warning';
      return 'critical';
    default:
      return 'optimal';
  }
};

const getColorForMetric = (metric) => {
  switch (metric) {
    case 'thrust': return '#3b82f6';
    case 'efficiency': return '#10b981';
    case 'fuel_flow': return '#f59e0b';
    case 'air_flow': return '#06b6d4';
    case 'tsfc': return '#8b5cf6';
    case 'epr': return '#f97316';
    case 'exhaust_temp': return '#ef4444';
    case 'npr': return '#84cc16';
    default: return '#6b7280';
  }
};

// Component
const EngineOutputsPanel = ({ engineData }) => {
  // Default values if no engine data
  const defaultData = {
    thrust: 0,
    efficiency: 0,
    fuel_consumption: 0,
    corrected_air_flow: 0,
    exhaust_temp: 288,
    exhaust_velocity: 0,
    epr: 1.0,
    npr: 1.0
  };
  
  const data = { ...defaultData, ...engineData };
  
  // Calculate derived metrics
  const tsfc = data.fuel_consumption * 1000; // Convert to g/kN/s
  const fuelFlowRate = data.total_fuel_flow || (data.corrected_air_flow * data.fuel_consumption);
  
  const metrics = [
    {
      key: 'thrust',
      label: 'Net Thrust',
      value: data.thrust,
      unit: 'N',
      subtext: 'Total propulsive force',
      color: getColorForMetric('thrust'),
      status: getStatusForMetric(data.thrust, 'thrust'),
      percentage: (data.thrust / 100000) * 100
    },
    {
      key: 'efficiency',
      label: 'Thermal Efficiency',
      value: data.efficiency,
      unit: '%',
      subtext: 'Energy conversion efficiency',
      color: getColorForMetric('efficiency'),
      status: getStatusForMetric(data.efficiency, 'efficiency'),
      percentage: data.efficiency
    },
    {
      key: 'fuel_flow',
      label: 'Fuel Flow',
      value: fuelFlowRate,
      unit: 'kg/s',
      subtext: 'Mass fuel consumption rate',
      color: getColorForMetric('fuel_flow'),
      status: 'optimal'
    },
    {
      key: 'air_flow',
      label: 'Air Flow',
      value: data.corrected_air_flow,
      unit: 'kg/s',
      subtext: 'Corrected air mass flow',
      color: getColorForMetric('air_flow'),
      status: 'optimal'
    },
    {
      key: 'tsfc',
      label: 'TSFC',
      value: tsfc,
      unit: 'g/kN/s',
      subtext: 'Thrust specific fuel consumption',
      color: getColorForMetric('tsfc'),
      status: getStatusForMetric(tsfc, 'tsfc')
    },
    {
      key: 'epr',
      label: 'EPR',
      value: data.epr || (data.turbine_exit_pressure / data.ambient_pressure),
      unit: 'ratio',
      subtext: 'Engine pressure ratio',
      color: getColorForMetric('epr'),
      status: 'optimal'
    },
    {
      key: 'exhaust_temp',
      label: 'Exhaust Temp',
      value: data.exhaust_temp - 273.15, // Convert to Celsius
      unit: '°C',
      subtext: 'Turbine exit temperature',
      color: getColorForMetric('exhaust_temp'),
      status: getStatusForMetric(data.exhaust_temp, 'exhaust_temp'),
      percentage: ((data.exhaust_temp - 273.15) / 1500) * 100
    },
    {
      key: 'npr',
      label: 'NPR',
      value: data.npr || (data.turbine_exit_pressure / data.ambient_pressure),
      unit: 'ratio',
      subtext: 'Nozzle pressure ratio',
      color: getColorForMetric('npr'),
      status: 'optimal'
    }
  ];

  return (
    <OutputsContainer>
      <SectionHeader>Engine Performance Metrics</SectionHeader>
      <MetricsGrid>
        {metrics.map((metric) => (
          <MetricCard key={metric.key} color={metric.color}>
            <StatusIndicator status={metric.status} />
            <MetricLabel>{metric.label}</MetricLabel>
            <MetricValue>
              {formatNumber(metric.value, metric.key === 'efficiency' ? 1 : 
                           metric.key === 'tsfc' ? 0 : 
                           metric.key.includes('ratio') ? 2 : 0)}
              <MetricUnit>{metric.unit}</MetricUnit>
            </MetricValue>
            <MetricSubtext>{metric.subtext}</MetricSubtext>
            {metric.percentage !== undefined && (
              <PerformanceBar>
                <PerformanceFill 
                  percentage={metric.percentage} 
                  color={metric.color}
                />
              </PerformanceBar>
            )}
          </MetricCard>
        ))}
      </MetricsGrid>
    </OutputsContainer>
  );
};

export default EngineOutputsPanel;
