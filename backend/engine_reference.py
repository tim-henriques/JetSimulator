"""
J57-P-1 reference performance data
==================================

Verified from NASA NTRS 20090025895 (NACA RM SE54D30):
"Preliminary Altitude Performance Characteristics of the J57-P-1
Turbojet Engine with Fixed-Area Exhaust Nozzle" (Bloomer & Miller, 1954).

Afterburner (wet) values are NOT in that report (J57-P-1 test engine had no
afterburner). Wet-mode targets follow J57-P-21 / J79-GE-8 class literature,
which align with typical J57/J79 military turbojet operating points.
"""

# --- Verified from NACA RM SE54D30 (sea-level static, manufacturer rating) ---
ENGINE_NAME = "J57-P-1"
NASA_CITATION = "NTRS 20090025895 / NACA RM SE54D30"

RATED_INBOARD_RPM = 9602  # rpm at rated thrust
RATED_THRUST_LBF = 9500  # lbf, sea-level static
RATED_THRUST_N = RATED_THRUST_LBF * 4.4482216153

CORRECTED_AIRFLOW_LB_S = 163.0  # lb/s at rated corrected inboard speed
CORRECTED_AIRFLOW_KG_S = CORRECTED_AIRFLOW_LB_S * 0.45359237  # ~73.9 kg/s

TURBINE_OUTLET_TEMP_LIMIT_F = 1100.0  # °F (outboard turbine control limit)
TURBINE_OUTLET_TEMP_LIMIT_K = (TURBINE_OUTLET_TEMP_LIMIT_F - 32) * 5 / 9 + 273.15

NOZZLE_AREA_SQ_FT = 2.58
NOZZLE_AREA_M2 = NOZZLE_AREA_SQ_FT * 0.092903

# Component data at rated speed (from report text / figures)
COMBUSTOR_EFFICIENCY = 0.994  # 99.4% peak at high Reynolds number
COMBUSTOR_PRESSURE_LOSS = 0.055  # ~5.5% at rated speed
COMPRESSOR_EFFICIENCY = 0.85  # overall ~85% at high Reynolds number
TURBINE_EFFICIENCY = 0.85
NOZZLE_VELOCITY_COEFF = 0.975  # reference 1 in report

# Altitude SFC from report (Mach 0.81, not sea-level static)
SFC_ALTITUDE_MIN_LB_LBF_H = 1.057
SFC_ALTITUDE_MAX_LB_LBF_H = 1.169

# --- Dry military operating point (calibrated to match rated thrust) ---
DRY_MAX = {
    "rpm": RATED_INBOARD_RPM,
    "air_flow_kg_s": CORRECTED_AIRFLOW_KG_S,
    "fuel_air_ratio": 0.014,
    "compressor_pr": 9.0,
    "afterburner_mode": False,
    "afterburner_fuel_kg_s": 0.0,
}

# --- Wet / afterburner (J57-P-21 / J79 class; not in NTRS 20090025895) ---
WET_MAX = {
    "rpm": RATED_INBOARD_RPM,
    "air_flow_kg_s": CORRECTED_AIRFLOW_KG_S,
    "fuel_air_ratio": 0.014,
    "compressor_pr": 9.0,
    "afterburner_mode": True,
    "afterburner_fuel_kg_s": 2.5,
}

# Literature range for J57/J79 class with afterburner
WET_THRUST_LBF_RANGE = (16900, 18000)
WET_EGT_F_RANGE = (2500, 2550)
WET_SFC_LB_LBF_H = 2.10
WET_THERMAL_EFF_RANGE = (0.12, 0.15)

AFTERBURNER_EXIT_TEMP_MAX_K = (WET_EGT_F_RANGE[1] - 32) * 5 / 9 + 273.15  # ~1673 K

# Conversion helpers
LB_LBF_H_TO_KG_N_S = 0.45359237 / (4.4482216153 * 3600.0)


def sfc_lb_per_lbf_h(sfc_kg_n_s: float) -> float:
    """Convert SFC from kg/(N·s) to lb/(lbf·h)."""
    return sfc_kg_n_s / LB_LBF_H_TO_KG_N_S


def sfc_g_per_kn_s(sfc_kg_n_s: float) -> float:
    """Convert SFC from kg/(N·s) to g/(kN·s)."""
    return sfc_kg_n_s * 1e6
