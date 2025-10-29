"""
Brayton Cycle Jet Engine Simulator
==================================

A Python module that simulates a simple Brayton cycle jet engine with
separate functions for each major component: compressor, combustor, 
turbine, and nozzle.

Author: JetSim
"""

import numpy as np
from typing import Tuple, Dict

# Gas properties and constants
GAMMA_AIR = 1.4  # Specific heat ratio for air
GAMMA_GAS = 1.33  # Specific heat ratio for combustion gases
R_AIR = 287.0  # Specific gas constant for air (J/kg·K)
R_GAS = 287.0  # Specific gas constant for combustion gases (J/kg·K)
CP_AIR = 1005.0  # Specific heat at constant pressure for air (J/kg·K)
CP_GAS = 1150.0  # Specific heat at constant pressure for combustion gases (J/kg·K)

# Standard atmosphere constants
SEA_LEVEL_PRESSURE = 101325.0  # Pa
SEA_LEVEL_TEMP = 288.15  # K
SEA_LEVEL_DENSITY = 1.225  # kg/m³
LAPSE_RATE = -0.0065  # K/m (temperature lapse rate in troposphere)
GRAVITY = 9.80665  # m/s²


def get_atmospheric_conditions(altitude: float) -> Tuple[float, float, float]:
    """
    Calculate atmospheric conditions at a given altitude using standard atmosphere model.
    
    Parameters:
    -----------
    altitude : float
        Altitude above sea level (m)
    
    Returns:
    --------
    Tuple[float, float, float]
        (temperature, pressure, density) at the given altitude
    """
    if altitude <= 11000:  # Troposphere (linear temperature decrease)
        temp = SEA_LEVEL_TEMP + LAPSE_RATE * altitude
        pressure = SEA_LEVEL_PRESSURE * (temp / SEA_LEVEL_TEMP) ** (-GRAVITY / (LAPSE_RATE * R_AIR))
    else:  # Stratosphere (constant temperature)
        # Temperature at tropopause
        temp_11km = SEA_LEVEL_TEMP + LAPSE_RATE * 11000
        press_11km = SEA_LEVEL_PRESSURE * (temp_11km / SEA_LEVEL_TEMP) ** (-GRAVITY / (LAPSE_RATE * R_AIR))
        
        temp = temp_11km  # Constant in stratosphere
        pressure = press_11km * np.exp(-GRAVITY * (altitude - 11000) / (R_AIR * temp))
    
    # Calculate density using ideal gas law
    density = pressure / (R_AIR * temp)
    
    return temp, pressure, density


def get_ram_recovery(mach: float) -> float:
    """
    Calculate ram pressure recovery factor based on Mach number.
    
    Parameters:
    -----------
    mach : float
        Flight Mach number
    
    Returns:
    --------
    float
        Ram pressure recovery factor (0-1)
    """
    if mach <= 1.0:
        # Subsonic - excellent ram recovery
        return 1.0 - 0.1 * mach**2
    else:
        # Supersonic - shock losses
        return 1.0 - 0.075 * (mach - 1.0)**1.35


def calculate_ram_conditions(ambient_temp: float, ambient_pressure: float, 
                           mach: float, ram_recovery: float) -> Tuple[float, float]:
    """
    Calculate stagnation conditions at engine inlet considering ram effects.
    
    Parameters:
    -----------
    ambient_temp : float
        Ambient temperature (K)
    ambient_pressure : float
        Ambient pressure (Pa)
    mach : float
        Flight Mach number
    ram_recovery : float
        Ram pressure recovery factor
    
    Returns:
    --------
    Tuple[float, float]
        (stagnation_temperature, stagnation_pressure) at engine inlet
    """
    # Stagnation temperature (always increases with Mach)
    stag_temp = ambient_temp * (1 + 0.5 * (GAMMA_AIR - 1) * mach**2)
    
    # Stagnation pressure (with ram recovery losses)
    ideal_stag_pressure = ambient_pressure * (1 + 0.5 * (GAMMA_AIR - 1) * mach**2) ** (GAMMA_AIR / (GAMMA_AIR - 1))
    stag_pressure = ideal_stag_pressure * ram_recovery
    
    return stag_temp, stag_pressure


