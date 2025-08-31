import React, { useState, useEffect, useCallback } from 'react';
import styled from 'styled-components';
import ControlPanel from './components/ControlPanel';
import PerformanceCharts from './components/PerformanceCharts';
import StatusDisplay from './components/StatusDisplay';
import JetEngine3D from './components/JetEngine3D';
import { simulateEngine } from './api/engineApi';

const AppContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
  padding: 20px;
  color: white;
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 30px;
`;

const Title = styled.h1`
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 10px;
  background: linear-gradient(45deg, #fff, #a8e6cf);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const Subtitle = styled.p`
  font-size: 1.1rem;
  opacity: 0.9;
  margin-bottom: 20px;
`;

const MainContent = styled.div`
  display: grid;
  grid-template-columns: 350px 1fr;
  gap: 30px;
  max-width: 1400px;
  margin: 0 auto;
  
  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
    gap: 20px;
  }
`;

const Engine3DContainer = styled.div`
  margin-bottom: 20px;
`;

const RightPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

function App() {
  // Engine simulation parameters
  const [parameters, setParameters] = useState({
    rpm: 8000,
    fuel_air_ratio: 0.03,
    altitude: 0,
    windspeed: 0,
    afterburner_mode: false,
    afterburner_fuel: 2.0
  });

  // Simulation results
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Historical data for charts
  const [history, setHistory] = useState([]);

  // Debounced simulation call
  const runSimulation = useCallback(async (params) => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await simulateEngine(params);
      setResults(data);
      
      // Add to history for charts (keep last 50 points)
      setHistory(prev => {
        const newEntry = {
          timestamp: Date.now(),
          thrust: data.thrust,
          exhaust_temperature: data.exhaust_temperature,
          efficiency: data.efficiency,
          rpm: params.rpm,
          altitude: params.altitude
        };
        
        const updatedHistory = [...prev, newEntry];
        return updatedHistory.slice(-50); // Keep last 50 points
      });
      
    } catch (err) {
      setError(err.message || 'Simulation failed');
      console.error('Simulation error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounce simulation calls
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      runSimulation(parameters);
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [parameters, runSimulation]);

  // Initial simulation on mount
  useEffect(() => {
    runSimulation(parameters);
  }, [runSimulation, parameters]); // Include dependencies

  const handleParameterChange = (name, value) => {
    setParameters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const loadPreset = async (presetName) => {
    try {
      const response = await fetch('/presets');
      const presets = await response.json();
      
      if (presets[presetName]) {
        setParameters(presets[presetName]);
      }
    } catch (err) {
      console.error('Failed to load preset:', err);
    }
  };

  return (
    <AppContainer>
      <Header>
        <Title>🚀 JetSim Advanced Engine Simulator</Title>
        <Subtitle>
          Real-time jet engine physics with atmospheric effects, Mach dynamics, and afterburner simulation
        </Subtitle>
        {error && (
          <div style={{
            backgroundColor: '#ff4444',
            padding: '10px',
            borderRadius: '5px',
            margin: '10px auto',
            maxWidth: '600px'
          }}>
            Error: {error}
          </div>
        )}
      </Header>

      <MainContent>
        <ControlPanel
          parameters={parameters}
          onParameterChange={handleParameterChange}
          onLoadPreset={loadPreset}
          loading={loading}
        />
        
        <RightPanel>
          <Engine3DContainer>
            <JetEngine3D 
              results={results}
              parameters={parameters}
            />
          </Engine3DContainer>
          
          <StatusDisplay 
            results={results}
            parameters={parameters}
            loading={loading}
          />
          
          <PerformanceCharts 
            history={history}
            currentResults={results}
            loading={loading}
          />
        </RightPanel>
      </MainContent>
    </AppContainer>
  );
}

export default App;
