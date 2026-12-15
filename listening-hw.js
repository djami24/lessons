/* ============================================================
   Listening uy vazifalari: talaba va admin uchun umumiy modul
   ------------------------------------------------------------
   Firestore:
     listening_exercises/{exId}
       { title, mediaUrl, answers:[5 ta matn], createdAt, updatedAt,
         durationHours, deadlineAt }   // deadlineAt: topshirish tugaydigan vaqt (ms); null: cheksiz
       answers[i]: i-bo‘sh joy uchun to‘g‘ri javob.
       Bir nechta to‘g‘ri variant bo‘lsa "|" bilan ajrating: "color | colour"
     listening_submissions/{exId_uid}
       { exerciseId, studentId, studentName, answers:[5], score, total, marks, submittedAt }
       Talaba har mashqni faqat bir marta topshiradi (hujjat ID = exId_uid).
     Point: har mashqdan nechta to'g'ri topilsa (0–5) shuncha point. Mashq o'chirilganda natija
     oquv_progress/{ID}/bonus/ls_{exId}_{uid} (source:'listening') ga ko'chiriladi: point yo'qolmaydi.

   Ishlatish:
     ListeningHW.openStudent({ uid, name }) : talaba paneli (#lhwStudentRoot)
     ListeningHW.openAdmin()                : admin paneli  (#lhwAdminRoot)
   Talab qilinadi: firebase-config.js (global `db`, `firebase`).
   ============================================================ */
