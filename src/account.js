// Your Account: the editable rows (name, username, password) and their values for AccountSheet in view.js.
// Mixed into Component like lists.js and friends.js; values come from acctVals().
"use strict";

Object.assign(Component.prototype, {
  acctEditOpen(which) {
    const name = (window.NYCSync && NYCSync.displayName && NYCSync.displayName()) || '';
    this.setState({ acctEdit: which, nameDraft: name, nameMsg: '', pwCur: '', pwNew: '', pwMsg: '', pwShow: false, pwSent: false,
      ...(which === 'username' ? { frUEdit: true, frUDraft: (this.state.frMe && this.state.frMe.username) || '', frUMsg: '' } : { frUEdit: false, frUDraft: null, frUMsg: '' }) });
  },
  acctEditClose() { this.setState({ acctEdit: '', pwRecover: false, pwCur: '', pwNew: '', pwMsg: '', nameMsg: '', frUEdit: false, frUDraft: null, frUMsg: '' }); },
  async acctSaveName(e) {
    e && e.preventDefault && e.preventDefault();
    const n = String(this.state.nameDraft || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!n) { this.setState({ nameMsg: 'Add the name friends know you by.' }); return; }
    this.setState({ nameBusy: true, nameMsg: '' });
    const ok = await NYCSync.setName(n);
    if (!ok) { this.setState({ nameBusy: false, nameMsg: 'Couldn’t save that. Check your connection?' }); return; }
    this.setState({ nameBusy: false, acctEdit: '' }); this.toast('Name saved.');
    if (this.frInit) this.frInit(); // friends see your new name
  },
  async acctSavePassword(e) {
    e && e.preventDefault && e.preventDefault();
    const s = this.state, cur = s.pwCur || '', next = s.pwNew || '', rec = !!s.pwRecover;
    if (!rec && !cur) { this.setState({ pwMsg: 'Enter your current password.' }); return; }
    if (next.length < 6) { this.setState({ pwMsg: 'Use at least 6 characters for your new password.' }); return; }
    if (!rec && next === cur) { this.setState({ pwMsg: 'Your new password is the same as the current one.' }); return; }
    this.setState({ pwBusy: true, pwMsg: '' });
    const r = await NYCSync.changePassword(cur, next, rec);
    if (!r.ok) { this.setState({ pwBusy: false, pwMsg: r.error || 'Couldn’t change it. Try again?' }); return; }
    this.setState({ pwBusy: false, acctEdit: '', pwRecover: false, pwCur: '', pwNew: '', pwShow: false });
    this.toast('Password changed.\nUse it next time you sign in.');
  },
  async acctSendReset() {
    if (this.state.pwBusy) return;
    this.setState({ pwBusy: true, pwMsg: '' });
    const r = await NYCSync.sendReset();
    this.setState({ pwBusy: false, pwSent: !!r.ok, pwMsg: r.ok ? '' : (r.error || 'Couldn’t send it. Try again?') });
  },
  acctVals() {
    const s = this.state, signedIn = s.auth === 'signedIn', Y = window.NYCSync;
    if (!signedIn || !Y) return { acct: null };
    const name = (Y.displayName && Y.displayName()) || '', since = Y.memberSince ? new Date(Y.memberSince()) : null;
    const edit = s.acctEdit || '';
    return { acct: {
      name, email: s.syncEmail || '', since: since && !isNaN(since) ? since.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase() : '',
      edit, open: w => () => edit === w ? this.acctEditClose() : this.acctEditOpen(w), close: () => this.acctEditClose(),
      nameDraft: s.nameDraft || '', onName: e => this.setState({ nameDraft: e.target.value, nameMsg: '' }), saveName: e => this.acctSaveName(e), nameBusy: !!s.nameBusy, nameMsg: s.nameMsg || '',
      pwCur: s.pwCur || '', pwNew: s.pwNew || '', pwShow: !!s.pwShow, pwBusy: !!s.pwBusy, pwMsg: s.pwMsg || '', pwRecover: !!s.pwRecover, pwSent: !!s.pwSent,
      onPwCur: e => this.setState({ pwCur: e.target.value, pwMsg: '' }), onPwNew: e => this.setState({ pwNew: e.target.value, pwMsg: '' }),
      togglePw: () => this.setState({ pwShow: !s.pwShow }), savePw: e => this.acctSavePassword(e), sendReset: () => this.acctSendReset(),
      pwStrength: (n => n.length < 6 ? 0 : n.length < 10 ? 1 : /[^a-z]/i.test(n) && /[a-z]/i.test(n) && n.length >= 12 ? 3 : 2)(s.pwNew || '')
    } };
  }
});
