import {
  Component, Input, OnChanges, OnDestroy, SimpleChanges,
  AfterViewInit, ViewChild, ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import 'leaflet.heat';
import { ApiService } from '../../services/api.service';
import { GeoEvent } from '../../models/models';

@Component({
  selector: 'app-tension-map',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tension-map.component.html',
})
export class TensionMapComponent implements OnChanges, OnDestroy, AfterViewInit {
  @Input() startDate = '2026-01-01';
  @Input() endDate = '2026-05-02';
  @Input() active = false;

  @ViewChild('mapEl') mapElRef!: ElementRef<HTMLDivElement>;

  events: GeoEvent[] = [];
  sliderValue = 100;
  sliderCurrentDate = '';
  showMarkersChecked = true;
  showHeatmapChecked = true;
  isPlaying = false;

  private map: L.Map | null = null;
  private heatLayer: any = null;
  private markerGroup: L.LayerGroup | null = null;
  private animInterval: any = null;
  private viewReady = false;
  constructor(private api: ApiService) {}

  ngAfterViewInit() {
    this.viewReady = true;
    this.sliderCurrentDate = this.endDate;
    if (this.active) this.initMap();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['active'] && this.active && this.viewReady) {
      setTimeout(() => this.initMap(), 150);
    }
    if ((changes['startDate'] || changes['endDate']) && this.map) {
      this.sliderCurrentDate = this.endDate;
      this.loadEvents();
    }
  }

  ngOnDestroy() {
    this.stopAnimation();
    this.map?.remove();
  }

  private initMap() {
    if (!this.mapElRef) return;

    this.map?.remove();

    this.map = L.map(this.mapElRef.nativeElement, { zoomControl: true }).setView([31.8, 35.0], 8);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(this.map);

    this.markerGroup = L.layerGroup().addTo(this.map);
    this.loadEvents();
  }

  private loadEvents(upTo?: string) {
    if (!this.map) return;
    this.api.getMapEvents(this.startDate, this.endDate, upTo).subscribe({
      next: (data) => {
        this.events = data.events;
        this.renderMarkers(data.events);
        this.renderHeatmap(data.events);
        this.toggleLayers();
      },
    });
  }

  private renderMarkers(events: GeoEvent[]) {
    if (!this.map || !this.markerGroup) return;
    this.markerGroup.clearLayers();

    if (events.length === 0) {
      L.marker([31.8, 35.0])
        .addTo(this.markerGroup)
        .bindPopup('<b>Нет событий в выбранном периоде</b>').openPopup();
      return;
    }

    events.forEach(ev => {
      const size = Math.max(32, 24 + Math.round(ev.intensity * 42));
      const icon = L.divIcon({
        html: `<div style="background:${ev.base_color};color:white;width:${size}px;height:${size}px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:${Math.round(size * 0.58)}px;font-weight:bold;box-shadow:0 0 15px rgba(0,0,0,0.7);border:3px solid white;">${ev.count}</div>`,
        iconSize: [size, size],
        className: 'custom-marker',
      });
      const popup = this.buildPopup(ev);
      L.marker([ev.lat, ev.lon], { icon })
        .addTo(this.markerGroup!)
        .bindPopup(popup, { maxWidth: 460 });
    });
  }

  private renderHeatmap(events: GeoEvent[]) {
    if (!this.map) return;
    if (this.heatLayer) this.map.removeLayer(this.heatLayer);

    const pts = events.map(ev => [ev.lat, ev.lon, Math.min(1.0, Math.pow(ev.count / 5, 0.75) * 0.85 + 0.25)]);
    if (pts.length > 0) {
      this.heatLayer = (L as any).heatLayer(pts, {
        radius: 42, blur: 28, maxZoom: 10, max: 1.0, minOpacity: 0.35,
        gradient: { 0.2: '#3388ff', 0.4: '#00ccff', 0.55: '#00ff88', 0.7: '#ffdd00', 0.85: '#ff8800', 1.0: '#ff2222' },
      }).addTo(this.map);
    }
  }

  private buildPopup(ev: GeoEvent): string {
    let html = `<b style="color:${ev.base_color}">${ev.name}</b><br><small><strong>${ev.count}</strong> упоминаний • Последнее: ${ev.last_mention}</small><hr style="margin:8px 0;">`;
    ev.articles.forEach(a => {
      html += `<div style="margin:8px 0;font-size:0.9em;"><a href="${a.url}" target="_blank" style="color:#1e90ff">${a.title}</a><br><small>${a.source} • ${a.date}</small></div>`;
    });
    return html;
  }

  toggleLayers() {
    if (!this.map || !this.markerGroup) return;
    if (this.showMarkersChecked) this.markerGroup.addTo(this.map);
    else this.map.hasLayer(this.markerGroup) && this.map.removeLayer(this.markerGroup);
    if (this.heatLayer) {
      if (this.showHeatmapChecked) this.heatLayer.addTo(this.map);
      else this.map.hasLayer(this.heatLayer) && this.map.removeLayer(this.heatLayer);
    }
  }

  onSliderChange() {
    const pct = this.sliderValue / 100;
    const start = new Date(this.startDate).getTime();
    const end = new Date(this.endDate).getTime();
    const cur = new Date(start + (end - start) * pct);
    this.sliderCurrentDate = cur.toISOString().split('T')[0];
    this.loadEvents(this.sliderCurrentDate);
  }

  setQuickFilter(days: number) {
    const end = new Date(this.endDate);
    let start: Date;
    if (days > 0) { start = new Date(end); start.setDate(start.getDate() - days); }
    else start = new Date('2026-01-01');
    this.loadEvents();
  }

  toggleAnimation() {
    if (this.isPlaying) {
      this.stopAnimation();
    } else {
      this.isPlaying = true;
      this.sliderValue = 0;
      this.animInterval = setInterval(() => {
        this.sliderValue = Math.min(100, this.sliderValue + 3);
        this.onSliderChange();
        if (this.sliderValue >= 100) this.stopAnimation();
      }, 180);
    }
  }

  private stopAnimation() {
    clearInterval(this.animInterval);
    this.isPlaying = false;
  }

  getIntensityColor(intensity: number): string {
    return intensity > 0.7 ? '#dc3545' : intensity > 0.4 ? '#ff9800' : '#28a745';
  }
}
