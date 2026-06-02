import { useState, useEffect } from 'react'
import './Login.css'
import logoImg from './assets/mavera_logo.png'

const TAGLINES = [
  'Calling thousands of contacts simultaneously.',
  'Scheduling appointments while you sleep.',
  'Sending personalised voice messages at scale.',
  'Following up with warm leads automatically.',
  'Running outbound campaigns in minutes.',
  'Qualifying inbound calls with AI agents.',
]

// Split heading into animated word spans
function AnimatedHeading({ children }) {
  // children expected as string or array of strings/elements
  // We handle it as raw string split
  const text = 'An AI assistant that keeps your workflow moving'
  const words = text.split(' ')
  return (
    <h2>
      {words.map((word, i) => {
        const isAccent = word === 'while'
        return (
          <span
            key={i}
            className={`word${isAccent ? ' accent' : ''}`}
            style={{ animationDelay: `${0.2 + i * 0.07}s` }}
          >
            {word}{' '}
          </span>
        )
      })}
    </h2>
  )
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [focused, setFocused] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [taglineIndex, setTaglineIndex] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setTaglineIndex((i) => (i + 1) % TAGLINES.length)
    }, 2800)
    return () => clearInterval(id)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
      if (onLogin) onLogin({ email })
    }, 1500)
  }

  return (
    <div className="login-page">
      {/* Ambient background */}
      <div className="ambient-bg" aria-hidden="true">
        <div className="ambient-dots" />
        <div className="ambient-glow ambient-glow-1" />
        <div className="ambient-glow ambient-glow-2" />
      </div>

      {/* ============== LEFT PANEL — BRAND ============== */}
      <div className="login-left">
        <div className="left-content">
          {/* Logo */}
          <div className="brand-mark">
            <img src={logoImg} alt="Mavera AI" className="brand-logo" />
            <span className="brand-name">
              mavera<span className="brand-dot">.</span>ai
            </span>
          </div>

          {/* Hero copy — animated word by word */}
          <div className="brand-tagline">
            <AnimatedHeading />
            <p>
              Upload your data, set the schedule, and let Mavera AI automate calls at scale.
            </p>
          </div>

          {/* Animated stacked card */}
          <div className="tagline-stack" aria-live="polite">
            <div className="tagline-stack-back tagline-stack-back-2" />
            <div className="tagline-stack-back tagline-stack-back-1" />
            <div className="tagline-stack-main">
              <span className="tagline-dot" />
              <div className="tagline-text-wrapper">
                {TAGLINES.map((line, i) => (
                  <span
                    key={i}
                    className={`tagline-text ${i === taglineIndex ? 'active' : ''}`}
                  >
                    {line}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Feature list */}
          <div className="brand-features">
            {[
              'Call thousands of contacts simultaneously',
              'Fully automated AI conversations',
              'No technical setup required',
            ].map((feat, i) => (
              <div className="feature-item" key={i}>
                <span className="feature-check">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span>{feat}</span>
              </div>
            ))}
          </div>

          {/* Brand slogan */}
          <div className="brand-slogan">
            activate the <span className="s-accent">⚡upercharged</span> version of you.
          </div>
        </div>
      </div>

      {/* ============== RIGHT PANEL — FORM ============== */}
      <div className="login-right">
        <div className="login-card">
          {/* Mobile-only logo */}
          <div className="mobile-brand">
            <img src={logoImg} alt="Mavera AI" />
            <span>mavera<span className="brand-dot">.</span>ai</span>
          </div>

          <div className="login-header">
            <h1>Welcome back</h1>
            <p>Sign in to launch and manage your AI-powered calling campaigns.</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            {/* Email */}
            <div className={`input-group ${focused === 'email' ? 'focused' : ''} ${email ? 'has-value' : ''}`}>
              <label htmlFor="email">Email address</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused(null)}
                  placeholder="you@company.com"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div className={`input-group ${focused === 'password' ? 'focused' : ''} ${password ? 'has-value' : ''}`}>
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocused('password')}
                  onBlur={() => setFocused(null)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="remember-me">
                <input type="checkbox" />
                <span className="checkmark"></span>
                Remember me
              </label>
              <a href="#" className="forgot-link">Forgot password?</a>
            </div>

            <button type="submit" className="login-btn" disabled={isLoading}>
              {isLoading ? (
                <span className="btn-loader">
                  <span></span><span></span><span></span>
                </span>
              ) : (
                <>
                  <span>Sign in</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <p className="login-footer">
            Don't have an account? <a href="#">Create one</a>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login