/**
 * Jet Engine Dashboard - NASA EngineSim Style
 * ==========================================
 * 
 * Main dashboard component that integrates:
 * - Left: Engine Controls Panel (parameters)
 * - Right: Engine Visualization (2D schematic)
 * - Bottom: Engine Outputs Panel (performance metrics)
 * 
 * Clean, scientific instrument style similar to NASA Glenn's EngineSim.
 */

import React, { useState, useCallback, useEffect } from 'react';
import styled from 'styled-components';
import EngineControlsPanel from './EngineControlsPanel';
import EngineVisualization from './EngineVisualization';
import EngineOutputsPanel from './EngineOutputsPanel';

// Styled Components - Clean NASA-inspired layout
const DashboardContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif;
  padding: 20px;
  box-sizing: border-box;
`;

const Header = styled.header`
  text-align: center;
  margin-bottom: 32px;
  padding: 24px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
`;

const Title = styled.h1`
  color: #1e293b;
  font-size: 28px;
  font-weight: 700;
  margin: 0 0 8px 0;
  letter-spacing: -0.5px;
`;

const Subtitle = styled.p`
  color: #64748b;
  font-size: 14px;
  margin: 0;
  font-weight: 500;
`;

const MainGrid = styled.div`
  display: grid;
  grid-template-columns: 400px 1fr;
  gap: 24px;
  margin-bottom: 24px;
  
  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
  }
`;

const ControlsSection = styled.div`
  max-height: 80vh;
  overflow-y: auto;
`;

const VisualizationSection = styled.div`
  min-height: 400px;
`;

const OutputsSection = styled.div`
  margin-top: 24px;
`;

const StatusBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 24px;
  font-size: 13px;
`;

const StatusItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #64748b;
`;

const StatusDot = styled.div`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => props.color || '#10b981'};
  
  ${props => props.pulse && `
    animation: pulse 2s infinite;
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  `}
`;

const LoadingOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(248, 250, 252, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 500;
  color: #64748b;
  z-index: 1000;
  
  ${props => !props.show && `
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s ease;
  `}
`;

// Default parameters
const DEFAULT_PARAMETERS = {
  mach: 0.0,
  altitude: 0,
  throttle: 1.0,
  engineType: 'turbojet',
  afterburner: false,
  bypassRatio: 0,
  opr: 12,
  fpr: 1.6,
  t4: 1600,
  fuelFlow: 1.5
};

// Component
const JetEngineDashboard = () => {
  const [parameters, setParameters] = useState(DEFAULT_PARAMETERS);
  const [engineData, setEngineData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [simulationCount, setSimulationCount] = useState(0);

  // API call to Flask backend
  const runSimulation = useCallback(async (params) => {
    setLoading(true);
    try {
      // Convert dashboard parameters to Flask API format
      const apiParams = {
        mach: params.mach,
        altitude: params.altitude * 0.3048, // Convert ft to meters
        throttle: params.throttle,
        afterburner_mode: params.afterburner,
        compressor_pr: params.opr,
        fuel_flow: params.fuelFlow,
        air_flow: 50.0, // Base air flow
        rpm: Math.round(params.throttle * 10000 + 2000), // Derive RPM from throttle
        fuel_air_ratio: params.fuelFlow / 50.0 // Derive fuel-air ratio
      };

      const response = await fetch('http://localhost:5001/api/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiParams)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setEngineData(data);
      setLastUpdate(new Date());
      setSimulationCount(prev => prev + 1);
    } catch (error) {
      console.error('Simulation error:', error);
      // Set fallback data on error
      setEngineData({
        thrust: 0,
        efficiency: 0,
        exhaust_temp: 288,
        corrected_air_flow: 50,
        total_fuel_flow: params.fuelFlow,
        afterburner_active: params.afterburner
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle parameter changes
  const handleParameterChange = useCallback((newParams) => {
    setParameters(newParams);
    runSimulation(newParams);
  }, [runSimulation]);

  // Initial simulation on mount
  useEffect(() => {
    runSimulation(parameters);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Get engine status
  const getEngineStatus = () => {
    if (!engineData) return { text: 'Initializing', color: '#6b7280', pulse: false };
    if (loading) return { text: 'Computing', color: '#f59e0b', pulse: true };
    if (engineData.thrust > 50000) return { text: 'Optimal', color: '#10b981', pulse: true };
    if (engineData.thrust > 20000) return { text: 'Normal', color: '#3b82f6', pulse: false };
    return { text: 'Low Power', color: '#ef4444', pulse: false };
  };

  const status = getEngineStatus();

  return (
    <DashboardContainer>
      <LoadingOverlay show={loading}>
        <div>🚀 Running Brayton Cycle Simulation...</div>
      </LoadingOverlay>
      
      <Header>
        <Title>Jet Engine Performance Simulator</Title>
        <Subtitle>NASA Glenn EngineSim-style Dashboard • Brayton Cycle Physics Engine</Subtitle>
      </Header>

      <StatusBar>
        <StatusItem>
          <StatusDot color={status.color} pulse={status.pulse} />
          Engine Status: {status.text}
        </StatusItem>
        <StatusItem>
          <StatusDot color="#3b82f6" />
          Engine Type: {parameters.engineType.toUpperCase()}
        </StatusItem>
        <StatusItem>
          <StatusDot color="#10b981" />
          Last Update: {lastUpdate.toLocaleTimeString()}
        </StatusItem>
        <StatusItem>
          <StatusDot color="#6b7280" />
          Simulations: {simulationCount}
        </StatusItem>
      </StatusBar>

      <MainGrid>
        <ControlsSection>
          <EngineControlsPanel
            parameters={parameters}
            onParameterChange={handleParameterChange}
          />
        </ControlsSection>
        
        <VisualizationSection>
          <EngineVisualization
            engineData={engineData}
            parameters={parameters}
          />
        </VisualizationSection>
      </MainGrid>

      <OutputsSection>
        <EngineOutputsPanel engineData={engineData} />
      </OutputsSection>
    </DashboardContainer>
  );
};

export default JetEngineDashboard;
