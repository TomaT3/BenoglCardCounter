/**
 * Wartet darauf, dass OpenCV.js im Browser geladen ist.
 */
export function waitForOpenCV(): Promise<void> {
  return new Promise(resolve => {
    const win = window as any;
    if (win.cv && win.cv.onRuntimeInitialized) {
      win.cv.onRuntimeInitialized = resolve;
    } else if (win.cv) {
      resolve();
    } else {
      const check = setInterval(() => {
        if (win.cv) {
          clearInterval(check);
          if (win.cv.onRuntimeInitialized) {
            win.cv.onRuntimeInitialized = resolve;
          } else {
            resolve();
          }
        }
      }, 100);
    }
  });
}
declare var cv: any; // OpenCV.js global

import { Injectable } from '@angular/core';
import Tesseract from 'tesseract.js';

export interface BinokelCard {
  value: string;
  points: number;
  confidence: number;
  detected: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class VisualCardRecognitionService {
  // Referenzwerte für Binokel-Karten (Farben, Muster etc.)
  private cardMap = {
    'A': { value: 'Ass', points: 11 },
    '10': { value: 'Zehn', points: 10 },
    'K': { value: 'König', points: 4 },
    'O': { value: 'Ober', points: 3 },
    'U': { value: 'Unter', points: 2 }
  };

  /**
   * Extrahiert die Karte aus dem Bild und zeichnet den erkannten Rahmen zur Kontrolle ins Canvas.
   */
  async extractCardRegion(imageDataUrl: string): Promise<HTMLCanvasElement | null> {
    console.log('extractCardRegion aufgerufen');
    // Bild laden
    const img = new Image();
    img.src = imageDataUrl;
    await img.decode();

    // Canvas vorbereiten
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);

    // OpenCV: Bilddaten holen
    const src = cv.imread(canvas);
    const gray = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);

    // Kanten finden
    const edges = new cv.Mat();
    cv.Canny(gray, edges, 50, 150);

