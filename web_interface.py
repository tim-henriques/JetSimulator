"""
Web Interface for Jet Engine Simulator
======================================

A Flask web application that provides a real-time interface to control
the 3D jet engine model using the Brayton cycle simulation results.
"""

from flask import Flask, render_template, request, jsonify
from engine import simulate_engine
import json

app = Flask(__name__)

@app.route('/')
def index():
    """Main page with 3D engine model and controls."""
    return render_template('index.html')

@app.route('/api/simulate', methods=['POST'])
def simulate():
    """API endpoint to run engine simulation with given parameters."""
    try:
        data = request.json
        
        # Extract all possible parameters from request
        # Basic parameters
        rpm = data.get('rpm', 8000)
        fuel_air_ratio = data.get('fuel_air_ratio', 0.03)
        
        # Advanced engine parameters
        compressor_pr = data.get('compressor_pr', 12.0)
        fuel_flow = data.get('fuel_flow', 1.5)
        air_flow = data.get('air_flow', 50.0)
        compressor_eff = data.get('compressor_eff', 0.85)
        turbine_eff = data.get('turbine_eff', 0.88)
        nozzle_eff = data.get('nozzle_eff', 0.95)
        combustor_eff = data.get('combustor_eff', 0.98)
        
        # Flight condition parameters
        altitude = data.get('altitude', 0.0)
        windspeed = data.get('windspeed', 0.0)
        mach = data.get('mach', 0.0)
        
        # Afterburner parameters
        afterburner_mode = data.get('afterburner_mode', False)
        afterburner_fuel = data.get('afterburner_fuel', 2.0)
        
        # Debug: Log afterburner state
        if afterburner_mode:
            print(f"🔥 AFTERBURNER ON: fuel={afterburner_fuel} kg/s")
        
        # Don't override advanced parameters - they take precedence
        # The frontend sends all parameters, so we just use what's provided
        
        # Use windspeed if mach not provided
        if windspeed > 0 and mach == 0:
            # Approximate Mach number from windspeed (assuming sea level)
            mach = windspeed / 343  # Speed of sound at sea level
        
        # Run enhanced simulation
        results = simulate_engine(
            compressor_pr=compressor_pr,
            fuel_flow=fuel_flow,
            air_flow=air_flow,
            altitude=altitude,
            mach=mach,
            afterburner_mode=afterburner_mode,
            afterburner_fuel=afterburner_fuel,
            compressor_eff=compressor_eff,
            turbine_eff=turbine_eff,
            nozzle_eff=nozzle_eff,
            combustor_eff=combustor_eff
        )
        
        # Add input parameters to results for visualization
        results['compressor_pr'] = compressor_pr
        results['fuel_flow'] = fuel_flow
        results['air_flow'] = air_flow
        results['air_mass_flow'] = air_flow  # Alias for visualization
        results['rpm'] = rpm  # Estimated RPM from compressor PR
        results['fuel_air_ratio'] = fuel_air_ratio  # For combustor visualization
        results['afterburner_fuel'] = afterburner_fuel  # For afterburner visualization
        
        # Enhanced normalized values for 3D model control
        max_thrust = 80000.0 if afterburner_mode else 50000.0
        results['normalized'] = {
            'thrust_factor': min(results['thrust'] / max_thrust, 1.0),
            'temp_factor': min((results['exhaust_temp'] - 800) / 1200.0, 1.0),  # 800-2000K range
            'rpm_factor': min(compressor_pr / 30.0, 1.0),  # Updated for higher pressure ratios
            'efficiency_color': max(0, results['efficiency'] / 100.0),
            'afterburner_glow': 1.0 if afterburner_mode else 0.0,
            'altitude_factor': min(altitude / 20000.0, 1.0),  # Altitude effects
            'mach_factor': min(mach / 3.0, 1.0),  # Mach number effects
            'ram_recovery': results.get('ram_recovery', 1.0)
        }
        
        return jsonify(results)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/preset/<preset_name>')
