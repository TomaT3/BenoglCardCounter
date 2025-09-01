# BinokelCardCounterApp

Diese Angular-WebApp erkennt und zählt die Punkte von Binokel-Karten mithilfe der Gerätekamera. Die Karten werden einzeln unter die Kamera gehalten und per Klick aufgenommen. Die Punkte werden automatisch aufsummiert.

## Features
- Kamera-Integration (Webcam)
- Aufnahme-Button für Karten
- Anzeige der erkannten Karte (Platzhalter)
- Anzeige der aktuellen Punktzahl

## Entwicklung

### Starten des Entwicklungsservers

```bash
ng serve
```

Danach im Browser öffnen: [http://localhost:4200](http://localhost:4200)

### Nächste Schritte
- Bilderkennung für Binokel-Karten integrieren (z.B. TensorFlow.js oder eigene Logik)
- UI weiter ausbauen

---

Dieses Projekt wurde mit [Angular CLI](https://github.com/angular/angular-cli) erstellt.
