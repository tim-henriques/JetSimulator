/**
 * Realistic Turbojet Engine Cross-Section Visualization
 * ======================================================
 * 
 * Based on actual turbojet geometry with curved surfaces
 * Particles follow realistic flow paths through the engine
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
        const centerY = this.height / 2;
        const scale = this.width / 1000;
        
        // Define engine geometry with realistic curves
        this.geometry = {
            // Outer casing (top)
            outerTop: [
                { x: 0, y: centerY - 50 },
                { x: 100, y: centerY - 70 },   // Inlet lip
                { x: 200, y: centerY - 85 },   // Compressor casing
                { x: 350, y: centerY - 90 },   // Combustor casing
                { x: 550, y: centerY - 85 },   // Turbine casing
                { x: 700, y: centerY - 70 },   // Nozzle start
                { x: 850, y: centerY - 40 },   // Nozzle throat
                { x: 1000, y: centerY - 50 }   // Nozzle exit
            ],
            // Outer casing (bottom)
            outerBottom: [
                { x: 0, y: centerY + 50 },
                { x: 100, y: centerY + 70 },
                { x: 200, y: centerY + 85 },
                { x: 350, y: centerY + 90 },
                { x: 550, y: centerY + 85 },
                { x: 700, y: centerY + 70 },
                { x: 850, y: centerY + 40 },
                { x: 1000, y: centerY + 50 }
            ],
            // Inner hub (top)
            innerTop: [
                { x: 150, y: centerY - 15 },   // Compressor hub start
                { x: 300, y: centerY - 25 },   // Compressor hub end
                { x: 450, y: centerY - 20 },   // Turbine hub start
                { x: 600, y: centerY - 15 }    // Turbine hub end
            ],
            // Inner hub (bottom)
            innerBottom: [
                { x: 150, y: centerY + 15 },
                { x: 300, y: centerY + 25 },
                { x: 450, y: centerY + 20 },
                { x: 600, y: centerY + 15 }
            ]
        };
        
        // Scale all geometry points
        for (let key in this.geometry) {
            this.geometry[key] = this.geometry[key].map(p => ({
                x: p.x * scale,
                y: p.y
            }));
        }
        
        // Define flow path stations
        this.stations = [
            { id: 0, name: 'INTAKE', x: 50 * scale, label: 'Station 0' },
            { id: 2, name: 'COMPRESSOR', x: 225 * scale, label: 'Station 2' },
            { id: 3, name: 'COMBUSTOR', x: 400 * scale, label: 'Station 3' },
            { id: 4, name: 'TURBINE', x: 575 * scale, label: 'Station 4' },
            { id: 5, name: 'NOZZLE', x: 850 * scale, label: 'Station 5' }
        ];
        
        this.scale = scale;
        this.centerY = centerY;
    }

    // Get Y position on outer casing at given X
    getOuterY(x, top = true) {
        const curve = top ? this.geometry.outerTop : this.geometry.outerBottom;
        
        // Find surrounding points
        for (let i = 0; i < curve.length - 1; i++) {
            if (x >= curve[i].x && x <= curve[i + 1].x) {
                // Linear interpolation
                const t = (x - curve[i].x) / (curve[i + 1].x - curve[i].x);
                return curve[i].y + t * (curve[i + 1].y - curve[i].y);
            }
        }
        return top ? this.centerY - 50 : this.centerY + 50;
    }

    // Get Y position on inner hub at given X
    getInnerY(x, top = true) {
        const curve = top ? this.geometry.innerTop : this.geometry.innerBottom;
        
        // Check if x is in hub range
        if (x < curve[0].x || x > curve[curve.length - 1].x) {
            return this.centerY; // No hub here
        }
        
        // Find surrounding points
        for (let i = 0; i < curve.length - 1; i++) {
            if (x >= curve[i].x && x <= curve[i + 1].x) {
                const t = (x - curve[i].x) / (curve[i + 1].x - curve[i].x);
                return curve[i].y + t * (curve[i + 1].y - curve[i].y);
            }
        }
        return this.centerY;
    }

    // Get flow path Y for particle at given X
    getFlowPathY(x, streamline = 0.5) {
        const outerY = streamline < 0.5 ? 
            this.getOuterY(x, true) : 
            this.getOuterY(x, false);
        const innerY = this.getInnerY(x, streamline < 0.5);
        
        // If no hub at this x, flow is between outer casings
        if (innerY === this.centerY && x < this.geometry.innerTop[0].x) {
            // Before compressor - open inlet
            const topY = this.getOuterY(x, true);
            const bottomY = this.getOuterY(x, false);
            return topY + streamline * (bottomY - topY);
        } else if (innerY === this.centerY && x > this.geometry.innerTop[this.geometry.innerTop.length - 1].x) {
            // After turbine - open nozzle
            const topY = this.getOuterY(x, true);
            const bottomY = this.getOuterY(x, false);
            return topY + streamline * (bottomY - topY);
        } else {
            // Between hub and casing
            if (streamline < 0.5) {
                // Top half
                const hubY = this.getInnerY(x, true);
                const casingY = this.getOuterY(x, true);
                return hubY + (streamline * 2) * (casingY - hubY);
            } else {
                // Bottom half
                const hubY = this.getInnerY(x, false);
                const casingY = this.getOuterY(x, false);
                return hubY + ((streamline - 0.5) * 2) * (casingY - hubY);
            }
        }
    }

    drawComponents(engineData) {
        const ctx = this.ctx;
        
        // Draw outer casing
        ctx.strokeStyle = '#4a90e2';
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(42, 59, 92, 0.3)';
        
        // Top casing
        ctx.beginPath();
        ctx.moveTo(this.geometry.outerTop[0].x, this.geometry.outerTop[0].y);
        for (let i = 1; i < this.geometry.outerTop.length; i++) {
            ctx.lineTo(this.geometry.outerTop[i].x, this.geometry.outerTop[i].y);
        }
        ctx.stroke();
        
        // Bottom casing
        ctx.beginPath();
        ctx.moveTo(this.geometry.outerBottom[0].x, this.geometry.outerBottom[0].y);
        for (let i = 1; i < this.geometry.outerBottom.length; i++) {
            ctx.lineTo(this.geometry.outerBottom[i].x, this.geometry.outerBottom[i].y);
        }
        ctx.stroke();
        
        // Draw inner hub (compressor/turbine shaft)
        ctx.strokeStyle = '#888';
        ctx.fillStyle = 'rgba(100, 100, 100, 0.5)';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(this.geometry.innerTop[0].x, this.geometry.innerTop[0].y);
        for (let i = 1; i < this.geometry.innerTop.length; i++) {
            ctx.lineTo(this.geometry.innerTop[i].x, this.geometry.innerTop[i].y);
        }
        for (let i = this.geometry.innerBottom.length - 1; i >= 0; i--) {
            ctx.lineTo(this.geometry.innerBottom[i].x, this.geometry.innerBottom[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Draw compressor blades
        this.drawCompressorBlades();
        
        // Draw combustor
        this.drawCombustor(engineData);
        
        // Draw turbine blades
        this.drawTurbineBlades();
        
        // Draw station labels
        this.drawStationLabels(engineData);
        
        // Draw afterburner if active
        if (engineData?.afterburner_active) {
            this.drawAfterburner();
        }
    }

    drawCompressorBlades() {
        const ctx = this.ctx;
        const stages = 8;
        const startX = this.geometry.innerTop[0].x;
        const endX = this.geometry.innerTop[1].x;
        
        ctx.strokeStyle = '#4a90e2';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.7;
        
        for (let stage = 0; stage < stages; stage++) {
            const x = startX + (stage / (stages - 1)) * (endX - startX);
            const topY = this.getInnerY(x, true);
            const bottomY = this.getInnerY(x, false);
            const outerTopY = this.getOuterY(x, true);
            const outerBottomY = this.getOuterY(x, false);
            
            // Rotor blades (angled forward)
            const bladeCount = 6;
            for (let b = 0; b < bladeCount; b++) {
                const t = b / (bladeCount - 1);
                const yTop = topY + t * (outerTopY - topY);
                const yBottom = bottomY + t * (outerBottomY - bottomY);
                
                ctx.beginPath();
                ctx.moveTo(x, yTop);
                ctx.lineTo(x + 8, yTop - 6);
                ctx.stroke();
                
                ctx.beginPath();
                ctx.moveTo(x, yBottom);
                ctx.lineTo(x + 8, yBottom + 6);
                ctx.stroke();
            }
            
            // Stator vanes (angled backward) between stages
            if (stage < stages - 1) {
                const vaneX = x + (endX - startX) / (stages - 1) / 2;
                ctx.globalAlpha = 0.5;
                for (let b = 0; b < bladeCount; b++) {
                    const t = b / (bladeCount - 1);
                    const vTopY = this.getInnerY(vaneX, true) + t * (this.getOuterY(vaneX, true) - this.getInnerY(vaneX, true));
                    const vBottomY = this.getInnerY(vaneX, false) + t * (this.getOuterY(vaneX, false) - this.getInnerY(vaneX, false));
                    
                    ctx.beginPath();
                    ctx.moveTo(vaneX, vTopY);
                    ctx.lineTo(vaneX - 6, vTopY - 5);
                    ctx.stroke();
                    
                    ctx.beginPath();
                    ctx.moveTo(vaneX, vBottomY);
                    ctx.lineTo(vaneX - 6, vBottomY + 5);
                    ctx.stroke();
                }
                ctx.globalAlpha = 0.7;
            }
        }
        
        ctx.globalAlpha = 1.0;
    }

    drawCombustor(engineData) {
        const ctx = this.ctx;
        const startX = this.geometry.innerTop[1].x + 20;
        const endX = this.geometry.innerTop[2].x - 20;
        const centerY = this.centerY;
        
        // Combustor liner
        ctx.strokeStyle = '#ff6600';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        
        const linerTopY = centerY - 60;
        const linerBottomY = centerY + 60;
        
        ctx.beginPath();
        ctx.moveTo(startX, linerTopY);
        ctx.lineTo(endX, linerTopY);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(startX, linerBottomY);
        ctx.lineTo(endX, linerBottomY);
        ctx.stroke();
        
        // Fuel injectors
        ctx.fillStyle = '#ff6600';
        ctx.globalAlpha = 0.8;
        const injectorCount = 8;
        for (let i = 0; i < injectorCount; i++) {
            const x = startX + 10 + (i / injectorCount) * (endX - startX - 20);
            ctx.beginPath();
            ctx.arc(x, linerTopY, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // Flame pattern
            if (engineData?.rpm > 1000) {
                ctx.strokeStyle = `rgba(255, ${100 + Math.random() * 100}, 0, ${0.3 + Math.random() * 0.3})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x, linerTopY + 4);
                ctx.lineTo(x + (Math.random() - 0.5) * 15, centerY + (Math.random() - 0.5) * 30);
                ctx.stroke();
            }
        }
        
        ctx.globalAlpha = 1.0;
    }

    drawTurbineBlades() {
        const ctx = this.ctx;
        const stages = 4;
        const startX = this.geometry.innerTop[2].x;
        const endX = this.geometry.innerTop[3].x;
        
        ctx.strokeStyle = '#ff9900';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.7;
        
        for (let stage = 0; stage < stages; stage++) {
            const x = startX + (stage / (stages - 1)) * (endX - startX);
            const topY = this.getInnerY(x, true);
            const bottomY = this.getInnerY(x, false);
            const outerTopY = this.getOuterY(x, true);
            const outerBottomY = this.getOuterY(x, false);
            
            // Turbine blades (angled backward - extracting energy)
            const bladeCount = 7;
            for (let b = 0; b < bladeCount; b++) {
                const t = b / (bladeCount - 1);
                const yTop = topY + t * (outerTopY - topY);
                const yBottom = bottomY + t * (outerBottomY - bottomY);
                
                ctx.beginPath();
                ctx.moveTo(x, yTop);
                ctx.lineTo(x - 10, yTop - 8);
                ctx.stroke();
                
                ctx.beginPath();
                ctx.moveTo(x, yBottom);
                ctx.lineTo(x - 10, yBottom + 8);
                ctx.stroke();
            }
        }
        
        ctx.globalAlpha = 1.0;
    }

    drawStationLabels(engineData) {
        const ctx = this.ctx;
        
        this.stations.forEach(station => {
            // Station name
            ctx.fillStyle = '#4a90e2';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(station.name, station.x, this.centerY - 100);
            
            // Station number
            ctx.fillStyle = '#ffffff';
            ctx.font = '11px Arial';
            ctx.fillText(station.label, station.x, this.centerY - 85);
            
            // Temperature
            const temp = this.getStationTemp(station.id, engineData);
            ctx.fillStyle = '#ffaa00';
            ctx.font = 'bold 12px Arial';
            ctx.fillText(`${Math.round(temp - 273.15)}°C`, station.x, this.centerY + 5);
        });
    }

    drawAfterburner() {
        const ctx = this.ctx;
        const startX = this.geometry.outerTop[6].x;
        const endX = this.geometry.outerTop[7].x;
        const time = Date.now() / 1000;
        
        // Afterburner flames
        for (let layer = 0; layer < 3; layer++) {
            ctx.globalAlpha = 0.4 - layer * 0.1;
            const gradient = ctx.createLinearGradient(startX, 0, endX + 100, 0);
            gradient.addColorStop(0, 'rgba(255, 200, 100, 0.8)');
            gradient.addColorStop(0.5, 'rgba(255, 100, 50, 0.6)');
            gradient.addColorStop(1, 'rgba(255, 50, 20, 0)');
            
            ctx.fillStyle = gradient;
            
            const topY = this.getOuterY(startX, true);
            const bottomY = this.getOuterY(startX, false);
            const flameWidth = (bottomY - topY) * (1 + layer * 0.2);
            const flameLength = 150 + layer * 30;
            
            ctx.beginPath();
            ctx.ellipse(
                startX + flameLength / 2, 
                this.centerY, 
                flameLength / 2, 
                flameWidth / 2, 
                0, 0, Math.PI * 2
            );
            ctx.fill();
        }
        
        ctx.globalAlpha = 1.0;
        
        // Label
        ctx.fillStyle = '#ff3300';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('AFTERBURNER', (startX + endX) / 2, this.centerY - 100);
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

    calculateVelocity(x, engineData) {
        const rpm = engineData?.rpm || 8000;
        const airFlow = engineData?.air_flow || 50;
        const thrust = engineData?.thrust || 40000;
        const afterburner = engineData?.afterburner_active || false;
        
        // Determine which station we're in
        let velocity = 100;
        
        if (x < this.stations[1].x) {
            // Inlet - accelerating
            velocity = 100 * Math.sqrt(airFlow / 50);
        } else if (x < this.stations[2].x) {
            // Compressor - slowing down due to compression
            velocity = 120 * (rpm / 8000) * Math.sqrt(airFlow / 50) * 0.8;
        } else if (x < this.stations[3].x) {
            // Combustor - expanding and accelerating
            velocity = 180 * Math.sqrt(airFlow / 50) * 1.2;
        } else if (x < this.stations[4].x) {
            // Turbine - high speed expansion
            velocity = 450 * (rpm / 8000) * Math.sqrt(airFlow / 50);
        } else {
            // Nozzle - maximum velocity
            velocity = 600 * Math.sqrt(thrust / 40000);
            if (afterburner) {
                velocity *= 1.8;
            }
        }
        
        return Math.max(50, velocity);
    }

    getVelocityColor(velocity) {
        const maxVel = 1000;
        const normalized = Math.min(1, velocity / maxVel);
        
        if (normalized < 0.25) {
            const t = normalized / 0.25;
            return `rgb(${Math.round(100 + 155 * t)}, 255, ${Math.round(100 * (1 - t))})`;
        } else if (normalized < 0.5) {
            const t = (normalized - 0.25) / 0.25;
            return `rgb(255, ${Math.round(255 - 100 * t)}, 0)`;
        } else if (normalized < 0.75) {
            const t = (normalized - 0.5) / 0.25;
            return `rgb(255, ${Math.round(155 - 100 * t)}, 0)`;
        } else {
            const t = (normalized - 0.75) / 0.25;
            return `rgb(255, ${Math.round(55 - 55 * t)}, 0)`;
        }
    }

    spawnParticle(engineData) {
        const airFlow = engineData?.corrected_air_flow || engineData?.air_flow || 50;
        const rpm = engineData?.rpm || 8000;
        
        const spawnChance = Math.min(1.0, (airFlow / 50) * (rpm / 8000) * 0.8);
        
        if (Math.random() < spawnChance) {
            const startX = this.geometry.outerTop[0].x;
            const streamline = Math.random(); // Random streamline position (0 = top, 1 = bottom)
            
            this.particles.push({
                x: startX - 10,
                y: this.getFlowPathY(startX, streamline),
                streamline: streamline,
                velocity: this.calculateVelocity(startX, engineData),
                size: 2.5 + Math.random() * 1.5,
                life: 1.0,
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
        
        // Calculate velocity based on position
        particle.velocity = this.calculateVelocity(particle.x, engineData);
        
        // Move particle
        const pixelsPerSecond = particle.velocity * 0.4;
        const deltaX = (pixelsPerSecond / 60) * deltaTime * 60;
        particle.x += deltaX;
        
        // Follow flow path
        const targetY = this.getFlowPathY(particle.x, particle.streamline);
        particle.y = particle.y * 0.7 + targetY * 0.3; // Smooth interpolation
        
        // Add turbulence in combustor
        if (particle.x > this.stations[2].x && particle.x < this.stations[3].x) {
            particle.y += (Math.random() - 0.5) * 3;
        }
        
        // Fade out in nozzle
        const nozzleStart = this.stations[4].x;
        const nozzleEnd = this.geometry.outerTop[7].x;
        if (particle.x > nozzleStart) {
            const nozzleProgress = (particle.x - nozzleStart) / (nozzleEnd - nozzleStart);
            particle.life = 1.0 - Math.max(0, nozzleProgress - 0.6) / 0.4;
        }
        
        // Afterburner size increase
        if (particle.x > nozzleStart && engineData?.afterburner_active) {
            particle.size = Math.min(particle.size * 1.01, 5);
        }
        
        return particle.life > 0 && particle.x < this.width + 50;
    }

    drawParticle(particle) {
        const color = this.getVelocityColor(particle.velocity);
        const alpha = Math.pow(particle.life, 0.6);
        
        this.ctx.save();
        
        // Draw motion trail
        if (particle.trail.length > 1) {
            this.ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', `, ${alpha * 0.2})`);
            this.ctx.lineWidth = particle.size * 0.7;
            this.ctx.lineCap = 'round';
            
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
        
        const latestData = window.currentEngineData || engineData || {};
        
        // Clear canvas
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw engine components
        this.drawComponents(latestData);
        
        // Spawn new particles (reduced density)
        const rpm = latestData?.rpm || 8000;
        const airFlow = latestData?.corrected_air_flow || latestData?.air_flow || 50;
        const spawnCount = Math.floor(1 + (airFlow / 50) * (rpm / 8000));
        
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
        
        this.animationId = requestAnimationFrame(() => this.animate(latestData));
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
        console.log('Realistic turbojet cross-section visualization initialized');
    }, 500);
});
