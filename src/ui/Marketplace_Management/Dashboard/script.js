
/* REVIVE - Marketplace Manager Dashboard */
(function () {
  'use strict';

  /* ---------- Helpers & state ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const THRESHOLD = 10; // stock at/above this is no longer "low"
  const state = {
    listings: 245, rfqs: 18,
    lowStock: [
      { name: 'Fan Motor', part: 'FM-001', stock: 4 },
      { name: 'PCB Board', part: 'PCB-002', stock: 3 }
    ]
  };
  let lastFocus = null, toastTimer;

  /* ---------- Toast ---------- */
  function toast(msg, ok) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (ok ? ' success' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
  }

  /* ---------- Low stock table ---------- */
  function renderLowStock() {
    const body = $('#lowStockBody');
    if (!state.lowStock.length) {
      body.innerHTML = '<tr><td colspan="4" class="empty">No low stock alerts. All parts are sufficiently stocked.</td></tr>';
      return;
    }
    body.innerHTML = state.lowStock.map(p => `
      <tr><td>${p.name}</td><td>${p.part}</td>
      <td><span class="badge">${p.stock}</span></td>
      <td><button type="button" class="btn btn-primary btn-sm" data-refill="${p.part}" aria-label="Refill ${p.name}">Refill</button></td></tr>`).join('');
  }
  function renderKpis() {
    $('#valListings').textContent = state.listings;
    $('#valRfqs').textContent = state.rfqs;
  }

  /* ---------- Modals ---------- */
  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    lastFocus = document.activeElement;
    m.hidden = false;
    const first = $('input:not([type=hidden]),select,textarea', m);
    if (first) first.focus();
  }
  function closeModal(m) {
    m.hidden = true;
    const f = $('form', m);
    if (f) resetForm(f);
    if (lastFocus) lastFocus.focus();
  }
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-modal]');
    if (open) openModal(open.dataset.modal);
    const tst = e.target.closest('[data-toast]');
    if (tst) toast(tst.dataset.toast);
    if (e.target.closest('[data-close]')) closeModal(e.target.closest('.modal'));
    if (e.target.classList.contains('modal')) closeModal(e.target);
    const rf = e.target.closest('[data-refill]');
    if (rf) {
      const p = state.lowStock.find(x => x.part === rf.dataset.refill);
      $('#refillPart').value = p.part;
      $('#refillPartLabel').textContent = `${p.name} (${p.part}) - current stock: ${p.stock}`;
      openModal('refillModal');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') $$('.modal:not([hidden])').forEach(closeModal);
  });

  /* ---------- Navigation, sidebar, logout ---------- */
  $$('.nav-link[data-nav]').forEach(link => link.addEventListener('click', e => {
    // e.preventDefault();
    $$('.nav-link').forEach(l => { l.classList.remove('active'); l.removeAttribute('aria-current'); });
    link.classList.add('active'); link.setAttribute('aria-current', 'page');
    if (link.dataset.nav !== 'Dashboard') toast(link.dataset.nav + ' module opens here (not part of this screen).');
    closeSidebar();
  }));
  $('#logoutLink').addEventListener('click', e => {
    e.preventDefault();
    if (confirm('Are you sure you want to log out?')) toast('You have been logged out.', true);
  });
  const sidebar = $('#sidebar'), toggle = $('#menuToggle');
  function closeSidebar() { sidebar.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', () => {
    const open = sidebar.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  $$('.app-footer a').forEach(a => a.addEventListener('click', e => e.preventDefault()));

  /* ---------- Validation engine ---------- */
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const TYPES = { // each returns true or an error message
    alpha: v => /^[A-Za-z][A-Za-z .'-]*$/.test(v) || 'Use letters and spaces only.',
    numeric: v => /^\d+$/.test(v) || 'Enter digits only (whole number).',
    decimal: v => /^\d+(\.\d{1,2})?$/.test(v) || 'Enter a valid amount (max 2 decimals).',
    email: v => /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v) || 'Enter a valid email address.',
    phone: v => /^[6-9]\d{9}$/.test(v) || 'Enter a valid 10-digit Indian mobile number.',
    gst: v => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v.toUpperCase()) || 'Enter a valid 15-character GSTIN.',
    partno: v => /^[A-Z]{2,4}-\d{3,4}$/.test(v.toUpperCase()) || 'Format: letters-digits, e.g. FM-001.',
    futuredate: v => (!isNaN(new Date(v)) && new Date(v) >= today()) || 'Date cannot be in the past.'
  };

  function setState(el, msg) {
    const field = el.closest('.field');
    const targets = (el.type === 'radio' || el.type === 'checkbox') ? [] : [el];
    $$('.is-valid,.is-invalid', field).forEach(x => x.classList.remove('is-valid', 'is-invalid'));
    field.querySelector('.error').textContent = msg || '';
    const cls = msg ? 'is-invalid' : 'is-valid';
    (targets.length ? targets : [field.querySelector('.inline,.check') || field]).forEach(x => x.classList.add(cls));
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  function check(el) { // returns error message or ''
    const form = el.form, type = el.dataset.type;
    let v = (el.value || '').trim();
    if (el.type === 'radio') v = $$(`[name="${el.name}"]`, form).some(r => r.checked) ? 'x' : '';
    if (el.type === 'checkbox') v = el.checked ? 'x' : '';
    if (el.type === 'file') v = el.files.length ? 'x' : '';
    if (!v) return el.required ? (el.tagName === 'SELECT' ? 'Please select an option.' :
      (el.type === 'checkbox' ? 'You must accept to continue.' : el.type === 'radio' ? 'Please choose one option.' :
      el.type === 'file' ? 'Please upload a file.' : 'This field is required.')) : '';
    if (el.minLength > 0 && v.length < el.minLength) return `Minimum ${el.minLength} characters required.`;
    if (el.maxLength > 0 && v.length > el.maxLength) return `Maximum ${el.maxLength} characters allowed.`;
    if (type === 'file') {
      const f = el.files[0];
      if (!/\.(jpe?g|png)$/i.test(f.name)) return 'Only JPG or PNG files are allowed.';
      if (f.size > 2 * 1024 * 1024) return 'File must be 2 MB or smaller.';
    } else if (TYPES[type]) {
      const r = TYPES[type](v); if (r !== true) return r;
    }
    if (el.dataset.min && Number(v) < Number(el.dataset.min)) return `Value must be at least ${el.dataset.min}.`;
    if (el.dataset.max && Number(v) > Number(el.dataset.max)) return `Value must not exceed ${el.dataset.max}.`;
    return '';
  }

  function validate(el) { const msg = check(el); setState(el, msg); return !msg; }

  function resetForm(form) {
    form.reset();
    $$('.is-valid,.is-invalid', form).forEach(x => x.classList.remove('is-valid', 'is-invalid'));
    $$('.error', form).forEach(x => x.textContent = '');
  }

  /* ---------- Form wiring ---------- */
  const handlers = {
    createListingForm() { state.listings++; renderKpis(); toast('Listing published successfully.', true); },
    verifyBuyerForm(f) { toast(`Buyer ${f.buyerDecision.value === 'Verify' ? 'verified' : 'rejected'} successfully.`, true); },
    quotationForm() { state.rfqs = Math.max(0, state.rfqs - 1); renderKpis(); toast('Quotation decision recorded.', true); },
    refillForm(f) {
      const p = state.lowStock.find(x => x.part === f.refillPart.value);
      p.stock += Number(f.refillQty.value);
      if (p.stock >= THRESHOLD) state.lowStock = state.lowStock.filter(x => x !== p);
      renderLowStock(); toast(`Refill requested for ${p.part}.`, true);
    }
  };

  $$('form[data-validate]').forEach(form => {
    const fields = $$('input:not([type=hidden]),select,textarea', form);
    fields.forEach(el => {
      const evt = (el.tagName === 'SELECT' || ['checkbox', 'radio', 'file', 'date'].includes(el.type)) ? 'change' : 'input';
      el.addEventListener(evt, () => validate(el)); // real-time
      el.addEventListener('blur', () => validate(el));
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const invalid = fields.filter(el => !validate(el));
      if (invalid.length) { invalid[0].focus(); return; } // block + focus first error
      handlers[form.id](form);
      closeModal(form.closest('.modal'));
    });
  });

  /* ---------- Init ---------- */
  renderLowStock();
  renderKpis();
})();




