import { Component, Input, OnInit, OnChanges, SimpleChanges, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { ECGData, EventPosition } from '../../services/api.service';

@Component({
  selector: 'app-ecg-chart',
  templateUrl: './ecg-chart.component.html',
  styleUrls: ['./ecg-chart.component.css']
})
export class EcgChartComponent implements OnInit, OnChanges, AfterViewInit {
  @Input() ecgData!: ECGData;
  @Input() eventPosition!: EventPosition;
  @ViewChild('chartCanvas', { static: true }) chartCanvas!: ElementRef<HTMLCanvasElement>;

  private ctx!: CanvasRenderingContext2D;
  private hoveredSample: number | null = null;
  private highlightStart: number = 0;
  private highlightEnd: number = 0;

  ngOnInit(): void {
    if (this.chartCanvas) {
      this.ctx = this.chartCanvas.nativeElement.getContext('2d')!;
      this.drawChart();
      this.setupEventHandlers();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['ecgData'] || changes['eventPosition']) {
      this.drawChart();
    }
  }

  setupEventHandlers(): void {
    const canvas = this.chartCanvas.nativeElement;
    
    canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    canvas.addEventListener('mouseleave', () => this.onMouseLeave());
  }

  onMouseMove(event: MouseEvent): void {
    const canvas = this.chartCanvas.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const sampleIndex = Math.floor((x / canvas.width) * this.ecgData.total_samples);
    
    if (sampleIndex >= 0 && sampleIndex < this.ecgData.total_samples) {
      this.hoveredSample = sampleIndex;
      
      // Highlight event region (blue highlight as bonus feature)
      const eventSample = this.eventPosition.sample_index;
      const windowSize = 2000; // ~10 seconds at 200 Hz
      this.highlightStart = Math.max(0, eventSample - windowSize);
      this.highlightEnd = Math.min(this.ecgData.total_samples, eventSample + windowSize);
      
      this.drawChart();
    }
  }

  onMouseLeave(): void {
    this.hoveredSample = null;
    this.drawChart();
  }

  drawChart(): void {
    if (!this.ecgData || !this.ctx) return;

    const canvas = this.chartCanvas.nativeElement;
    const width = canvas.width;
    const height = canvas.height;
    const padding = 40;
    const plotWidth = width - 2 * padding;
    const plotHeight = height - 2 * padding;

    // Clear canvas - white background
    this.ctx.clearRect(0, 0, width, height);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, width, height);

    // ECG Paper Grid Settings
    // Small squares: 1mm = ~3.78 pixels (at 25mm/sec and 200 samples/sec)
    // Large squares: 5mm = ~18.9 pixels
    const smallSquareSize = 4; // pixels (approximate 1mm)
    const largeSquareSize = smallSquareSize * 5; // 5mm squares
    
    // Draw red ECG paper grid (like medical ECG paper)
    this.drawECGGrid(padding, padding, plotWidth, plotHeight, smallSquareSize, largeSquareSize);

    // Draw highlight region (bonus feature - blue highlight on hover)
    if (this.hoveredSample !== null) {
      const startX = padding + (this.highlightStart / this.ecgData.total_samples) * plotWidth;
      const endX = padding + (this.highlightEnd / this.ecgData.total_samples) * plotWidth;
      this.ctx.fillStyle = 'rgba(33, 150, 243, 0.15)'; // Light blue
      this.ctx.fillRect(startX, padding, endX - startX, plotHeight);
    }

    // Draw single channel ECG signal (ch1 only, like in the image)
    const ch1Data = this.ecgData.ch1;

    // Normalize data for display
    const minVal = Math.min(...ch1Data);
    const maxVal = Math.max(...ch1Data);
    const range = maxVal - minVal || 1;

    // Draw ECG signal in red (matching medical ECG style)
    this.drawECGSignal(ch1Data, padding, padding, plotWidth, plotHeight, minVal, range);

    // Draw event marker (red vertical line)
    const eventX = padding + (this.eventPosition.sample_index / this.ecgData.total_samples) * plotWidth;
    this.ctx.strokeStyle = '#d32f2f'; // Darker red for event marker
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(eventX, padding);
    this.ctx.lineTo(eventX, padding + plotHeight);
    this.ctx.stroke();

    // Event label
    this.ctx.fillStyle = '#d32f2f';
    this.ctx.font = 'bold 11px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('EVENT', eventX, padding - 5);
    
    // Event time label
    const eventTimeSeconds = this.eventPosition.time_seconds;
    const minutes = Math.floor(eventTimeSeconds / 60);
    const seconds = (eventTimeSeconds % 60).toFixed(2);
    const secondsStr = seconds.padStart(5, '0');
    this.ctx.fillText(`${minutes}:${secondsStr}`, eventX, padding + plotHeight + 18);

    // Draw hover indicator
    if (this.hoveredSample !== null) {
      const hoverX = padding + (this.hoveredSample / this.ecgData.total_samples) * plotWidth;
      const timeAtHover = (this.hoveredSample / this.ecgData.sampling_rate);
      const hoverMinutes = Math.floor(timeAtHover / 60);
      const hoverSeconds = (timeAtHover % 60).toFixed(2);
      
      this.ctx.strokeStyle = '#666';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([5, 5]);
      this.ctx.beginPath();
      this.ctx.moveTo(hoverX, padding);
      this.ctx.lineTo(hoverX, padding + plotHeight);
      this.ctx.stroke();
      this.ctx.setLineDash([]);

      // Hover time label
      this.ctx.fillStyle = '#333';
      this.ctx.font = '10px Arial';
      this.ctx.textAlign = 'center';
      const hoverSecondsStr = hoverSeconds.padStart(5, '0');
      this.ctx.fillText(`${hoverMinutes}:${hoverSecondsStr}`, hoverX, padding - 15);
    }
  }

  drawECGGrid(offsetX: number, offsetY: number, width: number, height: number, smallSize: number, largeSize: number): void {
    // Draw small grid squares (light red lines)
    this.ctx.strokeStyle = '#ffcccc'; // Light red
    this.ctx.lineWidth = 0.5;

    // Vertical lines (small grid)
    for (let x = offsetX; x <= offsetX + width; x += smallSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, offsetY);
      this.ctx.lineTo(x, offsetY + height);
      this.ctx.stroke();
    }

    // Horizontal lines (small grid)
    for (let y = offsetY; y <= offsetY + height; y += smallSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(offsetX, y);
      this.ctx.lineTo(offsetX + width, y);
      this.ctx.stroke();
    }

    // Draw large grid squares (darker red lines - every 5mm)
    this.ctx.strokeStyle = '#ff6666'; // Medium red
    this.ctx.lineWidth = 1;

    // Vertical lines (large grid)
    for (let x = offsetX; x <= offsetX + width; x += largeSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, offsetY);
      this.ctx.lineTo(x, offsetY + height);
      this.ctx.stroke();
    }

    // Horizontal lines (large grid)
    for (let y = offsetY; y <= offsetY + height; y += largeSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(offsetX, y);
      this.ctx.lineTo(offsetX + width, y);
      this.ctx.stroke();
    }

    // Draw center line (darker red for reference)
    const centerY = offsetY + height / 2;
    this.ctx.strokeStyle = '#ff3333'; // Darker red
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(offsetX, centerY);
    this.ctx.lineTo(offsetX + width, centerY);
    this.ctx.stroke();
  }

  drawECGSignal(
    data: number[],
    offsetX: number,
    offsetY: number,
    width: number,
    height: number,
    minVal: number,
    range: number
  ): void {
    if (!data || data.length === 0) return;

    const stepX = width / data.length;
    const centerY = offsetY + height / 2;

    // Draw ECG signal in black
    this.ctx.strokeStyle = '#000000'; // Black ECG signal
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();

    for (let i = 0; i < data.length; i++) {
      const x = offsetX + i * stepX;
      const normalized = (data[i] - minVal) / range;
      // Center the signal vertically with amplitude scaling
      const amplitudeScale = 0.8; // Scale to use 80% of available height
      const y = centerY - ((normalized - 0.5) * height * amplitudeScale);

      if (i === 0) {
        this.ctx.moveTo(x, y);
      } else {
        this.ctx.lineTo(x, y);
      }
    }

    this.ctx.stroke();
  }


  resizeCanvas(): void {
    const canvas = this.chartCanvas.nativeElement;
    const container = canvas.parentElement;
    
    if (container) {
      canvas.width = container.clientWidth || 1200;
      canvas.height = container.clientHeight || 600;
      this.drawChart();
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.resizeCanvas();
      window.addEventListener('resize', () => this.resizeCanvas());
    }, 100);
  }
}

