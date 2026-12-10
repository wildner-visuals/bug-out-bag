/* Neuigkeiten-Fenster nach einem Update. Bei jeder spürbaren Änderung NEWS_ID und NEWS ersetzen. */
(() => {
  'use strict';
  const NEWS_ID = '2026-12-10-durchgang2';
  const TITLE = 'Neu: Bug-Out-Bag';
  const NEWS = [
    ['Schneller nachtragen:', 'In der Übersicht öffnet ein Tipp auf einen Eintrag (auch in „Jetzt prüfen“ und der Einkaufsliste) direkt das Bearbeiten.'],
    ['Besser lesbar:', 'Warnfarben im hellen Modus kräftiger, Hinweis-Fenster im dunklen Modus wieder gut lesbar.'],
    ['Nichts verdeckt:', 'Der Knopf „Erinnerungen aufs Handy“ schwebt nicht mehr über der Liste, er steht am Seitenende.'],
  ];
  const KEY = 'bugoutbag.news';
  try { if (localStorage.getItem(KEY) === NEWS_ID) return; } catch (e) { return; }
  const el = (tag, style, text) => { const n = document.createElement(tag); if (style) n.style.cssText = style; if (text) n.textContent = text; return n; };
  const back = el('div', 'position:fixed;inset:0;z-index:30;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px');
  const card = el('div', 'max-width:420px;width:100%;max-height:85vh;overflow:auto;background:var(--surface,#fbfaf5);color:var(--fg,#262519);border-radius:22px;padding:22px 20px;font:15px/1.45 system-ui,sans-serif');
  card.append(el('h2', 'margin:0 0 12px;font-size:1.2rem', TITLE));
  NEWS.forEach(([k, v]) => { const p = el('p', 'margin:0 0 10px'); p.append(el('strong', '', k + ' '), document.createTextNode(v)); card.append(p); });
  const ok = el('button', 'width:100%;margin-top:6px;padding:13px;border:0;border-radius:14px;background:#b5651d;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer', 'Alles klar');
  ok.addEventListener('click', () => { try { localStorage.setItem(KEY, NEWS_ID); } catch (e) {} back.remove(); });
  card.append(ok); back.append(card); document.body.append(back);
})();
