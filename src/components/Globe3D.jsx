import { useEffect, useRef, useState, useCallback } from 'react';
import Globe from 'react-globe.gl';
import { useModeStore } from '../store';

const RISK_HIGH = '#e11d48';
const RISK_MED  = '#f59e0b';
const RISK_SAFE = '#10b981';

// Static vendor nodes
const VENDORS = [
  { id: 'v1',  lat: 40.7128, lng: -74.0060,  name: 'New York Hub',     company: 'Hudson Trade Co',  risk: 'high',   score: 28, orders: 142 },
  { id: 'v2',  lat: 51.5074, lng: -0.1278,   name: 'London Supply Co', company: 'Atlas Freight',    risk: 'safe',   score: 91, orders: 88  },
  { id: 'v3',  lat: 22.5431, lng: 114.0579,  name: 'Shenzhen Ports',   company: 'Pearl River Mfg', risk: 'high',   score: 19, orders: 317 },
  { id: 'v4',  lat: 51.9244, lng: 4.4777,    name: 'Rotterdam Hub',    company: 'EuroShip BV',      risk: 'safe',   score: 88, orders: 204 },
  { id: 'v5',  lat: 35.6762, lng: 139.6503,  name: 'Tokyo Mfg',        company: 'Apex Electronics', risk: 'medium', score: 61, orders: 76  },
  { id: 'v6',  lat: 19.0760, lng: 72.8777,   name: 'Mumbai Textiles',  company: 'Indra Fabrics',    risk: 'high',   score: 34, orders: 98  },
  { id: 'v7',  lat: -33.868, lng: 151.2093,  name: 'Sydney Logistics', company: 'PacRim Cargo',     risk: 'safe',   score: 79, orders: 41  },
  { id: 'v8',  lat: 1.3521,  lng: 103.8198,  name: 'Singapore Port',   company: 'SeaLink Asia',     risk: 'safe',   score: 84, orders: 193 },
];

const TILE_FNS = {
  geographical: (x, y, l) => `https://tile.openstreetmap.org/${l}/${x}/${y}.png`,
  satellite:    (x, y, l) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${l}/${y}/${x}`,
  traffic:      (x, y, l) => `https://tile.openstreetmap.org/${l}/${x}/${y}.png`,
  disaster:     (x, y, l) => `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${l}/${y}/${x}`,
  war:          (x, y, l) => `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${l}/${y}/${x}`,
};

function nodeColor(risk) {
  if (risk === 'high') return RISK_HIGH;
  if (risk === 'medium') return RISK_MED;
  return RISK_SAFE;
}

