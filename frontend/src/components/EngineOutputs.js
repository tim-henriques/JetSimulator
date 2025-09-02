/**
 * Engine Outputs Display Component
 * ===============================
 * 
 * Compact display of key engine performance metrics with units
 * and status indicators following NASA EngineSim conventions.
 */

import React from 'react';
import styled from 'styled-components';
import { EngineOutputs as EngineOutputsData } from '../utils/engineBinding';

// Styled components
const OutputsContainer = styled.div`
  padding: 0;
  margin-bottom: 20px;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
`;

const Title = styled.h3`
  color: #00d4ff;
  font-size: 1.2rem;
  font-weight: 600;
  margin: 0;
`;

const StatusIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: ${props => {
    switch (props.$status) {
      case 'good': return '#48dbfb';
      case 'warning': return '#feca57';
      case 'critical': return '#ff6b6b';
      default: return '#a0a0a0';
    }
  }};
  
  &::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
    animation: ${props => props.$status === 'good' ? 'pulse 2s infinite' : 'none'};
  }
  
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
`;

const MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
`;

const MetricCard = styled.div`
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  padding: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
`;

const MetricLabel = styled.div`
  color: #a0a0a0;
  font-size: 0.75rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
`;

const MetricValue = styled.div`
  color: white;
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.2;
  margin-bottom: 2px;
`;

const MetricUnit = styled.span`
  color: #00d4ff;
  font-size: 0.8rem;
  font-weight: 400;
  margin-left: 4px;
`;

const MetricSubtext = styled.div`
  color: #a0a0a0;
  font-size: 0.7rem;
  line-height: 1.3;
`;

const PerformanceBar = styled.div`
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  margin-top: 6px;
  overflow: hidden;
`;

const PerformanceFill = styled.div`
  height: 100%;
  width: ${props => Math.min(100, Math.max(0, props.$percentage))}%;
  background: ${props => props.$color};
  border-radius: 2px;
  transition: width 0.3s ease;
`;

// Component props (removed TypeScript syntax)

// Helper function to format numbers
const formatNumber = (value, decimals = 1) => {
  if (Math.abs(value) >= 1000000) {
    return (value / 1000000).toFixed(decimals) + 'M';
  } else if (Math.abs(value) >= 1000) {
    return (value / 1000).toFixed(decimals) + 'K';
  } else {
    return value.toFixed(decimals);
  }
};

// Helper function to convert units for display
const convertForDisplay = (value, metric, units) => {
  if (units === 'SI') {
    switch (metric) {
      case 'thrust':
        return { value, unit: 'N' };
      case 'fuelFlow':
        return { value, unit: 'kg/s' };
      case 'airFlow':
        return { value, unit: 'kg/s' };
      case 'tsfc':
        return { value, unit: 'kg/s/N' };
      default:
        return { value, unit: '' };
    }
  } else {
    // Imperial conversions
    switch (metric) {
      case 'thrust':
        return { value: value * 0.224809, unit: 'lbf' }; // N to lbf
      case 'fuelFlow':
        return { value: value * 7936.64, unit: 'lb/hr' }; // kg/s to lb/hr
      case 'airFlow':
        return { value: value * 7936.64, unit: 'lb/hr' }; // kg/s to lb/hr
      case 'tsfc':
        return { value: value * 3600, unit: 'lb/hr/lbf' }; // kg/s/N to lb/hr/lbf
      default:
        return { value, unit: '' };
    }
  }
};

// Determine engine status based on outputs
const getEngineStatus = (outputs) => {
  if (!outputs || outputs.netThrust < 100) return 'off';
  
  if (outputs.exhaust_temperature > 1900) return 'critical';
  if (outputs.efficiency < 20 || outputs.tsfc > 0.001) return 'warning';
  
  return 'good';
};

// Get status text
const getStatusText = (status) => {
  switch (status) {
    case 'good': return 'Optimal Operation';
    case 'warning': return 'Caution Range';
    case 'critical': return 'Critical Parameters';
    case 'off': return 'Engine Off';
    default: return 'Unknown Status';
  }
};

