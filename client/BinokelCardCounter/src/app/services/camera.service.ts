import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Platform } from '@ionic/angular';

@Injectable({
  providedIn: 'root'
})
export class CameraService {

  constructor(private platform: Platform) { }

  /**
   * Macht ein Foto mit der Gerätekamera
   */
  async takePicture(): Promise<Photo> {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        width: 800,
        height: 600,
        correctOrientation: true
      });

      return image;
    } catch (error) {
      console.error('Fehler beim Aufnehmen des Fotos:', error);
      throw error;
    }
  }

  /**
   * Wählt ein Bild aus der Galerie
   */
  async selectFromGallery(): Promise<Photo> {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Photos,
        width: 800,
        height: 600,
        correctOrientation: true
      });

      return image;
    } catch (error) {
      console.error('Fehler beim Auswählen des Bildes:', error);
      throw error;
    }
  }

  /**
   * Überprüft, ob die Kamera verfügbar ist
   */
  async isCameraAvailable(): Promise<boolean> {
    try {
      if (this.platform.is('hybrid')) {
        // Auf nativen Plattformen
        return true;
      } else {
        // Im Browser - detaillierte Prüfung
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          console.warn('getUserMedia nicht verfügbar');
          return false;
        }

        // Prüfe HTTPS-Requirement
        if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
          console.warn('HTTPS erforderlich für Kamera-Zugriff auf Remote-Verbindungen');
          return false;
        }

        // Teste tatsächlichen Kamera-Zugriff
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'environment' } 
          });
          stream.getTracks().forEach(track => track.stop());
          return true;
        } catch (error: any) {
          console.warn('Kamera-Zugriff verweigert:', error.message);
          return false;
        }
      }
    } catch (error) {
      console.error('Fehler beim Überprüfen der Kamera-Verfügbarkeit:', error);
      return false;
    }
  }

  /**
   * Startet Live-Kamera-Feed (nur für Browser)
   */
  async startCameraStream(videoElement: HTMLVideoElement): Promise<MediaStream | null> {
    try {
      if (!this.platform.is('hybrid') && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Prüfe HTTPS-Requirement
        if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
          throw new Error('HTTPS erforderlich für Kamera-Zugriff. Verwende ngrok oder localhost.');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 800 },
            height: { ideal: 600 },
            facingMode: 'environment' // Rückkamera
          }
        });

        videoElement.srcObject = stream;
        videoElement.play();
        
        return stream;
      }
      return null;
    } catch (error: any) {
      console.error('Fehler beim Starten des Kamera-Streams:', error);
      
      // Spezifische Fehlermeldungen
      if (error.name === 'NotAllowedError') {
        throw new Error('Kamera-Berechtigung verweigert. Bitte erlaube den Kamera-Zugriff.');
      } else if (error.name === 'NotFoundError') {
        throw new Error('Keine Kamera gefunden.');
      } else if (error.name === 'NotSupportedError') {
        throw new Error('Kamera wird vom Browser nicht unterstützt.');
      } else if (error.message.includes('HTTPS')) {
        throw new Error('HTTPS erforderlich. Verwende ngrok: npx ngrok http 8100');
      }
      
      throw error;
    }
  }

  /**
   * Stoppt den Kamera-Stream
   */
  stopCameraStream(stream: MediaStream): void {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  }

  /**
   * Macht einen Screenshot vom Video-Element
   */
  captureFromVideo(videoElement: HTMLVideoElement): string {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    
    ctx.drawImage(videoElement, 0, 0);
    
    return canvas.toDataURL('image/jpeg', 0.9);
  }
}
