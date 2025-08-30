#!/usr/bin/env python3
"""
Test script for the Brayton cycle jet engine simulator.
"""

from engine import simulate_engine, compressor, combustor, turbine, nozzle
import numpy as np

def test_individual_components():
    """Test each component individually."""
    print("🔧 Testing Individual Components")
    print("-" * 40)
    
    # Test compressor
    T_out, P_out, W = compressor(288.15, 101325, 12.0, 0.85)
    print(f"Compressor Test:")
    print(f"  Outlet Temp: {T_out:.1f} K")
    print(f"  Outlet Pressure: {P_out:.0f} Pa")
    print(f"  Specific Work: {W:.0f} J/kg")
    
    # Test combustor
    T_out, P_out, W = combustor(T_out, P_out, 1.5, 50.0, 0.98, 0.05)
    print(f"\nCombustor Test:")
    print(f"  Outlet Temp: {T_out:.1f} K")
    print(f"  Outlet Pressure: {P_out:.0f} Pa")
    print(f"  Specific Work: {W:.0f} J/kg")
    
    # Test turbine
    T_out, P_out, W = turbine(T_out, P_out, 0.25, 0.88)
    print(f"\nTurbine Test:")
    print(f"  Outlet Temp: {T_out:.1f} K")
    print(f"  Outlet Pressure: {P_out:.0f} Pa")
    print(f"  Specific Work: {W:.0f} J/kg")
    
    # Test nozzle
    T_out, P_out, W = nozzle(T_out, P_out, 101325, 0.96)
    print(f"\nNozzle Test:")
    print(f"  Outlet Temp: {T_out:.1f} K")
    print(f"  Outlet Pressure: {P_out:.0f} Pa")
    print(f"  Specific Work: {W:.0f} J/kg")

def test_full_engine():
    """Test the complete engine simulation."""
    print("\n🚀 Testing Complete Engine")
    print("-" * 40)
    
    # Test with default parameters
    results = simulate_engine()
    
    print("Default Engine Configuration:")
    print(f"  Thrust: {results['thrust']:.1f} N")
    print(f"  Efficiency: {results['efficiency']:.2f}%")
    print(f"  Exhaust Temp: {results['exhaust_temp']:.1f} K")
    print(f"  Exhaust Velocity: {results['exhaust_velocity']:.1f} m/s")

def test_parameter_sweep():
    """Test engine with different parameters."""
    print("\n📊 Parameter Sweep Test")
    print("-" * 40)
    
    # Test different pressure ratios
    pressure_ratios = [8, 12, 16, 20]
    
    print("Pressure Ratio Effects:")
    print("PR\tThrust(N)\tEff(%)\tExh.Temp(K)")
    print("-" * 40)
    
    for pr in pressure_ratios:
        results = simulate_engine(compressor_pr=pr)
        print(f"{pr}\t{results['thrust']:.0f}\t\t{results['efficiency']:.1f}\t{results['exhaust_temp']:.0f}")

if __name__ == "__main__":
    print("🧪 Brayton Cycle Engine Test Suite")
    print("=" * 50)
    
    try:
        # Test individual components
        test_individual_components()
        
        # Test complete engine
        test_full_engine()
        
        # Test parameter variations
        test_parameter_sweep()
        
        print("\n✅ All tests completed successfully!")
        
    except Exception as e:
        print(f"\n❌ Test failed: {e}")
        import traceback
        traceback.print_exc()
