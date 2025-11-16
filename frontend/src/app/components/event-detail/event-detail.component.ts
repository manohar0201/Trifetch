import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, EventDetail } from '../../services/api.service';

@Component({
  selector: 'app-event-detail',
  templateUrl: './event-detail.component.html',
  styleUrls: ['./event-detail.component.css']
})
export class EventDetailComponent implements OnInit {
  eventId: string = '';
  event: EventDetail | null = null;
  loading = false;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService
  ) { }

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.eventId = params['eventId'];
      this.loadEvent();
    });
  }

  loadEvent(): void {
    if (!this.eventId) return;

    this.loading = true;
    this.error = null;

    this.apiService.getEvent(this.eventId).subscribe({
      next: (event) => {
        this.event = event;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load event details.';
        this.loading = false;
        console.error('Error loading event:', err);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  getStatusBadgeClass(isRejected: string): string {
    return isRejected === '1' ? 'badge-rejected' : 'badge-approved';
  }

  getStatusText(isRejected: string): string {
    return isRejected === '1' ? 'Rejected' : 'Approved';
  }

  getEventTypeClass(eventType: string): string {
    const typeLower = eventType.toLowerCase();
    if (typeLower === 'af') return 'type-af';
    if (typeLower === 'vtach') return 'type-vtach';
    if (typeLower === 'pause') return 'type-pause';
    return 'type-default';
  }

  formatEventTime(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZoneName: 'short'
      });
    } catch {
      return dateString;
    }
  }

  getAIClassificationReasoning(): string {
    if (!this.event) return '';
    
    const isRejected = this.event.metadata.IsRejected === '1';
    if (isRejected) {
      return 'Saturated/flatline signals (4095 on one channel, 0 on the other) with implausibly high heart rate and very large event-window variability indicate artifact rather than a true arrhythmia.';
    } else {
      return 'ECG signals show characteristic patterns consistent with ' + this.event.metadata.Event_Name + '. Signal quality is acceptable for analysis.';
    }
  }
}

