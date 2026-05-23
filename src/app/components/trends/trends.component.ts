import {
  Component, Input, OnChanges, SimpleChanges,
  OnDestroy, AfterViewInit, ViewChild, ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { ApiService } from '../../services/api.service';

Chart.register(...registerables);

@Component({
  selector: 'app-trends',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './trends.component.html',
})
export class TrendsComponent implements OnChanges, OnDestroy, AfterViewInit {
  @Input() active = false;

  @ViewChild('trendChart') trendRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('forecastChart') forecastRef!: ElementRef<HTMLCanvasElement>;

  private trendChart: Chart | null = null;
  private forecastChart: Chart | null = null;
  private viewReady = false;

  constructor(private api: ApiService) {}

  ngAfterViewInit() {
    this.viewReady = true;
    if (this.active) this.load();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['active'] && this.active && this.viewReady) {
      this.load();
    }
  }

  ngOnDestroy() {
    this.trendChart?.destroy();
    this.forecastChart?.destroy();
  }

  private load() {
    this.api.getTrends().subscribe({
      next: (data) => setTimeout(() => this.render(data), 0),
    });
  }

  private render(data: { trend: { labels: string[]; data: number[] }; forecast: { labels: string[]; data: number[] } }) {
    if (this.trendRef) {
      this.trendChart?.destroy();
      this.trendChart = new Chart(this.trendRef.nativeElement, {
        type: 'line',
        data: {
          labels: data.trend.labels,
          datasets: [{
            label: 'Уровень стабильности (40–95)',
            data: data.trend.data,
            borderColor: '#1e90ff',
            backgroundColor: 'rgba(30,144,255,0.15)',
            borderWidth: 5,
            tension: 0.35,
            pointRadius: 7,
            pointHoverRadius: 12,
            pointBackgroundColor: '#ffffff',
            pointBorderColor: '#1e90ff',
            pointBorderWidth: 3,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { intersect: false, mode: 'index' },
          plugins: { legend: { display: true, position: 'top' } },
          scales: {
            y: { min: 40, max: 95, ticks: { stepSize: 5, font: { size: 13 } } },
            x: { ticks: { font: { size: 13 }, padding: 12 } },
          },
        },
      } as ChartConfiguration);
    }

    if (this.forecastRef) {
      this.forecastChart?.destroy();
      this.forecastChart = new Chart(this.forecastRef.nativeElement, {
        type: 'line',
        data: {
          labels: data.forecast.labels,
          datasets: [{
            label: 'Прогноз стабильности',
            data: data.forecast.data,
            borderColor: '#ff9800',
            borderDash: [5, 5],
            backgroundColor: 'rgba(255,152,0,0.15)',
            borderWidth: 4,
            tension: 0.4,
            pointRadius: 8,
            pointHoverRadius: 12,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: true, position: 'top' } },
          scales: { y: { min: 40, max: 95, ticks: { stepSize: 5 } } },
        },
      } as ChartConfiguration);
    }
  }
}