def get_preset(preset_name):
    """Get predefined engine configurations."""
    presets = {
        'idle': {
            'rpm': 2000,
            'fuel_air_ratio': 0.015,
            'compressor_pr': 6.0,
            'fuel_flow': 0.5,
            'air_flow': 30.0,
            'altitude': 0.0,
            'windspeed': 0.0,
            'mach': 0.0,
            'afterburner_mode': False,
            'afterburner_fuel': 1.0
        },
        'cruise': {
            'rpm': 8000,
            'fuel_air_ratio': 0.030,
            'compressor_pr': 12.0,
            'fuel_flow': 1.5,
            'air_flow': 50.0,
            'altitude': 11000.0,
            'windspeed': 250.0,
            'mach': 0.8,
            'afterburner_mode': False,
            'afterburner_fuel': 2.0
        },
        'takeoff': {
            'rpm': 12000,
            'fuel_air_ratio': 0.050,
            'compressor_pr': 18.0,
            'fuel_flow': 3.0,
            'air_flow': 80.0,
            'altitude': 0.0,
            'windspeed': 80.0,
            'mach': 0.2,
            'afterburner_mode': False,
            'afterburner_fuel': 2.5
        },
        'afterburner': {
            'rpm': 14000,
            'fuel_air_ratio': 0.065,
            'compressor_pr': 25.0,
            'fuel_flow': 4.0,
            'air_flow': 100.0,
            'altitude': 0.0,
            'windspeed': 0.0,
            'mach': 0.0,
            'afterburner_mode': True,
            'afterburner_fuel': 3.0
        },
        'supercruise': {
            'rpm': 11000,
            'fuel_air_ratio': 0.040,
            'compressor_pr': 20.0,
            'fuel_flow': 2.0,
            'air_flow': 70.0,
            'altitude': 15000.0,
            'windspeed': 400.0,
            'mach': 1.2,
            'afterburner_mode': False,
            'afterburner_fuel': 2.0
        },
        'combat': {
            'rpm': 15000,
            'fuel_air_ratio': 0.075,
            'compressor_pr': 28.0,
            'fuel_flow': 4.5,
            'air_flow': 120.0,
            'altitude': 0.0,
            'windspeed': 0.0,
            'mach': 0.0,
            'afterburner_mode': True,
            'afterburner_fuel': 4.0
        },
        'military': {
            'rpm': 13500,
            'fuel_air_ratio': 0.060,
            'compressor_pr': 22.0,
            'fuel_flow': 3.5,
            'air_flow': 90.0,
            'altitude': 5000.0,
            'windspeed': 350.0,
            'mach': 1.0,
            'afterburner_mode': True,
            'afterburner_fuel': 3.5
        },
        'economy': {
            'rpm': 6000,
            'fuel_air_ratio': 0.025,
            'compressor_pr': 10.0,
            'fuel_flow': 1.0,
            'air_flow': 40.0,
            'altitude': 12000.0,
            'windspeed': 200.0,
            'mach': 0.6,
            'afterburner_mode': False,
            'afterburner_fuel': 1.5
        },
        'test': {
            'rpm': 5000,
            'fuel_air_ratio': 0.020,
            'compressor_pr': 8.0,
            'fuel_flow': 0.8,
            'air_flow': 35.0,
            'altitude': 0.0,
            'windspeed': 0.0,
            'mach': 0.0,
            'afterburner_mode': False,
            'afterburner_fuel': 1.0
        }
    }
    
    if preset_name in presets:
        return jsonify(presets[preset_name])
    else:
        return jsonify({'error': 'Preset not found'}), 404

if __name__ == '__main__':
    print("🚀 Starting Jet Engine Simulator Web Interface...")
    print("📡 Server will be available at: http://localhost:5001")
    print("🎮 Use the controls to adjust engine parameters in real-time!")
    print("=" * 60)
    app.run(debug=True, host='0.0.0.0', port=5001)
