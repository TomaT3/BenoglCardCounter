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
  analysisHint?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CardRecognitionSimpleService {

  // Binokel Kartenwerte und ihre Punkte
  private readonly BINOKEL_CARDS = {
    'As': 11,
    'Zehn': 10, 
    'König': 4,
    'Ober': 3,
    'Unter': 2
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
        img.onload = async () => {
          // Bild auf Canvas zeichnen
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          
          console.log('🎯 Starte vereinfachte Bilderkennung...');
          
          try {
            // Deaktiviere OCR temporär - zu unzuverlässig
            console.log('🔤 OCR temporär deaktiviert - verwende Bildanalyse...');
            const recognizedText = null; // this.recognizeTextInCorners(canvas);
            let detectedCard = null;
            
            if (recognizedText) {
              detectedCard = this.mapTextToCard(recognizedText);
              console.log(`📝 OCR-Ergebnis: ${recognizedText} -> ${detectedCard?.value || 'unbekannt'}`);
            } else {
              console.log('❌ OCR deaktiviert - nutze manuelle Auswahl');
            }
            
            // Verwende Bildanalyse als Hauptmethode (für Statistiken)
            const features = this.extractSimpleFeatures(canvas, ctx);
            const analysisResult = this.classifyBySimpleFeatures(features);
            
            // Gib beide Ergebnisse zurück aber priorisiere manuelle Auswahl
            resolve({
              card: null, // Keine automatische Erkennung - forciere manuelle Auswahl
              processedImageData: canvas.toDataURL(),
              analysisHint: analysisResult?.value || 'unbekannt' // Nur als Hinweis
            });
            
          } catch (error) {
            console.error('❌ Fehler in der Haupterkennung:', error);
            // Fallback zur einfachen Bildanalyse
            console.log('🔄 Verwende Fallback-Bildanalyse...');
            const features = this.extractSimpleFeatures(canvas, ctx);
            const detectedCard = this.classifyBySimpleFeatures(features);
            
            resolve({
              card: detectedCard,
              processedImageData: canvas.toDataURL()
            });
          }
        };
        
        img.src = imageData;
      });
      
    } catch (error) {
      console.error('Fehler bei der Kartenerkennung:', error);
      return { card: null };
    }
  }

  /**
   * Erkennt Text in den Kartenecken (OCR-ähnlich) - Vereinfachte Version
   */
  private recognizeTextInCorners(canvas: HTMLCanvasElement): string | null {
    try {
      console.log('🔤 Starte Text-Erkennung in den Kartenecken...');
      console.log(`📏 Canvas-Größe: ${canvas.width}x${canvas.height}`);
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        console.log('❌ Kein Canvas-Context verfügbar');
        return null;
      }
      
      // Einfache Annahme: Die Karte nimmt ca. 60% des mittleren Bereichs ein
      const cardX = canvas.width * 0.2;
      const cardY = canvas.height * 0.2;
      const cardWidth = canvas.width * 0.6;
      const cardHeight = canvas.height * 0.6;
      
      console.log(`🃏 Angenommene Kartengrenzen: ${cardX.toFixed(0)},${cardY.toFixed(0)} ${cardWidth.toFixed(0)}x${cardHeight.toFixed(0)}`);
      
      // Definiere die vier Eckregionen der Karte (kleinere, zentralere Bereiche)
      const cornerSize = Math.min(cardWidth, cardHeight) * 0.2; // 20% statt 30% der Kartengröße
      const offset = cornerSize * 0.3; // Kleiner Offset vom Rand für bessere Buchstaben-Erfassung
      console.log(`📐 Karteneck-Größe: ${cornerSize.toFixed(1)}px, Offset: ${offset.toFixed(1)}px`);
      
      const corners = [
        { 
          name: 'oben-links', 
          x: cardX + offset, 
          y: cardY + offset, 
          width: cornerSize, 
          height: cornerSize 
        },
        { 
          name: 'oben-rechts', 
          x: cardX + cardWidth - cornerSize - offset, 
          y: cardY + offset, 
          width: cornerSize, 
          height: cornerSize 
        }
      ];
      
      console.log('🔍 Analysiere nur obere Ecken für bessere Performance...');
      
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      const results: string[] = [];
      
      for (const corner of corners) {
        try {
          console.log(`📍 Analysiere ${corner.name}...`);
          const pattern = this.analyzeCornerPattern(data, canvas.width, canvas.height, corner);
          const recognizedText = this.matchTextPattern(pattern);
          
          console.log(`📍 ${corner.name}: ${recognizedText || 'unbekannt'}`);
          if (recognizedText) {
            results.push(recognizedText);
          }
        } catch (error) {
          console.error(`❌ Fehler bei Kartenecke ${corner.name}:`, error);
        }
      }
      
      console.log(`🔍 Erkannte Texte in Kartenecken: [${results.join(', ')}]`);
      
      if (results.length > 0) {
        // Prüfe auf Konsistenz zwischen den Ecken
        const uniqueResults = [...new Set(results)];
        
        if (uniqueResults.length === 1) {
          // Beide Ecken zeigen dasselbe -> hohe Konfidenz
          console.log(`🎯 Konsistentes OCR-Ergebnis: ${uniqueResults[0]} (beide Ecken gleich)`);
          return uniqueResults[0];
        } else {
          // Unterschiedliche Ergebnisse -> priorisiere basierend auf Wahrscheinlichkeit
          const hasA = results.includes('A');
          const hasU = results.includes('U');
          const hasK = results.includes('K');
          const has10 = results.includes('10');
          const hasO = results.includes('O');
          
          // NUR As priorisieren wenn beide Ecken plausible Ergebnisse haben
          if (hasA && (hasK || hasU)) {
            // Prüfe ob As wirklich wahrscheinlicher ist als K
            const aCount = results.filter(r => r === 'A').length;
            const otherCount = results.length - aCount;
            
            if (aCount >= otherCount) {
              console.log(`🎯 As-Ergebnis: Wähle A (${aCount}x vs andere ${otherCount}x) [${results.join(', ')}]`);
              return 'A';
            } else {
              console.log(`🎯 Andere-Priorität: Wähle nicht-A da weniger A-Erkennungen [${results.join(', ')}]`);
              return results.find(r => r !== 'A') || results[0];
            }
          } else {
            // Normale Priorisierung: Nimm das häufigste Ergebnis
            const counts = results.reduce((acc, text) => {
              acc[text] = (acc[text] || 0) + 1;
              return acc;
            }, {} as Record<string, number>);
            
            const mostFrequent = Object.entries(counts)
              .sort(([,a], [,b]) => b - a)[0][0];
            
            console.log(`🎯 Häufigstes OCR-Ergebnis: ${mostFrequent} aus [${results.join(', ')}]`);
            return mostFrequent;
          }
        }
      }
      
      console.log('❌ Kein Text in den Kartenecken erkannt');
      return null;
      
    } catch (error) {
      console.error('❌ Fehler in OCR-Erkennung:', error);
      return null;
    }
  }

  /**
   * Erkennt die Grenzen der Karte im Bild
   */
  private detectCardBounds(data: Uint8ClampedArray, width: number, height: number): {x: number, y: number, width: number, height: number} | null {
    console.log('🔍 Suche nach Kartengrenzen...');
    
    // Einfache Heuristik: Die Karte ist wahrscheinlich im mittleren 60% des Bildes
    // und hat einen anderen Helligkeitsbereich als der weiße Hintergrund
    const centerX = width / 2;
    const centerY = height / 2;
    const searchWidth = width * 0.8;  // 80% der Bildbreite durchsuchen
    const searchHeight = height * 0.8; // 80% der Bildhöhe durchsuchen
    
    const startX = Math.floor(centerX - searchWidth / 2);
    const startY = Math.floor(centerY - searchHeight / 2);
    const endX = Math.floor(centerX + searchWidth / 2);
    const endY = Math.floor(centerY + searchHeight / 2);
    
    // Finde den dunkelsten zusammenhängenden Bereich (die Karte)
    let minX = width, maxX = 0, minY = height, maxY = 0;
    let cardPixelCount = 0;
    
    for (let y = startY; y < endY; y += 2) { // Jeder 2. Pixel für Performance
      for (let x = startX; x < endX; x += 2) {
        const index = (y * width + x) * 4;
        const brightness = (data[index] + data[index + 1] + data[index + 2]) / 3;
        
        // Karte ist dunkler als weißer Hintergrund
        if (brightness < 200) { // Schwelle für "nicht-weiß"
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
          cardPixelCount++;
        }
      }
    }
    
    if (cardPixelCount < 100) { // Zu wenige dunkle Pixel gefunden
      console.log('❌ Keine ausreichend große Karte gefunden');
      return null;
    }
    
    // Erweitere die Grenzen um 10% für Sicherheit
    const margin = 0.1;
    const cardWidth = maxX - minX;
    const cardHeight = maxY - minY;
    const marginX = cardWidth * margin;
    const marginY = cardHeight * margin;
    
    const bounds = {
      x: Math.max(0, minX - marginX),
      y: Math.max(0, minY - marginY),
      width: Math.min(width - minX + marginX, cardWidth + 2 * marginX),
      height: Math.min(height - minY + marginY, cardHeight + 2 * marginY)
    };
    
    console.log(`🃏 Kartengrenzen gefunden: ${bounds.x.toFixed(0)},${bounds.y.toFixed(0)} ${bounds.width.toFixed(0)}x${bounds.height.toFixed(0)}`);
    return bounds;
  }

  /**
   * Analysiert das Muster in einer Ecke
   */
  private analyzeCornerPattern(data: Uint8ClampedArray, width: number, height: number, corner: any): number[] {
    const pattern: number[] = [];
    const startX = Math.floor(corner.x);
    const startY = Math.floor(corner.y);
    const endX = Math.min(width, startX + Math.floor(corner.width));
    const endY = Math.min(height, startY + Math.floor(corner.height));
    
    console.log(`🔍 Analysiere Ecke ${corner.name}: (${startX},${startY}) bis (${endX},${endY})`);
    
    // Erstelle ein grobes Raster (5x5) für die Mustererkennung
    const gridSize = 5;
    const cellWidth = (endX - startX) / gridSize;
    const cellHeight = (endY - startY) / gridSize;
    
    // Sammle alle Helligkeitswerte für adaptive Schwelle
    const allBrightness: number[] = [];
    
    for (let gy = 0; gy < gridSize; gy++) {
      for (let gx = 0; gx < gridSize; gx++) {
        let cellBrightness = 0;
        let pixelCount = 0;
        
        const cellStartX = startX + gx * cellWidth;
        const cellStartY = startY + gy * cellHeight;
        const cellEndX = Math.min(width, cellStartX + cellWidth);
        const cellEndY = Math.min(height, cellStartY + cellHeight);
        
        for (let y = Math.floor(cellStartY); y < Math.floor(cellEndY); y++) {
          for (let x = Math.floor(cellStartX); x < Math.floor(cellEndX); x++) {
            if (x >= 0 && x < width && y >= 0 && y < height) {
              const index = (y * width + x) * 4;
              const brightness = (data[index] + data[index + 1] + data[index + 2]) / 3;
              cellBrightness += brightness;
              pixelCount++;
            }
          }
        }
        
        const avgBrightness = pixelCount > 0 ? cellBrightness / pixelCount : 255;
        allBrightness.push(avgBrightness);
      }
    }
    
    // Berechne adaptive Schwelle (aggressivere Erkennung für Buchstaben)
    const avgBrightness = allBrightness.reduce((a, b) => a + b, 0) / allBrightness.length;
    const minBrightness = Math.min(...allBrightness);
    const maxBrightness = Math.max(...allBrightness);
    
    // Verwende dynamische Schwelle basierend auf Kontrast
    const range = maxBrightness - minBrightness;
    let threshold = avgBrightness;
    
    if (range > 50) {
      // Hoher Kontrast: Verwende niedrigere Schwelle für mehr dunkle Pixel
      threshold = minBrightness + range * 0.4; // 40% vom Minimum
    } else {
      // Niedriger Kontrast: Verwende Durchschnitt
      threshold = avgBrightness * 0.9; // 90% des Durchschnitts
    }
    
    console.log(`📊 Helligkeit: Min=${minBrightness.toFixed(1)}, Max=${maxBrightness.toFixed(1)}, Avg=${avgBrightness.toFixed(1)}, Range=${range.toFixed(1)}`);
    console.log(`📊 Gewählte Schwelle: ${threshold.toFixed(1)}`);
    
    // Erstelle binäres Muster mit optimierter Schwelle
    for (let i = 0; i < allBrightness.length; i++) {
      pattern.push(allBrightness[i] < threshold ? 1 : 0);
    }
    
    const darkCount = pattern.filter(p => p === 1).length;
    console.log(`🎯 Binärmuster: [${pattern.join(',')}] (${darkCount} dunkle Pixel)`);
    
    return pattern;
  }

  /**
   * Versucht ein 5x5 Muster zu einem Buchstaben/Zahl zu matchen
   */
  private matchTextPattern(pattern: number[]): string | null {
    console.log('🔍 Analysiere Muster:', pattern);
    
    // Vereinfachte Muster für A, 10, K, O, U (5x5 Raster)
    // Verwende flexiblere Muster mit wichtigen Charakteristika
    const patterns = {
      'A': {
        pattern: [
          0,1,1,1,0,
          1,0,0,0,1,
          1,1,1,1,1,
          1,0,0,0,1,
          1,0,0,0,1
        ],
        weight: 1.0
      },
      '10': {
        pattern: [
          1,0,1,1,1,
          1,1,0,0,1,
          1,0,0,0,1,
          1,0,0,0,1,
          1,1,1,1,1
        ],
        weight: 1.0
      },
      'K': {
        pattern: [
          1,0,0,1,0,
          1,0,1,0,0,
          1,1,0,0,0,
          1,0,1,0,0,
          1,0,0,1,0
        ],
        weight: 1.0
      },
      'O': {
        pattern: [
          0,1,1,1,0,
          1,0,0,0,1,
          1,0,0,0,1,
          1,0,0,0,1,
          0,1,1,1,0
        ],
        weight: 1.0
      },
      'U': {
        pattern: [
          1,0,0,0,1,
          1,0,0,0,1,
          1,0,0,0,1,
          1,0,0,0,1,
          0,1,1,1,0
        ],
        weight: 1.0
      }
    };

    let bestMatch = null;
    let bestScore = 0;
    
    // Zusätzlich: Prüfe auch auf charakteristische Merkmale
    const darkPixelCount = pattern.filter(p => p === 1).length;
    const hasTopHorizontalLine = pattern.slice(0, 5).filter(p => p === 1).length >= 2;
    const hasBottomHorizontalLine = pattern.slice(20, 25).filter(p => p === 1).length >= 2;
    const hasLeftVerticalLine = [0, 5, 10, 15, 20].filter(i => pattern[i] === 1).length >= 2;
    const hasRightVerticalLine = [4, 9, 14, 19, 24].filter(i => pattern[i] === 1).length >= 2;
    const hasCenterLine = [6, 7, 8, 11, 12, 13].filter(i => pattern[i] === 1).length >= 2;
    
    // Spezielle Erkennung für A-Muster
    const hasTriangleTop = pattern[2] === 1 || pattern[1] === 1 || pattern[3] === 1; // Spitze oben
    const hasDiagonals = (pattern[5] === 1 && pattern[14] === 1) || (pattern[9] === 1 && pattern[10] === 1);
    
    console.log('📊 Muster-Merkmale:', {
      darkPixels: darkPixelCount,
      topLine: hasTopHorizontalLine,
      bottomLine: hasBottomHorizontalLine,
      leftLine: hasLeftVerticalLine,
      rightLine: hasRightVerticalLine,
      centerLine: hasCenterLine,
      triangleTop: hasTriangleTop,
      diagonals: hasDiagonals
    });
    
    // Verbesserte Heuristiken für spezifische Buchstaben
    let heuristicMatch = null;
    let heuristicScore = 0;
    
    // Spezielle As-Erkennung: Sehr restriktive Bedingungen
    const hasAnyTopElement = pattern[1] === 1 || pattern[2] === 1 || pattern[3] === 1; // Spitze oben
    const hasMiddleElements = pattern[11] === 1 || pattern[12] === 1 || pattern[13] === 1; // Querbalken
    const hasSideElements = (pattern[5] === 1 || pattern[10] === 1) && (pattern[9] === 1 || pattern[14] === 1); // Seiten
    const hasStrongAPattern = hasAnyTopElement && (hasMiddleElements || hasSideElements); // Muss Top UND (Mitte ODER Seiten) haben
    
    // NUR bei klaren As-Mustern und mittlerer Pixelanzahl
    if (darkPixelCount >= 3 && darkPixelCount <= 5 && hasStrongAPattern && hasAnyTopElement) {
      console.log('🔍 Heuristik: STARKER As-Verdacht (Top + Mitte/Seiten + richtige Pixelzahl)');
      heuristicMatch = 'A';
      heuristicScore = 0.75; // Reduziert von 0.85
    }
    // K-Erkennung: Linke Linie + diagonale Elemente (bevorzugt bei mittlerer Pixelzahl)
    else if (hasLeftVerticalLine && (hasDiagonals || darkPixelCount >= 4) && darkPixelCount <= 8) {
      console.log('🔍 Heuristik: K-Verdacht (links + Struktur)');
      heuristicMatch = 'K';
      heuristicScore = 0.8; // Höher als As für bessere K-Erkennung
    }
    // U-Erkennung: Untere Linie + seitliche Linien
    else if (hasBottomHorizontalLine && (hasLeftVerticalLine || hasRightVerticalLine) && !hasTopHorizontalLine) {
      console.log('🔍 Heuristik: U-Verdacht (unten + Seiten, nicht oben)');
      heuristicMatch = 'U';
      heuristicScore = 0.75;
    }
    // O-Erkennung: Rundheit (obere und untere Linie, Seiten)
    else if (hasTopHorizontalLine && hasBottomHorizontalLine && (hasLeftVerticalLine || hasRightVerticalLine)) {
      console.log('🔍 Heuristik: O-Verdacht (oben + unten + Seiten)');
      heuristicMatch = 'O';
      heuristicScore = 0.75;
    }
    // 10-Erkennung: Linke vertikale Linie + rechte Struktur
    else if (hasLeftVerticalLine && hasRightVerticalLine && darkPixelCount >= 6) {
      console.log('🔍 Heuristik: 10-Verdacht (beide Seiten + viele Pixel)');
      heuristicMatch = '10';
      heuristicScore = 0.75;
    }
    // Kein starker Heuristik-Match - verlasse dich auf Mustervergleich
    else {
      console.log(`🔍 Keine klare Heuristik bei ${darkPixelCount} Pixeln - verwende Mustervergleich`);
    }
    
    // Fallback: Exakter Mustervergleich
    bestMatch = heuristicMatch;
    bestScore = heuristicScore;
    
    for (const [text, data] of Object.entries(patterns)) {
      let score = 0;
      for (let i = 0; i < 25; i++) {
        if (pattern[i] === data.pattern[i]) score++;
      }
      
      const similarity = score / 25;
      console.log(`🔍 ${text}: ${(similarity * 100).toFixed(1)}% Übereinstimmung`);
      
      if (similarity > bestScore && similarity > 0.4) { // 40% Mindestübereinstimmung
        bestScore = similarity;
        bestMatch = text;
      }
    }
    
    // Bevorzuge Heuristik wenn sie stark genug ist
    if (heuristicScore >= 0.7 && bestScore < 0.8) {
      bestMatch = heuristicMatch;
      bestScore = heuristicScore;
      console.log(`✅ Verwende Heuristik: ${heuristicMatch} (${(heuristicScore * 100).toFixed(1)}%)`);
    } else if (bestScore > 0.4) {
      console.log(`✅ Bestes Match: ${bestMatch} (${(bestScore * 100).toFixed(1)}%)`);
    } else {
      console.log('❌ Kein ausreichendes Match gefunden');
    }
    
    return bestScore > 0.4 ? bestMatch : null;
  }

  /**
   * Mappt erkannten Text zu einer Binokel-Karte
   */
  private mapTextToCard(text: string): BinokelCard | null {
    const mapping: Record<string, { value: string, points: number }> = {
      'A': { value: 'As', points: 11 },
      '10': { value: 'Zehn', points: 10 },
      'K': { value: 'König', points: 4 },
      'O': { value: 'Ober', points: 3 },
      'U': { value: 'Unter', points: 2 }
    };

    if (mapping[text]) {
      return {
        value: mapping[text].value,
        points: mapping[text].points,
        detected: true,
        confidence: 0.9 // Hohe Konfidenz für OCR-Ergebnisse
      };
    }
    
    return null;
  }

  /**
   * Extrahiert einfache Bildmerkmale
   */
  private extractSimpleFeatures(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): any {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const width = canvas.width;
    const height = canvas.height;
    
    let totalBrightness = 0;
    let darkPixels = 0;
    let mediumPixels = 0;
    let brightPixels = 0;
    
    // Definiere Regionen
    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);
    const regionSize = Math.min(width, height) / 4;
    
    let centerDarkness = 0;
    let cornerDarkness = 0;
    let edgeDarkness = 0;
    
    // Analysiere Pixel
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        totalBrightness += brightness;
        
        // Kategorisiere Helligkeit
        if (brightness < 85) {
          darkPixels++;
        } else if (brightness < 170) {
          mediumPixels++;
        } else {
          brightPixels++;
        }
        
        // Regionsanalyse
        const distToCenter = Math.sqrt((x - centerX) * (x - centerX) + (y - centerY) * (y - centerY));
        const distToCorner = Math.min(
          Math.sqrt(x * x + y * y),
          Math.sqrt((width - x) * (width - x) + y * y),
          Math.sqrt(x * x + (height - y) * (height - y)),
          Math.sqrt((width - x) * (width - x) + (height - y) * (height - y))
        );
        
        if (distToCenter < regionSize) {
          centerDarkness += (255 - brightness);
        }
        
        if (distToCorner < regionSize) {
          cornerDarkness += (255 - brightness);
        }
        
        if (x < 10 || x > width - 10 || y < 10 || y > height - 10) {
          edgeDarkness += (255 - brightness);
        }
      }
    }
    
    const totalPixels = width * height;
    
    return {
      avgBrightness: totalBrightness / totalPixels,
      darkRatio: darkPixels / totalPixels,
      mediumRatio: mediumPixels / totalPixels,
      brightRatio: brightPixels / totalPixels,
      centerDarkness: centerDarkness / (regionSize * regionSize * Math.PI),
      cornerDarkness: cornerDarkness / (regionSize * regionSize * 4),
      edgeDarkness: edgeDarkness / (width * 2 + height * 2 - 4) / 10,
      width,
      height
    };
  }

  /**
   * Klassifiziert Karten basierend auf einfachen Merkmalen
   */
  private classifyBySimpleFeatures(features: any): BinokelCard | null {
    const { avgBrightness, darkRatio, centerDarkness, cornerDarkness, edgeDarkness } = features;
    
    console.log('📊 Einfache Merkmale:', {
      avgBrightness: avgBrightness.toFixed(1),
      darkRatio: darkRatio.toFixed(3),
      centerDarkness: centerDarkness.toFixed(1),
      cornerDarkness: cornerDarkness.toFixed(1),
      edgeDarkness: edgeDarkness.toFixed(1)
    });
    
    // Verwende angepasste Schwellenwerte basierend auf realen Messwerten:
    // König: avgBrightness: 89.1, darkRatio: 0.427, centerDarkness: 196.2, cornerDarkness: 105.5, edgeDarkness: 135.6
    // Zehn:  avgBrightness: 94.7, darkRatio: 0.331, centerDarkness: 186.2, cornerDarkness: 101.3, edgeDarkness: 130.6  
    // Unter: avgBrightness: 99.3, darkRatio: 0.233, centerDarkness: 182.9, cornerDarkness: 97.5, edgeDarkness: 126.0
    
    const cornerContrast = Math.abs(centerDarkness - cornerDarkness);
    console.log('🔍 Zusätzliche Werte:', {
      cornerContrast: cornerContrast.toFixed(1)
    });
    
    // König - Höchster darkRatio (0.427) und niedrigste Helligkeit (89.1)
    if (darkRatio >= 0.4 && avgBrightness < 92) {
      console.log('✅ Erkannt als König - Hoher darkRatio + niedrige Helligkeit');
      return { value: 'König', points: 4, detected: true, confidence: 0.8 };
    }
    
    // Zehn - Mittlerer darkRatio (0.331) und mittlere Helligkeit (94.7)
    if (darkRatio >= 0.32 && darkRatio < 0.4 && avgBrightness >= 92 && avgBrightness < 97) {
      console.log('✅ Erkannt als Zehn - Mittlerer darkRatio + mittlere Helligkeit');
      return { value: 'Zehn', points: 10, detected: true, confidence: 0.8 };
    }
    
    // Unter - Niedrigster darkRatio (0.233) und höchste Helligkeit (99.3)
    if (darkRatio < 0.32 && avgBrightness >= 97) {
      console.log('✅ Erkannt als Unter - Niedriger darkRatio + hohe Helligkeit');
      return { value: 'Unter', points: 2, detected: true, confidence: 0.8 };
    }
    
    // As - Sehr hoher darkRatio (über König)
    if (darkRatio > 0.45) {
      console.log('✅ Erkannt als As - Sehr hoher darkRatio');
      return { value: 'As', points: 11, detected: true, confidence: 0.7 };
    }
    
    // Ober - Zwischen Zehn und Unter
    if (darkRatio >= 0.25 && darkRatio < 0.32 && avgBrightness >= 95) {
      console.log('✅ Erkannt als Ober - Zwischen Zehn und Unter');
      return { value: 'Ober', points: 3, detected: true, confidence: 0.7 };
    }
    
    // Fallback basierend auf dominanten Merkmalen
    if (darkRatio >= 0.35) {
      console.log('⚠️ Fallback: Hoher darkRatio -> König');
      return { value: 'König', points: 4, detected: true, confidence: 0.4 };
    } else if (avgBrightness >= 96) {
      console.log('⚠️ Fallback: Hohe Helligkeit -> Unter');
      return { value: 'Unter', points: 2, detected: true, confidence: 0.4 };
    } else if (darkRatio >= 0.28) {
      console.log('⚠️ Fallback: Mittlerer darkRatio -> Zehn');
      return { value: 'Zehn', points: 10, detected: true, confidence: 0.4 };
    } else {
      console.log('⚠️ Fallback: Standard -> Ober');
      return { value: 'Ober', points: 3, detected: true, confidence: 0.4 };
    }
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
