"""
Main FastAPI application for ECG event classification service.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import sys

# Add parent directory to path for imports
sys.path.append(str(Path(__file__).parent.parent))

from app.api.routes import router, initialize_routes
from app.utils.data_loader import ECGEventLoader
from app.models.classifier import ArrhythmiaClassifier

# Initialize FastAPI app
app = FastAPI(
    title="TriFetch ECG Event Classification API",
    description="API for classifying arrhythmia events from ECG data",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(router, prefix="/api", tags=["api"])


# Initialize data loader and classifier on startup
@app.on_event("startup")
async def startup_event():
    """Initialize data loader and load trained model."""
    # Paths relative to backend directory
    data_root = Path(__file__).parent.parent.parent / "test-trifetch"
    model_path = Path(__file__).parent / "models" / "arrhythmia_classifier.pkl"
    
    # Initialize data loader
    loader = ECGEventLoader(str(data_root))
    
    # Initialize classifier
    classifier = ArrhythmiaClassifier()
    
    # Try to load trained model, if not available, train it
    if model_path.exists():
        print(f"Loading trained model from {model_path}")
        classifier.load(str(model_path))
    else:
        print("No trained model found. Please train the model first.")
        print("Run: python -m app.models.train_model")
        # For development, we'll continue without trained model
        # In production, this should raise an error
    
    # Initialize routes
    initialize_routes(loader, classifier)
    print("API initialized successfully!")


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "TriFetch ECG Event Classification API",
        "docs": "/docs",
        "health": "/api/health"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

