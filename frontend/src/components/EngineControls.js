/**
 * Engine Controls Component
 * ========================
 * 
 * NASA Glenn EngineSim-style parameter controls with grouped sections,
 * validation, accessibility, and conditional display logic.
 */

import React, { useState } from 'react';
import styled from 'styled-components';
import {
  PARAMETER_RANGES,
  isParameterRelevant,
  UNIT_CONVERSIONS
} from '../types/engineParams';
// Removed TypeScript import

// Styled components
const ControlsContainer = styled.div`
  /* Container styling removed since it's now inside RightPanel */
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 25px;
`;

const Title = styled.h1`
  font-size: 1.8rem;
  margin-bottom: 5px;
  background: linear-gradient(135deg, #00d4ff, #0099cc, #ff6b6b);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  font-weight: 700;
`;

const PresetSelector = styled.select`
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: white;
  padding: 8px 12px;
  font-size: 0.9rem;
  cursor: pointer;
  
  &:focus {
    outline: 2px solid #00d4ff;
    border-color: #00d4ff;
  }
  
  option {
    background: #1a1a2e;
    color: white;
  }
`;

// Removed unused ActionButtons

const ActionButton = styled.button`
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  color: white;
  padding: 6px 12px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.2);
    border-color: #00d4ff;
  }
  
  &:active {
    transform: translateY(1px);
  }
`;

const ParameterGroup = styled.div`
  margin-bottom: 24px;
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const GroupHeader = styled.h3`
  color: #feca57;
  font-size: 1.1rem;
  font-weight: 500;
  margin: 0 0 16px 0;
  display: flex;
  align-items: center;
  gap: 8px;
  
  &::before {
    content: '';
    width: 4px;
    height: 16px;
    background: linear-gradient(135deg, #feca57, #ff6b6b);
    border-radius: 2px;
  }
`;

const ParameterGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
`;

const ParameterItem = styled.div`
  opacity: ${props => props.$isRelevant === false ? 0.4 : 1};
  pointer-events: ${props => props.$isRelevant === false ? 'none' : 'auto'};
  transition: opacity 0.3s ease;
`;

const Label = styled.label`
  display: block;
  color: #e0e0e0;
  font-size: 0.9rem;
  font-weight: 500;
  margin-bottom: 6px;
  cursor: pointer;
`;

const InputContainer = styled.div`
  position: relative;
`;

const Input = styled.input`
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid ${props => props.$hasWarning ? '#ff6b6b' : 'rgba(255, 255, 255, 0.2)'};
  border-radius: 8px;
  color: white;
  padding: 10px 12px;
  font-size: 0.9rem;
  transition: all 0.2s ease;
  
  &:focus {
    outline: none;
    border-color: ${props => props.$hasWarning ? '#ff6b6b' : '#00d4ff'};
    background: rgba(0, 0, 0, 0.4);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Select = styled.select`
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid ${props => props.$hasWarning ? '#ff6b6b' : 'rgba(255, 255, 255, 0.2)'};
  border-radius: 8px;
  color: white;
  padding: 10px 12px;
  font-size: 0.9rem;
  cursor: pointer;
  
  &:focus {
    outline: none;
    border-color: ${props => props.$hasWarning ? '#ff6b6b' : '#00d4ff'};
  }
  
  option {
    background: #1a1a2e;
    color: white;
  }
`;

const Checkbox = styled.input`
  width: 18px;
  height: 18px;
  margin-right: 8px;
  cursor: pointer;
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  color: #e0e0e0;
  font-size: 0.9rem;
  cursor: pointer;
  margin-bottom: 0;
`;

const HelpText = styled.div`
  font-size: 0.75rem;
  color: #a0a0a0;
  margin-top: 4px;
  line-height: 1.3;
`;

const WarningText = styled.div`
  font-size: 0.75rem;
  color: #ff6b6b;
  margin-top: 4px;
  line-height: 1.3;
`;

const UnitToggle = styled.button`
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0, 212, 255, 0.2);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: 4px;
  color: #00d4ff;
  padding: 2px 6px;
  font-size: 0.7rem;
  cursor: pointer;
  
  &:hover {
    background: rgba(0, 212, 255, 0.3);
  }
`;

const WarningsPanel = styled.div`
  background: rgba(255, 107, 107, 0.1);
  border: 1px solid rgba(255, 107, 107, 0.3);
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
`;

const WarningItem = styled.div`
  color: #ff6b6b;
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

