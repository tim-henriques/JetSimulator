# JetSim 3D Engine Model Setup

## Overview
Your JetSim project now includes a custom react-three-fiber 3D jet engine model that replaces any static Sketchfab embeds with real-time animated visualizations.

## Features Implemented

### ✅ Animated Fan Rotation
- Front and rear fans rotate based on RPM values from the API
- Realistic fan blade geometry with metallic materials
- Smooth animation synchronized with engine parameters

### ✅ Dynamic Exhaust Effects
- Exhaust color changes based on temperature:
  - **Blue** (cool): < 900°C
  - **Yellow**: 900-1200°C
  - **Orange**: 1200-1500°C
  - **Red**: 1500-1800°C
  - **Bright Red**: > 1800°C
- Emissive glow intensity scales with temperature

### ✅ Particle System
- Thrust-based particle effects streaming from exhaust
- Particle count scales with thrust output (20-100 particles)
- Color matches exhaust temperature
- Additive blending for realistic glow effect

### ✅ Real-time API Integration
- All animations update in real-time from engine simulation
- RPM drives fan rotation speed
- Thrust affects particle density and movement
- Temperature controls exhaust color and glow
- Performance indicators display live data

## Installation Requirements

Before running the 3D model, you need to install Node.js and the required dependencies:

### 1. Install Node.js
Visit [nodejs.org](https://nodejs.org) and install the latest LTS version.

### 2. Install Dependencies
```bash
cd JetSim/frontend
npm install
```

The following packages have been added to package.json:
- `@react-three/fiber`: React renderer for three.js
- `@react-three/drei`: Useful helpers for react-three-fiber
- `three`: Core 3D graphics library

### 3. Run the Application
```bash
# Start the backend
cd JetSim
python start_backend.py

# Start the frontend (in a new terminal)
cd JetSim/frontend
npm start
```

## 3D Model Components

### JetEngine3D.js
Main component containing:
- **JetEngineModel**: Core engine geometry (intake, compressor, combustor, turbine, exhaust)
- **FanBlades**: Animated fan components with realistic blade shapes
- **ExhaustParticles**: Dynamic particle system for thrust visualization
- **PerformanceIndicators**: Floating text showing real-time metrics

### Features
- **Interactive Camera**: Orbit controls for 360° viewing
- **Realistic Materials**: Metallic surfaces with proper lighting
- **Space Environment**: Starfield background for immersion
- **Responsive Design**: Adapts to different screen sizes

## API Data Mapping

The 3D model responds to these API outputs:

| API Field | 3D Effect |
|-----------|-----------|
| `rpm` | Fan rotation speed |
| `thrust` | Particle density and speed |
| `exhaust_temperature` | Exhaust color and glow intensity |
| `efficiency` | Displayed in floating indicators |

## Browser Compatibility

The 3D model requires WebGL support and works best on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Performance Notes

- Particle count automatically scales with thrust (20-100 particles)
- Frame rate optimized for 60fps on modern devices
- Automatic LOD (Level of Detail) based on camera distance
- Memory efficient with geometry instancing

## Customization

You can easily modify:
- **Engine geometry**: Edit the cylindrical sections in `JetEngineModel`
- **Particle effects**: Adjust count, speed, and colors in `ExhaustParticles`
- **Materials**: Change metalness, roughness, and colors
- **Camera position**: Modify initial viewpoint in the Canvas component

Your JetSim project now features a fully interactive 3D jet engine that visualizes all your simulation data in real-time! 🚀
