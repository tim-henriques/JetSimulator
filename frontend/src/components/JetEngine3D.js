import React, { useRef, useMemo, useEffect, useState } from 'react';
import styled from 'styled-components';

const EngineContainer = styled.div`
  width: 100%;
  height: 500px;
  border-radius: 15px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  position: relative;
  background: linear-gradient(180deg, #001122 0%, #002244 100%);
`;

const EngineVideoIframe = styled.iframe`
  width: 100%;
  height: 100%;
  border: none;
  border-radius: 15px;
  z-index: 1;
  position: relative;
`;

const PerformanceOverlay = styled.div`
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(0, 0, 0, 0.8);
  border-radius: 10px;
  padding: 15px;
  color: white;
  font-family: 'Courier New', monospace;
  font-size: 14px;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  z-index: 10;
`;

const StatusIndicator = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const StatusLabel = styled.span`
  color: #aaa;
  margin-right: 10px;
`;

const StatusValue = styled.span`
  color: ${props => props.color || '#fff'};
  font-weight: bold;
`;

// Spinning fan overlay for visual RPM feedback
const FanOverlay = styled.div`
  position: absolute;
  top: 50%;
  left: 35%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 60px;
  pointer-events: none;
  z-index: 10;
  opacity: ${props => props.visible ? 0.6 : 0};
  transition: opacity 0.5s ease;
`;