export default function Globe3D({ onVendorClick }) {
  const globeRef = useRef();
  const prevModeRef = useRef(null);
  const { currentMode, liveData, searchQuery } = useModeStore();
  const [clickedInfo, setClickedInfo] = useState(null);
  const [altitude, setAltitude] = useState(2.0);
  const [dimensions, setDimensions] = useState({ w: window.innerWidth, h: window.innerHeight });

  useEffect(() => {
    const onResize = () => setDimensions({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (globeRef.current) {
      globeRef.current.pointOfView({ lat: 20, lng: 10, altitude: 2 }, 800);
    }
  }, []);

  // ─── INSTANT MODE SWITCH: clear tile cache immediately on mode change ───
  useEffect(() => {
    if (prevModeRef.current !== null && prevModeRef.current !== currentMode) {
      if (globeRef.current?.clearTileEngineCache) {
        globeRef.current.clearTileEngineCache();
      }
    }
    prevModeRef.current = currentMode;
  }, [currentMode]);

  // ─── Point radius: proportional to zoom altitude so dots shrink on zoom-in ───
  // altitude ~ 0.1 (very close) to 4+ (far out). At alt=2 we want radius 0.4.
  // radius = base * (altitude / 2) — shrinks as you zoom in.
  const dotRadius = useCallback((p) => {
    const base = p.size || 0.4;
    return Math.max(0.05, base * (altitude / 2));
  }, [altitude]);

  // ─── DATA SETS for each mode ───
  const pointsData = useCallback(() => {
    if (currentMode === 'disaster') {
      return (liveData.disasters || []).map((d, i) => ({
        id: `d${i}`, lat: d.lat, lng: d.lng, name: d.title, risk: 'high', size: 0.5
      }));
    }
    if (currentMode === 'war') {
      return (liveData.conflicts || []).map((c, i) => ({
        id: `c${i}`, lat: c.lat, lng: c.lng, name: c.title, risk: 'high', size: 0.6
      }));
    }
    if (currentMode === 'traffic') {
      return (liveData.traffic || []).map(t => ({
        id: t.id, lat: t.lat, lng: t.lng, name: `Flight ${t.id}`, risk: 'safe', size: 0.15
      }));
    }
    return VENDORS;
  }, [currentMode, liveData]);

  const arcsData = useCallback(() => {
    if (currentMode !== 'traffic') return [];
    const traffic = liveData.traffic || [];
    if (traffic.length < 2) return [];
    return traffic.slice(0, 25).map((t, i) => {
      const next = traffic[(i + 1) % traffic.length];
      return { id: `arc${i}`, startLat: t.lat, startLng: t.lng, endLat: next.lat, endLng: next.lng, color: ['#10b981', '#10b981'] };
    });
  }, [currentMode, liveData]);

  const ringsData = useCallback(() => {
    if (currentMode === 'disaster') {
      return (liveData.disasters || []).map((d, i) => ({
        id: `rd${i}`, lat: d.lat, lng: d.lng,
        maxR: 2.5, propagationSpeed: 3, repeatPeriod: 700,
        color: () => `rgba(225, 29, 72, ${0.7 - Math.random() * 0.3})`,
      }));
    }
    if (currentMode === 'war') {
      return (liveData.conflicts || []).map((c, i) => ({
        id: `rw${i}`, lat: c.lat, lng: c.lng,
        maxR: 4, propagationSpeed: 2, repeatPeriod: 1000,
        color: () => `rgba(239, 68, 68, ${0.6 - Math.random() * 0.3})`,
      }));
    }
    return [];
  }, [currentMode, liveData]);

  const labelText = useCallback((p) => {
    if (!searchQuery) return '';
    return p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ? p.name : '';
  }, [searchQuery]);

  // Globe-surface click → reverse geocode
  const handleGlobeClick = useCallback(async ({ lat, lng }) => {
    setClickedInfo({ lat, lng, name: 'Locating...', loading: true });
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const data = await res.json();
      const name = data.address?.city || data.address?.town || data.address?.village
        || data.address?.county || data.address?.state || data.display_name || 'Ocean / Unknown';
      setClickedInfo({ lat, lng, name, country: data.address?.country || '', loading: false });
    } catch {
      setClickedInfo({ lat, lng, name: 'Unknown location', country: '', loading: false });
    }
  }, []);

  const handlePointClick = useCallback((point) => {
    const vendor = VENDORS.find(v => v.id === point.id);
    if (vendor && onVendorClick) {
      onVendorClick(vendor);
    }
    setClickedInfo({ lat: point.lat, lng: point.lng, name: point.name, country: '', loading: false, isVendor: true, risk: point.risk, ...vendor });
  }, [onVendorClick]);

  const atmosphereColor = currentMode === 'war' ? '#7f0000'
    : currentMode === 'disaster' ? '#7c3aed' : '#1d4ed8';

  return (
    <div
      style={{ position: 'absolute', inset: 0, cursor: 'grab', userSelect: 'none' }}
      onMouseDown={e => e.currentTarget.style.cursor = 'grabbing'}
      onMouseUp={e => e.currentTarget.style.cursor = 'grab'}
    >
      <Globe
        ref={globeRef}
        width={dimensions.w}
        height={dimensions.h}

        globeImageUrl={null}
        backgroundImageUrl={null}
        backgroundColor="rgba(248,250,252,1)"
        globeTileEngineUrl={TILE_FNS[currentMode]}

        showAtmosphere={true}
        atmosphereColor={atmosphereColor}
        atmosphereAltitude={0.10}

        pointsData={pointsData()}
        pointColor={p => nodeColor(p.risk)}
        pointRadius={dotRadius}
        pointAltitude={0.005}
        pointLabel={p => `<div style="background:rgba(255,255,255,0.97);padding:6px 12px;border-radius:8px;font-size:12px;font-family:Inter,sans-serif;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,0.15);color:#0f172a">${p.name}</div>`}
        onPointClick={handlePointClick}

        arcsData={arcsData()}
        arcColor="color"
        arcAltitude={0.15}
        arcStroke={0.4}
        arcDashLength={0.4}
        arcDashGap={0.15}
        arcDashAnimateTime={1200}

        ringsData={ringsData()}
        ringColor="color"
        ringMaxRadius="maxR"
        ringPropagationSpeed="propagationSpeed"
        ringRepeatPeriod="repeatPeriod"

        labelsData={VENDORS}
        labelText={labelText}
        labelSize={1.2}
        labelDotRadius={0.25}
        labelColor={() => '#0f172a'}
        labelResolution={3}

        onGlobeClick={handleGlobeClick}
        onZoom={({ altitude: a }) => setAltitude(a)}
        enablePointerInteraction={true}
      />

      {/* Location/Vendor Popup */}
      {clickedInfo && (
        <div style={{
          position: 'absolute', bottom: '110px', right: '24px',
          background: 'rgba(255,255,255,0.98)', borderRadius: '16px', padding: '18px 22px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.14)', border: '1px solid rgba(0,0,0,0.06)',
          minWidth: '240px', fontFamily: 'Inter,sans-serif', zIndex: 100
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
            <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {clickedInfo.isVendor ? '📦 Vendor Node' : '📍 Location'}
            </p>
            <button onClick={() => setClickedInfo(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: '#94a3b8', padding: 0 }}>×</button>
          </div>
          <h4 style={{ fontSize: '17px', fontWeight: 700, color: '#0f172a', marginBottom: '3px' }}>
            {clickedInfo.loading ? '...' : clickedInfo.name}
          </h4>
          {clickedInfo.company && <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>{clickedInfo.company}</p>}
          {clickedInfo.country && <p style={{ fontSize: '12px', color: '#64748b' }}>🌍 {clickedInfo.country}</p>}
          <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px' }}>
            {clickedInfo.lat?.toFixed(4)}°, {clickedInfo.lng?.toFixed(4)}°
          </p>
          {clickedInfo.isVendor && (
            <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{
                fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px',
                background: clickedInfo.risk === 'high' ? '#fee2e2' : clickedInfo.risk === 'medium' ? '#fef3c7' : '#dcfce7',
                color: clickedInfo.risk === 'high' ? '#b91c1c' : clickedInfo.risk === 'medium' ? '#92400e' : '#15803d'
              }}>
                {clickedInfo.risk?.toUpperCase()} RISK
              </span>
              {clickedInfo.score && (
                <span style={{ fontSize: '11px', color: '#64748b' }}>Trust: <b>{clickedInfo.score}/100</b></span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
