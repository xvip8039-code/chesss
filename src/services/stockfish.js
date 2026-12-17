// Stockfish Web Worker boshqaruvchisi

class StockfishService {
  constructor() {
    this.worker = null;
    this.ready = false;
    this.initPromise = null;
    this.currentResolve = null;
    this.latestEval = { cp: 0, mate: null, bestMove: null };
    this.queue = Promise.resolve();
  }

  init() {
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve) => {
      try {
        const worker = new Worker('/stockfish/stockfish.js');
        this.worker = worker;

        const timeout = setTimeout(() => {
          resolve(false);
        }, 6000);

        worker.onmessage = (event) => {
          const line = typeof event.data === 'string' ? event.data : String(event.data || '');

          if (line === 'uciok') {
            worker.postMessage('isready');
          } else if (line === 'readyok') {
            this.ready = true;
            clearTimeout(timeout);
            resolve(true);
          }

          if (line.startsWith('info ') && line.includes(' score ')) {
            const cpMatch = line.match(/score cp (-?\d+)/);
            const mateMatch = line.match(/score mate (-?\d+)/);
            const pvMatch = line.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?)/);

            if (cpMatch) {
              this.latestEval.cp = parseInt(cpMatch[1], 10);
              this.latestEval.mate = null;
            } else if (mateMatch) {
              this.latestEval.mate = parseInt(mateMatch[1], 10);
            }
            if (pvMatch) {
              this.latestEval.bestMove = pvMatch[1];
            }
          }

          if (line.startsWith('bestmove ')) {
            const parts = line.split(' ');
            const bestMove = parts[1] && parts[1] !== '(none)' ? parts[1] : null;
            if (this.currentResolve) {
              const done = this.currentResolve;
              this.currentResolve = null;
              done({
                bestMove,
                cp: this.latestEval.cp,
                mate: this.latestEval.mate,
              });
            }
          }
        };

        worker.onerror = () => {
          clearTimeout(timeout);
          this.ready = false;
          resolve(false);
        };

        worker.postMessage('uci');
      } catch {
        resolve(false);
      }
    });

    return this.initPromise;
  }

  _runSearch(fen, { depth = 8, skillLevel = 20, movetime = null } = {}) {
    this.queue = this.queue.then(async () => {
      const ok = await this.init();
      if (!ok || !this.worker) {
        return { bestMove: null, cp: 0, mate: null, fallback: true };
      }

      return new Promise((resolve) => {
        this.latestEval = { cp: 0, mate: null, bestMove: null };
        this.currentResolve = resolve;

        const safeSkill = Math.max(0, Math.min(20, skillLevel));
        const safeDepth = Math.max(1, Math.min(18, depth));

        this.worker.postMessage(`setoption name Skill Level value ${safeSkill}`);
        this.worker.postMessage(`position fen ${fen}`);
        if (movetime) {
          this.worker.postMessage(`go movetime ${movetime}`);
        } else {
          this.worker.postMessage(`go depth ${safeDepth}`);
        }

        // Himoya taymeri
        setTimeout(() => {
          if (this.currentResolve === resolve) {
            this.currentResolve = null;
            this.worker.postMessage('stop');
            resolve({
              bestMove: this.latestEval.bestMove,
              cp: this.latestEval.cp,
              mate: this.latestEval.mate,
            });
          }
        }, 8000);
      });
    });

    return this.queue;
  }

  async getBestMove(fen, depth = 8, skillLevel = 20) {
    return this._runSearch(fen, { depth, skillLevel });
  }

  async evaluate(fen, depth = 10) {
    const res = await this._runSearch(fen, { depth, skillLevel: 20 });
    // Stockfish bahoni navbatdagi o'yinchi nuqtai nazaridan beradi; biz doim Oqlar nuqtai nazariga o'giramiz
    const turn = fen.split(' ')[1] || 'w';
    const sign = turn === 'b' ? -1 : 1;
    return {
      bestMove: res.bestMove,
      cp: res.cp * sign,
      mate: res.mate !== null ? res.mate * sign : null,
    };
  }

  stop() {
    if (this.worker && this.ready) {
      this.worker.postMessage('stop');
    }
  }
}

export const stockfishService = new StockfishService();
