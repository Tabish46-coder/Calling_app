import { useState, useRef, useCallback } from 'react'
import logoImg from './assets/mavera_logo.png'
import './Home.css'

const UPLOAD_WEBHOOK_URL = 'https://mavera.app.n8n.cloud/webhook-test/cc9fc7d5-6fba-43bb-8457-70627d3cbeef'
const LAUNCH_WEBHOOK_URL = 'https://mavera.app.n8n.cloud/webhook-test/616f9094-ff17-47aa-ab56-ff42413a4268'

const AGENTS = [
  {
    id: 'jay-1',
    name: 'Jay-1',
    role: 'AI Agent',
    description: 'Mavera AI calling agent configured for campaign workflow #1.',
    icon: '🤖',
    webhook: 'https://services.leadconnectorhq.com/hooks/0lFnMVAh5EoRtQo64Fkw/webhook-trigger/nxkfq7CRCKvYuVOvgmOO',
  },
  {
    id: 'jay-2',
    name: 'Jay-2',
    role: 'AI Agent',
    description: 'Mavera AI calling agent configured for campaign workflow #2.',
    icon: '🤖',
    webhook: 'https://services.leadconnectorhq.com/hooks/0lFnMVAh5EoRtQo64Fkw/webhook-trigger/mD0r8IQWb7TCKi8CRfbM',
  },
  {
    id: 'jay-3',
    name: 'Jay-3',
    role: 'AI Agent',
    description: 'Mavera AI calling agent configured for campaign workflow #3.',
    icon: '🤖',
    webhook: 'https://services.leadconnectorhq.com/hooks/0lFnMVAh5EoRtQo64Fkw/webhook-trigger/LFhcapCcQkmFRAhbwPBm',
  },
  {
    id: 'jay-4',
    name: 'Jay-4',
    role: 'AI Agent',
    description: 'Mavera AI calling agent configured for campaign workflow #4.',
    icon: '🤖',
    webhook: 'https://services.leadconnectorhq.com/hooks/0lFnMVAh5EoRtQo64Fkw/webhook-trigger/Qmx0yJrsO53j3w57TgUY',
  },
]

