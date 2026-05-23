import {
  Component, Input, Output, EventEmitter, OnChanges, SimpleChanges,
  OnDestroy, AfterViewInit, ViewChild, ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { ApiService } from '../../services/api.service';
import { OverviewResponse, PeriodCompareResult } from '../../models/models';

Chart.register(...registerables);

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './overview.component.html',
})
export class OverviewComponent implements OnChanges, OnDestroy, AfterViewInit {
  @Input() startDate = '2026-01-01';
  @Input() endDate = '2026-05-02';
  @Output() startDateChange = new EventEmitter<string>();
  @Output() endDateChange = new EventEmitter<string>();

  @ViewChild('sentimentChart') sentimentChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('sourcesChart') sourcesChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('trendChart') trendChartRef!: ElementRef<HTMLCanvasElement>;

  overview: OverviewResponse | null = null;
  compareResult: PeriodCompareResult | null = null;
  loading = false;

  period1Start = '2026-01-01';
  period1End = '2026-02-28';
  period2Start = '2026-03-01';
  period2End = '2026-05-02';

  private sentimentChart: Chart | null = null;
  private sourcesChart: Chart | null = null;
  private trendChart: Chart | null = null;

  private viewReady = false;

  constructor(private api: ApiService) {}

  ngAfterViewInit() {
    this.viewReady = true;
    this.load();
  }

  ngOnChanges(changes: SimpleChanges) {
    if ((changes['startDate'] || changes['endDate']) && this.viewReady) {
      this.load();
    }
  }

  ngOnDestroy() {
    this.sentimentChart?.destroy();
    this.sourcesChart?.destroy();
    this.trendChart?.destroy();
  }

  load() {
    this.loading = true;
    this.api.getOverview(this.startDate, this.endDate).subscribe({
      next: (data) => {
        this.overview = data;
        this.loading = false;
        setTimeout(() => this.renderCharts(), 0);
      },
      error: () => { this.loading = false; },
    });
  }

  applyFilter() {
    this.startDateChange.emit(this.startDate);
    this.endDateChange.emit(this.endDate);
    this.load();
  }

  comparePeriods() {
    this.api.comparePeriods({
      period1Start: this.period1Start, period1End: this.period1End,
      period2Start: this.period2Start, period2End: this.period2End,
    }).subscribe({ next: (r) => this.compareResult = r });
  }

  exportExcel() {
    this.api.exportArticles(this.startDate, this.endDate).subscribe({
      next: (data) => {
        const rows = [['Источник', 'Заголовок', 'Дата', 'Тональность', 'K_акт', 'Ссылка']];
        data.articles.forEach((a: any) => rows.push([a.source, a.title, a.date, a.sentiment, a.k_act, a.url]));
        const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'IAS_Data_Export.csv'; a.click();
        URL.revokeObjectURL(url);
      },
    });
  }

  getRiskColor(): string {
    if (!this.overview) return '#ff9800';
    const idx = this.overview.stability_index;
    return idx >= 78 ? '#28a745' : idx >= 65 ? '#ff9800' : '#dc3545';
  }

  getRiskLabel(): string {
    if (!this.overview) return '● Средний риск эскалации';
    const idx = this.overview.stability_index;
    return idx >= 78 ? '● Низкий риск' : idx >= 65 ? '● Средний риск эскалации' : '● Высокий риск';
  }

  getSentClass(v: number): string {
    return Math.abs(v) < 0.05 ? 'sentiment-neutral' : v > 0 ? 'sentiment-positive' : 'sentiment-negative';
  }

  private renderCharts() {
    if (!this.overview) return;

    // Sentiment donut
    if (this.sentimentChartRef) {
      this.sentimentChart?.destroy();
      const ss = this.overview.sentiment_structure;
      this.sentimentChart = new Chart(this.sentimentChartRef.nativeElement, {
        type: 'doughnut',
        data: {
          labels: ['Позитив', 'Нейтрально', 'Негатив'],
          datasets: [{ data: [ss.positive, ss.neutral, ss.negative], backgroundColor: ['#28a745', '#94a3b8', '#dc3545'], borderWidth: 0, hoverOffset: 10 }],
        },
        options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
      } as ChartConfiguration);
    }

    // Top sources bar
    if (this.sourcesChartRef) {
      this.sourcesChart?.destroy();
      const srcs = this.overview.top_sources;
      this.sourcesChart = new Chart(this.sourcesChartRef.nativeElement, {
        type: 'bar',
        data: {
          labels: srcs.map(s => s.name.length > 15 ? s.name.substring(0, 12) + '...' : s.name),
          datasets: [{ label: 'Кол-во статей', data: srcs.map(s => s.count), backgroundColor: '#1e90ff', borderRadius: 5 }],
        },
        options: { maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { display: false } } } },
      } as ChartConfiguration);
    }

    // Trend line
    if (this.trendChartRef && this.overview.trend) {
      this.trendChart?.destroy();
      const t = this.overview.trend;
      this.trendChart = new Chart(this.trendChartRef.nativeElement, {
        type: 'line',
        data: {
          labels: t.labels,
          datasets: [
            { label: 'СМИ', data: t.media, borderColor: '#1e90ff', backgroundColor: '#1e90ff', tension: 0.3, borderWidth: 3, fill: false, spanGaps: true },
            { label: 'X (соцсети)', data: t.social, borderColor: '#17a2b8', backgroundColor: '#ffffff', tension: 0.3, borderWidth: 3, borderDash: [5, 2], spanGaps: true },
          ],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: { legend: { position: 'top' } },
          scales: {
            y: { beginAtZero: false, title: { display: true, text: 'Тональность' } },
            x: { title: { display: true, text: 'Неделя' } },
          },
        },
      } as ChartConfiguration);
    }
  }
}
