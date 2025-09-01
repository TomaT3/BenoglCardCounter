# Binokel Karten Zähler

Eine **Ionic Angular** App zur automatischen Erkennung und Punktezählung von Binokel-Karten mit der Handykamera.

## ✨ Features

- 📷 **Kamera-Integration**: Nutzt die Handykamera zur Kartenerkennung
- 🔍 **Bildverarbeitung**: Automatische Kartenerkennung durch Computer Vision
- 📊 **Punktezählung**: Automatische Berechnung der Binokel-Punkte
- 📈 **Statistiken**: Detaillierte Auswertung der gespielten Spiele
- 💾 **Datenpersistierung**: Lokale Speicherung der Spielhistorie
- 📱 **Cross-Platform**: Läuft auf iOS, Android und im Browser

## 🃏 Binokel Kartenwerte

| Karte | Punkte |
|-------|--------|
| As    | 11     |
| Zehn  | 10     |
| König | 4      |
| Ober  | 3      |
| Unter | 2      |
| Neun  | 0      |

## 🚀 Installation & Setup

### Voraussetzungen
- Node.js (v16 oder höher)
- npm oder yarn
- Ionic CLI: `npm install -g @ionic/cli`
- Capacitor CLI (für native Builds)

### Entwicklung starten
```bash
# Dependencies installieren
npm install

# Entwicklungsserver starten
ionic serve
```

### Native Apps erstellen
```bash
# Android
ionic capacitor add android
ionic capacitor run android

# iOS  
ionic capacitor add ios
ionic capacitor run ios
```

## 🎮 Verwendung

1. **Neues Spiel starten**: Tippe auf "Neues Spiel"
2. **Karte scannen**: 
   - Browser: Aktiviere die Live-Kamera oder nimm ein Foto auf
   - Mobile App: Nutze "Foto aufnehmen" oder wähle aus der Galerie
3. **Automatische Erkennung**: Die App erkennt die Karte und addiert die Punkte
4. **Spiel beenden**: Beende das Spiel um zur Statistik hinzuzufügen

## 🔧 Technische Details

### Bildverarbeitung
Die App verwendet folgende Techniken zur Kartenerkennung:
- **Graustufen-Konvertierung** zur Vereinfachung
- **Kontrasterhöhung** für bessere Kantenerkennung  
- **Sobel-Operator** für Kantenerkennung
- **Heuristische Analyse** basierend auf Kantendichte und Helligkeit

### Services

#### `CardRecognitionService`
- Bildverarbeitung und Kartenerkennung
- Canvas-basierte Bildmanipulation
- Heuristische Klassifizierung

#### `CameraService` 
- Kamera-Integration (Capacitor Camera Plugin)
- Live-Kamera-Stream für Browser
- Galerie-Zugriff

#### `GameService`
- Spielsession-Management
- Statistikberechnung
- Datenexport/-import

## 📱 Plattform-spezifische Features

### Browser
- Live-Kamera-Preview
- Drag & Drop für Bilder
- LocalStorage Persistierung

### Mobile (iOS/Android)
- Native Kamera-Integration
- Haptic Feedback
- File System Zugriff

## 🛠️ Erweiterungsmöglichkeiten

### Machine Learning Integration
Für verbesserte Genauigkeit könnte die App erweitert werden mit:
- **TensorFlow.js** für neuronale Netze
- **Custom Model Training** mit eigenen Kartendatensätzen
- **Template Matching** für exakte Kartenerkennung

### Computer Vision Libraries
- **OpenCV.js** für erweiterte Bildverarbeitung
- **MediaPipe** für Handerkennung und -tracking

### Cloud-Features
- **Firebase** für Cloud-Sync der Spielhistorie
- **Cloud Storage** für Kartenbild-Datasets
- **Online Multiplayer** Funktionen

## 🐛 Troubleshooting

### Kamera funktioniert nicht
- Überprüfe Browser-Berechtigungen für Kamera-Zugriff
- Stelle sicher, dass HTTPS verwendet wird (lokaler Server: localhost)
- Bei mobilen Apps: Überprüfe App-Berechtigungen

### Kartenerkennung ungenau
- Sorge für gute Beleuchtung
- Halte die Karte mittig im Bild
- Vermeide Schatten und Reflektionen
- Verwende einen neutralen Hintergrund

### Performance-Probleme
- Reduziere die Bildauflösung in den Kamera-Einstellungen
- Schließe andere Apps (bei mobilen Geräten)

## 📄 Lizenz

Dieses Projekt steht unter der MIT Lizenz.

## 👨‍💻 Entwicklung

Die App ist in **TypeScript** mit **Ionic 8** und **Angular 20** entwickelt.

### Projektstruktur
```
src/
├── app/
│   ├── components/          # UI-Komponenten
│   ├── services/           # Business Logic
│   ├── home/              # Hauptseite
│   └── ...
├── assets/                # Statische Dateien
└── theme/                # Styling
```

### Code-Qualität
- ESLint für Code-Linting
- TypeScript für Typsicherheit
- Responsive Design für alle Bildschirmgrößen

## 🔮 Zukünftige Features

- [ ] ML-basierte Kartenerkennung
- [ ] Erweiterte Statistiken und Charts
- [ ] Cloud-Synchronisation
- [ ] Mehrspieler-Modus
- [ ] Kartenbilder-Galerie
- [ ] Verschiedene Kartenspiele
- [ ] AR-Overlay für Live-Erkennung