// Helper — turns "14:00", "14:00:00", or an ISO datetime into a friendly "2:00 PM"
const formatStartTime = (value) => {
  if (!value) return ''
  try {
    if (typeof value === 'string' && value.includes('T')) {
      return new Date(value).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
    }
    return new Date(`2000-01-01T${value}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
  } catch {
    return String(value)
  }
}

function Home({ user, onLogout }) {
  const [file, setFile] = useState(null)
  const [fileData, setFileData] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [selectedAgent, setSelectedAgent] = useState(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [scheduledTime, setScheduledTime] = useState('')
  const [totalCalls, setTotalCalls] = useState(0)

  // Launch flow state: 'idle' | 'launching' | 'scheduled' | 'error'
  const [callStatus, setCallStatus] = useState('idle')
  const [launchStartTime, setLaunchStartTime] = useState('')
  const [launchMessage, setLaunchMessage] = useState('')
  const [launchError, setLaunchError] = useState(null)

  const [uploadStatus, setUploadStatus] = useState('idle')
  const [uploadError, setUploadError] = useState(null)
  const fileInputRef = useRef(null)

  const sendToWebhook = useCallback(async (uploadedFile) => {
    setUploadStatus('uploading')
    setUploadError(null)
    try {
      const formData = new FormData()
      formData.append('file', uploadedFile, uploadedFile.name)
      formData.append('filename', uploadedFile.name)
      formData.append('size', String(uploadedFile.size))
      if (user?.email) formData.append('uploadedBy', user.email)
      formData.append('uploadedAt', new Date().toISOString())

      const response = await fetch(UPLOAD_WEBHOOK_URL, { method: 'POST', body: formData })
      if (!response.ok) throw new Error(`Webhook responded with ${response.status}`)
      setUploadStatus('success')
    } catch (err) {
      console.error('Webhook upload failed:', err)
      setUploadStatus('error')
      setUploadError(err?.message || 'Unable to reach the webhook')
    }
  }, [user])

  const handleFile = useCallback((uploadedFile) => {
    if (!uploadedFile) return
    const validTypes = [
      'text/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ]
    const isValid =
      validTypes.includes(uploadedFile.type) ||
      uploadedFile.name.endsWith('.csv') ||
      uploadedFile.name.endsWith('.xlsx') ||
      uploadedFile.name.endsWith('.xls')

    if (!isValid) {
      alert('Please upload a CSV or Excel file (.csv, .xlsx, .xls)')
      return
    }

    setFile(uploadedFile)
    setCallStatus('idle')

    if (uploadedFile.name.endsWith('.csv') || uploadedFile.type === 'text/csv') {
      const reader = new FileReader()
      reader.onload = (e) => {
        const text = e.target.result
        const rows = text.split('\n').filter((r) => r.trim())
        const headers = rows[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
        const data = rows.slice(1).map((row) => {
          const cells = row.split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
          const obj = {}
          headers.forEach((h, i) => { obj[h] = cells[i] || '' })
          return obj
        })
        setFileData({ headers, rows: data })
        setTotalCalls(data.length)
      }
      reader.readAsText(uploadedFile)
    } else {
      setFileData({ headers: ['File loaded — preview available for CSV files'], rows: [] })
      setTotalCalls(0)
    }

    sendToWebhook(uploadedFile)
  }, [sendToWebhook])

  const handleDragOver = (e) => { e.preventDefault(); setDragOver(true) }
  const handleDragLeave = () => setDragOver(false)
  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }

  const selectAgent = (agent) => {
    setSelectedAgent(agent)
    setDropdownOpen(false)
  }

  // Send campaign to the launch webhook and read back when calls will start
  const launchCalls = async () => {
    if (!file || !selectedAgent || !scheduledTime) return

    setCallStatus('launching')
    setLaunchError(null)
    setLaunchMessage('')
    setLaunchStartTime('')

    const payload = {
  userEmail: user?.email || null,
  fileName: file?.name || null,
  fileSize: file?.size || null,
  fileType: file?.type || null,
  totalContacts: fileData?.rows?.length || 0,
  agentId: selectedAgent?.id || null,
  agentName: selectedAgent?.name || null,
  agentRole: selectedAgent?.role || null,
  agentWebhook: selectedAgent?.webhook || null,
  scheduledTimeFormatted: new Date(`2000-01-01T${scheduledTime}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
  contacts: fileData?.rows || [],
  launchedAt: new Date().toISOString(),
}

    try {
      const response = await fetch(LAUNCH_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) throw new Error(`Webhook responded with ${response.status}`)

      // Parse the response — tolerate empty or non-JSON bodies
      let data = {}
      try {
        const raw = await response.text()
        if (raw) data = JSON.parse(raw)
      } catch {
        data = {}
      }

      // Accept several common field names so the n8n workflow can return whatever shape is convenient
      const startTime =
        data.startTime ||
        data.start_time ||
        data.scheduledTime ||
        data.scheduled_time ||
        data.time ||
        data.callTime ||
        scheduledTime // fallback to whatever the user picked

      const message = data.message || data.status || data.info || ''

      setLaunchStartTime(startTime)
      setLaunchMessage(message)
      setCallStatus('scheduled')
    } catch (err) {
      console.error('Launch webhook failed:', err)
      setLaunchError(err?.message || 'Unable to reach the webhook')
      setCallStatus('error')
    }
  }

  const resetAll = () => {
    setFile(null)
    setFileData(null)
    setSelectedAgent(null)
    setDropdownOpen(false)
    setScheduledTime('')
    setCallStatus('idle')
    setTotalCalls(0)
    setLaunchStartTime('')
    setLaunchMessage('')
    setLaunchError(null)
    setUploadStatus('idle')
    setUploadError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const retryUpload = () => { if (file) sendToWebhook(file) }

  const isReady = file && selectedAgent && scheduledTime && callStatus === 'idle'
  const stepsCompleted =
    (file ? 1 : 0) +
    (selectedAgent ? 1 : 0) +
    (scheduledTime ? 1 : 0) +
    (callStatus === 'scheduled' ? 1 : 0)

  return (
    <div className="home-page">
      <div className="ambient-bg" aria-hidden="true">
        <div className="ambient-dots" />
        <div className="ambient-glow ambient-glow-1" />
        <div className="ambient-glow ambient-glow-2" />
      </div>

      {/* NAV */}
      <nav className="home-nav">
        <div className="nav-brand">
          <img src={logoImg} alt="Mavera AI" className="nav-logo" />
          <span className="nav-name">
            mavera<span className="nav-dot">.</span>ai
          </span>
        </div>
        <div className="nav-right">
          <span className="nav-user">
            <span className="nav-user-avatar">
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </span>
            <span className="nav-user-email">{user?.email}</span>
          </span>
          <button onClick={onLogout} className="nav-logout">
            <span>Sign out</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l3 3m0 0l-3 3m3-3H2.25" />
            </svg>
          </button>
        </div>
      </nav>

      <main className="home-main">
        {/* HERO */}
        <div className="home-hero">
          <div className="hero-tag">
            <span className="hero-tag-dot" />
            AI calling workspace
          </div>
          <h1>
            Launch <em>AI call campaigns</em><br />at scale
          </h1>
          <p>Upload contacts, pick your agent, schedule campaigns, and let Mavera AI automate calls at scale.</p>
        </div>

        {/* STEP PROGRESS */}
        <div className="step-progress">
          <div className="step-progress-track">
            <div className="step-progress-fill" style={{ width: `${(stepsCompleted / 4) * 100}%` }} />
          </div>
          <span className="step-progress-label">{stepsCompleted} of 4 complete</span>
        </div>

        {/* STEPS GRID — 2x2 layout */}
        <div
          className="steps-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '1.5rem',
          }}
        >

          {/* STEP 1: Upload */}
          <div className={`step-card ${file ? 'completed' : ''}`}>
            <div className="step-header">
              <div className="step-number">
                {file ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 13l4 4L19 7" /></svg>
                ) : '01'}
              </div>
              <span className="step-label">Step One</span>
            </div>
            <h2>Upload your contacts</h2>
            <p className="step-desc">Upload a CSV or Excel file with names and phone numbers to start your campaign.</p>

            <div
              className={`upload-zone ${dragOver ? 'drag-over' : ''} ${file ? 'has-file' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !file && fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => handleFile(e.target.files[0])}
                hidden
              />
              {file ? (
                <div className="file-info">
                  <div className="file-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                  </div>
                  <div className="file-details">
                    <span className="file-name">{file.name}</span>
                    <span className="file-meta">
                      {(file.size / 1024).toFixed(1)} KB
                      {totalCalls > 0 && ` · ${totalCalls} contacts`}
                    </span>
                  </div>
                  <button className="file-remove" onClick={(e) => { e.stopPropagation(); resetAll() }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ) : (
                <div className="upload-prompt">
                  <div className="upload-icon-wrapper">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                    </svg>
                  </div>
                  <span className="upload-text">Drop your file here or <strong>browse</strong></span>
                  <span className="upload-hint">Supports .csv, .xlsx, .xls</span>
                </div>
              )}
            </div>

            {file && uploadStatus !== 'idle' && (
              <div className={`upload-status upload-status-${uploadStatus}`}>
                {uploadStatus === 'uploading' && (
                  <>
                    <span className="upload-status-spinner" />
                    <span className="upload-status-text">Syncing with Mavera AI...</span>
                  </>
                )}
                {uploadStatus === 'success' && (
                  <>
                    <svg className="upload-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="upload-status-text">Synced with Mavera AI</span>
                  </>
                )}
                {uploadStatus === 'error' && (
                  <>
                    <svg className="upload-status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 8v4M12 16h.01" />
                    </svg>
                    <span className="upload-status-text">
                      Sync failed{uploadError ? ` — ${uploadError}` : ''}
                    </span>
                    <button className="upload-status-retry" onClick={retryUpload}>Retry</button>
                  </>
                )}
              </div>
            )}

            {fileData && fileData.rows.length > 0 && (
              <div className="data-preview">
                <div className="preview-header">
                  <span>Preview</span>
                  <span className="preview-count">{fileData.rows.length} contacts</span>
                </div>
                <div className="preview-table-wrapper">
                  <table className="preview-table">
                    <thead>
                      <tr>{fileData.headers.map((h, i) => <th key={i}>{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {fileData.rows.slice(0, 5).map((row, i) => (
                        <tr key={i}>
                          {fileData.headers.map((h, j) => <td key={j}>{row[h]}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {fileData.rows.length > 5 && (
                    <div className="preview-fade">+{fileData.rows.length - 5} more rows</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* STEP 2: Select Agent */}
          <div className={`step-card ${selectedAgent ? 'completed' : ''}`}>
            <div className="step-header">
              <div className="step-number">
                {selectedAgent ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 13l4 4L19 7" /></svg>
                ) : '02'}
              </div>
              <span className="step-label">Step Two</span>
            </div>
            <h2>Choose your AI agent</h2>
            <p className="step-desc">Select the agent that best matches your campaign goal and audience.</p>

            <div className="agent-dropdown-wrapper">
              <button
                className={`agent-trigger ${dropdownOpen ? 'open' : ''} ${selectedAgent ? 'has-value' : ''}`}
                onClick={() => setDropdownOpen((o) => !o)}
                type="button"
              >
                {selectedAgent ? (
                  <span className="agent-trigger-selected">
                    <span className="agent-trigger-emoji">{selectedAgent.icon}</span>
                    <span className="agent-trigger-info">
                      <span className="agent-trigger-name">{selectedAgent.name}</span>
                      <span className="agent-trigger-role">{selectedAgent.role}</span>
                    </span>
                  </span>
                ) : (
                  <span className="agent-trigger-placeholder">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="16" height="16">
                      <path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                    Select an agent...
                  </span>
                )}
                <svg
                  className={`agent-trigger-chevron ${dropdownOpen ? 'rotated' : ''}`}
                  viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  width="16" height="16"
                >
                  <path d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <div className={`agent-panel ${dropdownOpen ? 'agent-panel--open' : ''}`}>
                <div className="agent-panel-inner">
                  {AGENTS.map((agent, idx) => (
                    <button
                      key={agent.id}
                      className={`agent-option ${selectedAgent?.id === agent.id ? 'active' : ''}`}
                      onClick={() => selectAgent(agent)}
                      type="button"
                      style={{ borderTop: idx === 0 ? 'none' : undefined }}
                    >
                      <span className="agent-option-emoji">{agent.icon}</span>
                      <span className="agent-option-body">
                        <span className="agent-option-top">
                          <span className="agent-option-name">{agent.name}</span>
                          <span className="agent-option-role">{agent.role}</span>
                        </span>
                        <span className="agent-option-desc">{agent.description}</span>
                      </span>
                      {selectedAgent?.id === agent.id && (
                        <svg
                          className="agent-option-check"
                          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                          width="14" height="14"
                        >
                          <path d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {selectedAgent && !dropdownOpen && (
              <div className="agent-selected-desc">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                  width="14" height="14" style={{ flexShrink: 0, marginTop: '1px' }}>
                  <path d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                </svg>
                {selectedAgent.description}
              </div>
            )}
          </div>

          {/* STEP 3: Schedule */}
          <div className={`step-card ${scheduledTime ? 'completed' : ''}`}>
            <div className="step-header">
              <div className="step-number">
                {scheduledTime ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 13l4 4L19 7" /></svg>
                ) : '03'}
              </div>
              <span className="step-label">Step Three</span>
            </div>
            <h2>Set your call schedule</h2>
            <p className="step-desc">Choose when your AI calls should begin and how they should be distributed.</p>

            <div className="time-picker-wrapper">
              <div className="time-input-group">
                <svg className="time-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="time-input"
                />
              </div>
              {scheduledTime && (
                <div className="time-display">
                  Calls start at{' '}
                  <strong>
                    {new Date(`2000-01-01T${scheduledTime}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </strong>{' '}today
                </div>
              )}
            </div>

            <div className="time-presets-wrap">
              <span className="time-presets-label">Quick presets</span>
              <div className="time-presets">
                {['09:00', '12:00', '14:00', '17:00'].map((t) => (
                  <button
                    key={t}
                    className={`preset-btn ${scheduledTime === t ? 'active' : ''}`}
                    onClick={() => setScheduledTime(t)}
                  >
                    {new Date(`2000-01-01T${t}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* STEP 4: Launch */}
          <div className={`step-card ${callStatus !== 'idle' ? 'active' : ''} ${callStatus === 'scheduled' ? 'completed' : ''}`}>
            <div className="step-header">
              <div className="step-number">
                {callStatus === 'scheduled' ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 13l4 4L19 7" /></svg>
                ) : '04'}
              </div>
              <span className="step-label">Step Four</span>
            </div>
            <h2>Launch your AI calls</h2>
            <p className="step-desc">
              {callStatus === 'idle' && 'Start your campaign and let Mavera AI handle thousands of calls instantly.'}
              {callStatus === 'launching' && 'Sending your campaign to Mavera AI...'}
              {callStatus === 'scheduled' && 'Your campaign is scheduled and ready to go.'}
              {callStatus === 'error' && 'Something went wrong while scheduling your campaign.'}
            </p>

            {/* IDLE — show launch button */}
            {callStatus === 'idle' && (
              <button
                className={`launch-btn ${isReady ? 'ready' : 'disabled'}`}
                onClick={launchCalls}
                disabled={!isReady}
              >
                <div className="launch-btn-inner">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                  </svg>
                  <span>Launch AI campaign</span>
                </div>
                {!isReady && (
                  <span className="launch-hint">
                    {!file
                      ? 'Upload your contacts first'
                      : !selectedAgent
                      ? 'Select an agent first'
                      : !scheduledTime
                      ? 'Set a call schedule first'
                      : ''}
                  </span>
                )}
              </button>
            )}

            {/* LAUNCHING — sending data, awaiting webhook */}
            {callStatus === 'launching' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem',
                  padding: '2rem 1rem',
                  color: 'rgba(255,255,255,0.8)',
                  fontSize: '0.95rem',
                }}
              >
                <span className="upload-status-spinner" />
                <span>Scheduling your campaign with Mavera AI...</span>
              </div>
            )}

            {/* SCHEDULED — webhook returned successfully */}
            {callStatus === 'scheduled' && (
              <div className="done-section">
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '0.75rem',
                    padding: '1.5rem 1rem',
                  }}
                >
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'linear-gradient(135deg, rgba(168,85,247,0.25), rgba(139,92,246,0.15))',
                      border: '1px solid rgba(168,85,247,0.4)',
                      marginBottom: '0.25rem',
                    }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="#c4b5fd" strokeWidth="2.5"
                      width="28" height="28">
                      <path d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>

                  <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>
                    Campaign scheduled successfully
                  </div>

                  <div style={{ fontSize: '0.95rem', color: 'rgba(255,255,255,0.75)', lineHeight: 1.5 }}>
                    Your AI calls will start at{' '}
                    <strong style={{ color: '#c4b5fd' }}>
                      {formatStartTime(launchStartTime)}
                    </strong>
                    .
                  </div>

                  {launchMessage && (
                    <div
                      style={{
                        fontSize: '0.85rem',
                        color: 'rgba(255,255,255,0.6)',
                        marginTop: '0.25rem',
                        maxWidth: '320px',
                      }}
                    >
                      {launchMessage}
                    </div>
                  )}
                </div>

                <button className="reset-btn" onClick={resetAll}>Start new campaign</button>
              </div>
            )}

            {/* ERROR — webhook failed */}
            {callStatus === 'error' && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: '0.75rem',
                  padding: '1.5rem 1rem',
                }}
              >
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(239,68,68,0.15)',
                    border: '1px solid rgba(239,68,68,0.4)',
                  }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="#fca5a5" strokeWidth="2"
                    width="28" height="28">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 8v4M12 16h.01" />
                  </svg>
                </div>

                <div style={{ fontSize: '1rem', fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>
                  Couldn't schedule campaign
                </div>

                <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.65)', maxWidth: '320px' }}>
                  {launchError || 'Unable to reach the webhook.'}
                </div>

                <button
                  className="reset-btn"
                  style={{ marginTop: '0.5rem' }}
                  onClick={() => setCallStatus('idle')}
                >
                  Try again
                </button>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  )
}

export default Home