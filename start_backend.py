#!/usr/bin/env python3
"""
FastAPI Backend Launcher
========================

Starts the JetSim FastAPI backend server with proper configuration.
"""

import uvicorn
import sys
import os

# Add current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def main():
    """Launch the FastAPI backend server."""
    print("🚀 Starting JetSim FastAPI Backend...")
    print("=" * 50)
    print("📡 Server will be available at: http://localhost:8000")
    print("📚 API Documentation: http://localhost:8000/docs")
    print("🔧 Interactive API: http://localhost:8000/redoc")
    print("=" * 50)
    
    # Configure and start server
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
        access_log=True
    )

if __name__ == "__main__":
    main()
