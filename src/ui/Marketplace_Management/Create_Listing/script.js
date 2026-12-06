/* REVIVE - Create New Listing: behavior & validation */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var form = $('listingForm');
  var alertBox = $('formAlert');

  /* ---------- Validation rules: return '' when valid, else message ---------- */
  var rules = {
    partName: function (v) {
      if (!v) return 'Part name is required.';
      if (v.length < 3) return 'Part name must be at least 3 characters.';
      if (v.length > 60) return 'Part name cannot exceed 60 characters.';
      if (!/^[A-Za-z0-9][A-Za-z0-9 \-\.\/()]*$/.test(v)) return 'Use letters, numbers, spaces and - . / ( ) only.';
      return '';
    },
    partNumber: function (v) {
      if (!v) return 'Part number is required.';
      if (v.length < 4 || v.length > 20) return 'Part number must be 4 to 20 characters.';
      if (!/^[A-Za-z0-9\-]+$/.test(v)) return 'Use letters, numbers and hyphens only (no spaces).';
      return '';
    },
    category: function (v) { return v ? '' : 'Please select a category.'; },
    sourceProduct: function (v) {
      if (!v) return 'Source product is required.';
      if (v.length < 2) return 'Enter at least 2 characters to search a model.';
      return '';
    },
    recoveryBatch: function (v) {
      if (!v) return ''; // optional
      return /^[A-Za-z0-9\-]{4,15}$/.test(v) ? '' : 'Batch number must be 4 to 15 letters, numbers or hyphens.';
    },
    warranty: function () { return ''; },   // optional dropdown, fixed options
    validity: function () { return ''; },   // optional dropdown, fixed options
    remarks: function (v) {
      if (v.length > 250) return 'Remarks cannot exceed 250 characters.';
      if (/<[^>]*>/.test(v)) return 'HTML tags are not allowed in remarks.';
      return '';
    },
    quantity: function (v) {
      if (!v) return 'Available quantity is required.';
      if (!/^\d+$/.test(v)) return 'Enter digits only (whole number).';
      var n = Number(v);
      if (n < 1) return 'Quantity must be at least 1.';
      if (n > 100000) return 'Quantity cannot exceed 1,00,000.';
      return '';
    },
    price: function (v) {
      if (!v) return 'Selling price is required.';
      if (!/^\d+(\.\d{1,2})?$/.test(v)) return 'Enter a valid amount (up to 2 decimals, numbers only).';
      var n = Number(v);
      if (n <= 0) return 'Price must be greater than 0.';
      if (n > 10000000) return 'Price cannot exceed ₹1,00,00,000.';
      return '';
    },
    moq: function (v) {
      if (!v) return ''; // optional
      if (!/^\d+$/.test(v)) return 'Enter digits only (whole number).';
      var n = Number(v), qty = Number($('quantity').value.trim());
      if (n < 1) return 'MOQ must be at least 1.';
      if (qty && n > qty) return 'MOQ cannot be more than available quantity.';
      return '';
    }
  };

  /* ---------- UI helpers ---------- */
  function setState(el, msg) {
    var err = $(el.id + '-err');
    var filled = el.value.trim() !== '';
    el.classList.toggle('is-invalid', !!msg);
    el.classList.toggle('is-valid', !msg && filled);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) err.textContent = msg;
  }
  function validateField(el) {
    var rule = rules[el.id];
    if (!rule) return true;
    var msg = rule(el.value.trim());
    setState(el, msg);
    return !msg;
  }
  function fields() { return Array.prototype.slice.call(form.querySelectorAll('input, select, textarea')); }
  function showAlert(type, text) {
    alertBox.className = 'alert ' + type;
    alertBox.textContent = text;
    alertBox.hidden = false;
    alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function expandCardOf(el) {
    var card = el.closest('.card');
    if (card && card.classList.contains('collapsed')) toggleCard(card);
  }

  /* ---------- Real-time validation ---------- */
  fields().forEach(function (el) {
    el.addEventListener('blur', function () { validateField(el); });
    el.addEventListener('input', function () {
      // keep numeric-only fields clean as the user types
      if (el.id === 'quantity' || el.id === 'moq') el.value = el.value.replace(/\D/g, '');
      if (el.id === 'price') el.value = el.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
      if (el.id === 'remarks') $('remarks-count').textContent = el.value.length + ' / 250';
      validateField(el);
      // MOQ depends on quantity
      if (el.id === 'quantity' && $('moq').value) validateField($('moq'));
    });
    el.addEventListener('change', function () { validateField(el); });
  });

  /* ---------- Submit (Publish) ---------- */
  function validateAll(list) {
    var first = null;
    list.forEach(function (el) {
      if (!validateField(el) && !first) first = el;
    });
    return first;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = validateAll(fields());
    if (first) {
      expandCardOf(first);
      first.focus();
      showAlert('error', 'Please fix the highlighted fields before publishing.');
      return;
    }
    var btn = $('publishBtn');
    btn.disabled = true;
    // Simulated save
    setTimeout(function () {
      btn.disabled = false;
      showAlert('success', 'Listing "' + $('partName').value.trim() + '" (' + $('partNumber').value.trim().toUpperCase() + ') published successfully.');
    }, 400);
  });

  /* ---------- Unpublish: needs identifying fields only ---------- */
  $('unpublishBtn').addEventListener('click', function () {
    var first = validateAll([$('partName'), $('partNumber')]);
    if (first) {
      first.focus();
      showAlert('error', 'Enter the part name and part number of the listing to unpublish.');
      return;
    }
    if (window.confirm('Unpublish this listing? Buyers will no longer see it.')) {
      showAlert('info', 'Listing "' + $('partName').value.trim() + '" has been unpublished.');
    }
  });

  /* ---------- Collapsible cards ---------- */
  function toggleCard(card) {
    var btn = card.querySelector('.collapse-btn');
    var collapsed = card.classList.toggle('collapsed');
    btn.setAttribute('aria-expanded', String(!collapsed));
    btn.innerHTML = collapsed ? '+' : '&minus;';
  }
  Array.prototype.forEach.call(document.querySelectorAll('.collapse-btn'), function (btn) {
    btn.addEventListener('click', function () { toggleCard(btn.closest('.card')); });
  });

  /* ---------- Sidebar (mobile) ---------- */
  var sidebar = $('sidebar'), scrim = $('scrim'), menuBtn = $('menuToggle');
  function setMenu(open) {
    sidebar.classList.toggle('open', open);
    scrim.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  menuBtn.addEventListener('click', function () { setMenu(!sidebar.classList.contains('open')); });
  scrim.addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Navigation & misc buttons ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.nav-link'), function (link) {
    link.addEventListener('click', function (e) {
      //e.preventDefault();
      if (link.id === 'logoutLink') {
        if (window.confirm('Log out of the Marketplace Manager Portal?')) showAlert('info', 'You have been logged out (demo).');
        return;
      }
      if (!link.classList.contains('active')) showAlert('info', link.textContent + ' is not part of this demo screen.');
      setMenu(false);
    });
  });
  $('portalBtn').addEventListener('click', function () { showAlert('info', 'You are in the Marketplace Manager Portal.'); });
})();
