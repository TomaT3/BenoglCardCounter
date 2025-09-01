import { Component, OnDestroy, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Platform, AlertController, ToastController, ModalController } from '@ionic/angular';
import { 
  IonHeader, 
  IonToolbar, 
  IonTitle, 
  IonContent, 
  IonCard, 
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButton,
  IonIcon,
  IonButtons,
  IonSpinner
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  camera, 
  images, 
  play, 
  stop, 
  arrowUndo, 
  videocam, 
  videocamOff, 
  statsChart,
  chevronUp,
  chevronDown,
  helpCircle,
  informationCircle,
  handLeft,
  pencil
} from 'ionicons/icons';

import { CameraService } from '../services/camera.service';
import { CardRecognitionSimpleService, BinokelCard, CardDetectionResult } from '../services/card-recognition-simple.service';
import { GameService, GameSession } from '../services/game.service';
import { StatisticsComponent } from '../components/statistics.component';
import { HelpComponent } from '../components/help.component';
import { CardSelectorComponent } from '../components/card-selector.component';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    CommonModule,
    IonHeader, 
    IonToolbar, 
    IonTitle, 
    IonContent, 
    IonCard, 
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonButton,
    IonIcon,
    IonButtons,
    IonSpinner
  ],
})
export class HomePage implements OnInit, OnDestroy {
  @ViewChild('videoElement', { static: false }) videoElement!: ElementRef<HTMLVideoElement>;

  // Game State
  isGameActive = false;
  currentPoints = 0;
  detectedCards = 0;
  currentSessionCards: (BinokelCard & { timestamp?: Date })[] = [];

  // Camera State
  showLiveCamera = false;
  lastCapturedImage: string | null = null;
  lastDetectionResult: CardDetectionResult | null = null;
  isProcessing = false;
  cameraStream: MediaStream | null = null;

  // Reference Data
  binokelCards: BinokelCard[] = [];
  showReference = false;

  constructor(
    public platform: Platform,
    private cameraService: CameraService,
    private cardRecognitionService: CardRecognitionSimpleService,
    private gameService: GameService,
    private alertController: AlertController,
    private toastController: ToastController,
    private modalController: ModalController
  ) {
    // Icons registrieren
    addIcons({
      camera,
      images,
      play,
      stop,
      arrowUndo,
      videocam,
      videocamOff,
      statsChart,
      chevronUp,
      chevronDown,
      helpCircle,
      informationCircle,
      handLeft,
      pencil
    });
  }

  ngOnInit() {
    this.binokelCards = this.cardRecognitionService.getAllCards();
    this.checkCurrentGame();
  }

  ngOnDestroy() {
    this.stopLiveCamera();
  }

  /**
   * Überprüft, ob ein aktives Spiel existiert
   */
  private checkCurrentGame(): void {
    const currentSession = this.gameService.getCurrentSession();
    if (currentSession && currentSession.isActive) {
      this.isGameActive = true;
      this.currentSessionCards = currentSession.cards;
      this.currentPoints = currentSession.totalPoints;
      this.detectedCards = currentSession.cards.filter(card => card.detected).length;
    }
  }

  /**
   * Startet ein neues Spiel
   */
  async startNewGame(): Promise<void> {
    try {
      const session = this.gameService.startNewGame();
      this.isGameActive = true;
      this.currentSessionCards = [];
      this.currentPoints = 0;
      this.detectedCards = 0;
      this.lastCapturedImage = null;
      this.lastDetectionResult = null;

      const toast = await this.toastController.create({
        message: 'Neues Spiel gestartet!',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    } catch (error) {
      console.error('Fehler beim Starten des Spiels:', error);
      await this.showError('Fehler beim Starten des Spiels');
    }
  }

  /**
   * Beendet das aktuelle Spiel
   */
  async endGame(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Spiel beenden',
      message: `Möchtest du das Spiel mit ${this.currentPoints} Punkten beenden?`,
      buttons: [
        {
          text: 'Abbrechen',
          role: 'cancel'
        },
        {
          text: 'Beenden',
          handler: async () => {
            const completedSession = this.gameService.endCurrentGame();
            this.isGameActive = false;
            this.stopLiveCamera();

            if (completedSession) {
              const toast = await this.toastController.create({
                message: `Spiel beendet! ${completedSession.totalPoints} Punkte erreicht.`,
                duration: 3000,
                color: 'primary'
              });
              await toast.present();
            }
          }
        }
      ]
    });
    await alert.present();
  }

