## 29.12.2026: Anmelden und Netzausfall ohne Datenverlust
- Erstes Anmelden mit Code fragt nach, wenn auf dem Gerät schon eigene Daten liegen; dann wird zusammengeführt. Warum: sie wurden still ersetzt.
- Bricht beim ersten Erstellen das Netz weg, bleiben die Daten als ungesendet gemerkt. Warum: Abmelden konnte sie löschen.
- Geprüft in headless Chrome mit nachgebauter Datenbank und erfundenen Daten. Nicht geprüft: iPhone.

## 29.12.2026: Design-Runde (bugoutbag-v53)
- Oben steht zuerst „x % bereit“ mit dem, was fehlt, oder „Alles bereit“ mit Haken. Warum: Das ist die Hauptfrage, sie stand vorher klein unter drei Zahlen.
- Packliste bei Alarm mit Balken und Abschluss „Ihr könnt los“, echte Kästchen statt Kreiszeichen. Häkchen im Speichern-Knopf (`feinschliff.js`), gespeichert wird sofort.
- Zahl an den Gruppen im Dunkeln lesbar.
- Geprüft am Mac in Handybreite mit erfundenen Daten. Nicht geprüft: iPhone, angemeldet mit echten Daten.

## 25.12.2026: Optik-Prüfrunde (bugoutbag-v51)
- Offene Fenster liegen jetzt über den Knöpfen „Support“ und „Code/Account“. Warum: die Knöpfe lagen oben auf dem geöffneten Formular.
- Geprüft am Mac in Handybreite ohne Netz. Nicht geprüft: iPhone, angemeldet mit echten Daten.

## 22.12.2026 abends: Lebender Hintergrund
- Neu: `szene.js` (gemeinsamer Baustein aus `_gemeinsam`), Motiv: bewegte Höhenlinien. Warum: Julius wollte alle Apps und Websites schöner, mit Animation im Hintergrund; jede soll ein eigenes, passendes Motiv haben.
- 30 Bilder pro Sekunde, Pause beim Scrollen und im Hintergrund, Standbild bei „Bewegung reduzieren“. Warum: Akku und Lesbarkeit.
- Geprüft am Mac (headless, hell und dunkel, erfundene Daten). Nicht geprüft: iPhone, Akkuverbrauch, angemeldete Ansicht mit echten Daten.

# Status: Bug-Out-Bag

## 22.12.2026, Prüfung und Feinheiten (SW v44)
- Behoben: Kopftext lief unter den Account-Knopf; Schnellwahl im Rechner war auf kleinen Handys abgeschnitten; Sicherungen ohne Namen oder mit kaputten Daten konnten die Seite leeren; Doppeltippen öffnete zwei Fenster.
- Neu: Suche über alle Produkte (auch nach Ort), Zähler und Zurücksetzen bei der Alarm-Liste, Hinweis „davon X Liter über dem Datum“, Einkaufsliste über das Teilen-Menü.
- Warum: tiefe Prüfung, Wunsch Julius.
- Offen: Abgelaufene Mengen zählen weiter als vorhanden (Konserven sind oft noch gut). Ob sie nicht mehr zählen sollen, entscheidet Julius. Nicht am iPhone getestet.

## 22.12.2026, Abgelaufenes rot markiert (SW v46)
- Entscheidung Julius: Abgelaufenes zählt weiter als vorhanden, wird aber klar markiert.
- Geändert: ⚠ plus Wort „abgelaufen“ in Rot bei Kennzahl, Vorratsbalken, Wasser, allen Produktlisten, Chargen, Einkaufsliste und Rechner. Mengen und Speicherformat unverändert.