style.css
/* ===== Theme variables ===== */



:root{
  --gold:#F7D08A; --pumpkin:#F3A072; --spice:#E07139; --apricot:#D34B24;
  --alizarin:#9D493E; --salmon:#AC3935;
  --white:#FFFFFF; --offwhite:#F8FAFC;
  --text-1:#1E293B; --text-2:#475569; --text-3:#64748B;
  --success:#2F855A; /* only for the "valid" input state */
  --radius:12px; --shadow:0 1px 3px rgba(30,41,59,.08),0 4px 12px rgba(30,41,59,.05);
  --font:"Segoe UI",Roboto,Helvetica,Arial,sans-serif; --t:.2s ease;
}

*{box-sizing:border-box;margin:0;padding:0}
body{font-family:var(--font);background:var(--offwhite);color:var(--text-1);line-height:1.5;
  display:grid;min-height:100vh;grid-template-columns:240px 1fr;grid-template-rows:auto 1fr auto;
  grid-template-areas:"header header" "sidebar main" "footer footer"}
a{color:inherit;text-decoration:none}
.skip-link{position:absolute;left:-999px;background:var(--spice);color:var(--white);padding:8px 12px;z-index:100}
.skip-link:focus{left:8px;top:8px}
:focus-visible{outline:3px solid var(--gold);outline-offset:2px}

