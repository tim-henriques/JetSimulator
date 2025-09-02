/**
 * Engine Visualization Component - NASA EngineSim Style
 * ===================================================
 * 
 * 2D schematic visualization of jet engine flow stations with:
 * - Color-coded temperature gradients
 * - Flow arrows with thickness proportional to mass flow
 * - Clean, diagrammatic representation of engine components
 */

import React from 'react';
import styled from 'styled-components';

// Styled Components
const VisualizationContainer = styled.div`
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 24px;
  height: 400px;
  position: relative;
  font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif;
`;

const SchematicSvg = styled.svg`
  width: 100%;
  height: 100%;
  overflow: visible;
`;

const ComponentLabel = styled.text`
  font-size: 12px;
  font-weight: 500;
  fill: #374151;
  text-anchor: middle;
`;

const StationLabel = styled.text`
  font-size: 10px;
  fill: #6b7280;
  text-anchor: middle;
`;

const TempLabel = styled.text`
  font-size: 10px;
  font-weight: 600;
  text-anchor: middle;
`;

const FlowArrow = styled.path`
  stroke: #3b82f6;
  fill: #3b82f6;
  opacity: 0.8;
`;

const LegendContainer = styled.div`
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(248, 249, 250, 0.95);
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 12px;
  font-size: 11px;
`;

const LegendItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const LegendColor = styled.div`
  width: 16px;
  height: 12px;
  border-radius: 2px;
  background: ${props => props.color};
`;

// Utility functions
const getTemperatureColor = (temp) => {
  // Temperature range: 200K (blue) to 2000K (red)
  const normalized = Math.max(0, Math.min(1, (temp - 200) / 1800));
  
  if (normalized < 0.25) {
    // Blue to Cyan
    const t = normalized * 4;
    return `rgb(${Math.round(30 + t * 30)}, ${Math.round(144 + t * 111)}, ${Math.round(255)})`;
  } else if (normalized < 0.5) {
    // Cyan to Green
    const t = (normalized - 0.25) * 4;
    return `rgb(${Math.round(60 + t * 195)}, ${Math.round(255)}, ${Math.round(255 - t * 255)})`;
  } else if (normalized < 0.75) {
    // Green to Yellow
    const t = (normalized - 0.5) * 4;
    return `rgb(${Math.round(255)}, ${Math.round(255)}, ${Math.round(t * 255)})`;
  } else {
    // Yellow to Red
    const t = (normalized - 0.75) * 4;
    return `rgb(${Math.round(255)}, ${Math.round(255 - t * 255)}, 0)`;
  }
};

const getFlowThickness = (massFlow, maxFlow = 100) => {
  return Math.max(2, Math.min(20, (massFlow / maxFlow) * 15));
};

// Engine component definitions
const COMPONENTS = [
  {
    id: 'inlet',
    label: 'Inlet',
    x: 50, y: 200, width: 80, height: 60,
    station: '0'
  },
  {
    id: 'compressor',
    label: 'Compressor',
    x: 150, y: 180, width: 100, height: 100,
    station: '2'
  },
  {
    id: 'combustor',
    label: 'Combustor',
    x: 270, y: 170, width: 80, height: 120,
    station: '3'
  },
  {
    id: 'turbine',
    label: 'Turbine',
    x: 370, y: 180, width: 100, height: 100,
    station: '4'
  },
  {
    id: 'nozzle',
    label: 'Nozzle',
    x: 490, y: 200, width: 80, height: 60,
    station: '5'
  }
];

