// Якість картинки під телефон. [чіткість, тіні]: 0 найкраща. Нижче 1.25 не опускаємось: сходинки помітні навіть на малому екрані.
export const LEVELS = [[2, 1], [1.6, 1], [1.6, 0], [1.25, 0]];
// frame(ms, calm): час кадру й чи зараз пауза між розіграшами (якість міняємо лише тоді). Разові заминки не рахуються: дивимось на середній за величиною кадр
export function makeQuality({ level = 0, set, slow }) {
  const N = 60, MAX = LEVELS.length - 1; let q = Math.max(0, Math.min(MAX, level | 0)), best = 0, a = [], bad = 0, good = 0, wait = 3000, was = 0, tried = false, want = null, locked = false;
  const go = (n) => { q = n; a = []; bad = good = 0; wait = 1000; set(q); };
  return {
    get level() { return q; },
    calm() { a = []; wait = Math.max(wait, 1500); }, // екран щойно перебудувався або рухають камеру: не міряємо
    frame(ms, calm) {
      if (!(ms > 0) || ms > 250) return; if (want !== null) { if (calm) { const w = want; want = null; go(w); } return; }
      if (locked) return; if (wait > 0) { wait -= ms; return; } a.push(ms); if (a.length < N) return;
      const mid = a.sort((x, y) => x - y)[N >> 1]; a = [];
      if (was) { const w = was; was = 0; if (mid > 22 && mid > w * .93) { locked = true; want = q - 1; return; } } // спростили, а швидше не стало: телефон сам обмежив кадри, повертаємо чіткість
      if (mid > 22) { good = 0; if (++bad < 2) return; bad = 0; if (tried) { tried = false; best = q + 1; } if (q < MAX) { was = mid; want = q + 1; } else { locked = true; if (mid > 50 && slow) slow(); } }
      else { bad = 0; if (mid > 18) { good = 0; return; } if (++good < 5) return; good = 0; tried = false; if (q > best) { tried = true; want = q - 1; } } // є запас: пробуємо чіткіше; не потягне, більше не пробуємо
    },
  };
}
