from PIL import Image, ImageTk, ImageOps
import tkinter as tk
from tkinter import filedialog
import os

# --- Parameter ---
AUSSCHNITT_GROESSE = 128   # Zielgröße in Original-Bildpixeln

# Bilddatei auswählen
pfad = filedialog.askopenfilename(
    title="Bild auswählen",
    filetypes=[("Bilder", "*.jpg *.png *.jpeg *.bmp")]
)
if not pfad:
    exit()

# Originalbild laden + EXIF-Rotation anwenden
bild = Image.open(pfad)
bild = ImageOps.exif_transpose(bild)

# Fenstergröße für Anzeige
max_breite, max_hoehe = 800, 600
scale = min(max_breite / bild.width, max_hoehe / bild.height, 1.0)

# Verkleinertes Bild für Anzeige
anzeige_bild = bild.resize(
    (int(bild.width * scale), int(bild.height * scale)),
    Image.LANCZOS
)

# Tkinter Setup
root = tk.Tk()
root.title("128x128 Ausschnitt auswählen")

tk_bild = ImageTk.PhotoImage(anzeige_bild)
canvas = tk.Canvas(root, width=anzeige_bild.width, height=anzeige_bild.height)
canvas.pack()
canvas.create_image(0, 0, anchor="nw", image=tk_bild)

start_x = start_y = None
rect = None

def generate_filename(original_name):
    """Erzeugt neuen Dateinamen im Skriptverzeichnis mit Zähler"""
    base_name = os.path.splitext(os.path.basename(original_name))[0]
    ext = ".png"  # immer PNG speichern
    counter = 1
    while True:
        new_name = f"{base_name}_{counter}{ext}"
        new_path = os.path.join(os.getcwd(), new_name)
        if not os.path.exists(new_path):
            return new_path
        counter += 1

def maus_klick(event):
    global start_x, start_y, rect
    start_x, start_y = event.x, event.y
    if rect:
        canvas.delete(rect)
    # Rahmen muss auf die Anzeigegröße skaliert werden
    rahmen = int(AUSSCHNITT_GROESSE * scale)
    rect = canvas.create_rectangle(
        start_x, start_y,
        start_x + rahmen, start_y + rahmen,
        outline="red", width=2
    )

def maus_bewegen(event):
    global rect
    if start_x is not None and start_y is not None:
        if rect:
            canvas.delete(rect)
        rahmen = int(AUSSCHNITT_GROESSE * scale)
        rect = canvas.create_rectangle(
            event.x, event.y,
            event.x + rahmen, event.y + rahmen,
            outline="red", width=2
        )

def maus_loslassen(event):
    # Koordinaten zurückskalieren auf Originalgröße
    x1, y1 = int(event.x / scale), int(event.y / scale)
    x2, y2 = x1 + AUSSCHNITT_GROESSE, y1 + AUSSCHNITT_GROESSE
    ausschnitt = bild.crop((x1, y1, x2, y2))

    # Neuen Dateinamen erzeugen im Skriptverzeichnis
    save_path = generate_filename(pfad)
    ausschnitt.save(save_path)
    print(f"Ausschnitt gespeichert als {save_path}")

canvas.bind("<Button-1>", maus_klick)
canvas.bind("<B1-Motion>", maus_bewegen)
canvas.bind("<ButtonRelease-1>", maus_loslassen)

root.mainloop()
