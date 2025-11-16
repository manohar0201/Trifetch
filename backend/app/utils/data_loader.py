"""
Data loading utilities for ECG event data.
"""
import json
import os
import glob
from pathlib import Path
from typing import Dict, List, Tuple, Optional
import numpy as np
import pandas as pd


class ECGEventLoader:
    """Helper for listing events and loading their ECG data from disk."""
    
    def __init__(self, data_root: str):
        """
        Initialize the data loader.
        
        Args:
            data_root: Root directory containing event folders (AF_Approved, etc.)
        """
        self.data_root = Path(data_root)
        self.event_folders = {
            'AF_Approved': self.data_root / 'AF_Approved',
            'AF_Rejected': self.data_root / 'AF_Rejected',
            'VTACH_Approved': self.data_root / 'VTACH_Approved',
            'VTACH_Rejected': self.data_root / 'VTACH_Rejected',
            'PAUSE_Approved': self.data_root / 'PAUSE_Approved',
            'PAUSE_Rejected': self.data_root / 'PAUSE_Rejected',
        }
        self._events_cache = None
    
    def list_all_events(self) -> List[Dict]:
        """Return a flat list of all events in the dataset with basic metadata."""
        events = []
        
        for category, folder_path in self.event_folders.items():
            if not folder_path.exists():
                continue
            
            # Get event type and status from folder name
            parts = category.split('_')
            event_type = parts[0]  # AF, VTACH, or PAUSE
            status = parts[1].lower()  # approved or rejected
            
            # Iterate through event folders
            for event_dir in folder_path.iterdir():
                if not event_dir.is_dir():
                    continue
                
                event_id = event_dir.name
                json_file = event_dir / f"event_{event_id}.json"
                
                if json_file.exists():
                    with open(json_file, 'r') as f:
                        metadata = json.load(f)
                    
                    events.append({
                        'event_id': event_id,
                        'event_type': metadata.get('Event_Name', event_type),
                        'status': status,
                        'is_rejected': metadata.get('IsRejected', '1' if status == 'rejected' else '0'),
                        'patient_id': metadata.get('Patient_IR_ID', ''),
                        'event_time': metadata.get('EventOccuredTime', ''),
                        'category': category,
                        'folder_path': str(event_dir)
                    })
        
        return events
    
    def load_event_data(self, event_id: str, category: str) -> Dict:
        """Load ECG data and metadata for a specific event."""
        event_folder = self.event_folders.get(category)
        if not event_folder or not event_folder.exists():
            raise ValueError(f"Category {category} not found")
        
        event_dir = event_folder / event_id
        if not event_dir.exists():
            raise ValueError(f"Event {event_id} not found in {category}")
        
        # Load metadata
        json_file = event_dir / f"event_{event_id}.json"
        with open(json_file, 'r') as f:
            metadata = json.load(f)
        
        # Load ECG files (3 files, 30 seconds each)
        ecg_files = sorted(list(event_dir.glob("ECGData_*.txt")))
        if len(ecg_files) != 3:
            raise ValueError(f"Expected 3 ECG files, found {len(ecg_files)}")
        
        # Load and combine ECG data
        ch1_data = []
        ch2_data = []
        
        for ecg_file in ecg_files:
            df = pd.read_csv(ecg_file, header=None, names=['ch1', 'ch2'])
            ch1_data.extend(df['ch1'].values)
            ch2_data.extend(df['ch2'].values)
        
        # Convert to numpy arrays
        ch1_array = np.array(ch1_data)
        ch2_array = np.array(ch2_data)
        
        # Get event index
        event_index = metadata.get('EventIndex', 0)
        event_time_seconds = event_index / 200.0  # Convert sample index to seconds
        
        return {
            'event_id': event_id,
            'metadata': metadata,
            'ecg_data': {
                'ch1': ch1_array.tolist(),
                'ch2': ch2_array.tolist(),
                'sampling_rate': 200,
                'duration_seconds': 90,
                'total_samples': len(ch1_array)
            },
            'event_position': {
                'sample_index': event_index,
                'time_seconds': event_time_seconds
            }
        }
    
    def get_event_category_from_id(self, event_id: str) -> Optional[str]:
        """
        Find which category contains the given event_id.
        
        Args:
            event_id: Event identifier
            
        Returns:
            Category name or None if not found
        """
        for category, folder_path in self.event_folders.items():
            if not folder_path.exists():
                continue
            event_dir = folder_path / event_id
            if event_dir.exists():
                return category
        return None

