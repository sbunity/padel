// Оформлення корту: з чого можна вибрати при створенні турніру. Файл спільний для гри й сервера.
// Код корту: «колір.текстура.сітка.лінії», номери зі списків нижче. Порожній код: щораунду випадковий готовий набір
(function (root) {
  const color = [['Синій', '#1c56a0', '#2d6ebb', 0], ['Морський', '#14697c', '#258799', 0], ['Теракота', '#a4482c', '#c86142', 1], ['Вишня', '#6e1f33', '#882d41', 1], ['Смарагд', '#1f6b4a', '#2f8960', 0], ['Кава', '#5b3a29', '#724a39', 1], ['Фіолет', '#55408f', '#6c52ab', 0], ['Графіт', '#2c343b', '#384148', 0], ['Рожевий', '#a8456a', '#cb5f87', 1]]; // фарба для 3D, як вона виглядає під світлом арени (для 2D), 1: теплий колір, тоді коло прицілу блакитне
  const tex = [['Трохи піску', 'sand'], ['Дрібна трава', 'turf'], ['Світло в центрі', 'glow'], ['Гладке', 'flat']];
  const net = [['Чорна', 'black'], ['Біла', 'white'], ['Суцільна темна', 'solid'], ['Лаймова', 'lime'], ['Кавова з написом', 'brand'], ['Помаранчева', 'orange']];
  const lines = [['Білі', 'white'], ['Білі товсті', 'bold'], ['Кремові', 'cream']];
  const sets = [['Турнір', '0.0.0.1'], ['Вечір', '7.2.3.1'], ['Кавʼярня', '5.2.4.2'], ['Вишня', '3.2.1.1'], ['Неон', '6.2.3.1']], all = [color, tex, net, lines];
  const valid = (c) => typeof c === 'string' && /^\d\.\d\.\d\.\d$/.test(c) && c.split('.').every((n, i) => +n < all[i].length);
  // код -> кольори й назви для малювання
  const look = (c) => { const [a, b, n, l] = (valid(c) ? c : sets[0][1]).split('.').map(Number); return { code: [a, b, n, l].join('.'), hex: color[a][1], seen: color[a][2], warm: !!color[a][3], tex: tex[b][1], net: net[n][1], lines: lines[l][1] }; };
  // випадковий набір, не той самий двічі поспіль
  const pick = (c, rnd, was) => { if (valid(c)) return c; const o = sets.map((s) => s[1]).filter((s) => s !== was); return o[Math.floor(rnd() * o.length)]; };
  const name = (c) => { if (!valid(c)) return 'Щораунду інший'; const s = sets.find((x) => x[1] === c); if (s) return s[0]; const [a, b] = c.split('.'); return `${color[a][0]}, ${tex[b][0].toLowerCase()}`; };
  root.Courts = { color, tex, net, lines, sets, valid, look, pick, name };
})(typeof window === 'undefined' ? module.exports : window);
