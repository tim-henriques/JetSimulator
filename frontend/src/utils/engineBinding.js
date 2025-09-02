/**
 * Engine Parameter Binding Layer
 * ==============================
 * 
 * Maps NASA EngineSim-style parameters to the existing engine model.
 * Converts between educational parameters and simulation inputs.
 */

import { EngineParameters, coerceUnits } from '../types/engineParams';

// Existing engine model interface (matching current API)
export interface LegacyEngineInputs {
  // Current model parameters
  rpm?: number;
  fuel_air_ratio?: number;
  compressor_pr: number;
  turbine_pr: number;
  fuel_flow: number;
  air_flow: number;
  altitude: number;
  mach: number;
  afterburner_mode: boolean;
  afterburner_fuel: number;
  
  // Component efficiencies
  compressor_eff: number;
  combustor_eff: number;
  turbine_eff: number;
  nozzle_eff: number;
}

// Enhanced outputs interface
export interface EngineOutputs {
  // Primary outputs
  netThrust: number;        // Net thrust (N)
  fuelFlow: number;         // Total fuel flow (kg/s)
  tsfc: number;             // Thrust specific fuel consumption (kg/s/N)
  airFlow: number;          // Air mass flow (kg/s)
  epr: number;              // Engine pressure ratio
  npr: number;              // Nozzle pressure ratio
  
  // Additional outputs
  thrust: number;           // Gross thrust (N)
  efficiency: number;       // Thermal efficiency (%)
  exhaust_temperature: number; // Exhaust temperature (K)
  exhaust_velocity: number; // Exhaust velocity (m/s)
  fuel_consumption: number; // Specific fuel consumption
  
  // Component conditions
  compressor_exit_temp: number;
  combustor_exit_temp: number;
  turbine_exit_temp: number;
  ambient_pressure: number;
  
  // Status
  afterburner_active: boolean;
  ram_effects: number;
}

/**
 * Convert educational parameters to legacy engine model inputs
 */
export function applyParamsToModel(params: EngineParameters): LegacyEngineInputs {
  // Apply unit conversions first
  const siParams = coerceUnits(params);
  
  // Calculate derived parameters
  const inputs: LegacyEngineInputs = {
    // Flight conditions
    altitude: siParams.altitude,
    mach: siParams.mach,
    afterburner_mode: siParams.afterburnerOn,
    
    // Convert throttle to compressor pressure ratio
    compressor_pr: calculateCompressorPR(siParams),
    
    // Calculate turbine pressure ratio from OPR
    turbine_pr: calculateTurbinePR(siParams),
    
    // Calculate air and fuel flows
    air_flow: calculateAirFlow(siParams),
    fuel_flow: calculateFuelFlow(siParams),
    afterburner_fuel: siParams.abTemperatureRise ? 
      calculateAfterburnerFuel(siParams) : 
      (siParams.afterburnerOn ? 2.0 : 0.0),
    
    // Component efficiencies
    compressor_eff: siParams.compressorEff,
    combustor_eff: siParams.burnerEfficiency,
    turbine_eff: siParams.turbineEff,
    nozzle_eff: siParams.nozzleEfficiency
  };
  
  // Add legacy RPM and fuel-air ratio for backward compatibility
  inputs.rpm = throttleToRPM(siParams.throttle);
  inputs.fuel_air_ratio = inputs.fuel_flow / inputs.air_flow;
  
  return inputs;
}

/**
 * Calculate compressor pressure ratio from throttle and OPR
 */
function calculateCompressorPR(params: EngineParameters): number {
  if (params.engineType === 'ramjet') {
    // Ramjets don't have mechanical compressors
    return 1.0;
  }
  
  // Scale OPR by throttle setting
  const baseOPR = params.opr || 12.0;
  const throttleFactor = Math.max(0.3, params.throttle); // Minimum compression at idle
  
  return 1.0 + (baseOPR - 1.0) * throttleFactor;
}

/**
 * Calculate turbine pressure ratio
 */
function calculateTurbinePR(params: EngineParameters): number {
  if (params.engineType === 'ramjet') {
    // Ramjets don't have turbines
    return 1.0;
  }
  
  // Turbine PR is typically 1/4 to 1/3 of compressor PR
  const compressorPR = calculateCompressorPR(params);
  return 1.0 / Math.pow(compressorPR, 0.3);
}

/**
 * Calculate air mass flow based on engine scale and flight conditions
 */
function calculateAirFlow(params: EngineParameters): number {
  // Base air flow for reference engine (kg/s)
  const baseAirFlow = 50.0;
  
  // Scale by engine size
  const scaledFlow = baseAirFlow * Math.pow(params.engineScale, 2);
  
  // Adjust for flight conditions (ram effect)
  const ramFactor = 1.0 + params.mach * 0.2; // Rough approximation
  
  // Adjust for throttle
  const throttleFactor = 0.3 + 0.7 * params.throttle;
  
  return scaledFlow * ramFactor * throttleFactor;
}

/**
 * Calculate fuel flow from T4 temperature and air flow
 */
function calculateFuelFlow(params: EngineParameters): number {
  const airFlow = calculateAirFlow(params);
  
  // Calculate fuel flow based on desired T4 temperature
  // Simplified relationship: higher T4 requires more fuel
  const baseT4 = 1400; // Reference temperature (K)
  const currentT4 = params.t4 || baseT4;
  
  // Fuel-air ratio scales with temperature rise
  const baseFuelAirRatio = 0.025;
  const tempRatio = currentT4 / baseT4;
  const fuelAirRatio = baseFuelAirRatio * Math.pow(tempRatio, 1.5);
  
  // Apply burner efficiency
  const efficiency = params.burnerEfficiency || 0.98;
  
  return (fuelAirRatio * airFlow) / efficiency;
}

