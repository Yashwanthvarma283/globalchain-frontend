import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Globe3D from '../components/Globe3D';
import { useModeStore } from '../store';

// ─── Mode config ────────────────────────────────────────────────────────────
const MODES = [
  { id: 'geographical', label: '🗺 Geo Base',       desc: 'Standard map view with vendor nodes' },
  { id: 'satellite',    label: '🛰 Satellite',       desc: 'High-res satellite imagery' },
  { id: 'traffic',      label: '✈ Traffic',          desc: 'Live aviation & shipping routes' },
  { id: 'disaster',     label: '⚠ Disasters',        desc: 'Real-time USGS seismic events' },
  { id: 'war',          label: '🚨 War & Conflicts',  desc: 'UN geopolitical conflict zones' },
];

// ─── Sample buyer data ──────────────────────────────────────────────────────
const MY_VENDORS = [
  { id: 'v1', name: 'New York Hub',     risk: 'high',   score: 28, category: 'Logistics',    spend: '$1.2M', orders: 142, country: 'USA'        },
  { id: 'v3', name: 'Shenzhen Ports',   risk: 'high',   score: 19, category: 'Manufacturing', spend: '$3.8M', orders: 317, country: 'China'      },
  { id: 'v5', name: 'Tokyo Mfg',        risk: 'medium', score: 61, category: 'Electronics',   spend: '$890K', orders: 76,  country: 'Japan'      },
  { id: 'v2', name: 'London Supply Co', risk: 'safe',   score: 91, category: 'Distribution',  spend: '$2.1M', orders: 88,  country: 'UK'         },
  { id: 'v4', name: 'Rotterdam Hub',    risk: 'safe',   score: 88, category: 'Logistics',    spend: '$1.6M', orders: 204, country: 'Netherlands' },
  { id: 'v8', name: 'Singapore Port',   risk: 'safe',   score: 84, category: 'Logistics',    spend: '$940K', orders: 193, country: 'Singapore'  },
];

const SHIPMENTS = [
  { id: 'SHP-4821', vendor: 'Shenzhen Ports',   status: 'At Risk',    eta: '2026-04-24', items: 320, value: '$48K'  },
  { id: 'SHP-4819', vendor: 'New York Hub',       status: 'Delayed',    eta: '2026-04-22', items: 88,  value: '$12K'  },
  { id: 'SHP-4815', vendor: 'Rotterdam Hub',      status: 'On Track',   eta: '2026-04-21', items: 210, value: '$31K'  },
  { id: 'SHP-4810', vendor: 'Tokyo Mfg',          status: 'In Transit', eta: '2026-04-26', items: 64,  value: '$19K'  },
  { id: 'SHP-4807', vendor: 'Singapore Port',     status: 'On Track',   eta: '2026-04-20', items: 192, value: '$27K'  },
  { id: 'SHP-4801', vendor: 'London Supply Co',   status: 'Delivered',  eta: '2026-04-19', items: 76,  value: '$9K'   },
];

const ALTERNATIVES = {
  'v1': [{ name: 'Chicago Freight Hub', score: 79, distance: '1,200km', cost: '+5%' }, { name: 'Miami Port Authority', score: 72, distance: '2,100km', cost: '+8%' }],
  'v3': [{ name: 'Singapore Port',   score: 84, distance: '2,500km', cost: '+12%' }, { name: 'Busan Logistics',    score: 77, distance: '1,800km', cost: '+9%'  }],
  'v5': [{ name: 'Seoul Mfg Complex', score: 80, distance: '1,200km', cost: '+6%' },  { name: 'Taipei Precision',   score: 74, distance: '2,000km', cost: '+3%'  }],
  'v6': [{ name: 'Dhaka Apparel',     score: 68, distance: '2,200km', cost: '-4%' },  { name: 'Bangkok Textiles',   score: 73, distance: '2,800km', cost: '+2%'  }],
};

