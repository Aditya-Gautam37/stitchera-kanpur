import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, PackageSearch, LayoutGrid, Home as HomeIcon, Shirt, Sparkles,
  Star, CreditCard, MessageSquareText, ClipboardList, HelpCircle, LogOut,
  Menu, X,
} from 'lucide-react';
import { useApp } from '../state/useApp';
import Drawer from './motion/Drawer';
import { DURATION, EASE } from '../lib/motion/tokens';
import './TopBar.css';

const TABS = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/services', label: 'Services', icon: Shirt },
  { to: '/top-tailors', label: 'Tailors', icon: Star },
  { to: '/subscriptions', label: 'Plans', icon: CreditCard },
  { to: '/help', label: 'Help', icon: HelpCircle },
];

const UTILITY_LINKS = [
  { to: '/ai', label: 'AI Assistance', icon: Sparkles },
  { to: '/reviews', label: 'Reviews', icon: MessageSquareText },
  { to: '/orders', label: 'My Orders', icon: ClipboardList },
];

// Nav goes solid almost as soon as scrolling starts — this isn't "wait
// until the hero has scrolled past", just an instant, deliberate response
// to any scroll at all.
const SCROLL_THRESHOLD = 40;

export default function TopBar() {
  const { profile, isSignedIn, signOut } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(() => window.scrollY > SCROLL_THRESHOLD);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [underline, setUnderline] = useState({ left: 0, width: 0, opacity: 0 });

  const navLinksRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Transparent-over-hero only makes sense on the Home route — every other
  // page starts directly with light page content, and a transparent nav
  // there would just be illegible white text on a beige background.
  const isHome = location.pathname === '/';
  const isTransparent = isHome && !scrolled;

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > SCROLL_THRESHOLD);
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  // Measures the active link's own box rather than computing an index-based
  // offset, so it stays correct regardless of label length or font load.
  useEffect(() => {
    function measure() {
      const container = navLinksRef.current;
      if (!container) return;
      const activeEl = container.querySelector('.nav-link.active') as HTMLElement | null;
      if (!activeEl) { setUnderline((u) => ({ ...u, opacity: 0 })); return; }
      const containerRect = container.getBoundingClientRect();
      const rect = activeEl.getBoundingClientRect();
      setUnderline({ left: rect.left - containerRect.left, width: rect.width, opacity: 1 });
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [location.pathname]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  function submitSearch() {
    navigate('/services');
    setSearchOpen(false);
    setSearchValue('');
  }

  return (
    <header className={`nav ${isTransparent ? 'nav-transparent' : 'nav-solid'}`}>
      <div className="nav-inner container">
        <NavLink to="/" className="nav-brand">
          <span className="nav-mark">S</span>
          <span className="nav-brand-text">
            Stitchera
            <small>Kanpur</small>
          </span>
        </NavLink>

        <nav className="nav-links" aria-label="Primary" ref={navLinksRef}>
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.to === '/'}
              className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
            >
              {t.label}
            </NavLink>
          ))}
          <motion.span
            className="nav-underline"
            aria-hidden="true"
            animate={{ left: underline.left, width: underline.width, opacity: underline.opacity }}
            transition={{ duration: DURATION.fast, ease: EASE.out }}
          />
        </nav>

        <div className="nav-actions">
          <div className={`nav-search${searchOpen ? ' open' : ''}`}>
            <input
              ref={searchInputRef}
              className="nav-search-input"
              aria-label="Search services or tailors"
              placeholder="Search services or tailors"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitSearch();
                if (e.key === 'Escape') setSearchOpen(false);
              }}
              onBlur={() => { if (!searchValue) setSearchOpen(false); }}
            />
            {searchOpen && searchValue && (
              <button
                type="button"
                className="nav-search-clear"
                aria-label="Clear search"
                onClick={() => { setSearchValue(''); searchInputRef.current?.focus(); }}
              >
                <X size={13} />
              </button>
            )}
            <button
              type="button"
              className="nav-icon-btn"
              aria-label={searchOpen ? 'Submit search' : 'Open search'}
              onClick={() => (searchOpen ? submitSearch() : setSearchOpen(true))}
            >
              <Search size={16} />
            </button>
          </div>

          <NavLink to="/orders" className="nav-icon-btn" title="Track order" aria-label="Track order">
            <PackageSearch size={16} />
          </NavLink>
          <details className="nav-menu">
            <summary className="nav-icon-btn" title="Open Stitchera tools" aria-label="Open Stitchera tools">
              <LayoutGrid size={16} />
            </summary>
            <div className="nav-popover" role="menu">
              <span className="nav-popover-label">Stitchera tools</span>
              {UTILITY_LINKS.map((item) => (
                <NavLink key={item.to} to={item.to} role="menuitem">
                  <item.icon size={15} /> {item.label}
                </NavLink>
              ))}
              <NavLink to="/admin" role="menuitem">
                <LayoutGrid size={15} /> Admin dashboard
              </NavLink>
            </div>
          </details>
          <span className="nav-divider" aria-hidden="true" />

          {isSignedIn ? (
            <details className="nav-menu nav-account-menu">
              <summary className="nav-pill" aria-label="Open account menu">
                {profile?.name?.split(' ')[0]} <span>· {profile?.role}</span>
              </summary>
              <div className="nav-popover nav-account-popover" role="menu">
                <span className="nav-popover-label">Your account</span>
                <NavLink to="/orders" role="menuitem"><ClipboardList size={15} /> My Orders</NavLink>
                <NavLink to="/reviews" role="menuitem"><MessageSquareText size={15} /> Reviews</NavLink>
                <button type="button" role="menuitem" onClick={signOut}>
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            </details>
          ) : (
            <NavLink to="/signin" className="btn btn-primary btn-sm">Sign in</NavLink>
          )}
        </div>

        <button
          type="button"
          className="nav-burger"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <AnimatePresence mode="wait" initial={false}>
            {menuOpen ? (
              <motion.span
                key="x"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: DURATION.fast }}
              >
                <X size={20} />
              </motion.span>
            ) : (
              <motion.span
                key="menu"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: DURATION.fast }}
              >
                <Menu size={20} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} side="right" title="Menu" className="nav-drawer">
        <div className="nav-mobile-search">
          <Search size={15} />
          <input
            className="nav-mobile-search-input"
            aria-label="Search services or tailors"
            placeholder="Search services or tailors"
            onKeyDown={(e) => {
              if (e.key === 'Enter') { navigate('/services'); setMenuOpen(false); }
            }}
          />
        </div>

        <nav className="nav-mobile-links" aria-label="Primary">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.to === '/'}
              className={({ isActive }) => 'nav-mobile-link' + (isActive ? ' active' : '')}
            >
              <t.icon size={16} strokeWidth={2.2} /> {t.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-mobile-utility">
          {UTILITY_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} className="nav-mobile-link">
              <item.icon size={16} /> {item.label}
            </NavLink>
          ))}
          <NavLink to="/admin" className="nav-mobile-link">
            <LayoutGrid size={16} /> Admin dashboard
          </NavLink>
        </div>

        <div className="nav-mobile-account">
          {isSignedIn ? (
            <>
              <span className="nav-pill">{profile?.name?.split(' ')[0]} · {profile?.role}</span>
              <button type="button" className="btn btn-sm btn-block nav-signout" onClick={signOut}>
                <LogOut size={13} /> Sign out
              </button>
            </>
          ) : (
            <NavLink to="/signin" className="btn btn-primary btn-block">Sign in</NavLink>
          )}
        </div>
      </Drawer>
    </header>
  );
}
