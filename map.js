document.addEventListener('DOMContentLoaded', () => {
  // init map center
  const butuanCoords = [8.949, 125.543];
  const map = L.map('map').setView(butuanCoords, 13);

  // Base layer
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  // markers (the colored circles, red, green, orange, etc.)
  const markersData = [
    { lat: 8.953, lng: 125.543, type: 'safe', label: 'Clean Water Source' },
    { lat: 8.947, lng: 125.546, type: 'medium', label: 'Moderate Contamination' },
    { lat: 8.955, lng: 125.551, type: 'high', label: 'High Contamination Risk' },
    { lat: 8.941, lng: 125.536, type: 'flood', label: 'Flooded Area' }
  ];

  const markerLayers = [];

  markersData.forEach(item => {
    const color =
      item.type === 'safe' ? '#4dff88' :
      item.type === 'medium' ? '#ffb84d' :
      item.type === 'high' ? '#ff4d4d' : '#3a7bd5';

    const circle = L.circleMarker([item.lat, item.lng], {
      color,
      fillColor: color,
      fillOpacity: 0.8,
      radius: 9
    })
    .bindPopup(`<b>${item.label}</b>`)
    .on('mouseover', () => showRiskOverview(item.type))
    .on('mouseout', () => hideRiskOverview());

    circle.addTo(map);
    markerLayers.push(circle);
  });

  // default heatmap in butuan center
  let heatLayer = null;
  if (typeof L.heatLayer === 'function') {
    const heatPoints = [
      [8.952, 125.550, 0.9],
      [8.951, 125.549, 0.8],
      [8.950, 125.551, 0.7],
      [8.949, 125.548, 0.6]
    ];
    // default neutral gradient near agusan river
    heatLayer = L.heatLayer(heatPoints, { radius: 45, blur: 40, maxZoom: 17 });
    heatLayer.addTo(map);
  }

  // Flood Warning default in agusan river
  const floodWarningLatLng = [8.940, 125.533];
  setTimeout(() => {
    const popup = L.popup({ autoClose: false, closeOnClick: false, className: 'flood-warning-popup' })
      .setLatLng(floodWarningLatLng)
      .setContent(`
        <div style="font-weight:700; color:#b30000;">⚠️ Flood Warning!</div>
        <div style="margin-top:6px;">High water near Agusan River. Avoid low-lying areas.</div>
        <div style="margin-top:8px;">
          <button id="dismissFlood" style="padding:6px 8px; border-radius:6px; border:none; background:#fff; color:#b30000; cursor:pointer;">Dismiss</button>
        </div>
      `)
      .openOn(map);

    document.addEventListener('click', function handler(e) {
      if (e.target && e.target.id === 'dismissFlood') {
        map.closePopup(popup);
        document.removeEventListener('click', handler);
      }
    });
  }, 800);

  // buttons
  const btnSafe = document.getElementById('btnSafe');
  const btnContam = document.getElementById('btnContam');
  const btnFlood = document.getElementById('btnFlood');
  const btnReset = document.getElementById('btnReset');

  btnSafe.addEventListener('click', () => {
    showZoneHeatmap('safe');
    updateInfoSummary('safe');
  });

  btnContam.addEventListener('click', () => {
    showZoneHeatmap('medium');
    updateInfoSummary('medium');
  });

  btnFlood.addEventListener('click', () => {
    showZoneHeatmap('high');
    updateInfoSummary('high');
  });

  btnReset.addEventListener('click', () => {
    resetMap();
    updateInfoSummary('safe');
  });

  // show heatmap to zone type, gradient colored ---
  function showZoneHeatmap(level) {
    if (typeof L.heatLayer !== 'function') return;

    // remove heatmaps depending on button
    if (heatLayer) {
      try { map.removeLayer(heatLayer); } catch (e) { /* ignore if already removed */ }
      heatLayer = null;
    }

    let heatPoints, gradient, center, zoom;
    if (level === 'safe') {
      // green tint for safe
      heatPoints = [
        [8.954, 125.542, 0.6],
        [8.956, 125.544, 0.55],
        [8.958, 125.540, 0.5],
        [8.953, 125.539, 0.45],
        [8.951, 125.541, 0.4],
      ];
      gradient = { 0.2: '#e6fff0', 0.4: '#bfffd6', 0.6: '#7fffb3', 0.8: '#4dff88', 1.0: '#2bb673' };
      center = [8.9545, 125.5425];
      zoom = 14;
      // smooth visual
      heatLayer = L.heatLayer(heatPoints, { radius: 70, blur: 20, maxZoom: 17, gradient });
    } else if (level === 'medium') {
      // when contaminated
      heatPoints = [
        [8.948, 125.547, 0.75],
        [8.946, 125.549, 0.7],
        [8.947, 125.550, 0.8],
        [8.949, 125.552, 0.65],
        [8.945, 125.546, 0.6],
      ];
      gradient = { 0.2: '#fff3e6', 0.4: '#ffd9b3', 0.6: '#ffb84d', 0.8: '#ff704d', 1.0: '#ff3333' };
      center = [8.9475, 125.548];
      zoom = 14;
      heatLayer = L.heatLayer(heatPoints, { radius: 75, blur: 50, maxZoom: 17, gradient });
    } else { //
      // purple for flood (initial when opening)
      heatPoints = [
        [8.940, 125.535, 1.0],
        [8.941, 125.534, 0.95],
        [8.939, 125.537, 0.9],
        [8.938, 125.538, 0.85],
        [8.937, 125.533, 0.8],
      ];
      gradient = { 0.2: '#ffe6e6', 0.4: '#ffb3b3', 0.6: '#ff8080', 0.8: '#ff3333', 1.0: '#990000' };
      center = [8.9405, 125.535];
      zoom = 13.5;
      heatLayer = L.heatLayer(heatPoints, { radius: 80, blur: 60, maxZoom: 17, gradient });
    }

    //fly to center
    heatLayer.addTo(map);
    map.flyTo(center, zoom, { duration: 0.9 });
  }

  // resetview button
  function resetMap() {
    map.setView(butuanCoords, 13);
    // readd a default neutral heatmap??
    if (typeof L.heatLayer === 'function') {
      const defaultPoints = [
        [8.952, 125.550, 0.6],
        [8.951, 125.549, 0.55],
        [8.950, 125.551, 0.5],
        [8.949, 125.548, 0.45]
      ];
      if (heatLayer) {
        try { map.removeLayer(heatLayer); } catch (e) {}
      }
      heatLayer = L.heatLayer(defaultPoints, { radius: 45, blur: 40, maxZoom: 17 });
      heatLayer.addTo(map);
    }
  }

  //risk overview
  const infoSummary = document.getElementById('infoSummary');

  function showRiskOverview(level) {
    updateInfoSummary(level);
    infoSummary.style.display = 'block';
  }

  function hideRiskOverview() {
    infoSummary.style.display = 'none';
  }

  //Info Panel, Health Risks
  function updateInfoSummary(level) {
    const content =
      level === 'safe' ? `
        <h4>Risk Overview</h4>
        <div><b>Human Cases:</b> 2 (low)</div>
        <div><b>Rat Activity:</b> Mild</div>
        <div><b>Mosquito Reports:</b> Low</div>
        <div><b>Water Quality:</b> Excellent</div>
      ` : level === 'medium' ? `
        <h4>Risk Overview</h4>
        <div><b>Human Cases:</b> 8 (moderate)</div>
        <div><b>Rat Activity:</b> Increasing</div>
        <div><b>Mosquito Reports:</b> Moderate</div>
        <div><b>Water Quality:</b> Fair</div>
      ` : `
        <h4>Risk Overview</h4>
        <div><b>Human Cases:</b> 22 (severe)</div>
        <div><b>Rat Activity:</b> Heavy</div>
        <div><b>Mosquito Reports:</b> High</div>
        <div><b>Water Quality:</b> Poor</div>
      `;
    infoSummary.innerHTML = content;
  }

  //Info or I button
  const infoBtn = document.getElementById('infoBtn');
  const infoPanel = document.getElementById('infoPanel');
  const closeInfo = document.getElementById('closeInfo');

  if (infoBtn && infoPanel && closeInfo) {
    infoBtn.addEventListener('click', () => infoPanel.classList.add('open'));
    closeInfo.addEventListener('click', () => infoPanel.classList.remove('open'));
  }

  //render stability
  setTimeout(() => map.invalidateSize(), 400);
});
