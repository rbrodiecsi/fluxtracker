import { useState } from 'react'
import { supabase } from '../lib/supabase'

const styles = {
  wrap: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
    padding: '2rem',
  },
  card: {
    width: '100%',
    maxWidth: '360px',
  },
  logo: {
    fontFamily: 'var(--font-mono)',
    fontSize: '28px',
    fontWeight: 500,
    color: 'var(--accent)',
    letterSpacing: '-0.5px',
    marginBottom: '8px',
  },
  sub: {
    color: 'var(--text2)',
    fontSize: '13px',
    marginBottom: '2.5rem',
    lineHeight: 1.5,
  },
  label: {
    display: 'block',
    fontSize: '11px',
    fontFamily: 'var(--font-mono)',
    color: 'var(--text2)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    marginBottom: '6px',
  },
  input: {
    width: '100%',
    padding: '11px 14px',
    background: 'var(--bg2)',
    border: '1px solid var(--border2)',
    borderRadius: 'var(--radius)',
    color: 'var(--text)',
    fontSize: '15px',
    outline: 'none',
    marginBottom: '16px',
    transition: 'border-color 0.15s',
  },
  btn: {
    width: '100%',
    padding: '12px',
    background: 'var(--accent)',
    color: '#0f0f0f',
    border: 'none',
    borderRadius: 'var(--radius)',
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: 'var(--font-mono)',
    letterSpacing: '0.03em',
    transition: 'background 0.15s',
  },
  msg: {
    marginTop: '16px',
    padding: '12px 14px',
    borderRadius: 'var(--radius)',
    fontSize: '13px',
    lineHeight: 1.5,
  }
}

export default function Auth() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin }
    })
    setLoading(false)
    if (error) setError(error.message)
    else setSent(true)
  }

  return (
    <div style={styles.wrap}>
      <div style={styles.card}>
        <div style={styles.logo}>flux.</div>
        <div style={styles.sub}>Your time tracker. Enter your email and we'll send you a login link — no password needed.</div>
        {!sent ? (
          <form onSubmit={handleLogin}>
            <label style={styles.label}>Email</label>
            <input
              style={styles.input}
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoFocus
            />
            <button style={styles.btn} disabled={loading}>
              {loading ? 'Sending…' : 'Send login link →'}
            </button>
            {error && (
              <div style={{...styles.msg, background: '#2a1515', color: '#e05555'}}>
                {error}
              </div>
            )}
          </form>
        ) : (
          <div style={{...styles.msg, background: 'var(--bg2)', border: '1px solid var(--border2)', color: 'var(--text2)'}}>
            ✓ Check your email — a login link is on its way to <strong style={{color: 'var(--text)'}}>{email}</strong>.
          </div>
        )}
      </div>
    </div>
  )
}
