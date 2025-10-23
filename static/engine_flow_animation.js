/**
 * NASA-Style Animated Flow Visualization for Jet Engine
 * ======================================================
 * 
 * Draws engine components and animated particles showing air/gas flow
 * Color-coded by velocity: Green (slow) -> Yellow (medium) -> Red (fast)
 * Similar to NASA Glenn's EngineSim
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
        this.canvas.height = rect.height * 0.7; // Take 70% of container height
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
                velocity: 100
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
                velocity: 200,
                hasBlades: true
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
                velocity: 120,
                hasFuel: true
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
                velocity: 300,
                hasBlades: true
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
                velocity: 600
            }
        ];
        
        this.scaleX = scaleX;
        this.scaleY = scaleY;
    }

    getVelocityColor(velocity) {
        const maxVel = 800;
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
                // Multiple compressor stages (rotor-stator pairs)
                ctx.strokeStyle = comp.strokeColor;
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.6;
                
                const stages = 4; // Multi-stage compressor
                for (let stage = 0; stage < stages; stage++) {
                    const stageX = x + (stage + 0.5) * (w / stages);
                    const bladeCount = 5;
                    
                    // Rotor blades (angled forward)
                    for (let i = 0; i < bladeCount; i++) {
                        const bladeY = y + 15 + (i * (h - 30) / (bladeCount - 1));
                        ctx.beginPath();
                        ctx.moveTo(stageX - 3, bladeY);
                        ctx.lineTo(stageX + 3, bladeY + 8);
                        ctx.stroke();
                    }
                    
                    // Stator vanes (angled backward) - between stages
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
                
                // Compressor shaft (center)
                ctx.globalAlpha = 0.3;
                ctx.fillStyle = '#888';
                ctx.fillRect(x, comp.y - 3, w, 6);
                
                ctx.globalAlpha = 1;
            }
            
            if (comp.id === 'combustor') {
                // Fuel injectors (top)
                ctx.fillStyle = '#ff6600';
                for (let i = 0; i < 9; i++) {
                    const fuelX = x + (i + 1) * (w / 10);
                    ctx.beginPath();
                    ctx.arc(fuelX, y + 12, 3, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Fuel spray lines
                    ctx.strokeStyle = '#ff6600';
                    ctx.globalAlpha = 0.3;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(fuelX, y + 15);
                    ctx.lineTo(fuelX + (Math.random() - 0.5) * 10, y + 30);
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
                
                // Flame holders (V-shaped)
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
                
                // Combustion liner (inner wall)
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
                // Multiple turbine stages
                ctx.strokeStyle = comp.strokeColor;
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.6;
                
                const stages = 3; // Multi-stage turbine
                for (let stage = 0; stage < stages; stage++) {
                    const stageX = x + (stage + 0.5) * (w / stages);
                    const bladeCount = 6;
                    
                    // Turbine blades (angled backward for extraction)
                    for (let i = 0; i < bladeCount; i++) {
                        const bladeY = y + 15 + (i * (h - 30) / (bladeCount - 1));
                        ctx.beginPath();
                        ctx.moveTo(stageX, bladeY);
                        ctx.lineTo(stageX - 5, bladeY + 10);
                        ctx.stroke();
                    }
                    
                    // Stator vanes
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
                
                // Turbine shaft (center)
                ctx.globalAlpha = 0.3;
                ctx.fillStyle = '#aa6600';
                ctx.fillRect(x, comp.y - 4, w, 8);
                
                ctx.globalAlpha = 1;
            }
            
            if (comp.id === 'nozzle') {
                // Nozzle throat (narrowest point)
                const throatX = x + w * 0.4;
                ctx.strokeStyle = '#6699ff';
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.moveTo(throatX, y + h * 0.3);
                ctx.lineTo(throatX, y + h * 0.7);
                ctx.stroke();
                
                // Expansion lines (shock diamonds)
                ctx.globalAlpha = 0.3;
                for (let i = 0; i < 4; i++) {
                    const lineX = throatX + (i + 1) * (w * 0.6 / 5);
                    ctx.beginPath();
                    ctx.moveTo(lineX, y + h * 0.1 + i * 5);
                    ctx.lineTo(lineX, y + h * 0.9 - i * 5);
                    ctx.stroke();
                }
                
                ctx.globalAlpha = 1;
            }
            
            if (comp.id === 'inlet') {
                // Inlet guide vanes (IGV) - straighten incoming air
                ctx.strokeStyle = comp.strokeColor;
                ctx.lineWidth = 2;
                ctx.globalAlpha = 0.5;
                
                const vaneCount = 4;
                for (let i = 0; i < vaneCount; i++) {
                    const vaneX = x + (i + 1) * (w / (vaneCount + 1));
                    // Vertical guide vanes
                    ctx.beginPath();
                    ctx.moveTo(vaneX, y + 20);
                    ctx.lineTo(vaneX - 2, y + h - 20);
                    ctx.stroke();
                }
                
                // Inlet lip (front edge) - rounded intake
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
            const nozzle = this.components[4]; // Nozzle component
            const abX = nozzle.x + nozzle.width;
            const abY = nozzle.y - nozzle.height / 2;
            const abW = 80 * this.scaleX;
            const abH = nozzle.height;
            
            // Afterburner glow
            const gradient = ctx.createLinearGradient(abX, 0, abX + abW, 0);
            gradient.addColorStop(0, 'rgba(255, 100, 0, 0.8)');
            gradient.addColorStop(0.5, 'rgba(255, 200, 0, 0.6)');
            gradient.addColorStop(1, 'rgba(255, 200, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(abX, abY, abW, abH);
            
            // Label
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
        const airFlow = engineData?.corrected_air_flow || 50;
        const rpm = engineData?.rpm || 8000;
        
        // More particles at higher RPM
        const spawnChance = Math.min(1.0, (airFlow / 50) * (rpm / 8000));
        
        if (Math.random() < spawnChance) {
            const inlet = this.components[0];
            const spread = inlet.height * 0.5;
            
            this.particles.push({
                x: inlet.x - 20,
                y: inlet.y + (Math.random() - 0.5) * spread,
                velocity: inlet.velocity,
                baseVelocity: inlet.velocity,
                size: 2.5 + Math.random() * 1.5,
                life: 1.0,
                componentIndex: 0,
                yOffset: (Math.random() - 0.5) * 1.5,
                trail: []
            });
        }
    }

    updateParticle(particle, deltaTime, engineData) {
        const rpm = engineData?.rpm || 8000;
        const thrust = engineData?.thrust || 40000;
        const afterburner = engineData?.afterburner_active || false;
        
        // Advanced controls from the Advanced tab
        const compressorPR = engineData?.compressor_pr || 12.0; // Compressor Pressure Ratio
        const fuelFlow = engineData?.fuel_flow || 1.5; // Fuel Flow Rate (kg/s)
        const airFlow = engineData?.air_flow || 50.0; // Air Flow Rate (kg/s)
        
        // Calculate factors based on advanced controls
        const rpmFactor = Math.max(0.3, rpm / 8000);
        const compressorFactor = Math.max(0.5, compressorPR / 12.0); // Higher PR = faster compression
        const fuelFactor = Math.max(0.3, fuelFlow / 1.5); // More fuel = hotter/faster
        const airFlowFactor = Math.max(0.5, airFlow / 50.0); // More air = more mass flow
        const thrustFactor = Math.max(0.5, thrust / 40000);
        
        // Store trail positions
        particle.trail.push({ x: particle.x, y: particle.y });
        if (particle.trail.length > 8) {
            particle.trail.shift();
        }
        
        // Smooth velocity changes based on component
        const currentComp = this.components[particle.componentIndex];
        const nextComp = this.components[particle.componentIndex + 1];
        
        // Check if entering next component
        if (nextComp && particle.x > nextComp.x) {
            particle.componentIndex++;
            
            // Set target velocity based on component
            let targetVel = nextComp.velocity;
            
            // Apply engine state factors with advanced controls
            if (particle.componentIndex === 1) {
                // Compressor - scales with RPM and Compressor PR
                targetVel *= rpmFactor * compressorFactor;
            } else if (particle.componentIndex === 2) {
                // Combustor - scales with fuel flow and air flow
                targetVel *= fuelFactor * airFlowFactor;
                particle.yOffset = (Math.random() - 0.5) * 6 * fuelFactor; // More fuel = more turbulence
            } else if (particle.componentIndex === 3) {
                // Turbine - high velocity from expansion (affected by fuel and air)
                targetVel *= fuelFactor * airFlowFactor * 1.2;
                particle.yOffset = (Math.random() - 0.5) * 3;
            } else if (particle.componentIndex === 4) {
                // Nozzle - maximum acceleration (all factors combined)
                targetVel *= thrustFactor * airFlowFactor * 1.5;
                
                // AFTERBURNER BOOST
                if (afterburner) {
                    targetVel *= 2.0 * fuelFactor; // Afterburner scales with fuel!
                    particle.size *= 1.3; // Bigger particles
                }
                
                particle.yOffset = (Math.random() - 0.5) * 2;
            }
            
            particle.baseVelocity = targetVel;
        }
        
        // Smooth velocity interpolation
        particle.velocity = particle.velocity * 0.9 + particle.baseVelocity * 0.1;
        
        // Move particle with smooth acceleration
        const speed = particle.velocity / 40;
        particle.x += speed * deltaTime * 60;
        particle.y += particle.yOffset * deltaTime * 8;
        
        // Slower fade for better visibility
        particle.life -= deltaTime * 0.25;
        
        // Expand exhaust particles
        if (particle.componentIndex >= 4) {
            particle.y += (Math.random() - 0.5) * deltaTime * 15; // Exhaust expansion
        }
        
        return particle.life > 0 && particle.x < this.width + 100;
    }

    drawParticle(particle) {
        const color = this.getVelocityColor(particle.velocity);
        const alpha = Math.pow(particle.life, 0.7); // Smoother fade
        
        this.ctx.save();
        
        // Draw motion trail
        if (particle.trail.length > 1) {
            this.ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', `, ${alpha * 0.15})`);
            this.ctx.lineWidth = particle.size * 0.8;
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
        const glowSize = particle.velocity > 500 ? 15 : 10;
        this.ctx.shadowBlur = glowSize;
        this.ctx.shadowColor = color;
        this.ctx.fillStyle = color.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
        
        // Main particle
        this.ctx.beginPath();
        this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Bright core for fast particles
        if (particle.velocity > 500) {
            this.ctx.shadowBlur = 5;
            this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.6})`;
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
        
        // Clear canvas
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw engine components
        this.drawComponents(engineData);
        
        // Spawn new particles (more at higher RPM/airflow)
        const rpm = engineData?.rpm || 8000;
        const airFlow = engineData?.corrected_air_flow || 50;
        const spawnCount = Math.floor(3 + (airFlow / 20) * (rpm / 8000));
        
        for (let i = 0; i < spawnCount; i++) {
            this.spawnParticle(engineData);
        }
        
        // Update and draw particles
        this.particles = this.particles.filter(particle => {
            const alive = this.updateParticle(particle, deltaTime, engineData);
            if (alive) {
                this.drawParticle(particle);
            }
            return alive;
        });
        
        // Draw legend
        this.drawLegend();
        
        this.animationId = requestAnimationFrame(() => this.animate(engineData));
    }

    drawLegend() {
        const legendX = this.width - 160;
        const legendY = 20;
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
        console.log('NASA-style flow animation initialized');
    }, 500);
});
