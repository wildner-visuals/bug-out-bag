/* Bug-Out-Bag: Notfallrucksack und Notvorrat. Daten nur auf diesem Gerät (localStorage). */
(() => {
  'use strict';
  const KEY = 'bugoutbag.v1';
  const WARN_TAGE = 60; // ab so vielen Tagen vor Ablauf erinnern

  // Kategorien. Grundlage: Empfehlungen des BBK (Vorsorge für Krisen und Katastrophen), erweitert.
  const KATEGORIEN = [
    { id: 'wasser', name: 'Wasser', tip: 'Etwa 2 Liter pro Person und Tag, Vorrat für mindestens 10 Tage.',
      vorlage: ['Wasser in Flaschen', 'Wasserfilter / Entkeimungstabletten'] },
    { id: 'essen', name: 'Essen', tip: 'Haltbare Lebensmittel für 10 Tage, ohne Kühlung essbar.',
      vorlage: ['Konserven', 'Trockenfutter / Müsliriegel', 'Nüsse', 'Brot-Ersatz (Zwieback, Knäckebrot)', 'Babynahrung / Tiernahrung (falls nötig)'] },
    { id: 'licht', name: 'Licht & Strom', tip: 'Ohne Strom muss Licht, Radio und Handy laufen.',
      vorlage: ['Kurbelradio (mit Empfang Notfallwarnungen)', 'Taschenlampe / Stirnlampe', 'Ersatzbatterien', 'Powerbank', 'Kerzen und Feuerzeug / Streichhölzer'] },
    { id: 'kommunikation', name: 'Kommunikation', tip: 'Wenn Handynetz und Internet ausfallen.',
      vorlage: ['Funkgerät (Batterie / Akku)', 'Ladekabel für alle Geräte', 'Liste mit Telefonnummern auf Papier'] },
    { id: 'medizin', name: 'Medikamente', tip: 'Persönliche Medikamente mit Dosis und Ablaufdatum. Ablauf wird überwacht.',
      vorlage: ['Dauermedikation (Reserve für 10 Tage)', 'Schmerzmittel', 'Brille / Hörgerät-Batterien'] },
    { id: 'erste-hilfe', name: 'Erste Hilfe', tip: 'Verbandskasten, Pflaster, Desinfektion. Verfallsdatum beachten.',
      vorlage: ['Verbandskasten', 'Pflaster und Wundauflagen', 'Desinfektionsmittel', 'Wärmefolie'] },
    { id: 'hygiene', name: 'Hygiene', tip: 'Was man im Alltag ohne Nachschub braucht.',
      vorlage: ['Seife und Desinfektionstücher', 'Zahnbürste und Zahnpasta', 'Toilettenpapier', 'Müllbeutel'] },
    { id: 'waerme', name: 'Wärme & Schutz', tip: 'Schutz vor Kälte, Nässe und Wind.',
      vorlage: ['Rettungsdecke', 'Wolldecke / Schlafsack', 'Regenponcho', 'Atemschutzmasken'] },
    { id: 'dokumente', name: 'Dokumente & Geld', tip: 'Kopien in einer wasserdichten Mappe. Bargeld in kleinen Scheinen.',
      vorlage: ['Ausweis-Kopien', 'Versicherungs- und Impfnachweise', 'Bargeld (kleine Scheine)', 'Haustürschlüssel (Ersatz)'] },
    { id: 'werkzeug', name: 'Werkzeug & Technik', tip: 'Dinge, die man im Notfall schnell braucht.',
      vorlage: ['Multitool', 'Feuerlöscher (klein)', 'Klebeband', 'Ersatz-Ladegerät fürs Auto'] },
    { id: 'kleidung', name: 'Kleidung', tip: 'Robust, warm, wechselbar.',
      vorlage: ['Wechselwäsche', 'Feste Schuhe', 'Regenjacke', 'Mütze und Handschuhe'] },
  ];

  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');

  // ---------- Daten ----------
  function laden() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { items: [] }; }
    catch (e) { return { items: [] }; }
  }
  let daten = laden();
  function speichern() { localStorage.setItem(KEY, JSON.stringify(daten)); }
  const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- Datum ----------
  const heute = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const isoVon = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const datumVon = (iso) => { const [y, m, t] = iso.split('-').map(Number); return new Date(y, m - 1, t); };
  const tageBis = (iso) => Math.round((datumVon(iso) - heute()) / 86400000);
  const datumText = (iso) => datumVon(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  // Status eines Eintrags: abgelaufen, bald oder ok (ohne Datum: keiner)
  function status(item) {
    if (!item.verfall) return { key: 'none', text: '' };
    const t = tageBis(item.verfall);
    if (t < 0) return { key: 'abgelaufen', text: `abgelaufen seit ${datumText(item.verfall)}`, tage: t };
    if (t <= WARN_TAGE) return { key: 'bald', text: `läuft ab ${datumText(item.verfall)} (in ${t} Tagen)`, tage: t };
    return { key: 'ok', text: `haltbar bis ${datumText(item.verfall)}`, tage: t };
  }

  // ---------- Helfer ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toast(text) {
    toastEl.textContent = text; toastEl.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { toastEl.hidden = true; }, 2200);
  }

  // ---------- Ansicht ----------
  function render() {
    const alle = daten.items;
    const kritisch = alle.map((i) => ({ i, s: status(i) }))
      .filter((x) => x.s.key === 'abgelaufen' || x.s.key === 'bald')
      .sort((a, b) => a.s.tage - b.s.tage);

    let html = `
      <header class="top">
        <h1>Bug-Out-Bag</h1>
        <p>Notfallrucksack und Notvorrat im Blick.</p>
      </header>
      <section class="ueberblick">
        <div><strong>${alle.length}</strong><span>Einträge</span></div>
        <div class="${kritisch.some((x) => x.s.key === 'bald') ? 'warn' : ''}"><strong>${kritisch.filter((x) => x.s.key === 'bald').length}</strong><span>laufen bald ab</span></div>
        <div class="${kritisch.some((x) => x.s.key === 'abgelaufen') ? 'rot' : ''}"><strong>${kritisch.filter((x) => x.s.key === 'abgelaufen').length}</strong><span>abgelaufen</span></div>
      </section>`;

    if (kritisch.length) {
      html += `<h2>Jetzt prüfen</h2><ul class="liste">` + kritisch.map(({ i, s }) => `
        <li class="eintrag ${s.key}" data-id="${i.id}">
          <div class="name">${esc(i.name)}${i.menge ? ` <span class="muted">· ${esc(i.menge)}</span>` : ''}</div>
          <div class="status ${s.key}">${esc(s.text)}</div>
        </li>`).join('') + `</ul>`;
    }

    html += `<div class="knoepfe">
        <button class="btn primary" data-act="neu">+ Eintrag</button>
        <button class="btn" data-act="vorlage">Vorlage übernehmen</button>
      </div>`;

    for (const k of KATEGORIEN) {
      const liste = alle.filter((i) => i.kat === k.id).sort((a, b) => a.name.localeCompare(b.name, 'de'));
      html += `<h2>${esc(k.name)}</h2><p class="tip">${esc(k.tip)}</p>`;
      if (!liste.length) { html += `<p class="leer">Noch nichts eingetragen.</p>`; continue; }
      html += `<ul class="liste">` + liste.map((i) => {
        const s = status(i);
        return `<li class="eintrag ${s.key}" data-id="${i.id}">
          <div class="name">${esc(i.name)}${i.menge ? ` <span class="muted">· ${esc(i.menge)}</span>` : ''}</div>
          ${i.ort ? `<div class="ort muted">${esc(i.ort)}</div>` : ''}
          ${s.text ? `<div class="status ${s.key}">${esc(s.text)}</div>` : ''}
        </li>`;
      }).join('') + `</ul>`;
    }

    html += `<h2>Sichern</h2>
      <div class="knoepfe">
        <button class="btn" data-act="export">Liste sichern (Datei)</button>
        <label class="btn" for="import">Sicherung laden</label>
        <input type="file" id="import" accept="application/json" hidden>
      </div>
      <p class="tip">Die Daten liegen nur auf diesem Gerät. Regelmäßig sichern.</p>`;

    app.innerHTML = html;
  }

  // ---------- Formular ----------
  function formular(item) {
    const bearbeiten = !!item;
    const d = item || { name: '', kat: KATEGORIEN[0].id, menge: '', ort: '', verfall: '', notiz: '' };
    const back = document.createElement('div');
    back.className = 'overlay';
    back.innerHTML = `
      <form class="sheet" autocomplete="off">
        <h2>${bearbeiten ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h2>
        <label>Name<input name="name" required maxlength="80" value="${esc(d.name)}" placeholder="z. B. Kurbelradio"></label>
        <label>Kategorie<select name="kat">${KATEGORIEN.map((k) => `<option value="${k.id}" ${k.id === d.kat ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></label>
        <label>Menge<input name="menge" maxlength="40" value="${esc(d.menge)}" placeholder="z. B. 3 Stück, 12 Dosen"></label>
        <label>Ort<input name="ort" maxlength="60" value="${esc(d.ort)}" placeholder="z. B. Rucksack, Keller"></label>
        <label>Verfallsdatum (optional)<input name="verfall" type="date" value="${esc(d.verfall)}"></label>
        <label>Notiz<textarea name="notiz" maxlength="300">${esc(d.notiz)}</textarea></label>
        <div class="knoepfe">
          <button class="btn primary" type="submit">Speichern</button>
          ${bearbeiten ? '<button class="btn danger" type="button" data-act="loeschen">Löschen</button>' : ''}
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
      if (!confirm(`„${item.name}“ wirklich löschen?`)) return;
      daten.items = daten.items.filter((i) => i.id !== item.id);
      speichern(); zu(); render(); toast('Gelöscht');
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const eintrag = {
        id: item ? item.id : neueId(),
        name: String(f.get('name')).trim(),
        kat: String(f.get('kat')),
        menge: String(f.get('menge')).trim(),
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

  // ---------- Vorlage übernehmen (nur Namen, Mengen und Daten selbst eintragen) ----------
  function vorlageUebernehmen() {
    let neu = 0;
    for (const k of KATEGORIEN) for (const name of k.vorlage) {
      if (daten.items.some((i) => i.kat === k.id && i.name === name)) continue;
      daten.items.push({ id: neueId(), kat: k.id, name, menge: '', ort: '', verfall: '', notiz: '' });
      neu++;
    }
    speichern(); render();
    toast(neu ? `${neu} Vorschläge übernommen` : 'Alle Vorschläge sind schon da');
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
    const act = e.target.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'neu') return formular(null);
      if (a === 'vorlage') return vorlageUebernehmen();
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
