import React from 'react';
import { Link } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { Play, BookOpen, Puzzle, BookMarked, Trophy, Flame, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function HomePage() {
  const { profile, levelInfo, lessons, puzzles } = useApp();

  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div>
          <span className="badge badge-emerald">
            ♟️ O'zbek tilidagi zamonaviy shaxmat platformasi
          </span>
          <h1 className="hero-title">
            Shaxmatni <span>noldan professional</span> darajagacha o'rganing
          </h1>
          <p className="hero-desc">
            Chess Academy — har bir figura qoidalaridan tortib, Stockfish sun'iy intellektiga qarshi
            jonli o'yinlar, mot masalalari va shaxmat atamalari lug'atini o'z ichiga olgan interaktiv
            o'quv markazi.
          </p>
          <div className="hero-actions">
            <Link to="/play" className="btn btn-primary btn-lg">
              <Play size={18} />
              O'ynashni boshlash
            </Link>
            <Link to="/lessons" className="btn btn-secondary btn-lg">
              <BookOpen size={18} />
              Darslarni ko'rish
            </Link>
          </div>
        </div>

        <div className="hero-board-preview">
          <Chessboard
            options={{
              id: 'hero-preview-board',
              position: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
              allowDragging: false,
              showNotation: true,
              darkSquareStyle: { backgroundColor: '#2d5a47' },
              lightSquareStyle: { backgroundColor: '#cbd5c0' },
            }}
          />
        </div>
      </section>

      {/* Joriy level, kunlik streak va qisqa statistika */}
      <section className="grid-4" style={{ marginBottom: 28 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 600 }}>
              Joriy Level
            </span>
            <span style={{ fontSize: '1.4rem' }}>{levelInfo.current.badge}</span>
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 8 }}>
            Level {levelInfo.current.level}: {levelInfo.current.title}
          </div>
          <div className="xp-bar-track" style={{ marginBottom: 6 }}>
            <div className="xp-bar-fill" style={{ width: `${levelInfo.progressPercent}%` }} />
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {profile.xp} XP
            {levelInfo.next ? ` / ${levelInfo.next.minXp} XP (${levelInfo.next.title})` : ' (Maksimal)'}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 600 }}>
              Kunlik Streak
            </span>
            <Flame size={22} color="#f59e0b" />
          </div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800 }}>
            🔥 {profile.streak} kun
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 6 }}>
            Har kuni kirib mashq qiling va streakni saqlang!
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 600 }}>
              Darslar & Masalalar
            </span>
            <Zap size={22} color="#10b981" />
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>
            {profile.completedLessons.length}/{lessons.length} dars · {profile.completedPuzzles.length}/{puzzles.length} masala
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 6 }}>
            Har bir dars +20 XP, masala +15 XP beradi.
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 600 }}>
              O'yinlar statistikasi
            </span>
            <Trophy size={22} color="#60a5fa" />
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>
            {profile.stats.wins} g'alaba / {profile.stats.gamesPlayed} o'yin
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 6 }}>
            Durang: {profile.stats.draws} · Mag'lubiyat: {profile.stats.losses}
          </div>
        </div>
      </section>

      {/* Asosiy bo'limlar */}
      <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 16 }}>
        Akademiya bo'limlari
      </h2>
      <section className="grid-3">
        <Link to="/lessons" className="card card-interactive">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <span className="badge badge-emerald" style={{ padding: '8px 10px' }}>
              <BookOpen size={20} />
            </span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Interaktiv Darslar</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Piyodadan Shohgacha barcha figuralar, rokirovka, en passant, shox va mot qoidalarini
            amaliy mashqlar bilan o'rganing.
          </p>
        </Link>

        <Link to="/puzzles" className="card card-interactive">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <span className="badge badge-gold" style={{ padding: '8px 10px' }}>
              <Puzzle size={20} />
            </span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Taktik Masalalar</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            1, 2 va 3 yurishda mot masalalarini yechib, taktik ko'rish qobiliyatingizni charxlang va
            XP to'plang.
          </p>
        </Link>

        <Link to="/terms" className="card card-interactive">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <span className="badge badge-blue" style={{ padding: '8px 10px' }}>
              <BookMarked size={20} />
            </span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Shaxmat Atamalari</h3>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Vilka, bog'lash, tsugtsvang, gambit, pat, rokirovka kabi muhim shaxmat terminlari
            ko'rgazmali doskada.
          </p>
        </Link>
      </section>
    </div>
  );
}