def afterburner(inlet_temp: float, inlet_pressure: float, fuel_flow_rate: float,
                main_flow_rate: float, afterburner_efficiency: float = 0.95) -> Tuple[float, float, float]:
    """
    Simulate afterburner (reheat) stage for additional thrust.
    
    Parameters:
    -----------
    inlet_temp : float
        Inlet temperature from turbine (K)
    inlet_pressure : float
        Inlet pressure from turbine (Pa)
    fuel_flow_rate : float
        Additional fuel for afterburner (kg/s)
    main_flow_rate : float
        Main gas flow rate through afterburner (kg/s)
    afterburner_efficiency : float, optional
        Afterburner combustion efficiency, default 0.95
    
    Returns:
    --------
    Tuple[float, float, float]
        (outlet_temperature, outlet_pressure, specific_work)
        - outlet_temperature: Temperature at afterburner exit (K)
        - outlet_pressure: Pressure at afterburner exit (Pa)
        - specific_work: Always 0 (no work done in afterburner)
    """
    # Fuel properties
    LHV_FUEL = 43.1e6  # Lower heating value of jet fuel (J/kg)
    
    # Pressure loss in afterburner (typically 3-5%)
    pressure_loss = 0.04
    outlet_pressure = inlet_pressure * (1 - pressure_loss)
    
    # Energy balance for afterburner combustion
    total_flow_rate = main_flow_rate + fuel_flow_rate
    
    # Heat added per unit mass of total flow
    heat_added_per_kg = (fuel_flow_rate * LHV_FUEL * afterburner_efficiency) / total_flow_rate
    
    # Outlet temperature (can reach very high temperatures ~2000K)
    outlet_temp = inlet_temp + heat_added_per_kg / CP_GAS
    
    # Limit maximum temperature for material constraints
    max_afterburner_temp = 2200.0  # K
    temp_limited = outlet_temp > max_afterburner_temp
    outlet_temp = min(outlet_temp, max_afterburner_temp)
    
    # No work done in afterburner
    specific_work = 0.0
    
    return outlet_temp, outlet_pressure, specific_work, temp_limited


def compressor(inlet_temp: float, inlet_pressure: float, pressure_ratio: float, 
               efficiency: float = 0.85) -> Tuple[float, float, float]:
    """
    Simulate a compressor stage using the Brayton cycle.
    
    Parameters:
    -----------
    inlet_temp : float
        Inlet temperature (K)
    inlet_pressure : float
        Inlet pressure (Pa)
    pressure_ratio : float
        Pressure ratio across compressor (P_out/P_in)
    efficiency : float, optional
        Isentropic efficiency (0-1), default 0.85
    
    Returns:
    --------
    Tuple[float, float, float]
        (outlet_temperature, outlet_pressure, specific_work)
        - outlet_temperature: Temperature at compressor exit (K)
        - outlet_pressure: Pressure at compressor exit (Pa)
        - specific_work: Work per unit mass flow (J/kg), negative for work input
    """
    # Outlet pressure
    outlet_pressure = inlet_pressure * pressure_ratio
    
    # Ideal outlet temperature (isentropic compression)
    temp_ratio_ideal = pressure_ratio ** ((GAMMA_AIR - 1) / GAMMA_AIR)
    outlet_temp_ideal = inlet_temp * temp_ratio_ideal
    
    # Actual outlet temperature accounting for efficiency
    outlet_temp = inlet_temp + (outlet_temp_ideal - inlet_temp) / efficiency
    
    # Specific work (negative because work is input to the compressor)
    specific_work = -CP_AIR * (outlet_temp - inlet_temp)
    
    return outlet_temp, outlet_pressure, specific_work


