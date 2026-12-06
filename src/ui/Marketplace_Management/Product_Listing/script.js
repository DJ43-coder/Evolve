/* REVIVE - Marketplace Manager: Product Listings */
(function () {
  'use strict';

  /* ---------- Helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PAGE_SIZE = 6;
  let lastFocus = null, toastTimer, editingPart = null;

  /* ---------- Sample data ---------- */
  const APEX = { company: 'Apex Components Pvt Ltd', gst: '27AABCA1234F1Z5', email: 'sales@apexcomponents.in' };
  const COOL = { company: 'CoolTech Spares', gst: '27AAECC5678K1Z2', email: 'support@cooltechspares.in' };
  const NOVA = { company: 'Nova Electro Parts', gst: '27AAGCN9012M1Z8', email: 'info@novaelectro.in' };
  let listings = [
    { part: 'TV001', name: 'Compressor', category: 'Electronics', model: 'Samsung Smart TV', grade: 'A', qty: 25, status: 'Active', ...APEX },
    { part: 'AC001', name: 'LG Split AC', category: 'HVAC', model: 'Whirlpool (+3)', grade: 'B', qty: 12, status: 'Inactive', ...COOL },
    { part: 'RF001', name: 'Defrost Heater', category: 'Refrigeration', model: 'LG GL-T292', grade: 'A', qty: 40, status: 'Active', ...COOL },
    { part: 'WM001', name: 'Drum Bearing', category: 'Laundry', model: 'IFB Senator Aqua', grade: 'B', qty: 18, status: 'Active', ...NOVA },
    { part: 'TV002', name: 'Display Panel', category: 'Electronics', model: 'Sony Bravia 43', grade: 'A', qty: 6, status: 'Active', ...APEX },
    { part: 'AC002', name: 'Fan Motor', category: 'HVAC', model: 'Voltas 1.5 Ton (+2)', grade: 'C', qty: 30, status: 'Active', ...COOL },
    { part: 'MW001', name: 'Magnetron', category: 'Kitchen', model: 'Samsung MC28', grade: 'B', qty: 9, status: 'Inactive', ...NOVA },
    { part: 'RF002', name: 'Door Gasket', category: 'Refrigeration', model: 'Whirlpool 265 L', grade: 'C', qty: 52, status: 'Active', ...NOVA },
    { part: 'WM002', name: 'Inverter Board', category: 'Laundry', model: 'LG FHM1207', grade: 'A', qty: 14, status: 'Active', ...APEX },
    { part: 'TV003', name: 'Remote Control', category: 'Electronics', model: 'LG OLED55', grade: 'B', qty: 75, status: 'Inactive', ...APEX },
    { part: 'AC003', name: 'PCB Board', category: 'HVAC', model: 'Daikin FTKM50', grade: 'A', qty: 3, status: 'Active', ...COOL }
  ];
  const view = { q: '', category: '', status: '', grade: '', tableQ: '', page: 1 };

  /* ---------- Toast ---------- */
  function toast(msg, ok) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (ok ? ' success' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
  }

  /* ---------- Filtering, table and pagination ---------- */
  function filtered() {
    const q = view.q.toLowerCase(), t = view.tableQ.toLowerCase();
    return listings.filter(l => {
      const main = [l.part, l.name, l.model].join(' ').toLowerCase();
      const all = [l.part, l.name, l.category, l.model, l.grade, l.status, l.company, l.gst, l.email].join(' ').toLowerCase();
      return (!q || main.includes(q)) &&
        (!view.category || l.category === view.category) &&
        (!view.status || l.status === view.status) &&
        (!view.grade || l.grade === view.grade) &&
        (!t || all.includes(t));
    });
  }

  function rowHtml(l) {
    return `<tr>
      <td>${esc(l.part)}</td><td>${esc(l.name)}</td><td>${esc(l.category)}</td><td>${esc(l.model)}</td>
      <td><span class="grade grade-${esc(l.grade)}" aria-label="Grade ${esc(l.grade)}">${esc(l.grade)}</span></td>
      <td>${l.qty}</td>
      <td><span class="pill pill-${l.status.toLowerCase()}">${esc(l.status)}</span></td>
      <td><div class="row-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-action="view" data-part="${esc(l.part)}" aria-label="View ${esc(l.part)}">View</button>
        <button type="button" class="btn btn-primary btn-sm" data-action="edit" data-part="${esc(l.part)}" aria-label="Edit ${esc(l.part)}">Edit</button>
      </div></td></tr>`;
  }

  function render() {
    const rows = filtered();
    const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    view.page = Math.min(Math.max(1, view.page), pages);
    const start = (view.page - 1) * PAGE_SIZE;
    const slice = rows.slice(start, start + PAGE_SIZE);

    $('#listingsBody').innerHTML = slice.length
      ? slice.map(rowHtml).join('')
      : '<tr><td colspan="8" class="empty">No listings match your search. Try changing or resetting the filters.</td></tr>';
    $('#resultCount').textContent = rows.length
      ? `Showing ${start + 1}-${start + slice.length} of ${rows.length} listings` : '0 listings found';

    let btns = `<button type="button" class="page-btn" data-page="prev" aria-label="Previous page" ${view.page === 1 ? 'disabled' : ''}>&lt;</button>`;
    for (let i = 1; i <= pages; i++) {
      btns += `<button type="button" class="page-btn${i === view.page ? ' active' : ''}" data-page="${i}" aria-label="Page ${i}" ${i === view.page ? 'aria-current="page"' : ''}>${i}</button>`;
    }
    btns += `<button type="button" class="page-btn" data-page="next" aria-label="Next page" ${view.page === pages ? 'disabled' : ''}>&gt;</button>`;
    $('#pagerButtons').innerHTML = btns;
  }

  /* ---------- Modals ---------- */
  function openModal(id) {
    const m = document.getElementById(id);
    lastFocus = document.activeElement;
    m.hidden = false;
    const first = $('input:not([type=hidden]):not([readonly]),select,textarea,.btn-primary', m);
    if (first) first.focus();
  }
  function closeModal(m) {
    m.hidden = true;
    const f = $('form', m);
    if (f) resetForm(f);
    if (m.id === 'listingModal') editingPart = null;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  function openListing(part) {
    const f = $('#listingForm');
    resetForm(f);
    editingPart = part || null;
    const rec = part ? listings.find(l => l.part === part) : null;
    $('#listingTitle').textContent = rec ? 'Edit Listing' : 'Create New Listing';
    $('#listingSubmit').textContent = rec ? 'Save Changes' : 'Publish Listing';
    $('#fPart').readOnly = !!rec;
    if (rec) {
      const e = f.elements;
      e.fPart.value = rec.part; e.fName.value = rec.name; e.fCategory.value = rec.category;
      e.fGrade.value = rec.grade; e.fModel.value = rec.model; e.fQty.value = rec.qty;
      e.fCompany.value = rec.company; e.fGst.value = rec.gst; e.fEmail.value = rec.email;
      $$('[name="listingStatus"]', f).forEach(r => { r.checked = r.value === rec.status; });
    }
    openModal('listingModal');
  }

  function openView(part) {
    const l = listings.find(x => x.part === part);
    const rows = [['Part no', l.part], ['Part Name', l.name], ['Category', l.category], ['Appliance Model', l.model],
      ['Grade', l.grade], ['Quantity', l.qty], ['Status', l.status], ['Seller', l.company], ['GSTIN', l.gst], ['Email', l.email]];
    $('#viewDetails').innerHTML = rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('');
    $('#viewEditBtn').dataset.part = l.part;
    openModal('viewModal');
  }

  /* ---------- Global click / keyboard handling ---------- */
  document.addEventListener('click', e => {
    const act = e.target.closest('[data-action]');
    if (act) { act.dataset.action === 'view' ? openView(act.dataset.part) : openListing(act.dataset.part); return; }
    const pg = e.target.closest('[data-page]');
    if (pg) {
      const v = pg.dataset.page;
      view.page = v === 'prev' ? view.page - 1 : v === 'next' ? view.page + 1 : Number(v);
      render(); return;
    }
    if (e.target.closest('[data-close]')) closeModal(e.target.closest('.modal'));
    else if (e.target.classList.contains('modal')) closeModal(e.target);
  });
  $('#btnCreateListing').addEventListener('click', () => openListing());
  $('#viewEditBtn').addEventListener('click', e => {
    const part = e.currentTarget.dataset.part;
    const m = $('#viewModal'); m.hidden = true;
    openListing(part);
  });
  document.addEventListener('keydown', e => {
    const m = $('.modal:not([hidden])');
    if (!m) return;
    if (e.key === 'Escape') { closeModal(m); return; }
    if (e.key === 'Tab') { // keep focus inside the open modal
      const f = $$('a[href],button:not([disabled]),input:not([type=hidden]):not([disabled]),select,textarea', m).filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Sidebar, navigation, logout ---------- */
  const sidebar = $('#sidebar'), toggle = $('#menuToggle');
  function closeSidebar() { sidebar.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(sidebar.classList.toggle('open'))));
  $$('.nav-link[data-nav]').forEach(link => link.addEventListener('click', e => {
    if (link.getAttribute('href') !== '#') return; // real page link (Dashboard)
   // e.preventDefault();
    if (link.dataset.nav !== 'Listings') toast(link.dataset.nav + ' module opens here (not part of this screen).');
    closeSidebar();
  }));
  $('#crumbListings').addEventListener('click', e => { e.preventDefault(); $('#btnReset').click(); });
  $('#logoutLink').addEventListener('click', e => {
    e.preventDefault();
    if (confirm('Are you sure you want to log out?')) toast('You have been logged out.', true);
  });
  $$('.app-footer a').forEach(a => a.addEventListener('click', e => e.preventDefault()));

  /* ---------- Validation engine ---------- */
  const TYPES = { // each returns true or an error message
    query: v => /^[A-Za-z0-9 .,\-\/&()+@_]+$/.test(v) || 'Use letters, numbers and basic punctuation only.',
    name: v => /^[A-Za-z0-9][A-Za-z0-9 .,&()+\/'\-]*$/.test(v) || 'Use letters, numbers and basic punctuation only.',
    partno: v => /^[A-Z]{2,4}\d{3,4}$/.test(v.toUpperCase()) || 'Format: 2-4 letters + 3-4 digits, e.g. TV004.',
    numeric: v => /^\d+$/.test(v) || 'Enter digits only (whole number).',
    email: v => /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v) || 'Enter a valid email address.',
    gst: v => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v.toUpperCase()) || 'Enter a valid 15-character GSTIN.'
  };

  function requiredMsg(el) {
    if (el.tagName === 'SELECT') return 'Please select an option.';
    if (el.type === 'checkbox') return 'You must confirm to continue.';
    if (el.type === 'radio') return 'Please choose one option.';
    return 'This field is required.';
  }
  function isEmpty(el) {
    if (el.type === 'file') return !el.files.length;
    if (el.type === 'radio' || el.type === 'checkbox') return false;
    return !(el.value || '').trim();
  }

  function check(el) { // returns an error message or ''
    const type = el.dataset.type;
    let v = (el.value || '').trim();
    if (el.type === 'radio') v = $$(`[name="${el.name}"]`, el.form).some(r => r.checked) ? 'x' : '';
    else if (el.type === 'checkbox') v = el.checked ? 'x' : '';
    else if (el.type === 'file') v = el.files.length ? 'x' : '';
    if (!v) return el.required ? requiredMsg(el) : '';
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
    if (el.id === 'fPart' && !editingPart && listings.some(l => l.part === v.toUpperCase())) return 'This part number already exists.';
    return '';
  }

  function setState(el, msg, neutral) {
    const field = el.closest('.field');
    $$('.is-valid,.is-invalid', field).forEach(x => x.classList.remove('is-valid', 'is-invalid'));
    field.querySelector('.error').textContent = msg || '';
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (neutral) return; // empty optional field: no green state
    const cls = msg ? 'is-invalid' : 'is-valid';
    const targets = (el.type === 'radio' || el.type === 'checkbox') ? [field.querySelector('.inline,.check') || field] : [el];
    targets.forEach(x => x.classList.add(cls));
  }

  function validate(el) {
    const msg = check(el);
    setState(el, msg, !msg && isEmpty(el));
    return !msg;
  }

  function resetForm(form) {
    form.reset();
    $$('.is-valid,.is-invalid', form).forEach(x => x.classList.remove('is-valid', 'is-invalid'));
    $$('.error', form).forEach(x => x.textContent = '');
    $$('[aria-invalid]', form).forEach(x => x.removeAttribute('aria-invalid'));
  }

  /* ---------- Form handlers ---------- */
  const handlers = {
    filterForm(f) { // Search button
      view.q = f.elements.mainSearch.value.trim();
      view.category = f.elements.filterCategory.value;
      view.status = f.elements.filterStatus.value;
      view.grade = f.elements.filterGrade.value;
      view.page = 1;
      render();
    },
    tableSearchForm() { /* live filtering handled on input; Enter does nothing extra */ },
    listingForm(f) {
      const e = f.elements;
      const rec = {
        part: e.fPart.value.trim().toUpperCase(), name: e.fName.value.trim(), category: e.fCategory.value,
        model: e.fModel.value.trim(), grade: e.fGrade.value, qty: Number(e.fQty.value),
        status: $('[name="listingStatus"]:checked', f).value,
        company: e.fCompany.value.trim(), gst: e.fGst.value.trim().toUpperCase(), email: e.fEmail.value.trim().toLowerCase()
      };
      if (editingPart) {
        listings = listings.map(l => l.part === editingPart ? rec : l);
        toast(`Listing ${rec.part} updated successfully.`, true);
      } else {
        listings.unshift(rec); view.page = 1;
        toast(`Listing ${rec.part} created successfully.`, true);
      }
      render();
    }
  };

  $$('form[data-validate]').forEach(form => {
    const fields = $$('input:not([type=hidden]),select,textarea', form);
    fields.forEach(el => {
      const evt = (el.tagName === 'SELECT' || ['checkbox', 'radio', 'file'].includes(el.type)) ? 'change' : 'input';
      el.addEventListener(evt, () => validate(el)); // real time
      el.addEventListener('blur', () => validate(el));
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const invalid = fields.filter(el => !validate(el));
      if (invalid.length) { invalid[0].focus(); return; } // block + focus first invalid field
      handlers[form.id](form);
      if (form.closest('.modal')) closeModal(form.closest('.modal'));
    });
  });

  /* ---------- Table search (live) and Reset ---------- */
  $('#tableSearch').addEventListener('input', e => {
    if (!check(e.target)) { view.tableQ = e.target.value.trim(); view.page = 1; render(); }
  });
  $('#btnReset').addEventListener('click', () => {
    resetForm($('#filterForm')); resetForm($('#tableSearchForm'));
    Object.assign(view, { q: '', category: '', status: '', grade: '', tableQ: '', page: 1 });
    render(); toast('Filters reset.');
  });

  /* ---------- Init ---------- */
  render();
})();


