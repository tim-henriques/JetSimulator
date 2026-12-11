"""
Jet Exhaust Plume Model
=======================

Semi-analytical model for jet exhaust visualization.
Based on compressible jet theory and experimental correlations.

This produces realistic-looking jet plume visualizations showing:
- Potential core region
- Shock cell structure (for supersonic jets)
- Mixing/shear layers
- Temperature and velocity decay
"""

import numpy as np
from typing import Dict

# Gas properties
GAMMA = 1.33  # Specific heat ratio for combustion gases
R_GAS = 287.0  # J/kg·K


def calculate_jet_plume(engine_data: Dict, nx: int = 200, ny: int = 80) -> Dict:
    """
    Calculate jet exhaust plume properties using analytical/empirical models.
    
    Based on:
    - Potential core theory for jet decay
    - Shock cell spacing for underexpanded/overexpanded jets
    - Gaussian velocity profiles in the developed region
    
    Parameters:
    -----------
    engine_data : Dict
        Engine simulation results
    nx, ny : int
        Grid resolution
        
    Returns:
    --------
    Dict with flow field data for visualization
    """
    # Extract engine conditions (use simulation outputs directly)
    T_exit = engine_data.get('exhaust_temp', engine_data.get('turbine_exit_temp', 900))
    P_exit = engine_data.get('turbine_exit_pressure', 300000)
    P_amb = engine_data.get('ambient_pressure', 101325)
    V_exit = engine_data.get('exhaust_velocity', 500)
    T_amb = engine_data.get('ambient_temp', 288)
    afterburner = engine_data.get('afterburner_active', False)
    
    # Nozzle diameter from J57-P-1 fixed-area nozzle (2.58 ft² ≈ 0.48 m dia)
    D_exit = engine_data.get('nozzle_diameter', 0.48)

    a_exit = np.sqrt(GAMMA * R_GAS * T_exit)
    M_exit = V_exit / a_exit if a_exit > 0 else 0.0

    NPR = P_exit / P_amb
    critical_NPR = ((GAMMA + 1) / 2) ** (GAMMA / (GAMMA - 1))

    is_supersonic = M_exit > 1.0
    is_underexpanded = NPR > critical_NPR
    is_overexpanded = NPR < 1.0 and M_exit > 1.0

    L_domain = 15 * D_exit  # 15 diameters downstream
    H_domain = 4 * D_exit   # 4 diameters total height
    
    dx = L_domain / (nx - 1)
    dy = H_domain / (ny - 1)
    
    # Create coordinate grids
    x = np.linspace(0, L_domain, nx)
    y = np.linspace(-H_domain/2, H_domain/2, ny)
    X, Y = np.meshgrid(x, y)
    
    # Initialize fields
    mach = np.zeros((ny, nx))
    temperature = np.ones((ny, nx)) * T_amb
    pressure = np.ones((ny, nx)) * P_amb
    velocity_x = np.zeros((ny, nx))
    velocity_y = np.zeros((ny, nx))
    
    # ==========================================
    # JET PLUME MODEL
    # ==========================================
    
    # Potential core length (where centerline velocity stays ~constant)
    # Empirical: L_core ~ 4-6 diameters for subsonic, shorter for supersonic
    if is_supersonic:
        L_core = 4.0 * D_exit * (1 + 0.5 * (M_exit - 1))
    else:
        L_core = 5.5 * D_exit
    
    # Shock cell spacing for supersonic jets (Pack's formula)
    if is_supersonic and (is_underexpanded or is_overexpanded):
        # Fully expanded Mach number
        M_j = np.sqrt(2 / (GAMMA - 1) * (NPR ** ((GAMMA - 1) / GAMMA) - 1))
        M_j = max(M_j, M_exit)
        
        # Shock cell wavelength
        L_shock = 1.3 * D_exit * np.sqrt(M_j**2 - 1)
        n_shocks = int(L_domain / L_shock) + 1
    else:
        L_shock = L_domain  # No shock cells
        n_shocks = 0
        M_j = M_exit
    
    # Jet spreading rate (empirical)
    # Subsonic jets spread faster than supersonic
    if is_supersonic:
        spread_rate = 0.07 + 0.02 * (M_exit - 1)
    else:
        spread_rate = 0.1
    
    # Calculate flow field
    for i in range(nx):
        xi = x[i]  # Downstream distance
        
        # Jet half-width at this x location
        if xi < D_exit * 0.5:
            # Inside nozzle region
            R_jet = D_exit / 2
        else:
            # Spreading jet
            R_jet = D_exit / 2 + spread_rate * (xi - D_exit * 0.5)
        
        # Centerline velocity decay
        if xi < L_core:
            # Potential core - velocity stays high
            U_centerline = V_exit
            T_centerline = T_exit
        else:
            # Self-similar decay region
            decay = L_core / max(xi, L_core)
            U_centerline = V_exit * decay ** 0.5
            # Temperature also decays toward ambient
            T_centerline = T_amb + (T_exit - T_amb) * decay ** 0.8
        
        # Add shock cell oscillations for supersonic jets
        shock_amplitude = 0
        if is_supersonic and n_shocks > 0 and xi < L_core * 1.5:
            # Damped oscillation
            damping = np.exp(-xi / (L_core * 0.8))
            shock_amplitude = 0.15 * np.sin(2 * np.pi * xi / L_shock) * damping
        
        for j in range(ny):
            yj = y[j]  # Radial distance from centerline
            r = abs(yj)
            
            # Gaussian velocity profile (good approximation for jets)
            if R_jet > 0:
                eta = r / R_jet  # Normalized radial coordinate
                
                if eta < 1.5:  # Inside the jet
                    # Gaussian profile with shock modulation
                    U_local = U_centerline * np.exp(-0.693 * eta**2)
                    U_local *= (1 + shock_amplitude * np.cos(2 * np.pi * eta))
                    
                    # Temperature profile (similar shape)
                    T_local = T_amb + (T_centerline - T_amb) * np.exp(-0.5 * eta**2)
                    
                    # Mach number
                    a_local = np.sqrt(GAMMA * R_GAS * T_local)
                    M_local = U_local / a_local
                    
                    # Small radial velocity component (entrainment)
                    V_local = -0.02 * U_local * eta * np.sign(yj)
                else:
                    # Outside jet - ambient conditions
                    U_local = 0
                    V_local = 0
                    T_local = T_amb
                    M_local = 0
            else:
                U_local = 0
                V_local = 0
                T_local = T_amb
                M_local = 0
            
            mach[j, i] = max(M_local, 0)
            temperature[j, i] = T_local
            velocity_x[j, i] = U_local
            velocity_y[j, i] = V_local
            
            # Pressure (isentropic relation in the jet)
            if M_local > 0.01:
                pressure[j, i] = P_amb * (1 + 0.5 * (GAMMA - 1) * M_local**2) ** (GAMMA / (GAMMA - 1))
            else:
                pressure[j, i] = P_amb
    
    # ==========================================
    # ADD SHOCK DIAMOND STRUCTURE
    # ==========================================
    if is_supersonic and n_shocks > 0:
        for k in range(min(n_shocks, 5)):  # Up to 5 shock cells
            x_shock = (k + 0.5) * L_shock
            i_shock = int(x_shock / dx)
            
            if i_shock < nx:
                # Shock diamond shape - X pattern
                diamond_width = int(D_exit / dy * 0.8)
                center_j = ny // 2
                
                # Intensity decreases with each shock
                intensity = 0.3 * np.exp(-k * 0.4)
                
                for dj in range(-diamond_width, diamond_width + 1):
                    j_idx = center_j + dj
                    if 0 <= j_idx < ny:
                        # Diamond pattern width decreases at edges
                        di_range = int(diamond_width * (1 - abs(dj) / diamond_width))
                        for di in range(-di_range, di_range + 1):
                            i_idx = i_shock + di
                            if 0 <= i_idx < nx:
                                # Boost Mach number at shock locations
                                mach[j_idx, i_idx] *= (1 + intensity)
                                temperature[j_idx, i_idx] *= (1 + intensity * 0.3)
    
    return {
        'mach': mach.tolist(),
        'temperature': temperature.tolist(),
        'pressure': pressure.tolist(),
        'velocity_x': velocity_x.tolist(),
        'velocity_y': velocity_y.tolist(),
        'nx': nx,
        'ny': ny,
        'Lx': L_domain,
        'Ly': H_domain,
        # Metadata for display
        'exit_mach': float(M_exit),
        'is_supersonic': bool(is_supersonic),
        'is_underexpanded': bool(is_underexpanded),
        'n_shock_cells': int(n_shocks) if is_supersonic else 0,
        'potential_core_length': float(L_core),
        'nozzle_diameter': float(D_exit),
        'exit_temp': float(T_exit),
        'exit_velocity': float(V_exit),
        'afterburner_active': afterburner
    }


