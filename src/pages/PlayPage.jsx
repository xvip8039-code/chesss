import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import {
  Play,
  Lightbulb,
  Undo2,
  Download,
  Flag,
  ChevronLeft,
  ChevronRight,
  Lock,
  Clock,
  Archive,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { stockfishService } from '../services/stockfish';
import { soundEngine } from '../services/sound';

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const PIECE_UNICODE = {
  w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕' },
  b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛' },
};

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getCapturedAndMaterial(fen) {
  const chess = new Chess(fen);
  const startCounts = {
    w: { p: 8, n: 2, b: 2, r: 2, q: 1 },
    b: { p: 8, n: 2, b: 2, r: 2, q: 1 },
  };
  const currentCounts = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0 },
  };

  let whiteScore = 0;
  let blackScore = 0;

  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq) continue;
      if (sq.type !== 'k') {
        currentCounts[sq.color][sq.type] += 1;
        if (sq.color === 'w') whiteScore += PIECE_VALUES[sq.type];
        else blackScore += PIECE_VALUES[sq.type];
      }
    }
  }

  // Oq tomon qo'lga kiritgan qora figuralar va aksincha
  const capturedByWhite = [];
  const capturedByBlack = [];

  for (const type of ['q', 'r', 'b', 'n', 'p']) {
    const lostBlack = Math.max(0, startCounts.b[type] - currentCounts.b[type]);
    for (let i = 0; i < lostBlack; i++) capturedByWhite.push(PIECE_UNICODE.b[type]);

    const lostWhite = Math.max(0, startCounts.w[type] - currentCounts.w[type]);
    for (let i = 0; i < lostWhite; i++) capturedByBlack.push(PIECE_UNICODE.w[type]);
  }

  const diff = whiteScore - blackScore;
  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: diff > 0 ? diff : 0,
    blackAdvantage: diff < 0 ? Math.abs(diff) : 0,
  };
}

function playMoveSound(move, chessInstance) {
  if (chessInstance.isCheckmate()) {
    soundEngine.playCheckmate();
  } else if (chessInstance.isCheck()) {
    soundEngine.playCheck();
  } else if (move.san.startsWith('O-O')) {
    soundEngine.playCastle();
  } else if (move.captured) {
    soundEngine.playCapture();
  } else {
    soundEngine.playMove();
  }
}

