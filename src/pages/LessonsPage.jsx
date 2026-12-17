import React, { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { CheckCircle2, HelpCircle, RotateCcw, Award } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { soundEngine } from '../services/sound';

export default function LessonsPage() {
  const { lessons, profile, completeLesson } = useApp();
  const [selectedId, setSelectedId] = useState(lessons[0]?.id || '');
  const selectedLesson = lessons.find((l) => l.id === selectedId) || lessons[0];

  const [game, setGame] = useState(() => new Chess(selectedLesson?.exercise?.startFen));
  const [status, setStatus] = useState('idle'); // 'idle' | 'success' | 'wrong'
  const [statusMsg, setStatusMsg] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState(null);

  useEffect(() => {
    if (selectedLesson?.exercise?.startFen) {
      setGame(new Chess(selectedLesson.exercise.startFen));
      setStatus('idle');
      setStatusMsg('');
      setShowHint(false);
      setSelectedSquare(null);
    }
  }, [selectedLesson]);

  if (!selectedLesson) {
    return <div className="card">Hozircha darslar mavjud emas.</div>;
  }

  const isCompleted = profile.completedLessons.includes(selectedLesson.id);

  function resetExercise() {
    setGame(new Chess(selectedLesson.exercise.startFen));
    setStatus('idle');
    setStatusMsg('');
    setShowHint(false);
    setSelectedSquare(null);
  }

  function tryMove(from, to) {
    if (status === 'success') return false;
    const copy = new Chess(game.fen());
    let move;
    try {
      move = copy.move({ from, to, promotion: 'q' });
    } catch {
      return false;
    }
    if (!move) return false;

    const uci = `${from}${to}`;
    const expected = selectedLesson.exercise.solutionMoves || [];
    const isCorrect = expected.some((sol) => sol.startsWith(uci));

    if (isCorrect) {
      setGame(copy);
      setSelectedSquare(null);
      if (copy.isCheckmate()) {
        soundEngine.playCheckmate();
      } else {
        soundEngine.playSuccess();
      }
      const gained = completeLesson(selectedLesson.id);
      setStatus('success');
      setStatusMsg(
        gained > 0
          ? `Barakalla! Dars muvaffaqiyatli yakunlandi (+${gained} XP)!`
          : "To'g'ri yurish! Dars yakunlandi (XP avval berilgan)."
      );
      return true;
    } else {
      soundEngine.playError();
      setStatus('wrong');
      setStatusMsg("Bu yurish mashq shartiga mos emas. Yana urinib ko'ring!");
      setSelectedSquare(null);
      return false;
    }
  }

  function handlePieceDrop({ sourceSquare, targetSquare }) {
    if (!targetSquare) return false;
    return tryMove(sourceSquare, targetSquare);
  }

  function handleSquareClick({ square }) {
    if (status === 'success') return;
    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }
      const moved = tryMove(selectedSquare, square);
      if (!moved) {
        const piece = game.get(square);
        if (piece && piece.color === game.turn()) {
          setSelectedSquare(square);
        } else {
          setSelectedSquare(null);
        }
      }
    } else {
      const piece = game.get(square);
      if (piece && piece.color === game.turn()) {
        setSelectedSquare(square);
      }
    }
  }

  const hintArrows =
    showHint && selectedLesson.exercise.solutionMoves?.[0]
      ? [
          {
            startSquare: selectedLesson.exercise.solutionMoves[0].slice(0, 2),
            endSquare: selectedLesson.exercise.solutionMoves[0].slice(2, 4),
            color: 'rgba(245, 158, 11, 0.85)',
          },
        ]
      : [];

  const squareStyles = selectedSquare
    ? { [selectedSquare]: { backgroundColor: 'rgba(16, 185, 129, 0.45)' } }
    : {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Shaxmat Darslari</h1>
          <p className="page-subtitle">
            Har bir figura va maxsus qoidalarni interaktiv mashqlar orqali o'rganing (+20 XP)
          </p>
        </div>
        <span className="badge badge-emerald">
          <Award size={15} /> {profile.completedLessons.length} / {lessons.length} bajarildi
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20, alignItems: 'start' }}>
        {/* Darslar ro'yxati */}
        <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {lessons.map((lesson) => {
            const done = profile.completedLessons.includes(lesson.id);
            const active = lesson.id === selectedLesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setSelectedId(lesson.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: active ? '1px solid var(--accent-emerald)' : '1px solid var(--border-subtle)',
                  background: active ? 'var(--accent-emerald-soft)' : 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '1.3rem' }}>{lesson.icon}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{lesson.title}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {lesson.category}
                    </div>
                  </div>
                </div>
                {done && <CheckCircle2 size={18} color="#10b981" />}
              </button>
            );
          })}
        </div>

        {/* Tanlangan dars va interaktiv mashq */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '1.8rem' }}>{selectedLesson.icon}</span>
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{selectedLesson.title}</h2>
                <span className="badge badge-muted">{selectedLesson.category}</span>
              </div>
            </div>
            {isCompleted && (
              <span className="badge badge-emerald">
                <CheckCircle2 size={14} /> Yakunlangan (+20 XP)
              </span>
            )}
          </div>

          <p style={{ color: 'var(--text-primary)', fontWeight: 500, marginBottom: 14 }}>
            {selectedLesson.summary}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 22 }}>
            {selectedLesson.content.map((para, i) => (
              <p key={i} style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                {para}
              </p>
            ))}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', marginBottom: 20 }} />

          <div className="grid-2" style={{ alignItems: 'center' }}>
            <div>
              <span className="badge badge-gold" style={{ marginBottom: 10 }}>
                Amaliy mashq
              </span>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 10 }}>
                {selectedLesson.exercise.prompt}
              </h3>

              {statusMsg && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    marginBottom: 14,
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    background:
                      status === 'success' ? 'var(--accent-emerald-soft)' : 'var(--accent-danger-soft)',
                    color: status === 'success' ? '#34d399' : '#fca5a5',
                    border: `1px solid ${status === 'success' ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
                  }}
                >
                  {statusMsg}
                </div>
              )}

              {showHint && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    marginBottom: 14,
                    fontSize: '0.88rem',
                    background: 'var(--accent-gold-soft)',
                    color: '#fcd34d',
                  }}
                >
                  💡 Maslahat: {selectedLesson.exercise.hint}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowHint((v) => !v)}
                >
                  <HelpCircle size={15} />
                  Maslahat
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={resetExercise}>
                  <RotateCcw size={15} />
                  Qayta boshlash
                </button>
              </div>
            </div>

            <div style={{ maxWidth: 360, width: '100%', margin: '0 auto', borderRadius: 10, overflow: 'hidden' }}>
              <Chessboard
                options={{
                  id: `lesson-board-${selectedLesson.id}`,
                  position: game.fen(),
                  onPieceDrop: handlePieceDrop,
                  onSquareClick: handleSquareClick,
                  arrows: hintArrows,
                  squareStyles,
                  darkSquareStyle: { backgroundColor: '#2d5a47' },
                  lightSquareStyle: { backgroundColor: '#cbd5c0' },
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
