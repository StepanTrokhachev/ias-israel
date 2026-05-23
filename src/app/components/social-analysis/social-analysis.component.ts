import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { SocialPost } from '../../models/models';

interface AuthorRow {
  author: string;
  date: string;
  avgSentiment: number;
  avgLikes: number;
  url: string;
}

@Component({
  selector: 'app-social-analysis',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './social-analysis.component.html',
})
export class SocialAnalysisComponent implements OnChanges {
  @Input() startDate = '2026-01-01';
  @Input() endDate = '2026-05-02';

  posts: SocialPost[] = [];
  authors: AuthorRow[] = [];
  sentimentFilter = '';
  searchQuery = '';

  constructor(private api: ApiService) {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['startDate'] || changes['endDate']) {
      this.load();
    }
  }

  load() {
    this.api.getSocialPosts({
      start: this.startDate, end: this.endDate,
      sentiment: this.sentimentFilter || undefined,
      search: this.searchQuery || undefined,
    }).subscribe({
      next: (data) => {
        this.posts = data.posts;
        this.buildAuthors();
      },
    });
  }

  private buildAuthors() {
    const grouped: Record<string, SocialPost[]> = {};
    this.posts.forEach(p => {
      if (!grouped[p.author]) grouped[p.author] = [];
      grouped[p.author].push(p);
    });
    this.authors = Object.entries(grouped).map(([author, ps]) => ({
      author,
      date: ps[0].date,
      avgSentiment: ps.reduce((s, p) => s + p.sentiment, 0) / ps.length,
      avgLikes: Math.round(ps.reduce((s, p) => s + p.likes, 0) / ps.length),
      url: ps[0].url,
    }));
  }

  getSentClass(v: number): string {
    return Math.abs(v) < 0.05 ? 'sentiment-neutral' : v > 0 ? 'sentiment-positive' : 'sentiment-negative';
  }

  fmt(v: number): string {
    return Math.abs(v) < 0.05 ? '0.00' : v.toFixed(2);
  }
}
