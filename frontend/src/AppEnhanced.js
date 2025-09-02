/**
 * Enhanced App Component with NASA EngineSim-style Controls
 * ========================================================
 * 
 * Complete integration of the new parameter system with the existing
 * simulation engine and 3D visualization components.
 */

import React, { useState, useEffect, useCallback } from 'react';
import styled from 'styled-components';
import ControlPanel from './components/ControlPanel';
import PerformanceCharts from './components/PerformanceCharts';
import StatusDisplay from './components/StatusDisplay';
import JetEngine3D from './components/JetEngine3D';
import EngineControls from './components/EngineControls';
import EngineOutputs from './components/EngineOutputs';
import { simulateEngine } from './api/engineApi';
import { useEngineParams } from './hooks/useEngineParams';
import { applyParamsToModel, processEngineOutputs, validateModelCompatibility } from './utils/engineBinding';

// Styled components
const AppContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 25%, #16213e 50%, #0f3460 100%);
  color: white;
  overflow-x: hidden;
`;

const Header = styled.div`
  text-align: center;
  padding: 30px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
`;

const Title = styled.h1`
  font-size: 2.8rem;
  font-weight: 700;
  margin-bottom: 10px;
  background: linear-gradient(135deg, #00d4ff, #0099cc, #ff6b6b);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
`;

const Subtitle = styled.p`
  font-size: 1.2rem;
  opacity: 0.8;
  margin: 0;
  color: #b0b0b0;
`;

const MainLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 450px;
  height: 100vh;
  gap: 20px;
  padding: 20px;
  box-sizing: border-box;
  overflow: hidden;
`;

const LeftPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: calc(100vh - 40px);
  overflow: hidden;
`;

const RightPanel = styled.div`
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(15px);
  border-radius: 20px;
  padding: 25px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  overflow-y: auto;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
`;

const ViewerContainer = styled.div`
  background: rgba(255, 255, 255, 0.05);
  border-radius: 20px;
  overflow: hidden;
  backdrop-filter: blur(15px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  position: relative;
  height: calc(60vh - 40px);
  max-height: 400px;
  min-height: 300px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
`;

const ChartsContainer = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  height: calc(40vh - 60px);
  max-height: 280px;
  min-height: 200px;
  overflow: hidden;
`;

const CompatibilityWarnings = styled.div`
  background: rgba(255, 193, 7, 0.1);
  border: 1px solid rgba(255, 193, 7, 0.3);
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
`;

const WarningItem = styled.div`
  color: #ffc107;
  font-size: 0.85rem;
  margin-bottom: 4px;
  
  &:last-child {
    margin-bottom: 0;
  }
  
  &::before {
    content: '⚠ ';
    margin-right: 4px;
  }
`;

const ModeToggle = styled.button`
  position: fixed;
  top: 20px;
  right: 20px;
  background: rgba(0, 212, 255, 0.2);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: 8px;
  color: #00d4ff;
  padding: 8px 16px;
  font-size: 0.9rem;
  cursor: pointer;
  backdrop-filter: blur(10px);
  z-index: 1000;
  
  &:hover {
    background: rgba(0, 212, 255, 0.3);
  }
`;

// Main component
function AppEnhanced() {
  // UI state
  const [useAdvancedControls, setUseAdvancedControls] = useState(true);
  const [results, setResults] = useState(null);
  const [enhancedOutputs, setEnhancedOutputs] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [compatibilityWarnings, setCompatibilityWarnings] = useState([]);

  // Legacy parameters for backward compatibility
  const [legacyParameters, setLegacyParameters] = useState({
    rpm: 8000,
    fuel_air_ratio: 0.03,
    altitude: 0,
    windspeed: 0,
    afterburner_mode: false,
    afterburner_fuel: 2.0
  });

  // Enhanced parameter management
  const engineParams = useEngineParams(useCallback((params) => {
    // This callback runs when parameters change
    runEnhancedSimulation(params);
  }, []));

  // Run simulation with enhanced parameters
  const runEnhancedSimulation = useCallback(async (params) => {
    setLoading(true);
    setError(null);
    
    try {
      // Check model compatibility and show warnings
      const warnings = validateModelCompatibility(params);
      setCompatibilityWarnings(warnings);
      
      // Convert to legacy format
      const legacyInputs = applyParamsToModel(params);
      
      // Run the simulation
      const rawResults = await simulateEngine(legacyInputs);
      
      // Process outputs
      const processedOutputs = processEngineOutputs(rawResults);
      
      setResults(rawResults);
      setEnhancedOutputs(processedOutputs);
      
      // Update history for charts
      setHistory(prev => {
        const newEntry = {
          timestamp: Date.now(),
          thrust: processedOutputs.netThrust,
          exhaust_temperature: processedOutputs.exhaust_temperature,
          efficiency: processedOutputs.efficiency,
          mach: params.mach,
          altitude: params.altitude
        };
        
        return [...prev, newEntry].slice(-50); // Keep last 50 points
      });
      
    } catch (err) {
      setError(err.message || 'Simulation failed');
      console.error('Enhanced simulation error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Legacy simulation for backward compatibility
  const runLegacySimulation = useCallback(async (params) => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await simulateEngine(params);
      setResults(data);
      
      // Update history
      setHistory(prev => {
        const newEntry = {
          timestamp: Date.now(),
          thrust: data.thrust,
          exhaust_temperature: data.exhaust_temperature,
          efficiency: data.efficiency,
          rpm: params.rpm,
          altitude: params.altitude
        };
        
        return [...prev, newEntry].slice(-50);
      });
      
    } catch (err) {
      setError(err.message || 'Simulation failed');
      console.error('Legacy simulation error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Legacy parameter change handler
  const handleLegacyParameterChange = useCallback((name, value) => {
    setLegacyParameters(prev => {
      const updated = { ...prev, [name]: value };
      
      // Debounced simulation
      setTimeout(() => runLegacySimulation(updated), 300);
      
      return updated;
    });
  }, [runLegacySimulation]);

  // Legacy preset loader
  const loadLegacyPreset = useCallback(async (presetName) => {
    try {
      const response = await fetch('/presets');
      const presets = await response.json();
      
      if (presets[presetName]) {
        setLegacyParameters(presets[presetName]);
      }
    } catch (err) {
      console.error('Failed to load preset:', err);
    }
  }, []);

  // Initialize with default simulation
  useEffect(() => {
    if (useAdvancedControls) {
      runEnhancedSimulation(engineParams.parameters);
    } else {
      runLegacySimulation(legacyParameters);
    }
  }, [useAdvancedControls]); // Only run when mode changes

  return (
    <AppContainer>
      <Header>
        <Title>🚀 JetSim Advanced Engine Simulator</Title>
        <Subtitle>
          NASA Glenn EngineSim-style educational jet engine simulation platform
        </Subtitle>
        {error && (
          <div style={{
            backgroundColor: '#ff4444',
            padding: '10px',
            borderRadius: '5px',
            margin: '10px auto',
            maxWidth: '600px',
            fontSize: '0.9rem'
          }}>
            Error: {error}
          </div>
        )}
      </Header>

      <ModeToggle onClick={() => setUseAdvancedControls(!useAdvancedControls)}>
        {useAdvancedControls ? '🔄 Switch to Legacy Controls' : '🔄 Switch to Advanced Controls'}
      </ModeToggle>

      <MainLayout>
        {/* Left Panel - 3D Engine and Charts */}
        <LeftPanel>
          <ViewerContainer>
            <JetEngine3D 
              results={results}
              parameters={useAdvancedControls ? engineParams.parameters : legacyParameters}
            />
          </ViewerContainer>
          
          <ChartsContainer>
            <div style={{
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '15px',
              padding: '15px',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              height: '100%',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <PerformanceCharts 
                history={history}
                currentResults={results}
                loading={loading}
              />
            </div>
          </ChartsContainer>
        </LeftPanel>

        {/* Right Panel - Controls and Outputs */}
        <RightPanel>
          {useAdvancedControls && compatibilityWarnings.length > 0 && (
            <CompatibilityWarnings>
              {compatibilityWarnings.map((warning, index) => (
                <WarningItem key={index}>{warning}</WarningItem>
              ))}
            </CompatibilityWarnings>
          )}
          
          {useAdvancedControls ? (
            <>
              <EngineOutputs 
                outputs={enhancedOutputs}
                units={engineParams.parameters.units}
                loading={loading}
              />
              <div style={{ marginTop: '20px' }}>
                <EngineControls engineParams={engineParams} />
              </div>
            </>
          ) : (
            <>
              <StatusDisplay 
                results={results}
                parameters={legacyParameters}
                loading={loading}
              />
              <div style={{ marginTop: '20px' }}>
                <ControlPanel
                  parameters={legacyParameters}
                  onParameterChange={handleLegacyParameterChange}
                  onLoadPreset={loadLegacyPreset}
                  loading={loading}
                />
              </div>
            </>
          )}
        </RightPanel>
      </MainLayout>
    </AppContainer>
  );
}

export default AppEnhanced;
