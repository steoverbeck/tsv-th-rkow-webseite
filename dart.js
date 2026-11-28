// TSV Thürkow Darts – lädt dart-statistik.json und baut Highlights + Rankings
(function () {
  document.getElementById("jahr").textContent = new Date().getFullYear();

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const zahl = v => Number(v || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const MIN_SPIELE = 5; // Mindestanzahl Einzel für die Highlights "Siegquote"

  function highlight(lbl, val, wer) {
    return `<div class="hl"><div class="lbl">${esc(lbl)}</div><div class="val">${esc(val)}</div><div class="wer">${esc(wer)}</div></div>`;
  }

  function tabelleEinzel(liste, modus) {
    const sortiert = [...liste].filter(s => s.spiele > 0).sort((a, b) =>
      modus === "avg" ? b.average - a.average
                      : (b.siegquote - a.siegquote) || (b.average - a.average) || (b.siege - a.siege));
    const max = Math.max(...sortiert.map(s => modus === "avg" ? s.average : s.siegquote), 1);
    let html = `<table><tr><th>Platz</th><th>Spieler</th><th>Mannschaft</th><th class="r">Siege / Spiele</th><th class="r">Legs</th><th>${modus === "avg" ? "Average" : "Siegquote"}</th><th class="r">${modus === "avg" ? "Siegquote" : "Average"}</th></tr>`;
    sortiert.forEach((s, i) => {
      const haupt = modus === "avg" ? s.average : s.siegquote;
      const neben = modus === "avg" ? `${zahl(s.siegquote)} %` : zahl(s.average);
      html += `<tr class="${i === 0 ? "p1" : ""}"><td class="platz">${i + 1}.</td><td><strong>${esc(s.name)}</strong></td><td class="team">${esc(s.team)}</td>
        <td class="r">${s.siege} / ${s.spiele}</td><td class="r">${s.legsPlus}:${s.legsMinus}</td>
        <td><span class="balken" style="width:${Math.round(90 * haupt / max)}px"></span><strong>${zahl(haupt)}${modus === "avg" ? "" : " %"}</strong></td>
        <td class="r">${neben}</td></tr>`;
    });
    return html + "</table>";
  }

  function tabelleDoppel(liste) {
    const sortiert = [...liste].filter(d => d.spiele > 0).sort((a, b) => (b.siegquote - a.siegquote) || (b.siege - a.siege) || (b.average - a.average));
    let html = `<table><tr><th>Platz</th><th>Doppel</th><th>Mannschaft</th><th class="r">Siege / Spiele</th><th class="r">Legs</th><th>Siegquote</th><th class="r">Average</th></tr>`;
    sortiert.forEach((d, i) => {
      html += `<tr class="${i === 0 ? "p1" : ""}"><td class="platz">${i + 1}.</td><td><strong>${esc(d.paar)}</strong></td><td class="team">${esc(d.team)}</td>
        <td class="r">${d.siege} / ${d.spiele}</td><td class="r">${d.legsPlus}:${d.legsMinus}</td>
        <td><span class="balken" style="width:${Math.round(0.9 * d.siegquote)}px"></span><strong>${zahl(d.siegquote)} %</strong></td><td class="r">${zahl(d.average)}</td></tr>`;
    });
    return html + "</table>";
  }

  fetch("dart-statistik.json?v=" + Date.now())
    .then(r => r.json())
    .then(d => {
      const einzel = d.einzel || [], doppel = d.doppel || [];
      document.getElementById("chip-saison").textContent = "🏆 Saison " + (d.saison || "");
      document.getElementById("stand").textContent =
        `Saison ${d.saison} · Stand ${new Date(d.stand).toLocaleDateString("de-DE")} · nur Ligaspiele · Quelle: ${d.quelle}`;

      // Highlights
      const bestAvg = [...einzel].sort((a, b) => b.average - a.average)[0];
      const bestQuote = [...einzel].filter(s => s.spiele >= MIN_SPIELE).sort((a, b) => b.siegquote - a.siegquote)[0];
      const meisteSiege = [...einzel].sort((a, b) => b.siege - a.siege || b.siegquote - a.siegquote)[0];
      const bestDoppel = [...doppel].filter(x => x.spiele >= 2).sort((a, b) => b.siegquote - a.siegquote || b.siege - a.siege)[0];
      document.getElementById("highlights").innerHTML =
        (bestAvg ? highlight("📈 Bester Average", zahl(bestAvg.average), bestAvg.name) : "") +
        (bestQuote ? highlight(`✅ Beste Siegquote (ab ${MIN_SPIELE} Spielen)`, zahl(bestQuote.siegquote) + " %", bestQuote.name) : "") +
        (meisteSiege ? highlight("🏅 Meiste Einzelsiege", meisteSiege.siege, meisteSiege.name) : "") +
        (bestDoppel ? highlight("🤝 Bestes Doppel", zahl(bestDoppel.siegquote) + " %", bestDoppel.paar) : "");

      // Tabs
      const tabs = [
        { name: "Siegquote – alle", html: () => tabelleEinzel(einzel, "quote") },
        { name: "Average – alle", html: () => tabelleEinzel(einzel, "avg") },
        ...(d.mannschaften || []).map(m => ({ name: m, html: () => tabelleEinzel(einzel.filter(s => s.team === m), "quote") })),
        { name: "Doppel", html: () => tabelleDoppel(doppel) }
      ];
      const leiste = document.getElementById("tabs"), ziel = document.getElementById("tabelle");
      tabs.forEach((t, i) => {
        const b = document.createElement("button");
        b.textContent = t.name;
        b.onclick = () => { [...leiste.children].forEach(x => x.classList.remove("aktiv")); b.classList.add("aktiv"); ziel.innerHTML = t.html(); };
        leiste.appendChild(b);
        if (i === 0) b.click();
      });
    })
    .catch(() => { document.getElementById("tabelle").innerHTML = "<p style='padding:20px'>Statistik konnte nicht geladen werden.</p>"; });

  // ---------- Nächste Spiele (dart-spiele.json aus 3K Darts) ----------
  const TAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  const istWir = n => /thürkow/i.test(n || "");
  const team = (n, pl) => `<span class="${istWir(n) ? "wir" : ""}">${esc(n)}</span>${pl ? ` <span class="pl">(${pl}.)</span>` : ""}`;

  fetch("dart-spiele.json?v=" + Date.now())
    .then(r => r.json())
    .then(d => {
      const jetzt = new Date(); jetzt.setHours(0, 0, 0, 0);
      const spiele = (d.spiele || []).filter(s => new Date(s.datum) >= jetzt)
        .sort((a, b) => new Date(a.datum) - new Date(b.datum)).slice(0, 5);
      const ziel = document.getElementById("spiele-liste");
      if (!spiele.length) { ziel.innerHTML = "<p style='padding:20px'>Aktuell sind keine Spiele angesetzt.</p>"; return; }
      ziel.innerHTML = spiele.map(s => {
        const dt = new Date(s.datum), heim = istWir(s.heim);
        const uhr = dt.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
        return `<div class="spiel">
          <div class="datum-box"><div class="tag">${TAGE[dt.getDay()]}</div><div class="zahl">${dt.getDate()}</div><div class="monat">${MONATE[dt.getMonth()]}</div></div>
          <div>
            <div class="meta"><span class="${heim ? "tag-heim" : "tag-ausw"}">${heim ? "HEIM" : "AUSWÄRTS"}</span>${esc(s.liga)} · ${esc(s.spieltag)} · ${uhr} Uhr</div>
            <div class="paarung">${team(s.heim, s.heimPlatz)}<span class="vs">vs</span>${team(s.gast, s.gastPlatz)}</div>
            <div class="ort">📍 ${esc(s.ort)}, ${esc(s.adresse)}</div>
          </div></div>`;
      }).join("");
      document.getElementById("spiele-stand").textContent =
        `Spielplan laut ${d.quelle} · Stand ${new Date(d.stand).toLocaleDateString("de-DE")} · Tabellenplatz in Klammern`;
    })
    .catch(() => { document.getElementById("spiele-liste").innerHTML = "<p style='padding:20px'>Spiele konnten nicht geladen werden.</p>"; });
})();
