/**
 * Engine Parameter Schema for NASA Glenn EngineSim-style Configuration
 * ====================================================================
 * 
 * Complete parameter definitions, validation ranges, and type safety
 * for jet engine simulation matching educational tools standards.
 */

// Core parameter types (removed TypeScript syntax)

// Interfaces and types (removed TypeScript syntax)

// Parameter validation ranges and metadata
export const PARAMETER_RANGES = {
  // Flight Conditions
  mach: {
    min: 0, max: 5, step: 0.01,
    unit: "Mach",
    description: "Flight Mach number (0=static, 1=sonic, >1=supersonic)"
  },
  trueAirspeed: {
    min: 0, max: 1500, step: 1,
    unit: "m/s",
    description: "True airspeed (alternative to Mach number)"
  },
  altitude: {
    min: 0, max: 25000, step: 100,
    unit: "m",
    description: "Flight altitude (affects ambient conditions)"
  },
  throttle: {
    min: 0, max: 1, step: 0.01,
    unit: "fraction",
    description: "Throttle setting (0=idle, 1=maximum)"
  },

  // Engine Architecture
  engineScale: {
    min: 0.1, max: 10, step: 0.1,
    unit: "scale",
    description: "Engine size scaling factor (1.0 = reference)"
  },

  // Cycle/Design Parameters
  opr: {
    min: 3, max: 60, step: 0.5,
    unit: "ratio",
    description: "Overall compressor pressure ratio"
  },
  fpr: {
    min: 1.1, max: 2.5, step: 0.1,
    unit: "ratio",
    description: "Fan pressure ratio (turbofan only)"
  },
  bypassRatio: {
    min: 0, max: 15, step: 0.1,
    unit: "ratio",
    description: "Bypass ratio: bypass flow / core flow"
  },
  t4: {
    min: 1000, max: 2100, step: 10,
    unit: "K",
    description: "Turbine inlet temperature (combustor exit)"
  },
  inletRecovery: {
    min: 0.7, max: 1.0, step: 0.01,
    unit: "efficiency",
    description: "Inlet pressure recovery factor"
  },
  compressorEff: {
    min: 0.7, max: 1.0, step: 0.01,
    unit: "efficiency",
    description: "Compressor polytropic efficiency"
  },
  fanEff: {
    min: 0.7, max: 1.0, step: 0.01,
    unit: "efficiency",
    description: "Fan polytropic efficiency (turbofan only)"
  },
  turbineEff: {
    min: 0.7, max: 1.0, step: 0.01,
    unit: "efficiency",
    description: "Turbine polytropic efficiency"
  },
  burnerEfficiency: {
    min: 0.7, max: 1.0, step: 0.01,
    unit: "efficiency",
    description: "Combustor efficiency"
  },
  burnerPressureLoss: {
    min: 0, max: 0.15, step: 0.005,
    unit: "Δp/p",
    description: "Combustor pressure loss fraction"
  },
  nozzleEfficiency: {
    min: 0.7, max: 1.0, step: 0.01,
    unit: "efficiency",
    description: "Nozzle velocity coefficient"
  },
  nozzleAreaRatio: {
    min: 1.0, max: 4.0, step: 0.1,
    unit: "ratio",
    description: "Nozzle exit/throat area ratio"
  },
  bleedFraction: {
    min: 0, max: 0.1, step: 0.005,
    unit: "fraction",
    description: "Compressor bleed air fraction"
  },
  powerOfftake: {
    min: 0, max: 5000, step: 50,
    unit: "kW",
    description: "Shaft power extraction"
  },

  // Afterburner parameters
  abTemperatureRise: {
    min: 0, max: 800, step: 10,
    unit: "K",
    description: "Afterburner temperature rise"
  },
  abPressureLoss: {
    min: 0, max: 0.1, step: 0.005,
    unit: "Δp/p",
    description: "Afterburner pressure loss fraction"
  }
};

// Default parameter values (NASA EngineSim education defaults)
export const DEFAULT_PARAMETERS = {
  // Flight Conditions
  mach: 0.0,
  altitude: 0,
  throttle: 1.0,
  afterburnerOn: false,

  // Engine Architecture
  engineType: "turbojet",
  engineScale: 1.0,

  // Cycle/Design Knobs
  opr: 12.0,
  t4: 1600,
  inletRecovery: 0.95,
  compressorEff: 0.85,
  turbineEff: 0.88,
  burnerEfficiency: 0.98,
  burnerPressureLoss: 0.05,
  nozzleEfficiency: 0.96,
  nozzleAreaRatio: 1.8,
  bleedFraction: 0.03,
  powerOfftake: 0,

  // Units & Presets
  units: "SI",
  preset: "custom"
};

