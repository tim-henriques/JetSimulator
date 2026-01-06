/**
 * Realistic Turbojet Engine Cross-Section Visualization
 * ======================================================
 * 
 * Based on actual turbojet geometry with curved surfaces
 * Particles follow realistic flow paths through the engine
 * Color-coded by velocity: Green (slow) -> Yellow (medium) -> Red (fast)
 * 
 * FIXED: No overlapping lines, smooth animations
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
        this.frameCount = 0;
        
        // Smooth animation state
        this.bladeRotation = 0;
        this.flamePhase = 0;
        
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
        
        // Define engine geometry with realistic curves - add margin for labels
        const topMargin = 35; // Extra margin for station labels
        
        this.geometry = {
            // Outer casing (top) - moved down to make room for labels
            outerTop: [
                { x: 0, y: centerY - 50 + topMargin * 0.3 },
                { x: 100, y: centerY - 65 + topMargin * 0.3 },
                { x: 200, y: centerY - 75 + topMargin * 0.3 },
                { x: 350, y: centerY - 80 + topMargin * 0.3 },
                { x: 550, y: centerY - 75 + topMargin * 0.3 },
                { x: 700, y: centerY - 60 + topMargin * 0.3 },
                { x: 850, y: centerY - 35 + topMargin * 0.3 },
                { x: 1000, y: centerY - 45 + topMargin * 0.3 }
            ],
            // Outer casing (bottom)
            outerBottom: [
                { x: 0, y: centerY + 50 + topMargin * 0.3 },
                { x: 100, y: centerY + 65 + topMargin * 0.3 },
                { x: 200, y: centerY + 75 + topMargin * 0.3 },
                { x: 350, y: centerY + 80 + topMargin * 0.3 },
                { x: 550, y: centerY + 75 + topMargin * 0.3 },
                { x: 700, y: centerY + 60 + topMargin * 0.3 },
                { x: 850, y: centerY + 35 + topMargin * 0.3 },
                { x: 1000, y: centerY + 45 + topMargin * 0.3 }
            ],
            // Inner hub (top) - continuous through combustor
            innerTop: [
                { x: 150, y: centerY - 12 + topMargin * 0.3 },
                { x: 250, y: centerY - 18 + topMargin * 0.3 },
                { x: 350, y: centerY - 15 + topMargin * 0.3 },  // Combustor middle
                { x: 450, y: centerY - 16 + topMargin * 0.3 },
                { x: 550, y: centerY - 14 + topMargin * 0.3 },
                { x: 650, y: centerY - 10 + topMargin * 0.3 }
            ],
            // Inner hub (bottom) - continuous through combustor
            innerBottom: [
                { x: 150, y: centerY + 12 + topMargin * 0.3 },
                { x: 250, y: centerY + 18 + topMargin * 0.3 },
                { x: 350, y: centerY + 15 + topMargin * 0.3 },  // Combustor middle
                { x: 450, y: centerY + 16 + topMargin * 0.3 },
                { x: 550, y: centerY + 14 + topMargin * 0.3 },
                { x: 650, y: centerY + 10 + topMargin * 0.3 }
            ]
        };
        
        // Scale all geometry points
        for (let key in this.geometry) {
            this.geometry[key] = this.geometry[key].map(p => ({
                x: p.x * scale,
                y: p.y
            }));
        }
        
        // Define flow path stations with better positioning
        this.stations = [
            { id: 0, name: 'INTAKE', x: 50 * scale, label: 'Station 0' },
            { id: 2, name: 'COMPRESSOR', x: 225 * scale, label: 'Station 2' },
            { id: 3, name: 'COMBUSTOR', x: 400 * scale, label: 'Station 3' },
            { id: 4, name: 'TURBINE', x: 575 * scale, label: 'Station 4' },
            { id: 5, name: 'NOZZLE', x: 850 * scale, label: 'Station 5' }
        ];
        
        this.scale = scale;
        this.centerY = centerY + topMargin * 0.3;
        this.topMargin = topMargin;
    }

    // Get Y position on outer casing at given X
    getOuterY(x, top = true) {
        const curve = top ? this.geometry.outerTop : this.geometry.outerBottom;
        
        // Find surrounding points
        for (let i = 0; i < curve.length - 1; i++) {
            if (x >= curve[i].x && x <= curve[i + 1].x) {
                // Smooth cubic interpolation
                const t = (x - curve[i].x) / (curve[i + 1].x - curve[i].x);
                const smoothT = t * t * (3 - 2 * t); // Smoothstep
                return curve[i].y + smoothT * (curve[i + 1].y - curve[i].y);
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
                const smoothT = t * t * (3 - 2 * t);
                return curve[i].y + smoothT * (curve[i + 1].y - curve[i].y);
            }
        }
        return this.centerY;
    }

    // Get flow path Y for particle at given X - fully continuous
    getFlowPathY(x, streamline = 0.5) {
        const topCasing = this.getOuterY(x, true);
        const bottomCasing = this.getOuterY(x, false);
        
        // Simple continuous flow - particles spread across the full height
        // This creates a smooth flow from intake through entire engine
        return topCasing + streamline * (bottomCasing - topCasing);
    }

    drawComponents(engineData) {
        const ctx = this.ctx;
        
        // Draw outer casing with smooth curves
        ctx.strokeStyle = '#4a90e2';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        // Top casing - use quadratic curves for smoothness
        ctx.beginPath();
        ctx.moveTo(this.geometry.outerTop[0].x, this.geometry.outerTop[0].y);
        for (let i = 1; i < this.geometry.outerTop.length; i++) {
            const prev = this.geometry.outerTop[i - 1];
            const curr = this.geometry.outerTop[i];
            const midX = (prev.x + curr.x) / 2;
            const midY = (prev.y + curr.y) / 2;
            ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
        }
        ctx.lineTo(this.geometry.outerTop[this.geometry.outerTop.length - 1].x, 
                   this.geometry.outerTop[this.geometry.outerTop.length - 1].y);
        ctx.stroke();
        
        // Bottom casing
        ctx.beginPath();
        ctx.moveTo(this.geometry.outerBottom[0].x, this.geometry.outerBottom[0].y);
        for (let i = 1; i < this.geometry.outerBottom.length; i++) {
            const prev = this.geometry.outerBottom[i - 1];
            const curr = this.geometry.outerBottom[i];
            const midX = (prev.x + curr.x) / 2;
            const midY = (prev.y + curr.y) / 2;
            ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
        }
        ctx.lineTo(this.geometry.outerBottom[this.geometry.outerBottom.length - 1].x, 
                   this.geometry.outerBottom[this.geometry.outerBottom.length - 1].y);
        ctx.stroke();
        
        // Draw inner hub (compressor/turbine shaft) with gradient
        const hubGradient = ctx.createLinearGradient(
            this.geometry.innerTop[0].x, 0,
            this.geometry.innerTop[this.geometry.innerTop.length - 1].x, 0
        );
        hubGradient.addColorStop(0, 'rgba(80, 80, 90, 0.8)');
        hubGradient.addColorStop(0.5, 'rgba(100, 100, 110, 0.9)');
        hubGradient.addColorStop(1, 'rgba(80, 80, 90, 0.8)');
        
        ctx.fillStyle = hubGradient;
        ctx.strokeStyle = '#666';
        ctx.lineWidth = 1.5;
        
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
        
        // Draw compressor blades (clean, non-overlapping)
        this.drawCompressorBlades(engineData);
        
        // Draw combustor
        this.drawCombustor(engineData);
        
        // Draw turbine blades (clean, non-overlapping)
        this.drawTurbineBlades(engineData);
        
        // Draw station labels (properly positioned)
        this.drawStationLabels(engineData);
        
        // Draw afterburner if active
        if (engineData?.afterburner_active) {
            this.drawAfterburner();
        }
    }

    drawCompressorBlades(engineData) {
        const ctx = this.ctx;
        const stages = 4; // Clean number of stages
        // Compressor spans from first to second point of hub
        const startX = this.geometry.innerTop[0].x;
        const endX = this.geometry.innerTop[2].x; // Up to combustor area
        const stageSpacing = (endX - startX) / (stages + 1);
        
        const rpm = engineData?.rpm || 8000;
        this.bladeRotation += (rpm / 8000) * 0.05;
        
        ctx.lineCap = 'round';
        
        for (let stage = 1; stage <= stages; stage++) {
            const x = startX + stage * stageSpacing;
            const topY = this.getInnerY(x, true);
            const bottomY = this.getInnerY(x, false);
            const outerTopY = this.getOuterY(x, true);
            const outerBottomY = this.getOuterY(x, false);
            
            // Draw rotor blades (rotating with animation)
            const bladeCount = 4; // Reduced for clarity
            const rotationOffset = this.bladeRotation * stage;
            
            // Blade color gradient based on stage
            const stageProgress = stage / stages;
            const blueIntensity = Math.round(150 + stageProgress * 100);
            ctx.strokeStyle = `rgba(74, ${blueIntensity}, 226, 0.8)`;
            ctx.lineWidth = 2;
            
            for (let b = 0; b < bladeCount; b++) {
                const angle = (b / bladeCount) * Math.PI + rotationOffset;
                const bladeLength = 0.85;
                
                // Top blades
                const yTopStart = topY;
                const yTopEnd = topY + (outerTopY - topY) * bladeLength;
                const offsetX = Math.sin(angle) * 4;
                
                ctx.beginPath();
                ctx.moveTo(x + offsetX * 0.3, yTopStart);
                ctx.lineTo(x + offsetX, yTopEnd);
                ctx.stroke();
                
                // Bottom blades (mirror)
                const yBottomStart = bottomY;
                const yBottomEnd = bottomY + (outerBottomY - bottomY) * bladeLength;
                
                ctx.beginPath();
                ctx.moveTo(x + offsetX * 0.3, yBottomStart);
                ctx.lineTo(x + offsetX, yBottomEnd);
                ctx.stroke();
            }
            
            // Draw stator vanes between stages (fixed, not rotating)
            if (stage < stages) {
                const vaneX = x + stageSpacing / 2;
                ctx.strokeStyle = 'rgba(100, 140, 180, 0.5)';
                ctx.lineWidth = 1.5;
                
                // Just draw simple vertical lines for stators
                const vTopY = this.getInnerY(vaneX, true);
                const vBottomY = this.getInnerY(vaneX, false);
                const vOuterTopY = this.getOuterY(vaneX, true);
                const vOuterBottomY = this.getOuterY(vaneX, false);
                
                // Top stator
                    ctx.beginPath();
                    ctx.moveTo(vaneX, vTopY);
                ctx.lineTo(vaneX - 3, vOuterTopY * 0.85 + vTopY * 0.15);
                    ctx.stroke();
                    
                // Bottom stator
                    ctx.beginPath();
                    ctx.moveTo(vaneX, vBottomY);
                ctx.lineTo(vaneX - 3, vOuterBottomY * 0.85 + vBottomY * 0.15);
                    ctx.stroke();
            }
        }
    }

    drawCombustor(engineData) {
        const ctx = this.ctx;
        // Combustor is in the middle section
        const startX = this.geometry.innerTop[2].x; // After compressor
        const endX = this.geometry.innerTop[3].x;   // Before turbine
        
        // Combustor liner
        ctx.strokeStyle = 'rgba(255, 102, 0, 0.6)';
        ctx.lineWidth = 1.5;
        
        const linerTopY = this.centerY - 55;
        const linerBottomY = this.centerY + 55;
        
        // Draw liner with dashed pattern
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(startX, linerTopY);
        ctx.lineTo(endX, linerTopY);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(startX, linerBottomY);
        ctx.lineTo(endX, linerBottomY);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Fuel injectors - evenly spaced
        const injectorCount = 6;
        const injectorSpacing = (endX - startX - 20) / (injectorCount - 1);
        
        for (let i = 0; i < injectorCount; i++) {
            const x = startX + 10 + i * injectorSpacing;
            
            // Injector dot
            ctx.fillStyle = '#ff6600';
            ctx.beginPath();
            ctx.arc(x, linerTopY, 3, 0, Math.PI * 2);
            ctx.fill();
            
            // Smooth flame pattern (only when engine running)
            if (engineData?.thrust > 1000) {
                this.drawFlameSprite(ctx, x, linerTopY + 5, engineData);
            }
        }
    }
    
    drawFlameSprite(ctx, x, y, engineData) {
        const thrust = engineData?.thrust || 10000;
        const intensity = Math.min(1, thrust / 50000);
        
        // Smooth animated flame using sine waves
        this.flamePhase += 0.02;
        
        const flameHeight = 30 + intensity * 40;
        const flameWidth = 8 + intensity * 6;
        
        // Create flame gradient
        const gradient = ctx.createLinearGradient(x, y, x, y + flameHeight);
        gradient.addColorStop(0, `rgba(255, 200, 100, ${0.8 * intensity})`);
        gradient.addColorStop(0.3, `rgba(255, 120, 50, ${0.6 * intensity})`);
        gradient.addColorStop(0.7, `rgba(255, 60, 20, ${0.3 * intensity})`);
        gradient.addColorStop(1, 'rgba(255, 30, 10, 0)');
        
        ctx.fillStyle = gradient;
        
        // Draw smooth flame shape
        ctx.beginPath();
        ctx.moveTo(x - flameWidth / 2, y);
        
        // Use bezier curves for smooth flame edges
        const waveOffset = Math.sin(this.flamePhase + x * 0.1) * 3;
        const midY = y + flameHeight * 0.5;
        
        ctx.bezierCurveTo(
            x - flameWidth / 2 + waveOffset, midY,
            x - 2 + waveOffset * 0.5, y + flameHeight * 0.8,
            x, y + flameHeight
        );
        ctx.bezierCurveTo(
            x + 2 - waveOffset * 0.5, y + flameHeight * 0.8,
            x + flameWidth / 2 - waveOffset, midY,
            x + flameWidth / 2, y
        );
        ctx.closePath();
        ctx.fill();
    }

    drawTurbineBlades(engineData) {
        const ctx = this.ctx;
        const stages = 3; // Reduced for clarity
        // Turbine is after the combustor
        const startX = this.geometry.innerTop[3].x + 10;
        const endX = this.geometry.innerTop[this.geometry.innerTop.length - 1].x - 10;
        const stageSpacing = (endX - startX) / (stages + 1);
        
        const rpm = engineData?.rpm || 8000;
        
        ctx.lineCap = 'round';
        
        for (let stage = 1; stage <= stages; stage++) {
            const x = startX + stage * stageSpacing;
            const topY = this.getInnerY(x, true);
            const bottomY = this.getInnerY(x, false);
            const outerTopY = this.getOuterY(x, true);
            const outerBottomY = this.getOuterY(x, false);
            
            // Turbine blade color (orange/yellow for hot section)
            const stageProgress = stage / stages;
            ctx.strokeStyle = `rgba(255, ${140 + stageProgress * 50}, ${50 + stageProgress * 30}, 0.8)`;
            ctx.lineWidth = 2.5;
            
            // Draw blades
            const bladeCount = 5;
            const rotationOffset = -this.bladeRotation * stage * 0.8; // Counter-rotate
            
            for (let b = 0; b < bladeCount; b++) {
                const angle = (b / bladeCount) * Math.PI + rotationOffset;
                const bladeLength = 0.9;
                const offsetX = Math.sin(angle) * 6;
                
                // Top blades (angled backward for energy extraction)
                const yTopStart = topY;
                const yTopEnd = topY + (outerTopY - topY) * bladeLength;
                
                ctx.beginPath();
                ctx.moveTo(x + offsetX * 0.2, yTopStart);
                ctx.lineTo(x + offsetX - 4, yTopEnd);
                ctx.stroke();
                
                // Bottom blades
                const yBottomStart = bottomY;
                const yBottomEnd = bottomY + (outerBottomY - bottomY) * bladeLength;
                
                ctx.beginPath();
                ctx.moveTo(x + offsetX * 0.2, yBottomStart);
                ctx.lineTo(x + offsetX - 4, yBottomEnd);
                ctx.stroke();
            }
        }
    }

    drawStationLabels(engineData) {
        const ctx = this.ctx;
        
        // Calculate label Y position (above the engine, not cut off)
        const labelY = 22; // Fixed position from top
        const sublabelY = labelY + 14;
        
        this.stations.forEach(station => {
            // Station name with shadow for readability
            ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
            ctx.shadowBlur = 4;
            ctx.fillStyle = '#4a90e2';
            ctx.font = 'bold 12px Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(station.name, station.x, labelY);
            
            // Station number
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.font = '10px Arial, sans-serif';
            ctx.fillText(station.label, station.x, sublabelY);
            
            ctx.shadowBlur = 0;
            
            // Temperature - position BELOW the engine, not on the hub
            const temp = this.getStationTemp(station.id, engineData);
            const tempY = this.centerY + 85; // Below the engine
            
            // Temperature color based on value
            const tempColor = this.getTemperatureColor(temp);
            ctx.fillStyle = tempColor;
            ctx.font = 'bold 11px Arial, sans-serif';
            ctx.fillText(`${Math.round(temp - 273.15)}°C`, station.x, tempY);
        });
    }
    
    getTemperatureColor(temp) {
        if (temp < 400) return '#4a9eff';      // Cold - blue
        if (temp < 700) return '#7ac4ff';      // Cool - light blue
        if (temp < 1000) return '#ffc107';     // Warm - yellow
        if (temp < 1400) return '#ff9800';     // Hot - orange
        return '#ff5722';                       // Very hot - red-orange
    }

    drawAfterburner() {
        const ctx = this.ctx;
        const startX = this.geometry.outerTop[6].x;
        const endX = this.geometry.outerTop[7].x;
        
        // Animated afterburner flames
        const time = Date.now() / 100;
        
        for (let layer = 0; layer < 3; layer++) {
            ctx.globalAlpha = 0.5 - layer * 0.12;
            
            const gradient = ctx.createLinearGradient(startX, 0, endX + 120, 0);
            gradient.addColorStop(0, 'rgba(255, 220, 150, 0.9)');
            gradient.addColorStop(0.3, 'rgba(255, 150, 80, 0.7)');
            gradient.addColorStop(0.6, 'rgba(255, 80, 40, 0.4)');
            gradient.addColorStop(1, 'rgba(255, 40, 20, 0)');
            
            ctx.fillStyle = gradient;
            
            const topY = this.getOuterY(startX, true);
            const bottomY = this.getOuterY(startX, false);
            const flameHeight = (bottomY - topY) * (0.8 + layer * 0.15);
            const flameLength = 130 + layer * 25 + Math.sin(time + layer) * 8;
            
            ctx.beginPath();
            ctx.ellipse(
                startX + flameLength / 2, 
                this.centerY, 
                flameLength / 2, 
                flameHeight / 2, 
                0, 0, Math.PI * 2
            );
            ctx.fill();
        }
        
        ctx.globalAlpha = 1.0;
        
        // Afterburner label
        ctx.fillStyle = '#ff4400';
        ctx.font = 'bold 11px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(255, 100, 0, 0.5)';
        ctx.shadowBlur = 6;
        ctx.fillText('AFTERBURNER', (startX + endX) / 2, 22);
        ctx.shadowBlur = 0;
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
        
        // UNIFORM velocity across the engine for consistent particle density
        // Slight variations for visual interest, but NOT enough to thin out particles
        let velocity = 60;
        const rpmFactor = 0.8 + 0.4 * (rpm / 15000); // Range 0.8 to 1.2
        const flowFactor = 0.9 + 0.2 * (airFlow / 100); // Range 0.9 to 1.1
        
        if (x < this.stations[1].x) {
            // Inlet
            velocity = 50 * flowFactor;
        } else if (x < this.stations[2].x) {
            // Compressor
            velocity = 55 * rpmFactor * flowFactor;
        } else if (x < this.stations[3].x) {
            // Combustor
            velocity = 60 * flowFactor;
        } else if (x < this.stations[4].x) {
            // Turbine
            velocity = 65 * rpmFactor * flowFactor;
        } else {
            // Nozzle - slightly faster but not too much
            velocity = 70 * flowFactor;
            if (afterburner) {
                velocity *= 1.2;
            }
        }
        
        return Math.max(40, velocity);
    }

    getVelocityColor(velocity) {
        // Adjusted for new velocity range (40-90)
        const minVel = 40;
        const maxVel = 90;
        const normalized = Math.min(1, Math.max(0, (velocity - minVel) / (maxVel - minVel)));
        
        // Color gradient based on engine section: green (inlet) -> yellow -> orange -> red (exhaust)
        if (normalized < 0.25) {
            // Green (inlet/compressor entry)
            const t = normalized / 0.25;
            return `rgb(${Math.round(80 + 175 * t)}, 255, ${Math.round(100 * (1 - t))})`;
        } else if (normalized < 0.5) {
            // Yellow-green to yellow (compressor)
            const t = (normalized - 0.25) / 0.25;
            return `rgb(255, 255, ${Math.round(50 * (1 - t))})`;
        } else if (normalized < 0.75) {
            // Yellow to orange (combustor/turbine)
            const t = (normalized - 0.5) / 0.25;
            return `rgb(255, ${Math.round(255 - 80 * t)}, 0)`;
        } else {
            // Orange to red-orange (nozzle/exhaust)
            const t = (normalized - 0.75) / 0.25;
            return `rgb(255, ${Math.round(175 - 100 * t)}, ${Math.round(50 * t)})`;
        }
    }

    spawnParticle(engineData) {
        // Always spawn - consistent rate to fill the engine
        const startX = this.geometry.outerTop[0].x;
        const streamline = Math.random();
        
        this.particles.push({
            x: startX,
            y: this.getFlowPathY(startX, streamline),
            streamline: streamline,
            velocity: this.calculateVelocity(startX, engineData),
            size: 2.5 + Math.random() * 1.5, // Moderate size
            life: 1.0,
            trail: []
        });
    }

    updateParticle(particle, deltaTime, engineData) {
        // Store trail (reduced length for performance)
        particle.trail.push({ x: particle.x, y: particle.y });
        if (particle.trail.length > 5) {
            particle.trail.shift();
        }
        
        // Calculate velocity based on position
        particle.velocity = this.calculateVelocity(particle.x, engineData);
        
        // Move particle - good speed to see flow across engine
        const pixelsPerSecond = particle.velocity * 2.5; // Faster movement
        const deltaX = (pixelsPerSecond / 60) * deltaTime * 60;
        particle.x += deltaX;
        
        // Follow flow path directly (no lag that could cause particles to get stuck)
        const targetY = this.getFlowPathY(particle.x, particle.streamline);
        particle.y = targetY;
        
        // Slight turbulence in combustor for visual effect
        if (particle.x > this.stations[2].x && particle.x < this.stations[3].x) {
            particle.y += (Math.random() - 0.5) * 2;
        }
        
        // Only fade out at the very end of the nozzle
        const nozzleEnd = this.geometry.outerTop[7].x;
        if (particle.x > nozzleEnd * 0.9) {
            const fadeProgress = (particle.x - nozzleEnd * 0.9) / (nozzleEnd * 0.2);
            particle.life = 1.0 - Math.min(1, fadeProgress);
        }
        
        // Afterburner size increase
        const nozzleStart = this.stations[4].x;
        if (particle.x > nozzleStart && engineData?.afterburner_active) {
            particle.size = Math.min(particle.size * 1.01, 5);
        }
        
        return particle.life > 0.05 && particle.x < this.width + 50;
    }

    drawParticle(particle) {
        const color = this.getVelocityColor(particle.velocity);
        const alpha = Math.pow(particle.life, 0.3); // Higher alpha for visibility
        
        this.ctx.save();
        
        // Draw motion trail
        if (particle.trail.length > 1) {
            this.ctx.strokeStyle = color.replace('rgb', 'rgba').replace(')', `, ${alpha * 0.3})`);
            this.ctx.lineWidth = particle.size * 0.5;
            this.ctx.lineCap = 'round';
            this.ctx.lineJoin = 'round';
            
            this.ctx.beginPath();
            this.ctx.moveTo(particle.trail[0].x, particle.trail[0].y);
            for (let i = 1; i < particle.trail.length; i++) {
                this.ctx.lineTo(particle.trail[i].x, particle.trail[i].y);
            }
            this.ctx.stroke();
        }
        
        // Draw particle with strong glow
        this.ctx.shadowBlur = 12;
        this.ctx.shadowColor = color;
        this.ctx.fillStyle = color.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
        
        this.ctx.beginPath();
        this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Bright white core for all particles
        this.ctx.shadowBlur = 4;
        this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size * 0.4, 0, Math.PI * 2);
            this.ctx.fill();
        
        this.ctx.restore();
    }

    animate(engineData) {
        const now = Date.now();
        const deltaTime = Math.min((now - this.lastTime) / 1000, 0.05); // Cap delta for smoother animation
        this.lastTime = now;
        this.frameCount++;
        
        const latestData = window.currentEngineData || engineData || {};
        
        // Clear canvas completely each frame (no motion blur that hides particles)
        this.ctx.fillStyle = 'rgb(10, 10, 12)';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw engine components
        this.drawComponents(latestData);
        
        // Spawn new particles - high rate for visible flow
        const rpm = latestData?.rpm || 8000;
        const airFlow = latestData?.corrected_air_flow || latestData?.air_flow || 50;
        
        // Spawn 2 particles per frame for clean visible flow
        const spawnCount = 2;
        
        for (let i = 0; i < spawnCount; i++) {
            this.spawnParticle(latestData);
        }
        
        // Keep particle count reasonable - particles naturally exit when they leave screen
        // No arbitrary limit needed - updateParticle removes them when x > width
        
        // Update and draw particles
        this.particles = this.particles.filter(particle => {
            const alive = this.updateParticle(particle, deltaTime, latestData);
            if (alive) {
                this.drawParticle(particle);
            }
            return alive;
        });
        
        // Use requestAnimationFrame for smooth 60fps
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
        console.log('Turbojet cross-section visualization initialized (smooth, no overlaps)');
    }, 500);
});
