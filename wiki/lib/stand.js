/* Ein gespeicherter Stand, an dem mehrere Fenster und der Abgleich mit dem Konto (hub/account.js) zugleich arbeiten. 24.12.2026, für den Diamanten-Rechner
   (lib/rechner.js) und den Pull-Planer (lib/pullplan.js). Zwei Regeln:
   - Geschrieben wird nur, was hier jemand ändert. Schriebe schon das Ansehen (neuer Tag, neuer Login, alte Fassung umgestellt), gälte dieses Gerät beim
     Abgleich als das neuere und überschriebe, was auf einem anderen eingetragen wurde.
   - Jedes Feld zählt für sich. Was woanders geändert wurde, gilt hier sofort; was hier geändert wurde, bleibt. sets nennt Felder, die nur zusammen stimmen.
     Wer speichert, sichert auch, was sich bei ihm von selbst ergab. Also gilt danach überall sein ganzer Stand, bis auf das, was hier jemand geändert hat.
   const st = HFHStand("schlüssel", [["cur", "startDate"]]), S = st.open({ Anfangsstand }); */
(function (root) {
  "use strict";
  root.HFHStand = function (key, sets) {
    const js = (o) => { const r = {}; for (const k in o) if (o[k] !== undefined) r[k] = JSON.stringify(o[k]); return r; };
    const keys = (a, b) => [...new Set(Object.keys(a).concat(Object.keys(b)))];
    const read = () => { try { const o = JSON.parse(root.localStorage.getItem(key)); return o && typeof o === "object" && !Array.isArray(o) ? o : null; } catch (e) { return null; } };
    let disk = {}, own = {};   // je Feld: was im Speicher stand, und was ohne Zutun eines Nutzers daraus wurde
    const me = {
      open(start) { const n = read(), o = n || start; disk = js(n || {}); own = js(o); return o; },
      // fn ändert o, ohne dass jemand etwas eingegeben hat
      auto(o, fn) { const a = js(o); fn(); const b = js(o); keys(a, b).forEach((k) => { if (a[k] !== b[k] && a[k] === own[k]) own[k] = b[k]; }); },
      // Holt, was seit dem letzten Mal woanders gespeichert wurde. true = o ist jetzt anders. Was sich hier von selbst ergab, macht danach auto() neu
      take(o) {
        const n = read(); if (!n) return false; const d = js(n), m = js(o), all = keys(d, Object.assign({}, disk, own)); let neu = false;
        if (keys(d, disk).every((k) => d[k] === disk[k])) return false;
        const one = all.filter((k) => !sets.some((g) => g.includes(k))).map((k) => [k]);
        sets.concat(one).forEach((g) => {
          const mine = g.some((k) => m[k] !== own[k]);
          // Nur ersetzen, was wirklich anders ist: Sonst hängt die Seite noch an der alten Liste, und was dort jemand ändert, ginge verloren
          g.forEach((k) => { if (!mine && m[k] !== d[k]) { if (k in n) o[k] = n[k]; else delete o[k]; neu = true; } own[k] = disk[k] = d[k]; });
        });
        return neu;
      },
      // Sichert, was hier geändert wurde (mit alles auch das, was sich von selbst ergab). true = dabei kam auch etwas von woanders dazu
      save(o, alles) {
        const neu = me.take(o), m = js(o); if (!alles && keys(m, own).every((k) => m[k] === own[k])) return neu;
        try { root.localStorage.setItem(key, JSON.stringify(o)); disk = m; own = Object.assign({}, m); } catch (e) { /* voll oder gesperrt: gilt, solange die Seite offen ist */ }
        return neu;
      },
    };
    return me;
  };
})(typeof window !== "undefined" ? window : globalThis);
