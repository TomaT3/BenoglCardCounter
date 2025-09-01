import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { NgIf } from '@angular/common';
import * as tf from '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';

// Kartenwerte für Binokel (Beispiel: Ass, Zehn, König, Dame, Bube, Sieben)
const CARD_VALUES = [
  { name: 'Ass', points: 11 },
  { name: 'Zehn', points: 10 },
  { name: 'König', points: 4 },
  { name: 'Dame', points: 3 },
  { name: 'Bube', points: 2 },
  { name: 'Sieben', points: 0 }
];
const SUITS = ['Herz', 'Schelle', 'Gras', 'Eichel'];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NgIf],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements AfterViewInit {
  @ViewChild('video') videoRef!: ElementRef<HTMLVideoElement>;
  lastCard: string | null = null;
  points = 0;
  model: mobilenet.MobileNet | null = null;
  loading = true;

  async ngAfterViewInit() {
    await this.loadModel();
    // Kamera erst nach Modell-Laden starten, damit videoRef sicher verfügbar ist
    setTimeout(() => this.startCamera(), 0);
  }

  async loadModel() {
    this.loading = true;
    this.model = await mobilenet.load();
    this.loading = false;
  }

  async startCamera() {
    try {
      if (!this.videoRef || !this.videoRef.nativeElement) return;
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      this.videoRef.nativeElement.srcObject = stream;
    } catch (err) {
      alert('Kamera konnte nicht gestartet werden: ' + err);
    }
  }

  async captureCard() {
    if (!this.model) {
      alert('Das Bilderkennungsmodell ist noch nicht geladen.');
      return;
    }
    // Bild aus Video holen
    const video = this.videoRef.nativeElement;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    // Tensor aus Canvas erzeugen
    const imgTensor = tf.browser.fromPixels(canvas);
    // Bild klassifizieren
    const predictions = await this.model.classify(imgTensor as any);
    imgTensor.dispose();
    if (predictions.length > 0) {
      // Die Prediction enthält z.B. "playing card, ace of hearts"
      const label = predictions[0].className;
      this.lastCard = label;
      // Punkte zuordnen (vereinfachtes Mapping)
      let punkte = 0;
      for (const card of CARD_VALUES) {
        if (label.toLowerCase().includes(card.name.toLowerCase())) {
          punkte = card.points;
          break;
        }
      }
      this.points += punkte;
    } else {
      this.lastCard = 'Keine Karte erkannt';
    }
  }

  protected title = 'BinokelCardCounterApp';
}