export default function PlayPage() {
  const { bots, profile, recordGameResult } = useApp();

  // Sozlamalar
  const [selectedBotId, setSelectedBotId] = useState(bots[0]?.id || '');
  const [colorChoice, setColorChoice] = useState('w'); // 'w' | 'b' | 'random'
  const [timeMinutes, setTimeMinutes] = useState(5); // 1 | 5 | 10

  // O'yin holati
  const [gameStarted, setGameStarted] = useState(false);
  const [playerColor, setPlayerColor] = useState('w');
  const [historyFens, setHistoryFens] = useState([new Chess().fen()]);
  const [historySans, setHistorySans] = useState([]);
  const [viewIndex, setViewIndex] = useState(0);

  const [whiteTime, setWhiteTime] = useState(300);
  const [blackTime, setBlackTime] = useState(300);
  const [gameOverInfo, setGameOverInfo] = useState(null); // { outcome, title, subtitle, xpGain }
  const [archived, setArchived] = useState(false);

  const [botThinking, setBotThinking] = useState(false);
  const [hintArrow, setHintArrow] = useState(null);
  const [evalScore, setEvalScore] = useState({ cp: 0, mate: null });
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null); // { from, to }

  const chessRef = useRef(new Chess());
  const selectedBot = bots.find((b) => b.id === selectedBotId) || bots[0];

  const liveFen = historyFens[historyFens.length - 1];
  const displayedFen = historyFens[viewIndex] || liveFen;
  const isViewingHistory = viewIndex < historyFens.length - 1;

  // Eval bar foizi (Oqlar pastdan yuqoriga)
  const evalPercentWhite = useMemo(() => {
    if (evalScore.mate !== null) {
      return evalScore.mate > 0 ? 96 : 4;
    }
    const clamped = Math.max(-1000, Math.min(1000, evalScore.cp));
    return Math.round(50 + (clamped / 1000) * 45);
  }, [evalScore]);

  const evalLabel = useMemo(() => {
    if (evalScore.mate !== null) {
      return `M${Math.abs(evalScore.mate)}`;
    }
    const pawns = (evalScore.cp / 100).toFixed(1);
    return evalScore.cp > 0 ? `+${pawns}` : `${pawns}`;
  }, [evalScore]);

  const materialInfo = useMemo(() => getCapturedAndMaterial(displayedFen), [displayedFen]);

  // Stockfish baholash (Eval Bar)
  const updateEvaluation = useCallback(async (fen) => {
    const res = await stockfishService.evaluate(fen, 9);
    if (!res.fallback) {
      setEvalScore({ cp: res.cp, mate: res.mate });
    }
  }, []);

  const finishGame = useCallback(
    (outcome, title, subtitle) => {
      if (gameOverInfo) return;
      const movesCount = Math.ceil(chessRef.current.history().length / 2);
      const pgn = chessRef.current.pgn();
      const xpGain = recordGameResult({
        outcome,
        opponent: selectedBot?.name || 'Stockfish Bot',
        playerColor,
        movesCount,
        pgn,
        reason: subtitle,
      });
      setArchived(true);
      setGameOverInfo({ outcome, title, subtitle, xpGain });
    },
    [gameOverInfo, playerColor, recordGameResult, selectedBot]
  );

  // O'yin tugashini tekshirish
  const checkGameEnd = useCallback(
    (chess) => {
      if (chess.isCheckmate()) {
        const winner = chess.turn() === 'w' ? 'b' : 'w';
        const outcome = winner === playerColor ? 'win' : 'loss';
        finishGame(
          outcome,
          outcome === 'win' ? "G'alaba! Mot qo'ydingiz!" : "Mag'lubiyat! Bot mot qildi",
          'Mot (Checkmate)'
        );
        return true;
      }
      if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
        soundEngine.playGameEnd();
        finishGame('draw', 'Durang!', chess.isStalemate() ? 'Pat (Stalemate)' : 'Durang');
        return true;
      }
      return false;
    },
    [finishGame, playerColor]
  );

  // Bot yurishi
  const triggerBotMove = useCallback(async () => {
    if (!gameStarted || gameOverInfo) return;
    const chess = chessRef.current;
    if (chess.turn() === playerColor || chess.isGameOver()) return;

    setBotThinking(true);
    const depth = selectedBot?.depth || 4;
    const skill = selectedBot?.skillLevel ?? 5;

    const res = await stockfishService.getBestMove(chess.fen(), depth, skill);
    setBotThinking(false);

    if (chessRef.current.isGameOver() || gameOverInfo) return;

    let moveObj = null;
    if (res.bestMove) {
      try {
        moveObj = chess.move({
          from: res.bestMove.slice(0, 2),
          to: res.bestMove.slice(2, 4),
          promotion: res.bestMove[4] || 'q',
        });
      } catch {
        moveObj = null;
      }
    }

    // Fallback: agar worker javob bermasa tasodifiy qonuniy yurish
    if (!moveObj) {
      const legal = chess.moves({ verbose: true });
      if (legal.length > 0) {
        const pick = legal[Math.floor(Math.random() * legal.length)];
        moveObj = chess.move(pick);
      }
    }

    if (moveObj) {
      playMoveSound(moveObj, chess);
      setHistoryFens((prev) => {
        const next = [...prev, chess.fen()];
        setViewIndex(next.length - 1);
        return next;
      });
      setHistorySans((prev) => [...prev, moveObj.san]);
      setHintArrow(null);
      updateEvaluation(chess.fen());
      checkGameEnd(chess);
    }
  }, [checkGameEnd, gameOverInfo, gameStarted, playerColor, selectedBot, updateEvaluation]);

  // Shaxmat soati
  useEffect(() => {
    if (!gameStarted || gameOverInfo) return;

    const timer = setInterval(() => {
      const turn = chessRef.current.turn();
      if (turn === 'w') {
        setWhiteTime((prev) => {
          if (prev <= 1) {
            const outcome = playerColor === 'w' ? 'loss' : 'win';
            soundEngine.playGameEnd();
            finishGame(
              outcome,
              outcome === 'win' ? "G'alaba! Raqib vaqti tugadi" : "Mag'lubiyat! Vaqtingiz tugadi",
              'Vaqt tugadi'
            );
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev <= 1) {
            const outcome = playerColor === 'b' ? 'loss' : 'win';
            soundEngine.playGameEnd();
            finishGame(
              outcome,
              outcome === 'win' ? "G'alaba! Raqib vaqti tugadi" : "Mag'lubiyat! Vaqtingiz tugadi",
              'Vaqt tugadi'
            );
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [finishGame, gameOverInfo, gameStarted, playerColor]);

  // Klaviatura <- / -> tugmalari bilan yurishlar tarixini ko'rish
  useEffect(() => {
    function onKeyDown(e) {
      if (!gameStarted) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setViewIndex((idx) => Math.max(0, idx - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setViewIndex((idx) => Math.min(historyFens.length - 1, idx + 1));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameStarted, historyFens.length]);

  function startNewGame() {
    if (selectedBot && profile.xp < selectedBot.unlockXp) return;

    const resolvedColor =
      colorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : colorChoice;

    const fresh = new Chess();
    chessRef.current = fresh;

    setPlayerColor(resolvedColor);
    setHistoryFens([fresh.fen()]);
    setHistorySans([]);
    setViewIndex(0);
    setWhiteTime(timeMinutes * 60);
    setBlackTime(timeMinutes * 60);
    setGameOverInfo(null);
    setArchived(false);
    setHintArrow(null);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setEvalScore({ cp: 0, mate: null });
    setGameStarted(true);

    if (resolvedColor === 'b') {
      setTimeout(() => {
        triggerBotMove();
      }, 300);
    }
  }

  // Agar o'yin boshida playerColor === 'b' bo'lsa va bot hali yurmagan bo'lsa
  useEffect(() => {
    if (gameStarted && !gameOverInfo && chessRef.current.turn() !== playerColor && !botThinking) {
      triggerBotMove();
    }
  }, [botThinking, gameOverInfo, gameStarted, playerColor, triggerBotMove]);

  function executePlayerMove(from, to, promotion = 'q') {
    const chess = chessRef.current;
    if (!gameStarted || gameOverInfo || isViewingHistory || chess.turn() !== playerColor) {
      return false;
    }

    let moveObj;
    try {
      moveObj = chess.move({ from, to, promotion });
    } catch {
      return false;
    }
    if (!moveObj) return false;

    playMoveSound(moveObj, chess);
    setHistoryFens((prev) => {
      const next = [...prev, chess.fen()];
      setViewIndex(next.length - 1);
      return next;
    });
    setHistorySans((prev) => [...prev, moveObj.san]);
    setHintArrow(null);
    setSelectedSquare(null);
    updateEvaluation(chess.fen());

    const ended = checkGameEnd(chess);
    if (!ended) {
      setTimeout(() => {
        triggerBotMove();
      }, 220);
    }
    return true;
  }

  function needsPromotion(from, to) {
    const chess = chessRef.current;
    const piece = chess.get(from);
    if (!piece || piece.type !== 'p') return false;
    const targetRank = to[1];
    return (piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1');
  }

  function isLegalCandidate(from, to) {
    const moves = chessRef.current.moves({ square: from, verbose: true });
    return moves.some((m) => m.to === to);
  }

  function handlePieceDrop({ sourceSquare, targetSquare }) {
    if (!targetSquare || !gameStarted || gameOverInfo || isViewingHistory || botThinking) {
      return false;
    }
    if (chessRef.current.turn() !== playerColor) return false;

    if (needsPromotion(sourceSquare, targetSquare) && isLegalCandidate(sourceSquare, targetSquare)) {
      setPendingPromotion({ from: sourceSquare, to: targetSquare });
      return false;
    }

    return executePlayerMove(sourceSquare, targetSquare);
  }

  function handleSquareClick({ square }) {
    if (!gameStarted || gameOverInfo || isViewingHistory || botThinking) return;
    if (chessRef.current.turn() !== playerColor) return;

    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }
      if (needsPromotion(selectedSquare, square) && isLegalCandidate(selectedSquare, square)) {
        setPendingPromotion({ from: selectedSquare, to: square });
        setSelectedSquare(null);
        return;
      }
      const moved = executePlayerMove(selectedSquare, square);
      if (!moved) {
        const piece = chessRef.current.get(square);
        if (piece && piece.color === playerColor) {
          setSelectedSquare(square);
        } else {
          setSelectedSquare(null);
        }
      }
    } else {
      const piece = chessRef.current.get(square);
      if (piece && piece.color === playerColor) {
        setSelectedSquare(square);
      }
    }
  }

  async function handleHint() {
    if (!gameStarted || gameOverInfo || botThinking) return;
    const res = await stockfishService.getBestMove(chessRef.current.fen(), 10, 20);
    if (res.bestMove) {
      setHintArrow({
        startSquare: res.bestMove.slice(0, 2),
        endSquare: res.bestMove.slice(2, 4),
        color: 'rgba(245, 158, 11, 0.9)',
      });
    }
  }

  function handleUndo() {
    if (!gameStarted || gameOverInfo || botThinking) return;
    const chess = chessRef.current;
    if (chess.history().length === 0) return;

    // Agar bot yurgan bo'lsa, ikkala yurishni ham qaytaramiz
    if (chess.turn() === playerColor && chess.history().length >= 2) {
      chess.undo();
      chess.undo();
      setHistoryFens((prev) => {
        const next = prev.slice(0, -2);
        setViewIndex(next.length - 1);
        return next;
      });
      setHistorySans((prev) => prev.slice(0, -2));
    } else {
      chess.undo();
      setHistoryFens((prev) => {
        const next = prev.slice(0, -1);
        setViewIndex(next.length - 1);
        return next;
      });
      setHistorySans((prev) => prev.slice(0, -1));
    }
    setHintArrow(null);
    updateEvaluation(chess.fen());
  }

  function handleResign() {
    if (!gameStarted || gameOverInfo) return;
    soundEngine.playGameEnd();
    finishGame('loss', "Taslim bo'ldingiz", "O'yinchi taslim bo'ldi");
  }

  function downloadPgn() {
    const pgn = chessRef.current.pgn() || '*';
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-academy-${new Date().toISOString().slice(0, 10)}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Yurishlarni juftlik (1. e4 e5) ko'rinishiga keltirish
  const movePairs = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < historySans.length; i += 2) {
      pairs.push({
        num: i / 2 + 1,
        white: historySans[i],
        whiteIdx: i + 1,
        black: historySans[i + 1] || null,
        blackIdx: i + 2,
      });
    }
    return pairs;
  }, [historySans]);

  const squareStyles = selectedSquare
    ? { [selectedSquare]: { backgroundColor: 'rgba(16, 185, 129, 0.45)' } }
    : {};

  const topIsWhite = playerColor === 'b';
  const topTime = topIsWhite ? whiteTime : blackTime;
  const bottomTime = topIsWhite ? blackTime : whiteTime;
  const activeTurn = chessRef.current.turn();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bot bilan o'yin</h1>
          <p className="page-subtitle">
            Stockfish sun'iy intellektiga qarshi real-time baholash va shaxmat soati bilan o'ynang
          </p>
        </div>
        {gameStarted && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setGameStarted(false)}
          >
            Yangi o'yin sozlamalari
          </button>
        )}
      </div>

      {!gameStarted ? (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 16 }}>
              1. Bot darajasini tanlang
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {bots.map((bot) => {
                const locked = profile.xp < bot.unlockXp;
                const active = selectedBot?.id === bot.id;
                return (
                  <button
                    key={bot.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setSelectedBotId(bot.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 12,
                      border: active ? '1px solid var(--accent-emerald)' : '1px solid var(--border-subtle)',
                      background: active ? 'var(--accent-emerald-soft)' : 'var(--bg-secondary)',
                      color: 'var(--text-primary)',
                      textAlign: 'left',
                      opacity: locked ? 0.55 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: '1.7rem' }}>{bot.avatar}</span>
                      <div>
                        <div style={{ fontWeight: 700 }}>{bot.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {bot.description}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="badge badge-muted">{bot.levelLabel}</span>
                      {locked && (
                        <div style={{ fontSize: '0.75rem', color: '#fbbf24', marginTop: 4 }}>
                          <Lock size={12} style={{ verticalAlign: 'middle' }} /> {bot.unlockXp} XP
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 16 }}>
              2. Rang va vaqt nazorati
            </h2>

            <div className="form-group">
              <label className="form-label">Rang tanlash</label>
              <div style={{ display: 'flex', gap: 10 }}>
                {[
                  { id: 'w', label: '⬜ Oqlar' },
                  { id: 'b', label: '⬛ Qoralar' },
                  { id: 'random', label: '🎲 Tasodifiy' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`btn ${colorChoice === c.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1 }}
                    onClick={() => setColorChoice(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group" style={{ marginTop: 18 }}>
              <label className="form-label">
                <Clock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Shaxmat soati (daqiqa)
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                {[1, 5, 10].map((min) => (
                  <button
                    key={min}
                    type="button"
                    className={`btn ${timeMinutes === min ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1 }}
                    onClick={() => setTimeMinutes(min)}
                  >
                    {min} daqiqa
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: 22 }}
              onClick={startNewGame}
            >
              <Play size={18} />
              O'yinni boshlash
            </button>
          </div>
        </div>
      ) : (
        <div className="play-layout">
          {/* Chap tomonda real-time Eval Bar */}
          <div className="eval-bar-container" title={`Stockfish bahosi: ${evalLabel}`}>
            <div
              className="eval-bar-black"
              style={{ height: `${100 - evalPercentWhite}%` }}
            />
            <div className="eval-bar-white" />
            <div
              className="eval-score-label"
              style={{
                bottom: evalPercentWhite >= 50 ? 6 : undefined,
                top: evalPercentWhite < 50 ? 6 : undefined,
                color: evalPercentWhite >= 50 ? '#111827' : '#f8fafc',
                background: evalPercentWhite >= 50 ? 'rgba(255,255,255,0.85)' : 'rgba(15,23,42,0.85)',
              }}
            >
              {evalLabel}
            </div>
          </div>

          {/* Markaziy doska va soatlar */}
          <div className="board-column">
            {/* Yuqori o'yinchi (Bot) */}
            <div
              className={`player-bar ${
                !gameOverInfo && activeTurn !== playerColor ? 'active-turn' : ''
              }`}
            >
              <div>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{selectedBot?.avatar}</span>
                  <span>{selectedBot?.name}</span>
                  {botThinking && (
                    <span className="badge badge-gold" style={{ fontSize: '0.72rem' }}>
                      O'ylamoqda...
                    </span>
                  )}
                </div>
                <div className="captured-row">
                  <span>
                    {(topIsWhite ? materialInfo.capturedByWhite : materialInfo.capturedByBlack).join('')}
                  </span>
                  {(topIsWhite ? materialInfo.whiteAdvantage : materialInfo.blackAdvantage) > 0 && (
                    <span className="badge badge-muted">
                      +{topIsWhite ? materialInfo.whiteAdvantage : materialInfo.blackAdvantage}
                    </span>
                  )}
                </div>
              </div>
              <div className={`clock-box ${topTime <= 20 ? 'low-time' : ''}`}>
                {formatClock(topTime)}
              </div>
            </div>

            {/* Shaxmat doskasi */}
            <div style={{ borderRadius: 12, overflow: 'hidden', border: '2px solid var(--border-subtle)' }}>
              <Chessboard
                options={{
                  id: 'play-vs-bot-board',
                  position: displayedFen,
                  boardOrientation: playerColor === 'w' ? 'white' : 'black',
                  onPieceDrop: handlePieceDrop,
                  onSquareClick: handleSquareClick,
                  allowDragging: !isViewingHistory && !gameOverInfo && !botThinking,
                  arrows: hintArrow ? [hintArrow] : [],
                  squareStyles,
                  darkSquareStyle: { backgroundColor: '#2d5a47' },
                  lightSquareStyle: { backgroundColor: '#cbd5c0' },
                }}
              />
            </div>

            {/* Pastki o'yinchi (Foydalanuvchi) */}
            <div
              className={`player-bar ${
                !gameOverInfo && activeTurn === playerColor ? 'active-turn' : ''
              }`}
            >
              <div>
                <div style={{ fontWeight: 700 }}>
                  👤 {profile.username} ({playerColor === 'w' ? 'Oq' : 'Qora'})
                </div>
                <div className="captured-row">
                  <span>
                    {(playerColor === 'w'
                      ? materialInfo.capturedByWhite
                      : materialInfo.capturedByBlack
                    ).join('')}
                  </span>
                  {(playerColor === 'w'
                    ? materialInfo.whiteAdvantage
                    : materialInfo.blackAdvantage) > 0 && (
                    <span className="badge badge-emerald">
                      +{playerColor === 'w'
                        ? materialInfo.whiteAdvantage
                        : materialInfo.blackAdvantage}
                    </span>
                  )}
                </div>
              </div>
              <div className={`clock-box ${bottomTime <= 20 ? 'low-time' : ''}`}>
                {formatClock(bottomTime)}
              </div>
            </div>
          </div>

          {/* O'ng panel: Boshqaruv va yurishlar tarixi */}
          <div className="card play-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {gameOverInfo && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background:
                    gameOverInfo.outcome === 'win'
                      ? 'var(--accent-emerald-soft)'
                      : gameOverInfo.outcome === 'draw'
                      ? 'var(--accent-blue-soft)'
                      : 'var(--accent-danger-soft)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: 4 }}>
                  {gameOverInfo.title}
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                  {gameOverInfo.subtitle}
                  {gameOverInfo.xpGain > 0 && ` · +${gameOverInfo.xpGain} XP olindi!`}
                </div>
                {archived && (
                  <span className="badge badge-emerald">
                    <Archive size={13} /> O'yin arxivga saqlandi
                  </span>
                )}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleHint}
                disabled={Boolean(gameOverInfo) || botThinking || isViewingHistory}
              >
                <Lightbulb size={15} />
                Maslahat
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleUndo}
                disabled={Boolean(gameOverInfo) || botThinking || historySans.length === 0}
              >
                <Undo2 size={15} />
                Qaytarish
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleResign}
                disabled={Boolean(gameOverInfo)}
              >
                <Flag size={15} />
                Taslim bo'lish
              </button>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  Yurishlar tarixi (← / →)
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 28, height: 28 }}
                    onClick={() => setViewIndex((i) => Math.max(0, i - 1))}
                    disabled={viewIndex === 0}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 28, height: 28 }}
                    onClick={() => setViewIndex((i) => Math.min(historyFens.length - 1, i + 1))}
                    disabled={viewIndex === historyFens.length - 1}
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              <div className="moves-list">
                {movePairs.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', color: 'var(--text-muted)', padding: 6 }}>
                    Hali yurish qilinmadi...
                  </div>
                ) : (
                  movePairs.map((pair) => (
                    <React.Fragment key={pair.num}>
                      <span style={{ color: 'var(--text-muted)', padding: '4px 2px' }}>
                        {pair.num}.
                      </span>
                      <button
                        type="button"
                        className={`move-cell ${viewIndex === pair.whiteIdx ? 'active' : ''}`}
                        onClick={() => setViewIndex(pair.whiteIdx)}
                      >
                        {pair.white}
                      </button>
                      {pair.black ? (
                        <button
                          type="button"
                          className={`move-cell ${viewIndex === pair.blackIdx ? 'active' : ''}`}
                          onClick={() => setViewIndex(pair.blackIdx)}
                        >
                          {pair.black}
                        </button>
                      ) : (
                        <span />
                      )}
                    </React.Fragment>
                  ))
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={downloadPgn}
                disabled={historySans.length === 0}
              >
                <Download size={15} />
                .PGN yuklab olish
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={startNewGame}
              >
                Qayta o'ynash
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Piyoda oxiriga yetganda figura tanlash (Promotion) oynasi */}
      {pendingPromotion && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ textAlign: 'center' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 8 }}>
              Figura tanlang (Promotion)
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 18 }}>
              Piyodangiz oxirgi qatorga yetdi. Uni qaysi figuraga aylantirasiz?
            </p>
            <div className="grid-4" style={{ gap: 10 }}>
              {[
                { code: 'q', label: 'Farzin', icon: '♛' },
                { code: 'r', label: 'Ruh', icon: '♜' },
                { code: 'b', label: 'Fil', icon: '♝' },
                { code: 'n', label: 'Ot', icon: '♞' },
              ].map((p) => (
                <button
                  key={p.code}
                  type="button"
                  className="btn btn-secondary"
                  style={{ flexDirection: 'column', padding: '14px 8px' }}
                  onClick={() => {
                    const { from, to } = pendingPromotion;
                    setPendingPromotion(null);
                    executePlayerMove(from, to, p.code);
                  }}
                >
                  <span style={{ fontSize: '2rem', lineHeight: 1 }}>{p.icon}</span>
                  <span style={{ fontSize: '0.82rem' }}>{p.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