def combustor(inlet_temp: float, inlet_pressure: float, fuel_flow_rate: float,
              air_flow_rate: float, combustion_efficiency: float = 0.98,
              pressure_loss: float = 0.05) -> Tuple[float, float, float]:
    """
    Simulate a combustor with fuel injection and burning.
    
    Parameters:
    -----------
    inlet_temp : float
        Inlet temperature (K)
    inlet_pressure : float
        Inlet pressure (Pa)
    fuel_flow_rate : float
        Fuel mass flow rate (kg/s)
    air_flow_rate : float
        Air mass flow rate (kg/s)
    combustion_efficiency : float, optional
        Combustion efficiency (0-1), default 0.98
    pressure_loss : float, optional
        Pressure loss factor (0-1), default 0.05
    
    Returns:
    --------
    Tuple[float, float, float]
        (outlet_temperature, outlet_pressure, specific_work)
        - outlet_temperature: Temperature at combustor exit (K)
        - outlet_pressure: Pressure at combustor exit (Pa)
        - specific_work: Always 0 (no work done in combustor)
    """
    # Fuel properties
    LHV_FUEL = 43.1e6  # Lower heating value of jet fuel (J/kg)
    
    # Outlet pressure (pressure drop due to friction and heat addition)
    outlet_pressure = inlet_pressure * (1 - pressure_loss)
    
    # Energy balance for combustion
    fuel_to_air_ratio = fuel_flow_rate / air_flow_rate
    total_flow_rate = air_flow_rate + fuel_flow_rate
    
    # Heat added per unit mass of total flow
    heat_added_per_kg = (fuel_flow_rate * LHV_FUEL * combustion_efficiency) / total_flow_rate
    
    # Outlet temperature
    outlet_temp = inlet_temp + heat_added_per_kg / CP_GAS
    
    # No work done in combustor
    specific_work = 0.0
    
    return outlet_temp, outlet_pressure, specific_work


def turbine(inlet_temp: float, inlet_pressure: float, pressure_ratio: float,
            efficiency: float = 0.88) -> Tuple[float, float, float]:
    """
    Simulate a turbine stage for power extraction.
    
    Parameters:
    -----------
    inlet_temp : float
        Inlet temperature (K)
    inlet_pressure : float
        Inlet pressure (Pa)
    pressure_ratio : float
        Pressure ratio across turbine (P_out/P_in), should be < 1
    efficiency : float, optional
        Isentropic efficiency (0-1), default 0.88
    
    Returns:
    --------
    Tuple[float, float, float]
        (outlet_temperature, outlet_pressure, specific_work)
        - outlet_temperature: Temperature at turbine exit (K)
        - outlet_pressure: Pressure at turbine exit (Pa)
        - specific_work: Work per unit mass flow (J/kg), positive for work output
    """
    # Outlet pressure
    outlet_pressure = inlet_pressure * pressure_ratio
    
    # Ideal outlet temperature (isentropic expansion)
    temp_ratio_ideal = pressure_ratio ** ((GAMMA_GAS - 1) / GAMMA_GAS)
    outlet_temp_ideal = inlet_temp * temp_ratio_ideal
    
    # Actual outlet temperature accounting for efficiency
    outlet_temp = inlet_temp - efficiency * (inlet_temp - outlet_temp_ideal)
    
    # Specific work (positive because work is extracted from the turbine)
    specific_work = CP_GAS * (inlet_temp - outlet_temp)
    
    return outlet_temp, outlet_pressure, specific_work


