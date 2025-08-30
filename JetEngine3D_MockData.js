import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import styled from 'styled-components';

const CanvasContainer = styled.div`
  width: 100%;
  height: 400px;
  background: linear-gradient(180deg, #001122 0%, #002244 100%);
  border-radius: 15px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
`;

// Animated fan blades component
const FanBlades = ({ rpm, position = [0, 0, 0] }) => {
  const fanRef = useRef();
  
  useFrame((state, delta) => {
    if (fanRef.current) {
      // Convert RPM to radians per second and animate
      const rotationSpeed = (rpm / 60) * 2 * Math.PI;
      fanRef.current.rotation.z += rotationSpeed * delta;
    }
  });

  return (
    <group ref={fanRef} position={position}>
      {/* Create fan blades */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} rotation={[0, 0, (i * Math.PI) / 3]}>
          <mesh position={[0.8, 0, 0]}>
            <boxGeometry args={[1.2, 0.05, 0.1]} />
            <meshStandardMaterial color="#888888" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      ))}
      
      {/* Fan hub */}
      <mesh>
        <cylinderGeometry args={[0.3, 0.3, 0.1, 16]} />
        <meshStandardMaterial color="#444444" metalness={0.9} roughness={0.1} />
      </mesh>
    </group>
  );
};

// Particle system for exhaust effects
const ExhaustParticles = ({ thrust, exhaustTemp }) => {
  const particlesRef = useRef();
  
  // Create particle positions
  const particleCount = Math.min(100, Math.max(20, thrust / 500));
  const positions = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 0.5; // x
      pos[i3 + 1] = (Math.random() - 0.5) * 0.5; // y
      pos[i3 + 2] = -Math.random() * 3; // z (behind engine)
    }
    return pos;
  }, [particleCount]);

  useFrame((state, delta) => {
    if (particlesRef.current) {
      const positions = particlesRef.current.geometry.attributes.position.array;
      
      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        // Move particles backward and reset when they go too far
        positions[i3 + 2] -= delta * (2 + thrust / 10000);
        
        if (positions[i3 + 2] < -5) {
          positions[i3 + 2] = 0;
          positions[i3] = (Math.random() - 0.5) * 0.5;
          positions[i3 + 1] = (Math.random() - 0.5) * 0.5;
        }
      }
      
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  // Calculate exhaust color based on temperature
  const exhaustColor = useMemo(() => {
    const tempC = exhaustTemp - 273.15;
    if (tempC > 1800) return '#ff4444'; // Very hot - red
    if (tempC > 1500) return '#ff6600'; // Hot - orange
    if (tempC > 1200) return '#ffaa00'; // Warm - yellow-orange
    if (tempC > 900) return '#ffdd00';  // Medium - yellow
    return '#88aaff'; // Cool - blue
  }, [exhaustTemp]);

  return (
    <points ref={particlesRef} position={[0, 0, -2]}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          itemSize={3}
          count={particleCount}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.1}
        color={exhaustColor}
        transparent
        opacity={0.6}
        blending={2} // Additive blending
      />
    </points>
  );
};

// Main jet engine model
const JetEngineModel = ({ rpm, thrust, exhaustTemp }) => {
  const engineRef = useRef();

  return (
    <group ref={engineRef}>
      {/* Engine intake */}
      <mesh position={[0, 0, 2]}>
        <cylinderGeometry args={[1.2, 1, 1, 16]} />
        <meshStandardMaterial color="#666666" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Front fan */}
      <FanBlades rpm={rpm} position={[0, 0, 1.8]} />

      {/* Compressor section */}
      <mesh position={[0, 0, 1]}>
        <cylinderGeometry args={[1, 0.8, 1.5, 16]} />
        <meshStandardMaterial color="#555555" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Combustion chamber */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.8, 0.8, 1, 16]} />
        <meshStandardMaterial color="#333333" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Turbine section */}
      <mesh position={[0, 0, -1]}>
        <cylinderGeometry args={[0.8, 1, 1.5, 16]} />
        <meshStandardMaterial color="#444444" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Rear turbine fan */}
      <FanBlades rpm={rpm * 0.7} position={[0, 0, -0.8]} />

      {/* Exhaust nozzle */}
      <mesh position={[0, 0, -2.2]}>
        <cylinderGeometry args={[1, 0.6, 1, 16]} />
        <meshStandardMaterial color="#666666" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Exhaust glow effect */}
      <mesh position={[0, 0, -2.8]}>
        <cylinderGeometry args={[0.6, 0.4, 0.5, 16]} />
        <meshStandardMaterial
          color={exhaustTemp > 1500 ? '#ff6600' : '#ffaa00'}
          emissive={exhaustTemp > 1500 ? '#ff2200' : '#ff6600'}
          emissiveIntensity={Math.min(1, exhaustTemp / 2000)}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Particle effects */}
      <ExhaustParticles thrust={thrust} exhaustTemp={exhaustTemp} />
    </group>
  );
};

