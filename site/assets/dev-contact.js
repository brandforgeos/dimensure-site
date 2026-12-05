/* Developer contact page: pre-fills the form from the button that was pressed and sends it to the site's enquiry handler. */
(function () {
  'use strict';
  var f = document.getElementById('dev-enquiry');
  if (!f) return;
  var q = new URLSearchParams(location.search);
  var st = document.getElementById('dev-status'), b = f.querySelector('button[type=submit]');
  if (q.get('type') === 'trial') { var t = f.querySelector('input[name=want][value="A Trial Check"]'); if (t) t.checked = true; }
  var svc = (q.get('svc') || '').replace(/[^a-z-]/g, '');
  if (svc) { var o = f.querySelector('#service option[data-k="' + svc + '"]'); if (o) o.selected = true; }
  var code = (q.get('r') || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
  var test = !/(^|\.)dimensure\.co\.uk$/.test(location.hostname) || location.hostname.indexOf('app-test') === 0;
  document.getElementById('dev-page').value = 'developers-contact' + (code ? ' (tracked link ' + code + ')' : '') + (test ? ' [TEST]' : '');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var fd = new FormData(f), want = fd.get('want') || 'A call', note = (fd.get('message') || '').toString().trim();
    fd.set('message', 'Wants: ' + want + (note ? '\n\n' + note : ''));
    fd.delete('want');
    b.disabled = true; b.textContent = 'Sending...'; st.hidden = true;
    fetch(f.action, { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) throw new Error('send');
        try { if (window.DimDevTrack && window.DimDevTrack.enquiry) window.DimDevTrack.enquiry(); } catch (x) {}
        f.reset(); st.hidden = false; st.textContent = 'Thanks, we have your details and will be in touch the same working day.';
      })
      .catch(function () { st.hidden = false; st.textContent = 'That did not send. Please email info@dimensure.co.uk instead.'; })
      .finally(function () { b.disabled = false; b.textContent = 'Send'; });
  });
})();
