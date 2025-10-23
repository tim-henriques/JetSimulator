# 🚀 NASA-Style Flow Visualization

## Overview

The jet engine simulator now features a **NASA EngineSim-style 2D flow visualization** with animated particles showing air and gas flow through the engine. This provides an intuitive, real-time view of how the engine operates.

## Features

### 1. **Animated Flow Particles**
- Real-time particle system showing air/gas movement through each engine component
- Particles spawn at the inlet and flow through: Compressor → Combustor → Turbine → Nozzle → Exhaust
- Particle density scales with air flow rate

### 2. **Color-Coded Velocity**
Particles change color based on their velocity to show flow speed:

| Color | Velocity Range | Location |
|-------|---------------|----------|
| 🟢 **Green** | 0-200 m/s | Inlet, slow combustor flow |
| 🟡 **Yellow** | 200-400 m/s | Compressor, combustor |
| 🟠 **Orange** | 400-600 m/s | Turbine, nozzle entrance |
| 🔴 **Red** | 600-800+ m/s | Nozzle exit, exhaust |

### 3. **Component Visualization**
Each engine component is drawn with:
- **Compressor**: Converging shape with visible blades
- **Combustor**: Cylindrical chamber with fuel injectors
- **Turbine**: Diverging shape with extraction blades
- **Nozzle**: Converging-diverging nozzle for thrust

### 4. **Real-Time Data Display**
- Temperature at each station (°C)
- Pressure at each station (kPa)
- Station numbers (0-5) following standard notation
- Afterburner indication when active

### 5. **Physical Accuracy**
The visualization reflects real engine physics:
- **Velocity increases** through compressor (compression acceleration)
- **Velocity decreases** in combustor (larger cross-section)
- **Velocity increases** dramatically through turbine and nozzle
- **Turbulence effects** shown as particle spread
- **Afterburner** shows extreme velocity boost with red-hot particles

## How It Works

### Particle Lifecycle

1. **Spawn**: Particles are created at the inlet based on air flow rate
2. **Acceleration**: As particles move through components, their velocity updates:
   - Inlet: ~100 m/s (ambient air)
   - Compressor: ~200 m/s (compressed, accelerated)
   - Combustor: ~120 m/s (expanded area, slower)
   - Turbine: ~300 m/s (energy extraction, acceleration)
   - Nozzle: ~600 m/s (converging nozzle, high speed)
   - Exhaust: ~800 m/s (supersonic exit)
3. **Color Update**: Color changes based on current velocity
4. **Fade Out**: Particles gradually fade and are removed

### Velocity Calculation

Velocities are calculated based on:
- **Mass flow rate** (kg/s) from engine parameters
- **Component cross-sectional areas** (continuity equation: ṁ = ρ × V × A)
- **Thrust output** (affects nozzle exit velocity)
- **Afterburner status** (adds 30% velocity boost)

## Using the Visualization

### In the Web Interface

1. **Start the Flask server**:
   ```bash
   python web_interface.py
   ```

2. **Open browser** to `http://localhost:5000`

3. **Adjust engine parameters**:
   - **RPM**: Higher RPM = more particles, faster flow
   - **Fuel-Air Ratio**: Affects combustor and turbine velocity
   - **Air Flow**: More air = more particles
   - **Afterburner**: Dramatic red particle boost in exhaust

### In the React App

The NASA-style visualization is available as a React component:

```javascript
import EngineVisualizationNASA from './components/EngineVisualizationNASA';

<EngineVisualizationNASA 
  engineData={simulationResults}
  parameters={engineParameters}
/>
```

## Understanding the Flow

### Normal Operation
- **Green particles** at inlet (ambient air entering)
- **Yellow particles** through compressor (compressed, heated)
- **Orange particles** in combustor (fuel burning, expansion)
- **Orange-Red particles** through turbine (high energy extraction)
- **Red particles** at nozzle (maximum velocity, thrust generation)

### With Afterburner
- All exhaust particles turn **bright red**
- Velocity increases by 30-50%
- Particle density increases
- Visible "flame" effect after turbine

### At Different Power Settings

**Idle (Low RPM, Low Fuel)**
- Fewer particles
- Mostly green and yellow colors
- Slow, steady flow

**Cruise (Medium RPM, Optimal Fuel)**
- Moderate particle count
- Yellow to orange colors
- Efficient, balanced flow

**Maximum Power (High RPM, High Fuel)**
- Many particles
- Orange to red colors throughout
- Fast, energetic flow

**Afterburner (Military Power)**
- Maximum particles
- Bright red exhaust
- Extreme velocities (800+ m/s)

## Technical Details

### File Locations
- **Standalone JS**: `/static/engine_flow_animation.js` (Flask)
- **React Component**: `/frontend/src/components/EngineVisualizationNASA.js`
- **HTML Integration**: `/templates/index.html`

### Performance
- Canvas-based rendering for smooth 60 FPS animation
- Particle pooling to minimize garbage collection
- Automatic cleanup of off-screen particles
- Scales with engine parameters (more flow = more particles)

### Customization

You can adjust the visualization by modifying:

```javascript
// In engine_flow_animation.js or EngineVisualizationNASA.js

// Particle spawn rate
const spawnChance = Math.min(1, airFlow / 100); // Adjust divisor

// Velocity color mapping
const maxVel = 800; // Change maximum velocity for color scale

// Particle size
size: 2 + Math.random() * 2 // Adjust size range

// Turbulence
yOffset: (Math.random() - 0.5) * 8 // Adjust turbulence amount
```

## Comparison to NASA EngineSim

This visualization is inspired by NASA Glenn's EngineSim educational tool:

| Feature | NASA EngineSim | Our Simulator |
|---------|---------------|---------------|
| 2D Cross-Section | ✅ | ✅ |
| Component Labels | ✅ | ✅ |
| Station Numbers | ✅ | ✅ |
| Temperature Display | ✅ | ✅ |
| Pressure Display | ✅ | ✅ |
| **Animated Particles** | ❌ | ✅ |
| **Color-Coded Velocity** | ❌ | ✅ |
| **Real-Time Updates** | ✅ | ✅ |
| Afterburner | ✅ | ✅ |

## Educational Value

This visualization helps understand:

1. **Brayton Cycle**: See compression, combustion, expansion, and exhaust
2. **Velocity Changes**: Understand how velocity varies through the engine
3. **Mass Flow**: Visualize the continuous flow of air and gas
4. **Energy Conversion**: See how thermal energy becomes kinetic energy
5. **Thrust Generation**: Observe high-velocity exhaust creating thrust

## Troubleshooting

**Particles not showing?**
- Check that `engine_flow_animation.js` is loaded
- Verify the engine visualization container exists
- Check browser console for errors

**Slow performance?**
- Reduce air flow rate (fewer particles)
- Lower RPM
- Check browser hardware acceleration

**Colors look wrong?**
- Verify engine data is being passed correctly
- Check that velocities are calculated properly
- Ensure `window.currentEngineData` is updated

## Future Enhancements

Potential additions:
- [ ] Shock waves in supersonic flow
- [ ] Fuel droplet visualization in combustor
- [ ] Blade rotation animation
- [ ] Sound effects based on RPM
- [ ] 3D particle system option
- [ ] Variable geometry nozzle animation

---

**Enjoy exploring jet engine physics with this NASA-inspired visualization!** 🚀

