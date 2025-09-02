/**
 * Engine Controls Panel Component - NASA EngineSim Style
 * =====================================================
 * 
 * Clean, scientific instrument-style controls panel with grouped parameters
 * for the jet engine simulator. Mimics NASA Glenn's EngineSim interface.
 */

import React, { useState, useCallback } from 'react';
import styled from 'styled-components';

// Styled Components - NASA-inspired clean design
const ControlsContainer = styled.div`
  background: #f8f9fa;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 24px;
  font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif;
  max-height: 100vh;
  overflow-y: auto;
`;

const SectionHeader = styled.h3`
  color: #1e293b;
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 16px 0;
  padding-bottom: 8px;
  border-bottom: 2px solid #3b82f6;
`;

const ControlGroup = styled.div`
  margin-bottom: 32px;
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const ControlRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding: 12px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  transition: all 0.2s ease;
  
  &:hover {
    border-color: #3b82f6;
    box-shadow: 0 2px 4px rgba(59, 130, 246, 0.1);
  }
`;

const ControlLabel = styled.div`
  flex: 1;
  margin-right: 16px;
`;

const LabelText = styled.div`
  font-weight: 500;
  color: #374151;
  font-size: 13px;
  margin-bottom: 2px;
`;

const LabelSubtext = styled.div`
  font-size: 11px;
  color: #6b7280;
`;

const ControlInput = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 140px;
`;

const SliderContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
`;

const Slider = styled.input`
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: #e2e8f0;
  outline: none;
  -webkit-appearance: none;
  
  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #3b82f6;
    cursor: pointer;
    border: 2px solid white;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  }
  
  &::-moz-range-thumb {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #3b82f6;
    cursor: pointer;
    border: 2px solid white;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  }
`;

const NumberInput = styled.input`
  width: 70px;
  padding: 6px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  text-align: center;
  background: white;
  
  &:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
  }
`;

const Select = styled.select`
  padding: 6px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  background: white;
  min-width: 100px;
  
  &:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
  }
`;

const ToggleSwitch = styled.div`
  position: relative;
  width: 44px;
  height: 24px;
  background: ${props => props.checked ? '#3b82f6' : '#d1d5db'};
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 0.2s ease;
  
  &::after {
    content: '';
    position: absolute;
    top: 2px;
    left: ${props => props.checked ? '22px' : '2px'};
    width: 20px;
    height: 20px;
    background: white;
    border-radius: 50%;
    transition: left 0.2s ease;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  }
`;

const ValueDisplay = styled.span`
  font-size: 12px;
  color: #374151;
  font-weight: 500;
  min-width: 40px;
  text-align: right;
`;

const UnitLabel = styled.span`
  font-size: 11px;
  color: #6b7280;
`;