    // Konturen finden
    const contours = new cv.MatVector();
    const hierarchy = new cv.Mat();
    cv.findContours(edges, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

    // Mindestfläche: 5 Promille der Bildfläche (noch niedriger)
    const minAreaRatio = 0.0005;
    const minArea = canvas.width * canvas.height * minAreaRatio;
    let maxArea = 0;
    let maxContour = null;
    let foundContours = [];
    let candidates = [];
    const imgCenter = { x: canvas.width / 2, y: canvas.height / 2 };
    for (let i = 0; i < contours.size(); i++) {
      const cnt = contours.get(i);
      const area = cv.contourArea(cnt);
      foundContours.push(area);
      if (area > minArea) {
        const rect = cv.boundingRect(cnt);
        const aspect = rect.width > 0 ? rect.height / rect.width : 0;
        // Lockeres Seitenverhältnis
        if (aspect > 1.0 && aspect < 2.2) {
          candidates.push({ cnt, area, aspect, rect });
          console.log('Karten-Kandidat:', { area, aspect, rect });
        }
      }
      if (area > maxArea) {
        maxArea = area;
        maxContour = cnt;
      }
    }
    // Wähle Kandidat mit größter Fläche
    let bestCandidate = null;
    let bestArea = 0;
    ctx.save();
    ctx.strokeStyle = 'yellow';
    ctx.lineWidth = 2;
    for (const cand of candidates) {
      ctx.strokeRect(cand.rect.x, cand.rect.y, cand.rect.width, cand.rect.height);
      if (cand.area > bestArea) {
        bestArea = cand.area;
        bestCandidate = cand;
      }
    }
    ctx.restore();

    // Zeichne alle Konturen (blau, dünn)
    ctx.save();
    ctx.strokeStyle = 'blue';
    ctx.lineWidth = 1;
    for (let i = 0; i < contours.size(); i++) {
      const cnt = contours.get(i);
      const rect = cv.boundingRect(cnt);
      ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
    }
    ctx.restore();

    // Logge die Top-10 größten Konturen
    const contourInfos = [];
    for (let i = 0; i < contours.size(); i++) {
      const cnt = contours.get(i);
      const rect = cv.boundingRect(cnt);
      const area = rect.width * rect.height;
      const aspect = rect.height / rect.width;
      contourInfos.push({ area, aspect, rect });
    }
    contourInfos.sort((a, b) => b.area - a.area);
    console.log('Top-10 größte Konturen:', contourInfos.slice(0, 10));
    console.log('Gefundene Konturen:', foundContours);
    console.log('Größte Kontur:', maxArea, 'Mindestfläche:', minArea);

    // Nutze bestCandidate für die Extraktion, sonst größte Kontur
    let rect = null;
    if (bestCandidate) {
      rect = bestCandidate.rect;
      ctx.strokeStyle = 'green';
      ctx.lineWidth = 4;
      ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
    } else if (maxContour) {
      rect = cv.boundingRect(maxContour);
      ctx.strokeStyle = 'green';
      ctx.lineWidth = 4;
      ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
    }
    // Finde die Kontur mit der größten Bounding-Box-Fläche
    let maxRectArea = 0;
    let maxRect = null;
    for (let i = 0; i < contours.size(); i++) {
      const cnt = contours.get(i);
      const rect = cv.boundingRect(cnt);
      const rectArea = rect.width * rect.height;
      if (rectArea > maxRectArea) {
        maxRectArea = rectArea;
        maxRect = rect;
      }
    }
    // Zeichne die größte Bounding-Box grün
    if (maxRect) {
      ctx.strokeStyle = 'green';
      ctx.lineWidth = 4;
      ctx.strokeRect(maxRect.x, maxRect.y, maxRect.width, maxRect.height);
      const cardCanvas = document.createElement('canvas');
      cardCanvas.width = maxRect.width;
      cardCanvas.height = maxRect.height;
      const cardCtx = cardCanvas.getContext('2d')!;
      cardCtx.drawImage(canvas, maxRect.x, maxRect.y, maxRect.width, maxRect.height, 0, 0, maxRect.width, maxRect.height);
      const debugUrl = canvas.toDataURL();
      const cardUrl = cardCanvas.toDataURL();
      console.log('Original mit Rahmen:', debugUrl);
      console.log('Extrahierte Karte:', cardUrl);
      (window as any).lastCardFrameUrl = debugUrl;
      (window as any).lastCardCropUrl = cardUrl;
      src.delete(); gray.delete(); edges.delete(); contours.delete(); hierarchy.delete();
      return cardCanvas;
    }
    // Clean up falls keine Karte gefunden wurde
    src.delete(); gray.delete(); edges.delete(); contours.delete(); hierarchy.delete();
    return null;
  }

