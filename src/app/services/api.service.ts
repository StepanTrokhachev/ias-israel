import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Article, GeoEvent, OverviewResponse, PeriodCompareResult,
  RSSSource, SocialPost, SystemConfig, Indicator,
} from '../models/models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ─── Articles ──────────────────────────────────────────────────────────────

  getArticles(params: {
    start?: string; end?: string; sentiment?: string; search?: string;
  }): Observable<{ articles: Article[]; total: number }> {
    let p = new HttpParams();
    if (params.start) p = p.set('start', params.start);
    if (params.end) p = p.set('end', params.end);
    if (params.sentiment) p = p.set('sentiment', params.sentiment);
    if (params.search) p = p.set('search', params.search);
    return this.http.get<{ articles: Article[]; total: number }>(`${this.base}/api/articles`, { params: p });
  }

  loadRss(): Observable<{ loaded: number; duplicates_removed: number; total_in_db: number }> {
    return this.http.post<{ loaded: number; duplicates_removed: number; total_in_db: number }>(
      `${this.base}/api/articles/load-rss`, {}
    );
  }

  clearArticles(): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.base}/api/articles`);
  }

  // ─── Social posts ──────────────────────────────────────────────────────────

  getSocialPosts(params: {
    start?: string; end?: string; sentiment?: string; search?: string;
  }): Observable<{ posts: SocialPost[]; total: number }> {
    let p = new HttpParams();
    if (params.start) p = p.set('start', params.start);
    if (params.end) p = p.set('end', params.end);
    if (params.sentiment) p = p.set('sentiment', params.sentiment);
    if (params.search) p = p.set('search', params.search);
    return this.http.get<{ posts: SocialPost[]; total: number }>(`${this.base}/api/social/posts`, { params: p });
  }

  // ─── Analytics ────────────────────────────────────────────────────────────

  getOverview(start: string, end: string): Observable<OverviewResponse> {
    const p = new HttpParams().set('start', start).set('end', end);
    return this.http.get<OverviewResponse>(`${this.base}/api/analytics/overview`, { params: p });
  }

  comparePeriods(body: {
    period1Start: string; period1End: string;
    period2Start: string; period2End: string;
  }): Observable<PeriodCompareResult> {
    return this.http.post<PeriodCompareResult>(`${this.base}/api/analytics/compare-periods`, body);
  }

  getTrends(): Observable<{
    trend: { labels: string[]; data: number[] };
    forecast: { labels: string[]; data: number[] };
  }> {
    return this.http.get<{
      trend: { labels: string[]; data: number[] };
      forecast: { labels: string[]; data: number[] };
    }>(`${this.base}/api/analytics/trends`);
  }

  exportArticles(start: string, end: string): Observable<{ articles: Article[] }> {
    const p = new HttpParams().set('start', start).set('end', end);
    return this.http.get<{ articles: Article[] }>(`${this.base}/api/analytics/export`, { params: p });
  }

  // ─── Map ──────────────────────────────────────────────────────────────────

  getMapEvents(start: string, end: string, upTo?: string): Observable<{ events: GeoEvent[]; total: number }> {
    let p = new HttpParams().set('start', start).set('end', end);
    if (upTo) p = p.set('up_to', upTo);
    return this.http.get<{ events: GeoEvent[]; total: number }>(`${this.base}/api/map/events`, { params: p });
  }

  // ─── Config ───────────────────────────────────────────────────────────────

  getConfig(): Observable<{
    config: SystemConfig; indicators: Indicator[];
    sources: RSSSource[];
  }> {
    return this.http.get<{ config: SystemConfig; indicators: Indicator[]; sources: RSSSource[] }>(
      `${this.base}/api/config`
    );
  }

  saveConfig(config: SystemConfig, indicators: Indicator[]): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.base}/api/config`, { config, indicators });
  }

  addSource(name: string, rss_url: string, website_url: string): Observable<{ message: string; source: RSSSource }> {
    return this.http.post<{ message: string; source: RSSSource }>(
      `${this.base}/api/config/sources`, { name, rss_url, website_url }
    );
  }

  removeSource(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.base}/api/config/sources/${id}`);
  }
}
