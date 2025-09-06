import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface CardChangeEvent {
  hasCard: boolean;
  timestamp: number;
  confidence: number;
}

@Injectable({
  providedIn: 'root'
})
export class AutomaticCardDetectorService {
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private isMonitoring = false;
  private lastCardState = false;
  private stateChangeThreshold = 3; // Anzahl konsistenter Frames
  private currentStateCount = 0;
  
  // Observable für Karten-Änderungen
  public cardChangeEvent$ = new BehaviorSubject<CardChangeEvent | null>(null);

  /**
   * Startet die automatische Kartenerkennung
   */
  async startAutoDetection(videoElement: HTMLVideoElement): Promise<boolean> {
    try {
      console.log('🎥 Starte automatische Kartenerkennung...');
      
      this.video = videoElement;
      this.canvas = document.createElement('canvas');
      this.ctx = this.canvas.getContext('2d');
      
      if (!this.ctx) {
        throw new Error('Canvas Context nicht verfügbar');
      }

      this.isMonitoring = true;
      this.monitorVideoFeed();
      
      console.log('✅ Automatische Kartenerkennung gestartet');
      return true;
      
    } catch (error) {
      console.error('❌ Fehler beim Starten der automatischen Erkennung:', error);
      return false;
    }
  }

  /**
   * Stoppt die automatische Kartenerkennung
   */
  stopAutoDetection(): void {
    console.log('🛑 Stoppe automatische Kartenerkennung...');
    this.isMonitoring = false;
    this.video = null;
    this.canvas = null;
    this.ctx = null;
  }

  /**
   * Überwacht kontinuierlich den Video-Feed
   */
  private monitorVideoFeed(): void {
    if (!this.isMonitoring || !this.video || !this.canvas || !this.ctx) {
      return;
    }

    // Setze Canvas-Größe auf Video-Größe
    this.canvas.width = this.video.videoWidth;
    this.canvas.height = this.video.videoHeight;

    // Zeichne aktuellen Frame
    this.ctx.drawImage(this.video, 0, 0);

    // Analysiere ob eine Karte vorhanden ist
    const hasCard = this.detectCardPresence();
    
    // Prüfe auf Statusänderung
    this.checkForCardChange(hasCard);

    // Nächsten Frame analysieren
    setTimeout(() => this.monitorVideoFeed(), 500); // Alle 500ms prüfen
  }

  /**
   * Erkennt ob eine Karte im Bild vorhanden ist
   */
  private detectCardPresence(): boolean {
    if (!this.canvas || !this.ctx) return false;

    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    const data = imageData.data;

    // Analysiere Bildmitte (da die Karte dort positioniert wird)
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    const analyzeWidth = this.canvas.width * 0.6; // 60% der Bildbreite
    const analyzeHeight = this.canvas.height * 0.6; // 60% der Bildhöhe

    const startX = Math.floor(centerX - analyzeWidth / 2);
    const startY = Math.floor(centerY - analyzeHeight / 2);
    const endX = Math.floor(centerX + analyzeWidth / 2);
    const endY = Math.floor(centerY + analyzeHeight / 2);

    let darkPixels = 0;
    let totalPixels = 0;
    let avgBrightness = 0;

    // Analysiere jeden 5. Pixel für Performance
    for (let y = startY; y < endY; y += 5) {
      for (let x = startX; x < endX; x += 5) {
        if (x >= 0 && x < this.canvas.width && y >= 0 && y < this.canvas.height) {
          const index = (y * this.canvas.width + x) * 4;
          const brightness = (data[index] + data[index + 1] + data[index + 2]) / 3;
          
          avgBrightness += brightness;
          totalPixels++;
          
          // Karte ist dunkler als weißer Hintergrund
          if (brightness < 160) {
            darkPixels++;
          }
        }
      }
    }

    if (totalPixels === 0) return false;

    const darkRatio = darkPixels / totalPixels;
    const averageBrightness = avgBrightness / totalPixels;

    // Karte ist vorhanden wenn:
    // 1. Genügend dunkle Pixel (mind. 15%)
    // 2. Durchschnittshelligkeit unter bestimmtem Wert
    const hasCard = darkRatio > 0.15 && averageBrightness < 180;

    console.log(`🔍 Kartenerkennung: ${hasCard ? 'JA' : 'NEIN'} (${(darkRatio * 100).toFixed(1)}% dunkel, Helligkeit: ${averageBrightness.toFixed(1)})`);

    return hasCard;
  }

  /**
   * Prüft auf Änderungen im Kartenstatus
   */
  private checkForCardChange(currentHasCard: boolean): void {
    if (currentHasCard === this.lastCardState) {
      // Status unverändert - zähle konsistente Frames
      this.currentStateCount++;
    } else {
      // Status geändert - reset Counter
      this.currentStateCount = 1;
    }

    // Wenn Status stabil ist (genügend konsistente Frames)
    if (this.currentStateCount >= this.stateChangeThreshold) {
      if (currentHasCard !== this.lastCardState) {
        // Statusänderung bestätigt
        console.log(`🔔 Kartenstatus geändert: ${currentHasCard ? 'Karte eingelegt' : 'Karte entfernt'}`);
        
        const event: CardChangeEvent = {
          hasCard: currentHasCard,
          timestamp: Date.now(),
          confidence: this.currentStateCount / this.stateChangeThreshold
        };

        this.cardChangeEvent$.next(event);
        this.lastCardState = currentHasCard;
      }
    }
  }

  /**
   * Macht einen Snapshot des aktuellen Video-Frames
   */
  captureCurrentFrame(): string | null {
    if (!this.video || !this.canvas || !this.ctx) {
      return null;
    }

    // Aktualisiere Canvas mit dem neuesten Frame
    this.canvas.width = this.video.videoWidth;
    this.canvas.height = this.video.videoHeight;
    this.ctx.drawImage(this.video, 0, 0);

    return this.canvas.toDataURL('image/jpeg', 0.8);
  }

  /**
   * Gibt den aktuellen Monitoring-Status zurück
   */
  isMonitoringActive(): boolean {
    return this.isMonitoring;
  }
}
