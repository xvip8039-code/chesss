import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  Trophy,
  Flame,
  Archive,
  CheckCircle2,
  Lock,
  Edit3,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ACHIEVEMENTS } from '../data/initialData';
import { storageService } from '../services/storage';

export default function ProfilePage() {
  const { profile, levelInfo, lessons, puzzles, updateUsername, importProfile } = useApp();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.username);
  const [importStatus, setImportStatus] = useState(null); // { ok, msg }
  const fileInputRef = useRef(null);

  function handleSaveName(e) {
    e.preventDefault();
    updateUsername(nameInput);
    setEditingName(false);
  }

  function handleExportJson() {
    const payload = storageService.exportAllData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-academy-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        importProfile(parsed);
        setImportStatus({ ok: true, msg: "Progress muvaffaqiyatli yuklandi!" });
      } catch (err) {
        setImportStatus({ ok: false, msg: err.message || "JSON faylni o'qishda xatolik." });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function downloadArchivedPgn(game) {
    const blob = new Blob([game.pgn || '*'], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game-${game.id}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Shaxsiy Profil</h1>
          <p className="page-subtitle">
            Daraja, yutuqlar, o'yinlar arxivi va progressni ko'chirish
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportJson}>
            <Download size={15} />
            JSON Eksport
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            JSON Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>
      </div>

      {importStatus && (
        <div
          className="card"
          style={{
            marginBottom: 18,
            padding: '12px 16px',
            borderColor: importStatus.ok ? 'var(--accent-emerald)' : 'var(--accent-danger)',
            color: importStatus.ok ? '#34d399' : '#fca5a5',
          }}
        >
          {importStatus.msg}
        </div>
      )}

      {/* Asosiy profil kartasi */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  background: 'var(--accent-emerald-soft)',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '2rem',
                }}
              >
                {levelInfo.current.badge}
              </div>
              <div>
                {editingName ? (
                  <form onSubmit={handleSaveName} style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      className="form-input"
                      style={{ padding: '4px 10px', width: 170 }}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      Saqlash
                    </button>
                  </form>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{profile.username}</h2>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 28, height: 28 }}
                      onClick={() => {
                        setNameInput(profile.username);
                        setEditingName(true);
                      }}
                      title="Ismni tahrirlash"
                    >
                      <Edit3 size={13} />
                    </button>
                  </div>
                )}
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Level {levelInfo.current.level}: <strong>{levelInfo.current.title}</strong>
                </div>
              </div>
            </div>
            <span className="badge badge-gold">
              <Flame size={14} /> {profile.streak} kunlik streak
            </span>
          </div>

          <div style={{ marginBottom: 6, display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
            <span>XP Progress</span>
            <strong>
              {profile.xp} XP {levelInfo.next ? `/ ${levelInfo.next.minXp} XP` : '(Maksimal)'}
            </strong>
          </div>
          <div className="xp-bar-track">
            <div className="xp-bar-fill" style={{ width: `${levelInfo.progressPercent}%` }} />
          </div>
        </div>

        <div className="card grid-2" style={{ gap: 12 }}>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>G'alabalar</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#34d399' }}>
              {profile.stats.wins}
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Jami o'yinlar</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{profile.stats.gamesPlayed}</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Yakunlangan darslar</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>
              {profile.completedLessons.length} / {lessons.length}
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Yechilgan masalalar</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>
              {profile.completedPuzzles.length} / {puzzles.length}
            </div>
          </div>
        </div>
      </div>

      {/* Yutuqlar (Achievements) */}
      <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Trophy size={20} color="#f59e0b" /> Yutuqlar (Achievements)
      </h2>
      <div className="grid-4" style={{ marginBottom: 28 }}>
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = profile.achievements.includes(ach.id);
          return (
            <div
              key={ach.id}
              className="card"
              style={{
                borderColor: unlocked ? 'rgba(245, 158, 11, 0.45)' : undefined,
                opacity: unlocked ? 1 : 0.6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '1.8rem' }}>{ach.icon}</span>
                {unlocked ? (
                  <span className="badge badge-emerald">
                    <CheckCircle2 size={13} /> Ochildi
                  </span>
                ) : (
                  <span className="badge badge-muted">
                    <Lock size={13} /> Yopiq
                  </span>
                )}
              </div>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{ach.title}</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {ach.description}
              </div>
            </div>
          );
        })}
      </div>

      {/* Oxirgi o'yinlar arxivi */}
      <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Archive size={20} color="#10b981" /> Oxirgi o'yinlar arxivi
      </h2>
      <div className="card" style={{ overflowX: 'auto' }}>
        {profile.gameArchive.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)' }}>
            Hozircha saqlangan o'yinlar yo'q. Bot bilan o'ynab ko'ring!
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Sana</th>
                <th>Raqib</th>
                <th>Rang</th>
                <th>Natija</th>
                <th>Yurishlar</th>
                <th>PGN</th>
              </tr>
            </thead>
            <tbody>
              {profile.gameArchive.map((g) => (
                <tr key={g.id}>
                  <td>{new Date(g.date).toLocaleDateString('uz-UZ')}</td>
                  <td>{g.opponent}</td>
                  <td>{g.playerColor === 'w' ? 'Oq' : 'Qora'}</td>
                  <td>
                    <span
                      className={`badge ${
                        g.result === 'win'
                          ? 'badge-emerald'
                          : g.result === 'draw'
                          ? 'badge-blue'
                          : 'badge-danger'
                      }`}
                    >
                      {g.result === 'win' ? "G'alaba" : g.result === 'draw' ? 'Durang' : "Mag'lubiyat"}
                    </span>
                  </td>
                  <td>{g.movesCount}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => downloadArchivedPgn(g)}
                    >
                      <Download size={13} /> .PGN
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
