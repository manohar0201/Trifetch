"""
Script to train the arrhythmia classifier on the dataset.
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).parent.parent.parent))

from app.utils.data_loader import ECGEventLoader
from app.preprocessing.feature_extractor import ECGFeatureExtractor
from app.models.classifier import ArrhythmiaClassifier
import numpy as np


def train_classifier(data_root: str, model_save_path: str = None):
    """
    Train the classifier on the dataset.
    
    Args:
        data_root: Root directory containing event folders
        model_save_path: Path to save trained model (optional)
    """
    print("Loading data...")
    loader = ECGEventLoader(data_root)
    events = loader.list_all_events()
    
    print(f"Found {len(events)} events")
    
    # Extract features and labels
    feature_extractor = ECGFeatureExtractor()
    features_list = []
    labels_list = []
    
    print("Extracting features...")
    for i, event in enumerate(events):
        if i % 20 == 0:
            print(f"Processing event {i+1}/{len(events)}")
        
        try:
            event_data = loader.load_event_data(event['event_id'], event['category'])
            ch1 = np.array(event_data['ecg_data']['ch1'])
            ch2 = np.array(event_data['ecg_data']['ch2'])
            
            # Extract features
            features = feature_extractor.extract_all_features(ch1, ch2)
            features_list.append(features)
            
            # Get label (event type)
            event_type = event_data['metadata'].get('Event_Name', event['event_type'])
            labels_list.append(event_type)
            
        except Exception as e:
            print(f"Error processing event {event['event_id']}: {e}")
            continue
    
    # Convert to numpy arrays
    X = np.array(features_list)
    y = np.array(labels_list)
    
    print(f"\nFeature matrix shape: {X.shape}")
    print(f"Labels: {np.unique(y, return_counts=True)}")
    
    # Train classifier
    print("\nTraining classifier...")
    classifier = ArrhythmiaClassifier()
    classifier.train(X, y)
    
    # Evaluate on training set (simple validation)
    predictions = classifier.predict(X)
    accuracy = np.mean(predictions == y)
    print(f"\nTraining accuracy: {accuracy:.3f}")
    
    # Save model if path provided
    if model_save_path:
        print(f"\nSaving model to {model_save_path}...")
        classifier.save(model_save_path)
        print("Model saved!")
    
    return classifier


if __name__ == "__main__":
    # Default paths
    data_root = "../../test-trifetch"
    model_path = "models/arrhythmia_classifier.pkl"
    
    train_classifier(data_root, model_path)

