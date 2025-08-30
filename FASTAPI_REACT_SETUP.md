# 🚀 JetSim FastAPI + React Setup Guide

## 🌟 **What's New**

Your JetSim application has been completely modernized with:

- **🔥 FastAPI Backend**: Type-safe, high-performance API with automatic documentation
- **⚛️ React Frontend**: Modern, responsive UI with real-time charts and interactive controls  
- **📊 Live Charts**: Real-time thrust and temperature visualization using Recharts
- **🎛️ Interactive Controls**: Sliders for RPM, fuel-air ratio, altitude, and windspeed
- **📱 Responsive Design**: Works perfectly on desktop, tablet, and mobile

## 🏗️ **Architecture Overview**

```
JetSim/
├── backend/
│   ├── main.py              # FastAPI application
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── api/            # API communication
│   │   └── App.js          # Main application
│   ├── package.json        # Node.js dependencies
│   └── start_frontend.sh   # Frontend launcher
├── engine.py               # Enhanced physics engine
└── start_backend.py        # Backend launcher
```

## 🚀 **Quick Start**

### **Step 1: Install Python Dependencies**
```bash
cd /Users/weyron/Tim\ Code/JetSim
pip install fastapi uvicorn numpy pydantic
```

### **Step 2: Start the Backend**
```bash
python3 start_backend.py
```
✅ **Backend will be running at: http://localhost:8000**
📚 **API Docs available at: http://localhost:8000/docs**

### **Step 3: Install Node.js (if not installed)**
Visit https://nodejs.org/ and install Node.js 16+

### **Step 4: Start the Frontend**
```bash
cd frontend
./start_frontend.sh
```
✅ **Frontend will be running at: http://localhost:3000**

## 🎛️ **New Interactive Features**

### **Enhanced Control Panel:**
- **🔄 RPM Slider**: 1,000 - 15,000 RPM with real-time response
- **⛽ Fuel-Air Ratio**: 0.01 - 0.08 for precise fuel control  
- **🌄 Altitude Control**: 0 - 25,000m with atmospheric effects
- **💨 Windspeed**: 0 - 1,000 m/s affecting Mach calculations
- **🔥 Afterburner Toggle**: On/off with additional fuel control
- **🎯 Smart Presets**: Idle, Cruise, Takeoff, Military, Supercruise

### **Live Performance Charts:**
- **📈 Real-time Thrust Graph**: Area chart showing thrust output over time
- **🌡️ Temperature Monitoring**: Line chart tracking exhaust temperature
- **🔥 Component Temperatures**: Bar chart of compressor, combustor, turbine temps
- **⚡ Efficiency Tracking**: Area chart showing thermal efficiency trends
- **📊 Combined Overview**: Multi-line chart with all key metrics

### **Advanced Status Display:**
- **🚀 Primary Metrics**: Thrust, temperature, efficiency, fuel rate with progress bars
- **✈️ Flight Conditions**: Altitude, Mach, air density, ram recovery
- **🔧 Engine Status**: Performance alerts, thermal warnings, afterburner status
- **🔥 Component Monitoring**: Real-time temperature readouts

## 🔧 **Parameter Mapping**

The web interface intelligently maps user-friendly controls to engine physics:

| **Web Control** | **Engine Parameter** | **Conversion** |
|-----------------|---------------------|----------------|
| RPM (1k-15k) | Compressor Pressure Ratio | 4:1 to 35:1 |
| Fuel-Air Ratio (0.01-0.08) | Fuel & Air Flow Rates | Dynamic scaling |
| Altitude (0-25km) | Atmospheric Conditions | Standard atmosphere |
| Windspeed (0-1000 m/s) | Mach Number | Speed of sound calculation |

## 📡 **API Endpoints**

### **POST /simulate**
Main simulation endpoint with enhanced parameters:
```json
{
  "rpm": 10000,
  "fuel_air_ratio": 0.035,
  "altitude": 10000,
  "windspeed": 250,
  "afterburner_mode": false,
  "afterburner_fuel": 2.0
}
```

