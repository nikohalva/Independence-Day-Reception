// DOM-only HUD. Driven by update(state) plus the explicit methods below.

export function createHud(root) {
  const $ = (id) => root.querySelector('#' + id);
  const els = {
    clock: $('hud-clock'), score: $('hud-score'),
    schedLabel: $('hud-schedule-label'), schedFill: $('hud-schedule-fill'),
    escape: $('hud-escape'), escapeFill: $('hud-escape-fill'),
    nameplate: $('hud-nameplate'), caption: $('hud-caption'),
    mute: $('hud-mute'),
    start: $('hud-start'), startBest: $('hud-start-best'),
    brk: $('hud-break'), brkText: $('hud-break-text'),
    end: $('hud-end'), endScore: $('hud-end-score'), endGreeted: $('hud-end-greeted'),
    endStreak: $('hud-end-streak'), endRank: $('hud-end-rank'), endBest: $('hud-end-best'),
    endBtn: $('hud-end-btn'),
  };
  const pct = (v) => Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 100) + '%';

  let muted = false;
  let muteHandler = null;
  els.mute.addEventListener('click', () => {
    muted = !muted;
    els.mute.textContent = muted ? '\u{1F507}' : '\u{1F50A}';
    els.mute.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    if (muteHandler) muteHandler(muted);
  });

  function flash(el, text, ms, kind) {
    clearTimeout(el._timer);
    el.className = el.className.split(' ')[0];
    el.textContent = text;
    if (kind) el.classList.add(kind);
    void el.offsetWidth; // reflow so a replaced message re-triggers the fade-in
    el.classList.add('show');
    el._timer = setTimeout(() => { el.classList.remove('show'); }, ms);
  }

  function hideOverlays() {
    els.start.hidden = true; els.brk.hidden = true; els.end.hidden = true;
  }

  return {
    update(state) {
      els.clock.textContent = state.clockText;
      els.score.textContent = state.score;
      els.schedFill.style.width = pct(state.schedule);
      els.schedLabel.textContent = state.schedule < 0.5 ? 'On schedule' : 'Behind schedule';
      const holding = state.guestPhase === 'holding';
      els.escape.hidden = !holding;
      if (holding) els.escapeFill.style.width = pct(state.escapeProgress);
    },
    caption(text, kind = 'info') { flash(els.caption, text, 2200, kind); },
    nameplate(name) { flash(els.nameplate, name, 1800); },
    showStart(best, onStart) {
      hideOverlays();
      els.startBest.textContent = best;
      els.start.onclick = () => { onStart(); }; // tap anywhere on the overlay
      els.start.hidden = false;
    },
    showEnd(summary, best, onAgain) {
      hideOverlays();
      els.endScore.textContent = summary.score;
      els.endGreeted.textContent = summary.greeted;
      els.endStreak.textContent = summary.bestStreak;
      els.endRank.textContent = summary.rank;
      els.endBest.textContent = best;
      els.endBtn.onclick = () => { onAgain(); };
      els.end.hidden = false;
    },
    showBreak(text) {
      els.brkText.textContent = text;
      els.brk.hidden = false;
    },
    hideOverlays,
    setMuteHandler(cb) { muteHandler = cb; },
  };
}
