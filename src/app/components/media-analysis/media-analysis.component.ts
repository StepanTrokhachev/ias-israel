import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { Article } from '../../models/models';

interface SourceRow {
  name: string;
  count: number;
  avgSentiment: number;
  avgKact: number;
  websiteUrl: string;
}

@Component({
  selector: 'app-media-analysis',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './media-analysis.component.html',
})
export class MediaAnalysisComponent implements OnChanges {
  @Input() startDate = '2026-01-01';
  @Input() endDate = '2026-05-02';

  articles: Article[] = [];
  sources: SourceRow[] = [];
  sentimentFilter = '';
  searchQuery = '';

  private sourceLinks: Record<string, string> = {
    'The Jerusalem Post - Главная': 'https://www.jpost.com/',
    'JPost - Israel Politics & Diplomacy': 'https://www.jpost.com/',
    'JPost - Arab Israeli Conflict': 'https://www.jpost.com/',
    'JPost - Gaza News': 'https://www.jpost.com/',
    'Haaretz - Latest': 'https://www.haaretz.com/',
    'Haaretz - Security & Aviation': 'https://www.haaretz.com/',
    'Times of Israel - Главная': 'https://www.timesofisrael.com/',
    'Arutz Sheva (INN)': 'https://www.israelnationalnews.com/',
    'i24NEWS - English': 'https://www.i24news.tv/',
    'Ynet News': 'https://www.ynetnews.com/',
    'Reuters - Israel & Hamas': 'https://www.reuters.com/',
    'Reuters - Middle East': 'https://www.reuters.com/',
    'BBC Middle East': 'https://www.bbc.com/news/world/middle_east',
    'Google News - Israel Politics': 'https://news.google.com/',
    'Google News - Israel Security & Conflict': 'https://news.google.com/',
    'JTA - Jewish Telegraphic Agency': 'https://www.jta.org/',
    'The Algemeiner': 'https://www.algemeiner.com/',
    'World Israel News': 'https://worldisraelnews.com/',
    'The Jerusalem Post - Opinion': 'https://www.jpost.com/',
    'Sky News - Middle East': 'https://news.sky.com/',
  };

  constructor(private api: ApiService) {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['startDate'] || changes['endDate']) {
      this.load();
    }
  }

  load() {
    this.api.getArticles({
      start: this.startDate, end: this.endDate,
      sentiment: this.sentimentFilter || undefined,
      search: this.searchQuery || undefined,
    }).subscribe({
      next: (data) => {
        this.articles = data.articles;
        this.buildSources();
      },
    });
  }

  private buildSources() {
    const grouped: Record<string, Article[]> = {};
    this.articles.forEach(a => {
      if (!grouped[a.source]) grouped[a.source] = [];
      grouped[a.source].push(a);
    });
    this.sources = Object.entries(grouped).map(([name, arts]) => ({
      name,
      count: arts.length,
      avgSentiment: arts.reduce((s, a) => s + a.sentiment, 0) / arts.length,
      avgKact: arts.reduce((s, a) => s + a.k_act, 0) / arts.length,
      websiteUrl: this.sourceLinks[name] || '#',
    }));
  }

  getSentClass(v: number): string {
    return Math.abs(v) < 0.05 ? 'sentiment-neutral' : v > 0 ? 'sentiment-positive' : 'sentiment-negative';
  }

  fmt(v: number): string {
    return Math.abs(v) < 0.05 ? '0.00' : v.toFixed(2);
  }
}
