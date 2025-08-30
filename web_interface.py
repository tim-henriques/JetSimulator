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
        
        # Extract parameters from request
        compressor_pr = data.get('compressor_pr', 12.0)
        fuel_flow = data.get('fuel_flow', 1.5)
        air_flow = data.get('air_flow', 50.0)
        
        # New enhanced parameters
        altitude = data.get('altitude', 0.0)
        mach = data.get('mach', 0.0)
        afterburner_mode = data.get('afterburner_mode', False)
        afterburner_fuel = data.get('afterburner_fuel', 2.0)
        
        # Run enhanced simulation
        results = simulate_engine(
            compressor_pr=compressor_pr,
            fuel_flow=fuel_flow,
            air_flow=air_flow,
            altitude=altitude,
            mach=mach,
            afterburner_mode=afterburner_mode,
            afterburner_fuel=afterburner_fuel
        )
        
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
            'compressor_pr': 6.0,
            'fuel_flow': 0.5,
            'air_flow': 30.0,
            'altitude': 0.0,
            'mach': 0.0,
            'afterburner_mode': False,
            'afterburner_fuel': 1.0
        },
        'cruise': {
            'compressor_pr': 12.0,
            'fuel_flow': 1.5,
            'air_flow': 50.0,
            'altitude': 11000.0,
            'mach': 0.8,
            'afterburner_mode': False,
            'afterburner_fuel': 2.0
        },
        'takeoff': {
            'compressor_pr': 18.0,
            'fuel_flow': 3.0,
            'air_flow': 80.0,
            'altitude': 0.0,
            'mach': 0.2,
            'afterburner_mode': False,
            'afterburner_fuel': 2.5
        },
        'afterburner': {
            'compressor_pr': 25.0,
            'fuel_flow': 4.0,
            'air_flow': 100.0,
            'altitude': 10000.0,
            'mach': 1.5,
            'afterburner_mode': True,
            'afterburner_fuel': 3.0
        },
        'supercruise': {
            'compressor_pr': 20.0,
            'fuel_flow': 2.0,
            'air_flow': 70.0,
            'altitude': 15000.0,
            'mach': 1.2,
            'afterburner_mode': False,
            'afterburner_fuel': 2.0
        },
        'combat': {
            'compressor_pr': 28.0,
            'fuel_flow': 4.5,
            'air_flow': 120.0,
            'altitude': 8000.0,
            'mach': 1.8,
            'afterburner_mode': True,
            'afterburner_fuel': 4.0
        }
    }
    
    if preset_name in presets:
        return jsonify(presets[preset_name])
    else:
        return jsonify({'error': 'Preset not found'}), 404

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
