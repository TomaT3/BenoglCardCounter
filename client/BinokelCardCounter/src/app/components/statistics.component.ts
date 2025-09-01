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
  IonBadge
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { close, download, trash, calendar } from 'ionicons/icons';

import { GameService, GameSession, GameStatistics } from '../services/game.service';

@Component({
  selector: 'app-statistics',
  templateUrl: './statistics.component.html',
  styleUrls: ['./statistics.component.scss'],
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
    IonLabel,
    IonBadge
  ],
})
export class StatisticsComponent implements OnInit {
  statistics: GameStatistics | null = null;
  gameHistory: GameSession[] = [];

  constructor(
    private modalController: ModalController,
    private gameService: GameService
  ) {
    addIcons({ close, download, trash, calendar });
  }

  ngOnInit() {
    this.loadData();
  }

  private loadData(): void {
    this.statistics = this.gameService.getGameStatistics();
    this.gameHistory = this.gameService.getGameHistory();
  }

  /**
   * Schließt das Modal
   */
  async dismiss(): Promise<void> {
    await this.modalController.dismiss();
  }

  /**
   * Exportiert die Spielhistorie
   */
  async exportData(): Promise<void> {
    try {
      const data = this.gameService.exportGameHistory();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `binokel-statistiken-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Fehler beim Exportieren:', error);
    }
  }

  /**
   * Löscht alle Daten
   */
  async clearAllData(): Promise<void> {
    // TODO: Confirmation dialog implementieren
    this.gameService.clearGameHistory();
    this.loadData();
  }

  /**
   * Formatiert eine Zeitdauer
   */
  formatDuration(startTime: Date, endTime?: Date): string {
    if (!endTime) return 'Laufend';
    
    const duration = endTime.getTime() - startTime.getTime();
    const minutes = Math.floor(duration / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  /**
   * Formatiert ein Datum
   */
  formatDate(date: Date): string {
    return date.toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Gibt die Einträge der Kartenhäufigkeit als Array zurück
   */
  getCardFrequencyEntries(): [string, number][] {
    if (!this.statistics?.cardFrequency) return [];
    return Object.entries(this.statistics.cardFrequency)
      .sort(([, a], [, b]) => b - a);
  }
}
