# Fly High Hub – gemeinsame Gestaltungswerte (erzeugt aus hub/tokens.json mit tools/design/build.cjs, nicht von Hand ändern).
# Rollen und Beispiele: /design/ im Hub und tools/design/LIESMICH.md.

BG        = "#07141c"   # Hintergrund, ganz hinten
BAR       = "#0b1c27"   # Leisten, Menüs, Fenster
CARD      = "#0f2430"   # Karten
CARD_HI   = "#143140"   # Karte beim Drüberfahren, ruhiger Knopf, Eingabefeld
UP        = "#1b4051"   # eine Stufe über der Karte: ruhiger Knopf beim Drüberfahren
LINE      = "#24485a"   # dünner Rand, Trennlinie
LINE_HI   = "#3b6a80"   # Rand, der auffallen soll
ON        = "#ffffff"   # Überschriften, wichtige Zahlen
TEXT      = "#c6dbe2"   # Fließtext
DIM       = "#97b4bf"   # Erklärungen, Nebensätze
FAINT     = "#7f9dab"   # Fußnoten, Datum, Fassung
MAIN      = "#ff9a2e"   # DIE Hauptaktion. Genau ein Knopf pro Bildschirm
MAIN_HI   = "#ffb155"   # Hauptaktion oben im Verlauf und beim Drüberfahren
MAIN_LO   = "#f0801a"   # Hauptaktion unten im Verlauf
ON_MAIN   = "#1a0d00"   # Schrift auf der Hauptaktion
SEL       = "#63d4e2"   # Ausgewählt, Links, Fokus, Überzeilen. Nie für die Hauptaktion
ON_SEL    = "#05212a"   # Schrift auf Türkis
GO        = "#3ddc84"   # Nur Start: Spiel starten, Spielen
GO_LO     = "#1fae62"   # Start unten im Verlauf
ON_GO     = "#03190b"   # Schrift auf Start
GOOD      = "#4bd37b"   # besser, erledigt, gewonnen
WARN      = "#f5c542"   # Achtung, läuft bald ab
BAD       = "#ff6b7a"   # schlechter, Fehler, verloren, Löschen
CC        = "#ffc46b"   # Marke Club Contest
PEAK      = "#8fb8ff"   # Marke Peak

# Seltenheit wie im Spiel
R_N       = "#88cc99"
R_R       = "#83b7de"
R_SR      = "#c98be9"
R_SSR     = "#f3a73b"
R_UR      = "#fb6e71"
R_SP      = "#a99bff"
R_SP_FROM = "#6fb6ff"
R_SP_MID  = "#b98bff"
R_SP_TO   = "#ff9bd6"
RARITY = {"N": R_N, "R": R_R, "SR": R_SR, "SSR": R_SSR, "UR": R_UR, "SP": R_SP}

# Schrift (px). Überschriften: Libre Franklin 800 kursiv, Seitentitel zusätzlich in Großbuchstaben
FONT = "Libre Franklin"
FONT_FALLBACK = "Segoe UI"
T_XS  = 12   # Überzeile, Fußnote
T_S   = 13   # Erklärung in Karten, Chips
T_M   = 15   # Fließtext, Knöpfe
T_L   = 17   # Kartentitel
T_XL  = 21   # Abschnitt
T_2XL = 28   # Seitentitel
T_3XL = 40   # Eine große Zahl oder der Titel der Startseite

# Abstände, Radien, Höhen (px)
S1 = 4
S2 = 8
S3 = 12
S4 = 16
S5 = 24
S6 = 32
S7 = 48
RAD_S = 6   # kleine Marken, Bilder in Zeilen
RAD_M = 8   # Knöpfe, Eingabefelder
RAD_L = 12   # Karten
RAD_XL = 16   # Fenster, großes Titelbild
RAD_PILL = 999   # Chips, runde Porträts
H_S = 30   # in Zeilen und Werkzeugleisten (nur Maus)
H_M = 38   # normal
H_L = 46   # Hauptaktion, alles am Handy


def rgba(hexfarbe, a):
    """#rrggbb + Deckkraft 0..1 -> rgba(...) für Qt-Stylesheets"""
    h = hexfarbe.lstrip("#")
    return "rgba(%d,%d,%d,%d)" % (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), round(a * 255))