  /**
   * Macht die letzte Kartenerkennung rückgängig
   */
  async undoLastCard(): Promise<void> {
    const removedCard = this.gameService.removeLastCardFromCurrentGame();
    if (removedCard) {
      this.updateGameState();
      
      const toast = await this.toastController.create({
        message: `${removedCard.value} entfernt`,
        duration: 2000,
        color: 'warning'
      });
      await toast.present();
    }
  }

  /**
   * Schaltet die Live-Kamera ein/aus
   */
  async toggleLiveCamera(): Promise<void> {
    if (this.showLiveCamera) {
      this.stopLiveCamera();
    } else {
      await this.startLiveCamera();
    }
  }

  /**
   * Startet die Live-Kamera
   */
  private async startLiveCamera(): Promise<void> {
    try {
      const isAvailable = await this.cameraService.isCameraAvailable();
      if (!isAvailable) {
        await this.showCameraHelp();
        return;
      }

      if (this.videoElement?.nativeElement) {
        this.cameraStream = await this.cameraService.startCameraStream(this.videoElement.nativeElement);
        if (this.cameraStream) {
          this.showLiveCamera = true;
        }
      }
    } catch (error: any) {
      console.error('Fehler beim Starten der Kamera:', error);
      
      if (error.message.includes('HTTPS') || error.message.includes('ngrok')) {
        await this.showHTTPSHelp();
      } else {
        await this.showError(error.message || 'Fehler beim Starten der Kamera');
      }
    }
  }

  /**
   * Stoppt die Live-Kamera
   */
  private stopLiveCamera(): void {
    if (this.cameraStream) {
      this.cameraService.stopCameraStream(this.cameraStream);
      this.cameraStream = null;
    }
    this.showLiveCamera = false;
  }