/* ===== Header ===== */
.app-header{grid-area:header;display:flex;align-items:center;gap:16px;background:var(--white);
  border-bottom:1px solid var(--border);padding:12px 24px;position:sticky;top:0;z-index:20}
.brand{display:flex;align-items:center;gap:10px}
.logo{width:34px;height:34px;border-radius:50%;background:var(--spice);color:var(--white);
  display:grid;place-items:center;font-weight:700}
.brand-name{font-size:1.15rem;color:var(--text-1)}.brand-name strong{color:var(--alizarin)}
.portal-badge{margin:0 auto;border:1px solid var(--border);background:var(--offwhite);color:var(--text-1);
  padding:6px 16px;border-radius:8px;font-size:.9rem;font-weight:600}
.menu-toggle{display:none;background:none;border:1px solid var(--border);border-radius:8px;
  font-size:1.2rem;padding:4px 10px;cursor:pointer;color:var(--text-1);transition:var(--t)}
.menu-toggle:hover{background:var(--offwhite)}

/* ===== Sidebar ===== */
.sidebar{grid-area:sidebar;background:var(--offwhite);border-right:1px solid var(--border);
  display:flex;flex-direction:column;padding:16px 0;min-height:0}
.user-block{display:flex;gap:10px;align-items:center;padding:8px 16px 16px;border-bottom:1px solid var(--border);margin-bottom:8px}
.avatar{width:38px;height:38px;border-radius:50%;background:var(--gold);color:var(--text-1);
  display:grid;place-items:center;font-weight:700;font-size:.8rem}
.user-role{display:block;font-size:.78rem;color:var(--text-3)}.user-name{display:block;font-weight:600;font-size:.92rem}
.nav{display:flex;flex-direction:column}.nav-bottom{margin-top:auto;border-top:1px solid var(--border);padding-top:8px}
.nav-link{padding:12px 20px;color:#334155;border-left:4px solid transparent;font-size:.95rem;cursor:pointer;transition:var(--t)}
.nav-link:hover{background:rgba(247,208,138,.15)}
.nav-link.active{background:rgba(247,208,138,.25);border-left-color:var(--spice);font-weight:700;color:var(--text-1)}

/* ===== Main ===== */
.main{grid-area:main;padding:24px;min-width:0}
.welcome{font-size:1.4rem}.page-title{font-size:1.05rem;color:var(--text-2);margin:4px 0 20px;font-weight:600}
.kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:20px}
.kpi-card{background:var(--white);border:1px solid var(--border);border-left:5px solid var(--gold);
  border-radius:var(--radius);padding:18px;box-shadow:var(--shadow);transition:transform var(--t),box-shadow var(--t)}
.kpi-card:hover{transform:translateY(-2px)}
.kpi-pumpkin{border-left-color:var(--pumpkin)}.kpi-spice{border-left-color:var(--spice)}.kpi-alizarin{border-left-color:var(--alizarin)}
.kpi-card h3{font-size:.9rem;font-weight:600;color:var(--text-2)}
.kpi-value{font-size:2rem;font-weight:700;margin-top:6px}
.panel{background:var(--white);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);margin-bottom:20px;overflow:hidden}
.panel-title{padding:14px 20px;background:var(--offwhite);border-bottom:1px solid var(--border);font-size:1rem}
.alert-title{border-left:5px solid var(--salmon)}
.qa-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;padding:24px 20px}