  /**
   * Hauptmethode zur Kartenerkennung
   */
  async recognizeCard(imageDataUrl: string): Promise<{ card?: BinokelCard, recognized: boolean }> {
    // Karte extrahieren
    await waitForOpenCV();
    const cardCanvas = await this.extractCardRegion(imageDataUrl);
    if (!cardCanvas) {
      console.log('Keine Karte im Bild gefunden!');
      return { recognized: false };
    }

    // OCR auf allen vier Ecken der extrahierten Karte
    const size = Math.floor(Math.min(cardCanvas.width, cardCanvas.height) * 0.22); // etwas kleinerer Ausschnitt
    const positions = [
      { x: 0, y: 0 }, // oben links
      { x: cardCanvas.width - size, y: 0 }, // oben rechts
      { x: 0, y: cardCanvas.height - size }, // unten links
      { x: cardCanvas.width - size, y: cardCanvas.height - size } // unten rechts
    ];
    // Worker-API für Tesseract.js
    const TesseractWorker = Tesseract.createWorker;
    let bestSymbol = '';
    let bestConfidence = 0;
    let bestCardInfo = null;
    const worker = await TesseractWorker();
    await worker.loadLanguage('deu');
    await worker.initialize('deu');
    await worker.setParameters({
      tessedit_char_whitelist: 'KOUA', // keine 1, keine 0
      tessedit_pageseg_mode: Tesseract.PSM.SINGLE_CHAR
    });
    for (const pos of positions) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(cardCanvas, pos.x, pos.y, size, size, 0, 0, size, size);

      // Graustufen und fester Threshold
      const imageData = ctx.getImageData(0, 0, size, size);
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = size;
      tempCanvas.height = size;
      const tempCtx = tempCanvas.getContext('2d')!;
      tempCtx.putImageData(imageData, 0, 0);
      let srcMat = cv.imread(tempCanvas);
      let grayMat = new cv.Mat();
      cv.cvtColor(srcMat, grayMat, cv.COLOR_RGBA2GRAY, 0);
      let threshMat = new cv.Mat();
      cv.threshold(grayMat, threshMat, 140, 255, cv.THRESH_BINARY);
      cv.imshow(tempCanvas, threshMat);
      srcMat.delete(); grayMat.delete(); threshMat.delete();

      // Debug: Zeige das OCR-Bild als DataURL
      const ocrDataUrl = tempCanvas.toDataURL();
      console.log(`OCR-Bild (${pos.x},${pos.y}):`, ocrDataUrl);

      // OCR mit Worker
      const { data: { text, confidence } } = await worker.recognize(tempCanvas);
      console.log(`OCR-Ecke (${pos.x},${pos.y}):`, text);
      const symbol = text.trim().match(/K|O|U|A/)?.[0] || '';
      const cardInfo = this.cardMap[symbol as keyof typeof this.cardMap];
      if (cardInfo && (typeof confidence === 'number' ? confidence : 0) > bestConfidence) {
        bestSymbol = symbol;
        bestConfidence = confidence;
        bestCardInfo = cardInfo;
      }
    }
    // OCR auf der gesamten Karte
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = cardCanvas.width;
    fullCanvas.height = cardCanvas.height;
    const fullCtx = fullCanvas.getContext('2d')!;
    fullCtx.drawImage(cardCanvas, 0, 0);
    // Graustufen und adaptive Threshold
    let fullMat = cv.imread(fullCanvas);
    let fullGray = new cv.Mat();
    cv.cvtColor(fullMat, fullGray, cv.COLOR_RGBA2GRAY, 0);
    // Kontrast erhöhen
    let fullContrast = new cv.Mat();
    cv.equalizeHist(fullGray, fullContrast);
    // Adaptive Threshold
    let fullThresh = new cv.Mat();
    cv.adaptiveThreshold(fullContrast, fullThresh, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 31, 10);
    // Invertiere falls Hintergrund dunkel
    let mean = cv.mean(fullThresh)[0];
    if (mean < 128) {
      cv.bitwise_not(fullThresh, fullThresh);
    }
    cv.imshow(fullCanvas, fullThresh);
    fullMat.delete(); fullGray.delete(); fullContrast.delete(); fullThresh.delete();
    // Debug: Zeige das OCR-Bild der ganzen Karte als DataURL
    const fullOcrDataUrl = fullCanvas.toDataURL();
    console.log('OCR-Bild (volle Karte, adaptiv):', fullOcrDataUrl);
    // OCR mit Worker auf ganzer Karte, PSM SINGLE_BLOCK
    await worker.setParameters({
      tessedit_char_whitelist: 'KOUA',
      tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK
    });
    const { data: { text: fullText, confidence: fullConfidence } } = await worker.recognize(fullCanvas);
    console.log('OCR (volle Karte, adaptiv):', fullText);
    // Suche nach Symbolen im gesamten Text
    const symbol = fullText.trim().match(/K|O|U|A/)?.[0] || '';
    const cardInfo = this.cardMap[symbol as keyof typeof this.cardMap];
    if (cardInfo && (typeof fullConfidence === 'number' ? fullConfidence : 0) > bestConfidence) {
      bestSymbol = symbol;
      bestConfidence = fullConfidence;
      bestCardInfo = cardInfo;
    }
    await worker.terminate();
    if (bestCardInfo) {
      return {
        card: {
          value: bestCardInfo.value,
          points: bestCardInfo.points,
          confidence: (typeof bestConfidence === 'number' ? bestConfidence / 100 : 0.8),
          detected: true
        },
        recognized: true
      };
    }
    return { recognized: false };
  }
}