def nozzle(inlet_temp: float, inlet_pressure: float, exit_pressure: float,
           efficiency: float = 0.96) -> Tuple[float, float, float]:
    """
    Simulate a nozzle for thrust generation.
    
    Parameters:
    -----------
    inlet_temp : float
        Inlet temperature (K)
    inlet_pressure : float
        Inlet pressure (Pa)
    exit_pressure : float
        Exit pressure (typically ambient pressure) (Pa)
    efficiency : float, optional
        Nozzle efficiency (0-1), default 0.96
    
    Returns:
    --------
    Tuple[float, float, float]
        (outlet_temperature, outlet_pressure, specific_work)
        - outlet_temperature: Temperature at nozzle exit (K)
        - outlet_pressure: Pressure at nozzle exit (Pa)
        - specific_work: Always 0 (no work extraction in nozzle)
    """
    # Outlet pressure
    outlet_pressure = exit_pressure
    
    # Pressure ratio
    pressure_ratio = exit_pressure / inlet_pressure
    
    # Check if flow is choked (critical pressure ratio)
    critical_pressure_ratio = (2 / (GAMMA_GAS + 1)) ** (GAMMA_GAS / (GAMMA_GAS - 1))
    
    if pressure_ratio > critical_pressure_ratio:
        # Subsonic flow
        temp_ratio_ideal = pressure_ratio ** ((GAMMA_GAS - 1) / GAMMA_GAS)
        outlet_temp_ideal = inlet_temp * temp_ratio_ideal
        outlet_temp = inlet_temp - efficiency * (inlet_temp - outlet_temp_ideal)
    else:
        # Supersonic flow (choked)
        outlet_temp = inlet_temp * (2 / (GAMMA_GAS + 1))
    
    # No work done in nozzle
    specific_work = 0.0
    
    return outlet_temp, outlet_pressure, specific_work


def calculate_exhaust_velocity(temp: float, pressure: float, ambient_pressure: float) -> float:
    """
    Calculate exhaust velocity from nozzle conditions.
    
    Parameters:
    -----------
    temp : float
        Exhaust temperature (K)
    pressure : float
        Exhaust pressure (Pa)
    ambient_pressure : float
        Ambient pressure (Pa)
    
    Returns:
    --------
    float
        Exhaust velocity (m/s)
    """
    # For simplicity, use the ideal exhaust velocity formula
    # This assumes perfect expansion from nozzle inlet to ambient pressure
    velocity = np.sqrt(2 * CP_GAS * temp * (1 - (ambient_pressure / pressure) ** ((GAMMA_GAS - 1) / GAMMA_GAS)))
    
    # Ensure non-negative velocity
    velocity = max(0, velocity)
    
    return velocity