const ALERTS = [
  { id: 1, type: 'critical', time: '09:14', msg: 'Shenzhen Port: Typhoon signal #8 — 4 containers diverted' },
  { id: 2, type: 'warning',  time: '08:52', msg: 'New York Hub: Labour strike — expected 72hr delay'         },
  { id: 3, type: 'warning',  time: '07:30', msg: 'Tokyo Mfg: M5.1 seismic event — facility on standby'      },
  { id: 4, type: 'info',     time: '06:15', msg: 'Rotterdam Hub: All lanes nominal — no issues'              },
  { id: 5, type: 'info',     time: '05:00', msg: 'Singapore Port: Berth capacity at 94% — minor queuing'     },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const riskBadge = (risk) => {
  const map = { high: ['#fee2e2', '#b91c1c'], medium: ['#fef3c7', '#92400e'], safe: ['#dcfce7', '#15803d'] };
  const [bg, col] = map[risk] || map.safe;
  return <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', background: bg, color: col }}>{risk?.toUpperCase()}</span>;
};

const statusColor = (s) => ({ 'At Risk': '#e11d48', 'Delayed': '#f59e0b', 'On Track': '#10b981', 'In Transit': '#3b82f6', 'Delivered': '#94a3b8' }[s] || '#94a3b8');

function ScoreBar({ score }) {
  const color = score < 40 ? '#e11d48' : score < 70 ? '#f59e0b' : '#10b981';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <div style={{ flex: 1, height: '4px', background: '#f1f5f9', borderRadius: '2px' }}>
        <div style={{ width: `${score}%`, height: '100%', background: color, borderRadius: '2px', transition: 'width 0.4s' }} />
      </div>
      <span style={{ fontSize: '12px', fontWeight: 700, color, width: '28px', textAlign: 'right' }}>{score}</span>
    </div>
  );
}

const SIDEBAR_TABS = [
  { id: 'supply-chain',   icon: '🔗', label: 'Supply Chain'    },
  { id: 'shipments',      icon: '📦', label: 'Shipments'        },
  { id: 'risk',           icon: '⚠️',  label: 'Risk Analysis'   },
  { id: 'alternatives',   icon: '🔄', label: 'Alternatives'     },
  { id: 'alerts',         icon: '🔔', label: 'Alerts'           },
];

