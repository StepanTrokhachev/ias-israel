import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { Indicator, RSSSource, SystemConfig } from '../../models/models';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
})
export class SettingsComponent implements OnInit {
  config: SystemConfig = {
    baseStability: 85, sensitivityBase: 22, minSensitivity: 12, indicatorScoreBase: 7.3,
    p1Weight: 0.45, p2Weight: 0.3, p3Weight: 0.025, varianceAmp: 4,
    lateThresholdDate: '2026-03-20', veryLateThresholdDate: '2026-03-26', minMentionsForEvent: 2,
  };
  indicators: Indicator[] = [];
  sources: RSSSource[] = [];

  newSourceName = '';
  newSourceRss = '';
  newSourceUrl = '';

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getConfig().subscribe({
      next: (data) => {
        this.config = data.config;
        this.indicators = data.indicators.map(i => ({ ...i }));
        this.sources = data.sources;
      },
    });
  }

  changeScore(idx: number, delta: number) {
    const ind = this.indicators[idx];
    ind.score = Math.max(0, Math.min(10, parseFloat((ind.score + delta).toFixed(1))));
  }

  saveAll() {
    this.api.saveConfig(this.config, this.indicators).subscribe({
      next: () => alert('✅ Настройки сохранены и применены!'),
      error: () => alert('Ошибка при сохранении.'),
    });
  }

  resetAll() {
    if (confirm('Сбросить в��е настройки?')) location.reload();
  }

  addSource() {
    if (!this.newSourceName.trim() || !this.newSourceRss.trim()) {
      alert('Заполните название и RSS!');
      return;
    }
    this.api.addSource(this.newSourceName, this.newSourceRss, this.newSourceUrl).subscribe({
      next: (res) => {
        this.sources.push(res.source);
        this.newSourceName = '';
        this.newSourceRss = '';
        this.newSourceUrl = '';
      },
    });
  }

  removeSource(id: number) {
    if (confirm('Удалить источник?')) {
      this.api.removeSource(id).subscribe({
        next: () => { this.sources = this.sources.filter(s => s.id !== id); },
      });
    }
  }
}
