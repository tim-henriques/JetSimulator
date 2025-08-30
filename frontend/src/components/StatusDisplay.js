import React from 'react';
import styled from 'styled-components';

const StatusContainer = styled.div`
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 15px;
  padding: 25px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
`;

const StatusTitle = styled.h2`
  font-size: 1.4rem;
  margin-bottom: 20px;
  text-align: center;
  color: #fff;
  font-weight: 600;
`;

const MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-bottom: 20px;
`;

const MetricCard = styled.div`
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 15px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.1);
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  }
`;

const MetricLabel = styled.div`
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 5px;
  font-weight: 500;
`;

const MetricValue = styled.div`
  font-size: 1.3rem;
  font-weight: 700;
  color: ${props => props.color || '#feca57'};
  margin-bottom: 2px;
`;

const MetricUnit = styled.span`
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.7);
  font-weight: 400;
`;

const StatusSection = styled.div`
  margin-bottom: 20px;
`;

const SectionTitle = styled.h3`
  font-size: 1rem;
  color: #fff;
  margin-bottom: 12px;
  font-weight: 600;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  padding-bottom: 5px;
`;

const StatusRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  
  &:last-child {
    border-bottom: none;
  }
`;

const StatusLabel = styled.span`
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.8);
`;

const StatusValue = styled.span`
  font-size: 0.9rem;
  font-weight: 600;
  color: ${props => props.color || '#48dbfb'};
`;

const IndicatorBar = styled.div`
  width: 100%;
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
  margin-top: 5px;
`;

const IndicatorFill = styled.div`
  height: 100%;
  background: linear-gradient(90deg, ${props => props.color || '#48dbfb'}, ${props => props.color || '#48dbfb'}90);
  width: ${props => props.percentage}%;
  border-radius: 4px;
  transition: all 0.5s ease;
`;

const AlertBadge = styled.div`
  display: inline-block;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  background: ${props => {
    switch (props.type) {
      case 'success': return 'linear-gradient(45deg, #26d0ce, #1a9850)';
      case 'warning': return 'linear-gradient(45deg, #feca57, #ff9ff3)';
      case 'danger': return 'linear-gradient(45deg, #ff6b6b, #ee5a24)';
      default: return 'linear-gradient(45deg, #48dbfb, #0abde3)';
    }
  }};
  color: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
`;

const LoadingState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: rgba(255, 255, 255, 0.7);
`;

const LoadingSpinner = styled.div`
  width: 40px;
  height: 40px;
  border: 4px solid rgba(255, 255, 255, 0.1);
  border-top: 4px solid #feca57;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 15px;
  
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;

