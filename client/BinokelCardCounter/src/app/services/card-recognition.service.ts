import { Injectable } from '@angular/core';

export interface BinokelCard {
  value: string;
  points: number;
  detected: boolean;
  confidence: number;
}

export interface CardDetectionResult {
  card: BinokelCard | null;
  processedImageData?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CardRecognitionService {
  
  // Binokel Kartenwerte und ihre Punkte
  private readonly BINOKEL_CARDS = {
    'As': 11,
    'Zehn': 10,
    'König': 4,
    'Ober': 3,
    'Unter': 2,
    'Neun': 0
  };

  constructor() { }

  /**
   * Analysiert ein Bild und versucht eine Binokel-Karte zu erkennen
   */
  async recognizeCard(imageData: string): Promise<CardDetectionResult> {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const img = new Image();
      
      return new Promise((resolve) => {
        img.onload = () => {
          // Bild auf Canvas zeichnen
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          
          // Bildverarbeitung
          const processedResult = this.processImage(canvas, ctx);
          
          // Kartenerkennung
          const detectedCard = this.detectCardFromFeatures(processedResult.features);
          
          resolve({
            card: detectedCard,
            processedImageData: processedResult.processedImageData
          });
        };
        
        img.src = imageData;
      });
      
    } catch (error) {
      console.error('Fehler bei der Kartenerkennung:', error);
      return { card: null };
    }
  }

  /**
   * Verarbeitet das Bild und extrahiert Merkmale
   */
  private processImage(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Zu Graustufen konvertieren und Kontrast erhöhen
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      
      // Kontrast erhöhen
      const enhanced = this.enhanceContrast(gray);
      
      data[i] = enhanced;     // Red
      data[i + 1] = enhanced; // Green
      data[i + 2] = enhanced; // Blue
      // Alpha bleibt unverändert
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    // Kantenerkennung
    const edges = this.detectEdges(imageData);
    
    // Formen erkennen
    const shapes = this.detectShapes(edges);
    
    return {
      features: {
        edges,
        shapes,
        brightness: this.calculateBrightness(imageData),
        contrast: this.calculateContrast(imageData)
      },
      processedImageData: canvas.toDataURL()
    };
  }

  /**
   * Erhöht den Kontrast eines Grauwerts
   */
  private enhanceContrast(value: number): number {
    const factor = 1.5; // Kontrastfaktor
    const enhanced = ((value / 255 - 0.5) * factor + 0.5) * 255;
    return Math.max(0, Math.min(255, enhanced));
  }

  /**
   * Einfache Kantenerkennung
   */
  private detectEdges(imageData: ImageData): number[][] {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    const edges: number[][] = [];
    
    // Sobel-Operator für Kantenerkennung
    const sobelX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
    const sobelY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
    
    for (let y = 1; y < height - 1; y++) {
      edges[y] = [];
      for (let x = 1; x < width - 1; x++) {
        let gx = 0, gy = 0;
        
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const pixel = data[((y + ky) * width + (x + kx)) * 4];
            gx += pixel * sobelX[ky + 1][kx + 1];
            gy += pixel * sobelY[ky + 1][kx + 1];
          }
        }
        
        edges[y][x] = Math.sqrt(gx * gx + gy * gy);
      }
    }
    
    return edges;
  }

  /**
   * Erkennt grundlegende Formen
   */
  private detectShapes(edges: number[][]): any[] {
    // Vereinfachte Formerkennung
    // Hier könnte komplexere Logik für spezifische Kartenmerkmale implementiert werden
    const shapes: any[] = [];
    
    // Schwellwert für Kanten
    const threshold = 50;
    let edgeCount = 0;
    
    for (let y = 0; y < edges.length; y++) {
      if (edges[y]) {
        for (let x = 0; x < edges[y].length; x++) {
          if (edges[y][x] > threshold) {
            edgeCount++;
          }
        }
      }
    }
    
    shapes.push({
      type: 'edges',
      count: edgeCount,
      density: edgeCount / (edges.length * (edges[0]?.length || 1))
    });
    
    return shapes;
  }

  /**
   * Berechnet die durchschnittliche Helligkeit
   */
  private calculateBrightness(imageData: ImageData): number {
    const data = imageData.data;
    let sum = 0;
    
    for (let i = 0; i < data.length; i += 4) {
      sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    
    return sum / (data.length / 4);
  }

  /**
   * Berechnet den Kontrast
   */
  private calculateContrast(imageData: ImageData): number {
    const data = imageData.data;
    const brightness = this.calculateBrightness(imageData);
    let varianceSum = 0;
    
    for (let i = 0; i < data.length; i += 4) {
      const pixelBrightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
      varianceSum += Math.pow(pixelBrightness - brightness, 2);
    }
    
    return Math.sqrt(varianceSum / (data.length / 4));
  }

  /**
   * Versucht basierend auf den extrahierten Merkmalen eine Karte zu erkennen
   */
  private detectCardFromFeatures(features: any): BinokelCard | null {
    // Vereinfachte Heuristik basierend auf Bildmerkmalen
    // In einer vollständigen Implementierung würde hier ML oder Template Matching verwendet
    
    const { shapes, brightness, contrast } = features;
    
    if (!shapes || shapes.length === 0) {
      return null;
    }
    
    const edgeInfo = shapes.find((s: any) => s.type === 'edges');
    
    if (!edgeInfo) {
      return null;
    }
    
    // Einfache Heuristik basierend auf Kantendichte und Helligkeit
    let detectedValue = 'Unbekannt';
    let confidence = 0;
    
    if (edgeInfo.density > 0.1 && brightness > 150) {
      // Helle Karte mit vielen Details -> As oder Zehn
      if (edgeInfo.density > 0.15) {
        detectedValue = 'As';
        confidence = 0.7;
      } else {
        detectedValue = 'Zehn';
        confidence = 0.6;
      }
    } else if (edgeInfo.density > 0.05) {
      // Mittlere Komplexität -> König, Ober, Unter
      if (brightness > 120) {
        detectedValue = 'König';
        confidence = 0.5;
      } else if (brightness > 90) {
        detectedValue = 'Ober';
        confidence = 0.5;
      } else {
        detectedValue = 'Unter';
        confidence = 0.4;
      }
    } else {
      // Niedrige Komplexität -> Neun
      detectedValue = 'Neun';
      confidence = 0.3;
    }
    
    if (confidence < 0.3) {
      return null;
    }
    
    return {
      value: detectedValue,
      points: this.BINOKEL_CARDS[detectedValue as keyof typeof this.BINOKEL_CARDS] || 0,
      detected: true,
      confidence
    };
  }

  /**
   * Gibt alle verfügbaren Binokel-Karten zurück
   */
  getAllCards(): BinokelCard[] {
    return Object.entries(this.BINOKEL_CARDS).map(([value, points]) => ({
      value,
      points,
      detected: false,
      confidence: 0
    }));
  }

  /**
   * Berechnet die Gesamtpunkte einer Kartenliste
   */
  calculateTotalPoints(cards: BinokelCard[]): number {
    return cards.reduce((total, card) => total + (card.detected ? card.points : 0), 0);
  }
}
