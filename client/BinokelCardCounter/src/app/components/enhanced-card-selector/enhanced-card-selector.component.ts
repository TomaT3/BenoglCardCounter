import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { BinokelCard } from '../../services/card-recognition-simple.service';

@Component({
  selector: 'app-enhanced-card-selector',
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <ion-modal [isOpen]="isOpen" (didDismiss)="onCancel()">
      <ng-template>
        <ion-header>
          <ion-toolbar>
            <ion-title>Karte auswählen</ion-title>
            <ion-buttons slot="end">
              <ion-button (click)="onCancel()">
                <ion-icon name="close"></ion-icon>
              </ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        
        <ion-content class="ion-padding">
          <!-- Aufgenommenes Bild anzeigen -->
          <div class="captured-image-container" *ngIf="capturedImage">
            <img [src]="capturedImage" alt="Aufgenommene Karte" class="captured-image">
            <p class="image-hint" *ngIf="analysisHint">
              <ion-icon name="bulb-outline"></ion-icon>
              Bildanalyse vermutet: <strong>{{analysisHint}}</strong>
            </p>
          </div>
          
          <!-- Große, leicht zu treffende Buttons -->
          <div class="card-grid">
            <ion-button
              *ngFor="let card of availableCards"
              (click)="selectCard(card)"
              [class]="'card-button card-' + card.value.toLowerCase()"
              expand="block"
              fill="outline"
              size="large">
              
              <div class="card-content">
                <div class="card-symbol">{{getCardSymbol(card.value)}}</div>
                <div class="card-name">{{card.value}}</div>
                <div class="card-points">{{card.points}} Punkte</div>
              </div>
            </ion-button>
          </div>
          
          <!-- Schnellauswahl für häufige Karten -->
          <ion-card class="quick-select-card">
            <ion-card-header>
              <ion-card-title>Schnellauswahl</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <div class="quick-buttons">
                <ion-button 
                  *ngFor="let card of quickSelectCards" 
                  (click)="selectCard(card)"
                  [color]="getQuickButtonColor(card.value)"
                  size="small">
                  {{card.value}}
                </ion-button>
              </div>
            </ion-card-content>
          </ion-card>
        </ion-content>
      </ng-template>
    </ion-modal>
  `,
  styles: [`
    .captured-image-container {
      text-align: center;
      margin-bottom: 20px;
    }
    
    .captured-image {
      max-width: 100%;
      max-height: 200px;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    }
    
    .image-hint {
      margin-top: 10px;
      font-size: 14px;
      color: var(--ion-color-medium);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }
    
    .card-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
      margin-bottom: 20px;
    }
    
    .card-button {
      height: 100px;
      margin: 0;
    }
    
    .card-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
    }
    
    .card-symbol {
      font-size: 24px;
      font-weight: bold;
    }
    
    .card-name {
      font-size: 16px;
      font-weight: 600;
    }
    
    .card-points {
      font-size: 12px;
      opacity: 0.7;
    }
    
    .card-as .card-symbol { color: #d32f2f; }
    .card-zehn .card-symbol { color: #1976d2; }
    .card-könig .card-symbol { color: #7b1fa2; }
    .card-ober .card-symbol { color: #388e3c; }
    .card-unter .card-symbol { color: #f57c00; }
    
    .quick-select-card {
      margin-top: 20px;
    }
    
    .quick-buttons {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      justify-content: center;
    }
    
    @media (min-width: 768px) {
      .card-grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }
  `]
})
export class EnhancedCardSelectorComponent {
  @Input() isOpen = false;
  @Input() capturedImage: string | null = null;
  @Input() analysisHint: string | null = null;
  @Output() cardSelected = new EventEmitter<BinokelCard>();
  @Output() cancelled = new EventEmitter<void>();

  availableCards: BinokelCard[] = [
    { value: 'As', points: 11, detected: false, confidence: 0 },
    { value: 'Zehn', points: 10, detected: false, confidence: 0 },
    { value: 'König', points: 4, detected: false, confidence: 0 },
    { value: 'Ober', points: 3, detected: false, confidence: 0 },
    { value: 'Unter', points: 2, detected: false, confidence: 0 }
  ];

  quickSelectCards = this.availableCards.filter(card => 
    ['As', 'Zehn', 'König'].includes(card.value)
  );

  selectCard(card: BinokelCard) {
    this.cardSelected.emit({...card, detected: true, confidence: 1.0});
  }

  onCancel() {
    this.cancelled.emit();
  }

  getCardSymbol(cardValue: string): string {
    const symbols = {
      'As': 'A♠',
      'Zehn': '10♦',
      'König': 'K♥',
      'Ober': 'O♣',
      'Unter': 'U♠'
    };
    return symbols[cardValue as keyof typeof symbols] || cardValue;
  }

  getQuickButtonColor(cardValue: string): string {
    const colors = {
      'As': 'danger',
      'Zehn': 'primary', 
      'König': 'secondary'
    };
    return colors[cardValue as keyof typeof colors] || 'medium';
  }
}
