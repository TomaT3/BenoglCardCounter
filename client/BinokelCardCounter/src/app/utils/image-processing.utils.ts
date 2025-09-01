/**
 * Einfache Hilfsfunktionen für die Bildverarbeitung
 */

export interface ImageProcessingOptions {
  contrastFactor?: number;
  edgeThreshold?: number;
  brightnessAdjustment?: number;
}

export class ImageUtils {
  
  /**
   * Konvertiert ein Bild zu Graustufen
   */
  static toGrayscale(imageData: ImageData): void {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      data[i] = gray;
      data[i + 1] = gray;
      data[i + 2] = gray;
    }
  }

  /**
   * Erhöht den Kontrast eines Bildes
   */
  static enhanceContrast(imageData: ImageData, factor: number = 1.5): void {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      for (let j = 0; j < 3; j++) {
        const enhanced = ((data[i + j] / 255 - 0.5) * factor + 0.5) * 255;
        data[i + j] = Math.max(0, Math.min(255, enhanced));
      }
    }
  }

  /**
   * Anpassung der Helligkeit
   */
  static adjustBrightness(imageData: ImageData, adjustment: number): void {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      for (let j = 0; j < 3; j++) {
        data[i + j] = Math.max(0, Math.min(255, data[i + j] + adjustment));
      }
    }
  }

  /**
   * Vereinfachte Kantenerkennung
   */
  static detectEdges(imageData: ImageData, threshold: number = 50): number {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    let edgeCount = 0;

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        const current = data[idx];
        
        // Einfache Gradientenberechnung
        const right = data[((y * width + x + 1) * 4)];
        const down = data[(((y + 1) * width + x) * 4)];
        
        const gradientX = Math.abs(current - right);
        const gradientY = Math.abs(current - down);
        const gradient = Math.sqrt(gradientX * gradientX + gradientY * gradientY);
        
        if (gradient > threshold) {
          edgeCount++;
        }
      }
    }

    return edgeCount;
  }

  /**
   * Berechnet die durchschnittliche Helligkeit
   */
  static calculateBrightness(imageData: ImageData): number {
    const data = imageData.data;
    let sum = 0;
    let count = 0;

    for (let i = 0; i < data.length; i += 4) {
      sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
      count++;
    }

    return count > 0 ? sum / count : 0;
  }

  /**
   * Findet die Kartenkontur (vereinfacht)
   */
  static findCardContour(imageData: ImageData): { x: number; y: number; width: number; height: number } | null {
    // Vereinfachte Implementierung - sucht nach dem größten zusammenhängenden Bereich mit Kanten
    const edges = this.detectEdges(imageData);
    const brightness = this.calculateBrightness(imageData);
    
    // Heuristik für Kartengröße basierend auf Bildgröße
    const minCardWidth = imageData.width * 0.3;
    const minCardHeight = imageData.height * 0.4;
    
    // Vereinfachte Rückgabe - in einer vollständigen Implementierung 
    // würde hier Konturerkennung stattfinden
    if (edges > 100 && brightness > 50) {
      return {
        x: Math.floor(imageData.width * 0.1),
        y: Math.floor(imageData.height * 0.1),
        width: Math.floor(imageData.width * 0.8),
        height: Math.floor(imageData.height * 0.8)
      };
    }
    
    return null;
  }

  /**
   * Hilfsfunktion zur Bildqualitätsbewertung
   */
  static assessImageQuality(imageData: ImageData): {
    brightness: number;
    contrast: number;
    sharpness: number;
    quality: 'low' | 'medium' | 'high';
  } {
    const brightness = this.calculateBrightness(imageData);
    const edges = this.detectEdges(imageData);
    const pixelCount = (imageData.width * imageData.height);
    
    // Kontrast basierend auf Kantendichte
    const contrast = (edges / pixelCount) * 1000;
    
    // Schärfe basierend auf Kantenstärke
    const sharpness = Math.min(100, (edges / pixelCount) * 2000);
    
    // Qualitätsbewertung
    let quality: 'low' | 'medium' | 'high' = 'low';
    if (brightness > 80 && brightness < 200 && contrast > 0.5 && sharpness > 10) {
      quality = 'high';
    } else if (brightness > 50 && brightness < 220 && contrast > 0.2) {
      quality = 'medium';
    }
    
    return {
      brightness,
      contrast,
      sharpness,
      quality
    };
  }
}
