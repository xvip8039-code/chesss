import React, { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { CheckCircle2, HelpCircle, RotateCcw, ArrowRight, Award } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { soundEngine } from '../services/sound';

export default function PuzzlesPage() {
  const { puzzles, profile, completePuzzle } = useApp();
  const [filterMate, setFilterMate] = useState(0); // 0 = barchasi, 1, 2, 3
  const [selectedId, setSelectedId] = useState(puzzles[0]?.id || '');

  const filteredPuzzles = useMemo(() => {
    if (filterMate === 0) return puzzles;
    return puzzles.filter((p) => Number(p.mateIn) === filterMate);
  }, [puzzles, filterMate]);

  const currentPuzzle =
    filteredPuzzles.find((p) => p.id === selectedId) || filteredPuzzles[0] || puzzles[0];

  const [game, setGame] = useState(() => new Chess(currentPuzzle?.fen));
  const [stepIndex, setStepIndex] = useState(0);
  const [status, setStatus] = useState('playing'); // 'playing' | 'solved' | 'wrong'
  const [message, setMessage] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState(null);

  useEffect(() => {
    if (currentPuzzle) {
      setGame(new Chess(currentPuzzle.fen));
      setStepIndex(0);
      setStatus('playing');
      setMessage('');
      setShowHint(false);
      setSelectedSquare(null);
    }
  }, [currentPuzzle]);

  if (!currentPuzzle) {
    return <div className="card">Hozircha masalalar mavjud emas.</div>;
  }

  function resetPuzzle() {
    setGame(new Chess(currentPuzzle.fen));
    setStepIndex(0);
    setStatus('playing');
    setMessage('');
    setShowHint(false);
    setSelectedSquare(null);
  }

  function tryPlayerMove(from, to) {
    if (status === 'solved') return false;

    const copy = new Chess(game.fen());
    let move;
    try {
      move = copy.move({ from, to, promotion: 'q' });
    } catch {
      return false;
    }
    if (!move) return false;

    const expectedUci = currentPuzzle.solution[stepIndex];
    const playedUci = `${from}${to}`;

    // Agar foydalanuvchi to'g'ri yurish qilsa yoki darhol mot qilsa
    const isExactMatch = expectedUci && expectedUci.startsWith(playedUci);
    if (!isExactMatch && !copy.isCheckmate()) {
      soundEngine.playError();
      setStatus('wrong');
      setMessage("Noto'g'ri yurish! Qayta urinib ko'ring.");
      setSelectedSquare(null);
      return false;
    }

    setGame(copy);
    setSelectedSquare(null);
    setShowHint(false);

    // Agar mot bo'lsa yoki yechim tugagan bo'lsa
    if (copy.isCheckmate() || stepIndex + 1 >= currentPuzzle.solution.length) {
      soundEngine.playCheckmate();
      const gained = completePuzzle(currentPuzzle.id);
      setStatus('solved');
      setMessage(
        gained > 0
          ? `Ajoyib! Mot qo'yildi (+${gained} XP)!`
          : "Ajoyib! Masala yechildi (XP avval berilgan)."
      );
      return true;
    }

    // Raqibning javob yurishini avtomatik bajarish
    if (move.captured) soundEngine.playCapture();
    else soundEngine.playCheck();

    const nextReplyUci = currentPuzzle.solution[stepIndex + 1];
    if (nextReplyUci) {
      setTimeout(() => {
        const afterReply = new Chess(copy.fen());
        try {
          const reply = afterReply.move({
            from: nextReplyUci.slice(0, 2),
            to: nextReplyUci.slice(2, 4),
            promotion: nextReplyUci[4] || 'q',
          });
          if (reply) {
            if (reply.captured) soundEngine.playCapture();
            else soundEngine.playMove();
            setGame(afterReply);
            setStepIndex((prev) => prev + 2);
            setStatus('playing');
            setMessage("To'g'ri! Endi keyingi yurishni toping.");
          }
        } catch {
          // ignore
        }
      }, 360);
    }

    return true;
  }

  function handlePieceDrop({ sourceSquare, targetSquare }) {
    if (!targetSquare) return false;
    return tryPlayerMove(sourceSquare, targetSquare);
  }

  function handleSquareClick({ square }) {
    if (status === 'solved') return;
    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }
      const ok = tryPlayerMove(selectedSquare, square);
      if (!ok) {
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

  function goNextPuzzle() {
    const idx = filteredPuzzles.findIndex((p) => p.id === currentPuzzle.id);
    const next = filteredPuzzles[(idx + 1) % filteredPuzzles.length];
    if (next) setSelectedId(next.id);
  }

  const hintMove = currentPuzzle.solution[stepIndex];
  const arrows =
    showHint && hintMove
      ? [
          {
            startSquare: hintMove.slice(0, 2),
            endSquare: hintMove.slice(2, 4),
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
          <h1 className="page-title">Shaxmat Masalalari</h1>
          <p className="page-subtitle">
            1, 2 va 3 yurishda mot masalalarini yeching va +15 XP qo'lga kiriting
          </p>
        </div>
        <span className="badge badge-gold">
          <Award size={15} /> {profile.completedPuzzles.length} / {puzzles.length} yechilgan
        </span>
      </div>

      {/* Filtr tugmalari */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {[
          { label: 'Barchasi', val: 0 },
          { label: '1 yurishda mot', val: 1 },
          { label: '2 yurishda mot', val: 2 },
          { label: '3 yurishda mot', val: 3 },
        ].map((item) => (
          <button
            key={item.val}
            type="button"
            className={`btn btn-sm ${filterMate === item.val ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterMate(item.val)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Doska */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{currentPuzzle.title}</h2>
              <span className="badge badge-gold" style={{ marginTop: 4 }}>
                {currentPuzzle.difficulty}
              </span>
            </div>
            {profile.completedPuzzles.includes(currentPuzzle.id) && (
              <span className="badge badge-emerald">
                <CheckCircle2 size={14} /> Yechilgan
              </span>
            )}
          </div>

          <div style={{ maxWidth: 460, margin: '0 auto 16px', borderRadius: 10, overflow: 'hidden' }}>
            <Chessboard
              options={{
                id: `puzzle-board-${currentPuzzle.id}`,
                position: game.fen(),
                onPieceDrop: handlePieceDrop,
                onSquareClick: handleSquareClick,
                arrows,
                squareStyles,
                darkSquareStyle: { backgroundColor: '#2d5a47' },
                lightSquareStyle: { backgroundColor: '#cbd5c0' },
              }}
            />
          </div>

          {message && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                marginBottom: 12,
                fontWeight: 600,
                fontSize: '0.9rem',
                background:
                  status === 'solved'
                    ? 'var(--accent-emerald-soft)'
                    : status === 'wrong'
                    ? 'var(--accent-danger-soft)'
                    : 'var(--accent-blue-soft)',
                color:
                  status === 'solved'
                    ? '#34d399'
                    : status === 'wrong'
                    ? '#fca5a5'
                    : '#93c5fd',
              }}
            >
              {message}
            </div>
          )}

          {showHint && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                marginBottom: 12,
                fontSize: '0.88rem',
                background: 'var(--accent-gold-soft)',
                color: '#fcd34d',
              }}
            >
              💡 {currentPuzzle.hint}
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
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetPuzzle}>
              <RotateCcw size={15} />
              Qayta boshlash
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={goNextPuzzle}>
              Keyingi masala
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* Masalalar ro'yxati */}
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 14 }}>
            Masalalar ro'yxati ({filteredPuzzles.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredPuzzles.map((p, index) => {
              const done = profile.completedPuzzles.includes(p.id);
              const active = p.id === currentPuzzle.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: active ? '1px solid var(--accent-emerald)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--accent-emerald-soft)' : 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    textAlign: 'left',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                      #{index + 1} · {p.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {p.difficulty}
                    </div>
                  </div>
                  {done ? (
                    <CheckCircle2 size={18} color="#10b981" />
                  ) : (
                    <span className="badge badge-muted">+15 XP</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
