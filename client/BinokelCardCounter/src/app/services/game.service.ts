import { Injectable } from '@angular/core';
import { BinokelCard } from './card-recognition.service';

export interface GameSession {
  id: string;
  startTime: Date;
  endTime?: Date;
  cards: BinokelCard[];
  totalPoints: number;
  isActive: boolean;
}

export interface GameStatistics {
  totalGames: number;
  totalCards: number;
  totalPoints: number;
  averagePointsPerGame: number;
  mostFrequentCard: string;
  cardFrequency: { [key: string]: number };
}

@Injectable({
  providedIn: 'root'
})
export class GameService {
  private currentSession: GameSession | null = null;
  private gameHistory: GameSession[] = [];
  private readonly STORAGE_KEY = 'binokel_game_history';

  constructor() {
    this.loadGameHistory();
  }

  /**
   * Startet eine neue Spielsession
   */
  startNewGame(): GameSession {
    // Beende aktuelles Spiel falls noch aktiv
    if (this.currentSession?.isActive) {
      this.endCurrentGame();
    }

    this.currentSession = {
      id: this.generateGameId(),
      startTime: new Date(),
      cards: [],
      totalPoints: 0,
      isActive: true
    };

    return this.currentSession;
  }

  /**
   * Beendet das aktuelle Spiel
   */
  endCurrentGame(): GameSession | null {
    if (!this.currentSession) {
      return null;
    }

    this.currentSession.endTime = new Date();
    this.currentSession.isActive = false;

    // Füge zur Historie hinzu
    this.gameHistory.push({ ...this.currentSession });
    this.saveGameHistory();

    const completedSession = this.currentSession;
    this.currentSession = null;

    return completedSession;
  }

  /**
   * Fügt eine Karte zur aktuellen Session hinzu
   */
  addCardToCurrentGame(card: BinokelCard): boolean {
    if (!this.currentSession?.isActive) {
      return false;
    }

    // Füge Zeitstempel hinzu
    const cardWithTimestamp = {
      ...card,
      timestamp: new Date()
    };

    this.currentSession.cards.push(cardWithTimestamp);
    this.currentSession.totalPoints = this.calculateSessionPoints(this.currentSession.cards);

    return true;
  }

  /**
   * Entfernt die letzte Karte aus der aktuellen Session
   */
  removeLastCardFromCurrentGame(): BinokelCard | null {
    if (!this.currentSession?.isActive || this.currentSession.cards.length === 0) {
      return null;
    }

    const removedCard = this.currentSession.cards.pop()!;
    this.currentSession.totalPoints = this.calculateSessionPoints(this.currentSession.cards);

    return removedCard;
  }

  /**
   * Gibt die aktuelle Session zurück
   */
  getCurrentSession(): GameSession | null {
    return this.currentSession;
  }

  /**
   * Gibt die Spiel-Historie zurück
   */
  getGameHistory(): GameSession[] {
    return [...this.gameHistory].reverse(); // Neueste zuerst
  }

  /**
   * Berechnet Statistiken über alle Spiele
   */
  getGameStatistics(): GameStatistics {
    // Alternative zu flatMap für bessere Kompatibilität
    const allCards: BinokelCard[] = [];
    this.gameHistory.forEach((game: GameSession) => {
      allCards.push(...game.cards);
    });
    const cardFrequency: { [key: string]: number } = {};

    // Kartenhäufigkeit berechnen
    allCards.forEach((card: BinokelCard) => {
      if (card.detected) {
        cardFrequency[card.value] = (cardFrequency[card.value] || 0) + 1;
      }
    });

    // Häufigste Karte finden
    const mostFrequentCard = Object.entries(cardFrequency)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || 'Keine';

    const totalPoints = this.gameHistory.reduce((sum, game) => sum + game.totalPoints, 0);
    const totalGames = this.gameHistory.length;

    return {
      totalGames,
      totalCards: allCards.filter((card: BinokelCard) => card.detected).length,
      totalPoints,
      averagePointsPerGame: totalGames > 0 ? totalPoints / totalGames : 0,
      mostFrequentCard,
      cardFrequency
    };
  }

  /**
   * Löscht ein Spiel aus der Historie
   */
  deleteGame(gameId: string): boolean {
    const index = this.gameHistory.findIndex(game => game.id === gameId);
    if (index !== -1) {
      this.gameHistory.splice(index, 1);
      this.saveGameHistory();
      return true;
    }
    return false;
  }

  /**
   * Löscht alle Spiele aus der Historie
   */
  clearGameHistory(): void {
    this.gameHistory = [];
    this.saveGameHistory();
  }

  /**
   * Exportiert die Spiel-Historie als JSON
   */
  exportGameHistory(): string {
    return JSON.stringify({
      exportDate: new Date(),
      gameHistory: this.gameHistory,
      statistics: this.getGameStatistics()
    }, null, 2);
  }

  /**
   * Importiert Spiel-Historie aus JSON
   */
  importGameHistory(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData);
      if (data.gameHistory && Array.isArray(data.gameHistory)) {
        this.gameHistory = data.gameHistory.map((game: any) => ({
          ...game,
          startTime: new Date(game.startTime),
          endTime: game.endTime ? new Date(game.endTime) : undefined
        }));
        this.saveGameHistory();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Fehler beim Importieren der Spiel-Historie:', error);
      return false;
    }
  }

  /**
   * Berechnet die Gesamtpunkte einer Kartenliste
   */
  private calculateSessionPoints(cards: BinokelCard[]): number {
    return cards.reduce((total, card) => total + (card.detected ? card.points : 0), 0);
  }

  /**
   * Generiert eine eindeutige Spiel-ID
   */
  private generateGameId(): string {
    return `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Lädt die Spiel-Historie aus dem lokalen Speicher
   */
  private loadGameHistory(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        this.gameHistory = data.map((game: any) => ({
          ...game,
          startTime: new Date(game.startTime),
          endTime: game.endTime ? new Date(game.endTime) : undefined
        }));
      }
    } catch (error) {
      console.error('Fehler beim Laden der Spiel-Historie:', error);
      this.gameHistory = [];
    }
  }

  /**
   * Speichert die Spiel-Historie im lokalen Speicher
   */
  private saveGameHistory(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.gameHistory));
    } catch (error) {
      console.error('Fehler beim Speichern der Spiel-Historie:', error);
    }
  }
}