// Props interface (removed TypeScript syntax)

// Main component
export const EngineControls = ({ engineParams }) => {
  const { 
    parameters, 
    warnings, 
    isDirty,
    updateParameter, 
    applyPreset, 
    resetToDefaults,
    getParameterWarning 
  } = engineParams;

  const [showAdvanced, setShowAdvanced] = useState(false);

  // Helper function to render parameter input
  const renderParameter = (
    key,
    label,
    type = 'number',
    options
  ) => {
    const isRelevant = isParameterRelevant(key, parameters);
    const range = PARAMETER_RANGES[key];
    const warning = getParameterWarning(key);
    const value = parameters[key];

    // Convert value for display based on units
    let displayValue = value;
    let displayUnit = range?.unit || '';
    
    if (parameters.units === 'Imperial' && typeof value === 'number') {
      const conversion = UNIT_CONVERSIONS[key];
      if (conversion) {
        displayValue = conversion.fromSI(value);
        displayUnit = conversion.unit;
      }
    }

    return (
      <ParameterItem key={key} $isRelevant={isRelevant}>
        <Label htmlFor={key}>{label}</Label>
        <InputContainer>
          {type === 'number' && (
            <>
              <Input
                id={key}
                type="number"
                value={typeof displayValue === 'number' ? displayValue.toFixed(range?.step && range.step < 1 ? 2 : 0) : ''}
                min={range?.min}
                max={range?.max}
                step={range?.step}
                $hasWarning={!!warning}
                onChange={(e) => {
                  let newValue = parseFloat(e.target.value);
                  
                  // Convert back to SI if needed
                  if (parameters.units === 'Imperial') {
                    const conversion = UNIT_CONVERSIONS[key];
                    if (conversion) {
                      newValue = conversion.toSI(newValue);
                    }
                  }
                  
                  updateParameter(key, newValue);
                }}
                disabled={!isRelevant}
                aria-describedby={`${key}-help`}
              />
              {displayUnit && (
                <UnitToggle type="button" onClick={() => updateParameter('units', parameters.units === 'SI' ? 'Imperial' : 'SI')}>
                  {displayUnit}
                </UnitToggle>
              )}
            </>
          )}
          
          {type === 'select' && options && (
            <Select
              id={key}
              value={value}
              $hasWarning={!!warning}
              onChange={(e) => updateParameter(key, e.target.value)}
              disabled={!isRelevant}
              aria-describedby={`${key}-help`}
            >
              {options.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          )}
          
          {type === 'checkbox' && (
            <CheckboxLabel htmlFor={key}>
              <Checkbox
                id={key}
                type="checkbox"
                checked={value}
                onChange={(e) => updateParameter(key, e.target.checked)}
                disabled={!isRelevant}
                aria-describedby={`${key}-help`}
              />
              {label}
            </CheckboxLabel>
          )}
        </InputContainer>
        
        {range && (
          <HelpText id={`${key}-help`}>
            {range.description} [{range.min}-{range.max} {displayUnit}]
          </HelpText>
        )}
        
        {warning && (
          <WarningText>{warning}</WarningText>
        )}
      </ParameterItem>
    );
  };

  return (
    <ControlsContainer>
      <Header>
        <Title>🚀 Engine Configuration</Title>
        <div style={{ color: '#b0b0b0', fontSize: '0.9rem', marginBottom: '20px' }}>
          NASA Glenn EngineSim-style Controls
        </div>
        
        <div style={{ marginBottom: '20px' }}>
          <PresetSelector
            value={parameters.preset}
            onChange={(e) => applyPreset(e.target.value)}
            style={{ width: '100%', marginBottom: '10px' }}
          >
            <option value="custom">Custom Configuration</option>
            <option value="turbojet-sls">Turbojet - Sea Level Static</option>
            <option value="turbofan-cruise">Turbofan - Cruise</option>
            <option value="afterburning-dash">Afterburning - Dash</option>
            <option value="ramjet-supersonic">Ramjet - Supersonic</option>
          </PresetSelector>
          
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <ActionButton onClick={resetToDefaults} title="Reset to defaults">
              Reset
            </ActionButton>
            <ActionButton 
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{ background: showAdvanced ? 'rgba(0, 212, 255, 0.2)' : undefined }}
            >
              {showAdvanced ? 'Basic' : 'Advanced'}
            </ActionButton>
            {isDirty && (
              <ActionButton onClick={() => engineParams.saveToLocalStorage()} title="Save configuration">
                Save
              </ActionButton>
            )}
          </div>
        </div>
      </Header>

      {warnings.length > 0 && (
        <WarningsPanel>
          {warnings.map((warning, index) => (
            <WarningItem key={index}>{warning}</WarningItem>
          ))}
        </WarningsPanel>
      )}

      {/* Flight Conditions Group */}
      <ParameterGroup>
        <GroupHeader>✈️ Flight Conditions</GroupHeader>
        <ParameterGrid>
          {renderParameter('mach', 'Mach Number')}
          {renderParameter('altitude', 'Altitude')}
          {renderParameter('throttle', 'Throttle Setting')}
          {renderParameter('afterburnerOn', 'Afterburner', 'checkbox')}
        </ParameterGrid>
      </ParameterGroup>

      {/* Engine Architecture Group */}
      <ParameterGroup>
        <GroupHeader>🔧 Engine Architecture</GroupHeader>
        <ParameterGrid>
          {renderParameter('engineType', 'Engine Type', 'select', [
            { value: 'turbojet', label: 'Turbojet' },
            { value: 'turbofan', label: 'Turbofan' },
            { value: 'turbojetAfterburning', label: 'Afterburning Turbojet' },
            { value: 'ramjet', label: 'Ramjet' }
          ])}
          {renderParameter('engineScale', 'Engine Scale Factor')}
          {renderParameter('units', 'Display Units', 'select', [
            { value: 'SI', label: 'SI (Metric)' },
            { value: 'Imperial', label: 'Imperial (US)' }
          ])}
        </ParameterGrid>
      </ParameterGroup>

      {/* Cycle Parameters Group */}
      <ParameterGroup>
        <GroupHeader>⚙️ Cycle Parameters</GroupHeader>
        <ParameterGrid>
          {renderParameter('opr', 'Overall Pressure Ratio')}
          {isParameterRelevant('fpr', parameters) && renderParameter('fpr', 'Fan Pressure Ratio')}
          {isParameterRelevant('bypassRatio', parameters) && renderParameter('bypassRatio', 'Bypass Ratio')}
          {renderParameter('t4', 'Turbine Inlet Temperature')}
          {showAdvanced && renderParameter('inletRecovery', 'Inlet Recovery')}
          {showAdvanced && renderParameter('nozzleAreaRatio', 'Nozzle Area Ratio')}
        </ParameterGrid>
      </ParameterGroup>

      {/* Component Efficiencies (Advanced) */}
      {showAdvanced && (
        <ParameterGroup>
          <GroupHeader>📊 Component Efficiencies</GroupHeader>
          <ParameterGrid>
            {isParameterRelevant('compressorEff', parameters) && renderParameter('compressorEff', 'Compressor Efficiency')}
            {isParameterRelevant('fanEff', parameters) && renderParameter('fanEff', 'Fan Efficiency')}
            {renderParameter('turbineEff', 'Turbine Efficiency')}
            {renderParameter('burnerEfficiency', 'Combustor Efficiency')}
            {renderParameter('nozzleEfficiency', 'Nozzle Efficiency')}
          </ParameterGrid>
        </ParameterGroup>
      )}

      {/* Losses and Extractions (Advanced) */}
      {showAdvanced && (
        <ParameterGroup>
          <GroupHeader>⚡ Losses & Extractions</GroupHeader>
          <ParameterGrid>
            {renderParameter('burnerPressureLoss', 'Combustor Pressure Loss')}
            {renderParameter('bleedFraction', 'Bleed Air Fraction')}
            {renderParameter('powerOfftake', 'Power Offtake')}
            {isParameterRelevant('mixerType', parameters) && renderParameter('mixerType', 'Mixer Type', 'select', [
              { value: 'separate', label: 'Separate Streams' },
              { value: 'mixed', label: 'Mixed Flow' }
            ])}
          </ParameterGrid>
        </ParameterGroup>
      )}

      {/* Afterburner Parameters (Conditional) */}
      {parameters.afterburnerOn && (
        <ParameterGroup>
          <GroupHeader>🔥 Afterburner</GroupHeader>
          <ParameterGrid>
            {renderParameter('abTemperatureRise', 'Temperature Rise')}
            {showAdvanced && renderParameter('abPressureLoss', 'Pressure Loss')}
          </ParameterGrid>
        </ParameterGroup>
      )}
    </ControlsContainer>
  );
};

export default EngineControls;