def simulate_engine(compressor_pr: float = 12.0, turbine_pr: float = 0.25,
                   fuel_flow: float = 1.5, air_flow: float = 50.0,
                   altitude: float = 0.0, mach: float = 0.0, afterburner_mode: bool = False,
                   afterburner_fuel: float = 2.0,
                   compressor_eff: float = 0.85, combustor_eff: float = 0.98,
                   turbine_eff: float = 0.88, nozzle_eff: float = 0.96) -> Dict[str, float]:
    """
    Simulate a complete Brayton cycle jet engine with altitude, Mach, and afterburner effects.
    
    Parameters:
    -----------
    compressor_pr : float, optional
        Compressor pressure ratio, default 12.0
    turbine_pr : float, optional
        Turbine pressure ratio (P_out/P_in), default 0.25
    fuel_flow : float, optional
        Main fuel mass flow rate (kg/s), default 1.5
    air_flow : float, optional
        Air mass flow rate (kg/s), default 50.0
    altitude : float, optional
        Flight altitude (m), default 0.0 (sea level)
    mach : float, optional
        Flight Mach number, default 0.0 (static)
    afterburner_mode : bool, optional
        Enable afterburner/reheat, default False
    afterburner_fuel : float, optional
        Additional fuel for afterburner (kg/s), default 2.0
    compressor_eff : float, optional
        Compressor efficiency, default 0.85
    combustor_eff : float, optional
        Combustor efficiency, default 0.98
    turbine_eff : float, optional
        Turbine efficiency, default 0.88
    nozzle_eff : float, optional
        Nozzle efficiency, default 0.96
    
    Returns:
    --------
    Dict[str, float]
        Dictionary containing:
        - thrust: Net thrust (N)
        - efficiency: Thermal efficiency (%)
        - exhaust_temp: Exhaust temperature (K)
        - exhaust_velocity: Exhaust velocity (m/s)
        - net_work: Net specific work (J/kg)
        - fuel_consumption: Specific fuel consumption (kg/s/N)
        - altitude_conditions: Ambient temperature, pressure, density
        - ram_effects: Ram pressure recovery factor
        - afterburner_active: Whether afterburner is operating
    """
    # Step 1: Get atmospheric conditions at altitude
    ambient_temp, ambient_pressure, ambient_density = get_atmospheric_conditions(altitude)
    
    # Step 2: Calculate ram effects from flight speed
    ram_recovery = get_ram_recovery(mach)
    inlet_temp, inlet_pressure = calculate_ram_conditions(ambient_temp, ambient_pressure, mach, ram_recovery)
    
    # Adjust air flow for density effects (mass flow = rho * V * A)
    density_ratio = ambient_density / SEA_LEVEL_DENSITY
    corrected_air_flow = air_flow * density_ratio
    
    # Step 3: Engine cycle simulation
    # Stage 1: Compressor
    T2, P2, W_comp = compressor(inlet_temp, inlet_pressure, compressor_pr, compressor_eff)
    
    # Stage 2: Combustor
    T3, P3, W_comb = combustor(T2, P2, fuel_flow, corrected_air_flow, combustor_eff)
    
    # Stage 3: Turbine
    T4, P4, W_turb = turbine(T3, P3, turbine_pr, turbine_eff)
    
    # Stage 4: Afterburner (if enabled)
    afterburner_temp_limited = False
    if afterburner_mode:
        total_flow_after_combustor = corrected_air_flow + fuel_flow
        T4_ab, P4_ab, W_ab, afterburner_temp_limited = afterburner(T4, P4, afterburner_fuel, total_flow_after_combustor)
        # Use afterburner exit conditions for nozzle inlet
        T_nozzle_inlet = T4_ab
        P_nozzle_inlet = P4_ab
        total_fuel_flow = fuel_flow + afterburner_fuel
        total_mass_flow = corrected_air_flow + total_fuel_flow
        # Store afterburner exit temp for output
        T4 = T4_ab
        P4 = P4_ab
    else:
        # No afterburner - use turbine exit conditions
        T_nozzle_inlet = T4
        P_nozzle_inlet = P4
        total_fuel_flow = fuel_flow
        total_mass_flow = corrected_air_flow + fuel_flow
    
    # Stage 5: Nozzle
    T5, P5, W_nozzle = nozzle(T_nozzle_inlet, P_nozzle_inlet, ambient_pressure, nozzle_eff)
    
    # Calculate exhaust velocity using NOZZLE INLET conditions (before expansion)
    # The velocity formula accounts for the expansion through the nozzle
    exhaust_velocity = calculate_exhaust_velocity(T_nozzle_inlet, P_nozzle_inlet, ambient_pressure)
    
    # Calculate inlet velocity from flight conditions
    inlet_velocity = mach * np.sqrt(GAMMA_AIR * R_AIR * ambient_temp)
    
    # Calculate thrust (momentum change: F = m_dot * (V_exit - V_inlet))
    # For afterburner, the additional fuel mass and energy significantly increases thrust
    momentum_thrust = total_mass_flow * exhaust_velocity - corrected_air_flow * inlet_velocity
    
    # Pressure thrust component (for expansion nozzles)
    # When exhaust pressure > ambient, there's additional thrust
    if P5 > ambient_pressure:
        # Estimate nozzle exit area (simplified)
        nozzle_area = total_mass_flow / (ambient_density * exhaust_velocity) if exhaust_velocity > 0 else 0.01
        pressure_thrust = (P5 - ambient_pressure) * nozzle_area
    else:
        pressure_thrust = 0.0
    
    # Total thrust
    thrust = max(0, momentum_thrust + pressure_thrust)
    
    # Calculate net specific work
    net_specific_work = W_comp + W_turb  # W_comb, W_ab, and W_nozzle are zero
    
    # Calculate thermal efficiency
    LHV_FUEL = 43.1e6  # J/kg
    heat_input = total_fuel_flow * LHV_FUEL
    
    # Kinetic energy increase of air
    kinetic_energy_out = 0.5 * total_mass_flow * exhaust_velocity**2
    kinetic_energy_in = 0.5 * corrected_air_flow * inlet_velocity**2
    work_output = kinetic_energy_out - kinetic_energy_in
    
    thermal_efficiency = (work_output / heat_input) * 100 if heat_input > 0 else 0
    
    # Specific fuel consumption (including afterburner fuel)
    sfc = total_fuel_flow / thrust if thrust > 0 else float('inf')
    
    # Altitude effects on performance
    thrust_lapse = thrust / (SEA_LEVEL_DENSITY / ambient_density)**0.7  # Approximate thrust lapse
    
    return {
        'thrust': thrust,
        'efficiency': thermal_efficiency,
        'exhaust_temp': T5,
        'exhaust_velocity': exhaust_velocity,
        'net_work': net_specific_work,
        'fuel_consumption': sfc,
        'compressor_exit_temp': T2,
        'combustor_exit_temp': T3,
        'turbine_exit_temp': T4,
        'compressor_exit_pressure': P2,
        'combustor_exit_pressure': P3,
        'turbine_exit_pressure': P4,
        # New atmospheric and flight condition data
        'altitude': altitude,
        'mach_number': mach,
        'ambient_temp': ambient_temp,
        'ambient_pressure': ambient_pressure,
        'ambient_density': ambient_density,
        'inlet_temp': inlet_temp,
        'inlet_pressure': inlet_pressure,
        'ram_recovery': ram_recovery,
        'corrected_air_flow': corrected_air_flow,
        'afterburner_active': afterburner_mode,
        'afterburner_temp_limited': afterburner_temp_limited,
        'total_fuel_flow': total_fuel_flow,
        'inlet_velocity': inlet_velocity,
        'thrust_lapse': thrust_lapse
    }


