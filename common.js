"use strict";
// Shared by the scorer page and the OBS scoreboard. Mirrors fll_timer/scores.py.
// Every leaf in the state is [value, timestampMs]; the newer timestamp wins.
const SB = (() => {
  const DEFAULTS = { rounds: 3, view: "scroll", speed: 40, title: "Rankings" };
  const empty = () => ({ v: 1, cfg: {}, teams: {} });
  const cfg = (st, k) => (st.cfg[k] ? st.cfg[k][0] : DEFAULTS[k]);

  function newer(target, key, reg) {
    if (!Array.isArray(reg) || reg.length !== 2) return false;
    if (target[key] && target[key][1] >= reg[1]) return false;
    target[key] = [reg[0], reg[1]];
    return true;
  }

  function merge(state, delta) {
    let changed = false;
    for (const [k, reg] of Object.entries(delta.cfg || {})) changed = newer(state.cfg, k, reg) || changed;
    for (const [id, t] of Object.entries(delta.teams || {})) {
      if (!/^[0-9A-Za-z-]{1,10}$/.test(id)) continue;
      const cur = Object.prototype.hasOwnProperty.call(state.teams, id) ? state.teams[id] : { s: {} };
      let c = false;
      if (t.n) c = newer(cur, "n", t.n) || c;
      if (t.d) c = newer(cur, "d", t.d) || c;
      for (const [i, reg] of Object.entries(t.s || {})) c = newer(cur.s, i, reg) || c;
      if (c) { state.teams[id] = cur; changed = true; }
    }
    return changed;
  }

  // FLL ranking: best round score; ties broken by 2nd best, then 3rd best, ...
  function standings(state) {
    const rounds = cfg(state, "rounds");
    const list = Object.entries(state.teams)
      .filter(([, t]) => !(t.d && t.d[0] === 1))
      .map(([id, t]) => {
        const scores = Array.from({ length: rounds }, (_, i) => (t.s[i] ? t.s[i][0] : null));
        const sorted = scores.filter(v => v !== null).sort((a, b) => b - a);
        return { id, name: t.n ? t.n[0] : "", scores, sorted, best: sorted.length ? sorted[0] : null };
      });
    const compare = (a, b) => {
      for (let i = 0; i < rounds; i++) {
        const d = (b.sorted[i] ?? -1) - (a.sorted[i] ?? -1);
        if (d) return d;
      }
      return 0;
    };
    const byNumber = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
    list.sort((a, b) => compare(a, b) || byNumber(a, b));
    list.forEach((t, i) => {
      if (t.best === null) t.rank = null;
      else t.rank = i > 0 && compare(list[i - 1], t) === 0 ? list[i - 1].rank : i + 1;
    });
    return list;
  }

  return { DEFAULTS, empty, cfg, merge, standings };
})();
