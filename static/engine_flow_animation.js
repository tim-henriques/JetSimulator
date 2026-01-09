/**
 * Realistic Turbojet Engine Cross-Section Visualization
 * ======================================================
 * 
 * Detailed rendering based on military turbojet with afterburner
 * Includes: Intake, Compressor, Combustor, Turbine, Afterburner, Nozzle
 */

class EngineFlowAnimator {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('Container not found:', containerId);
            return;
        }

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
        this.bladeRotation = 0;
        
        this.setupCanvas();
        this.start();
    }

    setupCanvas() {
        if (!this.canvas.parentElement) {
        this.container.appendChild(this.canvas);
        }
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const rect = this.container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height * 0.75;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        this.centerY = this.height / 2;
        this.scale = this.width / 1200;
    }

    // Create metallic gradient
    createMetallicGradient(x1, y1, x2, y2, baseColor = 60) {
        const grad = this.ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, `rgb(${baseColor + 40}, ${baseColor + 45}, ${baseColor + 50})`);
        grad.addColorStop(0.3, `rgb(${baseColor + 80}, ${baseColor + 85}, ${baseColor + 95})`);
        grad.addColorStop(0.5, `rgb(${baseColor + 100}, ${baseColor + 105}, ${baseColor + 115})`);
        grad.addColorStop(0.7, `rgb(${baseColor + 60}, ${baseColor + 65}, ${baseColor + 75})`);
        grad.addColorStop(1, `rgb(${baseColor + 30}, ${baseColor + 35}, ${baseColor + 45})`);
        return grad;
    }

    // Draw the complete engine
    drawEngine(engineData) {
        const ctx = this.ctx;
        const scale = this.scale;
        const centerY = this.centerY;
        
        // Engine section dimensions (scaled)
        const sections = {
            intake: { start: 50, end: 150, topRadius: 85, bottomRadius: 85 },
            compressor: { start: 150, end: 450, topRadius: 90, bottomRadius: 90 },
            combustor: { start: 450, end: 620, topRadius: 85, bottomRadius: 85 },
            turbine: { start: 620, end: 780, topRadius: 80, bottomRadius: 80 },
            afterburner: { start: 780, end: 950, topRadius: 75, bottomRadius: 75 },
            nozzle: { start: 950, end: 1150, topRadius: 70, bottomRadius: 45 }
        };

        // Draw outer casing
        this.drawOuterCasing(sections, scale, centerY);
        
        // Draw inner components
        this.drawIntake(sections.intake, scale, centerY);
        this.drawCompressor(sections.compressor, scale, centerY, engineData);
        this.drawCombustor(sections.combustor, scale, centerY, engineData);
        this.drawTurbine(sections.turbine, scale, centerY, engineData);
        this.drawAfterburner(sections.afterburner, scale, centerY, engineData);
        this.drawNozzle(sections.nozzle, scale, centerY, engineData);
        
        // Draw center shaft
        this.drawCenterShaft(sections, scale, centerY);
        
        // Draw labels
        this.drawLabels(sections, scale, centerY);
    }

    drawOuterCasing(sections, scale, centerY) {
        const ctx = this.ctx;
        
        // Upper casing
        ctx.beginPath();
        ctx.moveTo(sections.intake.start * scale, centerY - sections.intake.topRadius * scale);
        
        // Intake curve
        ctx.bezierCurveTo(
            sections.intake.start * scale - 30 * scale, centerY - sections.intake.topRadius * scale * 0.3,
            sections.intake.start * scale - 40 * scale, centerY,
            sections.intake.start * scale - 30 * scale, centerY + sections.intake.topRadius * scale * 0.3
        );
        
        // Draw upper outline
        ctx.moveTo(sections.intake.start * scale, centerY - sections.intake.topRadius * scale);
        ctx.lineTo(sections.compressor.end * scale, centerY - sections.compressor.topRadius * scale);
        ctx.lineTo(sections.combustor.end * scale, centerY - sections.combustor.topRadius * scale);
        ctx.lineTo(sections.turbine.end * scale, centerY - sections.turbine.topRadius * scale);
        ctx.lineTo(sections.afterburner.end * scale, centerY - sections.afterburner.topRadius * scale);
        ctx.lineTo(sections.nozzle.end * scale, centerY - sections.nozzle.bottomRadius * scale);
        
        ctx.strokeStyle = '#3a4550';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        // Lower casing
        ctx.beginPath();
        ctx.moveTo(sections.intake.start * scale, centerY + sections.intake.topRadius * scale);
        ctx.lineTo(sections.compressor.end * scale, centerY + sections.compressor.topRadius * scale);
        ctx.lineTo(sections.combustor.end * scale, centerY + sections.combustor.topRadius * scale);
        ctx.lineTo(sections.turbine.end * scale, centerY + sections.turbine.topRadius * scale);
        ctx.lineTo(sections.afterburner.end * scale, centerY + sections.afterburner.topRadius * scale);
        ctx.lineTo(sections.nozzle.end * scale, centerY + sections.nozzle.bottomRadius * scale);
        ctx.stroke();
        
        // Fill casing with metallic gradient
        ctx.beginPath();
        ctx.moveTo(sections.intake.start * scale, centerY - sections.intake.topRadius * scale);
        ctx.lineTo(sections.nozzle.end * scale, centerY - sections.nozzle.bottomRadius * scale);
        ctx.lineTo(sections.nozzle.end * scale, centerY - sections.nozzle.bottomRadius * scale - 8 * scale);
        ctx.lineTo(sections.intake.start * scale, centerY - sections.intake.topRadius * scale - 8 * scale);
        ctx.closePath();
        ctx.fillStyle = this.createMetallicGradient(0, centerY - 100 * scale, 0, centerY - 80 * scale, 50);
        ctx.fill();
        
        // Bottom casing
        ctx.beginPath();
        ctx.moveTo(sections.intake.start * scale, centerY + sections.intake.topRadius * scale);
        ctx.lineTo(sections.nozzle.end * scale, centerY + sections.nozzle.bottomRadius * scale);
        ctx.lineTo(sections.nozzle.end * scale, centerY + sections.nozzle.bottomRadius * scale + 8 * scale);
        ctx.lineTo(sections.intake.start * scale, centerY + sections.intake.topRadius * scale + 8 * scale);
        ctx.closePath();
        ctx.fillStyle = this.createMetallicGradient(0, centerY + 80 * scale, 0, centerY + 100 * scale, 40);
        ctx.fill();
    }

    drawIntake(section, scale, centerY) {
        const ctx = this.ctx;
        const startX = section.start * scale;
        const radius = section.topRadius * scale;
        
        // Intake cone (spinner)
        ctx.beginPath();
        ctx.moveTo(startX - 50 * scale, centerY);
        ctx.lineTo(startX + 20 * scale, centerY - 25 * scale);
        ctx.lineTo(startX + 20 * scale, centerY + 25 * scale);
        ctx.closePath();
        
        const coneGrad = ctx.createLinearGradient(startX - 50 * scale, centerY - 30 * scale, startX + 20 * scale, centerY + 30 * scale);
        coneGrad.addColorStop(0, '#5a6570');
        coneGrad.addColorStop(0.5, '#8a9298');
        coneGrad.addColorStop(1, '#4a5560');
        ctx.fillStyle = coneGrad;
        ctx.fill();
        ctx.strokeStyle = '#3a4550';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        // Intake guide vanes
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI - Math.PI / 2;
            const innerR = 25 * scale;
            const outerR = radius - 5 * scale;
            
            ctx.beginPath();
            ctx.moveTo(startX + 10 * scale, centerY + innerR * Math.sin(angle));
            ctx.lineTo(startX + 30 * scale, centerY + outerR * Math.sin(angle));
            ctx.strokeStyle = '#6a7580';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
    }

    drawCompressor(section, scale, centerY, engineData) {
        const ctx = this.ctx;
        const startX = section.start * scale;
        const endX = section.end * scale;
        const radius = section.topRadius * scale;
        const stages = 9;
        const stageWidth = (endX - startX) / stages;
        
        const rpm = engineData?.rpm || 8000;
        this.bladeRotation += (rpm / 8000) * 0.03;
        
        // Draw each compressor stage
        for (let stage = 0; stage < stages; stage++) {
            const x = startX + stage * stageWidth;
            const hubRadius = (20 + stage * 2) * scale;
            const bladeHeight = radius - hubRadius - 5 * scale;
            
            // Hub section
            ctx.beginPath();
            ctx.arc(x + stageWidth / 2, centerY, hubRadius, 0, Math.PI * 2);
            ctx.fillStyle = this.createMetallicGradient(x, centerY - hubRadius, x, centerY + hubRadius, 55);
            ctx.fill();
            ctx.strokeStyle = '#3a4550';
            ctx.lineWidth = 0.5;
            ctx.stroke();
            
            // Rotor blades (rotating)
            const bladeCount = 12 + stage * 2;
            for (let b = 0; b < bladeCount; b++) {
                const angle = (b / bladeCount) * Math.PI * 2 + this.bladeRotation * (stage % 2 === 0 ? 1 : -0.3);
                const bladeX = x + stageWidth * 0.3;
                
                // Only draw visible blades (front half)
                if (Math.cos(angle) > -0.3) {
                    const startY = centerY + hubRadius * Math.sin(angle);
                    const endY = centerY + (hubRadius + bladeHeight) * Math.sin(angle);
                    const opacity = 0.4 + Math.cos(angle) * 0.6;
                
                ctx.beginPath();
                    ctx.moveTo(bladeX, startY);
                    ctx.lineTo(bladeX + 8 * scale, endY);
                    ctx.strokeStyle = `rgba(120, 130, 145, ${opacity})`;
                    ctx.lineWidth = 2.5;
                ctx.stroke();
                }
            }
            
            // Stator vanes (stationary)
            if (stage < stages - 1) {
                const statorX = x + stageWidth * 0.7;
                for (let v = 0; v < 10; v++) {
                    const angle = (v / 10) * Math.PI * 2;
                    if (Math.cos(angle) > -0.2) {
                        const startY = centerY + hubRadius * Math.sin(angle);
                        const endY = centerY + (radius - 3 * scale) * Math.sin(angle);
                        const opacity = 0.3 + Math.cos(angle) * 0.5;
                    
                    ctx.beginPath();
                        ctx.moveTo(statorX, startY);
                        ctx.lineTo(statorX - 5 * scale, endY);
                        ctx.strokeStyle = `rgba(90, 100, 115, ${opacity})`;
                        ctx.lineWidth = 2;
                    ctx.stroke();
                    }
                }
            }
        }
    }

    drawCombustor(section, scale, centerY, engineData) {
        const ctx = this.ctx;
        const startX = section.start * scale;
        const endX = section.end * scale;
        const outerRadius = section.topRadius * scale;
        const innerRadius = 35 * scale;
        
        // Combustor liner (outer)
        ctx.beginPath();
        ctx.moveTo(startX, centerY - outerRadius + 10 * scale);
        ctx.lineTo(endX, centerY - outerRadius + 10 * scale);
        ctx.lineTo(endX, centerY - innerRadius - 5 * scale);
        ctx.lineTo(startX + 30 * scale, centerY - innerRadius - 5 * scale);
        ctx.closePath();
        
        const linerGrad = ctx.createLinearGradient(startX, centerY - outerRadius, startX, centerY - innerRadius);
        linerGrad.addColorStop(0, '#4a5055');
        linerGrad.addColorStop(0.5, '#6a7075');
        linerGrad.addColorStop(1, '#3a4045');
        ctx.fillStyle = linerGrad;
        ctx.fill();
        
        // Bottom liner
        ctx.beginPath();
        ctx.moveTo(startX, centerY + outerRadius - 10 * scale);
        ctx.lineTo(endX, centerY + outerRadius - 10 * scale);
        ctx.lineTo(endX, centerY + innerRadius + 5 * scale);
        ctx.lineTo(startX + 30 * scale, centerY + innerRadius + 5 * scale);
        ctx.closePath();
        ctx.fill();
        
        // Fuel injectors / flame holders
        const injectorCount = 8;
        for (let i = 0; i < injectorCount; i++) {
            const x = startX + 20 * scale + (i / injectorCount) * (endX - startX - 40 * scale);
            
            // Top injector
            ctx.beginPath();
            ctx.arc(x, centerY - outerRadius + 18 * scale, 4 * scale, 0, Math.PI * 2);
            ctx.fillStyle = '#5a6065';
            ctx.fill();
            ctx.strokeStyle = '#3a4045';
            ctx.lineWidth = 1;
            ctx.stroke();
            
            // Bottom injector
                ctx.beginPath();
            ctx.arc(x, centerY + outerRadius - 18 * scale, 4 * scale, 0, Math.PI * 2);
            ctx.fill();
                ctx.stroke();
        }
        
        // Flame glow effect - responds to fuel-air ratio and RPM
        const fuelAirRatio = engineData?.fuel_air_ratio || 0.03;
        const rpm = engineData?.rpm || 8000;
        const thrust = engineData?.thrust || 0;
        
        // Combustor intensity based on fuel-air ratio (0.01 = lean, 0.08 = rich)
        const fuelIntensity = Math.min(1, (fuelAirRatio - 0.01) / 0.06); // 0 at 0.01, 1 at 0.07
        const rpmIntensity = Math.min(1, rpm / 12000);
        const combinedIntensity = fuelIntensity * 0.6 + rpmIntensity * 0.4;
        
        // Always show some flame if engine is running
        if (rpm > 1500 && fuelAirRatio > 0.01) {
            const time = Date.now() / 150;
            const flicker = 0.85 + Math.sin(time) * 0.15;
            const intensity = combinedIntensity * flicker;
            
            // Flame color shifts from yellow (lean) to orange-red (rich)
            const r = 255;
            const g = Math.round(220 - fuelIntensity * 80);
            const b = Math.round(100 - fuelIntensity * 60);
            
            const flameGrad = ctx.createRadialGradient(
                (startX + endX) / 2, centerY, 5 * scale,
                (startX + endX) / 2, centerY, (40 + combinedIntensity * 30) * scale
            );
            flameGrad.addColorStop(0, `rgba(255, 255, 200, ${intensity * 0.7})`);
            flameGrad.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, ${intensity * 0.5})`);
            flameGrad.addColorStop(0.7, `rgba(${r}, ${g - 40}, ${b}, ${intensity * 0.2})`);
            flameGrad.addColorStop(1, 'rgba(255, 80, 20, 0)');
            
            ctx.beginPath();
            ctx.ellipse((startX + endX) / 2, centerY, (50 + combinedIntensity * 20) * scale, (30 + combinedIntensity * 15) * scale, 0, 0, Math.PI * 2);
            ctx.fillStyle = flameGrad;
            ctx.fill();
        }
    }

    drawTurbine(section, scale, centerY, engineData) {
        const ctx = this.ctx;
        const startX = section.start * scale;
        const endX = section.end * scale;
        const radius = section.topRadius * scale;
        const stages = 3;
        const stageWidth = (endX - startX) / stages;
        
        const rpm = engineData?.rpm || 8000;
        
        for (let stage = 0; stage < stages; stage++) {
            const x = startX + stage * stageWidth;
            const hubRadius = (30 - stage * 3) * scale;
            const bladeHeight = radius - hubRadius - 5 * scale;
            
            // Hub
            ctx.beginPath();
            ctx.arc(x + stageWidth / 2, centerY, hubRadius, 0, Math.PI * 2);
            ctx.fillStyle = this.createMetallicGradient(x, centerY - hubRadius, x, centerY + hubRadius, 45);
            ctx.fill();
            ctx.strokeStyle = '#3a4550';
            ctx.lineWidth = 0.5;
            ctx.stroke();
            
            // Turbine blades (larger, fewer)
            const bladeCount = 8;
            for (let b = 0; b < bladeCount; b++) {
                const angle = (b / bladeCount) * Math.PI * 2 - this.bladeRotation * 0.8;
                
                if (Math.cos(angle) > -0.3) {
                    const startY = centerY + hubRadius * Math.sin(angle);
                    const endY = centerY + (hubRadius + bladeHeight) * Math.sin(angle);
                    const opacity = 0.5 + Math.cos(angle) * 0.5;
                
                ctx.beginPath();
                    ctx.moveTo(x + stageWidth * 0.4, startY);
                    ctx.lineTo(x + stageWidth * 0.4 - 10 * scale, endY);
                    ctx.strokeStyle = `rgba(100, 110, 125, ${opacity})`;
                    ctx.lineWidth = 4;
                ctx.stroke();
                }
            }
        }
    }

    drawAfterburner(section, scale, centerY, engineData) {
        const ctx = this.ctx;
        const startX = section.start * scale;
        const endX = section.end * scale;
        const radius = section.topRadius * scale;
        
        // Afterburner liner
        ctx.beginPath();
        ctx.rect(startX, centerY - radius + 5 * scale, endX - startX, 15 * scale);
        ctx.fillStyle = this.createMetallicGradient(startX, centerY - radius, startX, centerY - radius + 20 * scale, 40);
        ctx.fill();
        
        ctx.beginPath();
        ctx.rect(startX, centerY + radius - 20 * scale, endX - startX, 15 * scale);
        ctx.fill();
        
        // Flame holders (spray bars)
        const barCount = 5;
        for (let i = 0; i < barCount; i++) {
            const x = startX + 30 * scale + (i / barCount) * (endX - startX - 60 * scale);
            
            ctx.beginPath();
            ctx.moveTo(x, centerY - radius + 25 * scale);
            ctx.lineTo(x, centerY + radius - 25 * scale);
            ctx.strokeStyle = '#5a6570';
            ctx.lineWidth = 3;
            ctx.stroke();
            
            // V-gutter flame holders
            ctx.beginPath();
            ctx.moveTo(x - 5 * scale, centerY - 20 * scale);
            ctx.lineTo(x, centerY - 10 * scale);
            ctx.lineTo(x + 5 * scale, centerY - 20 * scale);
            ctx.strokeStyle = '#4a5560';
            ctx.lineWidth = 2;
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(x - 5 * scale, centerY + 20 * scale);
            ctx.lineTo(x, centerY + 10 * scale);
            ctx.lineTo(x + 5 * scale, centerY + 20 * scale);
            ctx.stroke();
        }
        
        // Afterburner flame - intensity based on afterburner_fuel slider (0.5 to 6.0)
        const afterburnerFuel = engineData?.afterburner_fuel || 1.0;
        const afterburnerActive = engineData?.afterburner_active || false;
        
        // Show afterburner flame based on fuel flow (even if not "active" in preset, show if fuel > 1.5)
        const abIntensity = Math.min(1, (afterburnerFuel - 0.5) / 4.0); // 0 at 0.5, 1 at 4.5
        const showAfterburner = afterburnerActive || afterburnerFuel > 1.5;
        
        if (showAfterburner && abIntensity > 0.1) {
            const time = Date.now() / 80;
            
            // Background glow - intensity scales with fuel flow
            const bgGlow = ctx.createRadialGradient(
                (startX + endX) / 2, centerY, 10 * scale,
                (startX + endX) / 2, centerY, radius * (0.6 + abIntensity * 0.4)
            );
            bgGlow.addColorStop(0, `rgba(255, 150, 50, ${0.2 + abIntensity * 0.4})`);
            bgGlow.addColorStop(0.5, `rgba(255, 100, 30, ${0.1 + abIntensity * 0.2})`);
            bgGlow.addColorStop(1, 'rgba(255, 50, 10, 0)');
            
            ctx.beginPath();
            ctx.ellipse((startX + endX) / 2, centerY, (endX - startX) / 2, radius * (0.5 + abIntensity * 0.4), 0, 0, Math.PI * 2);
            ctx.fillStyle = bgGlow;
            ctx.fill();
            
            // Draw flame tongues - size and brightness based on fuel flow
            for (let i = 0; i < barCount; i++) {
                const x = startX + 30 * scale + (i / barCount) * (endX - startX - 60 * scale);
                const flicker = 0.7 + Math.sin(time * 1.5 + i * 1.7) * 0.3;
                const flameLength = (25 + abIntensity * 40 + Math.sin(time * 2 + i * 2.3) * 15 * abIntensity) * scale;
                
                // Flame opacity scales with intensity
                const flameOpacity = abIntensity * flicker;
                
                const flameGrad = ctx.createLinearGradient(x, centerY, x + flameLength, centerY);
                flameGrad.addColorStop(0, `rgba(255, 255, 200, ${0.9 * flameOpacity})`);
                flameGrad.addColorStop(0.2, `rgba(255, 200, 80, ${0.8 * flameOpacity})`);
                flameGrad.addColorStop(0.5, `rgba(255, 120, 40, ${0.6 * flameOpacity})`);
                flameGrad.addColorStop(1, `rgba(255, 50, 10, 0)`);
                
                // Upper flame tongue
                ctx.beginPath();
                ctx.moveTo(x, centerY - 22 * scale);
                ctx.quadraticCurveTo(
                    x + flameLength * 0.6, centerY - (25 + abIntensity * 15 + Math.sin(time + i) * 8) * scale,
                    x + flameLength, centerY - (20 + abIntensity * 10 + Math.sin(time * 1.3 + i) * 5) * scale
                );
                ctx.quadraticCurveTo(
                    x + flameLength * 0.4, centerY - 20 * scale,
                    x, centerY - 18 * scale
                );
                ctx.closePath();
                ctx.fillStyle = flameGrad;
                ctx.fill();
                
                // Lower flame tongue
                ctx.beginPath();
                ctx.moveTo(x, centerY + 22 * scale);
                ctx.quadraticCurveTo(
                    x + flameLength * 0.6, centerY + (25 + abIntensity * 15 + Math.sin(time + i + 1) * 8) * scale,
                    x + flameLength, centerY + (20 + abIntensity * 10 + Math.sin(time * 1.3 + i + 1) * 5) * scale
                );
                ctx.quadraticCurveTo(
                    x + flameLength * 0.4, centerY + 20 * scale,
                    x, centerY + 18 * scale
                );
                ctx.closePath();
                ctx.fillStyle = flameGrad;
                ctx.fill();
            }
            
            // Central core flame - size and brightness based on fuel flow
            const coreSize = (30 + abIntensity * 25) * scale;
            const coreGrad = ctx.createRadialGradient(
                (startX + endX) / 2 + 20 * scale, centerY, 3 * scale,
                (startX + endX) / 2 + 20 * scale, centerY, coreSize
            );
            coreGrad.addColorStop(0, `rgba(255, 255, 240, ${0.5 + abIntensity * 0.5})`);
            coreGrad.addColorStop(0.2, `rgba(255, 220, 120, ${0.3 + abIntensity * 0.4})`);
            coreGrad.addColorStop(0.5, `rgba(255, 150, 50, ${0.1 + abIntensity * 0.3})`);
            coreGrad.addColorStop(1, 'rgba(255, 80, 20, 0)');
            
            ctx.beginPath();
            ctx.ellipse((startX + endX) / 2 + 20 * scale, centerY, coreSize * 1.2, coreSize * 0.7, 0, 0, Math.PI * 2);
            ctx.fillStyle = coreGrad;
            ctx.fill();
        }
    }

    drawNozzle(section, scale, centerY, engineData) {
        const ctx = this.ctx;
        const startX = section.start * scale;
        const endX = section.end * scale;
        const startRadius = section.topRadius * scale;
        const endRadius = section.bottomRadius * scale;
        
        // Nozzle petals (variable geometry appearance)
        const petalCount = 12;
        for (let i = 0; i < petalCount; i++) {
            const angle = (i / petalCount) * Math.PI * 2;
            
            if (Math.abs(Math.sin(angle)) > 0.1) {
                const startY = centerY + startRadius * Math.sin(angle);
                const endY = centerY + endRadius * Math.sin(angle);
                const opacity = 0.4 + Math.abs(Math.cos(angle)) * 0.4;
                
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(endX, endY);
                ctx.lineTo(endX + 5 * scale, endY * 0.95 + centerY * 0.05);
                ctx.lineTo(startX + 10 * scale, startY);
                ctx.closePath();
                
                ctx.fillStyle = `rgba(70, 80, 90, ${opacity})`;
                ctx.fill();
                ctx.strokeStyle = `rgba(50, 60, 70, ${opacity})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
        
        // Nozzle exit ring
        ctx.beginPath();
        ctx.ellipse(endX, centerY, 5 * scale, endRadius, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#4a5560';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Exhaust plume - responds to RPM, fuel-air ratio, and afterburner fuel
        const rpm = engineData?.rpm || 8000;
        const fuelAirRatio = engineData?.fuel_air_ratio || 0.03;
        const afterburnerFuel = engineData?.afterburner_fuel || 1.0;
        const thrust = engineData?.thrust || 0;
        
        // Calculate plume intensity from engine parameters
        const rpmIntensity = Math.min(1, rpm / 12000);
        const fuelIntensity = Math.min(1, (fuelAirRatio - 0.01) / 0.06);
        const abIntensity = Math.min(1, (afterburnerFuel - 0.5) / 4.0);
        const thrustIntensity = Math.min(1, thrust / 60000);
        
        // Combined intensity
        const plumeIntensity = rpmIntensity * 0.3 + fuelIntensity * 0.3 + thrustIntensity * 0.4;
        
        // Show exhaust if engine is running
        if (rpm > 1500 && plumeIntensity > 0.1) {
            const afterburnerOn = engineData?.afterburner_active || afterburnerFuel > 2.0;
            const plumeLength = (80 + plumeIntensity * 60 + abIntensity * 40) * scale;
            
            const plumeGrad = ctx.createLinearGradient(endX, 0, endX + plumeLength, 0);
            
            if (afterburnerOn && abIntensity > 0.3) {
                // Bright afterburner exhaust - intensity based on afterburner fuel
                const abOpacity = abIntensity * plumeIntensity;
                plumeGrad.addColorStop(0, `rgba(255, 220, 120, ${abOpacity * 0.9})`);
                plumeGrad.addColorStop(0.2, `rgba(255, 150, 60, ${abOpacity * 0.7})`);
                plumeGrad.addColorStop(0.5, `rgba(255, 100, 40, ${abOpacity * 0.4})`);
                plumeGrad.addColorStop(1, 'rgba(200, 60, 20, 0)');
            } else {
                // Normal exhaust - dimmer, more gray
                plumeGrad.addColorStop(0, `rgba(220, 200, 180, ${plumeIntensity * 0.5})`);
                plumeGrad.addColorStop(0.3, `rgba(180, 160, 140, ${plumeIntensity * 0.3})`);
                plumeGrad.addColorStop(0.6, `rgba(140, 130, 120, ${plumeIntensity * 0.15})`);
                plumeGrad.addColorStop(1, 'rgba(100, 100, 100, 0)');
            }
            
            // Plume shape expands with intensity
            const plumeWidth = endRadius * (0.6 + plumeIntensity * 0.3);
            
            ctx.beginPath();
            ctx.moveTo(endX, centerY - plumeWidth);
            ctx.quadraticCurveTo(endX + plumeLength * 0.5, centerY, endX + plumeLength, centerY);
            ctx.quadraticCurveTo(endX + plumeLength * 0.5, centerY, endX, centerY + plumeWidth);
            ctx.closePath();
            ctx.fillStyle = plumeGrad;
            ctx.fill();
        }
    }

    drawCenterShaft(sections, scale, centerY) {
        const ctx = this.ctx;
        const startX = sections.intake.start * scale + 20 * scale;
        const endX = sections.turbine.end * scale;
        const shaftRadius = 15 * scale;
        
        // Main shaft
        ctx.beginPath();
        ctx.moveTo(startX, centerY - shaftRadius);
        ctx.lineTo(endX, centerY - shaftRadius);
        ctx.lineTo(endX, centerY + shaftRadius);
        ctx.lineTo(startX, centerY + shaftRadius);
        ctx.closePath();
        
        ctx.fillStyle = this.createMetallicGradient(startX, centerY - shaftRadius, startX, centerY + shaftRadius, 60);
        ctx.fill();
        ctx.strokeStyle = '#3a4550';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    drawLabels(sections, scale, centerY) {
        const ctx = this.ctx;
        const labelY = this.height - 25;
        
        ctx.fillStyle = '#9aa5b0';
        ctx.font = `${12 * scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif`;
        ctx.textAlign = 'center';
        
        const labels = [
            { name: 'Intake', x: (sections.intake.start + sections.intake.end) / 2 },
            { name: 'Compressor', x: (sections.compressor.start + sections.compressor.end) / 2 },
            { name: 'Combustor', x: (sections.combustor.start + sections.combustor.end) / 2 },
            { name: 'Turbine', x: (sections.turbine.start + sections.turbine.end) / 2 },
            { name: 'Afterburner', x: (sections.afterburner.start + sections.afterburner.end) / 2 },
            { name: 'Nozzle', x: (sections.nozzle.start + sections.nozzle.end) / 2 }
        ];
        
        labels.forEach(label => {
            const x = label.x * scale;
            
            // Vertical line
            ctx.beginPath();
            ctx.moveTo(x, centerY + 95 * scale);
            ctx.lineTo(x, labelY - 10);
            ctx.strokeStyle = 'rgba(150, 160, 170, 0.4)';
            ctx.lineWidth = 1;
            ctx.stroke();
            
            // Label text
            ctx.fillText(label.name, x, labelY);
        });
    }

    // Get the flow channel bounds at a given x position
    getFlowBounds(x) {
        const scale = this.scale;
        const xUnscaled = x / scale;
        
        // Engine section boundaries
        const sections = {
            intake: { start: 50, end: 150, outerR: 85, hubR: 25 },
            compressor: { start: 150, end: 450, outerR: 90, hubStartR: 20, hubEndR: 40 },
            combustor: { start: 450, end: 620, outerR: 85, hubR: 35 },
            turbine: { start: 620, end: 780, outerR: 80, hubStartR: 30, hubEndR: 22 },
            afterburner: { start: 780, end: 950, outerR: 75, hubR: 20 },
            nozzle: { start: 950, end: 1150, outerStartR: 70, outerEndR: 45, hubR: 0 }
        };
        
        let outerRadius, hubRadius;
        
        if (xUnscaled < sections.intake.start) {
            // Before intake - open air
            outerRadius = 85;
            hubRadius = 0;
        } else if (xUnscaled < sections.intake.end) {
            // Intake
            outerRadius = sections.intake.outerR;
            hubRadius = sections.intake.hubR * ((xUnscaled - sections.intake.start) / (sections.intake.end - sections.intake.start));
        } else if (xUnscaled < sections.compressor.end) {
            // Compressor - hub grows
            const progress = (xUnscaled - sections.compressor.start) / (sections.compressor.end - sections.compressor.start);
            outerRadius = sections.compressor.outerR;
            hubRadius = sections.compressor.hubStartR + progress * (sections.compressor.hubEndR - sections.compressor.hubStartR);
        } else if (xUnscaled < sections.combustor.end) {
            // Combustor
            outerRadius = sections.combustor.outerR;
            hubRadius = sections.combustor.hubR;
        } else if (xUnscaled < sections.turbine.end) {
            // Turbine - hub shrinks
            const progress = (xUnscaled - sections.turbine.start) / (sections.turbine.end - sections.turbine.start);
            outerRadius = sections.turbine.outerR;
            hubRadius = sections.turbine.hubStartR + progress * (sections.turbine.hubEndR - sections.turbine.hubStartR);
        } else if (xUnscaled < sections.afterburner.end) {
            // Afterburner
            outerRadius = sections.afterburner.outerR;
            hubRadius = sections.afterburner.hubR;
        } else if (xUnscaled < sections.nozzle.end) {
            // Nozzle - converges
            const progress = (xUnscaled - sections.nozzle.start) / (sections.nozzle.end - sections.nozzle.start);
            outerRadius = sections.nozzle.outerStartR + progress * (sections.nozzle.outerEndR - sections.nozzle.outerStartR);
            hubRadius = 0;
        } else {
            // Exit
            outerRadius = 45;
            hubRadius = 0;
        }
        
        return {
            outer: outerRadius * scale,
            hub: hubRadius * scale
        };
    }

    // Particle system for airflow visualization
    spawnParticle(engineData) {
        // Spawn in upper or lower channel
        const isUpper = Math.random() > 0.5;
        const channelPosition = Math.random(); // 0 = near hub, 1 = near outer wall
        
        const bounds = this.getFlowBounds(20 * this.scale);
        const channelHeight = bounds.outer - bounds.hub;
        
        let y;
        if (isUpper) {
            // Upper channel (above centerline)
            y = this.centerY - bounds.hub - channelPosition * channelHeight;
        } else {
            // Lower channel (below centerline)
            y = this.centerY + bounds.hub + channelPosition * channelHeight;
    }

        // Calculate velocity factor based on CURRENT engine state when particle spawns
        // This prevents glitching when sliders change - existing particles keep their speed
        const rpm = engineData?.rpm || 8000;
        const airFlow = engineData?.air_mass_flow || 30;
        const fuelAirRatio = engineData?.fuel_air_ratio || 0.03;
        const afterburnerFuel = engineData?.afterburner_fuel || 1.0;
        
        // Combine RPM and air flow for velocity - dramatic difference between idle and combat
        const rpmFactor = 0.2 + (rpm / 5000) * 1.0;  // 0.6 at 2000rpm, 2.6 at 12000rpm
        const airFactor = 0.5 + (airFlow / 100) * 0.8; // 0.74 at 30, 1.46 at 120
        const speedMultiplier = rpmFactor * airFactor;
        
        // Store heat level for color (based on engine state at spawn)
        // Heat is determined by: fuel-air ratio + afterburner fuel + RPM
        const fuelHeat = (fuelAirRatio - 0.01) / 0.07; // 0 at 0.01, 1 at 0.08
        const abHeat = (afterburnerFuel - 0.5) / 5.5; // 0 at 0.5, 1 at 6.0
        const rpmHeat = rpm / 15000;
        const heatLevel = Math.min(1, fuelHeat * 0.4 + abHeat * 0.3 + rpmHeat * 0.3);
            
            this.particles.push({
            x: 20 * this.scale,
            y: y,
            isUpper: isUpper,
            channelPosition: channelPosition,
            baseVelocity: 70 + Math.random() * 30,
            speedMultiplier: speedMultiplier, // Locked in at spawn time
            heatLevel: heatLevel, // Locked in at spawn time for color
            size: 3 + Math.random() * 1.5,
            life: 1.0
        });
    }

    updateParticle(particle, deltaTime, engineData) {
        // Use particle's own speed multiplier (set at spawn) - prevents glitching on RPM change
        // Particles keep moving at their spawned speed, only new particles get new speed
        const velocity = particle.baseVelocity * particle.speedMultiplier;
        
        // Move forward - always positive, never backward
        particle.x += Math.max(0, velocity * deltaTime * 60);
        
        // Get current flow bounds and update Y to follow the channel
        const bounds = this.getFlowBounds(particle.x);
        const channelHeight = bounds.outer - bounds.hub;
        
        // Calculate target Y based on channel position
        let targetY;
        if (particle.isUpper) {
            targetY = this.centerY - bounds.hub - particle.channelPosition * channelHeight;
        } else {
            targetY = this.centerY + bounds.hub + particle.channelPosition * channelHeight;
        }
        
        // Smoothly interpolate Y position to follow the channel
        particle.y += (targetY - particle.y) * 0.2;
        
        // Add slight turbulence
        particle.y += (Math.random() - 0.5) * 0.3;
        
        // Clamp to stay within flow channel
        const minY = this.centerY - bounds.outer + 3;
        const maxY = this.centerY + bounds.outer - 3;
        if (particle.isUpper) {
            const hubLimit = this.centerY - bounds.hub - 2;
            particle.y = Math.max(minY, Math.min(hubLimit, particle.y));
        } else {
            const hubLimit = this.centerY + bounds.hub + 2;
            particle.y = Math.min(maxY, Math.max(hubLimit, particle.y));
        }
        
        // Fade out at nozzle exit
        if (particle.x > 1050 * this.scale) {
            particle.life -= 0.04;
        }
        
        return particle.life > 0 && particle.x < this.width + 50;
    }

    drawParticle(particle) {
        const ctx = this.ctx;
        const alpha = particle.life * 0.8;
        
        // Color based on BOTH position AND engine heat level
        const progress = particle.x / (1100 * this.scale);
        const heat = particle.heatLevel || 0.3; // Use particle's stored heat level
        
        let r, g, b;
        
        // Base colors shift warmer with higher heat level
        if (progress < 0.15) {
            // Intake air - more cyan at low power, more white/yellow at high power
            r = 100 + heat * 80;
            g = 180 + heat * 40;
            b = 255 - heat * 50;
        } else if (progress < 0.4) {
            // Compressor - blue-ish at low power, purple/pink at high power
            const t = (progress - 0.15) / 0.25;
            r = 100 + t * 60 + heat * 100;
            g = 160 + heat * 20 - t * 40;
            b = 255 - t * 80 - heat * 80;
        } else if (progress < 0.55) {
            // Combustor - yellow at low power, bright white/orange at high power
            const t = (progress - 0.4) / 0.15;
            r = 255;
            g = 220 - t * 80 - heat * 40;
            b = 80 - heat * 50;
        } else if (progress < 0.7) {
            // Turbine - orange, more red at high power
            r = 255;
            g = 160 - heat * 60;
            b = 60 - heat * 30;
        } else if (progress < 0.85) {
            // Afterburner - bright orange/red, very red at high power
            r = 255;
            g = 140 - heat * 80;
            b = 40 - heat * 20;
        } else {
            // Exhaust - fading orange/red
            r = 255;
            g = 160 - heat * 60;
            b = 80 - heat * 40;
        }
        
        // Clamp values
        r = Math.max(0, Math.min(255, Math.round(r)));
        g = Math.max(0, Math.min(255, Math.round(g)));
        b = Math.max(0, Math.min(255, Math.round(b)));
        
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.fill();
        
        // Add glow effect for hot particles (more glow at higher heat)
        if (progress > 0.35 || heat > 0.5) {
            const glowSize = particle.size * (1.5 + heat * 0.5);
            ctx.beginPath();
            ctx.arc(particle.x, particle.y, glowSize, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.25 * (0.5 + heat)})`;
            ctx.fill();
        }
    }

    animate(engineData) {
        const now = Date.now();
        const deltaTime = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.frameCount++;
        
        const latestData = window.currentEngineData || engineData || {};
        
        // Clear canvas with dark background
        this.ctx.fillStyle = '#12161a';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw engine
        this.drawEngine(latestData);
        
        // Spawn particles - spawn many per frame for dense flow
        const rpm = latestData?.rpm || 8000;
        // Higher spawn rate at higher RPM to compensate for faster movement
        const spawnRate = Math.max(10, Math.floor(rpm / 400)); // Even more particles at higher RPM
        
        for (let i = 0; i < spawnRate; i++) {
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
        
        // Limit particles
        if (this.particles.length > 1500) {
            this.particles = this.particles.slice(-1500);
        }
        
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
        console.log('Realistic turbojet engine visualization initialized');
    }, 500);
});
