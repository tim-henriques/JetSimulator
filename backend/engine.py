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

from engine_reference import (
    AFTERBURNER_EXIT_TEMP_MAX_K,
    COMBUSTOR_EFFICIENCY,
    COMBUSTOR_PRESSURE_LOSS,
    COMPRESSOR_EFFICIENCY,
    CORRECTED_AIRFLOW_KG_S,
    DRY_MAX,
    NOZZLE_AREA_M2,
    NOZZLE_VELOCITY_COEFF,
    TURBINE_EFFICIENCY,
    sfc_g_per_kn_s,
    sfc_lb_per_lbf_h,
)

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
    
    # Limit to J57/J79 class afterburner exhaust (~2550°F / 1400°C)
    temp_limited = outlet_temp > AFTERBURNER_EXIT_TEMP_MAX_K
    outlet_temp = min(outlet_temp, AFTERBURNER_EXIT_TEMP_MAX_K)
    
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


def calculate_exhaust_velocity(temp: float, pressure: float, ambient_pressure: float,
                              ambient_temp: float = SEA_LEVEL_TEMP,
                              efficiency: float = NOZZLE_VELOCITY_COEFF) -> float:
    """
    Calculate exhaust velocity from nozzle inlet conditions.

    Uses isentropic expansion to ambient pressure with the effective velocity
    coefficient from NACA RM SE54D30 (reference 1, η = 0.975).
    """
    if pressure <= ambient_pressure or temp <= ambient_temp:
        return 0.0

    pressure_ratio = ambient_pressure / pressure
    velocity = np.sqrt(
        2 * CP_GAS * temp * (1 - pressure_ratio ** ((GAMMA_GAS - 1) / GAMMA_GAS))
    )
    velocity *= efficiency

    return max(0.0, velocity)


def calculate_turbine_pr_from_balance(compressor_work: float, T3: float, 
                                       mass_flow_air: float, mass_flow_gas: float,
                                       turbine_eff: float = 0.88,
                                       mechanical_eff: float = 0.99) -> Tuple[float, float]:
    """
    Calculate turbine pressure ratio needed to power the compressor.
    
    In a real turbojet, the turbine extracts exactly enough work to drive
    the compressor (plus mechanical losses). This function calculates the
    required turbine pressure ratio to achieve shaft power balance.
    
    Parameters:
    -----------
    compressor_work : float
        Compressor specific work (J/kg of air), should be positive
    T3 : float
        Turbine inlet temperature (combustor exit) (K)
    mass_flow_air : float
        Air mass flow rate (kg/s)
    mass_flow_gas : float
        Total gas mass flow rate through turbine (kg/s)
    turbine_eff : float
        Turbine isentropic efficiency (0-1)
    mechanical_eff : float
        Mechanical efficiency of shaft (0-1), default 0.99
    
    Returns:
    --------
    Tuple[float, float]
        (turbine_pressure_ratio, turbine_exit_temperature)
    """
    # Turbine must provide compressor work accounting for mass flow difference and mechanical losses
    # W_turb * m_gas * eta_mech = W_comp * m_air
    required_turbine_work = (compressor_work * mass_flow_air) / (mass_flow_gas * mechanical_eff)
    
    # Calculate required actual temperature drop across turbine
    # W_turb = Cp_gas * (T3 - T4)
    delta_T_actual = required_turbine_work / CP_GAS
    T4 = T3 - delta_T_actual
    
    # For a turbine with isentropic efficiency:
    # T4 = T3 - eta_turb * (T3 - T4_ideal)
    # Solving for T4_ideal:
    # T4_ideal = T3 - delta_T_actual / eta_turb
    T4_ideal = T3 - delta_T_actual / turbine_eff
    
    # Calculate pressure ratio from isentropic relation
    # T4_ideal / T3 = (P4/P3)^((gamma-1)/gamma)
    temp_ratio_ideal = T4_ideal / T3
    
    # Ensure temp_ratio is valid (T4_ideal must be positive and less than T3)
    if temp_ratio_ideal <= 0 or temp_ratio_ideal >= 1:
        # Fallback: turbine can't extract enough work, use minimum viable PR
        temp_ratio_ideal = 0.5  # Corresponds to PR ~0.18
        T4 = T3 * 0.7  # Approximate
    
    pr_turbine = temp_ratio_ideal ** (GAMMA_GAS / (GAMMA_GAS - 1))
    
    # Clamp to physically reasonable values
    pr_turbine = max(0.1, min(pr_turbine, 0.8))
    
    return pr_turbine, T4


