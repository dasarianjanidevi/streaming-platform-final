import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import styles from './Navbar.module.css'

export default function Navbar() {
  const { isLoggedIn, user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchQuery, setSearchQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [menuOpen])

  const isActive = (path) => location.pathname === path || (path !== '/' && location.pathname.startsWith(path))

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery('')
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
    setMenuOpen(false)
  }

  return (
    <nav className={styles.nav}>
      <div className={styles.inner}>
        <Link to="/" className={styles.logo}>
          StreamFlow
        </Link>
        <div className={styles.links}>
          <Link to="/" className={isActive('/') && location.pathname === '/' ? styles.active : ''}>Home</Link>
          <Link to="/movies" className={isActive('/movies') ? styles.active : ''}>Movies</Link>
          <Link to="/shows" className={isActive('/shows') ? styles.active : ''}>Shows</Link>
          <Link to="/sports" className={isActive('/sports') ? styles.active : ''}>Sports</Link>
          {isLoggedIn && <Link to="/watchlist" className={isActive('/watchlist') ? styles.active : ''}>Watchlist</Link>}
        </div>
        <form className={styles.search} onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search"
          />
        </form>
        <div className={styles.right}>
          {isLoggedIn ? (
            <div className={styles.userMenu} ref={menuRef}>
              <button
                className={styles.userBtn}
                onClick={() => setMenuOpen(!menuOpen)}
                aria-expanded={menuOpen}
              >
                <span className={styles.avatar}>{user?.name?.charAt(0) || '?'}</span>
              </button>
              {menuOpen && (
                <div className={styles.dropdown}>
                  <p className={styles.email}>{user?.email}</p>
                  <Link to="/subscription" onClick={() => setMenuOpen(false)}>
                    Subscription
                  </Link>
                  <button onClick={handleLogout}>Logout</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className={styles.loginBtn}>Sign In</Link>
          )}
        </div>
      </div>
    </nav>
  )
}
