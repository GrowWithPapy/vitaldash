  <script>
  function renderCompactAffiliates(rowId, items, buildUrl) {
    var row = document.getElementById(rowId);
    if (!row || !items || !items.length) return;
    row.innerHTML = items.map(function (item) {
      var url = buildUrl(item.query);
      var title = String(item.title || '').replace(/</g, '');
      var note = String(item.desc || '').replace(/</g, '');
      return '<a href="' + url + '" target="_blank" rel="sponsored noopener" data-product="' + title + '" class="group flex items-start gap-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2 hover:border-brand-400 hover:shadow-sm transition-colors">' +
        '<img src="' + item.image + '" alt="" width="56" height="56" loading="lazy" class="w-12 h-12 lg:w-14 lg:h-14 rounded-lg object-cover flex-shrink-0 bg-slate-100 dark:bg-slate-800" />' +
        '<span class="min-w-0">' +
          '<span class="block text-xs lg:text-sm font-semibold leading-tight group-hover:text-brand-600 dark:group-hover:text-brand-400">' + title + '</span>' +
          '<span class="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-1">' + note + '</span>' +
          '<span class="block text-[10px] text-brand-600 dark:text-brand-400 mt-1">Check on Amazon</span>' +
        '</span>' +
      '</a>';
    }).join('');
  }
  </script>
