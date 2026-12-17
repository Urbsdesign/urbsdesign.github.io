/* Japanese labels that always match the title they sit under.
   toJP('Coffee exploration') -> 'コーヒーエクスプロレーション'. Known words use their usual Japanese loanword;
   any other word is spelled out in katakana by sound, so a new thread or title gets a matching label automatically.
   Mark a label with data-jp="<selector of its title>" and it follows that title, even if the title changes later. */
(() => {
  'use strict';
  const WORDS = {
    about: 'アバウト', active: 'アクティブ', and: 'アンド', app: 'アプリ', apps: 'アプリ', art: 'アート', blog: 'ブログ', book: 'ブック', books: 'ブックス',
    brew: 'ブリュー', brewing: 'ブリューイング', build: 'ビルド', builds: 'ビルド', camera: 'カメラ', church: 'チャーチ', code: 'コード', coffee: 'コーヒー', creative: 'クリエイティブ',
    daily: 'デイリー', dashboard: 'ダッシュボード', design: 'デザイン', designer: 'デザイナー', entries: 'エントリー', entry: 'エントリー', espresso: 'エスプレッソ',
    exploration: 'エクスプロレーション', faith: 'フェイス', family: 'ファミリー', film: 'フィルム', food: 'フード', for: 'フォー', garden: 'ガーデン', hello: 'ハロー',
    home: 'ホーム', hub: 'ハブ', idea: 'アイデア', ideas: 'アイデア', journal: 'ジャーナル', meditation: 'メディテーション', meditations: 'メディテーション', latte: 'ラテ', life: 'ライフ', me: 'ミー', music: 'ミュージック', my: 'マイ',
    nashville: 'ナッシュビル', new: 'ニュー', notes: 'ノート', of: 'オブ', operator: 'オペレーター', photo: 'フォト', photos: 'フォト', post: 'ポスト', posts: 'ポスト',
    project: 'プロジェクト', projects: 'プロジェクト', random: 'ランダム', sketch: 'スケッチ', sketchbook: 'スケッチブック', studio: 'スタジオ', tech: 'テック', the: 'ザ', thoughts: 'ソーツ', travel: 'トラベル',
    up: 'アップ', update: 'アップデート', updates: 'アップデート', what: 'ワット', "what's": 'ワッツ', whats: 'ワッツ', with: 'ウィズ', work: 'ワーク', you: 'ユー'
  };
  // sound-spelling for words not in the list: rough English pronunciation, then Japanese syllables
  const ROW = { '': 'アイウエオ', k: 'カキクケコ', g: 'ガギグゲゴ', s: 'サシスセソ', z: 'ザジズゼゾ', t: 'タティトゥテト', d: 'ダディドゥデド', n: 'ナニヌネノ',
    h: 'ハヒフヘホ', b: 'バビブベボ', p: 'パピプペポ', m: 'マミムメモ', y: 'ヤイユイェヨ', r: 'ラリルレロ', l: 'ラリルレロ', w: 'ワウィウウェウォ',
    f: 'ファフィフフェフォ', v: 'ヴァヴィヴヴェヴォ', j: 'ジャジジュジェジョ', C: 'チャチチュチェチョ', S: 'シャシシュシェショ', T: 'サシスセソ' };
  const ALONE = { t: 'ト', d: 'ド', C: 'チ', S: 'シュ', j: 'ジ', n: 'ン', m: 'ム', h: '' };
  const kanaOf = (c, v) => {
    const row = ROW[c] ?? ROW[''], i = 'aiueo'.indexOf(v);
    const parts = row.match(/.[ァィゥェォャュョ]?/g);           // rows written with small kana (ティ, ファ …)
    return parts.length === 5 ? parts[i] : (parts[i] || parts[0]);
  };
  function sounds(w) {
    return w.toLowerCase().replace(/[^a-z]/g, '')
      .replace(/tch/g, 'QC').replace(/ch/g, 'C').replace(/sh/g, 'S').replace(/th/g, 'T').replace(/ph/g, 'f').replace(/wh/g, 'w')
      .replace(/igh/g, 'ai').replace(/ery$/, 'arii').replace(/ck/g, 'k').replace(/qu/g, 'kw').replace(/x/g, 'ks').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/q/g, 'k')
      .replace(/([aiou])([bdfgklmnprstvzCST])e(s?)$/, (m, v, c, s) => ({ a: 'ei', i: 'ai', o: 'oo', u: 'yuu' })[v] + c + s)   // hike -> haik
      .replace(/([^aeiouySCsz])es$/, '$1s').replace(/([^aeiouy])e$/, '$1')                                                // silent e
      .replace(/er$/, 'aa').replace(/[iu]r/g, 'aa').replace(/ar/g, 'aa').replace(/or/g, 'oo').replace(/er/g, 'aa')
      .replace(/ee|ea/g, 'ii').replace(/oo/g, 'uu').replace(/ou|ow$/g, 'au').replace(/[ae]y$/, 'ee').replace(/([^aeiou])y$/, '$1ii')
      .replace(/([^aeiou])u([^aeiouy])/g, '$1a$2')                                                                         // sun -> san
      .replace(/(.)\1$/, '$1').replace(/([bdfgkpstz])\1/g, 'Q$1').replace(/([lmnrs])\1/g, '$1');
  }
  function spell(word) {
    let w = sounds(word), out = '';
    while (w) {
      const m = w.match(/^(Q?)([bdfghjklmnprstvwyzCST]?)([aeiou]?)([aeiou]?)/);
      const [all, q, c, v, v2] = m;
      if (!all) { w = w.slice(1); continue; }
      w = w.slice(all.length);
      if (q) out += 'ッ';
      if (!v) { out += c === 'm' && /^[bp]/.test(w) ? 'ン' : (ALONE[c] ?? (c ? kanaOf(c, 'u') : '')); continue; }
      out += kanaOf(c, v);
      if (v2) out += v2 === v ? 'ー' : kanaOf('', v2);
    }
    return out.replace(/ー+/g, 'ー');
  }
  function toJP(text) {
    return String(text).trim().split(/[\s\-·/]+/).filter(Boolean)
      .map(raw => { const k = raw.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z']/g, ''); return k ? (WORDS[k] || WORDS[k.replace(/'/g, '')] || spell(k)) : raw; })
      .join('');
  }
  function follow(el) {
    const src = document.querySelector(el.dataset.jp);
    if (!src) return;
    const text = n => n.nodeName === 'BR' ? ' ' : n.nodeType === 3 ? n.data : [...n.childNodes].map(text).join('');   // a line break counts as a space
    const set = () => { const j = toJP(text(src)); if (el.textContent !== j) { el.textContent = j; el.setAttribute('aria-label', j); el.dispatchEvent(new Event('jpchange')); } };
    set();
    new MutationObserver(set).observe(src, { childList: true, characterData: true, subtree: true });
  }
  window.toJP = toJP;
  document.querySelectorAll('[data-jp]').forEach(follow);
})();