// Performance indicators floating around the engine
const PerformanceIndicators = ({ rpm, thrust, exhaustTemp, efficiency }) => {
  return (
    <>
      {/* Thrust indicator */}
      <Text
        position={[2.5, 1.5, 0]}
        fontSize={0.3}
        color="#ff6b6b"
        anchorX="center"
        anchorY="middle"
      >
        {`Thrust: ${(thrust / 1000).toFixed(1)}kN`}
      </Text>

      {/* RPM indicator */}
      <Text
        position={[2.5, 1, 0]}
        fontSize={0.3}
        color="#48dbfb"
        anchorX="center"
        anchorY="middle"
      >
        {`RPM: ${rpm}`}
      </Text>

      {/* Temperature indicator */}
      <Text
        position={[2.5, 0.5, 0]}
        fontSize={0.3}
        color="#feca57"
        anchorX="center"
        anchorY="middle"
      >
        {`Temp: ${Math.round(exhaustTemp - 273.15)}°C`}
      </Text>

      {/* Efficiency indicator */}
      <Text
        position={[2.5, 0, 0]}
        fontSize={0.3}
        color="#26d0ce"
        anchorX="center"
        anchorY="middle"
      >
        {`Eff: ${efficiency.toFixed(1)}%`}
      </Text>
    </>
  );
};

const JetEngine3D = () => {
  // Mock data that changes over time to simulate real engine
  const [mockData, setMockData] = useState({
    rpm: 8000,
    thrust: 45000,
    exhaustTemp: 1650,
    efficiency: 28.5
  });

  // Animate mock data to show dynamic behavior
  useEffect(() => {
    const interval = setInterval(() => {
      setMockData(prev => ({
        rpm: 7000 + Math.sin(Date.now() / 2000) * 2000,
        thrust: 40000 + Math.sin(Date.now() / 3000) * 15000,
        exhaustTemp: 1400 + Math.sin(Date.now() / 2500) * 400,
        efficiency: 25 + Math.sin(Date.now() / 4000) * 10
      }));
    }, 100);

    return () => clearInterval(interval);
  }, []);

  return (
    <CanvasContainer>
      <Canvas
        camera={{ position: [5, 2, 5], fov: 50 }}
        style={{ background: 'transparent' }}
      >
        {/* Lighting setup */}
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <pointLight position={[-10, -10, -5]} intensity={0.5} color="#4444ff" />
        
        {/* Background stars */}
        <mesh position={[0, 0, -20]}>
          <sphereGeometry args={[50]} />
          <meshBasicMaterial color="#000011" side={2} transparent opacity={0.8} />
        </mesh>

        {/* Main engine model */}
        <JetEngineModel 
          rpm={mockData.rpm} 
          thrust={mockData.thrust} 
          exhaustTemp={mockData.exhaustTemp} 
        />
        
        {/* Performance indicators */}
        <PerformanceIndicators 
          rpm={Math.round(mockData.rpm)}
          thrust={mockData.thrust}
          exhaustTemp={mockData.exhaustTemp}
          efficiency={mockData.efficiency}
        />

        {/* Controls */}
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={3}
          maxDistance={20}
          target={[0, 0, 0]}
        />
      </Canvas>
    </CanvasContainer>
  );
};

export default JetEngine3D;
