"""
API routes for the ECG event classification service.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import numpy as np

from app.utils.data_loader import ECGEventLoader
from app.preprocessing.feature_extractor import ECGFeatureExtractor
from app.models.classifier import ArrhythmiaClassifier

router = APIRouter()

# Initialize data loader (will be set in main.py)
data_loader: Optional[ECGEventLoader] = None
classifier: Optional[ArrhythmiaClassifier] = None
feature_extractor = ECGFeatureExtractor()


def initialize_routes(loader: ECGEventLoader, model: ArrhythmiaClassifier):
    """Wire up the shared data loader and classifier used by the API."""
    global data_loader, classifier
    data_loader = loader
    classifier = model


class EventListItem(BaseModel):
    """Event list item response model."""
    event_id: str
    event_type: str
    status: str
    is_rejected: str
    patient_id: str
    event_time: str
    category: str


class ECGData(BaseModel):
    """ECG data response model."""
    ch1: List[float]
    ch2: List[float]
    sampling_rate: int
    duration_seconds: int
    total_samples: int


class EventPosition(BaseModel):
    """Event position in trace."""
    sample_index: int
    time_seconds: float


class EventDetailResponse(BaseModel):
    """Event detail response model."""
    event_id: str
    metadata: dict
    ecg_data: ECGData
    event_position: EventPosition


class ClassifyRequest(BaseModel):
    """Request model for classification."""
    ch1: List[float]
    ch2: List[float]
    sampling_rate: int = 200


class ClassificationResult(BaseModel):
    """Classification result model."""
    event_type: str
    confidence: float
    probabilities: dict


@router.get("/events", response_model=List[EventListItem])
async def list_events():
    """Get list of all events."""
    if data_loader is None:
        raise HTTPException(status_code=500, detail="Data loader not initialized")
    
    events = data_loader.list_all_events()
    return [EventListItem(**event) for event in events]


@router.get("/events/{event_id}", response_model=EventDetailResponse)
async def get_event(event_id: str):
    """Get detailed event data including ECG trace."""
    if data_loader is None:
        raise HTTPException(status_code=500, detail="Data loader not initialized")
    
    # Find event category
    category = data_loader.get_event_category_from_id(event_id)
    if category is None:
        raise HTTPException(status_code=404, detail=f"Event {event_id} not found")
    
    try:
        event_data = data_loader.load_event_data(event_id, category)
        return EventDetailResponse(**event_data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/classify", response_model=ClassificationResult)
async def classify_ecg(request: ClassifyRequest):
    """
    Classify ECG signal into arrhythmia event type.
    
    Args:
        request: ECG data (ch1, ch2 channels)
        
    Returns:
        Classification result with event type and confidence
    """
    if classifier is None or not classifier.is_trained:
        raise HTTPException(status_code=500, detail="Classifier not trained or initialized")
    
    try:
        # Convert to numpy arrays
        ch1 = np.array(request.ch1)
        ch2 = np.array(request.ch2)
        
        # Extract features
        features = feature_extractor.extract_all_features(ch1, ch2, request.sampling_rate)
        features = features.reshape(1, -1)  # Add batch dimension
        
        # Predict
        prediction = classifier.predict(features)[0]
        probabilities = classifier.predict_proba(features)[0]
        
        # Create probability dict
        prob_dict = {
            class_name: float(prob)
            for class_name, prob in zip(classifier.classes_, probabilities)
        }
        
        confidence = float(max(probabilities))
        
        return ClassificationResult(
            event_type=prediction,
            confidence=confidence,
            probabilities=prob_dict
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Classification error: {str(e)}")


@router.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "data_loader_initialized": data_loader is not None,
        "classifier_trained": classifier is not None and classifier.is_trained if classifier else False
    }

