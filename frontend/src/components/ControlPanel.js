import React from 'react';
import styled from 'styled-components';

const Panel = styled.div`
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  padding: 25px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
`;

const PanelTitle = styled.h2`
  font-size: 1.5rem;
  margin-bottom: 25px;
  text-align: center;
  color: #fff;
  font-weight: 600;
`;

const ControlGroup = styled.div`
  margin-bottom: 25px;
`;

const Label = styled.label`
  display: block;
  font-size: 0.9rem;
  font-weight: 500;
  margin-bottom: 8px;
  color: #e0e6ed;
`;

const SliderContainer = styled.div`
  position: relative;
  margin-bottom: 10px;
`;

const Slider = styled.input`
  width: 100%;
  height: 8px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.2);
  outline: none;
  -webkit-appearance: none;
  
  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: linear-gradient(45deg, #ff6b6b, #feca57);
    cursor: pointer;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
    transition: all 0.2s ease;
  }
  
  &::-webkit-slider-thumb:hover {
    transform: scale(1.1);
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
  }
  
  &::-moz-range-thumb {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: linear-gradient(45deg, #ff6b6b, #feca57);
    cursor: pointer;
    border: none;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  }
`;

const ValueDisplay = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.85rem;
  color: #c9d1d9;
  margin-top: 5px;
`;

const CurrentValue = styled.span`
  font-weight: 600;
  color: #feca57;
  font-size: 0.9rem;
`;

const ToggleSwitch = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 15px;
`;

const Switch = styled.input`
  position: relative;
  width: 50px;
  height: 25px;
  appearance: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 25px;
  outline: none;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:checked {
    background: linear-gradient(45deg, #ff6b6b, #ff8e8e);
  }
  
  &::before {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 21px;
    height: 21px;
    background: white;
    border-radius: 50%;
    transition: all 0.3s ease;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  }
  
  &:checked::before {
    transform: translateX(25px);
  }
`;

const PresetSection = styled.div`
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
`;

const PresetButtons = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 15px;
`;

const PresetButton = styled.button`
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  padding: 8px 12px;
  color: white;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
  
  &:hover {
    background: rgba(255, 255, 255, 0.2);
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  }
  
  &:active {
    transform: translateY(0);
  }
`;

const LoadingIndicator = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 15px;
  font-size: 0.9rem;
  color: #feca57;
  
  &::after {
    content: '';
    width: 15px;
    height: 15px;
    border: 2px solid rgba(254, 202, 87, 0.3);
    border-top: 2px solid #feca57;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }
  
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;

const ControlPanel = ({ parameters, onParameterChange, onLoadPreset, loading }) => {
  const handleSliderChange = (name) => (event) => {
    const value = parseFloat(event.target.value);
    onParameterChange(name, value);
  };

  const handleSwitchChange = (name) => (event) => {
    onParameterChange(name, event.target.checked);
  };

  return (
    <Panel>
      <PanelTitle>🎛️ Engine Controls</PanelTitle>
      
      <ControlGroup>
        <Label>🔄 Engine RPM</Label>
        <SliderContainer>
          <Slider
            type="range"
            min="1000"
            max="15000"
            step="100"
            value={parameters.rpm}
            onChange={handleSliderChange('rpm')}
          />
          <ValueDisplay>
            <span>1,000</span>
            <CurrentValue>{parameters.rpm.toLocaleString()} RPM</CurrentValue>
            <span>15,000</span>
          </ValueDisplay>
        </SliderContainer>
      </ControlGroup>

      <ControlGroup>
        <Label>⛽ Fuel-Air Ratio</Label>
        <SliderContainer>
          <Slider
            type="range"
            min="0.01"
            max="0.08"
            step="0.001"
            value={parameters.fuel_air_ratio}
            onChange={handleSliderChange('fuel_air_ratio')}
          />
          <ValueDisplay>
            <span>0.01</span>
            <CurrentValue>{parameters.fuel_air_ratio.toFixed(3)}</CurrentValue>
            <span>0.08</span>
          </ValueDisplay>
        </SliderContainer>
      </ControlGroup>

      <ControlGroup>
        <Label>🌄 Altitude</Label>
        <SliderContainer>
          <Slider
            type="range"
            min="0"
            max="25000"
            step="100"
            value={parameters.altitude}
            onChange={handleSliderChange('altitude')}
          />
          <ValueDisplay>
            <span>Sea Level</span>
            <CurrentValue>{parameters.altitude.toLocaleString()} m</CurrentValue>
            <span>25 km</span>
          </ValueDisplay>
        </SliderContainer>
      </ControlGroup>

      <ControlGroup>
        <Label>💨 Windspeed</Label>
        <SliderContainer>
          <Slider
            type="range"
            min="0"
            max="1000"
            step="10"
            value={parameters.windspeed}
            onChange={handleSliderChange('windspeed')}
          />
          <ValueDisplay>
            <span>0 m/s</span>
            <CurrentValue>{parameters.windspeed} m/s</CurrentValue>
            <span>1,000 m/s</span>
          </ValueDisplay>
        </SliderContainer>
      </ControlGroup>

      <ControlGroup>
        <ToggleSwitch>
          <Label style={{ margin: 0 }}>🔥 Afterburner</Label>
          <Switch
            type="checkbox"
            checked={parameters.afterburner_mode}
            onChange={handleSwitchChange('afterburner_mode')}
          />
        </ToggleSwitch>
        
        {parameters.afterburner_mode && (
          <>
            <Label>Afterburner Fuel Flow</Label>
            <SliderContainer>
              <Slider
                type="range"
                min="0.5"
                max="6.0"
                step="0.1"
                value={parameters.afterburner_fuel}
                onChange={handleSliderChange('afterburner_fuel')}
              />
              <ValueDisplay>
                <span>0.5 kg/s</span>
                <CurrentValue>{parameters.afterburner_fuel.toFixed(1)} kg/s</CurrentValue>
                <span>6.0 kg/s</span>
              </ValueDisplay>
            </SliderContainer>
          </>
        )}
      </ControlGroup>

      <PresetSection>
        <Label>🎯 Engine Presets</Label>
        <PresetButtons>
          <PresetButton onClick={() => onLoadPreset('idle')}>
            Idle
          </PresetButton>
          <PresetButton onClick={() => onLoadPreset('cruise')}>
            Cruise
          </PresetButton>
          <PresetButton onClick={() => onLoadPreset('takeoff')}>
            Takeoff
          </PresetButton>
          <PresetButton onClick={() => onLoadPreset('military')}>
            Military
          </PresetButton>
          <PresetButton onClick={() => onLoadPreset('supercruise')}>
            Supercruise
          </PresetButton>
        </PresetButtons>
      </PresetSection>

      {loading && (
        <LoadingIndicator>
          Simulating...
        </LoadingIndicator>
      )}
    </Panel>
  );
};

export default ControlPanel;