const FanBlade = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  width: 35px;
  height: 2px;
  background: linear-gradient(90deg, transparent 0%, #ffffff 20%, #ffffff 80%, transparent 100%);
  transform-origin: 0 0;
  transform: translate(-50%, -50%) rotate(${props => props.rotation}deg);
  animation: ${props => props.spinning ? `fan-spin ${props.speed}s linear infinite` : 'none'};
  filter: drop-shadow(0 0 3px rgba(255,255,255,0.8));
  
  @keyframes fan-spin {
    from { transform: translate(-50%, -50%) rotate(0deg); }
    to { transform: translate(-50%, -50%) rotate(360deg); }
  }
`;

const RPMIndicator = ({ rpm }) => {
  const isSpinning = rpm > 500;
  const spinSpeed = isSpinning ? Math.max(0.1, Math.min(0.05, 1 / (rpm / 1000))) : 1;

  return (
    <FanOverlay visible={isSpinning}>
      {[0, 60, 120, 180, 240, 300].map((rotation, index) => (
        <FanBlade
          key={index}
          rotation={rotation}
          spinning={isSpinning}
          speed={spinSpeed}
        />
      ))}
    </FanOverlay>
  );
};

// Performance indicators overlay component
const PerformanceIndicators = ({ results, parameters }) => {
  if (!results) return null;

  const getThrustColor = (thrust) => {
    if (thrust > 80000) return '#ff4444'; // High thrust - red
    if (thrust > 50000) return '#ff6600'; // Medium-high - orange
    if (thrust > 20000) return '#ffaa00'; // Medium - yellow
    return '#48dbfb'; // Low - blue
  };

  const getTempColor = (temp) => {
    const tempC = temp - 273.15;
    if (tempC > 1800) return '#ff4444'; // Very hot - red
    if (tempC > 1500) return '#ff6600'; // Hot - orange
    if (tempC > 1200) return '#ffaa00'; // Warm - yellow
    return '#48dbfb'; // Cool - blue
  };

  const getEfficiencyColor = (eff) => {
    if (eff > 40) return '#26d0ce'; // High efficiency - cyan
    if (eff > 30) return '#48dbfb'; // Medium - blue
    if (eff > 20) return '#ffaa00'; // Low - yellow
    return '#ff6600'; // Very low - orange
  };

  return (
    <PerformanceOverlay>
      <StatusIndicator>
        <StatusLabel>Thrust:</StatusLabel>
        <StatusValue color={getThrustColor(results.thrust)}>
          {(results.thrust / 1000).toFixed(1)} kN
        </StatusValue>
      </StatusIndicator>
      
      <StatusIndicator>
        <StatusLabel>RPM:</StatusLabel>
        <StatusValue color="#48dbfb">
          {parameters?.rpm || 0}
        </StatusValue>
      </StatusIndicator>
      
      <StatusIndicator>
        <StatusLabel>Exhaust Temp:</StatusLabel>
        <StatusValue color={getTempColor(results.exhaust_temperature)}>
          {Math.round((results.exhaust_temperature || 273) - 273.15)}°C
        </StatusValue>
      </StatusIndicator>
      
      <StatusIndicator>
        <StatusLabel>Efficiency:</StatusLabel>
        <StatusValue color={getEfficiencyColor(results.efficiency)}>
          {(results.efficiency || 0).toFixed(1)}%
        </StatusValue>
      </StatusIndicator>
      
      <StatusIndicator>
        <StatusLabel>Altitude:</StatusLabel>
        <StatusValue color="#26d0ce">
          {Math.round(results.altitude || 0)} m
        </StatusValue>
      </StatusIndicator>
      
      {results.afterburner_active && (
        <StatusIndicator>
          <StatusLabel>Afterburner:</StatusLabel>
          <StatusValue color="#ff4444">ACTIVE</StatusValue>
        </StatusIndicator>
      )}
      
      <StatusIndicator>
        <StatusLabel>Mach:</StatusLabel>
        <StatusValue color="#feca57">
          {(results.mach_number || 0).toFixed(2)}
        </StatusValue>
      </StatusIndicator>
    </PerformanceOverlay>
  );
};

// Professional particle system with realistic physics
const ExhaustContainer = styled.div`
  position: absolute;
  bottom: 30%;
  right: 10%;
  transform: translateX(0%);
  width: 120px;
  height: 200px;
  pointer-events: none;
  z-index: 2;
  overflow: visible;
`;

const ExhaustPlume = styled.div`
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: ${props => props.coreWidth}px;
  height: ${props => props.plumeHeight}px;
  background: ${props => props.gradient};
  border-radius: 50% 50% 20% 20%;
  opacity: ${props => props.opacity};
  filter: blur(${props => props.blur}px);
  animation: exhaust-flicker 0.1s ease-in-out infinite alternate;
  
  @keyframes exhaust-flicker {
    0% { transform: translateX(-50%) scale(0.95); }
    100% { transform: translateX(-50%) scale(1.05); }
  }
`;

const ExhaustCore = styled.div`
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: ${props => props.width}px;
  height: ${props => props.height}px;
  background: ${props => props.color};
  border-radius: 50% 50% 40% 40%;
  opacity: 0.9;
  filter: blur(1px);
  box-shadow: 0 0 ${props => props.glow}px ${props => props.color};
`;

const DistortionWave = styled.div`
  position: absolute;
  bottom: ${props => props.bottom}%;
  left: 50%;
  transform: translateX(-50%);
  width: ${props => props.width}px;
  height: 20px;
  background: linear-gradient(90deg, 
    transparent 0%, 
    rgba(255,255,255,0.1) 20%, 
    rgba(255,255,255,0.2) 50%, 
    rgba(255,255,255,0.1) 80%, 
    transparent 100%
  );
  border-radius: 50%;
  animation: heat-distortion ${props => props.speed}s ease-in-out infinite;
  
  @keyframes heat-distortion {
    0%, 100% { transform: translateX(-50%) scaleX(1); opacity: 0.3; }
    50% { transform: translateX(-50%) scaleX(1.2); opacity: 0.1; }
  }
`;

// Wind effect particles
const WindParticle = styled.div`
  position: absolute;
  width: 2px;
  height: 2px;
  background: rgba(255,255,255,0.6);
  border-radius: 50%;
  animation: wind-flow ${props => props.duration}s linear infinite;
  animation-delay: ${props => props.delay}s;
  
  @keyframes wind-flow {
    0% {
      transform: translate(${props => props.startX}px, ${props => props.startY}px);
      opacity: 0;
    }
    10% {
      opacity: 0.8;
    }
    90% {
      opacity: 0.3;
    }
    100% {
      transform: translate(${props => props.endX}px, ${props => props.endY}px);
      opacity: 0;
    }
  }
`;

// Enhanced exhaust particles with realistic physics
const ExhaustParticles = ({ thrust, exhaustTemp, afterburnerActive, altitude, windspeed }) => {
  const [heatDistortions, setHeatDistortions] = useState([]);
  const [windParticles, setWindParticles] = useState([]);
  
  // Calculate exhaust characteristics
  const thrustFactor = Math.min(1, thrust / 100000);
  const tempFactor = Math.min(1, (exhaustTemp - 273.15) / 2000);
  const altitudeFactor = 1 - (altitude / 25000); // Less dense air at altitude
  const windFactor = Math.min(1, windspeed / 500);
  
  // Exhaust plume dimensions
  const coreWidth = 15 + (thrustFactor * 25);
  const plumeHeight = 80 + (thrustFactor * 120);
  const coreHeight = 30 + (thrustFactor * 50);
  
  // Colors based on temperature and afterburner
  const getExhaustColor = () => {
    if (afterburnerActive) {
      return {
        core: '#ff3300',
        plume: 'linear-gradient(to top, #ff3300 0%, #ff6600 30%, #ffaa00 60%, rgba(255,170,0,0.3) 100%)',
        glow: 15
      };
    }
    
    const tempC = exhaustTemp - 273.15;
    if (tempC > 1800) {
      return {
        core: '#ff6600',
        plume: 'linear-gradient(to top, #ff6600 0%, #ffaa00 40%, #ffdd00 70%, rgba(255,221,0,0.2) 100%)',
        glow: 10
      };
    } else if (tempC > 1500) {
      return {
        core: '#ffaa00',
        plume: 'linear-gradient(to top, #ffaa00 0%, #ffdd00 50%, rgba(255,221,0,0.3) 100%)',
        glow: 8
      };
    } else if (tempC > 1200) {
      return {
        core: '#ffdd00',
        plume: 'linear-gradient(to top, #ffdd00 0%, rgba(255,221,0,0.5) 60%, rgba(255,221,0,0.1) 100%)',
        glow: 5
      };
    } else {
      return {
        core: '#88aaff',
        plume: 'linear-gradient(to top, #88aaff 0%, rgba(136,170,255,0.3) 50%, rgba(136,170,255,0.1) 100%)',
        glow: 3
      };
    }
  };
  
  // Generate heat distortion effects
  useEffect(() => {
    if (thrust < 1000) {
      setHeatDistortions([]);
      return;
    }
    
    const distortionCount = Math.floor(3 + thrustFactor * 5);
    const newDistortions = [];
    
    for (let i = 0; i < distortionCount; i++) {
      newDistortions.push({
        id: i,
        bottom: 20 + (i * 15),
        width: 40 + (i * 10) + (thrustFactor * 20),
        speed: 0.5 + Math.random() * 0.5,
        delay: Math.random() * 2
      });
    }
    
    setHeatDistortions(newDistortions);
  }, [thrust, thrustFactor]);
  
  // Generate wind effect particles
  useEffect(() => {
    if (windspeed < 10) {
      setWindParticles([]);
      return;
    }
    
    const particleCount = Math.floor(windFactor * 20);
    const newWindParticles = [];
    
    for (let i = 0; i < particleCount; i++) {
      const startX = -200 + Math.random() * 100;
      const startY = Math.random() * 300;
      const endX = startX + 300 + (windspeed * 2);
      const endY = startY + (Math.random() - 0.5) * 50;
      
      newWindParticles.push({
        id: i,
        startX,
        startY,
        endX,
        endY,
        duration: 2 + Math.random() * 3,
        delay: Math.random() * 4
      });
    }
    
    setWindParticles(newWindParticles);
  }, [windspeed, windFactor]);
  
  const exhaustColors = getExhaustColor();
  
  return (
    <ExhaustContainer>
      {/* Main exhaust plume */}
      {thrust > 1000 && (
        <>
          <ExhaustPlume
            coreWidth={coreWidth}
            plumeHeight={plumeHeight}
            gradient={exhaustColors.plume}
            opacity={0.7 * altitudeFactor}
            blur={2}
          />
          
          <ExhaustCore
            width={coreWidth * 0.6}
            height={coreHeight}
            color={exhaustColors.core}
            glow={exhaustColors.glow}
          />
        </>
      )}
      
      {/* Heat distortion effects */}
      {heatDistortions.map(distortion => (
        <DistortionWave
          key={distortion.id}
          bottom={distortion.bottom}
          width={distortion.width}
          speed={distortion.speed}
        />
      ))}
      
      {/* Wind particles */}
      {windParticles.map(particle => (
        <WindParticle
          key={particle.id}
          startX={particle.startX}
          startY={particle.startY}
          endX={particle.endX}
          endY={particle.endY}
          duration={particle.duration}
          delay={particle.delay}
        />
      ))}
    </ExhaustContainer>
  );
};

// Sketchfab engine controller with RPM-based animation speed
const useSketchfabEngineController = (results, parameters) => {
  const iframeRef = useRef();
  const [api, setApi] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const animationIntervalRef = useRef(null);
  
  useEffect(() => {
    // Load Sketchfab API
    if (!window.Sketchfab) {
      const script = document.createElement('script');
      script.src = 'https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js';
      script.onload = initializeAPI;
      document.head.appendChild(script);
    } else {
      initializeAPI();
    }
    
    function initializeAPI() {
      const iframe = iframeRef.current;
      if (!iframe) return;
      
      const client = new window.Sketchfab('1.12.1', iframe);
      
      client.init('ea66c2db873d4182b116529697d18571', {
        success: (apiInstance) => {
          setApi(apiInstance);
          apiInstance.start(() => {
            setIsReady(true);
            console.log('Sketchfab API initialized successfully');
            
            // Enable all animations
            apiInstance.getAnimations((err, animations) => {
              if (!err && animations.length > 0) {
                animations.forEach((anim, index) => {
                  apiInstance.setAnimationSpeed(index, 0.1); // Start slow
                  apiInstance.playAnimation(index);
                });
              }
            });
          });
        },
        error: (error) => {
          console.error('Sketchfab API initialization failed:', error);
        },
        ui_controls: 1,
        ui_infos: 0,
        ui_inspector: 0,
        ui_stop: 0,
        ui_watermark: 0,
        autostart: 1,
        camera: 0
      });
    }
  }, []);
  
  // Control animation speed based on RPM
  useEffect(() => {
    if (!api || !isReady) return;
    
    const rpm = parameters?.rpm || 0;
    
    // Clear existing interval
    if (animationIntervalRef.current) {
      clearInterval(animationIntervalRef.current);
    }
    
    try {
      api.getAnimations((err, animations) => {
        if (err || animations.length === 0) return;
        
        if (rpm < 500) {
          // Engine off - pause animations
          animations.forEach((anim, index) => {
            api.pauseAnimation(index);
          });
        } else {
          // Calculate animation speed based on RPM
          // 1000 RPM = 0.2x speed (slow idle)
          // 8000 RPM = 1.0x speed (normal)
          // 15000 RPM = 3.0x speed (max power)
          const speedMultiplier = Math.max(0.1, Math.min(3.0, rpm / 8000));
          
          animations.forEach((anim, index) => {
            api.setAnimationSpeed(index, speedMultiplier);
            api.playAnimation(index);
          });
          
          console.log(`RPM: ${rpm}, Animation Speed: ${speedMultiplier.toFixed(2)}x`);
        }
      });
      
      // Update camera and lighting based on engine state
      const thrust = results?.thrust || 0;
      const exhaustTemp = results?.exhaust_temperature || 273.15;
      const afterburner = results?.afterburner_active || false;
      
      // Enhanced lighting for high performance
      if (afterburner || exhaustTemp > 1500) {
        api.setEnvironment({
          lightIntensity: 1.5,
          shadowIntensity: 0.8
        });
      } else {
        api.setEnvironment({
          lightIntensity: 1.0,
          shadowIntensity: 0.5
        });
      }
      
    } catch (error) {
      console.warn('Sketchfab animation control error:', error);
    }
  }, [api, isReady, parameters?.rpm, results]);
  
  // Visual effects on the iframe
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    
    const rpm = parameters?.rpm || 0;
    const afterburner = results?.afterburner_active || false;
    const exhaustTemp = results?.exhaust_temperature || 273.15;
    
    let filter = '';
    
    if (afterburner) {
      filter += 'saturate(1.4) brightness(1.15) contrast(1.1) ';
    } else if (exhaustTemp > 1500) {
      filter += 'saturate(1.2) brightness(1.05) ';
    }
    
    if (rpm > 12000) {
      // Add slight motion blur at extreme RPM
      filter += `blur(${(rpm - 12000) / 15000}px) `;
    }
    
    iframe.style.filter = filter || 'none';
    iframe.style.transition = 'filter 0.3s ease-out';
    
  }, [parameters?.rpm, results]);

  return iframeRef;
};

const JetEngine3D = ({ results, parameters }) => {
  const engineRef = useSketchfabEngineController(results, parameters);

  return (
    <EngineContainer>
      <iframe
        ref={engineRef}
        title="Jet Engine"
        frameBorder="0"
        allowFullScreen
        mozAllowFullScreen="true"
        webkitAllowFullScreen="true"
        allow="autoplay; fullscreen; xr-spatial-tracking"
        xr-spatial-tracking="true"
        execution-while-out-of-viewport="true"
        execution-while-not-rendered="true"
        web-share="true"
        src="https://sketchfab.com/models/ea66c2db873d4182b116529697d18571/embed?autostart=1&ui_controls=1&ui_infos=0&ui_inspector=0&ui_stop=0&ui_watermark=0"
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          borderRadius: '15px'
        }}
      />
      
      <ExhaustParticles 
        thrust={results?.thrust || 0}
        exhaustTemp={results?.exhaust_temperature || 273.15}
        afterburnerActive={results?.afterburner_active || false}
        altitude={results?.altitude || 0}
        windspeed={parameters?.windspeed || 0}
      />
      
      <PerformanceIndicators results={results} parameters={parameters} />
    </EngineContainer>
  );
};

export default JetEngine3D;