### **GET /presets**
Returns predefined engine configurations:
- `idle`: Ground operations
- `cruise`: Typical flight
- `takeoff`: High power
- `military`: Afterburner power  
- `supercruise`: Supersonic cruise

### **GET /docs**
Interactive API documentation (Swagger UI)

## 🎯 **Real-Time Features**

### **Live Updates:**
- **300ms Debouncing**: Smooth parameter changes without lag
- **50-Point History**: Charts maintain recent performance data
- **Automatic Scaling**: Charts adapt to different operational ranges
- **Error Handling**: Graceful degradation if backend is unavailable

### **Visual Feedback:**
- **Color-Coded Metrics**: Performance status with intuitive colors
- **Progress Bars**: Visual indicators for thrust, temperature, efficiency
- **Status Badges**: Alert system for performance and thermal conditions
- **Gradient Charts**: Beautiful visualizations with transparency effects

## 🌐 **Development URLs**

| **Service** | **URL** | **Purpose** |
|-------------|---------|-------------|
| React Frontend | http://localhost:3000 | Main user interface |
| FastAPI Backend | http://localhost:8000 | API server |
| API Documentation | http://localhost:8000/docs | Interactive API docs |
| Alternative Docs | http://localhost:8000/redoc | ReDoc documentation |

## 🔄 **Running Both Services**

### **Terminal 1 (Backend):**
```bash
cd /Users/weyron/Tim\ Code/JetSim
python3 start_backend.py
```

### **Terminal 2 (Frontend):**
```bash
cd /Users/weyron/Tim\ Code/JetSim/frontend  
./start_frontend.sh
```

## 🎮 **Usage Examples**

### **Simulating Fighter Jet Takeoff:**
1. Set RPM to 12,000
2. Fuel-Air Ratio to 0.05
3. Altitude to 0m (sea level)
4. Windspeed to 80 m/s
5. Watch thrust and temperature respond in real-time!

### **High-Altitude Cruise:**
1. Use "Cruise" preset
2. Adjust altitude to 11,000m  
3. Set windspeed to 250 m/s (Mach 0.8)
4. Observe efficiency optimization

### **Afterburner Combat Mode:**
1. Use "Military" preset
2. Enable afterburner toggle
3. Watch dramatic thrust increase
4. Monitor thermal warnings

## 🚨 **Troubleshooting**

### **Backend Issues:**
- Ensure Python 3.8+ is installed
- Install dependencies: `pip install -r backend/requirements.txt`
- Check port 8000 is available

### **Frontend Issues:**
- Install Node.js 16+ from nodejs.org
- Run `npm install` in frontend directory
- Ensure backend is running first

### **Connection Issues:**
- Verify both services are running
- Check no firewall blocking localhost ports
- Try refreshing the browser

## 🎉 **Features Comparison**

| **Feature** | **Old Flask** | **New FastAPI + React** |
|-------------|---------------|-------------------------|
| UI Framework | HTML Templates | Modern React Components |
| API Documentation | Manual | Automatic Swagger/ReDoc |
| Real-time Updates | Page Reload | Live WebSocket-style |
| Charts | Static | Interactive Recharts |
| Type Safety | None | Full TypeScript-style |
| Mobile Support | Basic | Fully Responsive |
| Performance | Good | Excellent |
| Development | Slow | Hot Reload |

## 🎯 **Next Steps**

Your modernized JetSim is now ready for:
- 🔗 **Sketchfab Integration**: Connect to 3D models
- 📱 **Mobile App**: React Native conversion
- 🌐 **Cloud Deployment**: Vercel/Netlify frontend + cloud backend
- 🤖 **ML Integration**: AI-powered engine optimization
- 🎮 **VR/AR**: Immersive engine visualization

**Enjoy your state-of-the-art jet engine simulator!** 🚀✨
