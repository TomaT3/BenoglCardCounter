import os
import numpy as np
from tensorflow import keras
from tensorflow.keras import layers
from sklearn.model_selection import train_test_split
from PIL import Image

# Pfad zum Datenset
DATASET_DIR = "card_corners_dataset"
IMG_SIZE = (64, 64)

# Klassen aus Ordnernamen
classes = sorted(os.listdir(DATASET_DIR))
class_indices = {cls: idx for idx, cls in enumerate(classes)}

# Bilder und Labels laden
images, labels = [], []
for cls in classes:
    cls_dir = os.path.join(DATASET_DIR, cls)
    for fname in os.listdir(cls_dir):
        img_path = os.path.join(cls_dir, fname)
        img = Image.open(img_path).convert("RGB").resize(IMG_SIZE)
        images.append(np.array(img) / 255.0)
        labels.append(class_indices[cls])

images = np.array(images)
labels = np.array(labels)

# Split in Training/Test
X_train, X_test, y_train, y_test = train_test_split(images, labels, test_size=0.2, random_state=42)

# Modell definieren
model = keras.Sequential([
    layers.Conv2D(32, (3,3), activation='relu', input_shape=(*IMG_SIZE, 3)),
    layers.MaxPooling2D(),
    layers.Conv2D(64, (3,3), activation='relu'),
    layers.MaxPooling2D(),
    layers.Flatten(),
    layers.Dense(128, activation='relu'),
    layers.Dense(len(classes), activation='softmax')
])

model.compile(optimizer='adam', loss='sparse_categorical_crossentropy', metrics=['accuracy'])

# Training
model.fit(X_train, y_train, epochs=20, validation_data=(X_test, y_test))

# Modell speichern
model.save("model.h5")

# Klassenlabels speichern
with open("class_labels.txt", "w") as f:
    for cls in classes:
        f.write(f"{class_indices[cls]},{cls}\n")