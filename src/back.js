// Going back one step: the swipe in from the left edge on a phone, and Android's back button.
// Mixed into Component like lists.js. backStep() is the one list of what "back" means on every screen, so a new page or
// sheet only needs a line there.
"use strict";

const BACK_EDGE = 28, BACK_GO = 64; // where a swipe may start, and how far it goes before letting go counts (px)

Object.assign(Component.prototype, {
  // What going back does right now: { go } to run it, { stay: true } when something on top shouldn't close this way,
  // or null when nothing is open over the tab. Topmost first (same order as the z-index values in view.js).
  backStep() {
    const s = this.state, v = this.renderVals(), stay = { stay: true }, to = go => ({ go });
    // Welcome pages, the tour (it has its own swipe) and signing in.
    if (v.obOpen) return !v.obSolo && v.obStep > 0 && v.obStep < 4 ? to(v.obBack) : stay;
    if (v.tourOpen) return stay;
    if (v.mapsPick) return to(v.mapsPick.close);
    if (s.auth === 'loading') return stay;
    if (v.authOpen) return s.authMode === 'in' ? stay : to(v.authToggle);
    if (v.badgeNew) return to(v.badgeNew.close);
    // Stories. A photo you're working on only closes with its X, so a stray swipe can't lose it.
    if (v.storyView) return to(v.storyView.menu ? v.storyView.closeMenu : v.storyView.close);
    if (v.storyNew) return v.storyNew.picking ? to(v.storyNew.closePick) : stay;
    if (v.storyCam) return to(v.storyCam.close);
    if (v.cityOpen) return to(v.closeCity);
    if (v.frNeedUser) return stay;
    // Sheets.
    if (v.imp) return to(v.imp.step === 'lists' ? v.imp.back : v.imp.close);
    if (v.noteFixSheet) return to(v.noteFixSheet.close);
    if (v.reviewSheet) return to(v.reviewSheet.close);
    if (s.addOpen) return to(v.closeAdd);
    if (v.plusSheet) return to(v.plusSheet.close);
    if (s.frOpen && v.frSee) return to(v.frSee.close);
    if (v.frCircDraft) return to(v.frCircDraft.close);
    if (s.frOpen && v.frAdd) return to(v.frAdd.close);
    if (v.frCircle) return to(v.frCircle.close);
    if (v.newTrip) return to(v.newTrip.close);
    if (v.sharePick) return to(v.sharePick.later);
    const sheet = v.listChoose || v.tripPick || v.tripEdit || v.boughtSheet || v.sell || v.tripShare;
    if (sheet) return to(sheet.close);
    if (v.acctOpen) return to(v.closeAcct);
    if (v.pickerOpen) return to(v.closePicker);
    if (v.guideShr) return to(v.guideShr.close);
    // Full pages.
    if (v.myProf) return to(v.myProf.close);
    if (s.frOpen && v.frProf) return to(v.frProf.sheet ? v.frProf.sheet.close : v.frProf.back);
    if (v.guideApply) return to(v.guideApply.close);
    if (v.guideDone) return to(v.guideDone.close);
    if (v.guideEd) { const e = v.guideEd;
      if (e.pick) return to(e.closePick);
      if (e.step > 0) return to(e.back);
      return e.busy || e.id || e.title || e.intro || e.cover || e.spots.length ? stay : to(e.close); } // a started guide only closes with its X
    if (v.creatorOpen) return to(v.creatorOpen.menu ? () => v.creatorOpen.setMenu('') : v.creatorOpen.close);
    if (v.guideOpen) return to(v.guideOpen.menu ? () => v.guideOpen.setMenu('') : v.guideOpen.close);
    // On the tabs themselves.
    if (v.routeOpen) return to(v.closeRoute);
    if (v.placing) return to(v.cancelPlacing);
    if (s.frOpen) return null;
    if (v.hasSel) return to(v.closeSel);
    if (v.hasTripSel) return to(v.tsel.close);
    if (v.locFailOpen) return to(v.closeLocFail);
    if (s.tab === 'map' && v.layersOpen) return to(v.closeLayers);
    if (s.tab === 'explore' && v.exFiltersOpen) return to(v.closeExFilters);
    if (s.tab === 'explore' && v.feedMenu) return to(v.closeFeedMenu);
    if (s.tab === 'explore' && s.exStage === 'results') return to(v.backToPick);
    if (s.tab === 'lists' && v.trip) return to(v.trip.stopMap ? v.trip.closeStopMap : v.trip.back);
    if (s.tab === 'guides' && s.guideQ) return to(v.guideSearch.clearQ);
    return null;
  },
  // Tabs you came from (Friends counts as one), so back returns to the last one. Called after every update.
  backTrack() {
    const s = this.state; if (s.placing) return; // picking a point borrows the Map tab for a moment
    if (s.auth !== 'signedIn' && s.auth !== 'local') { this._pages = []; this._page = null; return; }
    const page = s.frOpen ? 'friends' : s.tab, was = this._page; if (page === was) return;
    this._page = page; this._pages = this._pages || [];
    if (was) this._pages = [...this._pages, was].slice(-20);
  },
  backTab() {
    const pages = this._pages || [], page = pages[pages.length - 1], s = this.state;
    if (!page) return s.frOpen ? () => this.setState({ frOpen: false, frConfirm: null }) : null;
    return () => { this._pages = pages.slice(0, -1); this._page = page;
      this.setState(page === 'friends' ? { frOpen: true, frProfile: null } : { frOpen: false, frConfirm: null, tab: page, selId: null, routeFor: null, tripSel: null }); };
  },
  // Swipe right from the left edge: a round arrow follows your finger, and letting go past BACK_GO goes back.
  // Android has its own back swipe, which arrives as the back button (backPressed).
  edgeSwipe() {
    if (window.NYCNative && NYCNative.platform === 'android') return;
    let x0 = null, y0 = 0, dx = 0, on = false, full = false, just = 0, tgt = null, last = [], dot = null;
    const find = () => { const b = this.backStep(); return b ? b.go || null : this.backTab(); };
    const show = y => { dot = document.createElement('div'); dot.setAttribute('aria-hidden', 'true'); dot.className = 'backdot'; dot.style.top = y + 'px';
      dot.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
      document.body.appendChild(dot); };
    const paint = () => { const k = Math.min(1, Math.max(0, dx) / BACK_GO); dot.style.transform = `translate3d(${-48 + 64 * k}px,-50%,0) scale(${full ? 1.1 : .7 + .3 * k})`; dot.style.opacity = String(.35 + .65 * k); };
    const hide = () => { const d = dot; dot = null; if (!d) return; d.classList.add('out'); d.style.transform = 'translate3d(-48px,-50%,0) scale(.7)'; d.style.opacity = '0'; setTimeout(() => d.remove(), 220); };
    const reset = () => { x0 = null; tgt = null; on = false; full = false; hide(); };
    document.addEventListener('touchstart', e => {
      reset(); const t = e.touches[0];
      if (e.touches.length !== 1 || t.clientX > BACK_EDGE || this.state.desk) return;
      if (e.target.closest && e.target.closest('input[type=range]')) return;
      x0 = t.clientX; y0 = t.clientY; dx = 0; tgt = e.target; last = [[x0, e.timeStamp]];
    }, { capture: true, passive: true });
    document.addEventListener('touchmove', e => {
      if (x0 == null) return; if (e.touches.length !== 1) { reset(); return; }
      const t = e.touches[0], dy = t.clientY - y0; dx = t.clientX - x0;
      if (!on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) >= dx || dx < -10) { x0 = null; return; }
        if (dx < 9 || dx < Math.abs(dy) * 1.3) return;
        if (this.state.stopDrag || this.state.walletDrag || !find()) { x0 = null; return; } // holding a row to reorder it, or nothing to go back to
        on = true; show(t.clientY);
        // Whatever was under the finger (the Explore deck, the map) lets go, so it doesn't move along.
        try { tgt.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch' })); } catch (er) {}
      }
      if (e.cancelable) e.preventDefault(); e.stopPropagation();
      last.push([t.clientX, e.timeStamp]); if (last.length > 5) last.shift();
      const f = dx >= BACK_GO; if (f !== full) { full = f; if (f && window.NYCNative) NYCNative.tap(); }
      paint();
    }, { capture: true, passive: false });
    ['pointermove', 'pointerup'].forEach(k => document.addEventListener(k, e => { if (on) e.stopPropagation(); }, true));
    document.addEventListener('touchend', e => {
      if (!on) { x0 = null; return; }
      const a = last[0], b = last[last.length - 1], flick = dx > 30 && (b[0] - a[0]) / Math.max(1, b[1] - a[1]) > .5, ok = full || flick;
      just = Date.now(); reset(); if (!ok) return;
      const ae = document.activeElement; if (ae && ae.blur && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) ae.blur();
      const go = find(); if (go) go();
    }, { capture: true, passive: true });
    document.addEventListener('touchcancel', reset, { capture: true, passive: true });
    // A swipe isn't a tap on whatever it started over.
    document.addEventListener('click', e => { if (Date.now() - just < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  },
  // Android's back button (src/native.js): one step back, then the Map tab. False = nothing left, so leave the app.
  backPressed() {
    const b = this.backStep(), s = this.state;
    if (b && b.go) { b.go(); return true; }
    if (b) return !!(s.storyNew || s.guideEd); // keep unsaved work on screen; the welcome and sign-in pages leave the app
    if (s.frOpen) { this.setState({ frOpen: false }); return true; }
    if (s.tab && s.tab !== 'map') { this.setState({ tab: 'map' }); return true; }
    return false;
  }
});
