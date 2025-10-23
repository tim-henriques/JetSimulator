/**
 * NASA-Style Engine Visualization with Animated Flow Particles
 * =============================================================
 * 
 * 2D cross-section visualization showing:
 * - Animated air/gas flow particles through engine
 * - Color-coded velocity (green = slow, yellow = medium, red = fast)
 * - Component temperatures and pressures
 * - Real-time flow dynamics
 */

import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';

const VisualizationContainer = styled.div`
  background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  padding: 20px;
  height: 500px;
  position: relative;
  overflow: hidden;
`;

const Canvas = styled.canvas`
  width: 100%;
  height: 100%;
  image-rendering: crisp-edges;
`;

const Legend = styled.div`
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(0, 0, 0, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  padding: 12px;
  color: white;
  font-size: 11px;
  backdrop-filter: blur(10px);
`;

const LegendTitle = styled.div`
  font-weight: 600;
  margin-bottom: 8px;
  color: #00d4ff;
  font-size: 12px;
`;

const LegendItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
`;

const LegendColor = styled.div`
  width: 20px;
  height: 12px;
  background: ${props => props.color};
  border-radius: 2px;
  border: 1px solid rgba(255, 255, 255, 0.3);
`;

const Title = styled.div`
  position: absolute;
  top: 20px;
  left: 20px;
  color: #00d4ff;
  font-size: 16px;
  font-weight: 600;
  text-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
