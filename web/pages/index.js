import { useState } from 'react';
import Head from 'next/head';

const initialForm = {
  symbol: '',
  direction: 'BUY',
  entry_price: '',
  sl: '',
  tp: '',
  lot_size: '',
};

export default function Home() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
      const res = await fetch('/api/submit-trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (res.ok) {
        setStatus({ type: 'success', message: `Trade queued (ID: ${data.id.slice(0, 8)}…)` });
        setForm(initialForm);
      } else {
        setStatus({ type: 'error', message: data.error });
      }
    } catch {
      setStatus({ type: 'error', message: 'Network error — check your connection.' });
    } finally {
      setLoading(false);
    }
  };

  const isBuy = form.direction === 'BUY';

  return (
    <>
      <Head>
        <title>Trade Portal</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div style={styles.page}>
        <div style={styles.card}>
          <h1 style={styles.title}>Trade Portal</h1>

          <form onSubmit={handleSubmit} style={styles.form}>

            {/* Symbol */}
            <div style={styles.field}>
              <label style={styles.label}>Symbol</label>
              <input
                name="symbol"
                value={form.symbol}
                onChange={handleChange}
                placeholder="EURUSD"
                required
                style={styles.input}
                autoComplete="off"
                spellCheck={false}
                onInput={(e) => { e.target.value = e.target.value.toUpperCase(); }}
              />
            </div>

            {/* Buy / Sell toggle */}
            <div style={styles.field}>
              <label style={styles.label}>Direction</label>
              <div style={styles.toggle}>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, direction: 'BUY' })}
                  style={{ ...styles.toggleBtn, ...(isBuy ? styles.toggleBuy : styles.toggleInactive) }}
                >
                  BUY
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, direction: 'SELL' })}
                  style={{ ...styles.toggleBtn, ...(!isBuy ? styles.toggleSell : styles.toggleInactive) }}
                >
                  SELL
                </button>
              </div>
            </div>

            {/* Entry Price */}
            <div style={styles.field}>
              <label style={styles.label}>Entry Price</label>
              <input
                name="entry_price"
                type="number"
                step="any"
                value={form.entry_price}
                onChange={handleChange}
                placeholder="1.08500"
                required
                style={styles.input}
              />
            </div>

            {/* SL */}
            <div style={styles.field}>
              <label style={styles.label}>Stop Loss</label>
              <input
                name="sl"
                type="number"
                step="any"
                value={form.sl}
                onChange={handleChange}
                placeholder="1.08200"
                required
                style={styles.input}
              />
            </div>

            {/* TP */}
            <div style={styles.field}>
              <label style={styles.label}>Take Profit</label>
              <input
                name="tp"
                type="number"
                step="any"
                value={form.tp}
                onChange={handleChange}
                placeholder="1.09000"
                required
                style={styles.input}
              />
            </div>

            {/* Lot Size */}
            <div style={styles.field}>
              <label style={styles.label}>Lot Size</label>
              <input
                name="lot_size"
                type="number"
                step="any"
                min="0.01"
                value={form.lot_size}
                onChange={handleChange}
                placeholder="0.10"
                required
                style={styles.input}
              />
            </div>

            {/* Status */}
            {status && (
              <div style={{ ...styles.statusBox, ...(status.type === 'success' ? styles.statusSuccess : styles.statusError) }}>
                {status.message}
              </div>
            )}

            <button type="submit" disabled={loading} style={{ ...styles.submitBtn, ...(isBuy ? styles.submitBuy : styles.submitSell) }}>
              {loading ? 'Placing…' : `Place ${form.direction} Limit`}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#0d0f14',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    padding: '24px',
  },
  card: {
    background: '#161a22',
    border: '1px solid #2a2f3d',
    borderRadius: '12px',
    padding: '36px 32px',
    width: '100%',
    maxWidth: '420px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
  },
  title: {
    color: '#e8eaf0',
    fontSize: '20px',
    fontWeight: '600',
    marginBottom: '28px',
    letterSpacing: '0.02em',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    color: '#8b909e',
    fontSize: '12px',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  input: {
    background: '#1e232e',
    border: '1px solid #2a2f3d',
    borderRadius: '8px',
    color: '#e8eaf0',
    fontSize: '15px',
    padding: '10px 12px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s',
  },
  toggle: {
    display: 'flex',
    gap: '8px',
  },
  toggleBtn: {
    flex: 1,
    padding: '10px',
    borderRadius: '8px',
    border: 'none',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    letterSpacing: '0.05em',
    transition: 'all 0.15s',
  },
  toggleBuy: {
    background: '#0f3d2e',
    color: '#26d97f',
    border: '1px solid #26d97f',
  },
  toggleSell: {
    background: '#3d0f0f',
    color: '#ef4444',
    border: '1px solid #ef4444',
  },
  toggleInactive: {
    background: '#1e232e',
    color: '#4a4f5e',
    border: '1px solid #2a2f3d',
  },
  statusBox: {
    borderRadius: '8px',
    padding: '10px 14px',
    fontSize: '13px',
    fontWeight: '500',
  },
  statusSuccess: {
    background: '#0f3d2e',
    color: '#26d97f',
    border: '1px solid #26d97f44',
  },
  statusError: {
    background: '#3d0f0f',
    color: '#ef4444',
    border: '1px solid #ef444444',
  },
  submitBtn: {
    padding: '13px',
    borderRadius: '8px',
    border: 'none',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '4px',
    letterSpacing: '0.03em',
    transition: 'opacity 0.15s',
  },
  submitBuy: {
    background: '#26d97f',
    color: '#000',
  },
  submitSell: {
    background: '#ef4444',
    color: '#fff',
  },
};
