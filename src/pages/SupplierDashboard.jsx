import { motion } from 'framer-motion';

export default function SupplierDashboard() {
  return (
    <div style={{ padding: '40px', background: 'var(--bg-color)', height: '100vh', color: 'var(--text-primary)' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px' }}>
        <h2>Vendor / Supplier Network</h2>
        <div style={{ display: 'flex', gap: '16px' }}>
          <div className="glass-panel" style={{ padding: '8px 16px' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Status: </span>
            <span style={{ color: 'var(--risk-safe)', fontWeight: 500 }}>Approved</span>
          </div>
          <button className="button-primary">Update Logistics</button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
        <motion.div className="glass-panel" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <h3 style={{ marginBottom: '16px' }}>Connected Buyers</h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            <li style={{ padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginBottom: '8px' }}>
              <strong>TechCorp Global</strong> - Contract Active - <em>Volume: 12,000 units/mo</em>
            </li>
            <li style={{ padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginBottom: '8px' }}>
              <strong>AeroSpace Dynamics</strong> - Contract Active - <em>Volume: 4,500 units/mo</em>
            </li>
          </ul>
        </motion.div>

        <motion.div className="glass-panel" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <h3 style={{ marginBottom: '16px' }}>Your Risk Profile</h3>
          <div style={{ padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', textAlign: 'center' }}>
            <p style={{ fontSize: '3rem', fontWeight: 600, color: 'var(--risk-safe)', marginBottom: '8px' }}>A+</p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No geopolitical or natural hazard disruptions detected in your operational regions.</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
