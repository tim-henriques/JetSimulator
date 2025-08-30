# Interactive Jet Engine Simulator

A real-time Brayton cycle jet engine simulator that controls a 3D engine model from Sketchfab.

## Features

🚀 **Real-time Engine Simulation**
- Accurate Brayton cycle thermodynamics
- Individual component modeling (compressor, combustor, turbine, nozzle)
- Live performance calculations

🎮 **Interactive 3D Visualization**
- Embedded Sketchfab 3D jet engine model
- Real-time model control based on simulation results
- Engine status indicators and animations

📊 **Performance Monitoring**
- Thrust, efficiency, and temperature displays
- Fuel consumption metrics
- Preset engine configurations (Idle, Cruise, Takeoff, Max Power)

## Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Test the Engine Simulation
```bash
python3 test_engine.py
```

### 3. Run the Interactive Web Interface
```bash
python3 web_interface.py
```

### 4. Open Your Browser
Navigate to: `http://localhost:5000`

## Engine Controls

- **Compressor Pressure Ratio**: 4-30:1 (affects engine power and efficiency)
- **Fuel Flow Rate**: 0.1-8 kg/s (controls thrust output)
- **Air Flow Rate**: 10-150 kg/s (determines engine size/capacity)

## Preset Configurations

| Preset | Pressure Ratio | Fuel Flow | Air Flow | Use Case |
|--------|---------------|-----------|----------|----------|
| Idle | 6:1 | 0.5 kg/s | 30 kg/s | Ground idle |
| Cruise | 12:1 | 1.5 kg/s | 50 kg/s | Normal flight |
| Takeoff | 18:1 | 3.0 kg/s | 80 kg/s | Maximum power |
| Afterburner | 25:1 | 5.0 kg/s | 100 kg/s | Military power |

## How It Works

1. **Engine Simulation**: Python calculates real Brayton cycle thermodynamics
2. **Web Interface**: Flask serves the interactive controls and 3D viewer
3. **3D Model Control**: Simulation results control the Sketchfab model behavior
4. **Real-time Updates**: All changes update instantly as you adjust parameters

## API Endpoints

- `POST /api/simulate` - Run engine simulation with parameters
- `GET /api/preset/<name>` - Get predefined engine configurations

## Model Integration

The system uses the jet engine model from [Sketchfab](https://sketchfab.com/3d-models/jet-engine-ea66c2db873d4182b116529697d18571) and controls:

- Animation speed based on thrust output
- Visual effects based on temperature
- Engine status indicators
- Performance-driven animations

## Files

- `engine.py` - Core Brayton cycle simulation
- `web_interface.py` - Flask web server
- `templates/index.html` - Interactive web interface
- `test_engine.py` - Engine testing suite

## License

Creative Commons Attribution (for the 3D model)
MIT License (for the simulation code)
