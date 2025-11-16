import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface EventListItem {
  event_id: string;
  event_type: string;
  status: string;
  is_rejected: string;
  patient_id: string;
  event_time: string;
  category: string;
}

export interface ECGData {
  ch1: number[];
  ch2: number[];
  sampling_rate: number;
  duration_seconds: number;
  total_samples: number;
}

export interface EventPosition {
  sample_index: number;
  time_seconds: number;
}

export interface EventDetail {
  event_id: string;
  metadata: {
    Patient_IR_ID: string;       // anonymized patient id
    EventOccuredTime: string;    // original event timestamp
    Event_Name: string;          // AF, VTACH, PAUSE
    IsRejected: string;          // "0" or "1"
    EventIndex: number;          // index of event within 90s window
  };
  ecg_data: ECGData;
  event_position: EventPosition;
}

export interface ClassificationResult {
  event_type: string;
  confidence: number;
  probabilities: { [key: string]: number };
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://localhost:8000/api';

  constructor(private http: HttpClient) { }

  getEvents(): Observable<EventListItem[]> {
    return this.http.get<EventListItem[]>(`${this.apiUrl}/events`);
  }

  getEvent(eventId: string): Observable<EventDetail> {
    return this.http.get<EventDetail>(`${this.apiUrl}/events/${eventId}`);
  }

  classifyECG(ch1: number[], ch2: number[], samplingRate: number = 200): Observable<ClassificationResult> {
    return this.http.post<ClassificationResult>(`${this.apiUrl}/classify`, {
      ch1,
      ch2,
      sampling_rate: samplingRate
    });
  }

  healthCheck(): Observable<any> {
    return this.http.get(`${this.apiUrl}/health`);
  }
}