(function (global) {
  'use strict';

  var COL_EX = 'listening_exercises';
  // Individual talabalar uchun maxsus "guruh": shu groupId li mashqlarni faqat individuallar ko'radi
  var IND_GROUP = '__ind';
  var COL_SUB = 'listening_submissions';
  var BLANKS = 5;        // eski mashqlar uchun standart
  var MAX_BLANKS = 40;   // bitta mashqda ko‘pi bilan shuncha bo‘shliq
  var MAX_ANSWER_LEN = 200;
  // Taxmin qoidasi: barcha bo‘shliqlar noto‘g‘ri bo‘lsa -
  // mashq uchun 0 ball beriladi, PENALTY ta jazo qayd etiladi (balldan ayrilmaydi), natija domlaga taqdim etiladi.
  var PENALTY = 100;
  // Marafonning umumiy soni: har bir kiritilgan mashq: bitta marafon (qolganini shundan hisoblaydi)
  var MARATHON_TOTAL = 12;
  // Eshitib yozish (dikta): talaba matni listening_texts da, asl matn listening_keys da (faqat admin o'qiydi)
  var COL_KEY = 'listening_keys';
  var COL_TXT = 'listening_texts';
  var DICT_MAX = 3000;
  var DICT_POINTS = 5;
  var DICT_MIN_PCT = 75;   // matnning kamida shu foizi to‘g‘ri bo‘lishi kerak
  var DICT_PENALTY = 100;  // chala bajarilganda jazo (ball hisobga olinmaydi)

  /* ---------- yordamchilar ---------- */

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  // Javobni solishtirish uchun: kichik harf, tinish belgilarisiz, ortiqcha bo‘shliqlarsiz
  function norm(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[.,!?;:"“”‘’'()\[\]\-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Mashqdagi bo‘shliqlar soni (javoblar ro‘yxati uzunligi)
  function countOf(ex) {
    var n = ex && Array.isArray(ex.answers) ? ex.answers.length : 0;
    return n >= 1 ? Math.min(n, MAX_BLANKS) : BLANKS;
  }

  // Topshirilgan javobdagi bo‘shliqlar soni
  function subCount(sub) {
    var n = Number(sub && sub.total);
    if (n >= 1) return n;
    var m = sub && Array.isArray(sub.answers) ? sub.answers.length : 0;
    return m >= 1 ? m : BLANKS;
  }

  function acceptedVariants(key) {
    return String(key == null ? '' : key).split('|').map(norm).filter(Boolean);
  }

  function grade(keyAnswers, studentAnswers) {
    var n = (keyAnswers && keyAnswers.length) ? keyAnswers.length : BLANKS;
    var marks = [], correct = 0;
    for (var i = 0; i < n; i++) {
      var ok = acceptedVariants((keyAnswers || [])[i]).indexOf(norm((studentAnswers || [])[i])) !== -1;
      marks.push(ok);
      if (ok) correct++;
    }
    // Barcha bo‘shliqlar noto‘g‘ri bo‘lsa: taxmin (0 ball, jazo)
    var flagged = n > 0 && correct === 0;
    var score = flagged ? 0 : correct;
    var penalty = flagged ? PENALTY : 0;
    return { score: score, marks: marks, total: n, flagged: flagged, penalty: penalty, finalScore: score };
  }

  /* ---------- Eshitib yozish (dikta) ---------- */
  function isDict(ex) { return !!ex && ex.kind === 'dictation'; }

  // So‘zlarga bo‘lish: kichik harf, apostrof va tinish belgilarisiz (don't = dont)
  function dictTokens(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[’‘`ʼ']/g, '')
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .split(/\s+/).filter(Boolean);
  }

  function editDist(a, b) {
    var m = a.length, n = b.length, prev = [], cur, i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  // Bitta harf xato (4+ harfli so‘zda): imlo xatosi deb hisoblanadi
  function isSpellingSlip(r, s) { return r.length >= 4 && editDist(r, s) === 1; }

  // Talaba matnini asl matn bilan so‘zma-so‘z solishtiradi.
  // eq: to‘g‘ri; spell: imlo xatosi (yarim ball); wrong: boshqa so‘z; missing: tushib qolgan; extra: ortiqcha (yarim ball ayriladi)
  function dictDiff(refText, stuText) {
    var R = dictTokens(refText), S2 = dictTokens(stuText);
    // To‘g‘ri so‘zlarning asl ko‘rinishi (apostrofsiz emas): tuzatishda shu ko‘rinadi
    var RR = [];
    (String(refText == null ? '' : refText).match(/\S+/g) || []).forEach(function (ch) {
      var n = dictTokens(ch).length, clean = ch.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      for (var q = 0; q < n; q++) RR.push(clean);
    });
    var n = R.length, m = S2.length, i, j, k;
    var dp = [];
    for (i = 0; i <= n; i++) dp.push(new Array(m + 1).fill(0));
    for (i = n - 1; i >= 0; i--) {
      for (j = m - 1; j >= 0; j--) {
        dp[i][j] = R[i] === S2[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var ops = [], run = { del: [], ins: [] };
    function flush() {
      var p = Math.min(run.del.length, run.ins.length);
      for (k = 0; k < p; k++) {
        var r = R[run.del[k]], s = S2[run.ins[k]];
        ops.push(isSpellingSlip(r, s) ? { t: 'spell', r: r, s: s, rr: RR[run.del[k]] } : { t: 'wrong', r: r, s: s, rr: RR[run.del[k]] });
      }
      for (k = p; k < run.del.length; k++) ops.push({ t: 'missing', r: R[run.del[k]], rr: RR[run.del[k]] });
      for (k = p; k < run.ins.length; k++) ops.push({ t: 'extra', s: S2[run.ins[k]] });
      run = { del: [], ins: [] };
    }
    i = 0; j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && R[i] === S2[j]) { flush(); ops.push({ t: 'eq', r: R[i], s: S2[j] }); i++; j++; }
      else if (i < n && (j >= m || dp[i + 1][j] >= dp[i][j + 1])) { run.del.push(i); i++; }
      else { run.ins.push(j); j++; }
    }
    flush();
    var c = { eq: 0, spell: 0, wrong: 0, missing: 0, extra: 0 };
    ops.forEach(function (o) { c[o.t]++; });
    // Talaba matnidagi har bir so‘z belgisi (o=to‘g‘ri, s=imlo, w=noto‘g‘ri, x=ortiqcha) va tushib qolgan joylar
    var codes = '', missAt = [], fixes = {}, missW = [];
    ops.forEach(function (o) {
      if (o.t === 'missing') { missAt.push(codes.length); missW.push({ at: codes.length, w: o.rr || o.r }); return; }
      if (o.t === 'wrong' || o.t === 'spell') fixes[codes.length] = o.rr || o.r;
      codes += o.t === 'eq' ? 'o' : o.t === 'spell' ? 's' : o.t === 'wrong' ? 'w' : 'x';
    });
    var credit = c.eq + 0.5 * c.spell - 0.5 * c.extra;
    var acc = n ? Math.max(0, Math.min(1, credit / n)) : 0;
    return {
      ops: ops, codes: codes, missAt: missAt, fixes: fixes, missW: missW, refN: n, eq: c.eq, spell: c.spell, wrong: c.wrong, missing: c.missing, extra: c.extra,
      pct: Math.round(acc * 100), ok: Math.round(acc * 100) >= DICT_MIN_PCT,
      score: Math.round(acc * 100) < DICT_MIN_PCT ? 0 : (acc >= 1 ? DICT_POINTS : Math.floor(acc * DICT_POINTS))
    };
  }

  // Reytingdagi yakuniy ball (jazo balldan ayrilmaydi, alohida qayd etiladi)
  function finalOf(r) {
    return typeof r.finalScore === 'number' ? r.finalScore : (r.score || 0);
  }

  function tsMs(t) {
    if (typeof t === 'number') return t;
    return t && typeof t.toMillis === 'function' ? t.toMillis() : Date.now();
  }

  // Sana-vaqt: 16.10.2026 17:48 (Toshkent vaqti, UTC+5)
  function fmtDT(ms) {
    var d = new Date(ms + 5 * 3600 * 1000);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getUTCDate()) + '.' + p(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear() + ' ' +
      p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
  }

  // Qolgan vaqtni o‘qiladigan ko‘rinishga keltiradi: "1 kun 5 soat", "3 soat 12 daq", "42 daq 10 son"
  function fmtLeft(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (d > 0) return d + ' kun ' + h + ' soat';
    if (h > 0) return h + ' soat ' + m + ' daq';
    return m + ' daq ' + sec + ' son';
  }

  function deadlineOf(ex) {
    return (ex && typeof ex.deadlineAt === 'number') ? ex.deadlineAt : null;
  }

  function isExpired(ex) {
    var dl = deadlineOf(ex);
    return dl !== null && Date.now() >= dl;
  }

  // Admin qo‘lda yopib qo‘ygan mashq
  function isClosed(ex) { return !!(ex && ex.closed === true); }
  // Talaba javob kirita olmaydi: yopilgan yoki vaqti tugagan
  function isLocked(ex) { return isClosed(ex) || isExpired(ex); }

  function timerColor(left) {
    return left <= 0 ? '#E5484D' : (left < 3600000 ? '#E8890C' : '#1FAE7A');
  }

  function sortByCreated(list) {
    return list.slice().sort(function (a, b) { return tsMs(a.createdAt) - tsMs(b.createdAt); });
  }

  function safeUrl(u) {
    var v = String(u == null ? '' : u).trim();
    return /^https?:\/\/\S+$/i.test(v) ? v : '';
  }

  function showErr(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }

  function stopList(list) {
    while (list.length) {
      var f = list.pop();
      try { f(); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- reyting ---------- */

  // Ball bo‘yicha o‘rin: teng ball: bir xil o‘rin; tengda kim oldin topshirgan bo‘lsa, yuqorida
  function rankRows(rows) {
    var sorted = rows.slice().sort(function (a, b) {
      return finalOf(b) - finalOf(a) || tsMs(a.submittedAt) - tsMs(b.submittedAt);
    });
    var rank = 0, prev = null;
    return sorted.map(function (r, idx) {
      if (finalOf(r) !== prev) { rank = idx + 1; prev = finalOf(r); }
      return { rank: rank, row: r };
    });
  }

  function leaderboardHTML(rows, myUid, adminView) {
    if (rows === null) return '<p class="lhw-muted">Natijalarni yuklab bo‘lmadi.</p>';
    if (!rows.length) return '<p class="lhw-muted">Hali hech kim topshirmagan. Birinchi bo‘lib toping!</p>';
    return '<ol class="lhw-board">' + rankRows(rows).map(function (x) {
      var r = x.row, me = !!myUid && r.studentId === myUid;
      var fin = finalOf(r);
      var score = r.graded === false ? '<span class="lhw-score lhw-pend">Tekshirilmoqda</span>' : r.penalty
        ? '<span class="lhw-score">' + fin + ' ball</span><small class="lhw-pen">' + r.penalty + ' ta jazo</small>'
        : '<span class="lhw-score">' + (r.score || 0) + '/' + subCount(r) + '</span>';
      var flag = (adminView && r.flagged) ? ' <span class="lhw-flag"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L22 20H2z" fill="#F59E0B" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#fff"/><circle cx="12" cy="17.5" r="1.2" fill="#fff"/></svg> Domlaga</span>' : '';
      return '<li class="lhw-row' + (me ? ' me' : '') + (adminView ? ' lhw-click' : '') + '" data-sid="' + esc(r._id || '') + '">' +
        '<span class="lhw-rank">' + x.rank + '</span>' +
        '<span class="lhw-name">' + esc(r.studentName || 'Talaba') + (me ? ' <em>(siz)</em>' : '') + flag + '</span>' +
        score +
        '</li>';
    }).join('') + '</ol>';
  }

  // Mashq guruhga biriktirilgan bo‘lsa, reytingda faqat shu guruh talabalari ko‘rinadi
  function watchLeaderboard(exId, groupId, cb) {
    return db.collection(COL_SUB).where('exerciseId', '==', exId).onSnapshot(
      function (snap) {
        var rows = snap.docs.map(function (d) { return Object.assign({ _id: d.id }, d.data()); });
        if (groupId) rows = rows.filter(function (r) { return r.groupId === groupId; });
        cb(rows);
      },
      function () { cb(null); }
    );
  }

  /* ============================================================
     TALABA
     ============================================================ */
  var S = { uid: null, name: 'Talaba', groupId: '', exercises: [], subs: {}, allTotals: {}, unsubs: [], lbUnsub: null, activeId: null, timerId: null, dictText: {} };

  function stopStudentLb() {
    if (S.lbUnsub) { try { S.lbUnsub(); } catch (e) { /* ignore */ } S.lbUnsub = null; }
  }

  function studentBody() { return document.getElementById('lhwStudentBody'); }

  // Mashq guruhga biriktirilmagan bo‘lsa (guruhsiz) hamma ko‘radi; aks holda faqat o‘z guruhi
  function visibleToStudent(ex) {
    // Individual talaba: faqat Individuals uchun qo'shilgan mashqlar; guruh talabasi individual mashqlarni ko'rmaydi
    if (S.groupId === IND_GROUP) return ex.groupId === IND_GROUP && Array.isArray(ex.assignedTo) && ex.assignedTo.indexOf(S.uid) !== -1;
    return ex.groupId !== IND_GROUP && (!ex.groupId || ex.groupId === S.groupId);
  }

  function openStudent(opts) {
    var root = document.getElementById('lhwStudentRoot');
    if (!root) return;
    if (typeof db === 'undefined') { root.innerHTML = '<div class="lhw-empty">Ma‘lumotlar bazasi ulanmadi: sahifani yangilang.</div>'; return; }
    stopList(S.unsubs);
    stopStudentLb();
    if (S.timerId) { clearInterval(S.timerId); S.timerId = null; }
    S.activeId = null;
    S.uid = (opts && opts.uid) || null;
    S.name = (opts && opts.name) || 'Talaba';
    S.groupId = (opts && opts.groupId) || '';
    root.innerHTML =
      '<div class="lhw-head"><div>' +
        '<h1>Exercises</h1>' +
        '<p>Mashqni oching, bo‘sh joylarni to‘ldiring va topshiring.</p>' +
      '</div></div>' +
      '<div class="lhw-banner"><span class="lhw-banner-ico"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L22 20H2z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#DC2626"/><circle cx="12" cy="17.5" r="1.2" fill="#DC2626"/></svg></span><div><b>Cheating qilmang, o‘qituvchini emas o‘zingizni aldagan bo‘lasiz!</b></div></div>' +
      '<div id="lhwStudentBody"><div class="lhw-muted"><div class="sk-rows" role="status" aria-label="Yuklanmoqda"><i></i><i></i><i></i><i></i></div></div></div>';
    if (!S.uid) return;

    S.unsubs.push(db.collection(COL_EX).onSnapshot(function (snap) {
      S.exercises = sortByCreated(snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }));
      renderStudentList();
    }, function (e) {
      var b = studentBody();
      if (b) b.innerHTML = '<div class="lhw-empty">Mashqlarni yuklab bo‘lmadi: ' + esc(e && e.message) + '</div>';
    }));

    S.unsubs.push(db.collection(COL_SUB).where('studentId', '==', S.uid).onSnapshot(function (snap) {
      S.subs = {};
      snap.docs.forEach(function (d) { var x = d.data(); S.subs[x.exerciseId] = x; });
      if (S.activeId) {
        var openEx = S.exercises.find(function (e) { return e.id === S.activeId; });
        if (openEx && isDict(openEx) && S.subs[openEx.id] && document.getElementById('lhwFormArea')) renderDictResult(openEx, S.subs[openEx.id]);
      }
      renderStudentList();
    }));

    // Hamma talabalarning umumiy balli (o‘rinni hisoblash uchun)
    S.unsubs.push(db.collection(COL_SUB).onSnapshot(function (snap) {
      var totals = {};
      snap.docs.forEach(function (d) {
        var x = d.data();
        // Umumiy reyting: individuallar va guruh talabalari alohida hisoblanadi
        if ((x.groupId === IND_GROUP) !== (S.groupId === IND_GROUP)) return;
        totals[x.studentId] = (totals[x.studentId] || 0) + finalOf(x);
      });
      S.allTotals = totals;
      renderStudentList();
    }, function () { /* o‘rin ko‘rsatilmasa ham ro‘yxat ishlayveradi */ }));

    S.timerId = setInterval(tick, 1000);
    maybeShowWelcome();
  }

  // Har soniyada: qolgan vaqtni yangilaydi; muddat tugasa: forma yopiladi
  function tick() {
    var root = document.getElementById('lhwStudentRoot');
    if (!root || !document.body.contains(root)) return;
    var now = Date.now(), listExpired = false;
    root.querySelectorAll('[data-dl]').forEach(function (el) {
      var left = +el.getAttribute('data-dl') - now;
      var _h = left > 0 ? '<svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="2.5" rx="1" fill="#6B7280"/><rect x="5" y="19.5" width="14" height="2.5" rx="1" fill="#6B7280"/><path d="M7 4.5h10l-5 7z" fill="#F59E0B"/><path d="M7 19.5h10l-5-7z" fill="#FBBF24"/></svg> Qoldi: ' + fmtLeft(left) : '<svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#E5484D"/><rect x="6.5" y="10.5" width="11" height="3" rx="1.5" fill="#fff"/></svg> Vaqt tugadi';
      if (el._lhwLast !== _h) { el._lhwLast = _h; el.innerHTML = _h; }
      el.style.color = timerColor(left);
      if (left <= 0 && el.closest('.lhw-card')) listExpired = true;
    });
    if (S.activeId) {
      var ex = S.exercises.find(function (e) { return e.id === S.activeId; });
      if (ex && isLocked(ex) && !S.subs[ex.id] && (document.getElementById('lhwSubmitForm') || document.getElementById('lhwDictForm'))) renderExpired(ex);
    } else if (listExpired) {
      renderStudentList();
    }
  }

  function renderExpired(ex) {
    var area = document.getElementById('lhwFormArea');
    if (!area) return;
    area.innerHTML = isClosed(ex)
      ? '<div class="lhw-warn"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#6B7280" stroke-width="2"/><rect x="5" y="10" width="14" height="11" rx="2" fill="#6B7280"/><circle cx="12" cy="15.5" r="1.5" fill="#fff"/></svg> Bu mashq yopilgan: hozircha javob kiritib bo‘lmaydi.</div>'
      : '<div class="lhw-warn"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#E5484D"/><rect x="6.5" y="10.5" width="11" height="3" rx="1.5" fill="#fff"/></svg> Bu mashq uchun vaqt tugagan: javob kiritib bo‘lmaydi.</div>';
  }

  // Umumiy reytingdagi o‘rin: mendan yuqori umumiy ballga ega talabalar soni + 1
  function overallRank() {
    var ids = Object.keys(S.allTotals);
    if (!ids.length || !(S.uid in S.allTotals)) return null;
    var mine = S.allTotals[S.uid];
    var above = ids.filter(function (id) { return S.allTotals[id] > mine; }).length;
    return { rank: above + 1, of: ids.length };
  }

  // Talaba birinchi marta Listening bo‘limiga kirganda tabrik chiqadi (bir martalik)
  function maybeShowWelcome() {
    db.collection('students').doc(S.uid).get().then(function (snap) {
      if (!snap.exists || (snap.data() || {}).listeningWelcomed) return;
      showWelcomeModal(S.name, function () {
        db.collection('students').doc(S.uid).update({ listeningWelcomed: true }).catch(function () {});
      });
    }).catch(function () {});
  }

  function showWelcomeModal(name, onClose) {
    if (document.querySelector('.lhw-modal-bg')) return;
    var first = String(name || 'Talaba').split(' ')[0];
    var bg = document.createElement('div');
    bg.className = 'lhw-modal-bg';
    bg.innerHTML =
      '<div class="lhw-modal" role="dialog" aria-modal="true">' +
        '<div class="lhw-modal-emoji"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17l-6.1 3.6 1.4-6.8L2.2 9.1l6.9-.8z" fill="#F5B700" stroke="#D99A00" stroke-width="1"/></svg></div>' +
        '<h2>Tabriklayman, ' + esc(first) + '!</h2>' +
        '<p>Siz <b>Listening marafon</b>ga qo‘shildingiz!</p>' +
        '<p>Jami <b>12 ta marafon</b> bo‘ladi. Har bir mashqda bir nechta bo‘shliq bor: har bir to‘g‘ri javob <b>1 ball</b>.</p>' +
        '<div class="lhw-modal-prize"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="#F5B700"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" fill="none" stroke="#D99A00" stroke-width="1.6"/><rect x="10.5" y="14" width="3" height="4" fill="#D99A00"/><rect x="7" y="18" width="10" height="2.5" rx="1" fill="#B77E00"/></svg> Marafon oxirida eng yuqori ball to‘plagan talabaga <b>sovg‘a</b> beriladi!</div>' +
        '<p class="lhw-modal-warn"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L22 20H2z" fill="#F59E0B" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#fff"/><circle cx="12" cy="17.5" r="1.2" fill="#fff"/></svg> Eslatma: barcha bo‘shliqlar noto‘g‘ri bo‘lsa, bu taxmin deb hisoblanadi: 0 ball, <b>100 ta jazo</b> qayd etiladi va natija domlaga taqdim etiladi.</p>' +
        '<button type="button" class="lhw-modal-btn">Boshlaymiz!</button>' +
      '</div>';
    document.body.appendChild(bg);
    bg.querySelector('.lhw-modal-btn').addEventListener('click', function () {
      bg.remove();
      if (onClose) onClose();
    });
  }

  function renderStudentList() {
    if (S.activeId) return; // mashq ochiq bo‘lsa, forma o‘chib ketmasligi uchun
    var visibleList = S.exercises.filter(visibleToStudent);
    var body = studentBody();
    if (!body) return;
    if (!visibleList.length) {
      body.innerHTML = '<div class="lhw-empty">Hozircha listening uy vazifasi qo‘yilmagan.</div>';
      return;
    }
    var total = 0, done = 0;
    visibleList.forEach(function (ex) { var sb = S.subs[ex.id]; if (sb) { done++; total += finalOf(sb); } });
    var summary = '<div class="lhw-total">' +
      '<div><span class="lhw-total-label">Sizning umumiy ballingiz</span><span class="lhw-total-num">' + total + '</span></div>' +
      '<div class="lhw-total-meta">Topshirildi: ' + done + ' / ' + visibleList.length + '</div>' +
      '<div class="lhw-total-meta"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#E5484D"/><circle cx="12" cy="12" r="6.5" fill="#fff"/><circle cx="12" cy="12" r="3.5" fill="#E5484D"/></svg> Qolgan marafon: ' + Math.max(0, MARATHON_TOTAL - S.exercises.length) + ' ta</div>' +
      (function () {
        var o = overallRank();
        return o ? '<div class="lhw-total-meta"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2h3l1 6H7zM13 2h3l-1 6h-3z" fill="#3B82F6"/><circle cx="12" cy="15" r="6" fill="#F5B700" stroke="#D99A00" stroke-width="1.2"/></svg> Umumiy o‘rin: ' + o.rank + '-o‘rin / ' + o.of + '</div>' : '';
      })() + '</div>';
    body.innerHTML = '<div class="lhw-list">' + visibleList.map(function (ex, i) {
      var sub = S.subs[ex.id];
      var dl = isClosed(ex) ? null : deadlineOf(ex), expired = isLocked(ex);
      var timer = '';
      if (isClosed(ex) && !sub) {
        timer = '<small class="lhw-timer" style="display:block;font-weight:700;color:#6B7280;"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#6B7280" stroke-width="2"/><rect x="5" y="10" width="14" height="11" rx="2" fill="#6B7280"/><circle cx="12" cy="15.5" r="1.5" fill="#fff"/></svg> Yopiq</small>';
      } else if (dl !== null && !sub) {
        timer = expired
          ? '<small class="lhw-timer" style="display:block;font-weight:700;color:#E5484D;"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#E5484D"/><rect x="6.5" y="10.5" width="11" height="3" rx="1.5" fill="#fff"/></svg> Vaqt tugadi</small>'
          : '<small class="lhw-timer" data-dl="' + dl + '" style="display:block;font-weight:700;color:' + timerColor(dl - Date.now()) + ';"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="2.5" rx="1" fill="#6B7280"/><rect x="5" y="19.5" width="14" height="2.5" rx="1" fill="#6B7280"/><path d="M7 4.5h10l-5 7z" fill="#F59E0B"/><path d="M7 19.5h10l-5-7z" fill="#FBBF24"/></svg> Qoldi: ' + fmtLeft(dl - Date.now()) + '</small>';
      }
      var badge = sub
        ? (sub.penalty
            ? '<span class="lhw-badge bad" style="background:rgba(229,72,77,.12);color:#E5484D;">' + (sub.kind === 'dictation' ? 'Chala bajarilgan' : 'Taxmin') + ': ' + sub.penalty + ' ta jazo</span>'
            : '<span class="lhw-badge done" style="background:rgba(31,174,122,.14);color:#1FAE7A;">' + (sub.score || 0) + '/' + subCount(sub) + ' ball</span>')
        : (expired
            ? '<span class="lhw-badge todo" style="background:rgba(120,120,130,.18);color:#6B7280;">Yopilgan</span>'
            : '<span class="lhw-badge todo" style="background:rgba(229,72,77,.12);color:#E5484D;">Topshirilmagan</span>');
      if (sub && sub.graded === false) badge = '<span class="lhw-badge done" style="background:rgba(232,137,12,.14);color:#B45309;">Tekshirilmoqda</span>';
      return '<button type="button" class="lhw-card" data-id="' + esc(ex.id) + '">' +
        '<span class="lhw-num">' + (i + 1) + '</span>' +
        '<span class="lhw-card-title">' + esc(ex.title) + timer + (isDict(ex) ? ' <span class="lhw-dict-btn">ESHITIB YOZISH</span>' : '') + '</span>' + badge +
        '</button>';
    }).join('') + '</div>';
    body.querySelectorAll('.lhw-card').forEach(function (b) {
      b.addEventListener('click', function () { openExercise(b.getAttribute('data-id')); });
    });
  }

  function openExercise(id) {
    var ex = S.exercises.find(function (e) { return e.id === id; });
    var body = studentBody();
    if (!ex || !body) return;
    stopStudentLb();
    S.activeId = id;
    var media = safeUrl(ex.mediaUrl);
    body.innerHTML =
      '<button type="button" class="lhw-back" id="lhwBack">Ro‘yxatga qaytish</button>' +
      '<div class="lhw-detail' + (isDict(ex) && !ex.allowCopy ? ' lhw-protect' : '') + '">' +
        '<h2>' + esc(ex.title) + '</h2>' +
        (media && isDict(ex) ? dictAudioHTML(media) : '') +
        (media && !isDict(ex) ? '<a class="lhw-media" href="' + esc(media) + '" target="_blank" rel="noopener noreferrer"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke="#374151" stroke-width="2"/><rect x="3" y="14" width="5" height="7" rx="2" fill="#3B82F6"/><rect x="16" y="14" width="5" height="7" rx="2" fill="#3B82F6"/></svg> Audio / materialni ochish</a>' : '') +
        (!isClosed(ex) && deadlineOf(ex) !== null && !S.subs[id]
          ? '<p class="lhw-deadline" data-dl="' + deadlineOf(ex) + '" style="font-weight:700;margin:8px 0;"></p>'
          : '') +
        '<div id="lhwFormArea"></div>' +
      '</div>' +
      '<div class="lhw-lb-wrap">' +
        '<h3 class="lhw-sub-title">Reyting</h3>' +
        '<button type="button" class="lhw-btn primary lhw-lb-btn" id="lhwLbBtn"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="12" width="4" height="9" fill="#3B82F6"/><rect x="10" y="7" width="4" height="14" fill="#1FAE7A"/><rect x="17" y="3" width="4" height="18" fill="#F59E0B"/></svg> Jonli reytingni ko‘rish</button>' +
        '<div id="lhwLeaderboard" class="lhw-lb" hidden></div>' +
      '</div>';

    document.getElementById('lhwBack').addEventListener('click', function () {
      stopStudentLb();
      S.activeId = null;
      renderStudentList();
    });
    document.getElementById('lhwLbBtn').addEventListener('click', function () {
      showStudentLeaderboard(ex);
    });

    var sub = S.subs[id];
    if (isDict(ex)) renderDictBody(ex, sub);
    else if (sub) renderResult(ex, sub);
    else if (isLocked(ex)) renderExpired(ex);
    else renderForm(ex);
    tick();
  }

  // Tugma bosilganda reyting jonli (real vaqt) rejimda ochiladi
  function showStudentLeaderboard(ex) {
    var btn = document.getElementById('lhwLbBtn');
    var lb = document.getElementById('lhwLeaderboard');
    if (!lb) return;
    stopStudentLb();
    if (btn) btn.hidden = true;
    lb.hidden = false;
    lb.innerHTML = '<p class="lhw-live"><span class="lhw-dot"></span> Jonli yangilanmoqda</p><div class="lhw-muted"><div class="sk-rows" role="status" aria-label="Yuklanmoqda"><i></i><i></i><i></i><i></i></div></div>';
    S.lbUnsub = watchLeaderboard(ex.id, ex.groupId || '', function (rows) {
      var el = document.getElementById('lhwLeaderboard');
      if (el) el.innerHTML = '<p class="lhw-live"><span class="lhw-dot"></span> Jonli yangilanmoqda</p>' + leaderboardHTML(rows, S.uid, false);
    });
  }

  function renderForm(ex) {
    var area = document.getElementById('lhwFormArea');
    if (!area) return;
    var inputs = '';
    var n = countOf(ex);
    for (var i = 0; i < n; i++) {
      inputs += '<label class="lhw-blank"><span class="lhw-blank-no">' + (i + 1) + '</span>' +
        '<input type="text" autocomplete="off" spellcheck="false" data-i="' + i + '" placeholder="Bo‘sh joy ' + (i + 1) + '"></label>';
    }
    area.innerHTML =
      '<form id="lhwSubmitForm" class="lhw-form-student">' + inputs +
        '<p class="lhw-err" id="lhwSubErr" hidden></p>' +
        '<button type="submit" class="lhw-btn primary" id="lhwSubmitBtn">Topshirish</button>' +
        '<p class="lhw-hint">Diqqat: topshirilgan javobni keyin o‘zgartirib bo‘lmaydi.</p>' +
      '</form>';
    document.getElementById('lhwSubmitForm').addEventListener('submit', function (e) {
      e.preventDefault();
      submitExercise(ex);
    });
  }

  function submitExercise(ex) {
    var err = document.getElementById('lhwSubErr');
    var btn = document.getElementById('lhwSubmitBtn');
    if (isLocked(ex)) { renderExpired(ex); return; }
    var answers = [];
    document.querySelectorAll('#lhwFormArea input[data-i]').forEach(function (inp) {
      answers[+inp.getAttribute('data-i')] = inp.value.trim();
    });
    var n = countOf(ex);
    for (var i = 0; i < n; i++) {
      if (!answers[i]) { showErr(err, 'Barcha ' + n + ' ta bo‘sh joyni to‘ldiring.'); return; }
      if (answers[i].length > MAX_ANSWER_LEN) { showErr(err, 'Javob juda uzun.'); return; }
    }
    if (err) err.hidden = true;
    btn.disabled = true;

    var ref = db.collection(COL_SUB).doc(ex.id + '_' + S.uid);
    ref.get().then(function (snap) {
      if (snap.exists) return snap.data(); // allaqachon topshirilgan
      var g = grade(ex.answers, answers);
      var data = {
        exerciseId: ex.id,
        studentId: S.uid,
        studentName: S.name,
        groupId: S.groupId || '',
        answers: answers,
        score: g.score,
        total: countOf(ex),
        marks: g.marks,
        penalty: g.penalty,
        finalScore: g.finalScore,
        flagged: g.flagged,
        submittedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      return ref.set(data).then(function () { return data; });
    }).then(function (data) {
      S.subs[ex.id] = data;
      if (S.activeId === ex.id) renderResult(ex, data); // talaba boshqa mashqqa o‘tib ketmagan bo‘lsa
    }).catch(function (e) {
      btn.disabled = false;
      var denied = e && (e.code === 'permission-denied' || /permission/i.test(e.message || ''));
      showErr(err, denied && isLocked(ex)
        ? (isClosed(ex) ? 'Mashq yopilgan: javob qabul qilinmaydi.' : 'Vaqt tugagan: javob qabul qilinmaydi.')
        : 'Xatolik: ' + (e && e.message ? e.message : 'topshirib bo‘lmadi'));
    });
  }

  /* ---------- Eshitib yozish: talaba ---------- */
  function dictAudioHTML(url) {
    var direct = /\.(mp3|wav|ogg|m4a|aac|webm)(\?|#|$)/i.test(url);
    return direct
      ? '<audio class="lhw-audio" controls preload="metadata" controlslist="nodownload noplaybackrate" src="' + esc(url) + '"></audio>'
      : '<a class="lhw-media" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Audioni ochish</a>';
  }

  function getDictKey(exId) {
    return db.collection(COL_KEY).doc(exId).get().then(function (s) {
      return s.exists ? String((s.data() || {}).transcript || '') : null;
    });
  }

  // Talaba matnidagi belgilar va to‘g‘ri javoblar (faqat shu talabaning o‘z matni uchun)
  function annOf(g) { return { c: g.codes, m: g.missAt, f: g.fixes || {}, mw: g.missW || [] }; }

  function dictSummary(g) {
    return { refN: g.refN, eq: g.eq, spell: g.spell, wrong: g.wrong, missing: g.missing, extra: g.extra, pct: g.pct, ok: !!g.ok };
  }

  // Baholangan javobning barcha maydonlari (ball, jazo, belgilar)
  function dictFields(g) {
    return {
      graded: true, score: g.score, finalScore: g.score,
      penalty: g.ok ? 0 : DICT_PENALTY, flagged: !g.ok,
      ann: annOf(g), diff: dictSummary(g)
    };
  }

  // Asl matn bor bo‘lsa: javob darhol baholanadi; yo‘q bo‘lsa: admin tekshirguncha "Tekshirilmoqda"
  function dictSubData(ex, key, text) {
    var g = key ? dictDiff(key, text) : null;
    var data = {
      exerciseId: ex.id, studentId: S.uid, studentName: S.name, groupId: S.groupId || '',
      kind: 'dictation', graded: !!g, answers: [], marks: [], total: DICT_POINTS, penalty: 0, flagged: false,
      score: g ? g.score : 0, finalScore: g ? g.score : 0,
      submittedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (g) Object.assign(data, dictFields(g));
    return data;
  }

  function renderDictBody(ex, sub) {
    var area = document.getElementById('lhwFormArea');
    if (!area) return;
    if (sub) { renderDictResult(ex, sub); return; }
    if (isLocked(ex)) { renderExpired(ex); return; }
    area.innerHTML =
      '<form id="lhwDictForm" class="lhw-form-student">' +
        '<p class="lhw-hint">Audioni eshiting va eshitganingizni o‘zingiz yozing. Matnni nusxalab bo‘lmaydi. Topshirgach o‘zgartirib bo‘lmaydi.</p>' +
        '<textarea id="lhwDictText" class="lhw-dict-ta" maxlength="' + DICT_MAX + '" rows="10" spellcheck="false" autocomplete="off" placeholder="Eshitganingizni shu yerga yozing..."></textarea>' +
        '<p class="lhw-err" id="lhwSubErr" hidden></p>' +
        '<button type="submit" class="lhw-btn primary" id="lhwSubmitBtn">Topshirish</button>' +
      '</form>';
    var ta = document.getElementById('lhwDictText');
    if (!ex.allowCopy) {
      ['copy', 'cut', 'paste', 'contextmenu', 'dragstart', 'drop'].forEach(function (evt) {
        ta.addEventListener(evt, function (e) { e.preventDefault(); });
      });
    }
    document.getElementById('lhwDictForm').addEventListener('submit', function (e) {
      e.preventDefault();
      submitDictation(ex);
    });
    growDictTa(ta);
    protectView();
  }

  // Matn maydonini kattalashtirish: yozgan sari o‘sadi + belgilar hisoblagichi
  function growDictTa(ta) {
    if (!ta || ta.dataset.grow) return;
    ta.dataset.grow = '1';
    var cnt = document.createElement('div');
    cnt.className = 'lhw-dict-count';
    ta.parentNode.insertBefore(cnt, ta.nextSibling);
    function fit() {
      var n = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
      cnt.textContent = n + ' so‘z · ' + ta.value.length + ' / ' + DICT_MAX + ' belgi';
    }
    ta.addEventListener('input', fit);
    fit();
  }

  function submitDictation(ex) {
    var err = document.getElementById('lhwSubErr');
    var btn = document.getElementById('lhwSubmitBtn');
    if (isLocked(ex)) { renderExpired(ex); return; }
    var ta = document.getElementById('lhwDictText');
    var text = ta ? ta.value.trim() : '';
    if (!dictTokens(text).length) { showErr(err, 'Eshitganingizni yozing: matn bo‘sh.'); return; }
    if (text.length > DICT_MAX) { showErr(err, 'Matn juda uzun (' + DICT_MAX + ' belgigacha).'); return; }
    if (err) err.hidden = true;
    btn.disabled = true;
    var id = ex.id + '_' + S.uid;
    var subRef = db.collection(COL_SUB).doc(id);
    var txtRef = db.collection(COL_TXT).doc(id);
    subRef.get().then(function (snap) {
      if (snap.exists) return snap.data();
      return getDictKey(ex.id).then(function (key) {
        var data = dictSubData(ex, key, text);
        var batch = db.batch();
        batch.set(txtRef, { exerciseId: ex.id, studentId: S.uid, text: text, submittedAt: data.submittedAt });
        batch.set(subRef, data);
        return batch.commit().then(function () { return data; });
      });
    }).then(function (data) {
      S.subs[ex.id] = data;
      S.dictText[ex.id] = text;
      if (S.activeId === ex.id) renderDictResult(ex, data);
    }).catch(function (e) {
      btn.disabled = false;
      var denied = e && (e.code === 'permission-denied' || /permission/i.test(e.message || ''));
      showErr(err, denied && isLocked(ex)
        ? 'Mashq yopilgan yoki vaqt tugagan: javob qabul qilinmaydi.'
        : 'Xatolik: ' + (e && e.message ? e.message : 'topshirib bo‘lmadi'));
    });
  }

  // Talaba o‘z matnini xatolari bilan ko‘radi: noto‘g‘ri so‘z qizil, imlo sariq, ortiqcha kulrang, tushib qolgan joy "…"
  function annotateText(raw, ann) {
    var chunks = String(raw || '').match(/\S+/g) || [];
    var codes = String(ann.c || ''), miss = ann.m || [], fix = ann.f || {}, mw = ann.mw || [], ti = 0, html = '';
    // Tushib qolgan so‘z(lar): to‘g‘ri so‘z yashil ko‘rinadi; eski yozuvlarda faqat belgi
    var missHtml = function (pos) {
      var items = mw.filter(function (x) { return x.at === pos; });
      if (items.length) return items.map(function (x) { return '<span class="dd-fix">' + esc(x.w) + '</span> '; }).join('');
      return miss.indexOf(pos) !== -1 ? '<span class="dd-miss" title="Tushib qolgan so‘z">…</span> ' : '';
    };
    chunks.forEach(function (ch) {
      var n = dictTokens(ch).length;
      if (n === 0) { html += esc(ch) + ' '; return; }
      html += missHtml(ti);
      var cs = codes.substr(ti, n);
      var cls = cs.indexOf('w') !== -1 ? 'dd-wrong' : cs.indexOf('x') !== -1 ? 'dd-extra' : cs.indexOf('s') !== -1 ? 'dd-spell' : '';
      var fixTxt = '';
      for (var k = 0; k < n && !fixTxt; k++) if (fix[ti + k] !== undefined) fixTxt = fix[ti + k];
      html += (cls ? '<span class="' + cls + '">' + esc(ch) + '</span>' : esc(ch)) +
        (fixTxt ? ' <span class="dd-fix">' + esc(fixTxt) + '</span>' : '') + ' ';
      ti += n;
    });
    html += missHtml(ti);
    return html;
  }

  function paintDictText(ex, sub) {
    var el = document.getElementById('lhwDictMine');
    if (!el) return;
    var t = S.dictText[ex.id];
    if (t == null) { el.textContent = 'Yuklanmoqda…'; return; }
    if (sub && sub.graded !== false && sub.ann) el.innerHTML = annotateText(t, sub.ann);
    else el.textContent = t || '—';
  }

  function renderDictResult(ex, sub) {
    var area = document.getElementById('lhwFormArea');
    if (!area) return;
    var mineId = ex.id + '_' + S.uid;
    var textHtml = '<div class="lhw-dict-mine"><b>Sizning matningiz:</b><div id="lhwDictMine" class="lhw-dict-text">' +
      esc(S.dictText[ex.id] || 'Yuklanmoqda…') + '</div></div>';
    if (S.dictText[ex.id] == null) {
      db.collection(COL_TXT).doc(mineId).get().then(function (s) {
        var t = s.exists ? String((s.data() || {}).text || '') : '';
        S.dictText[ex.id] = t;
        paintDictText(ex, S.subs[ex.id] || sub);
      }).catch(function () {
        var el = document.getElementById('lhwDictMine');
        if (el) el.textContent = 'Yuklab bo‘lmadi';
      });
    }
    if (sub.graded === false) {
      area.innerHTML = '<div class="lhw-result">' +
        '<div class="lhw-warn lhw-pending">Javobingiz qabul qilindi. Natija o‘qituvchi tekshirgach chiqadi.</div>' +
        textHtml + '</div>';
      bindDictEdit(ex, sub);
      return;
    }
    var d = sub.diff || {};
    area.innerHTML = '<div class="lhw-result">' +
      '<div class="lhw-score-big">' + (sub.score || 0) + '<span>/' + DICT_POINTS + '</span></div>' +
      (sub.penalty ? '<div class="lhw-warn">Chala bajarilgan: matnning kamida ' + DICT_MIN_PCT + '% ini to‘g‘ri yozish kerak edi. Ball hisobga olinmadi, ' + sub.penalty + ' ta jazo qayd etildi.</div>' : '') +
      '<p class="lhw-muted">Aniqlik: <b>' + (d.pct || 0) + '%</b>. Natija topshirilgan: o‘zgartirib bo‘lmaydi.</p>' +
      '<ul class="lhw-dict-stats">' +
        '<li class="ok">To‘g‘ri: <b>' + (d.eq || 0) + '</b></li>' +
        '<li class="spell">Imlo xatosi: <b>' + (d.spell || 0) + '</b></li>' +
        '<li class="bad">Noto‘g‘ri so‘z: <b>' + (d.wrong || 0) + '</b></li>' +
        '<li class="bad">Tushib qolgan: <b>' + (d.missing || 0) + '</b></li>' +
        '<li class="extra">Ortiqcha: <b>' + (d.extra || 0) + '</b></li>' +
      '</ul>' + textHtml +
      (sub.ann ? '<p class="lhw-hint">Belgilar: <span class="dd-wrong">noto‘g‘ri so‘z</span> · <span class="dd-spell">imlo xatosi</span> · <span class="dd-extra">ortiqcha</span> · <span class="dd-fix">yashil</span> to‘g‘ri javob</p>' : '') +
      '<p class="lhw-hint lhw-ask-teacher">To‘g‘ri matnni o‘qituvchingizdan oling.</p>' +
    '</div>';
    paintDictText(ex, sub);
    bindDictEdit(ex, sub);
  }

  // Admin ruxsat bergan bo‘lsa: talaba o‘z matnini muddat tugaguncha tahrirlaydi
  function bindDictEdit(ex, sub) {
    var area = document.getElementById('lhwFormArea');
    var box = area && area.querySelector('.lhw-result');
    if (!box || !ex.allowEdit || isLocked(ex)) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'lhw-btn sm';
    b.id = 'lhwDictEditBtn';
    b.textContent = 'Matnni tahrirlash';
    b.addEventListener('click', function () { renderDictEdit(ex); });
    box.appendChild(b);
  }

  function renderDictEdit(ex) {
    var area = document.getElementById('lhwFormArea');
    if (!area) return;
    if (!ex.allowEdit || isLocked(ex)) { renderExpired(ex); return; }
    area.innerHTML =
      '<form id="lhwDictEditForm" class="lhw-form-student">' +
        '<p class="lhw-hint">Matnni tahrirlang. Saqlagandan keyin javob qayta tekshiriladi.</p>' +
        '<textarea id="lhwDictEditText" class="lhw-dict-ta" maxlength="' + DICT_MAX + '" rows="10" spellcheck="false">' + esc(S.dictText[ex.id] || '') + '</textarea>' +
        '<p class="lhw-err" id="lhwDictEditErr" hidden></p>' +
        '<div class="lhw-actions">' +
          '<button type="submit" class="lhw-btn primary" id="lhwDictEditSave">Saqlash</button>' +
          '<button type="button" class="lhw-btn" id="lhwDictEditCancel">Bekor qilish</button>' +
        '</div>' +
      '</form>';
    growDictTa(document.getElementById('lhwDictEditText'));
    document.getElementById('lhwDictEditCancel').addEventListener('click', function () {
      if (S.subs[ex.id]) renderDictResult(ex, S.subs[ex.id]);
    });
    document.getElementById('lhwDictEditForm').addEventListener('submit', function (e) {
      e.preventDefault();
      saveDictEdit(ex);
    });
  }

  function saveDictEdit(ex) {
    var err = document.getElementById('lhwDictEditErr');
    var btn = document.getElementById('lhwDictEditSave');
    if (!ex.allowEdit || isLocked(ex)) { renderExpired(ex); return; }
    var ta = document.getElementById('lhwDictEditText');
    var text = ta ? ta.value.trim() : '';
    if (!dictTokens(text).length) { showErr(err, 'Matn bo‘sh bo‘lmasin.'); return; }
    if (text.length > DICT_MAX) { showErr(err, 'Matn juda uzun (' + DICT_MAX + ' belgigacha).'); return; }
    if (err) err.hidden = true;
    btn.disabled = true;
    var id = ex.id + '_' + S.uid;
    var now = firebase.firestore.FieldValue.serverTimestamp();
    var batch = db.batch();
    getDictKey(ex.id).then(function (key) {
      var g = key ? dictDiff(key, text) : null;
      var upd = { editedAt: now };
      if (g) Object.assign(upd, dictFields(g));
      else { upd.graded = false; upd.score = 0; upd.finalScore = 0; upd.penalty = 0; upd.flagged = false; upd.ann = firebase.firestore.FieldValue.delete(); upd.diff = firebase.firestore.FieldValue.delete(); }
      var b = db.batch();
      b.update(db.collection(COL_TXT).doc(id), { text: text, editedAt: now });
      b.update(db.collection(COL_SUB).doc(id), upd);
      return b.commit().then(function () { return g; });
    }).then(function (g) {
      S.dictText[ex.id] = text;
      var sub = Object.assign({}, S.subs[ex.id], { graded: !!g, score: g ? g.score : 0, finalScore: g ? g.score : 0 });
      if (g) Object.assign(sub, dictFields(g));
      else { delete sub.ann; delete sub.diff; }
      S.subs[ex.id] = sub;
      renderDictResult(ex, sub);
    }).catch(function (e) {
      btn.disabled = false;
      var denied = e && (e.code === 'permission-denied' || /permission/i.test(e.message || ''));
      showErr(err, denied ? 'Tahrirlash yopilgan: o‘zgartirib bo‘lmaydi.' : 'Xatolik: ' + (e && e.message ? e.message : 'saqlanmadi'));
    });
  }

  // Nusxalash, kesish, joylashtirish, o‘ng tugma va tanlashni cheklaydi (faqat shu brauzer ichida)
  var _protectOn = false;
  function protectView() {
    if (_protectOn) return;
    _protectOn = true;
    var active = function () { return !!document.querySelector('.lhw-protect'); };
    ['copy', 'cut', 'paste', 'contextmenu', 'dragstart'].forEach(function (evt) {
      document.addEventListener(evt, function (e) { if (active()) e.preventDefault(); }, true);
    });
    document.addEventListener('selectstart', function (e) {
      if (active() && !(e.target && e.target.closest && e.target.closest('textarea'))) e.preventDefault();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (!active()) return;
      var k = String(e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 's', 'p', 'u'].indexOf(k) !== -1) e.preventDefault();
    }, true);
  }

  function renderResult(ex, sub) {
    var area = document.getElementById('lhwFormArea');
    if (!area) return;
    var marks = sub.marks || [];
    var answers = sub.answers || [];
    var rows = '';
    var n = subCount(sub);
    for (var i = 0; i < n; i++) {
      var ok = !!marks[i];
      // To‘g‘ri javoblar talabaga ko‘rsatilmaydi: faqat o‘z javobi va belgisi
      rows += '<li class="lhw-res ' + (ok ? 'ok' : 'bad') + '">' +
        '<span class="lhw-blank-no">' + (i + 1) + '</span>' +
        '<span class="lhw-res-yours">' + esc(answers[i] || '-') + '</span>' +
        '<span class="lhw-res-mark">' + (ok ? '✓' : '✗') + '</span>' +
        '</li>';
    }
    var score = sub.score || 0;
    area.innerHTML =
      '<div class="lhw-result">' +
        '<div class="lhw-score-big">' + score + '<span>/' + n + '</span></div>' +
        '<p class="lhw-muted">Siz ' + n + ' ta bo‘shliqdan ' + score + 'tasini to‘g‘ri topdingiz. Natija topshirilgan: o‘zgartirib bo‘lmaydi.</p>' +
        (sub.penalty ? '<div class="lhw-warn"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L22 20H2z" fill="#F59E0B" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#fff"/><circle cx="12" cy="17.5" r="1.2" fill="#fff"/></svg> Taxmin aniqlandi: 0 ball, ' + sub.penalty + ' ta jazo qayd etildi. Natija domlaga taqdim etildi.</div>' : '') +
        '<ol class="lhw-res-list">' + rows + '</ol>' +
        '<p class="lhw-hint lhw-ask-teacher"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2" fill="#3B82F6"/><path d="M3 6l9 7 9-7" fill="none" stroke="#fff" stroke-width="1.8"/></svg> To‘g‘ri javoblarni o‘qituvchingizdan oling.</p>' +
      '</div>';
  }

  /* ============================================================
     ADMIN
     ============================================================ */
  var A = { exercises: [], unsubs: [], lbUnsub: null, editingId: null, lbId: null, detailSid: null, lastRows: [], allSubs: [], groupNames: {}, keys: {}, groupRoster: null, overallGroup: '', curGroup: null, groupQuery: '' };
  A.mode = 'groups';              // 'groups': oddiy guruhlar; 'individual': faqat Individuals
  A.rootId = 'lhwAdminRoot';
  A.assignSel = {};      // Individuals: mashq biriktiriladigan talabalar {uid: true}
  A.inds = null;         // individuals ro'yxati [{id, name}]
  A.assignQ = '';
  var NONE = '__none';   // "Guruhsiz" papka (guruhga biriktirilmagan mashqlar)

  function stopAdminLb() {
    if (A.lbUnsub) { try { A.lbUnsub(); } catch (e) { /* ignore */ } A.lbUnsub = null; }
  }

  /* ---------- Individuals: mashqni tanlangan talabalarga biriktirish ---------- */
  function loadInds() {
    if (A.inds) return Promise.resolve(A.inds);
    return db.collection('individuals').get().then(function (snap) {
      A.inds = snap.docs.map(function (d) { var x = d.data() || {}; return { id: d.id, name: x.name || x.email || d.id }; })
        .sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
      return A.inds;
    });
  }

  function renderAssign() {
    var wrap = document.getElementById('lhwAssignWrap');
    if (!wrap) return;
    var list = A.inds;
    var n = Object.keys(A.assignSel).length;
    var q = String(A.assignQ || '').trim().toLowerCase();
    var body;
    if (!list) body = '<p class="lhw-muted">Talabalar yuklanmoqda…</p>';
    else if (!list.length) body = '<p class="lhw-muted">Hali individual talaba yo‘q.</p>';
    else {
      var shown = q ? list.filter(function (s2) { return String(s2.name).toLowerCase().indexOf(q) !== -1; }) : list;
      body = shown.length ? shown.map(function (s2) {
        return '<label class="lhw-pick"><input type="checkbox" data-uid="' + esc(s2.id) + '"' + (A.assignSel[s2.id] ? ' checked' : '') + '> <span>' + esc(s2.name) + '</span></label>';
      }).join('') : '<p class="lhw-muted">Bunday talaba topilmadi.</p>';
    }
    var cnt = wrap.querySelector('.lhw-pick-count');
    var box = wrap.querySelector('.lhw-pick-list');
    if (!box) {
      wrap.innerHTML =
        '<span>Talabalar * <em class="lhw-pick-count"></em></span>' +
        '<div class="lhw-pick-tools"><input type="search" class="lhw-pick-search" placeholder="Talaba qidirish…" autocomplete="off">' +
        '<button type="button" class="lhw-btn sm" data-pick="all">Hammasi</button>' +
        '<button type="button" class="lhw-btn sm" data-pick="none">Tozalash</button></div>' +
        '<div class="lhw-pick-list"></div>' +
        '<p class="lhw-hint">Faqat belgilangan talabalar bu mashqni o‘z profilidagi Listening bo‘limida ko‘radi va bajara oladi.</p>';
      wrap.querySelector('.lhw-pick-search').addEventListener('input', function (e) { A.assignQ = e.target.value; renderAssign(); });
      wrap.addEventListener('change', function (e) {
        var cb = e.target.closest ? e.target.closest('input[data-uid]') : null;
        if (!cb) return;
        var id = cb.getAttribute('data-uid');
        if (cb.checked) A.assignSel[id] = true; else delete A.assignSel[id];
        renderAssign();
      });
      wrap.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button[data-pick]') : null;
        if (!b) return;
        if (b.getAttribute('data-pick') === 'all') {
          var qq = String(A.assignQ || '').trim().toLowerCase();
          (A.inds || []).forEach(function (s2) { if (!qq || String(s2.name).toLowerCase().indexOf(qq) !== -1) A.assignSel[s2.id] = true; });
        } else A.assignSel = {};
        renderAssign();
      });
      cnt = wrap.querySelector('.lhw-pick-count');
      box = wrap.querySelector('.lhw-pick-list');
    }
    cnt.textContent = '(tanlangan: ' + n + ')';
    box.innerHTML = body;
  }

  function setAssigned(ids) {
    A.assignSel = {};
    (ids || []).forEach(function (id) { A.assignSel[id] = true; });
    renderAssign();
  }

  // Rejimga qarab mashq / topshiriqlarni ajratadi (individual mashqlar oddiy admin panelda ko'rinmaydi va aksincha)
  function keepEx(list) {
    return list.filter(function (e) { return A.mode === 'individual' ? e.groupId === IND_GROUP : e.groupId !== IND_GROUP; });
  }
  function keepSubs(list) {
    return list.filter(function (x) { return A.mode === 'individual' ? x.groupId === IND_GROUP : x.groupId !== IND_GROUP; });
  }

  // opts: { mode: 'individual', rootId: 'lhwIndRoot' } : Individuals bo'limi uchun; opts yo'q: oddiy guruhlar paneli
  function openAdmin(opts) {
    var ind = !!(opts && opts.mode === 'individual');
    A.mode = ind ? 'individual' : 'groups';
    A.rootId = (opts && opts.rootId) || 'lhwAdminRoot';
    // Bir vaqtda faqat bitta panel DOMda bo'ladi (id lar takrorlanmasligi uchun)
    ['lhwAdminRoot', 'lhwIndRoot'].forEach(function (id) {
      if (id === A.rootId) return;
      var other = document.getElementById(id);
      if (other) other.innerHTML = '';
    });
    A.exercises = [];
    A.allSubs = [];
    A.groupRoster = null;
    var root = document.getElementById(A.rootId);
    if (!root) return;
    if (typeof db === 'undefined') { root.innerHTML = '<div class="lhw-empty">Ma‘lumotlar bazasi ulanmadi: sahifani yangilang.</div>'; return; }
    stopList(A.unsubs);
    stopAdminLb();
    A.editingId = null;
    A.lbId = null;
    A.curGroup = null;
    A.overallGroup = '';
    A.overallUid = null;

    var blanks = answerRowsHTML(['', '', '', '', '']);

    root.innerHTML =
      '<div class="lhw-head"><div>' +
        '<h1>Listening uy vazifalari</h1>' +
        '<p>Avval guruhni tanlang: mashqlar, mashq qo‘shish va talaba natijalari har bir guruhda alohida. Har bir mashq uchun kerakli sonda (1–40) to‘g‘ri javob kiriting. Talaba bo‘sh joylarni to‘ldiradi; har bir to‘g‘ri javob: 1 ball. Bir nechta to‘g‘ri variant uchun "|" belgisidan foydalaning.</p>' +
      '</div></div>' +
      '<div id="lhwGroupsView"></div>' +
      '<div id="lhwGroupView" hidden>' +
      '<div class="lhw-gbar"><button type="button" class="lhw-btn sm" id="lhwGroupBack">← Guruhlar</button><h2 id="lhwGroupTitle"></h2></div>' +
      '<div class="lhw-tabs" role="tablist">' +
        '<button type="button" class="lhw-tab on" data-tab="ex">Mashqlar <b id="lhwTabExN"></b></button>' +
        '<button type="button" class="lhw-tab" data-tab="res">Talaba natijalari <b id="lhwTabResN"></b></button>' +
      '</div>' +
      '<div id="lhwPaneEx">' +
      '<div class="lhw-admin-grid">' +
        '<form id="lhwAdminForm" class="lhw-form">' +
          '<h3 id="lhwFormTitle">Yangi mashq qo‘shish</h3>' +
          '<label class="lhw-field"><span>Mashq nomi *</span><input type="text" id="lhwTitle" maxlength="120" placeholder="Masalan: 1-mashq"></label>' +
          '<label class="lhw-field"><span>Guruh</span><select id="lhwGroup"><option value="">Barcha guruhlar</option></select></label>' +
          '<label class="lhw-field"><span>Mashq turi</span><select id="lhwKind"><option value="blanks">Bo‘shliqli (javoblar avtomatik tekshiriladi)</option><option value="dictation">Eshitib yozish (dikta)</option></select></label>' +
          '<label class="lhw-field lhw-dict-field lhw-check" style="display:none;"><input type="checkbox" id="lhwAllowCopy"> <span>Talaba matnni nusxalay olsin</span></label>' +
          '<label class="lhw-field lhw-dict-field lhw-check" style="display:none;"><input type="checkbox" id="lhwAllowEdit"> <span>Talaba o‘z matnini tahrirlay olsin (muddatgacha)</span></label>' +
          '<label class="lhw-field lhw-dict-field" style="display:none;"><span>Asl matn: audioda aytilgan so‘zlar (tekshirish uchun, talabaga ko‘rinmaydi)</span><textarea id="lhwTranscript" rows="8" spellcheck="false" placeholder="Audioda aytilgan matnni to‘liq yozing"></textarea></label>' +
          '<p class="lhw-hint lhw-dict-field" id="lhwTrCount" style="display:none;"></p>' +
          '<label class="lhw-field"><span>Topshirish muddati, soat (ixtiyoriy)</span>' +
            '<input type="number" id="lhwHours" min="0.1" max="1000" step="any" placeholder="Masalan: 24 yoki 30 (bo‘sh: cheklanmagan)"></label>' +
          '<p class="lhw-hint">Muddat saqlangan paytdan boshlab hisoblanadi. Tahrirlashda soatni o‘zgartirsangiz, muddat qaytadan hozirdan boshlanadi. Vaqt tugagach talabalar javob kirita olmaydi.</p>' +
          '<label class="lhw-field"><span>Audio / material havolasi (ixtiyoriy)</span><input type="text" id="lhwMedia" placeholder="https://..."></label>' +
          '<div id="lhwBlanksWrap">' +
          '<div class="lhw-bulk">' +
            '<label class="lhw-field"><span><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#F5B700"/></svg> Tezkor kiritish: javoblarni bittada qo‘ying</span>' +
              '<textarea id="lhwBulk" rows="5" spellcheck="false" placeholder="Har qatorda bitta javob (Enter bilan ajrating):&#10;apple&#10;banana | bananas&#10;cat&#10;dog&#10;egg"></textarea></label>' +
            '<p class="lhw-bulk-st" id="lhwBulkSt">Javoblarni shu yerga ustun qilib yozing yoki joylab qo‘ying: pastdagi bo‘sh joylar o‘zi to‘ladi. “1. apple” ko‘rinishidagi raqamlar avtomatik olib tashlanadi.</p>' +
          '</div>' +
          '<div class="lhw-answers" id="lhwAnswers">' + blanks + '</div>' +
          '<div class="lhw-blank-tools"><button type="button" class="lhw-btn sm" id="lhwAddBlank">+ Bo‘sh joy qo‘shish</button>' +
          '<span class="lhw-muted" id="lhwBlankCount"></span></div>' +
          '</div>' +
          '<p class="lhw-err" id="lhwFormErr" hidden></p>' +
          '<div class="lhw-actions">' +
            '<button type="submit" class="lhw-btn primary" id="lhwSave">Saqlash</button>' +
            '<button type="button" class="lhw-btn" id="lhwCancel" hidden>Bekor qilish</button>' +
          '</div>' +
        '</form>' +
        '<div class="lhw-admin-list"><div id="lhwAdminList"></div></div>' +
      '</div></div>' +
      '<div id="lhwPaneRes" hidden><div id="lhwOverall" class="lhw-overall"></div></div>' +
      '<div id="lhwAdminLb" class="lhw-lb-panel" hidden></div>' +
      '</div>';

    if (ind) {
      // Individuals: sarlavha va guruhlar ro'yxati kerak emas: to'g'ridan-to'g'ri mashqlar ochiladi
      var hd = root.querySelector('.lhw-head'); if (hd) hd.style.display = 'none';
      var gb = root.querySelector('.lhw-gbar'); if (gb) gb.style.display = 'none';
      var tl = document.getElementById('lhwTitle');
      var tf = tl && tl.closest ? tl.closest('label') : null;
      if (tf) {
        tf.insertAdjacentHTML('afterend', '<div class="lhw-field lhw-assign" id="lhwAssignWrap"></div>');
        A.assignSel = {};
        renderAssign();
        loadInds().then(renderAssign).catch(function () {
          var w = document.getElementById('lhwAssignWrap');
          if (w) w.innerHTML = '<p class="lhw-err">Talabalar ro‘yxatini yuklab bo‘lmadi.</p>';
        });
      }
    }
    document.getElementById('lhwAdminForm').addEventListener('submit', saveExercise);
    document.getElementById('lhwKind').addEventListener('change', applyKindUI);
    document.getElementById('lhwTranscript').addEventListener('input', updateTrCount);
    initBulkAnswers();
    if (!ind) loadGroupOptions();
    document.getElementById('lhwCancel').addEventListener('click', resetAdminForm);
    document.getElementById('lhwAdminList').addEventListener('click', onAdminListClick);
    document.getElementById('lhwGroupBack').addEventListener('click', showGroups);
    Array.prototype.forEach.call(root.querySelectorAll('.lhw-tab'), function (t) {
      t.addEventListener('click', function () { closeAdminLb(); setTab(t.getAttribute('data-tab')); });
    });
    if (ind) openGroup(IND_GROUP); else renderGroupsView();

    A.unsubs.push(db.collection(COL_SUB).onSnapshot(function (snap) {
      A.allSubs = keepSubs(snap.docs.map(function (d) { return d.data(); }));
      renderOverall();
      renderGroupsView();
    }));

    A.unsubs.push(db.collection(COL_EX).onSnapshot(function (snap) {
      A.exercises = keepEx(sortByCreated(snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); })));
      renderOverall();
      renderGroupsView();
      if (A.lbId && !A.exercises.some(function (e) { return e.id === A.lbId; })) closeAdminLb();
      renderAdminList();
    }, function (e) {
      var list = document.getElementById('lhwAdminList');
      if (list) list.innerHTML = '<div class="lhw-empty">Yuklab bo‘lmadi: ' + esc(e && e.message) + '</div>';
    }));
  }

  // Tezkor kiritish: bitta oynaga har qatorga bitta javob: bo‘sh joylar avtomatik to‘ladi
  function parseBulkLines(text) {
    return String(text || '').split(/\r?\n/)
      .map(function (l) { return l.replace(/^\s*\d{1,2}\s*[.)\-:]\s+/, '').trim(); })
      .filter(function (l) { return l.length; });
  }

  // Javob maydonlari soni o‘zgaruvchan (1 dan MAX_BLANKS gacha)
  function readAnswerValues() {
    return Array.prototype.map.call(document.querySelectorAll('#lhwAnswers input[data-ans]'), function (inp) {
      return inp.value;
    });
  }

  function answerRowsHTML(vals) {
    return vals.map(function (v, i) {
      return '<div class="lhw-ans-row">' +
        '<label class="lhw-field"><span>' + (i + 1) + '-bo‘sh joy javobi *</span>' +
        '<input type="text" data-ans="' + i + '" maxlength="' + MAX_ANSWER_LEN + '" autocomplete="off" value="' + esc(v) + '" placeholder="Masalan: apple  (yoki: apple | apples)"></label>' +
        '<button type="button" class="lhw-btn sm danger" data-rm="' + i + '" title="Bu bo‘sh joyni o‘chirish" aria-label="O‘chirish">✕</button>' +
        '</div>';
    }).join('');
  }

  function updateBlankCount() {
    var n = readAnswerValues().length;
    var el = document.getElementById('lhwBlankCount');
    if (el) el.textContent = 'Bo‘sh joylar: ' + n + ' / ' + MAX_BLANKS;
    var add = document.getElementById('lhwAddBlank');
    if (add) add.disabled = n >= MAX_BLANKS;
  }

  function setAnswerRows(vals) {
    var box = document.getElementById('lhwAnswers');
    if (!box) return;
    box.innerHTML = answerRowsHTML((vals && vals.length) ? vals.slice(0, MAX_BLANKS) : ['']);
    updateBlankCount();
  }

  function initBulkAnswers() {
    var ta = document.getElementById('lhwBulk');
    var st = document.getElementById('lhwBulkSt');
    var box = document.getElementById('lhwAnswers');
    if (!ta || !box) return;
    var defaultMsg = st ? st.textContent : '';
    function setStatus(msg, kind) { if (st) { st.textContent = msg; st.className = 'lhw-bulk-st' + (kind ? ' ' + kind : ''); } }
    function clip(v) { return String(v).slice(0, MAX_ANSWER_LEN); }

    ta.addEventListener('input', function () {
      var all = parseBulkLines(ta.value);
      if (!all.length) { setStatus(defaultMsg); return; }
      var lines = all.slice(0, MAX_BLANKS).map(clip);
      setAnswerRows(lines);
      if (all.length > MAX_BLANKS) setStatus(all.length + ' ta qator kiritildi, faqat dastlabki ' + MAX_BLANKS + ' tasi olindi.', 'warn');
      else setStatus('✓ ' + lines.length + ' ta javob joylashtirildi: pastda tekshirib, “Saqlash” ni bosing.', 'ok');
    });

    // Bo‘sh joy maydoniga ko‘p qatorli matn joylansa: shu maydondan boshlab ketma-ket to‘ldiriladi
    box.addEventListener('paste', function (e) {
      var inp = e.target.closest ? e.target.closest('input[data-ans]') : null;
      if (!inp) return;
      var txt = (e.clipboardData || window.clipboardData).getData('text');
      if (!/\r?\n/.test(txt.trim())) return;
      var lines = parseBulkLines(txt);
      if (lines.length < 2) return;
      e.preventDefault();
      var start = +inp.getAttribute('data-ans');
      var vals = readAnswerValues();
      var n = 0;
      lines.forEach(function (l, k) {
        var idx = start + k;
        if (idx >= MAX_BLANKS) return;
        while (vals.length <= idx) vals.push('');
        vals[idx] = clip(l);
        n++;
      });
      setAnswerRows(vals);
      setStatus('✓ ' + n + ' ta javob joylashtirildi' + (start + lines.length > MAX_BLANKS ? ' (ortiqcha qatorlar olinmadi)' : '') + '.', 'ok');
    });

    // O‘chirish (✕) tugmasi
    box.addEventListener('click', function (e) {
      var rm = e.target.closest ? e.target.closest('button[data-rm]') : null;
      if (!rm) return;
      var vals = readAnswerValues();
      vals.splice(+rm.getAttribute('data-rm'), 1);
      setAnswerRows(vals);
    });

    // + Bo‘sh joy qo‘shish
    var add = document.getElementById('lhwAddBlank');
    if (add) add.addEventListener('click', function () {
      var vals = readAnswerValues();
      if (vals.length >= MAX_BLANKS) return;
      vals.push('');
      setAnswerRows(vals);
      var inps = box.querySelectorAll('input[data-ans]');
      if (inps.length) inps[inps.length - 1].focus();
    });
    updateBlankCount();
  }


  /* ---------- Guruh papkalari (admin) ---------- */

  function groupLabel(key) {
    if (key === IND_GROUP) return 'Individuals';
    if (key === NONE) return 'Guruhsiz (barcha guruhlar)';
    if (A.groupNames[key]) return A.groupNames[key];
    var ex = A.exercises.find(function (e) { return e.groupId === key && e.groupName; });
    return ex ? ex.groupName : String(key);
  }

  // Tanlangan guruhdagi mashqlar (guruh tanlanmagan bo‘lsa: hammasi)
  function exInScope() {
    var g = A.curGroup;
    if (g === null || g === undefined) return A.exercises;
    return A.exercises.filter(function (e) { return g === NONE ? !e.groupId : e.groupId === g; });
  }

  // Tanlangan guruh mashqlariga topshirilgan javoblar
  function subsInScope() {
    var ids = {};
    exInScope().forEach(function (e) { ids[e.id] = 1; });
    return A.allSubs.filter(function (x) { return ids[x.exerciseId]; });
  }

  function updateTabCounts() {
    var a = document.getElementById('lhwTabExN'), b = document.getElementById('lhwTabResN');
    if (!a || !b) return;
    var studs = {};
    subsInScope().forEach(function (x) { studs[x.studentId] = 1; });
    a.textContent = exInScope().length;
    b.textContent = Object.keys(studs).length;
  }

  function groupStats() {
    var map = {};
    function get(k, name) {
      if (!map[k]) map[k] = { key: k, name: name, ex: 0, open: 0, subs: 0, studs: {}, last: 0 };
      return map[k];
    }
    Object.keys(A.groupNames).forEach(function (id) { get(id, A.groupNames[id]); });
    var exGroup = {};
    A.exercises.forEach(function (e) {
      var k = e.groupId || NONE;
      var g = get(k, groupLabel(k));
      g.ex++;
      if (!isLocked(e)) g.open++;
      exGroup[e.id] = k;
    });
    A.allSubs.forEach(function (x) {
      var k = exGroup[x.exerciseId];
      if (!k || !map[k]) return;
      map[k].subs++;
      map[k].studs[x.studentId] = 1;
      map[k].last = Math.max(map[k].last, tsMs(x.submittedAt));
    });
    return Object.keys(map).map(function (k) { return map[k]; }).filter(function (g) {
      return g.key !== NONE || g.ex > 0;
    }).sort(function (a, b) {
      if ((a.key === NONE) !== (b.key === NONE)) return a.key === NONE ? 1 : -1;
      return String(a.name).localeCompare(String(b.name));
    });
  }

  // Ro‘yxatdan yashirilgan guruhlar (faqat shu brauzerda saqlanadi; guruhning o‘zi va mashqlari o‘chmaydi)
  function getHidden() {
    try { var a = JSON.parse(localStorage.getItem('lhw_hidden_groups') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function setHidden(a) {
    try { localStorage.setItem('lhw_hidden_groups', JSON.stringify(a)); } catch (e) { /* ignore */ }
  }

  function renderGroupsView() {
    if (A.mode === 'individual') return;
    var host = document.getElementById('lhwGroupsView');
    if (!host) return;
    if (!document.getElementById('lhwGroupCards')) {
      host.innerHTML =
        '<div class="lhw-gtools"><input type="search" id="lhwGroupSearch" class="lhw-gsearch" placeholder="Guruh qidirish…" autocomplete="off">' +
        '<span class="lhw-muted" id="lhwGroupCount"></span>' +
        '<button type="button" class="lhw-btn sm" id="lhwHiddenToggle" hidden></button></div>' +
        '<div id="lhwGroupCards" class="lhw-gcards"></div>';
      var inp = document.getElementById('lhwGroupSearch');
      inp.value = A.groupQuery || '';
      inp.addEventListener('input', function () { A.groupQuery = inp.value; renderGroupsView(); });
      document.getElementById('lhwGroupCards').addEventListener('click', function (e) {
        var h = e.target.closest('[data-hide]');
        if (h) {
          e.stopPropagation();
          var k = h.getAttribute('data-hide'), hid = getHidden();
          if (hid.indexOf(k) === -1) {
            if (!confirm('“' + groupLabel(k) + '” guruhini Listening ro‘yxatidan olib tashlaysizmi?\n\nGuruhning o‘zi, mashqlari va natijalari o‘chmaydi: faqat shu ro‘yxatda ko‘rinmaydi. Keyin “Yashirilganlar” orqali qaytarish mumkin.')) return;
            hid.push(k);
          }
          setHidden(hid);
          renderGroupsView();
          return;
        }
        var u = e.target.closest('[data-unhide]');
        if (u) {
          e.stopPropagation();
          var k2 = u.getAttribute('data-unhide');
          setHidden(getHidden().filter(function (x) { return x !== k2; }));
          renderGroupsView();
          return;
        }
        var c = e.target.closest('[data-gk]');
        if (c) openGroup(c.getAttribute('data-gk'));
      });
      document.getElementById('lhwHiddenToggle').addEventListener('click', function () {
        A.showHidden = !A.showHidden;
        renderGroupsView();
      });
    }
    var q = String(A.groupQuery || '').trim().toLowerCase();
    var hidden = getHidden();
    var every = groupStats();
    var hiddenN = every.filter(function (g) { return hidden.indexOf(g.key) !== -1; }).length;
    if (!hiddenN) A.showHidden = false;
    var all = every.filter(function (g) { return A.showHidden || hidden.indexOf(g.key) === -1; });
    var tg = document.getElementById('lhwHiddenToggle');
    if (tg) { tg.hidden = !hiddenN; tg.textContent = A.showHidden ? 'Yashirilganlarni berkitish' : 'Yashirilganlar (' + hiddenN + ')'; }
    var list = q ? all.filter(function (g) { return String(g.name).toLowerCase().indexOf(q) !== -1; }) : all;
    var cnt = document.getElementById('lhwGroupCount');
    if (cnt) cnt.textContent = 'Guruhlar: ' + list.length + ' ta';
    var box = document.getElementById('lhwGroupCards');
    if (!all.length) { box.innerHTML = '<div class="lhw-empty">Guruhlar yuklanmoqda yoki hali guruh yo‘q.</div>'; return; }
    if (!list.length) { box.innerHTML = '<div class="lhw-empty">Bunday guruh topilmadi.</div>'; return; }
    box.innerHTML = list.map(function (g) {
      var isHid = hidden.indexOf(g.key) !== -1;
      return '<div class="lhw-gcard' + (g.key === NONE ? ' none' : '') + (isHid ? ' hid' : '') + '" role="button" tabindex="0" data-gk="' + esc(g.key) + '">' +
        (isHid
          ? '<button type="button" class="lhw-gx restore" data-unhide="' + esc(g.key) + '">Qaytarish</button>'
          : '<button type="button" class="lhw-gx" data-hide="' + esc(g.key) + '" title="Ro‘yxatdan olib tashlash" aria-label="Ro‘yxatdan olib tashlash">✕</button>') +
        '<span class="lhw-gcard-name">' + esc(g.name) + '</span>' +
        '<span class="lhw-gcard-meta">' +
          '<span><b>' + g.ex + '</b> mashq</span>' +
          '<span><b>' + g.open + '</b> ochiq</span>' +
          '<span><b>' + Object.keys(g.studs).length + '</b> talaba topshirgan</span>' +
        '</span>' +
        '<span class="lhw-gcard-last">' + (g.last ? 'Oxirgi topshirish: ' + fmtDT(g.last) : 'Hali topshirilmagan') + '</span>' +
      '</div>';
    }).join('');
  }

  function setTab(t) {
    var ex = document.getElementById('lhwPaneEx'), res = document.getElementById('lhwPaneRes');
    if (ex) ex.hidden = t !== 'ex';
    if (res) res.hidden = t !== 'res';
    Array.prototype.forEach.call(document.querySelectorAll('#' + A.rootId + ' .lhw-tab'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-tab') === t);
    });
  }

  // Forma ichidagi \"Guruh\" tanlovi: papka ichida avtomatik shu guruh, alohida tanlash shart emas
  function applyGroupUI() {
    var gsel = document.getElementById('lhwGroup');
    if (!gsel) return;
    var field = gsel.closest ? gsel.closest('.lhw-field') : null;
    var g = A.curGroup;
    if (g && g !== NONE) {
      if (!Array.prototype.some.call(gsel.options, function (o) { return o.value === g; })) {
        var o = document.createElement('option');
        o.value = g; o.textContent = groupLabel(g);
        gsel.appendChild(o);
      }
      gsel.value = g;
      if (field) field.style.display = 'none';
    } else {
      gsel.value = '';
      if (field) field.style.display = '';
    }
  }

  function openGroup(key) {
    closeAdminLb();
    resetAdminForm();
    A.curGroup = key;
    A.overallGroup = '';
    A.overallUid = null;
    A.dictUid = null;
    document.getElementById('lhwGroupsView').hidden = true;
    document.getElementById('lhwGroupView').hidden = false;
    document.getElementById('lhwGroupTitle').textContent = groupLabel(key);
    applyGroupUI();
    setTab('ex');
    renderAdminList();
    renderOverall();
    var r = document.getElementById(A.rootId);
    if (r && r.scrollIntoView && A.mode !== 'individual') r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function showGroups() {
    closeAdminLb();
    resetAdminForm();
    A.curGroup = null;
    A.overallUid = null;
    document.getElementById('lhwGroupView').hidden = true;
    document.getElementById('lhwGroupsView').hidden = false;
    renderGroupsView();
  }

  // Guruhlar ro‘yxatini oquv_groups dan to‘ldiradi
  function loadGroupOptions() {
    db.collection('oquv_groups').orderBy('name').get().then(function (snap) {
      var sel = document.getElementById('lhwGroup');
      if (!sel) return;
      var keep = sel.value;
      snap.docs.forEach(function (d) {
        var o = document.createElement('option');
        o.value = d.id;
        o.textContent = d.data().name || d.id;
        A.groupNames[d.id] = o.textContent;
        sel.appendChild(o);
      });
      sel.value = keep;
      applyGroupUI();
      renderGroupsView();
      if (A.curGroup) { var t = document.getElementById('lhwGroupTitle'); if (t) t.textContent = groupLabel(A.curGroup); }
      if (A.allSubs && A.allSubs.length) renderOverall();
    }).catch(function () { /* guruhlar yuklanmasa ham "Barcha guruhlar" ishlaydi */ });
  }

  function slugName(s) { return String(s || 'guruh').trim().replace(/[^\w\-]+/g, '_'); }

  // Berilgan blokni rasm (PNG) qilib yuklaydi
  function overallExportPng(el, filename) {
    if (!el || typeof html2canvas !== 'function') { alert('Rasm kutubxonasi yuklanmadi'); return; }
    html2canvas(el, {
      scale: 2, backgroundColor: '#ffffff',
      ignoreElements: function (n) { return !!(n.classList && n.classList.contains('lhw-noexp')); },
      onclone: function (doc, node) { node.style.background = '#ffffff'; node.style.color = '#1c1c22'; }
    }).then(function (canvas) {
      canvas.toBlob(function (blob) {
        if (!blob) { alert('Rasmni yaratib bo‘lmadi'); return; }
        var url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      }, 'image/png');
    }).catch(function (e) { alert('Rasmga olib bo‘lmadi: ' + (e && e.message)); });
  }

  // Admin: barcha talabalarning umumiy reytingi (jonli)
  function renderOverall() {
    var box = document.getElementById('lhwOverall');
    if (!box) return;
    updateTabCounts();
    var scopeAll = exInScope();
    var scopeEx = scopeAll.filter(function (e) { return !isDict(e); });   // bo‘shliqli mashqlar
    var dictEx = scopeAll.filter(isDict);                                  // eshitib yozish: alohida reyting
    var scopeSubs = subsInScope();
    var by = {};
    scopeSubs.filter(function (x) { return x.kind !== 'dictation'; }).forEach(function (x) {
      var k = x.studentId;
      if (!by[k]) by[k] = { id: k, name: 'Talaba', groupId: '', total: 0, done: 0, flagged: 0, last: 0 };
      by[k].last = Math.max(by[k].last, tsMs(x.submittedAt));
      by[k].name = x.studentName || by[k].name;
      if (x.groupId) by[k].groupId = x.groupId;
      by[k].total += finalOf(x);
      by[k].done += 1;
      if (x.flagged) by[k].flagged += 1;
    });
    var all = Object.keys(by).map(function (k) { return by[k]; });
    // Talabalarni guruhlar bo‘yicha ajratamiz
    var groups = {};
    all.forEach(function (r) {
      var key = r.groupId || '__none';
      if (!groups[key]) groups[key] = { key: key, name: r.groupId ? (A.groupNames[r.groupId] || (r.groupId === IND_GROUP ? 'Individuals' : '-')) : 'Guruhsiz', rows: [] };
      groups[key].rows.push(r);
    });
    var glist = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) {
      if ((a.key === '__none') !== (b.key === '__none')) return a.key === '__none' ? 1 : -1;
      return String(a.name).localeCompare(String(b.name));
    });
    if (A.overallGroup && !groups[A.overallGroup]) A.overallGroup = '';
    var shown = A.overallGroup ? glist.filter(function (g) { return g.key === A.overallGroup; }) : glist;

    function rowHtml(r, rank) {
      return '<tr>' +
        '<td class="lhw-t-rank">' + rank + '</td>' +
        '<td><button type="button" class="lhw-link" data-uid="' + esc(r.id) + '" data-name="' + esc(r.name) + '">' + esc(r.name) + '</button></td>' +
        '<td class="lhw-t-total">' + r.total + '</td>' +
        '<td>' + r.done + ' / ' + scopeEx.length + '</td>' +
        '<td>' + fmtDT(r.last) + '</td>' +
        '<td>' + (r.flagged ? '<span class="lhw-flag"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L22 20H2z" fill="#F59E0B" stroke="#B45309" stroke-width="1.5" stroke-linejoin="round"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#fff"/><circle cx="12" cy="17.5" r="1.2" fill="#fff"/></svg> ' + r.flagged + '</span>' : '-') + '</td>' +
        '</tr>';
    }
    function groupHtml(g) {
      g.rows.sort(function (a, b) { return b.total - a.total || b.done - a.done; });
      var rank = 0, prev = null;
      var rows = g.rows.map(function (r, idx) {
        if (r.total !== prev) { rank = idx + 1; prev = r.total; }
        return rowHtml(r, rank);
      }).join('');
      return '<div class="lhw-grp" data-gk="' + esc(g.key) + '">' +
        '<div class="lhw-grp-head"><h4>' + esc(g.name) + '</h4><span class="lhw-grp-n">' + g.rows.length + ' ta talaba</span>' +
          '<button type="button" class="lhw-btn sm lhw-noexp lhw-grp-png" data-gk="' + esc(g.key) + '">Rasm</button></div>' +
        '<div class="lhw-overall-wrap"><table class="lhw-table"><thead><tr>' +
          '<th>O‘rin</th><th>Talaba</th><th>Jami ball</th><th>Topshirgan</th><th>Oxirgi topshirgan vaqti</th><th>Taxmin</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    }
    var chip = function (key, label, n) {
      return '<button type="button" class="lhw-gchip' + ((A.overallGroup || '') === key ? ' on' : '') + '" data-ovg="' + esc(key) + '">' + esc(label) + ' <b>' + n + '</b></button>';
    };
    var chips = glist.length > 1
      ? '<div class="lhw-gchips lhw-noexp">' + chip('', 'Hammasi', all.length) + glist.map(function (g) { return chip(g.key, g.name, g.rows.length); }).join('') + '</div>'
      : '';
    box.innerHTML =
      '<div class="lhw-overall-card"' + (!scopeEx.length && dictEx.length ? ' hidden' : '') + '>' +
        '<div class="lhw-lb-head"><h3>' + (dictEx.length ? 'Reyting: bo‘shliqli mashqlar' : 'Umumiy reyting') + '</h3>' +
          '<div class="lhw-lb-tools"><span class="lhw-muted">Mashqlar: ' + scopeEx.length + ' ta · Guruhlar: ' + glist.length + ' ta · Ishtirokchilar: ' + all.length + ' ta</span>' +
          '<button type="button" class="lhw-btn sm lhw-noexp" id="lhwOverallStory" title="Top 10 reytingni storyga qo‘yish (24 soat ko‘rinadi)">Storyga qo‘yish</button>' +
          '<button type="button" class="lhw-btn sm lhw-noexp" id="lhwOverallPng">Rasm yuklash</button><button type="button" class="lhw-btn sm lhw-noexp" id="lhwOverallRefresh"><svg class="lhw-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg> Yangilash</button></div></div>' +
        chips +
        (all.length ? shown.map(groupHtml).join('') : '<p class="lhw-muted">Bu guruhda hali hech kim topshirmagan.</p>') +
        '<div id="lhwOverallDetail"></div>' +
      '</div>' + dictRatingHTML(dictEx, scopeSubs);
    bindDictRating(box);
    var btn = document.getElementById('lhwOverallRefresh');
    if (btn) btn.addEventListener('click', refreshOverall);
    var pngBtn = document.getElementById('lhwOverallPng');
    if (pngBtn) pngBtn.addEventListener('click', function () {
      var gname = A.overallGroup && groups[A.overallGroup] ? '-' + slugName(groups[A.overallGroup].name) : '';
      overallExportPng(box.querySelector('.lhw-overall-card'), 'umumiy-reyting' + gname + '.png');
    });
    // Top 10 reytingni admin storysiga qo'yish (faqat admin panelda: window.admPostStory mavjud bo'lganda)
    var stBtn = document.getElementById('lhwOverallStory');
    if (stBtn) stBtn.addEventListener('click', function () {
      var say = function (m, bad) { if (typeof showToast === 'function') showToast(m, !!bad); else alert(m); };
      var items = [];
      shown.forEach(function (g) { g.rows.forEach(function (r) { items.push({ name: r.name, group: g.name, value: r.total }); }); });
      if (!items.length) { say('Storyga qo‘yish uchun natija yo‘q', true); return; }
      if (typeof window.admPostStory !== 'function' || typeof window.admRankStoryImage !== 'function') {
        say('Story tizimi hali tayyor emas. Sahifani yangilab qayta urinib ko‘ring', true); return;
      }
      var title = shown.length === 1 ? shown[0].name : 'Barcha guruhlar';
      if (!confirm('Listening reytingi (' + title + ', Top 10) storyga qo‘yilsinmi?\nStory 24 soat davomida talabalarga ko‘rinadi.')) return;
      var old = stBtn.textContent; stBtn.disabled = true; stBtn.textContent = 'Joylanmoqda…';
      window.admRankStoryImage({
        title: 'LISTENING REYTINGI', sub: title, items: items, showGroup: shown.length > 1, theme: 2,
        small: items.length + ' ta talaba · ' + scopeEx.length + ' ta mashq'
      }).then(function (img) {
        return window.admPostStory(img, ('Listening reytingi · ' + title).slice(0, 150));
      }).then(function () {
        say('Listening reytingi storyga qo‘yildi');
      }).catch(function (e) {
        console.warn('Story xatosi:', e);
        say(e && e.message === 'limit' ? 'Bir vaqtda 10 tadan ortiq story bo‘lmaydi. Eskisini o‘chiring.' : 'Storyga qo‘yib bo‘lmadi. Firestore qoidalari yangilanganini tekshiring.', true);
      }).then(function () { stBtn.disabled = false; stBtn.textContent = old; });
    });
    box.querySelectorAll('[data-ovg]').forEach(function (c) {
      c.addEventListener('click', function () {
        A.overallGroup = c.getAttribute('data-ovg') || '';
        renderOverall();
      });
    });
    box.querySelectorAll('.lhw-grp-png').forEach(function (c) {
      c.addEventListener('click', function () {
        var key = c.getAttribute('data-gk');
        var el = null;
        box.querySelectorAll('.lhw-grp').forEach(function (x) { if (x.getAttribute('data-gk') === key) el = x; });
        overallExportPng(el, 'reyting-' + slugName(groups[key] ? groups[key].name : 'guruh') + '.png');
      });
    });
    box.querySelectorAll('[data-uid]').forEach(function (b) {
      b.addEventListener('click', function () {
        var uid = b.getAttribute('data-uid');
        showOverallDetail(A.overallUid === uid ? null : uid, b.getAttribute('data-name'));
      });
    });
    if (A.overallUid) showOverallDetail(A.overallUid, A.overallName);
  }


  /* ---------- Eshitib yozish reytingi: aniqlik foizi bo‘yicha ---------- */

  function dictRows(dictEx, subs) {
    var ids = {};
    dictEx.forEach(function (e) { ids[e.id] = 1; });
    var by = {};
    subs.forEach(function (x) {
      if (x.kind !== 'dictation' || !ids[x.exerciseId]) return;
      var k = x.studentId;
      if (!by[k]) by[k] = { id: k, name: 'Talaba', done: 0, graded: 0, sum: 0, flagged: 0, last: 0 };
      var r = by[k];
      r.name = x.studentName || r.name;
      r.done++;
      r.last = Math.max(r.last, tsMs(x.submittedAt));
      if (x.graded !== false && x.diff && typeof x.diff.pct === 'number') { r.graded++; r.sum += x.diff.pct; }
      if (x.graded !== false && x.flagged) r.flagged++;
    });
    var rows = Object.keys(by).map(function (k) {
      var r = by[k];
      r.pct = r.graded ? Math.round(r.sum / r.graded) : null;
      return r;
    });
    rows.sort(function (a, b) {
      var ap = a.pct === null ? -1 : a.pct, bp = b.pct === null ? -1 : b.pct;
      return bp - ap || b.done - a.done || String(a.name).localeCompare(String(b.name));
    });
    return rows;
  }

  function dictRatingHTML(dictEx, subs) {
    if (!dictEx.length) return '';
    var rows = dictRows(dictEx, subs);
    var rank = 0, prev = null;
    var body = rows.map(function (r, idx) {
      if (r.pct !== prev) { rank = idx + 1; prev = r.pct; }
      var pct = r.pct === null
        ? '<span class="lhw-muted">Tekshirilmoqda</span>'
        : '<b class="lhw-pct ' + (r.pct >= DICT_MIN_PCT ? 'ok' : 'bad') + '">' + r.pct + '%</b>';
      return '<tr>' +
        '<td class="lhw-t-rank">' + rank + '</td>' +
        '<td><button type="button" class="lhw-link" data-duid="' + esc(r.id) + '" data-name="' + esc(r.name) + '">' + esc(r.name) + '</button></td>' +
        '<td class="lhw-t-total">' + pct + '</td>' +
        '<td>' + r.done + ' / ' + dictEx.length + '</td>' +
        '<td>' + fmtDT(r.last) + '</td>' +
        '<td>' + (r.flagged ? '<span class="lhw-flag">' + r.flagged + '</span>' : '-') + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="lhw-overall-card lhw-dict-rating" id="lhwDictRating">' +
      '<div class="lhw-lb-head"><h3>Eshitib yozish reytingi</h3>' +
        '<div class="lhw-lb-tools"><span class="lhw-muted">Aniqlik foizi bo‘yicha · Mashqlar: ' + dictEx.length + ' ta · Ishtirokchilar: ' + rows.length + ' ta</span>' +
        '<button type="button" class="lhw-btn sm lhw-noexp" id="lhwDictPng">Rasm yuklash</button></div></div>' +
      (rows.length
        ? '<div class="lhw-overall-wrap"><table class="lhw-table"><thead><tr>' +
            '<th>O‘rin</th><th>Talaba</th><th>Aniqlik foizi</th><th>Topshirgan</th><th>Oxirgi topshirgan vaqti</th><th>Taxmin</th>' +
          '</tr></thead><tbody>' + body + '</tbody></table></div>' +
          '<p class="lhw-hint">Aniqlik: talaba matnining asl matnga mosligi (bir nechta mashq bo‘lsa, o‘rtachasi). ' + DICT_MIN_PCT + '% dan past bo‘lsa ball berilmaydi.</p>'
        : '<p class="lhw-muted">Bu guruhda eshitib yozishni hali hech kim topshirmagan.</p>') +
      '<div id="lhwDictDetail"></div>' +
    '</div>';
  }

  function bindDictRating(box) {
    var png = document.getElementById('lhwDictPng');
    if (png) png.addEventListener('click', function () {
      var g = A.curGroup && A.curGroup !== NONE ? '-' + slugName(groupLabel(A.curGroup)) : '';
      overallExportPng(document.getElementById('lhwDictRating'), 'eshitib-yozish-reyting' + g + '.png');
    });
    box.querySelectorAll('[data-duid]').forEach(function (b) {
      b.addEventListener('click', function () {
        var uid = b.getAttribute('data-duid');
        showDictOverallDetail(A.dictUid === uid ? null : uid, b.getAttribute('data-name'));
      });
    });
    if (A.dictUid) showDictOverallDetail(A.dictUid, A.dictName);
  }

  // Talaba ustiga bosilganda: har bir eshitib yozish mashqi bo‘yicha aniqlik va xatolar
  function showDictOverallDetail(uid, name) {
    A.dictUid = uid || null;
    A.dictName = name || '';
    var box = document.getElementById('lhwDictDetail');
    if (!box) return;
    if (!uid) { box.innerHTML = ''; return; }
    var mine = {};
    subsInScope().forEach(function (x) { if (x.studentId === uid && x.kind === 'dictation') mine[x.exerciseId] = x; });
    var items = exInScope().filter(isDict).map(function (ex, idx) {
      var title = ex.title || ('Mashq ' + (idx + 1));
      var sub = mine[ex.id];
      if (!sub) return '<li class="lhw-res-ex none"><div class="lhw-res-ex-h"><b>' + esc(title) + '</b><span class="lhw-muted">Topshirilmagan</span></div></li>';
      if (sub.graded === false || !sub.diff) return '<li class="lhw-res-ex"><div class="lhw-res-ex-h"><b>' + esc(title) + '</b><span class="lhw-muted">Tekshirilmoqda</span></div>' + '<div class="lhw-dict-diff" data-dtxt="' + esc(ex.id) + '">Matn yuklanmoqda…</div>' + '</li>';
      var d = sub.diff;
      return '<li class="lhw-res-ex"><div class="lhw-res-ex-h"><b>' + esc(title) + '</b>' +
        '<span class="lhw-muted"><b class="lhw-pct ' + (d.pct >= DICT_MIN_PCT ? 'ok' : 'bad') + '">' + d.pct + '%</b> · ' + finalOf(sub) + ' ball · ' + fmtDT(tsMs(sub.submittedAt)) + '</span></div>' +
        '<div class="lhw-muted">To‘g‘ri so‘z: ' + (d.eq || 0) + ' · Imlo xatosi: ' + (d.spell || 0) + ' · Noto‘g‘ri: ' + (d.wrong || 0) +
        ' · Tushib qolgan: ' + (d.missing || 0) + ' · Ortiqcha: ' + (d.extra || 0) + ' · Asl matnda: ' + (d.refN || 0) + ' so‘z</div>' + '<div class="lhw-dict-diff" data-dtxt="' + esc(ex.id) + '">Matn yuklanmoqda…</div>' + '</li>';
    }).join('');
    box.innerHTML = '<div class="lhw-admin-detail"><div class="lhw-lb-head"><h3>' + esc(name || 'Talaba') + ': eshitib yozish natijalari</h3></div>' +
      '<ol class="lhw-ex-list">' + items + '</ol>' +
      '<p class="lhw-muted lhw-dd-hint">Qizil so‘z: talaba yozgani, yonidagi yashil so‘z: to‘g‘risi. Sariq: imlo xatosi. Qizil fon: tushib qolgan so‘z. Kulrang chizilgan: ortiqcha so‘z.</p></div>';
    // Talaba yozgan matnlarni yuklab, xatolarini belgilaymiz
    box.querySelectorAll('[data-dtxt]').forEach(function (el) {
      var exId = el.getAttribute('data-dtxt');
      Promise.all([db.collection(COL_TXT).doc(exId + '_' + uid).get(), getKeyText(exId)]).then(function (res) {
        if (A.dictUid !== uid) return;
        if (!res[0].exists) { el.innerHTML = '<span class="lhw-muted">Matn topilmadi.</span>'; return; }
        var txt = String((res[0].data() || {}).text || '');
        if (!txt.trim()) { el.innerHTML = '<span class="lhw-muted">Matn bo‘sh.</span>'; return; }
        el.innerHTML = res[1] ? dictDiff(res[1], txt).ops.map(dictOpHTML).join(' ') : esc(txt);
      }).catch(function (e) {
        el.innerHTML = '<span class="lhw-muted">Yuklab bo‘lmadi: ' + esc(e && e.message) + '</span>';
      });
    });
  }

  // Talaba ustiga bosilganda: har bir mashq bo‘yicha qaysi bo‘shliqni to‘g‘ri/noto‘g‘ri yechgani
  function showOverallDetail(uid, name) {
    A.overallUid = uid || null;
    A.overallName = name || '';
    var box = document.getElementById('lhwOverallDetail');
    if (!box) return;
    if (!uid) { box.innerHTML = ''; return; }
    var mine = {};
    A.allSubs.forEach(function (x) { if (x.studentId === uid) mine[x.exerciseId] = x; });
    var correctAll = 0, totalAll = 0, pointsAll = 0;
    var cards = exInScope().filter(function (e) { return !isDict(e); }).map(function (ex, idx) {
      var title = ex.title || ('Mashq ' + (idx + 1));
      var sub = mine[ex.id];
      if (!sub) {
        return '<li class="lhw-res-ex none"><div class="lhw-res-ex-h"><b>' + esc(title) + '</b><span class="lhw-muted">Topshirilmagan</span></div></li>';
      }
      var answers = sub.answers || [];
      var n = subCount(sub);
      var marks = (sub.marks && sub.marks.length) ? sub.marks : grade(ex.answers, answers).marks;
      var correct = 0, items = '';
      for (var i = 0; i < n; i++) {
        var ok = !!marks[i];
        if (ok) correct++;
        var key = String((ex.answers || [])[i] || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean).join(' / ') || '-';
        items += '<li class="lhw-res ' + (ok ? 'ok' : 'bad') + '">' +
          '<span class="lhw-blank-no">' + (i + 1) + '</span>' +
          '<span class="lhw-res-yours">' + esc(answers[i] || '-') + '</span>' +
          (ok ? '<span class="lhw-res-mark">✓</span>'
              : '<span class="lhw-res-mark">✗ <small>to‘g‘ri: ' + esc(key) + '</small></span>') +
          '</li>';
      }
      correctAll += correct; totalAll += n; pointsAll += finalOf(sub);
      var summary = sub.penalty
        ? 'Taxmin: 0 ball, ' + sub.penalty + ' ta jazo'
        : correct + ' / ' + n + ' to‘g‘ri · ' + finalOf(sub) + ' ball';
      return '<li class="lhw-res-ex"><div class="lhw-res-ex-h"><b>' + esc(title) + '</b><span class="lhw-muted">' + esc(summary) + '</span></div>' +
        '<ol class="lhw-res-list">' + items + '</ol></li>';
    }).join('');
    box.innerHTML = '<div class="lhw-admin-detail">' +
      '<div class="lhw-lb-head"><h3>' + esc(name || 'Talaba') + ': mashqlar natijalari</h3>' +
      '<span class="lhw-muted">Jami: ' + pointsAll + ' ball · ' + correctAll + ' / ' + totalAll + ' to‘g‘ri</span></div>' +
      '<ol class="lhw-ex-list">' + cards + '</ol></div>';
  }

  // Qo‘lda yangilash: barcha topshiriqlarni qayta o‘qiydi
  function refreshOverall() {
    var btn = document.getElementById('lhwOverallRefresh');
    if (btn) btn.disabled = true;
    db.collection(COL_SUB).get().then(function (snap) {
      A.allSubs = keepSubs(snap.docs.map(function (d) { return d.data(); }));
      renderOverall();
    }).catch(function (e) {
      alert('Yangilashda xatolik: ' + (e && e.message));
      if (btn) btn.disabled = false;
    });
  }

  function renderAdminList() {
    var list = document.getElementById('lhwAdminList');
    if (!list) return;
    updateTabCounts();
    var scope = exInScope();
    if (!scope.length) {
      list.innerHTML = '<div class="lhw-empty">Bu guruhda hali mashq yo‘q. Chap tomondagi forma orqali birinchi mashqni qo‘shing.</div>';
      return;
    }
    list.innerHTML = scope.map(function (ex, i) {
      var preview = (ex.answers || []).map(function (a) { return String(a).split('|')[0].trim(); }).join(' · ');
      var dlTxt = '';
      if (isClosed(ex)) {
        dlTxt = ' <span class="lhw-badge todo" style="background:rgba(120,120,130,.18);color:#6B7280;"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#6B7280" stroke-width="2"/><rect x="5" y="10" width="14" height="11" rx="2" fill="#6B7280"/><circle cx="12" cy="15.5" r="1.5" fill="#fff"/></svg> Yopiq</span>';
      } else if (deadlineOf(ex) !== null) {
        dlTxt = isExpired(ex)
          ? ' <span class="lhw-badge todo" style="background:rgba(229,72,77,.12);color:#E5484D;"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#E5484D"/><rect x="6.5" y="10.5" width="11" height="3" rx="1.5" fill="#fff"/></svg> Muddat tugagan: ' + fmtDT(ex.deadlineAt) + '</span>'
          : ' <span class="lhw-badge done" style="background:rgba(31,174,122,.14);color:#1FAE7A;"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="2.5" rx="1" fill="#6B7280"/><rect x="5" y="19.5" width="14" height="2.5" rx="1" fill="#6B7280"/><path d="M7 4.5h10l-5 7z" fill="#F59E0B"/><path d="M7 19.5h10l-5-7z" fill="#FBBF24"/></svg> Muddat: ' + fmtDT(ex.deadlineAt) + '</span>';
      }
      return '<div class="lhw-admin-row" data-id="' + esc(ex.id) + '">' +
        '<div class="lhw-admin-info" style="flex:1 1 220px;min-width:0;">' +
          '<div class="lhw-admin-title"><span class="lhw-num">' + (i + 1) + '</span>' +
            '<span style="min-width:0;overflow-wrap:anywhere;">' + esc(ex.title) + '</span></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px;">' +
            (A.mode === 'individual' ? '<span class="lhw-badge todo">' + (Array.isArray(ex.assignedTo) ? ex.assignedTo.length : 0) + ' ta talaba</span>' : (A.curGroup && A.curGroup !== NONE ? '' : '<span class="lhw-badge todo">' + esc(ex.groupName || 'Barcha guruhlar') + '</span>')) +
            (isDict(ex) ? '<span class="lhw-badge todo">Eshitib yozish</span>' : '<span class="lhw-badge todo">' + countOf(ex) + ' ta bo‘shliq</span>') + dlTxt + '</div>' +
          '<div class="lhw-muted lhw-preview">' + esc(preview) + '</div>' +
        '</div>' +
        '<div class="lhw-admin-btns">' +
          (isDict(ex) ? '<button type="button" class="lhw-btn sm" data-act="regrade">Tekshirish</button>' : '') +
          '<button type="button" class="lhw-btn sm" data-act="lb">Natijalar</button>' +
          (isClosed(ex)
            ? '<button type="button" class="lhw-btn sm" data-act="open"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 7.5-2" fill="none" stroke="#6B7280" stroke-width="2"/><rect x="5" y="10" width="14" height="11" rx="2" fill="#6B7280"/><circle cx="12" cy="15.5" r="1.5" fill="#fff"/></svg> Ochish</button>'
            : '<button type="button" class="lhw-btn sm" data-act="close"><svg class="lhw-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#6B7280" stroke-width="2"/><rect x="5" y="10" width="14" height="11" rx="2" fill="#6B7280"/><circle cx="12" cy="15.5" r="1.5" fill="#fff"/></svg> Yopish</button>') +
          '<button type="button" class="lhw-btn sm" data-act="edit">Tahrirlash</button>' +
          '<button type="button" class="lhw-btn sm danger" data-act="del">O‘chirish</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function findAdminEx(id) {
    return A.exercises.find(function (e) { return e.id === id; });
  }

  function onAdminListClick(e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var row = btn.closest('.lhw-admin-row');
    var ex = row && findAdminEx(row.getAttribute('data-id'));
    if (!ex) return;
    var act = btn.getAttribute('data-act');
    if (act === 'lb') openAdminLb(ex);
    else if (act === 'edit') fillAdminForm(ex);
    else if (act === 'close') closeExercise(ex);
    else if (act === 'open') openExerciseAdmin(ex);
    else if (act === 'regrade') regradeEx(ex);
    else if (act === 'del') deleteExercise(ex);
  }

  // Yopish: talabalar javob kirita olmaydi; vaqt olib tashlanadi (ochilganda qaytadan qo‘yiladi)
  function closeExercise(ex) {
    if (!confirm('“' + ex.title + '” mashqini yopasizmi?\n\nTalabalar javob kirita olmaydi. Muddat olib tashlanadi.')) return;
    db.collection(COL_EX).doc(ex.id).update({ closed: true, deadlineAt: null, durationHours: null, updatedAt: Date.now() })
      .catch(function (er) { alert('Yopishda xatolik: ' + (er && er.message)); });
  }

  // Ochish: yangi muddat (soat) so‘raladi; bo‘sh qoldirilsa: cheklanmagan
  function openExerciseAdmin(ex) {
    var v = prompt('“' + ex.title + '” ochiladi.\nNecha soat ochiq bo‘lsin? (masalan 24 yoki 30; bo‘sh qoldirsangiz: cheklanmagan)', '24');
    if (v === null) return;
    v = String(v).trim().replace(',', '.');
    var hours = v === '' ? null : Number(v);
    if (hours !== null && (!isFinite(hours) || hours <= 0 || hours > 1000)) { alert('Soat 0 dan katta son bo‘lishi kerak.'); return; }
    db.collection(COL_EX).doc(ex.id).update({
      closed: false,
      durationHours: hours,
      deadlineAt: hours === null ? null : Date.now() + Math.round(hours * 3600000),
      updatedAt: Date.now()
    }).catch(function (er) { alert('Ochishda xatolik: ' + (er && er.message)); });
  }

  function openAdminLb(ex) {
    stopAdminLb();
    A.lbId = ex.id;
    A.detailSid = null;
    A.lastRows = [];
    var panel = document.getElementById('lhwAdminLb');
    if (!panel) return;
    panel.hidden = false;
    panel.innerHTML =
      '<div class="lhw-lb-head"><h3>Jonli natijalar: ' + esc(ex.title) + '</h3>' +
        '<button type="button" class="lhw-btn sm" id="lhwLbClose">Yopish</button></div>' +
      '<div id="lhwAdminLbBody"><div class="lhw-muted"><div class="sk-rows" role="status" aria-label="Yuklanmoqda"><i></i><i></i><i></i><i></i></div></div></div>' +
      '<div id="lhwNotSub" class="lhw-notsub"></div>' +
      '<div id="lhwAdminDetail"></div>';
    document.getElementById('lhwLbClose').addEventListener('click', closeAdminLb);
    // Talabaning qatoriga bosilsa: uning javoblari pastda ochiladi (qayta bossa yopiladi)
    panel.onclick = function (e) {
      var row = e.target.closest('.lhw-click');
      if (!row) return;
      var sid = row.getAttribute('data-sid');
      A.detailSid = (A.detailSid === sid) ? null : sid;
      showAdminDetail(A.detailSid);
    };
    A.lbUnsub = watchLeaderboard(ex.id, ex.groupId || '', function (rows) {
      A.lastRows = rows || [];
      var body = document.getElementById('lhwAdminLbBody');
      if (!body) return;
      var flagged = (rows || []).filter(function (r) { return r.flagged; });
      body.innerHTML = leaderboardHTML(rows, null, true) +
        (rows ? '<p class="lhw-muted">Topshirganlar: ' + rows.length + ' ta: qatorga bosing, javoblarini ko‘ring</p>' : '') +
        (flagged.length ? '<div class="lhw-warn">Domlaga taqdim etilgan taxminchilar (' + PENALTY + ' ta jazo): ' +
          flagged.map(function (r) { return esc(r.studentName || 'Talaba'); }).join(', ') + '</div>' : '');
      renderNotSub(A.lastRows);
      if (isDict(ex) && A.keys[ex.id] && (rows || []).some(function (r) { return r.graded === false; })) {
        gradePending(ex.id, A.keys[ex.id], false).catch(function () {});
      }
      if (A.detailSid) showAdminDetail(A.detailSid);
    });
    getKeyText(ex.id).catch(function () {});
    A.groupRoster = null;
    if (ex.groupId) {
      loadRoster(ex.groupId).then(function (r) { if (ex.groupId === IND_GROUP) r = r.filter(function (s2) { return (ex.assignedTo || []).indexOf(s2.uid) !== -1; }); A.groupRoster = r; renderNotSub(A.lastRows); }).catch(function () { renderNotSub(A.lastRows); });
    }
    renderNotSub(A.lastRows);
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Tanlangan talabaning javoblari: qaysi bo‘shliq to‘g‘ri/noto‘g‘ri, to‘g‘ri javob qanday
  function showAdminDetail(sid) {
    var box = document.getElementById('lhwAdminDetail');
    if (!box) return;
    var sub = sid ? (A.lastRows || []).find(function (r) { return r._id === sid; }) : null;
    var ex = A.lbId ? findAdminEx(A.lbId) : null;
    if (!sub || !ex) { box.innerHTML = ''; return; }
    if (isDict(ex)) { showDictDetail(sid, sub, ex); return; }
    var answers = sub.answers || [];
    var marks = (sub.marks && sub.marks.length) ? sub.marks : grade(ex.answers, answers).marks;
    var items = '';
    var n = subCount(sub);
    for (var i = 0; i < n; i++) {
      var ok = !!marks[i];
      var correct = String((ex.answers || [])[i] || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean).join(' / ') || '-';
      items += '<li class="lhw-res ' + (ok ? 'ok' : 'bad') + '">' +
        '<span class="lhw-blank-no">' + (i + 1) + '</span>' +
        '<span class="lhw-res-yours">' + esc(answers[i] || '-') + '</span>' +
        (ok ? '<span class="lhw-res-mark">✓</span>'
            : '<span class="lhw-res-mark">✗ <small>to‘g‘ri: ' + esc(correct) + '</small></span>') +
        '</li>';
    }
    var summary = (sub.penalty
      ? 'Taxmin: 0 ball, ' + sub.penalty + ' ta jazo'
      : 'Ball: ' + (sub.score || 0) + '/' + n) + ' · Topshirgan: ' + fmtDT(tsMs(sub.submittedAt));
    box.innerHTML = '<div class="lhw-admin-detail">' +
      '<div class="lhw-lb-head"><h3>' + esc(sub.studentName || 'Talaba') + ': javoblari</h3>' +
      '<span class="lhw-muted">' + esc(summary) + '</span></div>' +
      '<ol class="lhw-res-list">' + items + '</ol></div>';
  }

  function closeAdminLb() {
    stopAdminLb();
    A.lbId = null;
    A.detailSid = null;
    A.overallUid = null;
    A.lastRows = [];
    var panel = document.getElementById('lhwAdminLb');
    if (panel) { panel.hidden = true; panel.innerHTML = ''; panel.onclick = null; }
  }

  /* ---------- Eshitib yozish: admin ---------- */
  function updateTrCount() {
    var el = document.getElementById('lhwTrCount');
    var ta = document.getElementById('lhwTranscript');
    if (!el || !ta) return;
    var n = dictTokens(ta.value).length;
    el.textContent = 'Asl matnda ' + n + ' ta so‘z. Talaba kamida ' + Math.ceil(n * DICT_MIN_PCT / 100) + ' tasini (' + DICT_MIN_PCT + '%) to‘g‘ri yozishi kerak; aks holda chala bajarilgan hisoblanadi.';
  }

  function applyKindUI() {
    var sel = document.getElementById('lhwKind');
    var dict = !!sel && sel.value === 'dictation';
    var wrap = document.getElementById('lhwBlanksWrap');
    if (wrap) wrap.style.display = dict ? 'none' : '';
    document.querySelectorAll('.lhw-dict-field').forEach(function (el) { el.style.display = dict ? '' : 'none'; });
  }

  function getKeyText(exId) {
    if (A.keys[exId] !== undefined) return Promise.resolve(A.keys[exId]);
    return db.collection(COL_KEY).doc(exId).get().then(function (s) {
      A.keys[exId] = s.exists ? String((s.data() || {}).transcript || '') : '';
      return A.keys[exId];
    });
  }

  // Asl matnni saqlaydi va shu mashqning barcha topshiriqlarini qayta tekshiradi
  function saveTranscript(exId, transcript) {
    return db.collection(COL_KEY).doc(exId).set({ transcript: transcript, updatedAt: Date.now() }).then(function () {
      A.keys[exId] = transcript;
      return gradePending(exId, transcript, true);
    });
  }

  // Tekshirilmagan (yoki hammasi, all=true) eshitib yozish javoblarini baholaydi; natijani yozadi
  function gradePending(exId, transcript, all) {
    return Promise.all([
      db.collection(COL_SUB).where('exerciseId', '==', exId).get(),
      db.collection(COL_TXT).where('exerciseId', '==', exId).get()
    ]).then(function (res) {
      var texts = {};
      res[1].docs.forEach(function (d) { texts[d.id] = String((d.data() || {}).text || ''); });
      var todo = res[0].docs.filter(function (d) {
        var x = d.data() || {};
        return x.kind === 'dictation' && (all || x.graded === false) && texts[d.id] != null;
      });
      var batches = [], batch = null, count = 0;
      todo.forEach(function (d) {
        if (count % 400 === 0) { batch = db.batch(); batches.push(batch); }
        var r = dictDiff(transcript, texts[d.id]);
        batch.update(d.ref, Object.assign(dictFields(r), { total: DICT_POINTS, marks: [], gradedAt: Date.now() }));
        count++;
      });
      return batches.reduce(function (p, b) { return p.then(function () { return b.commit(); }); }, Promise.resolve())
        .then(function () { return count; });
    });
  }

  function regradeEx(ex) {
    getKeyText(ex.id).then(function (t) {
      if (!t) { alert('Avval asl matnni kiriting: "Tahrirlash" tugmasi orqali.'); return null; }
      return gradePending(ex.id, t, true).then(function (n) { alert(n + ' ta javob tekshirildi.'); });
    }).catch(function (er) { alert('Tekshirishda xatolik: ' + (er && er.message)); });
  }

  // Guruh ro‘yxati: har bir talabaning akkaunt ID si (topshirganini solishtirish uchun)
  function loadRoster(gid) {
    // Individuals: ro'yxat individuals kolleksiyasidan (hujjat ID = talaba uid)
    if (gid === IND_GROUP) {
      return db.collection('individuals').get().then(function (snap) {
        return snap.docs.map(function (d) { return { code: d.id, name: (d.data() || {}).name || d.id, uid: d.id }; });
      });
    }
    return db.collection('oquv_groups').doc(gid).collection('students').get().then(function (snap) {
      var list = snap.docs.map(function (d) { return { code: d.id, name: (d.data() || {}).name || d.id, uid: null }; });
      return Promise.all(list.map(function (s) {
        return db.collection('students').where('oquvProgressCode', '==', s.code).limit(1).get().then(function (q) {
          if (!q.empty) s.uid = q.docs[0].id;
          return s;
        }).catch(function () { return s; });
      }));
    });
  }

  function renderNotSub(rows) {
    var box = document.getElementById('lhwNotSub');
    if (!box || !A.lbId) return;
    var ex = findAdminEx(A.lbId);
    if (!ex || !ex.groupId) { box.innerHTML = '<p class="lhw-muted">Topshirmaganlarni ko‘rish uchun mashqni guruhga biriktiring.</p>'; return; }
    if (!A.groupRoster) { box.innerHTML = '<p class="lhw-muted">Guruh ro‘yxati yuklanmoqda…</p>'; return; }
    var done = {};
    (rows || []).forEach(function (r) { done[r.studentId] = true; });
    var missing = A.groupRoster.filter(function (s) { return !s.uid || !done[s.uid]; });
    box.innerHTML = '<h4 class="lhw-sub-title">Topshirmaganlar: ' + missing.length + ' ta</h4>' +
      (missing.length
        ? '<ul class="lhw-missing">' + missing.map(function (s) { return '<li>' + esc(s.name) + '</li>'; }).join('') + '</ul>'
        : '<p class="lhw-muted">Guruhdagi hamma talaba topshirgan.</p>');
  }

  function dictOpHTML(o) {
    if (o.t === 'eq') return '<span class="dd-eq">' + esc(o.s) + '</span>';
    if (o.t === 'spell') return '<span class="dd-spell" title="To‘g‘ri: ' + esc(o.r) + '">' + esc(o.s) + '</span>';
    if (o.t === 'wrong') return '<span class="dd-wrong">' + esc(o.s) + '</span><span class="dd-fix">' + esc(o.r) + '</span>';
    if (o.t === 'missing') return '<span class="dd-miss">' + esc(o.r) + '</span>';
    return '<span class="dd-extra">' + esc(o.s) + '</span>';
  }

  function showDictDetail(sid, sub, ex) {
    var box = document.getElementById('lhwAdminDetail');
    if (!box) return;
    box.innerHTML = '<div class="lhw-admin-detail"><div class="lhw-lb-head"><h3>' + esc(sub.studentName || 'Talaba') + ': matni</h3></div><p class="lhw-muted">Yuklanmoqda…</p></div>';
    Promise.all([db.collection(COL_TXT).doc(sub._id).get(), getKeyText(ex.id)]).then(function (res) {
      if (A.detailSid !== sid) return;
      var txt = res[0].exists ? String((res[0].data() || {}).text || '') : '';
      var key = res[1] || '';
      var head = '<div class="lhw-admin-detail"><div class="lhw-dd-top"><h3>' + esc(sub.studentName || 'Talaba') + '</h3><span class="lhw-dd-sub">yozgan matni</span></div>';
      if (!key) {
        box.innerHTML = head + '<p class="lhw-muted">Asl matn hali kiritilmagan: "Tahrirlash" orqali kiriting.</p><div class="lhw-dict-diff">' + esc(txt) + '</div></div>';
        return;
      }
      var r = dictDiff(key, txt);
      var stuN = dictTokens(txt).length;
      var card = function (label, val, unit, cls) {
        return '<div class="lhw-dd-card' + (cls ? ' ' + cls : '') + '"><small>' + label + '</small><b>' + val + (unit ? '<span>' + unit + '</span>' : '') + '</b></div>';
      };
      var chip = function (cls, label, n) { return '<span class="lg ' + cls + '"><i></i>' + label + ' <b>' + n + '</b></span>'; };
      box.innerHTML = head +
        (r.ok ? '' : '<div class="lhw-warn">CHALA BAJARILGAN (' + DICT_MIN_PCT + '% dan kam): ball hisobga olinmaydi, ' + DICT_PENALTY + ' ta jazo.</div>') +
        '<div class="lhw-dd-cards">' +
          card('Asl matn', r.refN, 'ta so‘z') +
          card('Talaba yozgan', stuN, 'ta so‘z') +
          card('Ball', r.score + '/' + DICT_POINTS, '', r.ok ? '' : 'bad') +
          card('Aniqlik', r.pct + '%', '', r.ok ? '' : 'bad') +
        '</div>' +
        '<div class="lhw-dd-legend">' +
          chip('ok', 'To‘g‘ri', r.eq) + chip('spell', 'Imlo xatosi', r.spell) + chip('wrong', 'Noto‘g‘ri', r.wrong) +
          chip('miss', 'Tushib qolgan', r.missing) + chip('extra', 'Ortiqcha', r.extra) +
        '</div>' +
        '<div class="lhw-dict-diff">' + r.ops.map(dictOpHTML).join(' ') + '</div>' +
        '<p class="lhw-muted lhw-dd-hint">Qizil so‘z: talaba yozgani, yonidagi yashil so‘z: to‘g‘risi. Sariq: imlo xatosi. Qizil fon: tushib qolgan so‘z. Kulrang chizilgan: ortiqcha so‘z.</p></div>';
    }).catch(function (e) {
      box.innerHTML = '<div class="lhw-warn">Yuklab bo‘lmadi: ' + esc(e && e.message) + '</div>';
    });
  }

  function setFormMode(editing) {
    document.getElementById('lhwFormTitle').textContent = editing ? 'Mashqni tahrirlash' : 'Yangi mashq qo‘shish';
    document.getElementById('lhwCancel').hidden = !editing;
    document.getElementById('lhwSave').textContent = editing ? 'Yangilash' : 'Saqlash';
  }

  function fillAdminForm(ex) {
    A.editingId = ex.id;
    document.getElementById('lhwTitle').value = ex.title || '';
    document.getElementById('lhwMedia').value = ex.mediaUrl || '';
    document.getElementById('lhwHours').value = (typeof ex.durationHours === 'number') ? ex.durationHours : '';
    var gsel = document.getElementById('lhwGroup');
    if (gsel) gsel.value = ex.groupId || '';
    if (A.mode === 'individual') setAssigned(ex.assignedTo || []);
    setAnswerRows((ex.answers || []).map(function (a) { return a == null ? '' : String(a); }));
    document.getElementById('lhwKind').value = isDict(ex) ? 'dictation' : 'blanks';
    document.getElementById('lhwAllowCopy').checked = !!ex.allowCopy;
    document.getElementById('lhwAllowEdit').checked = !!ex.allowEdit;
    applyKindUI();
    if (isDict(ex)) getKeyText(ex.id).then(function (t) { document.getElementById('lhwTranscript').value = t || ''; updateTrCount(); }).catch(function () {});
    setFormMode(true);
    document.getElementById('lhwAdminForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function resetAdminForm() {
    A.editingId = null;
    var form = document.getElementById('lhwAdminForm');
    if (form) form.reset();
    applyKindUI();
    setAnswerRows(['', '', '', '', '']);
    var bst = document.getElementById('lhwBulkSt');
    if (bst) { bst.className = 'lhw-bulk-st'; bst.textContent = 'Javoblarni shu yerga ustun qilib yozing yoki joylab qo‘ying: pastdagi bo‘sh joylar o‘zi to‘ladi. “1. apple” ko‘rinishidagi raqamlar avtomatik olib tashlanadi.'; }
    var err = document.getElementById('lhwFormErr');
    if (err) err.hidden = true;
    setFormMode(false);
    applyGroupUI();
    if (A.mode === 'individual') { A.assignQ = ''; var aq = document.querySelector('#lhwAssignWrap .lhw-pick-search'); if (aq) aq.value = ''; setAssigned([]); }
  }

  function saveExercise(e) {
    e.preventDefault();
    var err = document.getElementById('lhwFormErr');
    var btn = document.getElementById('lhwSave');
    var title = document.getElementById('lhwTitle').value.trim();
    var mediaRaw = document.getElementById('lhwMedia').value.trim();
    var gsel = document.getElementById('lhwGroup');
    var groupId = gsel ? gsel.value : '';
    var groupName = groupId && gsel.selectedIndex >= 0 ? gsel.options[gsel.selectedIndex].textContent : '';
    var answers = readAnswerValues().map(function (v) { return v.trim(); });
    var kind = (document.getElementById('lhwKind') || {}).value === 'dictation' ? 'dictation' : 'blanks';
    var transcript = kind === 'dictation' ? document.getElementById('lhwTranscript').value.trim() : '';
    var allowCopy = kind === 'dictation' && document.getElementById('lhwAllowCopy').checked;
    var allowEdit = kind === 'dictation' && document.getElementById('lhwAllowEdit').checked;

    var assignedIds = Object.keys(A.assignSel || {});
    if (A.mode === 'individual' && !assignedIds.length) { showErr(err, 'Kamida bitta talabani tanlang.'); return; }
    if (!title) { showErr(err, 'Mashq nomini kiriting.'); return; }
    if (mediaRaw && !safeUrl(mediaRaw)) { showErr(err, 'Havola http:// yoki https:// bilan boshlanishi kerak.'); return; }
    if (kind === 'dictation') {
      if (dictTokens(transcript).length < 3) { showErr(err, 'Asl matnni kiriting (kamida 3 so‘z).'); return; }
    } else if (!answers.length || answers.length > MAX_BLANKS) { showErr(err, 'Bo‘sh joylar soni 1 dan ' + MAX_BLANKS + ' gacha bo‘lishi kerak.'); return; }
    for (var i = 0; kind === 'blanks' && i < answers.length; i++) {
      if (!answers[i]) { showErr(err, (i + 1) + '-bo‘sh joy uchun javob kiritilmagan.'); return; }
    }
    var hoursRaw = document.getElementById('lhwHours').value.trim().replace(',', '.');
    var hours = hoursRaw === '' ? null : Number(hoursRaw);
    if (hours !== null && (!isFinite(hours) || hours <= 0 || hours > 1000)) {
      showErr(err, 'Muddat 0 dan katta son bo‘lishi kerak (soatda), yoki bo‘sh qoldiring.'); return;
    }
    if (err) err.hidden = true;

    var payload = {
      title: title,
      mediaUrl: safeUrl(mediaRaw),
      groupId: groupId,
      groupName: groupName,
      answers: kind === 'dictation' ? [] : answers,
      kind: kind,
      allowCopy: allowCopy,
      allowEdit: allowEdit,
      updatedAt: Date.now()
    };
    if (A.mode === 'individual') {
      payload.assignedTo = assignedIds;
      var nm = {};
      (A.inds || []).forEach(function (s2) { if (A.assignSel[s2.id]) nm[s2.id] = s2.name; });
      payload.assignedNames = nm;
    }
    // Muddat: yangi mashqda yoki soat o‘zgarganda: hozirdan boshlab hisoblanadi; o‘zgarmasa avvalgisi saqlanadi
    var prevEx = A.editingId ? findAdminEx(A.editingId) : null;
    if (prevEx && isClosed(prevEx)) {
      // yopiq mashqda muddat qo‘yilmaydi: avval "Ochish" tugmasini bosing
    } else if (hours === null) {
      payload.durationHours = null;
      payload.deadlineAt = null;
    } else if (!prevEx || prevEx.durationHours !== hours || typeof prevEx.deadlineAt !== 'number') {
      payload.durationHours = hours;
      payload.deadlineAt = Date.now() + Math.round(hours * 3600000);
    }
    btn.disabled = true;
    var p = A.editingId
      ? db.collection(COL_EX).doc(A.editingId).update(payload).then(function () { return A.editingId; })
      : db.collection(COL_EX).add(Object.assign({ createdAt: Date.now() }, payload)).then(function (ref) { return ref.id; });
    p.then(function (exId) {
      if (kind !== 'dictation') return null;
      return saveTranscript(exId, transcript);
    }).then(function () {
      resetAdminForm();
    }).catch(function (er) {
      showErr(err, 'Saqlashda xatolik: ' + (er && er.message));
    }).then(function () {
      btn.disabled = false;
    });
  }

  // Mashq o'chirilganda talabalarning POINTI yo'qolmasligi uchun: o'chirishdan oldin har bir talabaning shu mashqdan
  // olgan balli (nechta to'g'ri topgani, 0–5) oquv_progress/{ID}/bonus ichiga source:'listening' bilan ko'chiriladi.
  // Hujjat ID = ls_{mashqId}_{uid}: qayta bosilsa ikki marta qo'shilmaydi; point sanasi: topshirilgan sana.
  function archiveSubmissions(ex, subDocs) {
    var by = {};
    subDocs.forEach(function (d) { var x = d.data(); if (x && x.studentId) by[x.studentId] = x; });
    var uids = Object.keys(by);
    return Promise.all(uids.map(function (uid) {
      return db.collection('students').doc(uid).get().then(function (st) {
        return { uid: uid, x: by[uid], code: st.exists ? (st.data().oquvProgressCode || '') : '' };
      }).catch(function () { return { uid: uid, x: by[uid], code: '' }; });
    })).then(function (list) {
      var batch = db.batch(), saved = 0, skipped = [];
      var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
      list.forEach(function (it) {
        var pts = finalOf(it.x);
        if (!pts) return;   // 0 point: saqlash shart emas
        if (!it.code) { skipped.push(it.x.studentName || it.uid); return; }
        var d = new Date(tsMs(it.x.submittedAt));
        batch.set(db.collection('oquv_progress').doc(it.code).collection('bonus').doc('ls_' + ex.id + '_' + it.uid), {
          date: d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()),
          points: pts, reason: 'Listening: ' + (ex.title || 'mashq'), source: 'listening',
          exId: ex.id, uid: it.uid, max: subCount(it.x),
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        saved++;
      });
      return (saved ? batch.commit() : Promise.resolve()).then(function () { return { saved: saved, skipped: skipped }; });
    });
  }

  function deleteExercise(ex) {
    var msg = '“' + ex.title + '” mashqini o‘chirmoqchimisiz?\n\n' +
      'Talabalarning bu mashqdan olgan POINTLARI saqlanib qoladi (profilidagi pointlarida ko‘rinaveradi). ' +
      'Faqat mashqning o‘zi va javoblari o‘chadi.';
    if (ex.groupId === IND_GROUP) msg = '“' + ex.title + '” mashqini o‘chirmoqchimisiz?\n\nMashq va talabalarning javoblari o‘chib ketadi.';
    if (!confirm(msg)) return;
    var subsDocs = [];
    db.collection(COL_SUB).where('exerciseId', '==', ex.id).get().then(function (snap) {
      subsDocs = snap.docs;
      // Individuallarda point (oquv_progress) tizimi yo'q: arxivlash shart emas
      return ex.groupId === IND_GROUP ? { saved: 0, skipped: [] } : archiveSubmissions(ex, subsDocs);
    }).then(function (r) {
      if (r.skipped.length && !confirm('Diqqat: quyidagi talabalarning pointi saqlanmaydi (ularga «O‘quv jarayoni» ID biriktirilmagan):\n\n' +
        r.skipped.join(', ') + '\n\nBaribir o‘chiraymi?')) return null;
      // Firestore batch: bir martada 500 tagacha yozuv (bitta mashq uchun yetarli)
      var batch = db.batch();
      subsDocs.forEach(function (d) { batch.delete(d.ref); });
      if (isDict(ex)) {
        subsDocs.forEach(function (d) { batch.delete(db.collection(COL_TXT).doc(d.id)); });
        batch.delete(db.collection(COL_KEY).doc(ex.id));
      }
      batch.delete(db.collection(COL_EX).doc(ex.id));
      return batch.commit().then(function () {
        if (A.lbId === ex.id) closeAdminLb();
        if (A.editingId === ex.id) resetAdminForm();
      });
    }).catch(function (er) {
      alert('O‘chirishda xatolik: ' + (er && er.message));
    });
  }

  global.ListeningHW = {
    openStudent: openStudent,
    openAdmin: openAdmin,
    grade: grade,
    norm: norm,
    leaderboardHTML: leaderboardHTML
  };
})(window);