// Main component
export const EngineOutputs = ({ outputs, units, loading = false }) => {
  const status = getEngineStatus(outputs);

  if (loading) {
    return (
      <OutputsContainer>
        <Header>
          <Title>📊 Engine Performance</Title>
          <StatusIndicator $status="off">Computing...</StatusIndicator>
        </Header>
        <div style={{ textAlign: 'center', padding: '20px', color: '#a0a0a0' }}>
          Running simulation...
        </div>
      </OutputsContainer>
    );
  }

  if (!outputs) {
    return (
      <OutputsContainer>
        <Header>
          <Title>📊 Engine Performance</Title>
          <StatusIndicator $status="off">No Data</StatusIndicator>
        </Header>
        <div style={{ textAlign: 'center', padding: '20px', color: '#a0a0a0' }}>
          No simulation data available
        </div>
      </OutputsContainer>
    );
  }

  // Convert values for display
  const thrust = convertForDisplay(outputs.netThrust, 'thrust', units);
  const fuelFlow = convertForDisplay(outputs.fuelFlow, 'fuelFlow', units);
  const airFlow = convertForDisplay(outputs.airFlow, 'airFlow', units);
  const tsfc = convertForDisplay(outputs.tsfc, 'tsfc', units);

  // Calculate performance percentages for bars
  const thrustPercent = Math.min(100, (outputs.netThrust / 100000) * 100);
  const efficiencyPercent = Math.min(100, outputs.efficiency);
  const tempPercent = Math.min(100, ((outputs.exhaust_temperature - 300) / 1700) * 100);

  return (
    <OutputsContainer>
      <Header>
        <Title>📊 Engine Performance</Title>
        <StatusIndicator $status={status}>
          {getStatusText(status)}
        </StatusIndicator>
      </Header>

      <MetricsGrid>
        {/* Net Thrust */}
        <MetricCard>
          <MetricLabel>Net Thrust</MetricLabel>
          <MetricValue>
            {formatNumber(thrust.value, 0)}
            <MetricUnit>{thrust.unit}</MetricUnit>
          </MetricValue>
          <PerformanceBar>
            <PerformanceFill $percentage={thrustPercent} $color="#48dbfb" />
          </PerformanceBar>
          <MetricSubtext>
            {outputs.afterburner_active ? 'With Afterburner' : 'Dry Thrust'}
          </MetricSubtext>
        </MetricCard>

        {/* Fuel Flow */}
        <MetricCard>
          <MetricLabel>Fuel Flow</MetricLabel>
          <MetricValue>
            {formatNumber(fuelFlow.value, 1)}
            <MetricUnit>{fuelFlow.unit}</MetricUnit>
          </MetricValue>
          <MetricSubtext>
            Total consumption rate
          </MetricSubtext>
        </MetricCard>

        {/* TSFC */}
        <MetricCard>
          <MetricLabel>TSFC</MetricLabel>
          <MetricValue>
            {(tsfc.value * 1000).toFixed(2)}
            <MetricUnit>×10⁻³ {tsfc.unit}</MetricUnit>
          </MetricValue>
          <MetricSubtext>
            Thrust specific fuel consumption
          </MetricSubtext>
        </MetricCard>

        {/* Air Flow */}
        <MetricCard>
          <MetricLabel>Air Flow</MetricLabel>
          <MetricValue>
            {formatNumber(airFlow.value, 1)}
            <MetricUnit>{airFlow.unit}</MetricUnit>
          </MetricValue>
          <MetricSubtext>
            Mass flow through engine
          </MetricSubtext>
        </MetricCard>

        {/* Efficiency */}
        <MetricCard>
          <MetricLabel>Thermal Efficiency</MetricLabel>
          <MetricValue>
            {outputs.efficiency.toFixed(1)}
            <MetricUnit>%</MetricUnit>
          </MetricValue>
          <PerformanceBar>
            <PerformanceFill $percentage={efficiencyPercent} $color="#feca57" />
          </PerformanceBar>
          <MetricSubtext>
            Energy conversion efficiency
          </MetricSubtext>
        </MetricCard>

        {/* EPR */}
        <MetricCard>
          <MetricLabel>EPR</MetricLabel>
          <MetricValue>
            {outputs.epr.toFixed(2)}
            <MetricUnit>ratio</MetricUnit>
          </MetricValue>
          <MetricSubtext>
            Engine pressure ratio
          </MetricSubtext>
        </MetricCard>

        {/* Exhaust Temperature */}
        <MetricCard>
          <MetricLabel>Exhaust Temp</MetricLabel>
          <MetricValue>
            {Math.round(outputs.exhaust_temperature - 273.15)}
            <MetricUnit>°C</MetricUnit>
          </MetricValue>
          <PerformanceBar>
            <PerformanceFill 
              $percentage={tempPercent} 
              $color={tempPercent > 80 ? '#ff6b6b' : tempPercent > 60 ? '#feca57' : '#48dbfb'} 
            />
          </PerformanceBar>
          <MetricSubtext>
            {outputs.exhaust_temperature > 1900 ? 'High temperature!' : 'Normal range'}
          </MetricSubtext>
        </MetricCard>

        {/* NPR */}
        <MetricCard>
          <MetricLabel>NPR</MetricLabel>
          <MetricValue>
            {outputs.npr.toFixed(2)}
            <MetricUnit>ratio</MetricUnit>
          </MetricValue>
          <MetricSubtext>
            Nozzle pressure ratio
          </MetricSubtext>
        </MetricCard>
      </MetricsGrid>
    </OutputsContainer>
  );
};

export default EngineOutputs;