  /**
   * Nimmt ein Foto auf
   */
  async captureImage(): Promise<void> {
    if (!this.isGameActive) {
      await this.showError('Bitte starte zuerst ein neues Spiel');
      return;
    }

    this.isProcessing = true;

    try {
      let imageData: string;

      if (this.showLiveCamera && this.videoElement?.nativeElement) {
        // Von Live-Video aufnehmen
        imageData = this.cameraService.captureFromVideo(this.videoElement.nativeElement);
      } else {
        // Mit Kamera-Plugin aufnehmen
        const photo = await this.cameraService.takePicture();
        imageData = photo.dataUrl!;
      }

      await this.processImage(imageData);

    } catch (error) {
      console.error('Fehler beim Aufnehmen des Fotos:', error);
      await this.showError('Fehler beim Aufnehmen des Fotos');
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Wählt ein Bild aus der Galerie
   */
  async selectFromGallery(): Promise<void> {
    if (!this.isGameActive) {
      await this.showError('Bitte starte zuerst ein neues Spiel');
      return;
    }

    this.isProcessing = true;

    try {
      const photo = await this.cameraService.selectFromGallery();
      await this.processImage(photo.dataUrl!);
    } catch (error) {
      console.error('Fehler beim Auswählen des Bildes:', error);
      await this.showError('Fehler beim Auswählen des Bildes');
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Verarbeitet ein aufgenommenes Bild
   */
  private async processImage(imageData: string): Promise<void> {
    try {
      this.lastCapturedImage = imageData;
      
      // Kartenerkennung durchführen
      const result = await this.cardRecognitionService.recognizeCard(imageData);
      this.lastDetectionResult = result;

      if (result.card) {
        // Karte zur aktuellen Session hinzufügen
        const success = this.gameService.addCardToCurrentGame(result.card);
        
        if (success) {
          this.updateGameState();
          
          const toast = await this.toastController.create({
            message: `${result.card.value} erkannt! +${result.card.points} Punkte`,
            duration: 2000,
            color: 'success'
          });
          await toast.present();
        }
      } else {
        const toast = await this.toastController.create({
          message: 'Keine Karte erkannt. Bitte versuche es erneut.',
          duration: 2000,
          color: 'warning'
        });
        await toast.present();
      }

    } catch (error) {
      console.error('Fehler bei der Bildverarbeitung:', error);
      await this.showError('Fehler bei der Bildverarbeitung');
    }
  }

  /**
   * Aktualisiert den Spielstatus
   */
  private updateGameState(): void {
    const currentSession = this.gameService.getCurrentSession();
    if (currentSession) {
      this.currentSessionCards = currentSession.cards;
      this.currentPoints = currentSession.totalPoints;
      this.detectedCards = currentSession.cards.filter(card => card.detected).length;
    }
  }

  /**
   * Öffnet die manuelle Kartenauswahl
   */
  async selectCardManually(): Promise<void> {
    if (!this.lastCapturedImage) {
      await this.showError('Bitte mache zuerst ein Foto');
      return;
    }

    const modal = await this.modalController.create({
      component: CardSelectorComponent,
      componentProps: {
        capturedImage: this.lastCapturedImage
      }
    });

    await modal.present();
    
    const { data } = await modal.onWillDismiss();
    
    if (data) {
      // Manuelle Auswahl zur aktuellen Session hinzufügen
      const success = this.gameService.addCardToCurrentGame(data);
      
      if (success) {
        this.updateGameState();
        
        const toast = await this.toastController.create({
          message: `${data.value} manuell hinzugefügt! +${data.points} Punkte`,
          duration: 2000,
          color: 'success'
        });
        await toast.present();
        
        // Lösche das verarbeitete Bild
        this.lastCapturedImage = null;
        this.lastDetectionResult = null;
      }
    }
  }

  /**
   * Zeigt die Hilfe-Seite
   */
  async showHelp(): Promise<void> {
    const modal = await this.modalController.create({
      component: HelpComponent,
      presentingElement: await this.modalController.getTop()
    });
    
    await modal.present();
  }

  /**
   * Zeigt Statistiken
   */
  async showStatistics(): Promise<void> {
    const modal = await this.modalController.create({
      component: StatisticsComponent,
      presentingElement: await this.modalController.getTop()
    });
    
    await modal.present();
  }

  /**
   * Formatiert eine Zeit für die Anzeige
   */
  formatTime(timestamp?: Date): string {
    if (!timestamp) return '';
    return timestamp.toLocaleTimeString('de-DE', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  }

  /**
   * Zeigt eine Fehlermeldung
   */
  private async showError(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color: 'danger'
    });
    await toast.present();
  }

  /**
   * Zeigt Hilfe für Kamera-Probleme
   */
  private async showCameraHelp(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Kamera nicht verfügbar',
      message: `
        <strong>Mögliche Lösungen:</strong>
        <br>• Kamera-Berechtigung in den Browser-Einstellungen aktivieren
        <br>• Für Remote-Zugriff HTTPS erforderlich
        <br>• Verwende: <code>npx ngrok http 8100</code>
        <br>• Alternativ: Galerie-Bilder verwenden
      `,
      buttons: ['OK']
    });
    await alert.present();
  }

  /**
   * Zeigt HTTPS-Hilfe
   */
  private async showHTTPSHelp(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'HTTPS erforderlich',
      message: `
        <strong>Kamera benötigt HTTPS!</strong>
        <br><br>
        1. Terminal öffnen:<br>
        <code>npx ngrok http 8100</code>
        <br><br>
        2. Verwende die https://... URL von ngrok
        <br><br>
        3. Oder nutze die Galerie-Funktion
      `,
      buttons: ['OK']
    });
    await alert.present();
  }
}
