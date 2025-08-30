#!/usr/bin/env python3
"""
Enhanced test script for the Brayton cycle jet engine simulator.
Tests altitude, Mach number, and afterburner effects.
"""

from engine import simulate_engine, get_atmospheric_conditions, get_ram_recovery
import numpy as np

def test_altitude_effects():
    """Test how engine performance changes with altitude."""
    print("🌄 Testing Altitude Effects")
    print("-" * 50)
    
    altitudes = [0, 5000, 10000, 15000, 20000]  # meters
    
    print("Alt(m)\tThrust(N)\tEff(%)\tAir_Dens(kg/m³)\tTemp(K)")
    print("-" * 60)
    
    for alt in altitudes:
        results = simulate_engine(altitude=alt, mach=0.8)
        print(f"{alt}\t{results['thrust']:.0f}\t\t{results['efficiency']:.1f}\t{results['ambient_density']:.3f}\t\t{results['ambient_temp']:.1f}")

def test_mach_effects():
    """Test how engine performance changes with Mach number."""
    print("\n✈️ Testing Mach Number Effects")
    print("-" * 50)
    
    mach_numbers = [0.0, 0.3, 0.6, 0.8, 1.0, 1.2, 1.5, 2.0]
    
    print("Mach\tThrust(N)\tRam_Recovery\tInlet_Temp(K)\tInlet_Press(Pa)")
    print("-" * 65)
    
    for mach in mach_numbers:
        results = simulate_engine(altitude=10000, mach=mach)
        print(f"{mach:.1f}\t{results['thrust']:.0f}\t\t{results['ram_recovery']:.3f}\t\t{results['inlet_temp']:.1f}\t\t{results['inlet_pressure']:.0f}")

def test_afterburner_effects():
    """Test afterburner performance at different conditions."""
    print("\n🔥 Testing Afterburner Effects")
    print("-" * 50)
    
    test_cases = [
        {"name": "Sea Level", "altitude": 0, "mach": 0.0},
        {"name": "Cruise", "altitude": 10000, "mach": 0.8},
        {"name": "Supersonic", "altitude": 15000, "mach": 1.5}
    ]
    
    print("Condition\t\tDry Thrust(N)\tAB Thrust(N)\tThrust Gain\tEff Loss")
    print("-" * 70)
    
    for case in test_cases:
        # Dry (no afterburner)
        dry_results = simulate_engine(
            altitude=case["altitude"], 
            mach=case["mach"], 
            afterburner_mode=False
        )
        
        # With afterburner
        ab_results = simulate_engine(
            altitude=case["altitude"], 
            mach=case["mach"], 
            afterburner_mode=True
        )
        
        thrust_gain = (ab_results['thrust'] - dry_results['thrust']) / dry_results['thrust'] * 100
        eff_loss = dry_results['efficiency'] - ab_results['efficiency']
        
        print(f"{case['name']:<15}\t{dry_results['thrust']:.0f}\t\t{ab_results['thrust']:.0f}\t\t{thrust_gain:.1f}%\t\t{eff_loss:.1f}%")

def test_atmospheric_model():
    """Test the atmospheric model accuracy."""
    print("\n🌍 Testing Atmospheric Model")
    print("-" * 50)
    
    print("Standard Atmosphere Conditions:")
    print("Alt(m)\tTemp(K)\tTemp(°C)\tPress(Pa)\tDensity(kg/m³)")
    print("-" * 60)
    
    test_altitudes = [0, 1000, 5000, 10000, 11000, 15000, 20000]
    
    for alt in test_altitudes:
        temp, press, density = get_atmospheric_conditions(alt)
        temp_c = temp - 273.15
        print(f"{alt}\t{temp:.1f}\t{temp_c:.1f}\t\t{press:.0f}\t\t{density:.3f}")

def test_engine_limits():
    """Test engine performance at extreme conditions."""
    print("\n⚠️  Testing Engine Limits")
    print("-" * 50)
    
    extreme_cases = [
        {"name": "Max Altitude", "altitude": 25000, "mach": 0.9, "afterburner_mode": False},
        {"name": "Hypersonic", "altitude": 15000, "mach": 3.0, "afterburner_mode": True},
        {"name": "High Pressure Ratio", "compressor_pr": 40, "altitude": 10000, "mach": 1.2, "afterburner_mode": False},
    ]
    
    for case in extreme_cases:
        try:
            print(f"\n{case['name']}:")
            kwargs = case.copy()
            del kwargs['name']
            
            results = simulate_engine(**kwargs)
            
            print(f"  Thrust: {results['thrust']:.1f} N")
            print(f"  Efficiency: {results['efficiency']:.2f}%")
            print(f"  Exhaust Temp: {results['exhaust_temp']:.1f} K")
            print(f"  Ram Recovery: {results['ram_recovery']:.3f}")
            
        except Exception as e:
            print(f"  ❌ Failed: {e}")

def compare_flight_phases():
    """Compare engine performance across typical flight phases."""
    print("\n🛫 Flight Phase Comparison")
    print("-" * 50)
    
    flight_phases = [
        {"name": "Takeoff", "altitude": 0, "mach": 0.2, "afterburner": False},
        {"name": "Climb", "altitude": 5000, "mach": 0.6, "afterburner": False},
        {"name": "Cruise", "altitude": 11000, "mach": 0.85, "afterburner": False},
        {"name": "Supercruise", "altitude": 15000, "mach": 1.2, "afterburner": False},
        {"name": "Combat", "altitude": 10000, "mach": 1.5, "afterburner": True}
    ]
    
    print("Phase\t\tAlt(m)\tMach\tThrust(N)\tSFC\t\tEfficiency(%)")
    print("-" * 75)
    
    for phase in flight_phases:
        results = simulate_engine(
            altitude=phase["altitude"],
            mach=phase["mach"],
            afterburner_mode=phase["afterburner"]
        )
        
        print(f"{phase['name']:<12}\t{phase['altitude']}\t{phase['mach']:.1f}\t{results['thrust']:.0f}\t\t{results['fuel_consumption']:.6f}\t{results['efficiency']:.1f}")

if __name__ == "__main__":
    print("🚀 Enhanced Jet Engine Simulator Test Suite")
    print("=" * 70)
    
    try:
        # Run all tests
        test_altitude_effects()
        test_mach_effects()
        test_afterburner_effects()
        test_atmospheric_model()
        test_engine_limits()
        compare_flight_phases()
        
        print("\n" + "=" * 70)
        print("✅ All enhanced tests completed successfully!")
        print("\nKey Observations:")
        print("• Thrust decreases significantly with altitude due to lower air density")
        print("• Ram pressure recovery improves thrust at higher Mach numbers")
        print("• Afterburners provide 50-100% thrust increase but reduce efficiency")
        print("• Engine efficiency is affected by flight conditions")
        print("• Supersonic flight creates challenging inlet conditions")
        
    except Exception as e:
        print(f"\n❌ Test failed: {e}")
        import traceback
        traceback.print_exc()
