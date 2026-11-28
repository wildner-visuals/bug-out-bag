/* Bug-Out-Bag: Notfallrucksack und Notvorrat. Daten nur auf diesem Gerät (localStorage). */
(() => {
  'use strict';
  const KEY = 'bugoutbag.v2';
  const ALT_KEY = 'bugoutbag.v1';
  const WARN_TAGE = 60;
  const PRIO = { 1: 'sehr wichtig', 2: 'wichtig', 3: 'optional' };

  // Kategorien mit Vorschlägen: [Name, Wichtigkeit (1–3), Zielmenge]
  // Grundlage: BBK-Empfehlungen (10 Tage Vorrat, 2 Liter Wasser pro Person und Tag), erweitert.
  const KATEGORIEN = [
    { id: 'wasser', name: 'Wasser', tip: 'Etwa 2 Liter pro Person und Tag, Vorrat für 10 Tage. Zielmenge in Litern.',
      vorschlag: [['Trinkwasser in Flaschen (Liter)', 1, 20], ['Wasserfilter / Entkeimungstabletten', 2, 1]] },
    { id: 'essen', name: 'Essen', tip: 'Haltbare Lebensmittel für 10 Tage, ohne Kühlung essbar.',
      vorschlag: [['Konserven (Stück)', 1, 20], ['Trockenfutter / Reis / Nudeln (kg)', 1, 5], ['Müsliriegel / Knäckebrot (Packung)', 2, 4], ['Nüsse (Packung)', 3, 2], ['Babynahrung / Tiernahrung (falls nötig)', 2, 1]] },
    { id: 'licht', name: 'Licht & Strom', tip: 'Ohne Strom muss Licht, Radio und Handy laufen.',
      vorschlag: [['Kurbelradio (mit Notfallwarnung)', 1, 1], ['Taschenlampe', 1, 2], ['Stirnlampe', 3, 1], ['Ersatzbatterien (Set)', 1, 2], ['Powerbank', 1, 2], ['Kerzen', 2, 4], ['Feuerzeug / Streichhölzer', 2, 2], ['Ladekabel für alle Geräte', 2, 3], ['Ersatz-Ladegerät fürs Auto', 3, 1]] },
    { id: 'kommunikation', name: 'Kommunikation', tip: 'Wenn Handynetz und Internet ausfallen.',
      vorschlag: [['Funkgerät (mit Akku)', 2, 1], ['Telefonnummern auf Papier', 1, 1]] },
    { id: 'medizin', name: 'Medikamente', tip: 'Persönliche Medikamente mit Dosis und Ablaufdatum. Ablauf wird überwacht.',
      vorschlag: [['Dauermedikation (Reserve 10 Tage)', 1, 10], ['Schmerzmittel', 1, 1], ['Brille / Hörgerät-Batterien', 3, 1]] },
    { id: 'erste-hilfe', name: 'Erste Hilfe', tip: 'Verbandskasten, Pflaster, Desinfektion. Verfallsdatum beachten.',
      vorschlag: [['Verbandskasten', 1, 1], ['Pflaster und Wundauflagen', 1, 1], ['Desinfektionsmittel', 2, 1], ['Wärmefolie', 3, 1]] },
    { id: 'hygiene', name: 'Hygiene', tip: 'Was man im Alltag ohne Nachschub braucht.',
      vorschlag: [['Seife und Desinfektionstücher', 2, 1], ['Zahnbürste und Zahnpasta', 2, 1], ['Toilettenpapier (Rolle)', 2, 8], ['Müllbeutel', 2, 10]] },
    { id: 'waerme', name: 'Wärme & Schutz', tip: 'Schutz vor Kälte, Nässe und Wind.',
      vorschlag: [['Rettungsdecke', 1, 2], ['Wolldecke / Schlafsack', 2, 1], ['Regenponcho', 2, 1], ['Atemschutzmasken', 2, 5]] },
    { id: 'dokumente', name: 'Dokumente & Geld', tip: 'Kopien in einer wasserdichten Mappe. Bargeld in kleinen Scheinen.',
      vorschlag: [['Ausweis-Kopien', 1, 1], ['Versicherungs- und Impfnachweise', 1, 1], ['Bargeld (kleine Scheine, Euro)', 1, 200], ['Haustürschlüssel (Ersatz)', 2, 1]] },
    { id: 'werkzeug', name: 'Werkzeug & Technik', tip: 'Dinge, die man im Notfall schnell braucht.',
      vorschlag: [['Multitool', 2, 1], ['Klebeband', 3, 1], ['Feuerlöscher (klein)', 2, 1]] },
    { id: 'kleidung', name: 'Kleidung', tip: 'Robust, warm, wechselbar.',
      vorschlag: [['Wechselwäsche (Set)', 2, 1], ['Feste Schuhe (Paar)', 2, 1], ['Regenjacke', 2, 1], ['Mütze und Handschuhe', 3, 1]] },
  ];

  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');

  // ---------- Daten ----------
  function laden() {
    try {
      const neu = JSON.parse(localStorage.getItem(KEY));
      if (neu && Array.isArray(neu.items)) return neu;
      // Altbestand aus Version 1 übernehmen (Einträge ohne Zähler)
      const alt = JSON.parse(localStorage.getItem(ALT_KEY));
      if (alt && Array.isArray(alt.items)) {
        return { items: alt.items.map((i) => ({ id: i.id, kat: i.kat, name: i.name, ist: 0, soll: 1, prio: 2, ort: i.ort || '', verfall: i.verfall || '', notiz: i.notiz || '' })) };
      }
    } catch (e) { /* unten leer starten */ }
    return { items: [] };
  }
  let daten = laden();
  function speichern() { localStorage.setItem(KEY, JSON.stringify(daten)); }
  const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let nurWichtig = false;

  // ---------- Datum ----------
  const heute = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const isoVon = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const datumVon = (iso) => { const [y, m, t] = iso.split('-').map(Number); return new Date(y, m - 1, t); };
  const tageBis = (iso) => Math.round((datumVon(iso) - heute()) / 86400000);
  const datumText = (iso) => datumVon(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  function status(item) {
    if (!item.verfall) return { key: 'none', text: '' };
    const t = tageBis(item.verfall);
    if (t < 0) return { key: 'abgelaufen', text: `abgelaufen seit ${datumText(item.verfall)}`, tage: t };
    if (t <= WARN_TAGE) return { key: 'bald', text: `läuft ab ${datumText(item.verfall)} (in ${t} Tagen)`, tage: t };
    return { key: 'ok', text: `haltbar bis ${datumText(item.verfall)}`, tage: t };
  }
  const fehlt = (i) => i.soll > 0 && i.ist < i.soll;
  const sortiert = (liste) => liste.slice().sort((a, b) => (a.prio || 2) - (b.prio || 2) || a.name.localeCompare(b.name, 'de'));

  // ---------- Helfer ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toast(text) {
    toastEl.textContent = text; toastEl.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { toastEl.hidden = true; }, 2200);
  }
  const zaehler = (i) => `<span class="zaehler" data-act="zaehler" data-id="${i.id}">
      <button type="button" data-step="-1" aria-label="weniger">−</button>
      <strong>${i.ist}</strong><span class="muted">/ ${i.soll}</span>
      <button type="button" data-step="1" aria-label="mehr">+</button></span>`;
  const prioTag = (i) => `<span class="prio p${i.prio || 2}">${PRIO[i.prio || 2]}</span>`;

  // ---------- Ansicht ----------
  function eintragHtml(i) {
    const s = status(i);
    return `<li class="eintrag ${s.key}" data-id="${i.id}">
      <div class="kopf"><div class="name">${esc(i.name)}</div>${zaehler(i)}</div>
      <div class="meta">${prioTag(i)}${i.ort ? ` <span class="muted">· ${esc(i.ort)}</span>` : ''}</div>
      ${s.text ? `<div class="status ${s.key}">${esc(s.text)}</div>` : ''}
    </li>`;
  }

  function render() {
    const alle = daten.items;
    const kritisch = alle.map((i) => ({ i, s: status(i) }))
      .filter((x) => x.s.key === 'abgelaufen' || x.s.key === 'bald')
      .sort((a, b) => a.s.tage - b.s.tage);
    const offen = sortiert(alle.filter(fehlt));
    const offenSehrWichtig = offen.filter((i) => i.prio === 1).length;

    let html = `
      <header class="top"><h1>Bug-Out-Bag</h1><p>Was ist da, was fehlt, was läuft ab.</p></header>
      <section class="ueberblick">
        <div><strong>${alle.length}</strong><span>Einträge</span></div>
        <div class="${offenSehrWichtig ? 'rot' : ''}"><strong>${offen.length}</strong><span>fehlen${offenSehrWichtig ? ` (${offenSehrWichtig} sehr wichtig)` : ''}</span></div>
        <div class="${kritisch.some((x) => x.s.key === 'abgelaufen') ? 'rot' : kritisch.length ? 'warn' : ''}"><strong>${kritisch.length}</strong><span>prüfen</span></div>
      </section>`;

    if (kritisch.length) {
      html += `<h2>Jetzt prüfen</h2><ul class="liste">` + kritisch.map(({ i }) => eintragHtml(i)).join('') + `</ul>`;
    }

    if (offen.length) {
      const zeigen = nurWichtig ? offen.filter((i) => i.prio !== 3) : offen;
      html += `<h2>Fehlt – nach Wichtigkeit</h2><ul class="liste">` + zeigen.map(eintragHtml).join('') + `</ul>`;
      if (nurWichtig && zeigen.length < offen.length) html += `<p class="tip">${offen.length - zeigen.length} optionale Posten ausgeblendet.</p>`;
    }

    html += `<div class="knoepfe">
        <button class="btn primary" data-act="neu">+ Eintrag</button>
        <button class="btn" data-act="vorschlag">Vorschläge übernehmen</button>
        <button class="btn" data-act="filter">${nurWichtig ? 'Optionales wieder zeigen' : 'Optionales ausblenden'}</button>
      </div>`;

    for (const k of KATEGORIEN) {
      const liste = sortiert(alle.filter((i) => i.kat === k.id));
      const zeigen = nurWichtig ? liste.filter((i) => i.prio !== 3) : liste;
      html += `<h2>${esc(k.name)}</h2><p class="tip">${esc(k.tip)}</p>`;
      if (!liste.length) { html += `<p class="leer">Noch nichts eingetragen.</p>`; continue; }
      html += `<ul class="liste">` + zeigen.map(eintragHtml).join('') + `</ul>`;
    }

    // Eigene Kategorie-Einträge ohne bekannte Kategorie
    const rest = sortiert(alle.filter((i) => !KATEGORIEN.some((k) => k.id === i.kat)));
    if (rest.length) html += `<h2>Sonstiges</h2><ul class="liste">` + rest.map(eintragHtml).join('') + `</ul>`;

    html += `<h2>Sichern</h2>
      <div class="knoepfe">
        <button class="btn" data-act="export">Liste sichern (Datei)</button>
        <label class="btn" for="import">Sicherung laden</label>
        <input type="file" id="import" accept="application/json" hidden>
      </div>
      <p class="tip">Die Liste liegt nur auf diesem Gerät. Regelmäßig sichern.</p>`;

    app.innerHTML = html;
  }

  // ---------- Formular ----------
  function formular(item) {
    const bearbeiten = !!item;
    const d = item || { name: '', kat: KATEGORIEN[0].id, ist: 0, soll: 1, prio: 2, ort: '', verfall: '', notiz: '' };
    const back = document.createElement('div');
    back.className = 'overlay';
    back.innerHTML = `
      <form class="sheet" autocomplete="off">
        <h2>${bearbeiten ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h2>
        <label>Name<input name="name" required maxlength="80" value="${esc(d.name)}" placeholder="z. B. Kurbelradio"></label>
        <label>Kategorie<select name="kat">${KATEGORIEN.map((k) => `<option value="${k.id}" ${k.id === d.kat ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></label>
        <label>Wichtigkeit<select name="prio">${[1, 2, 3].map((p) => `<option value="${p}" ${p === d.prio ? 'selected' : ''}>${PRIO[p]}</option>`).join('')}</select></label>
        <div class="zeile">
          <label>Ist (vorhanden)<input name="ist" type="number" min="0" step="1" value="${d.ist}"></label>
          <label>Soll (Ziel)<input name="soll" type="number" min="0" step="1" value="${d.soll}"></label>
        </div>
        <label>Ort<input name="ort" maxlength="60" value="${esc(d.ort)}" placeholder="z. B. Rucksack, Keller"></label>
        <label>Verfallsdatum (optional)<input name="verfall" type="date" value="${esc(d.verfall)}"></label>
        <label>Notiz<textarea name="notiz" maxlength="300">${esc(d.notiz)}</textarea></label>
        <div class="knoepfe">
          <button class="btn primary" type="submit">Speichern</button>
          ${bearbeiten ? '<button class="btn danger" type="button" data-act="loeschen">Entfernen</button>' : ''}
          <button class="btn" type="button" data-act="abbrechen">Abbrechen</button>
        </div>
      </form>`;
    document.body.append(back);
    const form = back.querySelector('form');
    const zu = () => back.remove();
    back.addEventListener('click', (e) => { if (e.target === back) zu(); });
    back.querySelector('[data-act="abbrechen"]').addEventListener('click', zu);
    const loesch = back.querySelector('[data-act="loeschen"]');
    if (loesch) loesch.addEventListener('click', () => {
      if (!confirm(`„${item.name}“ aus der Liste entfernen?`)) return;
      daten.items = daten.items.filter((i) => i.id !== item.id);
      speichern(); zu(); render(); toast('Entfernt');
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const eintrag = {
        id: item ? item.id : neueId(),
        name: String(f.get('name')).trim(),
        kat: String(f.get('kat')),
        prio: Number(f.get('prio')) || 2,
        ist: Math.max(0, parseInt(f.get('ist'), 10) || 0),
        soll: Math.max(0, parseInt(f.get('soll'), 10) || 0),
        ort: String(f.get('ort')).trim(),
        verfall: String(f.get('verfall') || ''),
        notiz: String(f.get('notiz')).trim(),
      };
      if (!eintrag.name) return;
      if (item) daten.items = daten.items.map((i) => (i.id === item.id ? eintrag : i));
      else daten.items.push(eintrag);
      speichern(); zu(); render(); toast('Gespeichert');
    });
    form.querySelector('input[name="name"]').focus();
  }

  // ---------- Vorschläge übernehmen (fehlende, ohne Bestand) ----------
  function vorschlaegeUebernehmen() {
    let neu = 0;
    for (const k of KATEGORIEN) for (const [name, prio, soll] of k.vorschlag) {
      if (daten.items.some((i) => i.kat === k.id && i.name === name)) continue;
      daten.items.push({ id: neueId(), kat: k.id, name, prio, ist: 0, soll, ort: '', verfall: '', notiz: '' });
      neu++;
    }
    speichern(); render();
    toast(neu ? `${neu} Vorschläge übernommen` : 'Alle Vorschläge sind schon da');
  }

  // ---------- Zähler +/- ----------
  function zaehlen(id, schritt) {
    const i = daten.items.find((x) => x.id === id);
    if (!i) return;
    i.ist = Math.max(0, i.ist + schritt);
    speichern(); render();
  }

  // ---------- Sichern ----------
  function exportieren() {
    const blob = new Blob([JSON.stringify(daten, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `bug-out-bag-${isoVon(new Date())}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function importieren(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const neu = JSON.parse(reader.result);
        if (!neu || !Array.isArray(neu.items)) throw new Error('format');
        if (!confirm(`${neu.items.length} Einträge aus der Datei laden und die jetzigen ersetzen?`)) return;
        daten = { items: neu.items };
        speichern(); render(); toast('Sicherung geladen');
      } catch (e) { toast('Die Datei passt nicht.'); }
    };
    reader.readAsText(file);
  }

  // ---------- Ereignisse ----------
  app.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (step) { e.stopPropagation(); return zaehlen(step.closest('[data-id]').dataset.id, Number(step.dataset.step)); }
    const act = e.target.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'neu') return formular(null);
      if (a === 'vorschlag') return vorschlaegeUebernehmen();
      if (a === 'filter') { nurWichtig = !nurWichtig; return render(); }
      if (a === 'export') return exportieren();
    }
    const li = e.target.closest('.eintrag');
    if (li) formular(daten.items.find((i) => i.id === li.dataset.id));
  });
  app.addEventListener('change', (e) => {
    if (e.target.id === 'import' && e.target.files[0]) importieren(e.target.files[0]);
  });

  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