def run_cfd_simulation(engine_data: Dict) -> Dict:
    """
    Run jet plume simulation based on current engine state.
    
    Parameters:
    -----------
    engine_data : Dict
        Engine simulation results
        
    Returns:
    --------
    Dict with flow field data
    """
    return calculate_jet_plume(engine_data, nx=180, ny=70)


if __name__ == "__main__":
    # Test the model
    print("Testing Jet Plume Model...")
    
    # Subsonic test
    test_subsonic = {
        'turbine_exit_temp': 800,
        'turbine_exit_pressure': 200000,
        'ambient_pressure': 101325,
        'exhaust_velocity': 400,
        'ambient_temp': 288,
        'afterburner_active': False
    }
    
    result = run_cfd_simulation(test_subsonic)
    print(f"\nSubsonic jet:")
    print(f"  Exit Mach: {result['exit_mach']:.2f}")
    print(f"  Supersonic: {result['is_supersonic']}")
    print(f"  Max Mach in field: {np.max(result['mach']):.2f}")
    
    # Supersonic test with afterburner
    test_supersonic = {
        'turbine_exit_temp': 1200,
        'turbine_exit_pressure': 400000,
        'ambient_pressure': 101325,
        'exhaust_velocity': 700,
        'ambient_temp': 288,
        'afterburner_active': True
    }
    
    result = run_cfd_simulation(test_supersonic)
    print(f"\nSupersonic jet (afterburner):")
    print(f"  Exit Mach: {result['exit_mach']:.2f}")
    print(f"  Supersonic: {result['is_supersonic']}")
    print(f"  Underexpanded: {result['is_underexpanded']}")
    print(f"  Shock cells: {result['n_shock_cells']}")
    print(f"  Max Mach in field: {np.max(result['mach']):.2f}")
    
    print("\nJet plume model test complete!")
