"""
FastAPI Backend for Jet Engine Simulator
========================================

Modern FastAPI backend providing simulation endpoints with type safety,
automatic documentation, and enhanced performance.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional
import sys
import os

# Add parent directory to path to import engine module
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from engine import simulate_engine

app = FastAPI(
    title="JetSim Engine Simulator API",
    description="Advanced jet engine physics simulation with atmospheric effects",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],  # React dev servers
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SimulationRequest(BaseModel):
    """Request model for engine simulation parameters."""
    
    # Engine parameters mapped from web interface
    rpm: float = Field(default=8000, ge=1000, le=15000, description="Engine RPM (1000-15000)")
    fuel_air_ratio: float = Field(default=0.03, ge=0.01, le=0.08, description="Fuel-to-air ratio (0.01-0.08)")
    altitude: float = Field(default=0, ge=0, le=25000, description="Altitude in meters (0-25000)")
    windspeed: float = Field(default=0, ge=0, le=1000, description="Windspeed in m/s (0-1000)")
    
    # Optional advanced parameters
    afterburner_mode: bool = Field(default=False, description="Enable afterburner")
    afterburner_fuel: float = Field(default=2.0, ge=0.5, le=6.0, description="Afterburner fuel flow (kg/s)")
    
    class Config:
        schema_extra = {
            "example": {
                "rpm": 10000,
                "fuel_air_ratio": 0.035,
                "altitude": 10000,
                "windspeed": 250,
                "afterburner_mode": False,
                "afterburner_fuel": 2.0
            }
        }

class SimulationResponse(BaseModel):
    """Response model for simulation results."""
    
    # Core performance metrics
    thrust: float = Field(description="Net thrust in Newtons")
    exhaust_temperature: float = Field(description="Exhaust temperature in Kelvin")
    efficiency: float = Field(description="Thermal efficiency percentage")
    fuel_consumption: float = Field(description="Specific fuel consumption (kg/s/N)")
    
    # Flight condition data
    altitude: float = Field(description="Flight altitude (m)")
    mach_number: float = Field(description="Flight Mach number")
    ambient_temperature: float = Field(description="Ambient temperature (K)")
    ambient_pressure: float = Field(description="Ambient pressure (Pa)")
    ambient_density: float = Field(description="Air density (kg/m³)")
    
    # Engine component data
    compressor_exit_temp: float = Field(description="Compressor exit temperature (K)")
    combustor_exit_temp: float = Field(description="Combustor exit temperature (K)")
    turbine_exit_temp: float = Field(description="Turbine exit temperature (K)")
    
    # Visualization data for frontend
    normalized: Dict[str, float] = Field(description="Normalized values for UI visualization")
    
    # Status indicators
    afterburner_active: bool = Field(description="Afterburner operational status")
    ram_recovery: float = Field(description="Inlet ram pressure recovery factor")

def rpm_to_pressure_ratio(rpm: float) -> float:
    """Convert RPM to compressor pressure ratio."""
    # Typical correlation: higher RPM = higher pressure ratio
    # Modern jet engines: 3000-15000 RPM → 6:1 to 40:1 PR
    min_rpm, max_rpm = 1000, 15000
    min_pr, max_pr = 4.0, 35.0
    
    normalized_rpm = (rpm - min_rpm) / (max_rpm - min_rpm)
    pressure_ratio = min_pr + normalized_rpm * (max_pr - min_pr)
    return pressure_ratio

def fuel_air_ratio_to_flows(fuel_air_ratio: float, rpm: float) -> tuple[float, float]:
    """Convert fuel-air ratio and RPM to mass flow rates."""
    # Base air flow scales with RPM (compressor speed)
    base_air_flow = 30.0  # kg/s at minimum RPM
    max_air_flow = 150.0  # kg/s at maximum RPM
    
    rpm_factor = (rpm - 1000) / (15000 - 1000)
    air_flow = base_air_flow + rpm_factor * (max_air_flow - base_air_flow)
    
    # Fuel flow based on fuel-air ratio
    fuel_flow = air_flow * fuel_air_ratio
    
    return fuel_flow, air_flow

def windspeed_to_mach(windspeed: float, altitude: float) -> float:
    """Convert windspeed to Mach number based on altitude."""
    from engine import get_atmospheric_conditions
    
    # Get speed of sound at altitude
    temp, _, _ = get_atmospheric_conditions(altitude)
    speed_of_sound = (1.4 * 287 * temp) ** 0.5  # m/s
    
    # Calculate Mach number
    mach = windspeed / speed_of_sound
    return mach

@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "message": "JetSim Engine Simulator API v2.0",
        "documentation": "/docs",
        "status": "operational",
        "features": [
            "Advanced atmospheric modeling",
            "Mach number effects",
            "Afterburner simulation",
            "Real-time performance data"
        ]
    }

@app.post("/api/simulate", response_model=SimulationResponse)
async def simulate(request: SimulationRequest) -> SimulationResponse:
    """
    Run engine simulation with given parameters.
    
    Converts web interface parameters (RPM, fuel-air ratio, etc.) 
    to engine simulation parameters and returns performance data.
    """
    try:
        # Convert web interface parameters to engine parameters
        compressor_pr = rpm_to_pressure_ratio(request.rpm)
        fuel_flow, air_flow = fuel_air_ratio_to_flows(request.fuel_air_ratio, request.rpm)
        mach = windspeed_to_mach(request.windspeed, request.altitude)
        
        # Run engine simulation
        results = simulate_engine(
            compressor_pr=compressor_pr,
            fuel_flow=fuel_flow,
            air_flow=air_flow,
            altitude=request.altitude,
            mach=mach,
            afterburner_mode=request.afterburner_mode,
            afterburner_fuel=request.afterburner_fuel
        )
        
        # Enhanced normalized values for React frontend
        max_thrust = 100000.0 if request.afterburner_mode else 60000.0
        max_temp = 2500.0 if request.afterburner_mode else 1800.0
        
        normalized_data = {
            "thrust_factor": min(results["thrust"] / max_thrust, 1.0),
            "temp_factor": min((results["exhaust_temp"] - 500) / (max_temp - 500), 1.0),
            "efficiency_factor": max(0, results["efficiency"] / 100.0),
            "rpm_factor": (request.rpm - 1000) / (15000 - 1000),
            "afterburner_glow": 1.0 if request.afterburner_mode else 0.0,
            "altitude_factor": request.altitude / 25000.0,
            "mach_factor": min(mach / 3.0, 1.0),
            "fuel_air_ratio": request.fuel_air_ratio
        }
        
        # Create response
        response = SimulationResponse(
            thrust=results["thrust"],
            exhaust_temperature=results["exhaust_temp"],
            efficiency=results["efficiency"],
            fuel_consumption=results["fuel_consumption"],
            altitude=results["altitude"],
            mach_number=results["mach_number"],
            ambient_temperature=results["ambient_temp"],
            ambient_pressure=results["ambient_pressure"],
            ambient_density=results["ambient_density"],
            compressor_exit_temp=results["compressor_exit_temp"],
            combustor_exit_temp=results["combustor_exit_temp"],
            turbine_exit_temp=results["turbine_exit_temp"],
            normalized=normalized_data,
            afterburner_active=results["afterburner_active"],
            ram_recovery=results["ram_recovery"]
        )
        
        return response
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation error: {str(e)}")

@app.get("/api/presets")
async def get_presets():
    """Get predefined engine operating presets."""
    presets = {
        "idle": {
            "rpm": 3000,
            "fuel_air_ratio": 0.015,
            "altitude": 0,
            "windspeed": 0,
            "afterburner_mode": False,
            "description": "Ground idle operation"
        },
        "cruise": {
            "rpm": 8000,
            "fuel_air_ratio": 0.03,
            "altitude": 11000,
            "windspeed": 250,
            "afterburner_mode": False,
            "description": "Typical cruise flight"
        },
        "takeoff": {
            "rpm": 12000,
            "fuel_air_ratio": 0.05,
            "altitude": 0,
            "windspeed": 80,
            "afterburner_mode": False,
            "description": "Takeoff power setting"
        },
        "military": {
            "rpm": 14000,
            "fuel_air_ratio": 0.06,
            "altitude": 8000,
            "windspeed": 400,
            "afterburner_mode": True,
            "description": "Military power with afterburner"
        },
        "supercruise": {
            "rpm": 11000,
            "fuel_air_ratio": 0.035,
            "altitude": 15000,
            "windspeed": 420,
            "afterburner_mode": False,
            "description": "Supersonic cruise without afterburner"
        }
    }
    return presets

@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": "2024-01-01T00:00:00Z"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
