// Fly High Hub – gemeinsame Gestaltungswerte (erzeugt aus hub/tokens.json mit tools/design/build.cjs, nicht von Hand ändern).
// Das Paket oben an die App anpassen. Rollen und Beispiele: /design/ im Hub.
public final class HfhTokens {
  private HfhTokens() {}
  public static final int BG = 0xff07141c;   // Hintergrund, ganz hinten
  public static final int BAR = 0xff0b1c27;   // Leisten, Menüs, Fenster
  public static final int CARD = 0xff0f2430;   // Karten
  public static final int CARD_HI = 0xff143140;   // Karte beim Drüberfahren, ruhiger Knopf, Eingabefeld
  public static final int UP = 0xff1b4051;   // eine Stufe über der Karte: ruhiger Knopf beim Drüberfahren
  public static final int LINE = 0xff24485a;   // dünner Rand, Trennlinie
  public static final int LINE_HI = 0xff3b6a80;   // Rand, der auffallen soll
  public static final int ON = 0xffffffff;   // Überschriften, wichtige Zahlen
  public static final int TEXT = 0xffc6dbe2;   // Fließtext
  public static final int DIM = 0xff97b4bf;   // Erklärungen, Nebensätze
  public static final int FAINT = 0xff7f9dab;   // Fußnoten, Datum, Fassung
  public static final int MAIN = 0xffff9a2e;   // DIE Hauptaktion. Genau ein Knopf pro Bildschirm
  public static final int MAIN_HI = 0xffffb155;   // Hauptaktion oben im Verlauf und beim Drüberfahren
  public static final int MAIN_LO = 0xfff0801a;   // Hauptaktion unten im Verlauf
  public static final int ON_MAIN = 0xff1a0d00;   // Schrift auf der Hauptaktion
  public static final int SEL = 0xff63d4e2;   // Ausgewählt, Links, Fokus, Überzeilen. Nie für die Hauptaktion
  public static final int ON_SEL = 0xff05212a;   // Schrift auf Türkis
  public static final int GO = 0xff3ddc84;   // Nur Start: Spiel starten, Spielen
  public static final int GO_LO = 0xff1fae62;   // Start unten im Verlauf
  public static final int ON_GO = 0xff03190b;   // Schrift auf Start
  public static final int GOOD = 0xff4bd37b;   // besser, erledigt, gewonnen
  public static final int WARN = 0xfff5c542;   // Achtung, läuft bald ab
  public static final int BAD = 0xffff6b7a;   // schlechter, Fehler, verloren, Löschen
  public static final int CC = 0xffffc46b;   // Marke Club Contest
  public static final int PEAK = 0xff8fb8ff;   // Marke Peak
  public static final int R_N = 0xff88cc99;
  public static final int R_R = 0xff83b7de;
  public static final int R_SR = 0xffc98be9;
  public static final int R_SSR = 0xfff3a73b;
  public static final int R_UR = 0xfffb6e71;
  public static final int R_SP = 0xffa99bff;
  public static final int R_SP_FROM = 0xff6fb6ff;
  public static final int R_SP_MID = 0xffb98bff;
  public static final int R_SP_TO = 0xffff9bd6;
  // Schrift in sp
  public static final int T_XS = 12;
  public static final int T_S = 13;
  public static final int T_M = 15;
  public static final int T_L = 17;
  public static final int T_XL = 20;
  public static final int T_2XL = 25;
  public static final int T_3XL = 34;
  // Abstände, Radien, Höhen in dp
  public static final int S1 = 4;
  public static final int S2 = 8;
  public static final int S3 = 12;
  public static final int S4 = 16;
  public static final int S5 = 24;
  public static final int S6 = 32;
  public static final int S7 = 48;
  public static final int RAD_S = 6;
  public static final int RAD_M = 8;
  public static final int RAD_L = 12;
  public static final int RAD_XL = 16;
  public static final int RAD_PILL = 999;
  public static final int H_S = 30;
  public static final int H_M = 38;
  public static final int H_L = 46;
}