/**
 * Calculate afterburner fuel flow from temperature rise
 */
function calculateAfterburnerFuel(params: EngineParameters): number {
  if (!params.afterburnerOn || !params.abTemperatureRise) {
    return 0.0;
  }
  
  const airFlow = calculateAirFlow(params);
  
  // Rough relationship: 1 kg/s fuel per 100K temperature rise per 10 kg/s air
  const tempRise = params.abTemperatureRise;
  const fuelPerTempRise = 0.01; // kg/s per K per (kg/s air)
  
  return (tempRise * fuelPerTempRise * airFlow) / 10.0;
}

/**
 * Convert throttle setting to legacy RPM
 */
function throttleToRPM(throttle: number): number {
  const minRPM = 1000;
  const maxRPM = 15000;
  return minRPM + (maxRPM - minRPM) * throttle;
}

/**
 * Calculate true airspeed from Mach number and altitude
 */
export function machToTrueAirspeed(mach: number, altitude: number): number {
  // Standard atmosphere temperature calculation
  const seaLevelTemp = 288.15; // K
  const lapseRate = -0.0065; // K/m
  const temperature = seaLevelTemp + lapseRate * altitude;
  
  // Speed of sound calculation
  const gamma = 1.4;
  const R = 287.0; // J/kg·K
  const speedOfSound = Math.sqrt(gamma * R * temperature);
  
  return mach * speedOfSound;
}

/**
 * Calculate Mach number from true airspeed and altitude
 */
export function trueAirspeedToMach(trueAirspeed: number, altitude: number): number {
  // Standard atmosphere temperature calculation
  const seaLevelTemp = 288.15; // K
  const lapseRate = -0.0065; // K/m
  const temperature = seaLevelTemp + lapseRate * altitude;
  
  // Speed of sound calculation
  const gamma = 1.4;
  const R = 287.0; // J/kg·K
  const speedOfSound = Math.sqrt(gamma * R * temperature);
  
  return trueAirspeed / speedOfSound;
}

/**
 * Process engine simulation outputs into enhanced format
 */
export function processEngineOutputs(rawOutputs: any): EngineOutputs {
  // Map legacy outputs to enhanced interface
  const outputs: EngineOutputs = {
    // Primary metrics
    netThrust: rawOutputs.thrust || 0,
    fuelFlow: rawOutputs.fuel_flow || 0,
    tsfc: rawOutputs.fuel_consumption || 0,
    airFlow: rawOutputs.air_flow || 0,
    
    // Calculate pressure ratios
    epr: calculateEPR(rawOutputs),
    npr: calculateNPR(rawOutputs),
    
    // Direct mappings
    thrust: rawOutputs.thrust || 0,
    efficiency: rawOutputs.efficiency || 0,
    exhaust_temperature: rawOutputs.exhaust_temperature || 0,
    exhaust_velocity: rawOutputs.exhaust_velocity || 0,
    fuel_consumption: rawOutputs.fuel_consumption || 0,
    
    // Component conditions
    compressor_exit_temp: rawOutputs.compressor_exit_temp || 0,
    combustor_exit_temp: rawOutputs.combustor_exit_temp || 0,
    turbine_exit_temp: rawOutputs.turbine_exit_temp || 0,
    ambient_pressure: rawOutputs.ambient_pressure || 101325,
    
    // Status
    afterburner_active: rawOutputs.afterburner_active || false,
    ram_effects: rawOutputs.ram_effects || 1.0
  };
  
  return outputs;
}

/**
 * Calculate Engine Pressure Ratio (EPR)
 */
function calculateEPR(outputs: any): number {
  // EPR = Total pressure at nozzle exit / Total pressure at inlet
  const inletPressure = outputs.ambient_pressure || 101325;
  const exitPressure = outputs.nozzle_exit_pressure || inletPressure;
  
  return exitPressure / inletPressure;
}

/**
 * Calculate Nozzle Pressure Ratio (NPR)
 */
function calculateNPR(outputs: any): number {
  // NPR = Total pressure at nozzle inlet / Ambient pressure
  const nozzleInletPressure = outputs.turbine_exit_pressure || outputs.combustor_exit_pressure || 101325;
  const ambientPressure = outputs.ambient_pressure || 101325;
  
  return nozzleInletPressure / ambientPressure;
}

/**
 * Validate that parameters are compatible with current engine model
 */
export function validateModelCompatibility(params: EngineParameters): string[] {
  const warnings: string[] = [];
  
  // Check for features not supported by current model
  if (params.engineType === 'turbofan' && params.bypassRatio && params.bypassRatio > 0) {
    warnings.push('Bypass ratio simulation approximated - full turbofan model not implemented');
  }
  
  if (params.engineType === 'ramjet') {
    warnings.push('Ramjet simulation simplified - full ramjet model not implemented');
  }
  
  if (params.mixerType === 'separate') {
    warnings.push('Separate exhaust streams not modeled - using mixed flow approximation');
  }
  
  if (params.powerOfftake > 0) {
    warnings.push('Power offtake effects approximated in current model');
  }
  
  return warnings;
}
