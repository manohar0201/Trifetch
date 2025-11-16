#!/bin/bash
# Quick start script for backend

echo "Starting TriFetch Backend Server..."
echo ""

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Install dependencies
echo "Installing dependencies..."
pip install -r requirements.txt

# Check if model exists, if not train it
if [ ! -f "app/models/arrhythmia_classifier.pkl" ]; then
    echo ""
    echo "Model not found. Training model..."
    cd app
    python -m models.train_model
    cd ..
fi

# Start the server
echo ""
echo "Starting FastAPI server on http://localhost:8000"
echo "API Docs available at: http://localhost:8000/docs"
echo ""
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

