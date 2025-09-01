import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalController } from '@ionic/angular';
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
  IonList,
  IonItem,
  IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { close, camera, images, play } from 'ionicons/icons';

@Component({
  selector: 'app-help',
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Anleitung</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="dismiss()">
            <ion-icon name="close"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <!-- Schnellstart -->
      <ion-card>
        <ion-card-header>
          <ion-card-title>🚀 Schnellstart</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-list>
            <ion-item>
              <ion-icon name="play" slot="start" color="success"></ion-icon>
              <ion-label>
                <h3>1. Neues Spiel starten</h3>
                <p>Tippe auf den grünen "Neues Spiel" Button</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-icon name="camera" slot="start" color="primary"></ion-icon>
              <ion-label>
                <h3>2. Karte fotografieren</h3>
                <p>Nutze "Foto aufnehmen" oder die Live-Kamera</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-icon name="checkmark-circle" slot="start" color="success"></ion-icon>
              <ion-label>
                <h3>3. Automatische Erkennung</h3>
                <p>Die App erkennt die Karte und zählt die Punkte</p>
              </ion-label>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>

      <!-- Binokel Kartenwerte -->
      <ion-card>
        <ion-card-header>
          <ion-card-title>🃏 Binokel Kartenwerte</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <div class="card-values">
            <div class="value-item">
              <strong>As</strong>
              <span>11 Punkte</span>
            </div>
            <div class="value-item">
              <strong>Zehn</strong>
              <span>10 Punkte</span>
            </div>
            <div class="value-item">
              <strong>König</strong>
              <span>4 Punkte</span>
            </div>
            <div class="value-item">
              <strong>Ober</strong>
              <span>3 Punkte</span>
            </div>
            <div class="value-item">
              <strong>Unter</strong>
              <span>2 Punkte</span>
            </div>
            <div class="value-item">
              <strong>Neun</strong>
              <span>0 Punkte</span>
            </div>
          </div>
        </ion-card-content>
      </ion-card>

      <!-- Tipps für bessere Erkennung -->
      <ion-card>
        <ion-card-header>
          <ion-card-title>💡 Tipps für bessere Erkennung</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-list>
            <ion-item>
              <ion-label>
                <h3>🌟 Gute Beleuchtung</h3>
                <p>Sorge für gleichmäßiges, helles Licht ohne Schatten</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-label>
                <h3>📐 Karte gerade halten</h3>
                <p>Positioniere die Karte möglichst gerade im Bild</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-label>
                <h3>🎯 Mittig platzieren</h3>
                <p>Platziere die Karte in der Bildmitte</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-label>
                <h3>🔳 Neutraler Hintergrund</h3>
                <p>Verwende einen einfarbigen, kontrastreichen Hintergrund</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-label>
                <h3>📏 Passender Abstand</h3>
                <p>Halte die Kamera so, dass die Karte das Bild gut ausfüllt</p>
              </ion-label>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>

      <!-- Funktionen -->
      <ion-card>
        <ion-card-header>
          <ion-card-title>⚡ Funktionen</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-list>
            <ion-item>
              <ion-label>
                <h3>Live-Kamera (Browser)</h3>
                <p>Kontinuierliche Kamera-Vorschau für schnelle Aufnahmen</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-label>
                <h3>Galerie-Zugriff</h3>
                <p>Wähle bereits aufgenommene Bilder aus der Galerie</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-label>
                <h3>Rückgängig-Funktion</h3>
                <p>Entferne die letzte erkannte Karte mit einem Klick</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-label>
                <h3>Statistiken</h3>
                <p>Detaillierte Auswertung deiner Spiele und Kartenhäufigkeiten</p>
              </ion-label>
            </ion-item>
            
            <ion-item>
              <ion-label>
                <h3>Datenexport</h3>
                <p>Exportiere deine Spielhistorie als JSON-Datei</p>
              </ion-label>
            </ion-item>
          </ion-list>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
  styles: [`
    .card-values {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 0.75rem;
    }

    .value-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem;
      background: var(--ion-color-light);
      border-radius: 8px;
      border: 1px solid var(--ion-color-medium-tint);

      strong {
        color: var(--ion-color-dark);
        font-size: 0.9rem;
      }

      span {
        color: var(--ion-color-primary);
        font-weight: bold;
        font-size: 0.8rem;
      }
    }
  `],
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
    IonList,
    IonItem,
    IonLabel
  ]
})
export class HelpComponent {

  constructor(private modalController: ModalController) {
    addIcons({ close, camera, images, play });
  }

  async dismiss(): Promise<void> {
    await this.modalController.dismiss();
  }
}