def simulate_engine(compressor_pr: float = None, turbine_pr: float = None,
                   fuel_flow: float = None, air_flow: float = None,
                   altitude: float = 0.0, mach: float = 0.0, afterburner_mode: bool = False,
                   afterburner_fuel: float = None,
                   compressor_eff: float = None, combustor_eff: float = None,
                   turbine_eff: float = None, nozzle_eff: float = None) -> Dict[str, float]:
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
    # J57-P-1 baseline defaults (NASA NTRS 20090025895)
    if compressor_pr is None:
        compressor_pr = DRY_MAX["compressor_pr"]
    if air_flow is None:
        air_flow = CORRECTED_AIRFLOW_KG_S
    if fuel_flow is None:
        fuel_flow = air_flow * DRY_MAX["fuel_air_ratio"]
    if afterburner_fuel is None:
        afterburner_fuel = 0.0
    if compressor_eff is None:
        compressor_eff = COMPRESSOR_EFFICIENCY
    if combustor_eff is None:
        combustor_eff = COMBUSTOR_EFFICIENCY
    if turbine_eff is None:
        turbine_eff = TURBINE_EFFICIENCY
    if nozzle_eff is None:
        nozzle_eff = NOZZLE_VELOCITY_COEFF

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
    T3, P3, W_comb = combustor(
        T2, P2, fuel_flow, corrected_air_flow, combustor_eff, COMBUSTOR_PRESSURE_LOSS
    )
    
    # Stage 3: Turbine
    # Calculate turbine PR from shaft power balance (turbine powers compressor)
    mass_flow_gas = corrected_air_flow + fuel_flow
    
    if turbine_pr is None:
        # Calculate the required turbine PR to balance compressor work
        # W_comp is negative (work input), so we use its absolute value
        calculated_turbine_pr, _ = calculate_turbine_pr_from_balance(
            compressor_work=abs(W_comp),
            T3=T3,
            mass_flow_air=corrected_air_flow,
            mass_flow_gas=mass_flow_gas,
            turbine_eff=turbine_eff
        )
        turbine_pr = calculated_turbine_pr
    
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
    exhaust_velocity = calculate_exhaust_velocity(
        T_nozzle_inlet, P_nozzle_inlet, ambient_pressure, ambient_temp, nozzle_eff
    )
    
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
    
    # Calculate net specific work (per kg of air)
    net_specific_work = W_comp + W_turb  # W_comb, W_ab, and W_nozzle are zero
    
    # =========================================================================
    # THERMAL EFFICIENCY CALCULATION FOR JET ENGINES
    # =========================================================================
    # For jet engines, thermal efficiency is defined differently than for 
    # power-producing cycles. The useful output is the increase in kinetic 
    # energy of the exhaust, not shaft work.
    #
    # Method: Use the ideal Brayton cycle efficiency as the thermodynamic
    # efficiency, then account for component losses to get actual efficiency.
    # =========================================================================
    
    # Ideal Brayton cycle efficiency (thermodynamic limit)
    # η_ideal = 1 - (1 / r^((γ-1)/γ)) = 1 - T1/T2_ideal
    ideal_brayton_efficiency = (1 - (1 / compressor_pr ** ((GAMMA_AIR - 1) / GAMMA_AIR))) * 100
    
    # Heat added in combustor (per kg of gas)
    q_in = CP_GAS * (T3 - T2)  # J/kg
    
    # For a jet engine, thermal efficiency can be calculated as:
    # η_th = (kinetic energy increase) / (heat added)
    # This represents how efficiently the heat addition is converted to 
    # useful kinetic energy for propulsion.
    
    LHV_FUEL = 43.1e6  # J/kg (Lower heating value of jet fuel)
    heat_input_fuel = total_fuel_flow * LHV_FUEL  # Total heat from fuel (W)
    
    # Kinetic energy change (useful propulsive energy)
    kinetic_energy_out = 0.5 * total_mass_flow * exhaust_velocity**2
    kinetic_energy_in = 0.5 * corrected_air_flow * inlet_velocity**2
    delta_ke = kinetic_energy_out - kinetic_energy_in
    
    # Thermal efficiency: ratio of kinetic energy increase to heat added
    # This gives values in the 30-50% range for typical jet engines
    thermal_efficiency = (delta_ke / heat_input_fuel) * 100 if heat_input_fuel > 0 else 0
    
    # Propulsive efficiency: how efficiently KE is converted to thrust power
    # η_p = 2 / (1 + V_exit/V_inlet) for ideal case
    # For static conditions, this simplifies to thrust*V_exit relation
    if inlet_velocity > 0:
        propulsive_efficiency = (2 * inlet_velocity / (inlet_velocity + exhaust_velocity)) * 100
    else:
        # Static case: use ratio of thrust power to jet power
        # Thrust power = F * V_aircraft (zero for static)
        # For static, we report the core thermal efficiency
        propulsive_efficiency = thermal_efficiency
    
    # Overall efficiency = thermal * propulsive / 100
    overall_efficiency = (thermal_efficiency * propulsive_efficiency / 100) if inlet_velocity > 0 else thermal_efficiency
    
    # Specific fuel consumption (including afterburner fuel)
    sfc = total_fuel_flow / thrust if thrust > 0 else float('inf')

    core_fuel_air_ratio = fuel_flow / corrected_air_flow if corrected_air_flow > 0 else 0.0
    total_fuel_air_ratio = total_fuel_flow / corrected_air_flow if corrected_air_flow > 0 else 0.0
    
    # Altitude effects on performance
    thrust_lapse = thrust / (SEA_LEVEL_DENSITY / ambient_density)**0.7  # Approximate thrust lapse
    
    return {
        'thrust': thrust,
        'efficiency': thermal_efficiency,
        'sfc_lb_per_lbf_h': sfc_lb_per_lbf_h(sfc) if thrust > 0 else float('inf'),
        'sfc_g_per_kn_s': sfc_g_per_kn_s(sfc) if thrust > 0 else float('inf'),
        'core_fuel_air_ratio': core_fuel_air_ratio,
        'total_fuel_air_ratio': total_fuel_air_ratio,
        'egt_k': T4,
        'egt_c': T4 - 273.15,
        'ideal_efficiency': ideal_brayton_efficiency,
        'propulsive_efficiency': propulsive_efficiency,
        'overall_efficiency': overall_efficiency,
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
        'turbine_pressure_ratio': turbine_pr,
        # Atmospheric and flight condition data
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
        'thrust_lapse': thrust_lapse,
        'heat_input': q_in,
        'compressor_pressure_ratio': compressor_pr,
        'nozzle_area_m2': NOZZLE_AREA_M2,
        'nozzle_diameter': 2 * np.sqrt(NOZZLE_AREA_M2 / np.pi),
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
