import { Component, OnInit } from '@angular/core';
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
  IonLabel,
  IonGrid,
  IonRow,
  IonCol
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { close, checkmark } from 'ionicons/icons';

import { BinokelCard } from '../services/card-recognition.service';

@Component({
  selector: 'app-card-selector',
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Karte manuell auswählen</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="dismiss()">
            <ion-icon name="close"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-card *ngIf="capturedImage">
        <ion-card-header>
          <ion-card-title>Aufgenommenes Bild</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <img [src]="capturedImage" alt="Aufgenommene Karte" class="captured-image" />
          <p class="hint">Welche Karte siehst du auf dem Bild?</p>
        </ion-card-content>
      </ion-card>

      <ion-card>
        <ion-card-header>
          <ion-card-title>Karte auswählen</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <ion-grid>
            <ion-row>
              <ion-col size="6" *ngFor="let card of availableCards">
                <ion-button 
                  expand="block" 
                  fill="outline"
                  [color]="selectedCard?.value === card.value ? 'success' : 'primary'"
                  (click)="selectCard(card)"
                  class="card-button">
                  <div class="card-content">
                    <strong>{{ card.value }}</strong>
                    <br>
                    <span class="points">{{ card.points }} Punkte</span>
                    <ion-icon 
                      *ngIf="selectedCard?.value === card.value" 
                      name="checkmark" 
                      slot="end">
                    </ion-icon>
                  </div>
                </ion-button>
              </ion-col>
            </ion-row>
          </ion-grid>
        </ion-card-content>
      </ion-card>

      <ion-card *ngIf="selectedCard">
        <ion-card-content>
          <ion-button 
            expand="block" 
            color="success" 
            (click)="confirmSelection()">
            <ion-icon name="checkmark" slot="start"></ion-icon>
            {{ selectedCard.value }} bestätigen ({{ selectedCard.points }} Punkte)
          </ion-button>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
  styles: [`
    .captured-image {
      width: 100%;
      max-height: 200px;
      object-fit: cover;
      border-radius: 8px;
      margin-bottom: 1rem;
    }

    .hint {
      text-align: center;
      font-style: italic;
      color: var(--ion-color-medium);
      margin: 0;
    }

    .card-button {
      height: 80px;
      --border-radius: 12px;
      margin-bottom: 0.5rem;
    }

    .card-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      line-height: 1.2;

      strong {
        font-size: 1rem;
        margin-bottom: 0.25rem;
      }

      .points {
        font-size: 0.8rem;
        opacity: 0.8;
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
    IonGrid,
    IonRow,
    IonCol
  ]
})
export class CardSelectorComponent implements OnInit {
  capturedImage: string = '';
  selectedCard: BinokelCard | null = null;
  
  availableCards: BinokelCard[] = [
    { value: 'As', points: 11, detected: false, confidence: 1 },
    { value: 'Zehn', points: 10, detected: false, confidence: 1 },
    { value: 'König', points: 4, detected: false, confidence: 1 },
    { value: 'Ober', points: 3, detected: false, confidence: 1 },
    { value: 'Unter', points: 2, detected: false, confidence: 1 },
    { value: 'Neun', points: 0, detected: false, confidence: 1 }
  ];

  constructor(private modalController: ModalController) {
    addIcons({ close, checkmark });
  }

  ngOnInit() {
    // capturedImage wird vom Modal-Controller übergeben
  }

  selectCard(card: BinokelCard): void {
    this.selectedCard = { ...card, detected: true };
  }

  async confirmSelection(): Promise<void> {
    if (this.selectedCard) {
      await this.modalController.dismiss(this.selectedCard);
    }
  }

  async dismiss(): Promise<void> {
    await this.modalController.dismiss();
  }
}