// Component
const EngineVisualization = ({ engineData, parameters }) => {
  // Default values if no engine data
  const defaultData = {
    ambient_temp: 288,
    inlet_temp: 288,
    compressor_exit_temp: 600,
    combustor_exit_temp: 1400,
    turbine_exit_temp: 900,
    exhaust_temp: 600,
    corrected_air_flow: 50,
    total_fuel_flow: 1.5,
    afterburner_active: false
  };
  
  const data = { ...defaultData, ...engineData };
  
  // Temperature mapping to flow stations
  const stationTemps = {
    '0': data.ambient_temp,
    '1': data.inlet_temp,
    '2': data.compressor_exit_temp,
    '3': data.combustor_exit_temp,
    '4': data.turbine_exit_temp,
    '5': data.exhaust_temp
  };
  
  // Flow visualization
  const airFlow = data.corrected_air_flow || 50;
  const fuelFlow = data.total_fuel_flow || 1.5;
  const totalFlow = airFlow + fuelFlow;
  
  const flowThickness = getFlowThickness(airFlow);
  
  return (
    <VisualizationContainer>
      <SchematicSvg viewBox="0 0 620 400">
        {/* Flow path baseline */}
        <path
          d="M 20 230 L 590 230"
          stroke="#e2e8f0"
          strokeWidth="2"
          strokeDasharray="5,5"
        />
        
        {/* Engine components */}
        {COMPONENTS.map((comp) => {
          const temp = stationTemps[comp.station] || stationTemps['0'];
          const fillColor = getTemperatureColor(temp);
          
          return (
            <g key={comp.id}>
              {/* Component shape */}
              <rect
                x={comp.x}
                y={comp.y}
                width={comp.width}
                height={comp.height}
                fill={fillColor}
                stroke="#374151"
                strokeWidth="2"
                rx="4"
                opacity="0.8"
              />
              
              {/* Component label */}
              <ComponentLabel
                x={comp.x + comp.width / 2}
                y={comp.y - 8}
              >
                {comp.label}
              </ComponentLabel>
              
              {/* Station number */}
              <StationLabel
                x={comp.x + comp.width / 2}
                y={comp.y + comp.height + 16}
              >
                Station {comp.station}
              </StationLabel>
              
              {/* Temperature display */}
              <TempLabel
                x={comp.x + comp.width / 2}
                y={comp.y + comp.height / 2 + 4}
                fill={temp > 800 ? 'white' : '#374151'}
              >
                {Math.round(temp - 273.15)}°C
              </TempLabel>
            </g>
          );
        })}
        
        {/* Flow arrows */}
        <g>
          {/* Air flow arrows */}
          {[1, 2, 3, 4].map((i) => {
            const x = 40 + i * 120;
            return (
              <g key={`air-flow-${i}`}>
                <FlowArrow
                  d={`M ${x} 225 L ${x + 60} 225 L ${x + 55} 220 M ${x + 60} 225 L ${x + 55} 230`}
                  strokeWidth={flowThickness}
                />
              </g>
            );
          })}
          
          {/* Fuel injection arrow (into combustor) */}
          <FlowArrow
            d="M 310 150 L 310 170 L 305 165 M 310 170 L 315 165"
            strokeWidth={Math.max(2, fuelFlow * 2)}
            stroke="#f59e0b"
            fill="#f59e0b"
          />
          
          {/* Fuel label */}
          <text
            x="310"
            y="145"
            fontSize="10"
            fill="#f59e0b"
            textAnchor="middle"
            fontWeight="600"
          >
            Fuel
          </text>
        </g>
        
        {/* Afterburner indication */}
        {data.afterburner_active && (
          <g>
            <rect
              x="450"
              y="190"
              width="60"
              height="80"
              fill="url(#afterburnerGradient)"
              stroke="#dc2626"
              strokeWidth="2"
              rx="4"
              opacity="0.9"
            />
            <ComponentLabel
              x="480"
              y="185"
              fill="#dc2626"
            >
              A/B
            </ComponentLabel>
          </g>
        )}
        
        {/* Gradients for afterburner */}
        <defs>
          <linearGradient id="afterburnerGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style={{stopColor: '#fbbf24', stopOpacity: 0.8}} />
            <stop offset="100%" style={{stopColor: '#dc2626', stopOpacity: 0.9}} />
          </linearGradient>
        </defs>
        
        {/* Engine type indicator */}
        <text
          x="310"
          y="30"
          fontSize="14"
          fill="#374151"
          textAnchor="middle"
          fontWeight="600"
        >
          {parameters?.engineType?.toUpperCase() || 'TURBOJET'} ENGINE SCHEMATIC
        </text>
        
        {/* Flow rates display */}
        <text
          x="310"
          y="350"
          fontSize="12"
          fill="#374151"
          textAnchor="middle"
        >
          Air Flow: {airFlow.toFixed(1)} kg/s | Fuel Flow: {fuelFlow.toFixed(1)} kg/s
        </text>
      </SchematicSvg>
      
      {/* Temperature legend */}
      <LegendContainer>
        <div style={{ fontSize: '11px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
          Temperature Scale
        </div>
        <LegendItem>
          <LegendColor color={getTemperatureColor(200)} />
          <span>200K (-73°C)</span>
        </LegendItem>
        <LegendItem>
          <LegendColor color={getTemperatureColor(600)} />
          <span>600K (327°C)</span>
        </LegendItem>
        <LegendItem>
          <LegendColor color={getTemperatureColor(1000)} />
          <span>1000K (727°C)</span>
        </LegendItem>
        <LegendItem>
          <LegendColor color={getTemperatureColor(1400)} />
          <span>1400K (1127°C)</span>
        </LegendItem>
        <LegendItem>
          <LegendColor color={getTemperatureColor(1800)} />
          <span>1800K (1527°C)</span>
        </LegendItem>
      </LegendContainer>
    </VisualizationContainer>
  );
};

export default EngineVisualization;