const StatusDisplay = ({ results, parameters, loading }) => {
  if (loading && !results) {
    return (
      <StatusContainer>
        <LoadingState>
          <LoadingSpinner />
          <div>Running simulation...</div>
        </LoadingState>
      </StatusContainer>
    );
  }

  if (!results) {
    return (
      <StatusContainer>
        <StatusTitle>⚡ Engine Status</StatusTitle>
        <div style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.7)' }}>
          No data available
        </div>
      </StatusContainer>
    );
  }

  // Calculate performance indicators
  const thrustPercentage = Math.min((results.thrust / 80000) * 100, 100);
  const tempPercentage = Math.min(((results.exhaust_temperature - 500) / 1500) * 100, 100);
  const efficiencyPercentage = Math.min(results.efficiency, 100);

  // Determine status alerts
  const getPerformanceStatus = () => {
    if (results.efficiency > 30) return { type: 'success', text: 'Optimal' };
    if (results.efficiency > 20) return { type: 'warning', text: 'Good' };
    if (results.efficiency > 10) return { type: 'warning', text: 'Fair' };
    return { type: 'danger', text: 'Poor' };
  };

  const getThermalStatus = () => {
    const tempC = results.exhaust_temperature - 273.15;
    if (tempC > 1800) return { type: 'danger', text: 'Critical' };
    if (tempC > 1500) return { type: 'warning', text: 'High' };
    if (tempC > 1000) return { type: 'success', text: 'Normal' };
    return { type: 'info', text: 'Low' };
  };

  const performanceStatus = getPerformanceStatus();
  const thermalStatus = getThermalStatus();

  return (
    <StatusContainer>
      <StatusTitle>⚡ Engine Performance</StatusTitle>
      
      {/* Primary Metrics */}
      <MetricsGrid>
        <MetricCard>
          <MetricLabel>🚀 Net Thrust</MetricLabel>
          <MetricValue color="#ff6b6b">
            {results.thrust.toLocaleString()}
            <MetricUnit> N</MetricUnit>
          </MetricValue>
          <IndicatorBar>
            <IndicatorFill percentage={thrustPercentage} color="#ff6b6b" />
          </IndicatorBar>
        </MetricCard>

        <MetricCard>
          <MetricLabel>🌡️ Exhaust Temp</MetricLabel>
          <MetricValue color="#feca57">
            {Math.round(results.exhaust_temperature - 273.15)}
            <MetricUnit>°C</MetricUnit>
          </MetricValue>
          <IndicatorBar>
            <IndicatorFill percentage={tempPercentage} color="#feca57" />
          </IndicatorBar>
        </MetricCard>

        <MetricCard>
          <MetricLabel>⚡ Efficiency</MetricLabel>
          <MetricValue color="#48dbfb">
            {results.efficiency.toFixed(1)}
            <MetricUnit>%</MetricUnit>
          </MetricValue>
          <IndicatorBar>
            <IndicatorFill percentage={efficiencyPercentage} color="#48dbfb" />
          </IndicatorBar>
        </MetricCard>

        <MetricCard>
          <MetricLabel>⛽ Fuel Rate</MetricLabel>
          <MetricValue color="#ff9f43">
            {(results.fuel_consumption * 1000).toFixed(2)}
            <MetricUnit> g/s/N</MetricUnit>
          </MetricValue>
        </MetricCard>
      </MetricsGrid>

      {/* Flight Conditions */}
      <StatusSection>
        <SectionTitle>✈️ Flight Conditions</SectionTitle>
        <StatusRow>
          <StatusLabel>Altitude</StatusLabel>
          <StatusValue>{results.altitude.toLocaleString()} m</StatusValue>
        </StatusRow>
        <StatusRow>
          <StatusLabel>Mach Number</StatusLabel>
          <StatusValue>{results.mach_number.toFixed(2)}</StatusValue>
        </StatusRow>
        <StatusRow>
          <StatusLabel>Air Density</StatusLabel>
          <StatusValue>{results.ambient_density.toFixed(3)} kg/m³</StatusValue>
        </StatusRow>
        <StatusRow>
          <StatusLabel>Ram Recovery</StatusLabel>
          <StatusValue>{(results.ram_recovery * 100).toFixed(1)}%</StatusValue>
        </StatusRow>
      </StatusSection>

      {/* Engine Status */}
      <StatusSection>
        <SectionTitle>🔧 Engine Status</SectionTitle>
        <StatusRow>
          <StatusLabel>Performance</StatusLabel>
          <AlertBadge type={performanceStatus.type}>
            {performanceStatus.text}
          </AlertBadge>
        </StatusRow>
        <StatusRow>
          <StatusLabel>Thermal</StatusLabel>
          <AlertBadge type={thermalStatus.type}>
            {thermalStatus.text}
          </AlertBadge>
        </StatusRow>
        <StatusRow>
          <StatusLabel>Afterburner</StatusLabel>
          <AlertBadge type={results.afterburner_active ? 'warning' : 'info'}>
            {results.afterburner_active ? 'Active' : 'Standby'}
          </AlertBadge>
        </StatusRow>
      </StatusSection>

      {/* Component Temperatures */}
      <StatusSection>
        <SectionTitle>🔥 Component Temps</SectionTitle>
        <StatusRow>
          <StatusLabel>Compressor Exit</StatusLabel>
          <StatusValue color="#ff9f43">
            {Math.round(results.compressor_exit_temp - 273.15)}°C
          </StatusValue>
        </StatusRow>
        <StatusRow>
          <StatusLabel>Combustor Exit</StatusLabel>
          <StatusValue color="#ff6348">
            {Math.round(results.combustor_exit_temp - 273.15)}°C
          </StatusValue>
        </StatusRow>
        <StatusRow>
          <StatusLabel>Turbine Exit</StatusLabel>
          <StatusValue color="#feca57">
            {Math.round(results.turbine_exit_temp - 273.15)}°C
          </StatusValue>
        </StatusRow>
      </StatusSection>
    </StatusContainer>
  );
};

export default StatusDisplay;