// Parameter definitions matching NASA EngineSim
const PARAMETERS = {
  flight: {
    title: 'Flight Conditions',
    controls: [
      {
        key: 'mach',
        label: 'Mach Number',
        subtext: 'Flight speed ratio',
        type: 'slider',
        min: 0, max: 3, step: 0.01,
        unit: 'Mach',
        default: 0.0
      },
      {
        key: 'altitude',
        label: 'Altitude',
        subtext: 'Flight altitude',
        type: 'number',
        min: 0, max: 25000, step: 100,
        unit: 'ft',
        default: 0
      },
      {
        key: 'throttle',
        label: 'Throttle',
        subtext: 'Power setting',
        type: 'slider',
        min: 0, max: 1, step: 0.01,
        unit: '%',
        default: 1.0
      }
    ]
  },
  architecture: {
    title: 'Engine Architecture',
    controls: [
      {
        key: 'engineType',
        label: 'Engine Type',
        subtext: 'Configuration',
        type: 'select',
        options: [
          { value: 'turbojet', label: 'Turbojet' },
          { value: 'turbofan', label: 'Turbofan' },
          { value: 'ramjet', label: 'Ramjet' }
        ],
        default: 'turbojet'
      },
      {
        key: 'afterburner',
        label: 'Afterburner',
        subtext: 'Reheat system',
        type: 'toggle',
        default: false
      },
      {
        key: 'bypassRatio',
        label: 'Bypass Ratio',
        subtext: 'Fan/core flow ratio',
        type: 'slider',
        min: 0, max: 12, step: 0.1,
        unit: ':1',
        default: 0,
        condition: (params) => params.engineType === 'turbofan'
      }
    ]
  },
  cycle: {
    title: 'Cycle Parameters',
    controls: [
      {
        key: 'opr',
        label: 'Overall Pressure Ratio',
        subtext: 'Compressor PR',
        type: 'slider',
        min: 4, max: 50, step: 0.5,
        unit: ':1',
        default: 12
      },
      {
        key: 'fpr',
        label: 'Fan Pressure Ratio',
        subtext: 'Fan stage PR',
        type: 'slider',
        min: 1.1, max: 2.5, step: 0.1,
        unit: ':1',
        default: 1.6,
        condition: (params) => params.engineType === 'turbofan'
      },
      {
        key: 't4',
        label: 'Turbine Inlet Temp',
        subtext: 'Combustor exit',
        type: 'number',
        min: 1000, max: 2100, step: 10,
        unit: 'K',
        default: 1600
      },
      {
        key: 'fuelFlow',
        label: 'Fuel Flow',
        subtext: 'Mass flow rate',
        type: 'slider',
        min: 0.5, max: 5, step: 0.1,
        unit: 'kg/s',
        default: 1.5
      }
    ]
  }
};

// Component
const EngineControlsPanel = ({ parameters, onParameterChange }) => {
  const [localParams, setLocalParams] = useState(parameters);

  const handleChange = useCallback((key, value) => {
    const newParams = { ...localParams, [key]: value };
    setLocalParams(newParams);
    onParameterChange(newParams);
  }, [localParams, onParameterChange]);

  const renderControl = (control) => {
    // Check visibility condition
    if (control.condition && !control.condition(localParams)) {
      return null;
    }

    const value = localParams[control.key] ?? control.default;

    let inputElement;
    switch (control.type) {
      case 'slider':
        inputElement = (
          <SliderContainer>
            <Slider
              type="range"
              min={control.min}
              max={control.max}
              step={control.step}
              value={value}
              onChange={(e) => handleChange(control.key, parseFloat(e.target.value))}
            />
            <ValueDisplay>
              {control.unit === '%' ? (value * 100).toFixed(0) : value.toFixed(control.step < 1 ? 1 : 0)}
            </ValueDisplay>
            <UnitLabel>{control.unit}</UnitLabel>
          </SliderContainer>
        );
        break;
        
      case 'number':
        inputElement = (
          <ControlInput>
            <NumberInput
              type="number"
              min={control.min}
              max={control.max}
              step={control.step}
              value={value}
              onChange={(e) => handleChange(control.key, parseFloat(e.target.value) || 0)}
            />
            <UnitLabel>{control.unit}</UnitLabel>
          </ControlInput>
        );
        break;
        
      case 'select':
        inputElement = (
          <Select
            value={value}
            onChange={(e) => handleChange(control.key, e.target.value)}
          >
            {control.options.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        );
        break;
        
      case 'toggle':
        inputElement = (
          <ToggleSwitch
            checked={value}
            onClick={() => handleChange(control.key, !value)}
          />
        );
        break;
        
      default:
        return null;
    }

    return (
      <ControlRow key={control.key}>
        <ControlLabel>
          <LabelText>{control.label}</LabelText>
          <LabelSubtext>{control.subtext}</LabelSubtext>
        </ControlLabel>
        <ControlInput>
          {inputElement}
        </ControlInput>
      </ControlRow>
    );
  };

  return (
    <ControlsContainer>
      {Object.entries(PARAMETERS).map(([sectionKey, section]) => (
        <ControlGroup key={sectionKey}>
          <SectionHeader>{section.title}</SectionHeader>
          {section.controls.map(renderControl)}
        </ControlGroup>
      ))}
    </ControlsContainer>
  );
};

export default EngineControlsPanel;
