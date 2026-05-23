import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from './services/api.service';
import { OverviewComponent } from './components/overview/overview.component';
import { MediaAnalysisComponent } from './components/media-analysis/media-analysis.component';
import { SocialAnalysisComponent } from './components/social-analysis/social-analysis.component';
import { TensionMapComponent } from './components/tension-map/tension-map.component';
import { SettingsComponent } from './components/settings/settings.component';
import { TrendsComponent } from './components/trends/trends.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    OverviewComponent,
    MediaAnalysisComponent,
    SocialAnalysisComponent,
    TensionMapComponent,
    SettingsComponent,
    TrendsComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  activeTab = 0;
  loading = false;
  loadingMessage = '';

  startDate = '2026-01-01';
  endDate = '2026-05-02';

  constructor(private api: ApiService) {}

  showTab(n: number) {
    this.activeTab = n;
  }

  loadRss() {
    this.loading = true;
    this.loadingMessage = '⏳ Парсинг RSS-источников...';
    this.api.loadRss().subscribe({
      next: (res) => {
        this.loading = false;
        alert(`✅ Загружено!\nСтатей: ${res.loaded} (удалено дубликатов: ${res.duplicates_removed})\nВсего в базе: ${res.total_in_db}`);
      },
      error: () => {
        this.loading = false;
        alert('Ошибка при загрузке RSS. Проверьте, что backend запущен.');
      },
    });
  }

  clearAll() {
    if (confirm('Очистить все данные?')) {
      this.api.clearArticles().subscribe({
        next: () => alert('Базы очищены.'),
        error: () => alert('Ошибка при очистке.'),
      });
    }
  }
}
