  // ...existing code...
  // Debug-URLs für Canvas-Anzeige
  // (innerhalb der HomePage-Klasse einfügen)
import { Component, OnDestroy, OnInit, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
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
import { VisualCardRecognitionService, BinokelCard } from '../services/visual-card-recognition.service';
import { AutomaticCardDetectorService, CardChangeEvent } from '../services/automatic-card-detector.service';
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
  lastDetectionResult: { card?: BinokelCard, recognized: boolean } | null = null;
  isProcessing = false;
  cameraStream: MediaStream | null = null;

  // Reference Data
  binokelCards: BinokelCard[] = [];
  showReference = false;

  // Debug-URLs für Canvas-Anzeige
  debugCardFrameUrl: string | null = null;
  debugCardCropUrl: string | null = null;

  constructor(
    public platform: Platform,
    private alertController: AlertController,
    private toastController: ToastController,
    private modalController: ModalController,
    private cameraService: CameraService,
    private cardRecognitionService: VisualCardRecognitionService,
    private autoDetectorService: AutomaticCardDetectorService,
    private gameService: GameService,
    private cd: ChangeDetectorRef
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
    console.log('🎮 HomePage initialisiert');
    this.updateGameState();
    
    // Abonniere automatische Kartenerkennung
    this.autoDetectorService.cardChangeEvent$.subscribe(event => {
      if (event) {
        this.onCardChangeDetected(event);
      }
    });
  }

  ngOnDestroy() {
    console.log('🧹 HomePage wird zerstört');
    this.stopLiveCamera();
    this.autoDetectorService.stopAutoDetection();
  }

  /**
   * Behandelt automatisch erkannte Kartenänderungen
   */
  private async onCardChangeDetected(event: CardChangeEvent): Promise<void> {
    if (!this.isGameActive) {
      console.log('⚠️ Kein aktives Spiel - Kartenerkennung ignoriert');
      return;
    }

    if (event.hasCard) {
      console.log('🃏 Neue Karte erkannt - starte Analyse...');
      
      // Warte kurz bis die Karte vollständig positioniert ist
      setTimeout(async () => {
        await this.processDetectedCard();
      }, 1000);
    } else {
      console.log('📤 Karte entfernt');
    }
  }

  /**
   * Verarbeitet eine automatisch erkannte Karte
   */
  private async processDetectedCard(): Promise<void> {
    try {
      this.isProcessing = true;
      
      // Snapshot des aktuellen Frames
      const imageData = this.autoDetectorService.captureCurrentFrame();
      
      if (!imageData) {
        console.log('❌ Kein Bild verfügbar');
        return;
      }

  this.lastCapturedImage = imageData;
      
  // Visuelle Kartenerkennung
  const result = await this.cardRecognitionService.recognizeCard(imageData);
  this.lastDetectionResult = result;
  // Debug-URLs aus dem Service-Log holen
  const debugLog = console.log as any;
  // Suche die letzten DataURLs im Log (alternativ: Service anpassen für Rückgabe)
  // Hier als Beispiel: window['lastCardFrameUrl'], window['lastCardCropUrl']
  this.debugCardFrameUrl = (window as any).lastCardFrameUrl || null;
  this.debugCardCropUrl = (window as any).lastCardCropUrl || null;
  this.cd.detectChanges();

      if (result.card && result.card.confidence > 0.5) {
        // Karte zur aktuellen Session hinzufügen
        const success = this.gameService.addCardToCurrentGame(result.card);
        
        if (success) {
          this.updateGameState();
          
          const toast = await this.toastController.create({
            message: `${result.card.value} erkannt! +${result.card.points} Punkte`,
            duration: 2000,
            color: 'success',
            position: 'top'
          });
          await toast.present();
          
          // Kurzes visuelles Feedback
          this.showCardRecognizedFeedback(result.card);
        }
      } else {
        console.log('⚠️ Karte erkannt aber niedrige Konfidenz oder unbekannt');
        
        const toast = await this.toastController.create({
          message: 'Karte nicht eindeutig erkannt. Bitte positioniere sie neu.',
          duration: 2000,
          color: 'warning',
          position: 'top'
        });
        await toast.present();
      }

    } catch (error) {
      console.error('Fehler bei der automatischen Kartenerkennung:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Zeigt visuelles Feedback für erkannte Karte
   */
  private showCardRecognizedFeedback(card: BinokelCard): void {
    // Hier könntest du eine Animation oder ein visuelles Highlight hinzufügen
    console.log(`✨ Karte ${card.value} erkannt mit ${card.confidence} Konfidenz`);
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
   * Startet die Live-Kamera mit automatischer Kartenerkennung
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
          
          // Starte automatische Kartenerkennung
          const autoDetectionStarted = await this.autoDetectorService.startAutoDetection(this.videoElement.nativeElement);
          
          if (autoDetectionStarted) {
            console.log('✅ Automatische Kartenerkennung gestartet');
            
            const toast = await this.toastController.create({
              message: '🎯 Automatische Kartenerkennung aktiv! Lege Karten in die Vorrichtung.',
              duration: 3000,
              color: 'success',
              position: 'top'
            });
            await toast.present();
          } else {
            console.log('⚠️ Automatische Kartenerkennung konnte nicht gestartet werden');
          }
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
   * Stoppt die Live-Kamera und automatische Erkennung
   */
  private stopLiveCamera(): void {
    // Stoppe automatische Kartenerkennung
    this.autoDetectorService.stopAutoDetection();
    
    if (this.cameraStream) {
      this.cameraService.stopCameraStream(this.cameraStream);
      this.cameraStream = null;
    }
    this.showLiveCamera = false;
    
    console.log('🛑 Live-Kamera und automatische Erkennung gestoppt');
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
   * Verarbeitet ein aufgenommenes Bild (für manuelle Aufnahmen)
   */
  private async processImage(imageData: string): Promise<void> {
    try {
      this.lastCapturedImage = imageData;
      
      // Visuelle Kartenerkennung
      const result = await this.cardRecognitionService.recognizeCard(imageData);
      this.lastDetectionResult = result;

  // Debug-URLs aus dem Service holen
  this.debugCardFrameUrl = (window as any).lastCardFrameUrl || null;
  this.debugCardCropUrl = (window as any).lastCardCropUrl || null;
  this.cd.detectChanges();

      if (result.card && result.card.confidence > 0.4) {
        // Karte zur aktuellen Session hinzufügen
        const success = this.gameService.addCardToCurrentGame(result.card);
        
        if (success) {
          this.updateGameState();
          
          const toast = await this.toastController.create({
            message: `${result.card.value} erkannt! +${result.card.points} Punkte (${(result.card.confidence * 100).toFixed(0)}% Konfidenz)`,
            duration: 3000,
            color: 'success'
          });
          await toast.present();
        }
      } else {
        const toast = await this.toastController.create({
          message: `Karte nicht eindeutig erkannt. ${result.card ? 'Konfidenz: ' + (result.card.confidence * 100).toFixed(0) + '%' : ''}`,
          duration: 3000,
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
