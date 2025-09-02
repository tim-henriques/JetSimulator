/**
 * React Hook for Engine Parameter Management
 * =========================================
 * 
 * Provides complete parameter state management with persistence,
 * validation, presets, and change notification for telemetry.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  DEFAULT_PARAMETERS,
  ENGINE_PRESETS,
  clampParameter,
  validateParameters,
  coerceUnits
} from '../types/engineParams';

// Hook return interface (removed TypeScript syntax)

// Local storage key
const STORAGE_KEY = 'jetSimulator_engineParams';

// Debounce delay for parameter changes (telemetry)
const TELEMETRY_DEBOUNCE_MS = 300;

/**
 * Main hook for engine parameter management
 */
export function useEngineParams(
  onParametersChange
) {
  
  // Core state
  const [parameters, setParameters] = useState(DEFAULT_PARAMETERS);
  const [warnings, setWarnings] = useState([]);
  const [isDirty, setIsDirty] = useState(false);
  
  // Refs for debouncing
  const telemetryTimeoutRef = useRef();
  const lastValidParametersRef = useRef(DEFAULT_PARAMETERS);
  
  // Initialize from localStorage on mount
  useEffect(() => {
    loadFromLocalStorage();
  }, []);
  
  // Debounced telemetry callback
  const triggerTelemetry = useCallback((params) => {
    if (telemetryTimeoutRef.current) {
      clearTimeout(telemetryTimeoutRef.current);
    }
    
    telemetryTimeoutRef.current = setTimeout(() => {
      // Only trigger if parameters actually changed
      if (JSON.stringify(params) !== JSON.stringify(lastValidParametersRef.current)) {
        lastValidParametersRef.current = params;
        onParametersChange?.(params);
      }
    }, TELEMETRY_DEBOUNCE_MS);
  }, [onParametersChange]);
  
  // Update a single parameter with validation
  const updateParameter = useCallback((
    key, 
    value
  ) => {
    setParameters(prev => {
      // Clone current parameters
      const updated = { ...prev };
      
      // Handle engine type changes (reset type-specific params)
      if (key === 'engineType' && value !== prev.engineType) {
        const newEngineType = value;
        
        // Reset type-specific parameters to defaults
        if (newEngineType !== 'turbofan') {
          updated.fpr = undefined;
          updated.bypassRatio = undefined;
          updated.fanEff = undefined;
          updated.mixerType = undefined;
        }
        
        if (newEngineType === 'ramjet') {
          updated.opr = undefined;
          updated.compressorEff = undefined;
          updated.turbineEff = undefined;
        }
        
        // Update preset to custom when changing engine type
        updated.preset = 'custom';
      }
      
      // Handle afterburner toggle
      if (key === 'afterburnerOn' && !value) {
        updated.abTemperatureRise = undefined;
        updated.abPressureLoss = undefined;
      } else if (key === 'afterburnerOn' && value) {
        // Set default afterburner values
        updated.abTemperatureRise = 600;
        updated.abPressureLoss = 0.08;
      }
      
      // Apply the parameter change with clamping
      if (typeof value === 'number') {
        const { value: clampedValue, warning } = clampParameter(key, value);
        updated[key] = clampedValue;
        
        // Add clamping warning if needed
        if (warning) {
          setWarnings(prev => [...prev.filter(w => !w.includes(key)), warning]);
        }
      } else {
        updated[key] = value;
      }
      
      // Mark as custom preset if changing from a preset
      if (updated.preset !== 'custom' && key !== 'preset') {
        updated.preset = 'custom';
      }
      
      // Validate the updated parameters
      const newWarnings = validateParameters(updated);
      setWarnings(newWarnings);
      
      // Mark as dirty
      setIsDirty(true);
      
      // Trigger telemetry
      triggerTelemetry(updated);
      
      return updated;
    });
  }, [triggerTelemetry]);
  
  // Apply a preset configuration
  const applyPreset = useCallback((presetName) => {
    const preset = ENGINE_PRESETS[presetName];
    if (!preset) return;
    
    setParameters(prev => {
      const updated = { ...DEFAULT_PARAMETERS, ...preset };
      
      // Validate the preset
      const newWarnings = validateParameters(updated);
      setWarnings(newWarnings);
      
      // Mark as clean since it's a known preset
      setIsDirty(false);
      
      // Trigger telemetry
      triggerTelemetry(updated);
      
      return updated;
    });
  }, [triggerTelemetry]);
  
  // Reset to default parameters
  const resetToDefaults = useCallback(() => {
    setParameters(DEFAULT_PARAMETERS);
    setWarnings([]);
    setIsDirty(false);
    triggerTelemetry(DEFAULT_PARAMETERS);
  }, [triggerTelemetry]);
  
  // Save parameters to localStorage
  const saveToLocalStorage = useCallback(() => {
    try {
      const serialized = JSON.stringify(parameters);
      localStorage.setItem(STORAGE_KEY, serialized);
      setIsDirty(false);
      return true;
    } catch (error) {
      console.error('Failed to save parameters to localStorage:', error);
      return false;
    }
  }, [parameters]);
  
  // Load parameters from localStorage
  const loadFromLocalStorage = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return false;
      
      const parsed = JSON.parse(stored);
      
      // Validate loaded parameters
      const validated = { ...DEFAULT_PARAMETERS, ...parsed };
      const newWarnings = validateParameters(validated);
      
      setParameters(validated);
      setWarnings(newWarnings);
      setIsDirty(false);
      
      return true;
    } catch (error) {
      console.error('Failed to load parameters from localStorage:', error);
      return false;
    }
  }, []);
  
  // Export configuration as JSON string
  const exportConfig = useCallback(() => {
    return JSON.stringify(parameters, null, 2);
  }, [parameters]);
  
  // Import configuration from JSON string
  const importConfig = useCallback((configJson) => {
    try {
      const parsed = JSON.parse(configJson);
      
      // Merge with defaults to ensure all required fields
      const imported = { ...DEFAULT_PARAMETERS, ...parsed };
      
      // Validate imported configuration
      const newWarnings = validateParameters(imported);
      
      setParameters(imported);
      setWarnings(newWarnings);
      setIsDirty(true);
      
      // Trigger telemetry
      triggerTelemetry(imported);
      
      return true;
    } catch (error) {
      console.error('Failed to import configuration:', error);
      return false;
    }
  }, [triggerTelemetry]);
  
  // Validate all parameters
  const validateAll = useCallback(() => {
    const allWarnings = validateParameters(parameters);
    setWarnings(allWarnings);
    return allWarnings;
  }, [parameters]);
  
  // Get warning for specific parameter
  const getParameterWarning = useCallback((key) => {
    return warnings.find(warning => warning.includes(key));
  }, [warnings]);
  
  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (telemetryTimeoutRef.current) {
        clearTimeout(telemetryTimeoutRef.current);
      }
    };
  }, []);
  
  return {
    // State
    parameters,
    warnings,
    isDirty,
    
    // Actions
    updateParameter,
    applyPreset,
    resetToDefaults,
    
    // Persistence
    saveToLocalStorage,
    loadFromLocalStorage,
    exportConfig,
    importConfig,
    
    // Validation
    validateAll,
    getParameterWarning
  };
}

/**
 * Helper hook for unit conversion display
 */
export function useUnitConversion(parameters) {
  return useCallback((key, value) => {
    // Return display value based on selected units
    if (parameters.units === 'SI') {
      return value;
    }
    
    // Convert SI to Imperial for display
    switch (key) {
      case 'altitude':
        return value / 0.3048; // m to ft
      case 'trueAirspeed':
        return value / 0.514444; // m/s to knots
      case 'powerOfftake':
        return value / 0.745699872; // kW to hp
      default:
        return value;
    }
  }, [parameters.units]);
}
