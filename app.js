(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var SITE = window.SITE;
  var FIRST = { work: SITE.work[0].id, ex: SITE.ex[0].id, pj: SITE.pj[0].id };
  var ITEMS = {};
  ['work', 'ex', 'pj'].forEach(function (k) { SITE[k].forEach(function (it) { ITEMS[it.id] = it; }); });

  var S = { section: 'work', id: FIRST.work, off: 0, cy: 500, bp: 0, broken: false, sound: true, intro: true, it: 0 };
  var ctx = null, speed = 1, t0 = 0, fired = [false, false], pos = 7, vel = 0, target = 0, cyv = 500, held = false;
  var hits = [], bdir = 0, lim = 40, endingNow = false, raf = 0, noteY = 200;
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) S.intro = false;
    if (window.sessionStorage && window.sessionStorage.getItem('khIntroSeen')) speed = 2.2;
  } catch (err) {}

  var root = $('#root'), lp = $('.lp'), rp = $('.rp');
  var vline = $('#vline'), hline = $('#hline');

  /* ---------- 화면 그리기 ---------- */
  var HANG = /^[〈《]/;
  function capGrid(c, mt) {
    return '<div class="cap2" style="margin-top:' + mt + 'px"><span' + (HANG.test(c[0]) ? ' style="text-indent:-.5em"' : '') + '>' + esc(c[0]) + '</span><span class="gray">' + esc(c[1]) + '</span></div>';
  }
  function imgTag(m) {
    if (m.video) return '<video src="' + esc(m.src) + '" poster="' + esc(m.poster || '') + '" autoplay muted loop playsinline preload="metadata" aria-label="' + esc(m.alt) + '" style="width:100%;height:auto;display:block"></video>';
    var st = m.width ? 'width:' + m.width + ';' : '';
    if (m.ratio) st += 'aspect-ratio:' + m.ratio + ';object-fit:cover;';
    if (m.radius) st += 'border-radius:' + m.radius + ';';
    return '<img loading="lazy" decoding="async" src="' + esc(m.src) + '" alt="' + esc(m.alt) + '"' + (st ? ' style="' + st + '"' : '') + '>';
  }
  function block(b) {
    var cls = 'blk' + (b.cols === 2 ? ' c2' : '') + (b.cols === 5 ? ' c5' : '') + (b.align === 'end' ? ' end' : '');
    var inner = b.items.map(function (m) {
      var cap = '';
      if (m.cap) cap = b.cols === 1 ? capGrid(m.cap, 6) : '<div class="cap1">' + esc(m.cap[0]) + '<br><span class="gray">' + esc(m.cap[1]) + '</span></div>';
      return '<div>' + imgTag(m) + cap + '</div>';
    }).join('');
    return (b.label ? '<div class="lab">' + esc(b.label[0]) + ' <span class="gray">' + esc(b.label[1]) + '</span></div>' : '') + '<div class="' + cls + '">' + inner + '</div>' + (b.cap ? capGrid(b.cap, 10) : '');
  }
  function renderList() {
    var el = $('#list');
    if (S.section === 'about') { el.innerHTML = ''; return; }
    el.innerHTML = SITE[S.section].map(function (it) {
      return '<button class="item" data-id="' + esc(it.id) + '">' + imgTag(it.cover) + capGrid(it.caption, 10) +
        '<div class="gal">' + it.gallery.map(block).join('') + '</div></button>';
    }).join('');
  }
  function renderLeft() {
    var about = S.section === 'about';
    $('#aboutLeft').classList.toggle('off', !about);
    $('#aboutRight').classList.toggle('off', !about);
    $('#detail').classList.toggle('off', about);
    document.querySelectorAll('.hd .nb[data-go]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-go') === S.section); });
    if (about) return;
    var c = ITEMS[S.id] || ITEMS[FIRST.work];
    $('#detail').innerHTML =
      '<div><h1 style="margin:0;font-size:20px;font-weight:500;line-height:1.4;text-wrap:balance">' + esc(c.title) + '</h1><p style="margin:6px 0 0;font-size:14px;color:#555;text-wrap:pretty">' + esc(c.meta) + '</p></div>' +
      (c.link ? '<p style="margin:0;font-size:14px"><a href="' + esc(c.link) + '" target="_blank" rel="noopener">' + esc(c.linkLabel || '작품 열기') + ' ↗</a> <span class="gray">' + esc(c.linkText || '') + '</span></p>' : '') +
      (c.work ? '<p style="margin:0;padding-bottom:20px;border-bottom:1px solid #ddd;font-size:13px;line-height:1.7;color:#555;white-space:pre-line;text-wrap:pretty">' + esc(c.work) + '</p>' : '') +
      '<p style="margin:0;white-space:pre-line;text-wrap:pretty' + (HANG.test(c.ko) ? ';text-indent:-.5em' : '') + '">' + esc(c.ko) + '</p>' +
      '<p style="margin:0;padding-top:24px;border-top:1px solid #ddd;color:#333;white-space:pre-line;text-wrap:pretty">' + esc(c.en) + '</p>';
  }

  /* ---------- 줄 소리 ---------- */
  function base() { return { work: 130.81, ex: 164.81, pj: 196.0, about: 220.0 }[S.section]; }
  function audioOk() { return ctx && S.sound && ctx.state === 'running'; }
  function click(amp) {
    if (!audioOk()) return;
    var c = ctx, t = c.currentTime;
    var buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.03), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    var n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    n.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 1.2; g.gain.value = 0.16 * amp;
    n.connect(bp); bp.connect(g); g.connect(c.destination); n.start(t);
    var o = c.createOscillator(), og = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.06);
    og.gain.setValueAtTime(0.09 * amp, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(og); og.connect(c.destination); o.start(t); o.stop(t + 0.09);
  }
  function pluck(amp, cy) {
    if (!audioOk()) return;
    var c = ctx, t = c.currentTime;
    var f = base() * Math.pow(2, 1 - cy / 1000);
    var g = c.createGain(), lpf = c.createBiquadFilter();
    lpf.type = 'lowpass'; lpf.frequency.setValueAtTime(f * 8, t); lpf.frequency.exponentialRampToValueAtTime(f * 1.5, t + 1.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.min(0.18, 0.03 + amp / 40 * 0.15), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12]].forEach(function (a) {
      var o = c.createOscillator(), og = c.createGain();
      o.type = a[1]; o.frequency.value = f * a[0]; og.gain.value = a[2];
      o.connect(og); og.connect(lpf); o.start(t); o.stop(t + 1.7);
    });
    lpf.connect(g); g.connect(c.destination);
  }
  function snap() {
    if (!audioOk()) return;
    var c = ctx, t = c.currentTime;
    var buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.08), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    var n = c.createBufferSource(), hp = c.createBiquadFilter(), ng = c.createGain();
    n.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 2500; ng.gain.value = 0.12;
    n.connect(hp); hp.connect(ng); ng.connect(c.destination); n.start(t);
    var o = c.createOscillator(), og = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(base() * 8, t); o.frequency.exponentialRampToValueAtTime(base() * 2, t + 0.25);
    og.gain.setValueAtTime(0.1, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(og); og.connect(c.destination); o.start(t); o.stop(t + 0.32);
  }
  function unlock() {
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
    } catch (err) { ctx = null; }
  }

  /* ---------- 가운데 줄 ---------- */
  function paths(v) {
    var c = v ? 40 : 24, L = 1000, cy = S.cy, off = S.off, bp = S.bp;
    var P = function (al, pe) { return v ? (c + pe).toFixed(2) + ' ' + al.toFixed(1) : al.toFixed(1) + ' ' + (c + pe).toFixed(2); };
    if (!S.broken) return ['M' + P(0, 0) + ' Q ' + P(cy, off * 2) + ' ' + P(L, 0), 'M' + P(0, 0)];
    var curl = bp * (v ? 14 : 8);
    var e1 = cy - bp * (cy - 40) * 0.85, e2 = cy + bp * (L - 40 - cy) * 0.85;
    return [
      'M' + P(0, 0) + ' Q ' + P(e1 * 0.7, 0) + ' ' + P(e1, curl),
      'M' + P(L, 0) + ' Q ' + P(L - (L - e2) * 0.7, 0) + ' ' + P(e2, -curl)
    ];
  }
  function updateString() {
    var v = paths(true), h = paths(false);
    $('#vTop').setAttribute('d', v[0]); $('#vBot').setAttribute('d', v[1]);
    $('#hTop').setAttribute('d', h[0]); $('#hBot').setAttribute('d', h[1]);
  }
  function activeLine() {
    var r = vline.getBoundingClientRect(); if (r.width) return { r: r, v: true };
    r = hline.getBoundingClientRect(); if (r.width) return { r: r, v: false };
    return null;
  }
  function onMove(e) {
    if (S.broken) return;
    var a = activeLine(); if (!a) return;
    var r = a.r, v = a.v;
    lim = v ? 40 : 20;
    var perp = v ? e.clientX - (r.left + r.width / 2) : e.clientY - (r.top + r.height / 2);
    var along = v ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    if (!held && e.pointerType === 'mouse' && Math.abs(perp) < 6) held = true;
    if (!held) return;
    if (Math.abs(perp) < lim) { target = perp || 0.01; cyv = Math.max(60, Math.min(940, along * 1000)); }
    else { target = (perp < 0 ? -1 : 1) * lim; doRelease(e.clientY); }
  }
  function doRelease(clientY) {
    if (!held) return;
    held = false;
    var amp = Math.abs(target);
    target = 0;
    if (amp < 2) return;
    pluck(amp, cyv);
    var now = Date.now();
    hits = hits.filter(function (h) { return now - h < 2000; });
    if (amp >= 0.7 * lim) hits.push(now);
    if (hits.length >= 4) {
      hits = []; pos = 0; vel = 0; bdir = 1;
      noteY = Math.max(72, Math.min(window.innerHeight - 220, (clientY || 200) - 60));
      snap();
      S.broken = true;
      var n = $('#note'); n.style.top = noteY + 'px'; n.classList.remove('off');
      updateString();
    }
  }

  /* ---------- 첫 화면: 서류가방 ---------- */
  var cl = function (x) { return Math.max(0, Math.min(1, x)); };
  var eio = function (x) { return x * x * (3 - 2 * x); };
  var ease = function (x) { return 1 - Math.pow(1 - x, 3); };
  var f2 = function (v) { return v.toFixed(2); };
  function updateIntro() {
    var it = S.it, pr = function (x, y) { return cl((it - x) / (y - x)); };
    var wob = it < 1.3 ? Math.sin(it * 12) * 5 * Math.max(0, Math.sin(Math.PI * it / 1.3)) : 0;
    var th = (110 * Math.PI / 180) * eio(pr(1.7, 2.7));
    var cs = Math.cos(th), sn = Math.sin(th);
    var yn = 40 + 60 * cs, ins = 7 * sn, sg = cs >= 0 ? 1 : -1;
    var rx = 6, ry = Math.min(6 * Math.abs(cs), Math.abs(yn - 40) / 2);
    var lidD = 'M' + f2(26 + rx) + ' 40 L' + f2(116 - rx) + ' 40 Q116 40 116 ' + f2(40 + sg * ry) +
      ' L' + f2(116 - ins) + ' ' + f2(yn - sg * ry) + ' Q' + f2(116 - ins) + ' ' + f2(yn) + ' ' + f2(116 - ins - rx) + ' ' + f2(yn) +
      ' L' + f2(26 + ins + rx) + ' ' + f2(yn) + ' Q' + f2(26 + ins) + ' ' + f2(yn) + ' ' + f2(26 + ins) + ' ' + f2(yn - sg * ry) +
      ' L26 ' + f2(40 + sg * ry) + ' Q26 40 ' + f2(26 + rx) + ' 40 Z';
    var sc = Math.pow(16, eio(pr(3.2, 4.2)));
    var l1 = ease(pr(1.3, 1.45)), l2 = ease(pr(1.55, 1.7));
    $('#introG').setAttribute('transform', 'translate(71 70) scale(' + sc.toFixed(3) + ') translate(-71 -70)');
    $('#introHandle').setAttribute('transform', 'rotate(' + wob.toFixed(2) + ' 71 100)');
    $('#introLid').setAttribute('d', lidD);
    $('#introL1').setAttribute('y', (92 - 4 * l1).toFixed(2));
    $('#introL2').setAttribute('y', (92 - 4 * l2).toFixed(2));
    $('#introOv').style.opacity = (1 - pr(3.9, 4.4)).toFixed(3);
  }
  function showIntro(on) {
    $('#introOv').classList.toggle('off', !on);
    root.classList.toggle('locked', on);
  }
  function endIntro() {
    if (endingNow) return;
    endingNow = true;
    try { if (window.sessionStorage) window.sessionStorage.setItem('khIntroSeen', '1'); } catch (err) {}
    S.intro = false; S.it = 0; showIntro(false);
    pos = 8; vel = 0; pluck(14, 500);
  }

  /* ---------- 움직임 루프 ---------- */
  function step() {
    if (S.intro) {
      var it = ((performance.now() - t0) / 1000) * speed;
      if (!fired[0] && it >= 1.3) { fired[0] = true; click(1); }
      if (!fired[1] && it >= 1.55) { fired[1] = true; click(0.8); }
      if (it >= 4.45) endIntro(); else { S.it = it; updateIntro(); }
    }
    vel += (target - pos) * 0.18;
    vel *= held ? 0.55 : 0.88;
    pos += vel;
    if (bdir) {
      S.bp = Math.max(0, Math.min(1, S.bp + 0.05 * bdir));
      if (bdir < 0 && S.bp === 0) {
        bdir = 0; pos = 6; vel = 0;
        S.broken = false; updateString();
        pluck(10, cyv);
      }
      if (bdir > 0 && S.bp === 1) bdir = 0;
    }
    var off = Math.abs(pos) < 0.05 && !held ? 0 : pos;
    if (Math.abs(off - S.off) > 0.04 || cyv !== S.cy || S.bp !== S._bp) {
      S.off = off; S.cy = cyv; S._bp = S.bp; updateString();
    }
    raf = requestAnimationFrame(step);
  }

  /* ---------- 메뉴·스크롤 ---------- */
  function go(section) {
    var id = section === 'about' ? FIRST.work : FIRST[section];
    var same = section === S.section;
    S.section = section; S.id = id;
    renderList(); renderLeft();
    rp.scrollTop = 0; lp.scrollTop = 0; window.scrollTo(0, 0);
    if (!same && !S.broken) { pos = 5; pluck(12, 500); }
  }
  document.addEventListener('click', function (e) {
    var g = e.target.closest && e.target.closest('[data-go]');
    if (g) { go(g.getAttribute('data-go')); return; }
    var it = e.target.closest && e.target.closest('.item[data-id]');
    if (it) { S.id = it.getAttribute('data-id'); renderLeft(); }
  });
  // 오른쪽 이미지를 스크롤하면 왼쪽 설명이 따라 바뀜
  rp.addEventListener('scroll', function () {
    var items = rp.querySelectorAll('.item[data-id]');
    if (!items.length) return;
    var top = rp.getBoundingClientRect().top;
    var id = items[0].getAttribute('data-id');
    if (rp.scrollTop + rp.clientHeight >= rp.scrollHeight - 4) id = items[items.length - 1].getAttribute('data-id');
    else items.forEach(function (it) { if (it.getBoundingClientRect().top - top <= 140) id = it.getAttribute('data-id'); });
    if (id !== S.id) { S.id = id; renderLeft(); lp.scrollTop = 0; }
  });

  /* ---------- 연결 ---------- */
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerleave', function (e) { doRelease(e.clientY); });
  root.addEventListener('pointerup', function (e) { doRelease(e.clientY); });
  root.addEventListener('pointercancel', function (e) { doRelease(e.clientY); });
  root.addEventListener('pointerdown', unlock);
  hline.addEventListener('pointerdown', function () { if (!S.broken) held = true; });
  $('#skipIntro').addEventListener('click', endIntro);
  $('#introOv').addEventListener('click', endIntro);
  $('#replay').addEventListener('click', function () {
    endingNow = false; t0 = performance.now(); fired = [false, false]; S.intro = true; S.it = 0; showIntro(true); updateIntro();
  });
  $('#closeNote').addEventListener('click', function () { $('#note').classList.add('off'); bdir = -1; });
  $('#snd').addEventListener('click', function () {
    S.sound = !S.sound;
    var b = $('#snd'), label = S.sound ? '소리 켜짐 (누르면 끔)' : '소리 꺼짐 (누르면 켬)';
    b.setAttribute('aria-pressed', S.sound ? 'true' : 'false'); b.setAttribute('aria-label', label); b.setAttribute('title', label);
    $('#sndOn').classList.toggle('off', !S.sound); $('#sndOff').classList.toggle('off', S.sound);
  });

  renderList(); renderLeft(); updateString();
  showIntro(S.intro); if (S.intro) updateIntro();
  t0 = performance.now();
  raf = requestAnimationFrame(step);
})();