`;

// Particle class for flow visualization
class FlowParticle {
  constructor(x, y, stationStart, stationEnd, velocity, temperature) {
    this.x = x;
    this.y = y;
    this.stationStart = stationStart;
    this.stationEnd = stationEnd;
    this.velocity = velocity; // m/s
    this.temperature = temperature; // K
    this.life = 1.0;
    this.size = 2 + Math.random() * 2;
    this.yOffset = (Math.random() - 0.5) * 30; // Random vertical spread
  }

  update(deltaTime, engineData) {
    // Move particle based on velocity
    const speed = this.velocity / 100; // Scale for visualization
    this.x += speed * deltaTime * 60;
    
    // Fade out over time
    this.life -= deltaTime * 0.3;
    
    return this.life > 0 && this.x < 1000;
  }

  getColor() {
    // Color based on velocity: green (slow) -> yellow (medium) -> red (fast)
    const maxVelocity = 800; // m/s
    const normalized = Math.min(1, this.velocity / maxVelocity);
    
    if (normalized < 0.33) {
      // Green to Yellow
      const t = normalized / 0.33;
      return `rgba(${Math.round(0 + 255 * t)}, 255, 0, ${this.life})`;
    } else if (normalized < 0.66) {
      // Yellow to Orange
      const t = (normalized - 0.33) / 0.33;
      return `rgba(255, ${Math.round(255 - 100 * t)}, 0, ${this.life})`;
    } else {
      // Orange to Red
      const t = (normalized - 0.66) / 0.34;
      return `rgba(255, ${Math.round(155 - 155 * t)}, 0, ${this.life})`;
    }
  }
}

const EngineVisualizationNASA = ({ engineData, parameters }) => {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const animationRef = useRef(null);
  const lastTimeRef = useRef(Date.now());

  // Default engine data
  const defaultData = {
    ambient_temp: 288,
    inlet_temp: 288,
    compressor_exit_temp: 600,
    combustor_exit_temp: 1400,
    turbine_exit_temp: 900,
    exhaust_temp: 600,
    corrected_air_flow: 50,
    total_fuel_flow: 1.5,
    afterburner_active: false,
    thrust: 40000,
    compressor_exit_pressure: 1200000,
    combustor_exit_pressure: 1140000,
    turbine_exit_pressure: 300000
  };

  const data = { ...defaultData, ...engineData };

  // Engine component definitions with positions
  const components = {
    inlet: { x: 50, y: 200, width: 100, height: 80, label: 'INTAKE', station: 0 },
    compressor: { x: 170, y: 180, width: 120, height: 120, label: 'COMPRESSOR', station: 2 },
    combustor: { x: 310, y: 170, width: 100, height: 140, label: 'COMBUSTOR', station: 3 },
    turbine: { x: 430, y: 180, width: 120, height: 120, label: 'TURBINE', station: 4 },
    nozzle: { x: 570, y: 200, width: 120, height: 80, label: 'NOZZLE', station: 5 }
  };

  // Calculate velocities at each station based on mass flow and area
  const calculateVelocities = () => {
    const airFlow = data.corrected_air_flow || 50;
    const fuelFlow = data.total_fuel_flow || 1.5;
    const totalFlow = airFlow + fuelFlow;

    // Rough velocity estimates based on continuity equation and typical areas
    return {
      inlet: 100 + (airFlow / 50) * 50, // 100-150 m/s
      compressor: 150 + (airFlow / 50) * 100, // 150-250 m/s
      combustor: 80 + (totalFlow / 50) * 40, // 80-120 m/s (larger area)
      turbine: 200 + (totalFlow / 50) * 150, // 200-350 m/s
      nozzle: 400 + (data.thrust / 50000) * 400 // 400-800 m/s (highest velocity)
    };
  };

  // Get temperature at each station
  const getStationData = () => {
    return {
      inlet: { temp: data.inlet_temp, pressure: 101325 },
      compressor: { temp: data.compressor_exit_temp, pressure: data.compressor_exit_pressure },
      combustor: { temp: data.combustor_exit_temp, pressure: data.combustor_exit_pressure },
      turbine: { temp: data.turbine_exit_temp, pressure: data.turbine_exit_pressure },
      nozzle: { temp: data.exhaust_temp, pressure: 101325 }
    };
  };

  // Draw engine components
  const drawComponents = (ctx, width, height) => {
    const stationData = getStationData();

    Object.entries(components).forEach(([key, comp]) => {
      const station = stationData[key];
      const temp = station.temp;
      
      // Draw component shape (simplified engine cross-section)
      ctx.save();
      
      // Component outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 2;
      
      // Different shapes for different components
      if (key === 'compressor') {
        // Compressor - converging shape with blades
        ctx.beginPath();
        ctx.moveTo(comp.x, comp.y + comp.height * 0.3);
        ctx.lineTo(comp.x + comp.width * 0.3, comp.y);
        ctx.lineTo(comp.x + comp.width, comp.y);
        ctx.lineTo(comp.x + comp.width, comp.y + comp.height);
        ctx.lineTo(comp.x + comp.width * 0.3, comp.y + comp.height);
        ctx.closePath();
        ctx.stroke();
        
        // Draw compressor blades
        for (let i = 0; i < 5; i++) {
          const bladeX = comp.x + 20 + i * 20;
          ctx.beginPath();
          ctx.moveTo(bladeX, comp.y + 20);
          ctx.lineTo(bladeX + 10, comp.y + comp.height - 20);
          ctx.strokeStyle = 'rgba(100, 200, 255, 0.5)';
          ctx.stroke();
        }
      } else if (key === 'combustor') {
        // Combustor - cylindrical
        ctx.strokeRect(comp.x, comp.y, comp.width, comp.height);
        
        // Fuel injectors
        ctx.strokeStyle = 'rgba(255, 200, 0, 0.7)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const injectorY = comp.y + 30 + i * 40;
          ctx.beginPath();
          ctx.moveTo(comp.x, injectorY);
          ctx.lineTo(comp.x + 20, injectorY);
          ctx.stroke();
        }
      } else if (key === 'turbine') {
        // Turbine - diverging shape with blades
        ctx.beginPath();
        ctx.moveTo(comp.x, comp.y);
        ctx.lineTo(comp.x + comp.width * 0.7, comp.y);
        ctx.lineTo(comp.x + comp.width, comp.y + comp.height * 0.3);
        ctx.lineTo(comp.x + comp.width, comp.y + comp.height * 0.7);
        ctx.lineTo(comp.x + comp.width * 0.7, comp.y + comp.height);
        ctx.lineTo(comp.x, comp.y + comp.height);
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.stroke();
        
        // Draw turbine blades
        for (let i = 0; i < 5; i++) {
          const bladeX = comp.x + 20 + i * 20;
          ctx.beginPath();
          ctx.moveTo(bladeX, comp.y + 20);
          ctx.lineTo(bladeX - 10, comp.y + comp.height - 20);
          ctx.strokeStyle = 'rgba(255, 150, 100, 0.5)';
          ctx.stroke();
        }
      } else if (key === 'nozzle') {
        // Nozzle - converging-diverging
        ctx.beginPath();
        ctx.moveTo(comp.x, comp.y);
        ctx.lineTo(comp.x + comp.width * 0.4, comp.y + comp.height * 0.3);
        ctx.lineTo(comp.x + comp.width, comp.y + comp.height * 0.1);
        ctx.lineTo(comp.x + comp.width, comp.y + comp.height * 0.9);
        ctx.lineTo(comp.x + comp.width * 0.4, comp.y + comp.height * 0.7);
        ctx.lineTo(comp.x, comp.y + comp.height);
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.stroke();
      } else {
        // Inlet - simple diverging duct
        ctx.beginPath();
        ctx.moveTo(comp.x, comp.y + comp.height * 0.3);
        ctx.lineTo(comp.x + comp.width, comp.y);
        ctx.lineTo(comp.x + comp.width, comp.y + comp.height);
        ctx.lineTo(comp.x, comp.y + comp.height * 0.7);
        ctx.closePath();
        ctx.stroke();
      }
      
      // Component label
      ctx.fillStyle = '#00d4ff';
      ctx.font = 'bold 11px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(comp.label, comp.x + comp.width / 2, comp.y - 10);
      
      // Station number
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '10px Arial';
      ctx.fillText(`Station ${comp.station}`, comp.x + comp.width / 2, comp.y + comp.height + 15);
      
      // Temperature display
      ctx.fillStyle = '#ffaa00';
      ctx.font = 'bold 12px Arial';
      ctx.fillText(`${Math.round(temp - 273.15)}°C`, comp.x + comp.width / 2, comp.y + comp.height / 2);
      
      // Pressure display (smaller)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '9px Arial';
      ctx.fillText(`${(station.pressure / 1000).toFixed(0)} kPa`, comp.x + comp.width / 2, comp.y + comp.height / 2 + 15);
      
      ctx.restore();
    });

    // Draw centerline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  // Spawn new particles
  const spawnParticles = () => {
    const velocities = calculateVelocities();
    const stationData = getStationData();
    const airFlow = data.corrected_air_flow || 50;
    
    // Spawn rate based on air flow
    const spawnRate = Math.floor(airFlow / 10);
    
    for (let i = 0; i < spawnRate; i++) {
      // Inlet particles
      if (Math.random() < 0.3) {
        particlesRef.current.push(
          new FlowParticle(
            30,
            240 + (Math.random() - 0.5) * 40,
            'inlet',
            'compressor',
            velocities.inlet,
            stationData.inlet.temp
          )
        );
      }
    }
  };

  // Update and draw particles
  const updateParticles = (ctx, deltaTime) => {
    const velocities = calculateVelocities();
    const stationData = getStationData();

    // Update existing particles
    particlesRef.current = particlesRef.current.filter(particle => {
      const alive = particle.update(deltaTime, data);
      
      // Update particle properties as it moves through stations
      if (particle.x > components.compressor.x && particle.stationStart === 'inlet') {
        particle.velocity = velocities.compressor;
        particle.temperature = stationData.compressor.temp;
        particle.stationStart = 'compressor';
      } else if (particle.x > components.combustor.x && particle.stationStart === 'compressor') {
        particle.velocity = velocities.combustor;
        particle.temperature = stationData.combustor.temp;
        particle.stationStart = 'combustor';
      } else if (particle.x > components.turbine.x && particle.stationStart === 'combustor') {
        particle.velocity = velocities.turbine;
        particle.temperature = stationData.turbine.temp;
        particle.stationStart = 'turbine';
      } else if (particle.x > components.nozzle.x && particle.stationStart === 'turbine') {
        particle.velocity = velocities.nozzle;
        particle.temperature = stationData.nozzle.temp;
        particle.stationStart = 'nozzle';
      }
      
      return alive;
    });

    // Draw particles
    particlesRef.current.forEach(particle => {
      ctx.fillStyle = particle.getColor();
      ctx.beginPath();
      ctx.arc(particle.x, particle.y + particle.yOffset, particle.size, 0, Math.PI * 2);
      ctx.fill();
      
      // Add glow effect for hot particles
      if (particle.temperature > 1000) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = particle.getColor();
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });
  };

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    const height = canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const animate = () => {
      const now = Date.now();
      const deltaTime = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      // Clear canvas
      ctx.fillStyle = 'rgba(10, 10, 10, 0.3)';
      ctx.fillRect(0, 0, width, height);

      // Draw components
      drawComponents(ctx, width / window.devicePixelRatio, height / window.devicePixelRatio);

      // Spawn and update particles
      spawnParticles();
      updateParticles(ctx, deltaTime);

      // Draw afterburner effect if active
      if (data.afterburner_active) {
        const nozzle = components.nozzle;
        const gradient = ctx.createLinearGradient(
          nozzle.x + nozzle.width,
          0,
          nozzle.x + nozzle.width + 100,
          0
        );
        gradient.addColorStop(0, 'rgba(255, 100, 0, 0.8)');
        gradient.addColorStop(0.5, 'rgba(255, 200, 0, 0.4)');
        gradient.addColorStop(1, 'rgba(255, 200, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(
          nozzle.x + nozzle.width,
          nozzle.y,
          100,
          nozzle.height
        );
        
        // Afterburner label
        ctx.fillStyle = '#ff3300';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('AFTERBURNER', nozzle.x + nozzle.width + 50, nozzle.y - 10);
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [data, parameters]);

  return (
    <VisualizationContainer>
      <Title>🚀 Turbojet Engine Flow Visualization</Title>
      <Canvas ref={canvasRef} />
      <Legend>
        <LegendTitle>Flow Velocity</LegendTitle>
        <LegendItem>
          <LegendColor color="rgba(0, 255, 0, 1)" />
          <span>Slow (0-250 m/s)</span>
        </LegendItem>
        <LegendItem>
          <LegendColor color="rgba(255, 255, 0, 1)" />
          <span>Medium (250-500 m/s)</span>
        </LegendItem>
        <LegendItem>
          <LegendColor color="rgba(255, 100, 0, 1)" />
          <span>Fast (500-650 m/s)</span>
        </LegendItem>
        <LegendItem>
          <LegendColor color="rgba(255, 0, 0, 1)" />
          <span>Very Fast (650+ m/s)</span>
        </LegendItem>
        <div style={{ marginTop: '12px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
          <div style={{ fontSize: '10px', color: '#aaa' }}>
            Air Flow: {(data.corrected_air_flow || 50).toFixed(1)} kg/s
          </div>
          <div style={{ fontSize: '10px', color: '#aaa' }}>
            Thrust: {((data.thrust || 0) / 1000).toFixed(1)} kN
          </div>
        </div>
      </Legend>
    </VisualizationContainer>
  );
};

export default EngineVisualizationNASA;

