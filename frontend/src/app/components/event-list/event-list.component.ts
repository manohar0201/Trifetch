import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService, EventListItem } from '../../services/api.service';

@Component({
  selector: 'app-event-list',
  templateUrl: './event-list.component.html',
  styleUrls: ['./event-list.component.css']
})
export class EventListComponent implements OnInit {
  events: EventListItem[] = [];
  filteredEvents: EventListItem[] = [];
  displayedEvents: EventListItem[] = [];
  loading = false;
  error: string | null = null;
  
  // Filters
  activeStatusFilter: string = 'unreviewed';
  searchTerm: string = '';
  
  // Pagination state
  currentPage: number = 1;
  itemsPerPage: number = 10;
  totalPages: number = 1;
  
  // Sorting state
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  constructor(
    private apiService: ApiService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(): void {
    this.loading = true;
    this.error = null;

    this.apiService.getEvents().subscribe({
      next: (events) => {
        this.events = events;
        this.applyFilters();
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Could not load events. Please make sure the backend is running on port 8000.';
        this.loading = false;
        console.error('Error loading events:', err);
      }
    });
  }

  applyFilters(): void {
    let filtered = [...this.events];
    
    // Apply status filter
    if (this.activeStatusFilter === 'unreviewed') {
      // Show all for now, can be customized
      filtered = filtered;
    } else if (this.activeStatusFilter === 'approved') {
      filtered = filtered.filter(e => e.status.toLowerCase() === 'approved');
    } else if (this.activeStatusFilter === 'rejected') {
      filtered = filtered.filter(e => e.status.toLowerCase() === 'rejected');
    }
    
    // Apply search
    if (this.searchTerm) {
      const search = this.searchTerm.toLowerCase();
      filtered = filtered.filter(event => 
        event.event_id.toLowerCase().includes(search) ||
        event.patient_id.toLowerCase().includes(search) ||
        event.event_type.toLowerCase().includes(search)
      );
    }
    
    this.filteredEvents = filtered;
    this.totalPages = Math.ceil(this.filteredEvents.length / this.itemsPerPage);
    this.updateDisplayedEvents();
  }

  updateDisplayedEvents(): void {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.displayedEvents = this.filteredEvents.slice(start, end);
  }

  onStatusFilterChange(status: string): void {
    this.activeStatusFilter = status;
    this.currentPage = 1;
    this.applyFilters();
  }

  onSearchChange(): void {
    this.currentPage = 1;
    this.applyFilters();
  }

  getStatusCount(status: string): number {
    if (status === 'unreviewed') return this.events.length;
    if (status === 'approved') return this.events.filter(e => e.status.toLowerCase() === 'approved').length;
    if (status === 'rejected') return this.events.filter(e => e.status.toLowerCase() === 'rejected').length;
    return 0;
  }

  viewEvent(eventId: string): void {
    this.router.navigate(['/event', eventId]);
  }

  getEventTypeClass(eventType: string): string {
    const typeLower = eventType.toLowerCase();
    if (typeLower === 'af' || typeLower === 'afib') return 'event-afib';
    if (typeLower === 'vtach') return 'event-vtach';
    if (typeLower === 'pause') return 'event-pause';
    return 'event-default';
  }

  formatDate(dateString: string): string {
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

  getTimeInQueue(eventTime: string): string {
    try {
      const eventDate = new Date(eventTime);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - eventDate.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      return `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
    } catch {
      return 'N/A';
    }
  }

  // Pagination
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updateDisplayedEvents();
    }
  }

  changeItemsPerPage(count: number): void {
    this.itemsPerPage = count;
    this.currentPage = 1;
    this.totalPages = Math.ceil(this.filteredEvents.length / this.itemsPerPage);
    this.updateDisplayedEvents();
  }

  // Sorting
  sort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    
    this.filteredEvents.sort((a, b) => {
      let aVal: any, bVal: any;
      
      switch (column) {
        case 'patient':
          aVal = a.patient_id;
          bVal = b.patient_id;
          break;
        case 'event':
          aVal = a.event_type;
          bVal = b.event_type;
          break;
        case 'time':
          aVal = new Date(a.event_time).getTime();
          bVal = new Date(b.event_time).getTime();
          break;
        default:
          return 0;
      }
      
      if (aVal < bVal) return this.sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    
    this.updateDisplayedEvents();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return '';
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisible = 7;
    
    if (this.totalPages <= maxVisible) {
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (this.currentPage <= 4) {
        for (let i = 1; i <= 7; i++) {
          pages.push(i);
        }
        pages.push(-1); // Ellipsis
        pages.push(this.totalPages);
      } else if (this.currentPage >= this.totalPages - 3) {
        pages.push(1);
        pages.push(-1); // Ellipsis
        for (let i = this.totalPages - 6; i <= this.totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push(-1); // Ellipsis
        for (let i = this.currentPage - 2; i <= this.currentPage + 2; i++) {
          pages.push(i);
        }
        pages.push(-1); // Ellipsis
        pages.push(this.totalPages);
      }
    }
    
    return pages;
  }
}