export default function BuyerDashboard() {
  const navigate = useNavigate();
  const { currentMode, setMode, searchQuery, setSearchQuery, liveData, fetchLiveData } = useModeStore();
  const [activeTab, setActiveTab] = useState('supply-chain');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [showAlerts, setShowAlerts] = useState(true);

  useEffect(() => {
    fetchLiveData();
    const interval = setInterval(fetchLiveData, 60000);
    return () => clearInterval(interval);
  }, [fetchLiveData]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/login');
  };

  const handleVendorClick = (vendor) => {
    setSelectedVendor(vendor);
    setActiveTab('risk');
    setSidebarOpen(true);
  };

  const alertCount = ALERTS.filter(a => a.type === 'critical').length;

  // ─── Sidebar content ─────────────────────────────────────────────────────
  const renderTab = () => {
    switch (activeTab) {

      case 'supply-chain':
        return (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
              {[
                { label: 'Active Vendors',    value: MY_VENDORS.length,                                                        color: '#0f172a' },
                { label: 'High Risk',         value: MY_VENDORS.filter(v=>v.risk==='high').length,                             color: '#e11d48' },
                { label: 'Total Spend',       value: '$10.5M',                                                                 color: '#0f172a' },
                { label: 'Active Shipments',  value: SHIPMENTS.filter(s=>s.status!=='Delivered').length,                       color: '#3b82f6' },
              ].map((s, i) => (
                <div key={i} style={{ background: '#f8fafc', borderRadius: '10px', padding: '12px', border: '1px solid #e2e8f0' }}>
                  <p style={{ fontSize: '10px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>{s.label}</p>
                  <p style={{ fontSize: '22px', fontWeight: 700, color: s.color, letterSpacing: '-0.02em' }}>{s.value}</p>
                </div>
              ))}
            </div>
            <h4 style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>Your Vendors</h4>
            {MY_VENDORS.map(v => (
              <div key={v.id} onClick={() => { setSelectedVendor(v); setActiveTab('risk'); }}
                style={{ padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '8px', cursor: 'pointer', background: '#fff', transition: 'box-shadow 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 600, fontSize: '13px' }}>{v.name}</span>
                  {riskBadge(v.risk)}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>
                  <span>{v.category} · {v.country}</span><span>{v.spend} / yr</span>
                </div>
                <ScoreBar score={v.score} />
              </div>
            ))}
          </div>
        );

      case 'shipments':
        return (
          <div>
            {SHIPMENTS.map(s => (
              <div key={s.id} style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '8px', background: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 700, fontSize: '13px', fontFamily: 'monospace', color: '#0f172a' }}>{s.id}</span>
                  <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px',
                    background: `${statusColor(s.status)}15`, color: statusColor(s.status)
                  }}>{s.status}</span>
                </div>
                <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>📦 {s.vendor}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8' }}>
                  <span>ETA: {s.eta}</span>
                  <span>{s.items} units · {s.value}</span>
                </div>
              </div>
            ))}
          </div>
        );

      case 'risk':
        const vendor = selectedVendor || MY_VENDORS[0];
        const alts = ALTERNATIVES[vendor.id] || [];
        return (
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', overflowX: 'auto', paddingBottom: '4px' }}>
              {MY_VENDORS.map(v => (
                <button key={v.id} onClick={() => setSelectedVendor(v)} style={{
                  padding: '6px 12px', borderRadius: '20px', border: '1px solid #e2e8f0', cursor: 'pointer',
                  fontFamily: 'Inter, sans-serif', fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap',
                  background: selectedVendor?.id === v.id ? '#0f172a' : '#fff',
                  color: selectedVendor?.id === v.id ? '#fff' : '#64748b'
                }}>{v.name}</button>
              ))}
            </div>

            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '4px' }}>{vendor.name}</h3>
                  <p style={{ fontSize: '12px', color: '#64748b' }}>{vendor.category} · {vendor.country}</p>
                </div>
                {riskBadge(vendor.risk)}
              </div>
              <div style={{ marginBottom: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>
                  <span>Trust Score</span><span>{vendor.score}/100</span>
                </div>
                <ScoreBar score={vendor.score} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '12px' }}>
                {[
                  { label: 'Active Orders', value: vendor.orders },
                  { label: 'Annual Spend',  value: vendor.spend  },
                  { label: 'Reliability',   value: `${Math.round(vendor.score * 0.95)}%` },
                ].map((m, i) => (
                  <div key={i} style={{ background: '#f8fafc', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                    <p style={{ fontSize: '10px', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>{m.label}</p>
                    <p style={{ fontSize: '16px', fontWeight: 700 }}>{m.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {vendor.risk !== 'safe' && alts.length > 0 && (
              <div>
                <p style={{ fontSize: '11px', fontWeight: 700, color: '#e11d48', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>⚡ Suggested Alternatives</p>
                {alts.map((a, i) => (
                  <div key={i} style={{ background: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '12px', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600, fontSize: '13px' }}>{a.name}</span>
                      <span style={{ fontSize: '11px', color: a.cost.startsWith('-') ? '#10b981' : '#f59e0b', fontWeight: 700 }}>{a.cost}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', fontSize: '11px', color: '#64748b' }}>
                      <span>📍 {a.distance}</span>
                      <span>Trust: <b>{a.score}/100</b></span>
                    </div>
                    <div style={{ marginTop: '8px' }}>
                      <ScoreBar score={a.score} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'alternatives':
        const atRisk = MY_VENDORS.filter(v => v.risk !== 'safe');
        return (
          <div>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '14px' }}>
              Showing alternatives for <b>{atRisk.length}</b> at-risk vendors in your supply chain.
            </p>
            {atRisk.map(v => (
              <div key={v.id} style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 700, fontSize: '13px' }}>{v.name}</span>
                  {riskBadge(v.risk)}
                </div>
                {(ALTERNATIVES[v.id] || []).map((a, i) => (
                  <div key={i} style={{ background: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '12px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: '12px', marginBottom: '3px' }}>{a.name}</p>
                      <p style={{ fontSize: '11px', color: '#64748b' }}>{a.distance} · Trust {a.score}/100</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: '13px', fontWeight: 700, color: a.cost.startsWith('-') ? '#10b981' : '#f59e0b' }}>{a.cost}</p>
                      <button style={{ fontSize: '10px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', border: 'none', cursor: 'pointer', background: '#0f172a', color: '#fff', fontFamily: 'Inter, sans-serif', marginTop: '4px' }}>
                        Switch →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        );

      case 'alerts':
        return (
          <div>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '14px' }}>
              {['All', 'Critical', 'Warning', 'Info'].map(f => (
                <button key={f} style={{ padding: '5px 14px', borderRadius: '20px', border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: '11px', fontWeight: 600, fontFamily: 'Inter, sans-serif', background: '#fff', color: '#64748b' }}>{f}</button>
              ))}
            </div>
            {ALERTS.map(a => (
              <div key={a.id} style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '8px', background: '#fff',
                borderLeft: `3px solid ${a.type === 'critical' ? '#e11d48' : a.type === 'warning' ? '#f59e0b' : '#94a3b8'}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: a.type === 'critical' ? '#e11d48' : a.type === 'warning' ? '#f59e0b' : '#94a3b8' }}>
                    {a.type}
                  </span>
                  <span style={{ fontSize: '10px', color: '#94a3b8' }}>{a.time} UTC</span>
                </div>
                <p style={{ fontSize: '12px', color: '#0f172a', lineHeight: 1.5 }}>{a.msg}</p>
              </div>
            ))}
          </div>
        );

      default: return null;
    }
  };

  return (
    <div style={{ height: '100vh', width: '100vw', overflow: 'hidden', position: 'relative', background: '#f8fafc' }}>

      {/* ── Full-screen Globe ── */}
      <Globe3D onVendorClick={handleVendorClick} />

      {/* ── Top Header ── */}
      <header style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 50,
        padding: '12px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(14px)',
        borderBottom: '1px solid rgba(0,0,0,0.06)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontWeight: 800, fontSize: '17px', letterSpacing: '-0.03em' }}>GlobalChain</span>
          <span style={{ background: '#f1f5f9', padding: '3px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: 700, color: '#64748b', letterSpacing: '0.04em' }}>BUYER</span>
          <button onClick={() => setSidebarOpen(v => !v)} style={{ padding: '5px 12px', borderRadius: '20px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 600, fontFamily: 'Inter, sans-serif', color: '#64748b' }}>
            {sidebarOpen ? '← Hide Panel' : '→ Show Panel'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '13px' }}>🔍</span>
            <input
              type="text" placeholder="Search vendor..." value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '30px', paddingRight: '14px', paddingTop: '7px', paddingBottom: '7px', borderRadius: '30px', border: '1px solid #e2e8f0', background: '#fff', fontFamily: 'Inter, sans-serif', fontSize: '13px', outline: 'none', width: '200px', color: '#0f172a' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '30px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '12px', fontWeight: 700 }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: liveData.status === 'NOMINAL' ? '#10b981' : '#e11d48', display: 'inline-block' }} />
            {liveData.status || 'CONNECTING'}
          </div>
          {alertCount > 0 && (
            <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => { setActiveTab('alerts'); setSidebarOpen(true); }}>
              <span style={{ fontSize: '20px' }}>🔔</span>
              <span style={{ position: 'absolute', top: '-4px', right: '-4px', background: '#e11d48', color: '#fff', fontSize: '9px', fontWeight: 700, width: '14px', height: '14px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{alertCount}</span>
            </div>
          )}
          <button onClick={handleLogout} style={{ padding: '6px 16px', borderRadius: '30px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontSize: '12px', fontWeight: 600, fontFamily: 'Inter, sans-serif', color: '#0f172a' }}>Sign Out</button>
        </div>
      </header>

      {/* ── Mode description badge ── */}
      <div style={{ position: 'absolute', top: '60px', left: '50%', transform: 'translateX(-50%)', zIndex: 40, pointerEvents: 'none' }}>
        <motion.div key={currentMode} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
          style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)', borderRadius: '20px', padding: '5px 16px', fontSize: '12px', fontWeight: 600, color: '#0f172a', border: '1px solid rgba(0,0,0,0.06)' }}>
          {MODES.find(m => m.id === currentMode)?.label} — {MODES.find(m => m.id === currentMode)?.desc}
        </motion.div>
      </div>

      {/* ── RIGHT SIDEBAR ── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ x: 360 }} animate={{ x: 0 }} exit={{ x: 360 }} transition={{ type: 'spring', damping: 22, stiffness: 200 }}
            style={{
              position: 'absolute', top: '58px', right: 0, bottom: '80px', zIndex: 40,
              width: '340px', background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(16px)',
              borderLeft: '1px solid rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column',
              fontFamily: 'Inter, sans-serif'
            }}
          >
            {/* Tab nav */}
            <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', background: '#fff', overflow: 'hidden' }}>
              {SIDEBAR_TABS.map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} title={tab.label}
                  style={{ flex: 1, padding: '10px 4px', border: 'none', cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontSize: '17px',
                    background: activeTab === tab.id ? '#f8fafc' : '#fff',
                    borderBottom: activeTab === tab.id ? '2px solid #0f172a' : '2px solid transparent',
                    transition: 'all 0.15s'
                  }}
                  title={tab.label}
                >
                  {tab.icon}
                </button>
              ))}
            </div>

            {/* Tab label */}
            <div style={{ padding: '12px 16px 6px', borderBottom: '1px solid #f1f5f9', background: '#fff' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                {SIDEBAR_TABS.find(t => t.id === activeTab)?.label}
              </h3>
            </div>

            {/* Tab content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px' }}>
              <AnimatePresence mode="wait">
                <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>
                  {renderTab()}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Mode selector bar (bottom center) ── */}
      <div style={{
        position: 'absolute', bottom: '24px', left: sidebarOpen ? 'calc(50% - 170px)' : '50%',
        transform: 'translateX(-50%)', zIndex: 50,
        display: 'flex', gap: '6px',
        background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(16px)',
        padding: '7px', borderRadius: '50px', border: '1px solid rgba(0,0,0,0.07)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)', transition: 'left 0.4s'
      }}>
        {MODES.map(m => (
          <button key={m.id} onClick={() => setMode(m.id)} title={m.desc}
            style={{ padding: '8px 16px', borderRadius: '40px', border: 'none', cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontSize: '12px', fontWeight: 700,
              background: currentMode === m.id ? '#0f172a' : 'transparent',
              color: currentMode === m.id ? '#fff' : '#64748b', transition: 'all 0.15s', whiteSpace: 'nowrap'
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* ── Live Alerts mini strip (bottom left) ── */}
      <div style={{ position: 'absolute', bottom: '100px', left: '24px', zIndex: 50, maxWidth: '280px' }}>
        <button onClick={() => setShowAlerts(v => !v)} style={{
          background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(8px)', border: '1px solid rgba(0,0,0,0.08)',
          borderRadius: '30px', padding: '7px 14px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
          fontFamily: 'Inter, sans-serif', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', color: '#0f172a'
        }}>
          <span style={{ background: '#e11d48', color: '#fff', borderRadius: '50%', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 800 }}>
            {liveData.disasters?.length || 0}
          </span>
          ⚡ Live Seismic Alerts  {showAlerts ? '▾' : '▸'}
        </button>

        <AnimatePresence>
          {showAlerts && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.15 }}
              style={{ background: 'rgba(255,255,255,0.96)', backdropFilter: 'blur(12px)', border: '1px solid rgba(0,0,0,0.07)', borderRadius: '14px', padding: '14px', maxHeight: '200px', overflowY: 'auto', boxShadow: '0 8px 24px rgba(0,0,0,0.09)' }}
            >
              {(liveData.disasters || []).slice(0, 5).map((d, i) => (
                <div key={i} style={{ borderLeft: '3px solid #e11d48', paddingLeft: '10px', marginBottom: '8px' }}>
                  <p style={{ fontSize: '11px', fontWeight: 500, color: '#0f172a', lineHeight: 1.4 }}>{d.title}</p>
                </div>
              ))}
              {!liveData.disasters?.length && <p style={{ fontSize: '12px', color: '#94a3b8' }}>No active events</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Traffic counter (only in traffic mode) ── */}
      {currentMode === 'traffic' && (
        <div style={{ position: 'absolute', top: '68px', left: '24px', zIndex: 50, background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(8px)', borderRadius: '14px', padding: '14px 18px', border: '1px solid rgba(0,0,0,0.07)' }}>
          <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>Live Flights</p>
          <p style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#10b981' }}>{liveData.traffic?.length || 0}</p>
          <p style={{ fontSize: '11px', color: '#64748b' }}>aircraft tracked</p>
        </div>
      )}
    </div>
  );
}
