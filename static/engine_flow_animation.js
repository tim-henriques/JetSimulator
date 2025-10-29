/**
 * NASA-Style Animated Flow Visualization for Jet Engine
 * ======================================================
 * 
 * Physics-based particle animation with accurate speed calculations
 * Particles follow engine geometry path through all components
 * Color-coded by velocity: Green (slow) -> Yellow (medium) -> Red (fast)
 */

class EngineFlowAnimator {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('Container not found:', containerId);
            return;
        }

        // Find or create canvas
        this.canvas = document.getElementById('engineCanvas') || document.createElement('canvas');
        if (!this.canvas.id) {
            this.canvas.id = 'engineCanvas';
            this.canvas.className = 'engine-diagram';
        }
        
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.animationId = null;
        this.lastTime = Date.now();
        
        this.setupCanvas();
        this.setupComponents();
        this.start();
    }

    setupCanvas() {
        // Make sure canvas is in the container
        if (!this.canvas.parentElement) {
        this.container.appendChild(this.canvas);
        }
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const rect = this.container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height * 0.7;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        // Recalculate component positions
        this.setupComponents();
    }

    setupComponents() {
        // Scale factor for positioning
        const scaleX = this.width / 1000;
        const scaleY = this.height / 300;
        const centerY = this.height / 2;
        
        // Define engine components with path geometry
        this.components = [
            {
                id: 'inlet',
                x: 50 * scaleX,
                y: centerY,
                width: 100 * scaleX,
                height: 80 * scaleY,
                label: 'INTAKE',
                station: 0,
                color: '#2a3b5c',
                strokeColor: '#4a90e2',
                // Path function for particles to follow
                getPath: (progress, comp) => {
                    const x = comp.x + progress * comp.width;
                    const heightFactor = 0.3 + progress * 0.4; // Diverging (0.3 to 0.7)
                    const y = comp.y - comp.height * heightFactor + comp.height * heightFactor * 2 * (Math.random() < 0.5 ? Math.random() : Math.random());
                    return { x, y: comp.y }; // Keep centered for now
                }
            },
            {
                id: 'compressor',
                x: 170 * scaleX,
                y: centerY,
                width: 130 * scaleX,
                height: 120 * scaleY,
                label: 'COMPRESSOR',
                station: 2,
                color: '#3a4b6c',
                strokeColor: '#4a90e2',
                hasBlades: true,
                getPath: (progress, comp) => {
                    const x = comp.x + progress * comp.width;
                    // Slight convergence and oscillation from blades
                    const oscillation = Math.sin(progress * Math.PI * 8) * 3;
                    return { x, y: comp.y + oscillation };
                }
            },
            {
                id: 'combustor',
                x: 320 * scaleX,
                y: centerY,
                width: 180 * scaleX,
                height: 140 * scaleY,
                label: 'COMBUSTOR',
                station: 3,
                color: '#4a2c2a',
                strokeColor: '#ff6600',
                hasFuel: true,
                getPath: (progress, comp) => {
                    const x = comp.x + progress * comp.width;
                    // Turbulent flow in combustor
                    const turbulence = (Math.random() - 0.5) * 8;
                    return { x, y: comp.y + turbulence };
                }
            },
            {
                id: 'turbine',
                x: 520 * scaleX,
                y: centerY,
                width: 130 * scaleX,
                height: 120 * scaleY,
                label: 'TURBINE',
                station: 4,
                color: '#5a3a3a',
                strokeColor: '#ff9900',
                hasBlades: true,
                getPath: (progress, comp) => {
                    const x = comp.x + progress * comp.width;
                    // Expansion and blade oscillation
                    const oscillation = Math.sin(progress * Math.PI * 6) * 4;
                    return { x, y: comp.y + oscillation };
                }
            },
            {
                id: 'nozzle',
                x: 670 * scaleX,
                y: centerY,
                width: 130 * scaleX,
                height: 80 * scaleY,
                label: 'NOZZLE',
                station: 5,
                color: '#2a3b5c',
                strokeColor: '#4a90e2',
                getPath: (progress, comp) => {
                    const x = comp.x + progress * comp.width;
                    // Converging-diverging nozzle
                    // Converge to throat at 40%, then diverge
                    let heightFactor;
                    if (progress < 0.4) {
                        heightFactor = 0.5 - progress * 0.5; // Converge to 0.3
                    } else {
                        heightFactor = 0.3 + (progress - 0.4) * 0.33; // Diverge to 0.5
                    }
                    const spread = comp.height * heightFactor;
                    const y = comp.y + (Math.random() - 0.5) * spread;
                    return { x, y };
                }
            }
        ];
        
        this.scaleX = scaleX;
        this.scaleY = scaleY;
    }

    /**
     * Calculate velocity based on thermodynamic principles
     * Uses Brayton cycle physics to determine flow speed at each station
     */
    calculateVelocity(station, engineData) {
        const rpm = engineData?.rpm || 8000;
        const compressorPR = engineData?.compressor_pr || 12.0;
        const fuelFlow = engineData?.fuel_flow || 1.5;
        const airFlow = engineData?.air_flow || 50.0;
        const thrust = engineData?.thrust || 40000;
        const afterburner = engineData?.afterburner_active || false;
        
        // Base velocities (m/s) for reference conditions
        const baseVelocities = {
            0: 100,   // Inlet: subsonic intake
            1: 150,   // Compressor entry
            2: 120,   // Compressor exit: slower due to compression
            3: 180,   // Combustor: expansion from heating
            4: 450,   // Turbine: high-speed expansion
            5: 600    // Nozzle: maximum exhaust velocity
        };
        
        let velocity = baseVelocities[station] || 100;
        
        // Station-specific physics calculations
        switch(station) {
            case 0: // Inlet
                // Velocity proportional to air mass flow
                velocity *= Math.sqrt(airFlow / 50.0);
                break;
                
            case 1: // Compressor entry
                // Accelerates with RPM and air flow
                velocity *= (rpm / 8000) * Math.sqrt(airFlow / 50.0);
                break;
                
            case 2: // Compressor exit
                // Slows down due to compression (conservation of mass)
                // Higher pressure ratio = more compression = slower flow
                velocity *= Math.sqrt(airFlow / 50.0) / Math.sqrt(compressorPR / 12.0);
                velocity *= (rpm / 8000); // But RPM increases overall energy
                break;
                
            case 3: // Combustor
                // Heating causes expansion and acceleration
                // More fuel = more heat = faster flow
                const combustionFactor = 1.0 + (fuelFlow / 1.5) * 0.5;
                velocity *= combustionFactor * Math.sqrt(airFlow / 50.0);
                break;
                
            case 4: // Turbine
                // High-speed expansion through turbine
                // Scales with combustion energy and air flow
                velocity *= Math.sqrt(fuelFlow / 1.5) * Math.sqrt(airFlow / 50.0);
                velocity *= (rpm / 8000) * 1.2; // Turbine extracts energy but flow is fast
                break;
                
            case 5: // Nozzle
                // Maximum velocity - all energy converted to kinetic
                // Thrust is directly related to exhaust velocity (F = ṁ * v)
                velocity *= Math.sqrt(thrust / 40000);
                velocity *= Math.sqrt(airFlow / 50.0);
                
                // Afterburner adds significant velocity
                if (afterburner) {
                    velocity *= 1.8; // Afterburner can increase exhaust velocity by 80%
                }
                break;
        }
        
        return Math.max(50, velocity); // Minimum velocity
    }

    getVelocityColor(velocity) {
        const maxVel = 1000;
        const normalized = Math.min(1, velocity / maxVel);
        
        if (normalized < 0.25) {
            // Green to Yellow-Green
            const t = normalized / 0.25;
            return `rgb(${Math.round(100 + 155 * t)}, 255, ${Math.round(100 * (1 - t))})`;
        } else if (normalized < 0.5) {
            // Yellow to Orange
            const t = (normalized - 0.25) / 0.25;
            return `rgb(255, ${Math.round(255 - 100 * t)}, 0)`;
        } else if (normalized < 0.75) {
            // Orange to Red-Orange
            const t = (normalized - 0.5) / 0.25;
            return `rgb(255, ${Math.round(155 - 100 * t)}, 0)`;
        } else {
            // Red-Orange to Bright Red
            const t = (normalized - 0.75) / 0.25;
            return `rgb(255, ${Math.round(55 - 55 * t)}, 0)`;
        }
    }

    drawComponents(engineData) {
        const ctx = this.ctx;
        
        this.components.forEach((comp, index) => {
            ctx.save();
            
            // Draw component shape
            const x = comp.x;
            const y = comp.y - comp.height / 2;
            const w = comp.width;
            const h = comp.height;
            
            // Component body
            ctx.fillStyle = comp.color;
            ctx.strokeStyle = comp.strokeColor;
            ctx.lineWidth = 2;
            
            // Different shapes for different components
            ctx.beginPath();
            if (comp.id === 'inlet') {
                // Diverging duct
                ctx.moveTo(x, y + h * 0.3);
                ctx.lineTo(x + w, y);
                ctx.lineTo(x + w, y + h);
                ctx.lineTo(x, y + h * 0.7);
                ctx.closePath();
            } else if (comp.id === 'compressor') {
                // Converging with blades
                ctx.moveTo(x, y + h * 0.3);
                ctx.lineTo(x + w * 0.3, y);
                ctx.lineTo(x + w, y);
                ctx.lineTo(x + w, y + h);
                ctx.lineTo(x + w * 0.3, y + h);
                ctx.closePath();
            } else if (comp.id === 'combustor') {
                // Cylindrical
                ctx.rect(x, y, w, h);
            } else if (comp.id === 'turbine') {
                // Diverging
                ctx.moveTo(x, y);
                ctx.lineTo(x + w * 0.7, y);
                ctx.lineTo(x + w, y + h * 0.3);
                ctx.lineTo(x + w, y + h * 0.7);
                ctx.lineTo(x + w * 0.7, y + h);
                ctx.lineTo(x, y + h);
                ctx.closePath();
            } else if (comp.id === 'nozzle') {
                // Converging-diverging
                ctx.moveTo(x, y);
                ctx.lineTo(x + w * 0.4, y + h * 0.3);
                ctx.lineTo(x + w, y + h * 0.1);
                ctx.lineTo(x + w, y + h * 0.9);
                ctx.lineTo(x + w * 0.4, y + h * 0.7);
                ctx.lineTo(x, y + h);
                ctx.closePath();
            }
            
            ctx.fill();
            ctx.stroke();
            
            // Draw detailed internal components
            if (comp.id === 'compressor') {
                ctx.strokeStyle = comp.strokeColor;
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.6;
                
                const stages = 4;
                for (let stage = 0; stage < stages; stage++) {
                    const stageX = x + (stage + 0.5) * (w / stages);
                    const bladeCount = 5;
                    
                    for (let i = 0; i < bladeCount; i++) {
                        const bladeY = y + 15 + (i * (h - 30) / (bladeCount - 1));
                        ctx.beginPath();
                        ctx.moveTo(stageX - 3, bladeY);
                        ctx.lineTo(stageX + 3, bladeY + 8);
                        ctx.stroke();
                    }
                    
                    if (stage < stages - 1) {
                        ctx.globalAlpha = 0.4;
                        for (let i = 0; i < bladeCount; i++) {
                            const vaneY = y + 15 + (i * (h - 30) / (bladeCount - 1));
                            ctx.beginPath();
                            ctx.moveTo(stageX + w / (stages * 2), vaneY);
                            ctx.lineTo(stageX + w / (stages * 2) + 3, vaneY - 6);
                            ctx.stroke();
                        }
                        ctx.globalAlpha = 0.6;
                    }
                }
                
                ctx.globalAlpha = 0.3;
                ctx.fillStyle = '#888';
                ctx.fillRect(x, comp.y - 3, w, 6);
                ctx.globalAlpha = 1;
            }
            
            if (comp.id === 'combustor') {
                ctx.fillStyle = '#ff6600';
                for (let i = 0; i < 9; i++) {
                    const fuelX = x + (i + 1) * (w / 10);
                    ctx.beginPath();
                    ctx.arc(fuelX, y + 12, 3, 0, Math.PI * 2);
                    ctx.fill();
                    
                    ctx.strokeStyle = '#ff6600';
                    ctx.globalAlpha = 0.3;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(fuelX, y + 15);
                    ctx.lineTo(fuelX + (Math.random() - 0.5) * 10, y + 30);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
                
                ctx.strokeStyle = '#ff8800';
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.5;
                for (let i = 0; i < 3; i++) {
                    const holderX = x + (i + 1) * (w / 4);
                    ctx.beginPath();
                    ctx.moveTo(holderX - 8, comp.y - 15);
                    ctx.lineTo(holderX, comp.y);
                    ctx.lineTo(holderX + 8, comp.y - 15);
                    ctx.stroke();
                }
                
                ctx.strokeStyle = '#aa4400';
                ctx.globalAlpha = 0.4;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x + 10, y + h * 0.2);
                ctx.lineTo(x + w - 10, y + h * 0.2);
                ctx.moveTo(x + 10, y + h * 0.8);
                ctx.lineTo(x + w - 10, y + h * 0.8);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
            
            if (comp.id === 'turbine') {
                ctx.strokeStyle = comp.strokeColor;
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.6;
                
                const stages = 3;
                for (let stage = 0; stage < stages; stage++) {
                    const stageX = x + (stage + 0.5) * (w / stages);
                    const bladeCount = 6;
                    
                    for (let i = 0; i < bladeCount; i++) {
                        const bladeY = y + 15 + (i * (h - 30) / (bladeCount - 1));
                        ctx.beginPath();
                        ctx.moveTo(stageX, bladeY);
                        ctx.lineTo(stageX - 5, bladeY + 10);
                        ctx.stroke();
                    }
                    
                    if (stage < stages - 1) {
                        ctx.globalAlpha = 0.4;
                        for (let i = 0; i < bladeCount; i++) {
                            const vaneY = y + 15 + (i * (h - 30) / (bladeCount - 1));
                            ctx.beginPath();
                            ctx.moveTo(stageX + w / (stages * 2), vaneY);
                            ctx.lineTo(stageX + w / (stages * 2) - 3, vaneY - 8);
                            ctx.stroke();
                        }
                        ctx.globalAlpha = 0.6;
                    }
                }
                
                ctx.globalAlpha = 0.3;
                ctx.fillStyle = '#aa6600';
                ctx.fillRect(x, comp.y - 4, w, 8);
                ctx.globalAlpha = 1;
            }
            
            if (comp.id === 'nozzle') {
                const throatX = x + w * 0.4;
                ctx.strokeStyle = '#6699ff';
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.moveTo(throatX, y + h * 0.3);
                ctx.lineTo(throatX, y + h * 0.7);
                ctx.stroke();
                
                ctx.globalAlpha = 0.3;
                for (let i = 0; i < 4; i++) {
                    const lineX = throatX + (i + 1) * (w * 0.6 / 5);
                    ctx.beginPath();
                    ctx.moveTo(lineX, y + h * 0.1 + i * 5);
                    ctx.lineTo(lineX, y + h * 0.9 - i * 5);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
                
                // Draw afterburner flames if active
                if (engineData?.afterburner_active) {
                    const exhaustX = x + w;
                    const flameLength = w * 1.2;
                    const time = Date.now() / 1000;
                    
                    // Draw multiple flame layers for realistic effect
                    for (let layer = 0; layer < 3; layer++) {
                        const layerOffset = layer * 0.15;
                        const layerAlpha = 0.6 - layer * 0.2;
                        
                        // Outer flame (orange/red)
                        ctx.globalAlpha = layerAlpha * 0.8;
                        const gradient = ctx.createRadialGradient(
                            exhaustX, comp.y, 0,
                            exhaustX + flameLength * (1 - layerOffset), comp.y, h * (0.6 - layerOffset)
                        );
                        gradient.addColorStop(0, 'rgba(255, 200, 100, 1)');
                        gradient.addColorStop(0.3, 'rgba(255, 100, 50, 0.9)');
                        gradient.addColorStop(0.6, 'rgba(255, 50, 20, 0.6)');
                        gradient.addColorStop(1, 'rgba(100, 20, 0, 0)');
                        
                        ctx.fillStyle = gradient;
                        ctx.beginPath();
                        
                        // Animated flame shape
                        const flamePoints = 20;
                        for (let i = 0; i <= flamePoints; i++) {
                            const t = i / flamePoints;
                            const flameX = exhaustX + t * flameLength * (1 - layerOffset);
                            const flameWidth = h * (0.5 - t * 0.4 - layerOffset) * (1 + Math.sin(time * 3 + t * 10 + layer) * 0.15);
                            const flameY = comp.y + (i % 2 === 0 ? flameWidth : -flameWidth);
                            
                            if (i === 0) {
                                ctx.moveTo(exhaustX, comp.y + h * 0.4);
                            } else {
                                ctx.lineTo(flameX, flameY);
                            }
                        }
                        
                        // Close the flame shape
                        for (let i = flamePoints; i >= 0; i--) {
                            const t = i / flamePoints;
                            const flameX = exhaustX + t * flameLength * (1 - layerOffset);
                            const flameWidth = h * (0.5 - t * 0.4 - layerOffset) * (1 + Math.sin(time * 3 + t * 10 + layer + Math.PI) * 0.15);
                            const flameY = comp.y - flameWidth;
                            ctx.lineTo(flameX, flameY);
                        }
                        
                        ctx.closePath();
                        ctx.fill();
                    }
                    
                    // Inner core (bright white/blue)
                    ctx.globalAlpha = 0.9;
                    const coreGradient = ctx.createRadialGradient(
                        exhaustX, comp.y, 0,
                        exhaustX + flameLength * 0.4, comp.y, h * 0.25
                    );
                    coreGradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
                    coreGradient.addColorStop(0.3, 'rgba(200, 220, 255, 0.8)');
                    coreGradient.addColorStop(0.7, 'rgba(255, 150, 100, 0.4)');
                    coreGradient.addColorStop(1, 'rgba(255, 100, 50, 0)');
                    
                    ctx.fillStyle = coreGradient;
                    ctx.beginPath();
                    ctx.ellipse(exhaustX + flameLength * 0.2, comp.y, flameLength * 0.3, h * 0.2, 0, 0, Math.PI * 2);
                    ctx.fill();
                    
                    ctx.globalAlpha = 1;
                }
            }
            
            if (comp.id === 'inlet') {
                ctx.strokeStyle = comp.strokeColor;
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.5;
                
                const vaneCount = 4;
                for (let i = 0; i < vaneCount; i++) {
                    const vaneX = x + (i + 1) * (w / (vaneCount + 1));
                    ctx.beginPath();
                    ctx.moveTo(vaneX, y + 20);
                    ctx.lineTo(vaneX - 2, y + h - 20);
                    ctx.stroke();
                }
                
                ctx.strokeStyle = '#4488ff';
                ctx.lineWidth = 3;
                ctx.globalAlpha = 0.7;
                ctx.beginPath();
                ctx.arc(x + 5, comp.y, h * 0.35, -Math.PI / 2, Math.PI / 2);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
            
            // Component label
            ctx.fillStyle = comp.strokeColor;
            ctx.font = `bold ${12 * this.scaleY}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillText(comp.label, x + w / 2, y - 10);
            
            // Station number
            ctx.fillStyle = '#ffffff';
            ctx.font = `${10 * this.scaleY}px Arial`;
            ctx.fillText(`Station ${comp.station}`, x + w / 2, y + h + 20);
            
            // Temperature display
            const temp = this.getStationTemp(comp.station, engineData);
            ctx.fillStyle = '#ffaa00';
            ctx.font = `bold ${11 * this.scaleY}px Arial`;
            ctx.fillText(`${Math.round(temp - 273.15)}°C`, x + w / 2, comp.y + 5);
            
            ctx.restore();
        });
        
        // Draw afterburner if active
        if (engineData?.afterburner_active) {
            const nozzle = this.components[4];
            const abX = nozzle.x + nozzle.width;
            const abY = nozzle.y - nozzle.height / 2;
            const abW = 80 * this.scaleX;
            const abH = nozzle.height;
            
            const gradient = ctx.createLinearGradient(abX, 0, abX + abW, 0);
            gradient.addColorStop(0, 'rgba(255, 100, 0, 0.8)');
            gradient.addColorStop(0.5, 'rgba(255, 200, 0, 0.6)');
            gradient.addColorStop(1, 'rgba(255, 200, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(abX, abY, abW, abH);
            
            ctx.fillStyle = '#ff3300';
            ctx.font = `bold ${11 * this.scaleY}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillText('AFTERBURNER', abX + abW / 2, abY - 10);
        }
    }

    getStationTemp(station, engineData) {
        const temps = {
            0: engineData?.ambient_temp || 288,
            2: engineData?.compressor_exit_temp || 600,
            3: engineData?.combustor_exit_temp || 1400,
            4: engineData?.turbine_exit_temp || 900,
            5: engineData?.exhaust_temp || 600
        };
        return temps[station] || 288;
    }

    spawnParticle(engineData) {
        const airFlow = engineData?.corrected_air_flow || engineData?.air_flow || 50;
        const rpm = engineData?.rpm || 8000;
        
        // Spawn rate based on mass flow
        const spawnChance = Math.min(1.0, (airFlow / 50) * (rpm / 8000) * 0.8);
        
        if (Math.random() < spawnChance) {
            const inlet = this.components[0];
            const spread = inlet.height * 0.4;
            
            this.particles.push({
                x: inlet.x - 10,
                y: inlet.y + (Math.random() - 0.5) * spread,
                velocity: this.calculateVelocity(0, engineData),
                size: 2.5 + Math.random() * 1.5,
                life: 1.0,
                componentIndex: 0,
                progress: 0, // Progress through current component (0 to 1)
                trail: []
            });
        }
    }

    updateParticle(particle, deltaTime, engineData) {
        // Store trail
        particle.trail.push({ x: particle.x, y: particle.y });
        if (particle.trail.length > 6) {
            particle.trail.shift();
        }
        
        const currentComp = this.components[particle.componentIndex];
        if (!currentComp) {
            return false; // Particle has exited
        }
        
        // Calculate velocity for current station
        particle.velocity = this.calculateVelocity(currentComp.station, engineData);
        
        // Move particle based on velocity
        const pixelsPerSecond = particle.velocity * 0.4; // Scale factor for visualization (reduced by 2x for visibility)
        const deltaX = (pixelsPerSecond / 60) * deltaTime * 60;
        
        particle.x += deltaX;
        particle.progress = (particle.x - currentComp.x) / currentComp.width;
        
        // Follow component path
        if (currentComp.getPath) {
            const pathPos = currentComp.getPath(Math.max(0, Math.min(1, particle.progress)), currentComp);
            // Smoothly interpolate to path position
            particle.y = particle.y * 0.7 + pathPos.y * 0.3;
        }
        
        // Check if particle has moved to next component
        if (particle.progress >= 1.0 && particle.componentIndex < this.components.length - 1) {
            particle.componentIndex++;
            particle.progress = 0;
            
            // Resize for afterburner
            if (particle.componentIndex === 4 && engineData?.afterburner_active) {
                particle.size *= 1.4;
            }
        }
        
        // Don't fade based on time - fade based on distance traveled
        // This keeps particles visible at low RPM
        const fadeStartProgress = 0.8; // Start fading in nozzle
        if (particle.componentIndex === 4 && particle.progress > fadeStartProgress) {
            particle.life = 1.0 - (particle.progress - fadeStartProgress) / (1.0 - fadeStartProgress);
        }
        
        // Exhaust expansion
        if (particle.componentIndex === 4) {
            const nozzle = this.components[4];
            const exhaustSpread = (particle.progress - 0.4) * 20;
            if (exhaustSpread > 0) {
                particle.y += (Math.random() - 0.5) * exhaustSpread * deltaTime;
            }
        }
        
        return particle.life > 0 && particle.componentIndex < this.components.length;
    }

    drawParticle(particle) {
        const color = this.getVelocityColor(particle.velocity);
        // Keep particles fully visible until they reach the nozzle exit
        const alpha = particle.componentIndex < 4 ? 1.0 : Math.pow(particle.life, 0.6);
        
        this.ctx.save();
        
        // Draw motion trail
        if (particle.trail.length > 1) {
            this.ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', `, ${alpha * 0.2})`);
            this.ctx.lineWidth = particle.size * 0.7;
            this.ctx.lineCap = 'round';
            this.ctx.lineJoin = 'round';
            
            this.ctx.beginPath();
            this.ctx.moveTo(particle.trail[0].x, particle.trail[0].y);
            for (let i = 1; i < particle.trail.length; i++) {
                this.ctx.lineTo(particle.trail[i].x, particle.trail[i].y);
            }
            this.ctx.stroke();
        }
        
        // Draw particle with glow
        const glowSize = particle.velocity > 400 ? 12 : 8;
        this.ctx.shadowBlur = glowSize;
        this.ctx.shadowColor = color;
        this.ctx.fillStyle = color.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
        
        this.ctx.beginPath();
        this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Bright core for very fast particles
        if (particle.velocity > 500) {
            this.ctx.shadowBlur = 3;
            this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size * 0.4, 0, Math.PI * 2);
            this.ctx.fill();
        }
        
        this.ctx.restore();
    }

    animate(engineData) {
        const now = Date.now();
        const deltaTime = Math.min((now - this.lastTime) / 1000, 0.1);
        this.lastTime = now;
        
        // Get latest engine data from window
        const latestData = window.currentEngineData || engineData || {};
        
        // Clear canvas
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw engine components
        this.drawComponents(latestData);
        
        // Spawn new particles
        const rpm = latestData?.rpm || 8000;
        const airFlow = latestData?.corrected_air_flow || latestData?.air_flow || 50;
        const spawnCount = Math.floor(2 + (airFlow / 25) * (rpm / 8000));
        
        for (let i = 0; i < spawnCount; i++) {
            this.spawnParticle(latestData);
        }
        
        // Update and draw particles
        this.particles = this.particles.filter(particle => {
            const alive = this.updateParticle(particle, deltaTime, latestData);
            if (alive) {
                this.drawParticle(particle);
            }
            return alive;
        });
        
        // Draw legend
        this.drawLegend();
        
        this.animationId = requestAnimationFrame(() => this.animate(latestData));
    }

    drawLegend() {
        const legendX = this.width - 160;
        const legendY = this.height - 140;  // Moved to bottom
        const legendW = 150;
        const legendH = 120;
        
        this.ctx.save();
        
        // Background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.ctx.fillRect(legendX, legendY, legendW, legendH);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.strokeRect(legendX, legendY, legendW, legendH);
        
        // Title
        this.ctx.fillStyle = '#00d4ff';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.fillText('Flow Velocity', legendX + 10, legendY + 20);
        
        // Legend items
        const items = [
            { label: 'Slow (0-200 m/s)', color: this.getVelocityColor(100) },
            { label: 'Medium (200-400)', color: this.getVelocityColor(300) },
            { label: 'Fast (400-600)', color: this.getVelocityColor(500) },
            { label: 'Very Fast (600+)', color: this.getVelocityColor(700) }
        ];
        
        this.ctx.font = '10px Arial';
        items.forEach((item, i) => {
            const y = legendY + 40 + i * 20;
            
            // Color box
            this.ctx.fillStyle = item.color;
            this.ctx.fillRect(legendX + 10, y - 8, 20, 12);
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            this.ctx.strokeRect(legendX + 10, y - 8, 20, 12);
            
            // Label
            this.ctx.fillStyle = 'white';
            this.ctx.fillText(item.label, legendX + 35, y);
        });
        
        this.ctx.restore();
    }

    start() {
        if (!this.animationId) {
            this.lastTime = Date.now();
            this.animate(window.currentEngineData || {});
        }
    }

    stop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        const flowAnimator = new EngineFlowAnimator('engine-visualization');
        window.engineFlowAnimator = flowAnimator;
        console.log('NASA-style flow animation initialized with physics-based velocities');
    }, 500);
});
