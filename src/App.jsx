import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Login from './Login'
import Home from './Home'
import './App.css'

function App() {
  const [user, setUser] = useState(null)

  const handleLogin = (userData) => {
    setUser(userData)
  }

  const handleLogout = () => {
    setUser(null)
  }

  return (
    <Router>
      <Routes>
        {/* Login route — redirects to home if already logged in */}
        <Route
          path="/login"
          element={
            user ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />
          }
        />

        {/* Home route — redirects to login if not authenticated */}
        <Route
          path="/"
          element={
            user ? <Home user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />
          }
        />

        {/* Add more routes here in the future, e.g.: */}
        {/* <Route path="/dashboard" element={<Dashboard />} /> */}
        {/* <Route path="/settings" element={<Settings />} /> */}

        {/* Catch-all: redirect unknown routes to login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  )
}

export default App