// Preset configurations matching NASA EngineSim examples
export const ENGINE_PRESETS = {
  "turbojet-sls": {
    engineType: "turbojet",
    mach: 0.0,
    altitude: 0,
    throttle: 1.0,
    afterburnerOn: false,
    opr: 8.0,
    t4: 1400,
    inletRecovery: 0.98,
    compressorEff: 0.82,
    turbineEff: 0.85,
    burnerEfficiency: 0.95,
    preset: "turbojet-sls"
  },
  
  "turbofan-cruise": {
    engineType: "turbofan",
    mach: 0.78,
    altitude: 10668, // 35,000 ft
    throttle: 0.85,
    afterburnerOn: false,
    opr: 40.0,
    fpr: 1.6,
    bypassRatio: 9.0,
    t4: 1650,
    inletRecovery: 0.96,
    compressorEff: 0.88,
    fanEff: 0.89,
    turbineEff: 0.90,
    burnerEfficiency: 0.99,
    mixerType: "mixed",
    preset: "turbofan-cruise"
  },
  
  "afterburning-dash": {
    engineType: "turbojetAfterburning",
    mach: 1.3,
    altitude: 9144, // 30,000 ft
    throttle: 1.0,
    afterburnerOn: true,
    opr: 25.0,
    t4: 1800,
    abTemperatureRise: 600,
    abPressureLoss: 0.08,
    inletRecovery: 0.94,
    compressorEff: 0.86,
    turbineEff: 0.87,
    burnerEfficiency: 0.98,
    nozzleEfficiency: 0.95,
    preset: "afterburning-dash"
  },
  
  "ramjet-supersonic": {
    engineType: "ramjet",
    mach: 2.5,
    altitude: 15240, // 50,000 ft
    throttle: 1.0,
    afterburnerOn: false,
    t4: 2000,
    inletRecovery: 0.85,
    burnerEfficiency: 0.96,
    burnerPressureLoss: 0.08,
    nozzleEfficiency: 0.94,
    preset: "ramjet-supersonic"
  },
  
  custom: {
    preset: "custom"
  }
};

// Unit conversion utilities (removed TypeScript syntax)
export const UNIT_CONVERSIONS = {
  altitude: {
    toSI: (ft) => ft * 0.3048,
    fromSI: (m) => m / 0.3048,
    unit: "ft"
  },
  trueAirspeed: {
    toSI: (knots) => knots * 0.514444,
    fromSI: (ms) => ms / 0.514444,
    unit: "knots"
  },
  powerOfftake: {
    toSI: (hp) => hp * 0.745699872,
    fromSI: (kw) => kw / 0.745699872,
    unit: "hp"
  }
};

/**
 * Coerce parameter values to valid ranges with clamping
 */
export function clampParameter(
  key, 
  value
) {
  
  if (typeof value !== 'number') {
    return { value, clamped: false };
  }

  const range = PARAMETER_RANGES[key];
  if (!range) {
    return { value, clamped: false };
  }

  const numValue = value;
  const originalValue = numValue;
  
  let clampedValue = Math.max(range.min, Math.min(range.max, numValue));
  const wasClamped = clampedValue !== originalValue;
  
  let warning;
  if (wasClamped) {
    if (originalValue < range.min) {
      warning = `${key} clamped to minimum (${range.min} ${range.unit})`;
    } else {
      warning = `${key} clamped to maximum (${range.max} ${range.unit})`;
    }
  }

  return { 
    value: clampedValue, 
    clamped: wasClamped, 
    warning 
  };
}

/**
 * Apply unit conversions based on selected unit system
 */
export function coerceUnits(params) {
  if (params.units === "SI") {
    return params;
  }

  // Convert Imperial to SI for internal calculations
  const converted = { ...params };
  
  if (params.altitude !== undefined) {
    converted.altitude = UNIT_CONVERSIONS.altitude.toSI(params.altitude);
  }
  
  if (params.trueAirspeed !== undefined) {
    converted.trueAirspeed = UNIT_CONVERSIONS.trueAirspeed.toSI(params.trueAirspeed);
  }
  
  if (params.powerOfftake !== undefined) {
    converted.powerOfftake = UNIT_CONVERSIONS.powerOfftake.toSI(params.powerOfftake);
  }

  return converted;
}

/**
 * Validate complete parameter set and return warnings
 */
export function validateParameters(params) {
  const warnings = [];
  
  // Validate mutual exclusivity
  if (params.mach > 0 && params.trueAirspeed && params.trueAirspeed > 0) {
    warnings.push("Both Mach and true airspeed are set - using Mach number");
  }
  
  // Engine type specific validations
  if (params.engineType !== "turbofan") {
    if (params.fpr && params.fpr !== DEFAULT_PARAMETERS.fpr) {
      warnings.push("Fan pressure ratio ignored for non-turbofan engines");
    }
    if (params.bypassRatio && params.bypassRatio > 0) {
      warnings.push("Bypass ratio ignored for non-turbofan engines");
    }
  }
  
  if (params.engineType === "ramjet") {
    if (params.mach < 1.0) {
      warnings.push("Ramjet requires supersonic flight (Mach > 1.0)");
    }
  }
  
  // Afterburner validations
  if (!params.afterburnerOn) {
    if (params.abTemperatureRise && params.abTemperatureRise > 0) {
      warnings.push("Afterburner temperature rise ignored when AB off");
    }
  }
  
  return warnings;
}

/**
 * Check if parameter is relevant for current engine configuration
 */
export function isParameterRelevant(key, params) {
  switch (key) {
    case 'fpr':
    case 'bypassRatio':
    case 'fanEff':
    case 'mixerType':
      return params.engineType === "turbofan";
    
    case 'abTemperatureRise':
    case 'abPressureLoss':
      return params.afterburnerOn;
    
    case 'opr':
    case 'compressorEff':
      return params.engineType !== "ramjet";
    
    default:
      return true;
  }
}
