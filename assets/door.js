/* First-party memory for the Software / Services door. Navigation stays a plain link. */
(function () {
  var KEY = 'srvuz_side';
  function save(value) {
    if (value !== 'software' && value !== 'services') return;
    try { localStorage.setItem(KEY, value); } catch (e) { /* private mode */ }
    var secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = KEY + '=' + value + '; Path=/; Max-Age=31536000; SameSite=Lax' + secure;
  }
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('[data-door-choice]') : null;
    if (!link) return;
    save(link.getAttribute('data-door-choice'));
  });
})();
