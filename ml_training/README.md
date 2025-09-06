# TensorFlow.js Modell-Konvertierung mit Docker

## Voraussetzungen
- Docker muss installiert sein
- Die Datei `model.h5` muss im Verzeichnis `ml_training` liegen

## Schritte
1. **Docker-Image bauen**
   Öffne eine Konsole im Verzeichnis `ml_training` und führe aus:
   ```powershell
   docker build -t tfjs-converter .
   ```

2. **Modell konvertieren**
   Starte den Container und mounte das aktuelle Verzeichnis:
   ```powershell
   docker run --rm -v ${PWD}:/workspace tfjs-converter
   ```

3. **Ergebnis**
   Nach erfolgreicher Ausführung findest du das konvertierte TensorFlow.js-Modell im Ordner `tfjs_model`.

## Hinweise
- Die CUDA-Warnung kann ignoriert werden, wenn keine GPU verwendet wird.
- Für Windows PowerShell nutze `${PWD}` für das Volume-Mounting.
- Für klassische CMD nutze `%cd%`.
# Binokel Card Corner ML-Modell – Deployment & Integration

## Schritt 4: Export nach TensorFlow.js

1. Stelle sicher, dass Python und pip installiert sind.
2. Installiere das TensorFlow.js Converter-Tool:
   ```powershell
   pip install tensorflowjs
   ```
3. Exportiere das Keras-Modell (model.h5) nach TensorFlow.js:
   ```powershell
   tensorflowjs_converter --input_format=keras model.h5 tfjs_model/
   ```
4. Kopiere den Ordner `tfjs_model/` und die Datei `class_labels.txt` in dein Angular/Ionic-Projekt, z.B. nach `src/assets/model/`.

## Schritt 5: Integration in Angular/Ionic

1. Installiere TensorFlow.js im Projekt:
   ```powershell
   npm install @tensorflow/tfjs
   ```
2. Stelle sicher, dass die Modell-Dateien (`model.json`, `group1-shard*.bin`) und `class_labels.txt` unter `src/assets/model/` liegen.
3. Lade das Modell im Service:
   ```typescript
   import * as tf from '@tensorflow/tfjs';
   // ...
   await tf.loadLayersModel('assets/model/model.json');
   ```
4. Lade die Klassenlabels aus `class_labels.txt`:
   ```typescript
   const response = await fetch('assets/model/class_labels.txt');
   const text = await response.text();
   const classLabels = text.split('\n').map(line => line.split(',')[1]);
   ```
5. Führe die Inferenz auf ein Kartenecken-Bild aus:
   ```typescript
   const imgTensor = tf.browser.fromPixels(imageData).resizeBilinear([64, 64]).toFloat().div(255).expandDims(0);
   const prediction = model.predict(imgTensor) as tf.Tensor;
   const idx = (await prediction.argMax(-1).data())[0];
   const result = classLabels[idx];
   ```

## Hinweise
- Die Modell-Dateien und Labels müssen immer im gleichen Pfad liegen wie im Code angegeben.
- Falls du das Modell neu trainierst, wiederhole Schritt 4 und kopiere die neuen Dateien ins Projekt.
- Prüfe nach npm-Installationen ggf. die Kompatibilität der TensorFlow.js-Version mit deinem Modell.

## Troubleshooting
- Bei Fehlern: Prüfe, ob alle Dateien vorhanden sind und die Pfade stimmen.
- Bei neuen Rechnern: Installiere Python, pip, Node.js und npm, dann folge den Schritten oben.

---
Letzte Aktualisierung: September 2025