/* ===== Buttons ===== */
#btnCreateListing{
  display:block;
  width:100%;
}
.btn{font:inherit;font-weight:600;padding:12px 16px;border-radius:10px;border:1px solid transparent;cursor:pointer;transition:var(--t)}
.btn-primary{background:var(--spice);color:var(--white)}
.btn-primary:hover{background:var(--apricot)}.btn-primary:active{transform:scale(.98)}
.btn-ghost{background:var(--white);border-color:var(--border);color:var(--text-2)}.btn-ghost:hover{background:var(--offwhite)}
.btn:disabled{opacity:.5;cursor:not-allowed}
.btn-sm{padding:6px 14px;font-size:.85rem}

/* ===== Table ===== */
.table-wrap{overflow-x:auto}
.data-table{width:100%;border-collapse:collapse;font-size:.92rem}
.data-table th,.data-table td{padding:12px 20px;text-align:left;border-bottom:1px solid var(--border);white-space:nowrap}
.data-table th{color:var(--text-2);font-weight:600;background:var(--white)}
.data-table tbody tr:hover{background:var(--offwhite)}
.badge{display:inline-block;padding:2px 12px;border-radius:999px;background:var(--salmon);color:var(--white);font-weight:600;font-size:.82rem}
.empty{text-align:center;color:var(--text-3)}

/* ===== Footer ===== */
.app-footer{grid-area:footer;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  background:var(--white);border-top:1px solid var(--border);padding:14px 24px;color:var(--text-3);font-size:.85rem}
.app-footer a:hover{color:var(--spice);text-decoration:underline}

/* ===== Modals & forms ===== */
.modal{position:fixed;inset:0;background:rgba(30,41,59,.5);display:grid;place-items:center;padding:16px;z-index:50;overflow-y:auto}
.modal[hidden]{display:none}
.modal-box{background:var(--white);border-radius:var(--radius);padding:24px;width:100%;max-width:480px;box-shadow:var(--shadow);max-height:92vh;overflow-y:auto}
.modal-box h3{margin-bottom:16px;color:var(--alizarin)}
.field{margin-bottom:14px;display:flex;flex-direction:column;gap:4px;flex:1}
.row{display:flex;gap:12px}
label,.label{font-size:.85rem;font-weight:600;color:var(--text-2)}
.check{display:flex;gap:8px;align-items:center;font-weight:500}
.inline{display:flex;gap:16px;flex-wrap:wrap}.inline label{font-weight:500;display:flex;gap:6px;align-items:center}
input[type=text],input[type=email],input[type=tel],input[type=date],input[type=file],select,textarea{
  font:inherit;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--white);color:var(--text-1);width:100%;transition:var(--t)}
input:focus,select:focus,textarea:focus{border-color:var(--spice);outline:none;box-shadow:0 0 0 3px rgba(243,160,114,.35)}
input:disabled,select:disabled,textarea:disabled{background:var(--offwhite);cursor:not-allowed}
.is-invalid{border-color:var(--salmon)!important}.is-valid{border-color:var(--success)!important}
.error{color:var(--salmon);font-size:.78rem;min-height:1em}
.muted{color:var(--text-3);margin-bottom:12px;font-size:.9rem}
.modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:8px}

/* ===== Toast ===== */
.toast{position:fixed;bottom:24px;right:24px;background:var(--text-1);color:var(--white);padding:12px 18px;border-radius:10px;
  box-shadow:var(--shadow);opacity:0;transform:translateY(12px);pointer-events:none;transition:var(--t);z-index:60;max-width:90vw}
.toast.show{opacity:1;transform:none}.toast.success{background:var(--success)}

/* ===== Responsive ===== */
@media(max-width:1024px){.kpi-grid,.qa-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:768px){
  body{grid-template-columns:1fr;grid-template-areas:"header" "main" "footer"}
  .menu-toggle{display:block}.portal-badge{display:none}
  .sidebar{position:fixed;top:61px;bottom:0;left:0;width:250px;z-index:30;transform:translateX(-100%);transition:transform .25s ease;overflow-y:auto}
  .sidebar.open{transform:none;box-shadow:var(--shadow)}
  .main{padding:16px}.app-footer{justify-content:center;text-align:center}
}
@media(max-width:480px){.kpi-grid,.qa-grid{grid-template-columns:1fr}.row{flex-direction:column;gap:0}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}