if __name__ == "__main__":
    # Example usage - Enhanced with altitude, Mach, and afterburner effects
    print("Enhanced Brayton Cycle Jet Engine Simulator")
    print("=" * 50)
    
    # Test different flight conditions
    test_conditions = [
        {"name": "Sea Level Static", "altitude": 0, "mach": 0.0, "afterburner": False},
        {"name": "Cruise Flight", "altitude": 10000, "mach": 0.8, "afterburner": False},
        {"name": "High Altitude", "altitude": 15000, "mach": 0.9, "afterburner": False},
        {"name": "Supersonic w/ Afterburner", "altitude": 12000, "mach": 1.5, "afterburner": True}
    ]
    
    for condition in test_conditions:
        print(f"\n{condition['name']}:")
        print("-" * 30)
        
        results = simulate_engine(
            altitude=condition["altitude"],
            mach=condition["mach"],
            afterburner_mode=condition["afterburner"]
        )
        
        print(f"Flight Conditions:")
        print(f"  Altitude: {results['altitude']:.0f} m")
        print(f"  Mach Number: {results['mach_number']:.1f}")
        print(f"  Ambient Temp: {results['ambient_temp']:.1f} K ({results['ambient_temp']-273.15:.1f}°C)")
        print(f"  Ambient Pressure: {results['ambient_pressure']:.0f} Pa")
        print(f"  Air Density: {results['ambient_density']:.3f} kg/m³")
        print(f"  Ram Recovery: {results['ram_recovery']:.3f}")
        
        print(f"\nEngine Performance:")
        print(f"  Thrust: {results['thrust']:.1f} N")
        print(f"  Thermal Efficiency: {results['efficiency']:.2f}%")
        print(f"  Exhaust Temperature: {results['exhaust_temp']:.1f} K")
        print(f"  Exhaust Velocity: {results['exhaust_velocity']:.1f} m/s")
        print(f"  Fuel Consumption: {results['fuel_consumption']:.6f} kg/s/N")
        print(f"  Afterburner Active: {results['afterburner_active']}")
        
        if results['afterburner_active']:
            print(f"  Total Fuel Flow: {results['total_fuel_flow']:.2f} kg/s")
    
    print(f"\n" + "=" * 50)
    print("Simulation demonstrates realistic altitude and Mach number effects!")
    print("Notice how thrust decreases with altitude due to lower air density.")
    print("Afterburner provides significant thrust increase at cost of efficiency.")
