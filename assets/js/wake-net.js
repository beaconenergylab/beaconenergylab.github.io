(() => {
  const root = document.querySelector('[data-wake-cases]');
  const dialog = document.querySelector('[data-wake-dialog]');
  if (dialog && typeof dialog.showModal === 'function') {
    let opener = null;
    const full = dialog.querySelector('[data-wake-full]');
    const caption = dialog.querySelector('[data-wake-dialog-caption]');
    document.querySelectorAll('[data-wake-enlarge]').forEach(link => link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      opener = link;
      full.src = link.href;
      full.alt = link.querySelector('img')?.alt || '';
      caption.textContent = link.dataset.caption || '';
      dialog.showModal();
    }));
    dialog.querySelector('[data-wake-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { full.removeAttribute('src'); opener?.focus(); });
  }
  if (!root) return;
  const data = JSON.parse(root.querySelector('[data-wake-data]').textContent);
  const byId = new Map(data.map(c => [c.id, c]));
  const select = root.querySelector('[data-wake-select]');
  const layoutImage = root.querySelector('[data-wake-layout]');
  const layoutLink = root.querySelector('[data-wake-layout-link]');
  const figureBase = new URL('.', layoutLink.href);
  const fallback = root.querySelector('[data-wake-map-fallback]');
  const mapNode = root.querySelector('#wake-case-map');
  const reset = root.querySelector('[data-wake-reset]');
  const format = (n, digits = 2) => Number(n).toLocaleString('en-US', {minimumFractionDigits: digits, maximumFractionDigits: digits});
  let map = null;
  let markers = new Map();
  let bounds = null;
  const update = id => {
    const c = byId.get(id);
    if (!c) return;
    select.value = id;
    const set = (key, value) => { root.querySelector('[data-wake-' + key + ']').textContent = value; };
    set('name', c.name + ' — ' + c.type);
    set('station', c.station);
    set('mw', format(c.mw, 0) + ' MW');
    set('cf', format(c.cf) + '%');
    set('aep', format(c.aep) + ' GWh');
    set('area', format(c.area) + ' km²');
    set('cable', format(c.cable) + ' km');
    set('aeb', (c.aeb < 0 ? '−' : '') + '$' + format(Math.abs(c.aeb)) + 'M/yr');
    const url = new URL(c.id + '.jpg', figureBase).href;
    layoutImage.src = url;
    layoutImage.removeAttribute('width');
    layoutImage.removeAttribute('height');
    layoutImage.alt = c.name + ' ' + c.type.toLowerCase() + ' optimized turbine layout, Figure ' + c.figure;
    layoutLink.href = url;
    layoutLink.dataset.caption = c.name + ' ' + c.type.toLowerCase() + ' — Figure ' + c.figure + '.';
    set('figure', 'Figure ' + c.figure + ' · WAKE-NET research paper. Click the layout to enlarge.');
    for (const [key, marker] of markers) {
      const active = key === id;
      marker.setStyle({weight:active ? 4 : 2, color:active ? '#0E2238' : '#ffffff', radius:active ? 10 : 7});
      if (active) marker.bringToFront();
    }
  };
  select.addEventListener('change', () => update(select.value));
  if (window.L && mapNode) {
    try {
      mapNode.hidden = false;
      map = L.map(mapNode, {minZoom: 2, maxZoom: 9, scrollWheelZoom: false, worldCopyJump: true});
      bounds = L.latLngBounds(data.map(c => [c.lat,c.lng]));
      map.fitBounds(bounds, {padding:[22,22],maxZoom:4});
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
      let loaded = false, failed = false;
      const revealFallback = () => {
        if (loaded || failed) return;
        failed = true;
        map.remove(); map = null; markers.clear();
        mapNode.hidden = true; fallback.hidden = false; reset.hidden = true;
      };
      tiles.once('tileload', () => { loaded = true; fallback.hidden = true; });
      const timeout = setTimeout(revealFallback, 5500);
      tiles.once('tileload', () => clearTimeout(timeout));
      for (const c of data) {
        const marker = L.circleMarker([c.lat,c.lng], {radius:7, color:'#fff',weight:2,fillColor:c.type === 'Offshore' ? '#127A70' : '#F2A93B',fillOpacity:1}).addTo(map);
        const label = c.name + ' — ' + c.type;
        marker.bindTooltip(label, {direction:'top',offset:[0,-6]});
        marker.on('click', () => update(c.id));
        const element = marker.getElement();
        if (element) {
          element.setAttribute('tabindex','0');
          element.setAttribute('role','button');
          element.setAttribute('aria-label', label);
          element.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); update(c.id); } });
        }
        markers.set(c.id,marker);
      }
      reset.hidden = false;
      reset.addEventListener('click', () => map?.fitBounds(bounds, {padding:[22,22],maxZoom:4}));
      fallback.hidden = true;
    } catch (error) {
      map?.remove(); map = null; markers.clear();
      mapNode.hidden = true; fallback.hidden = false; reset.hidden = true;
    }
  }
  update(select.value);
})();
