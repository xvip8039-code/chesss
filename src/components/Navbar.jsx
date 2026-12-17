import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  Puzzle,
  User,
  Shield,
  Volume2,
  VolumeX,
  BookMarked,
  Home,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Navbar() {
  const { profile, levelInfo, toggleSound } = useApp();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">♞</span>
          <span>Chess Academy</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Home size={16} />
            Bosh sahifa
          </NavLink>
          <NavLink to="/lessons" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <BookOpen size={16} />
            Darslar
          </NavLink>
          <NavLink to="/play" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Bot size={16} />
            Bot bilan o'yin
          </NavLink>
          <NavLink to="/puzzles" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Puzzle size={16} />
            Masalalar
          </NavLink>
          <NavLink to="/terms" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <BookMarked size={16} />
            Atamalar
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <User size={16} />
            Profil
          </NavLink>
          <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Shield size={16} />
            Admin
          </NavLink>
        </nav>

        <div className="nav-right">
          <div className="nav-pill" title="Kunlik streak">
            <span>🔥</span>
            <span>{profile.streak} kun</span>
          </div>
          <Link to="/profile" className="nav-pill" title="Joriy daraja va XP">
            <span>{levelInfo.current.badge}</span>
            <span>
              Lvl {levelInfo.current.level} · {levelInfo.current.title}
            </span>
          </Link>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleSound}
            title={profile.soundEnabled ? "Ovozni o'chirish" : 'Ovozni yoqish'}
            aria-label="Ovoz sozlamasi"
          >
            {profile.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
