import React, { useState } from 'react';
import {
  Shield,
  LogOut,
  Users,
  Bot,
  BookOpen,
  Puzzle,
  History,
  Plus,
  Trash2,
  Edit,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function AdminPage() {
  const {
    adminSession,
    loginAdmin,
    logoutAdmin,
    visits,
    profile,
    bots,
    lessons,
    puzzles,
    adminLogs,
    saveBotsList,
    saveLessonsList,
    savePuzzlesList,
  } = useApp();

  const [loginInput, setLoginInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('stats'); // 'stats' | 'bots' | 'lessons' | 'puzzles' | 'logs'

  // Bot form
  const [editingBotId, setEditingBotId] = useState(null);
  const [botForm, setBotForm] = useState({
    name: '',
    levelLabel: "O'rtacha",
    depth: 5,
    skillLevel: 8,
    unlockXp: 0,
    avatar: '🤖',
    description: '',
  });

  // Dars tahrirlash
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [lessonForm, setLessonForm] = useState({
    title: '',
    category: 'Figuralar',
    summary: '',
    prompt: '',
    startFen: '',
    solutionMove: '',
  });

  // Masala qo'shish/tahrirlash
  const [editingPuzzleId, setEditingPuzzleId] = useState(null);
  const [puzzleForm, setPuzzleForm] = useState({
    title: '',
    mateIn: 1,
    fen: '',
    solutionStr: '',
    hint: '',
  });

  function handleLogin(e) {
    e.preventDefault();
    const ok = loginAdmin(loginInput.trim(), passInput);
    if (!ok) {
      setLoginError("Login yoki parol noto'g'ri! (salom / 0000)");
    } else {
      setLoginError('');
    }
  }

  if (!adminSession.loggedIn) {
    return (
      <div style={{ maxWidth: 420, margin: '40px auto' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Shield size={24} color="#10b981" />
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Admin Panelga kirish</h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 18 }}>
            Boshqaruv paneliga kirish uchun login va parolni kiriting.
          </p>

          {loginError && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'var(--accent-danger-soft)',
                color: '#fca5a5',
                fontSize: '0.88rem',
                marginBottom: 14,
              }}
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Login</label>
              <input
                type="text"
                className="form-input"
                placeholder="salom"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Parol</label>
              <input
                type="password"
                className="form-input"
                placeholder="••••"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Kirish
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Bot CRUD
  function handleSaveBot(e) {
    e.preventDefault();
    if (editingBotId) {
      const next = bots.map((b) =>
        b.id === editingBotId
          ? {
              ...b,
              ...botForm,
              depth: Number(botForm.depth),
              skillLevel: Number(botForm.skillLevel),
              unlockXp: Number(botForm.unlockXp),
            }
          : b
      );
      saveBotsList(next, `Bot tahrirlandi: ${botForm.name}`);
      setEditingBotId(null);
    } else {
      const newBot = {
        id: `bot-${Date.now()}`,
        ...botForm,
        depth: Number(botForm.depth),
        skillLevel: Number(botForm.skillLevel),
        unlockXp: Number(botForm.unlockXp),
      };
      saveBotsList([...bots, newBot], `Yangi bot qo'shildi: ${botForm.name}`);
    }
    setBotForm({
      name: '',
      levelLabel: "O'rtacha",
      depth: 5,
      skillLevel: 8,
      unlockXp: 0,
      avatar: '🤖',
      description: '',
    });
  }

  function startEditBot(bot) {
    setEditingBotId(bot.id);
    setBotForm({
      name: bot.name,
      levelLabel: bot.levelLabel,
      depth: bot.depth,
      skillLevel: bot.skillLevel ?? 8,
      unlockXp: bot.unlockXp,
      avatar: bot.avatar || '🤖',
      description: bot.description || '',
    });
  }

  function deleteBot(bot) {
    if (bots.length <= 1) return;
    const next = bots.filter((b) => b.id !== bot.id);
    saveBotsList(next, `Bot o'chirildi: ${bot.name}`);
  }

  // Dars tahrirlash
  function startEditLesson(lesson) {
    setEditingLessonId(lesson.id);
    setLessonForm({
      title: lesson.title,
      category: lesson.category,
      summary: lesson.summary,
      prompt: lesson.exercise?.prompt || '',
      startFen: lesson.exercise?.startFen || '',
      solutionMove: lesson.exercise?.solutionMoves?.[0] || '',
    });
  }

  function handleSaveLesson(e) {
    e.preventDefault();
    if (!editingLessonId) return;
    const next = lessons.map((l) =>
      l.id === editingLessonId
        ? {
            ...l,
            title: lessonForm.title,
            category: lessonForm.category,
            summary: lessonForm.summary,
            exercise: {
              ...l.exercise,
              prompt: lessonForm.prompt,
              startFen: lessonForm.startFen,
              solutionMoves: [lessonForm.solutionMove.trim()],
            },
          }
        : l
    );
    saveLessonsList(next, `Dars tahrirlandi: ${lessonForm.title}`);
    setEditingLessonId(null);
  }

  // Masala CRUD
  function handleSavePuzzle(e) {
    e.preventDefault();
    const solution = puzzleForm.solutionStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const mateIn = Number(puzzleForm.mateIn);
    const difficulty = `${mateIn} yurishda mot`;

    if (editingPuzzleId) {
      const next = puzzles.map((p) =>
        p.id === editingPuzzleId
          ? {
              ...p,
              title: puzzleForm.title,
              mateIn,
              difficulty,
              fen: puzzleForm.fen.trim(),
              solution,
              hint: puzzleForm.hint,
            }
          : p
      );
      savePuzzlesList(next, `Masala tahrirlandi: ${puzzleForm.title}`);
      setEditingPuzzleId(null);
    } else {
      const newPuzzle = {
        id: `puzzle-${Date.now()}`,
        title: puzzleForm.title,
        mateIn,
        difficulty,
        fen: puzzleForm.fen.trim(),
        solution,
        hint: puzzleForm.hint,
      };
      savePuzzlesList([...puzzles, newPuzzle], `Yangi masala qo'shildi: ${puzzleForm.title}`);
    }
    setPuzzleForm({ title: '', mateIn: 1, fen: '', solutionStr: '', hint: '' });
  }

  function startEditPuzzle(p) {
    setEditingPuzzleId(p.id);
    setPuzzleForm({
      title: p.title,
      mateIn: p.mateIn,
      fen: p.fen,
      solutionStr: p.solution.join(', '),
      hint: p.hint,
    });
  }

  function deletePuzzle(p) {
    const next = puzzles.filter((item) => item.id !== p.id);
    savePuzzlesList(next, `Masala o'chirildi: ${p.title}`);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Boshqaruv Paneli</h1>
          <p className="page-subtitle">
            Tashriflar statistikasi, botlar, darslar, masalalar va o'zgarishlar jurnali
          </p>
        </div>
        <button type="button" className="btn btn-danger btn-sm" onClick={logoutAdmin}>
          <LogOut size={15} />
          Chiqish
        </button>
      </div>

      {/* Tablar */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
        {[
          { id: 'stats', label: 'Statistika', icon: Users },
          { id: 'bots', label: 'Botlar', icon: Bot },
          { id: 'lessons', label: 'Darslar', icon: BookOpen },
          { id: 'puzzles', label: 'Masalalar', icon: Puzzle },
          { id: 'logs', label: `O'zgarishlar tarixi (${adminLogs.length})`, icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab(t.id)}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. Statistika */}
      {tab === 'stats' && (
        <div>
          <div className="grid-4" style={{ marginBottom: 20 }}>
            <div className="card">
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Saytga jami tashriflar
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#34d399', marginTop: 6 }}>
                {visits.total}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Oxirgi tashrif: {visits.lastVisit ? new Date(visits.lastVisit).toLocaleString('uz-UZ') : '-'}
              </div>
            </div>

            <div className="card">
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Bajarilgan darslar
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>
                {profile.completedLessons.length} / {lessons.length}
              </div>
            </div>

            <div className="card">
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Yechilgan masalalar
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>
                {profile.completedPuzzles.length} / {puzzles.length}
              </div>
            </div>

            <div className="card">
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                O'tkazilgan o'yinlar
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: 6 }}>
                {profile.stats.gamesPlayed}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                G'alaba: {profile.stats.wins} · Durang: {profile.stats.draws}
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 10 }}>
              Joriy foydalanuvchi holati
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Foydalanuvchi: <strong>{profile.username}</strong> · Joriy XP: <strong>{profile.xp}</strong> ·
              Kunlik streak: <strong>{profile.streak} kun</strong> · Oxirgi faollik: <strong>{profile.lastActiveDate}</strong>
            </p>
          </div>
        </div>
      )}

      {/* 2. Botlar boshqaruvi */}
      {tab === 'bots' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 14 }}>
              {editingBotId ? 'Botni tahrirlash' : "Yangi bot qo'shish"}
            </h3>
            <form onSubmit={handleSaveBot}>
              <div className="form-group">
                <label className="form-label">Bot nomi</label>
                <input
                  type="text"
                  className="form-input"
                  value={botForm.name}
                  onChange={(e) => setBotForm({ ...botForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Daraja nomi</label>
                  <input
                    type="text"
                    className="form-input"
                    value={botForm.levelLabel}
                    onChange={(e) => setBotForm({ ...botForm, levelLabel: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Avatar (emoji)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={botForm.avatar}
                    onChange={(e) => setBotForm({ ...botForm, avatar: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid-3" style={{ gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Depth (1-18)</label>
                  <input
                    type="number"
                    min="1"
                    max="18"
                    className="form-input"
                    value={botForm.depth}
                    onChange={(e) => setBotForm({ ...botForm, depth: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skill (0-20)</label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    className="form-input"
                    value={botForm.skillLevel}
                    onChange={(e) => setBotForm({ ...botForm, skillLevel: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Ochiladigan XP</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={botForm.unlockXp}
                    onChange={(e) => setBotForm({ ...botForm, unlockXp: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Tavsif</label>
                <input
                  type="text"
                  className="form-input"
                  value={botForm.description}
                  onChange={(e) => setBotForm({ ...botForm, description: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary">
                  <Plus size={15} /> {editingBotId ? 'Saqlash' : "Qo'shish"}
                </button>
                {editingBotId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditingBotId(null)}
                  >
                    Bekor qilish
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 6 }}>
              Mavjud botlar ({bots.length})
            </h3>
            {bots.map((b) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {b.avatar} {b.name}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {b.levelLabel} · Depth: {b.depth} · Ochilish: {b.unlockXp} XP
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => startEditBot(b)}
                    title="Tahrirlash"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => deleteBot(b)}
                    title="O'chirish"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Darslar boshqaruvi */}
      {tab === 'lessons' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 14 }}>
              {editingLessonId ? 'Darsni tahrirlash' : "Tahrirlash uchun o'ngdan dars tanlang"}
            </h3>
            {editingLessonId && (
              <form onSubmit={handleSaveLesson}>
                <div className="form-group">
                  <label className="form-label">Sarlavha</label>
                  <input
                    type="text"
                    className="form-input"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Qisqacha mazmun</label>
                  <textarea
                    rows={2}
                    className="form-textarea"
                    value={lessonForm.summary}
                    onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Mashq sharti</label>
                  <input
                    type="text"
                    className="form-input"
                    value={lessonForm.prompt}
                    onChange={(e) => setLessonForm({ ...lessonForm, prompt: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Boshlang'ich FEN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={lessonForm.startFen}
                    onChange={(e) => setLessonForm({ ...lessonForm, startFen: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">To'g'ri yurish (UCI, masalan: e4d5)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={lessonForm.solutionMove}
                    onChange={(e) => setLessonForm({ ...lessonForm, solutionMove: e.target.value })}
                    required
                  />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn-primary">
                    Saqlash
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditingLessonId(null)}
                  >
                    Bekor qilish
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 6 }}>
              Darslar ({lessons.length})
            </h3>
            {lessons.map((l) => (
              <div
                key={l.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {l.icon} {l.title}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {l.category}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => startEditLesson(l)}
                >
                  <Edit size={13} /> Tahrirlash
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Masalalar boshqaruvi */}
      {tab === 'puzzles' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 14 }}>
              {editingPuzzleId ? 'Masalani tahrirlash' : "Yangi masala qo'shish"}
            </h3>
            <form onSubmit={handleSavePuzzle}>
              <div className="form-group">
                <label className="form-label">Masala nomi</label>
                <input
                  type="text"
                  className="form-input"
                  value={puzzleForm.title}
                  onChange={(e) => setPuzzleForm({ ...puzzleForm, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Necha yurishda mot</label>
                <select
                  className="form-select"
                  value={puzzleForm.mateIn}
                  onChange={(e) => setPuzzleForm({ ...puzzleForm, mateIn: e.target.value })}
                >
                  <option value={1}>1 yurishda mot</option>
                  <option value={2}>2 yurishda mot</option>
                  <option value={3}>3 yurishda mot</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">FEN</label>
                <input
                  type="text"
                  className="form-input"
                  value={puzzleForm.fen}
                  onChange={(e) => setPuzzleForm({ ...puzzleForm, fen: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Yechim yurishlari (vergul bilan, UCI: d1d8, ...)</label>
                <input
                  type="text"
                  className="form-input"
                  value={puzzleForm.solutionStr}
                  onChange={(e) => setPuzzleForm({ ...puzzleForm, solutionStr: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Maslahat matni</label>
                <input
                  type="text"
                  className="form-input"
                  value={puzzleForm.hint}
                  onChange={(e) => setPuzzleForm({ ...puzzleForm, hint: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary">
                  <Plus size={15} /> {editingPuzzleId ? 'Saqlash' : "Qo'shish"}
                </button>
                {editingPuzzleId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditingPuzzleId(null)}
                  >
                    Bekor qilish
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 6 }}>
              Masalalar ({puzzles.length})
            </h3>
            {puzzles.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700 }}>{p.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {p.difficulty}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => startEditPuzzle(p)}
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => deletePuzzle(p)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. O'zgarishlar tarixi (Log) */}
      {tab === 'logs' && (
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 12 }}>
            Admin o'zgarishlar jurnali (Log)
          </h3>
          {adminLogs.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)' }}>Hozircha yozuvlar yo'q.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vaqt</th>
                  <th>Bo'lim</th>
                  <th>Tafsilot</th>
                </tr>
              </thead>
              <tbody>
                {adminLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.timestamp).toLocaleString('uz-UZ')}</td>
                    <td>
                      <span className="badge badge-blue">{log.action}</span>
                    </td>
                    <td>{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
