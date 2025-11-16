"""
Feature extraction utilities for ECG signals.
"""
import numpy as np
from typing import Dict, List


class ECGFeatureExtractor:
    """Extract features from ECG signals for classification."""
    
    @staticmethod
    def extract_statistical_features(signal: np.ndarray) -> Dict[str, float]:
        """
        Extract statistical features from ECG signal.
        
        Args:
            signal: ECG signal array
            
        Returns:
            Dictionary of extracted features
        """
        return {
            'mean': float(np.mean(signal)),
            'std': float(np.std(signal)),
            'var': float(np.var(signal)),
            'min': float(np.min(signal)),
            'max': float(np.max(signal)),
            'median': float(np.median(signal)),
            'q25': float(np.percentile(signal, 25)),
            'q75': float(np.percentile(signal, 75)),
            'range': float(np.max(signal) - np.min(signal)),
        }
    
    @staticmethod
    def extract_heart_rate_features(signal: np.ndarray, sampling_rate: int = 200) -> Dict[str, float]:
        """
        Extract heart rate related features.
        
        Args:
            signal: ECG signal array
            sampling_rate: Sampling rate in Hz (default: 200)
            
        Returns:
            Dictionary of heart rate features
        """
        # Calculate approximate heart rate variability
        # Simple method: detect peaks (local maxima)
        diff = np.diff(signal)
        peaks = np.where((diff[:-1] > 0) & (diff[1:] < 0))[0]
        
        if len(peaks) < 2:
            rr_intervals = []
        else:
            rr_intervals = np.diff(peaks) / sampling_rate  # Convert to seconds
        
        if len(rr_intervals) == 0:
            return {
                'mean_hr': 0.0,
                'std_hr': 0.0,
                'hrv': 0.0,
            }
        
        mean_hr = 60.0 / np.mean(rr_intervals) if np.mean(rr_intervals) > 0 else 0
        std_hr = np.std(rr_intervals) * 1000  # Convert to milliseconds
        hrv = np.std(rr_intervals) / np.mean(rr_intervals) if np.mean(rr_intervals) > 0 else 0
        
        return {
            'mean_hr': float(mean_hr),
            'std_hr': float(std_hr),
            'hrv': float(hrv),
        }
    
    @staticmethod
    def extract_frequency_features(signal: np.ndarray, sampling_rate: int = 200) -> Dict[str, float]:
        """
        Extract frequency domain features using FFT.
        
        Args:
            signal: ECG signal array
            sampling_rate: Sampling rate in Hz (default: 200)
            
        Returns:
            Dictionary of frequency features
        """
        # Apply FFT
        fft_vals = np.fft.rfft(signal)
        fft_freq = np.fft.rfftfreq(len(signal), 1.0 / sampling_rate)
        power_spectrum = np.abs(fft_vals) ** 2
        
        # Find dominant frequency
        dominant_freq_idx = np.argmax(power_spectrum)
        dominant_freq = fft_freq[dominant_freq_idx]
        
        # Calculate power in different bands
        # Low frequency: 0-0.5 Hz, Mid: 0.5-2 Hz, High: 2-10 Hz
        low_band = np.sum(power_spectrum[fft_freq < 0.5])
        mid_band = np.sum(power_spectrum[(fft_freq >= 0.5) & (fft_freq < 2.0)])
        high_band = np.sum(power_spectrum[(fft_freq >= 2.0) & (fft_freq < 10.0)])
        total_power = np.sum(power_spectrum)
        
        return {
            'dominant_freq': float(dominant_freq),
            'low_band_power': float(low_band / total_power) if total_power > 0 else 0.0,
            'mid_band_power': float(mid_band / total_power) if total_power > 0 else 0.0,
            'high_band_power': float(high_band / total_power) if total_power > 0 else 0.0,
        }
    
    def extract_all_features(self, ch1: np.ndarray, ch2: np.ndarray, sampling_rate: int = 200) -> np.ndarray:
        """
        Extract all features from both channels.
        
        Args:
            ch1: Channel 1 ECG signal
            ch2: Channel 2 ECG signal
            sampling_rate: Sampling rate in Hz
            
        Returns:
            Feature vector as numpy array
        """
        features = []
        
        # Statistical features for both channels
        for ch_name, ch_data in [('ch1', ch1), ('ch2', ch2)]:
            stats = self.extract_statistical_features(ch_data)
            features.extend([stats[k] for k in sorted(stats.keys())])
            
            hr = self.extract_heart_rate_features(ch_data, sampling_rate)
            features.extend([hr[k] for k in sorted(hr.keys())])
            
            freq = self.extract_frequency_features(ch_data, sampling_rate)
            features.extend([freq[k] for k in sorted(freq.keys())])
        
        return np.array(features)

