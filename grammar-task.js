/* Grammar Task: talaba va admin paneli uchun umumiy modul */
(function(){
const Q = `I _ at school yesterday.
They _ very happy.
She _ at home last night.
We _ in the park.
He _ tired yesterday.
You _ late for the lesson.
It _ very cold yesterday.
My parents _ at work.
The children _ in the garden.
Tom _ ill last week.
I _ busy yesterday.
The books _ on the table.
My sister _ very beautiful.
We _ good friends.
The weather _ nice yesterday.
You _ right.
My father _ at the office.
The students _ ready for the test.
It _ an interesting film.
They _ at the cinema.
I _ not hungry.
She _ not at school.
We _ not tired.
He _ not happy.
You _ not alone.
The shops _ not open.
My brother _ not at home.
The dogs _ not in the street.
It _ not easy.
They _ not busy.
_ you at school yesterday?
_ she your teacher?
_ they at the party?
_ he ill last Monday?
_ we late?
_ it sunny yesterday?
_ your parents at home?
_ the children happy?
_ I wrong?
_ Tom and Jack friends?
My room _ very clean yesterday.
The flowers _ beautiful.
Our teacher _ angry.
The girls _ in the classroom.
My shoes _ dirty.
The baby _ asleep.
The boys _ very noisy.
The food _ delicious.
The cars _ expensive.
The lesson _ interesting.
I _ at the library two days ago.
My friends _ in London last year.
She _ a good student.
We _ at the beach last summer.
He _ my best friend.
The exams _ difficult.
You _ very kind.
The cat _ under the bed.
The birds _ in the tree.
It _ my birthday yesterday.
There _ a book on the desk.
There _ many people in the shop.
There _ two apples in the fridge.
There _ a big problem.
There _ five students in the room.
There _ a beautiful park near my house.
There _ many cars in the street.
There _ a dog in the garden.
There _ some flowers on the table.
There _ a lot of children at the party.
Where _ you yesterday?
Why _ she sad?
How _ the weather last week?
Who _ your English teacher?
Where _ they last night?
Why _ he absent yesterday?
How old _ you in 2020?
What _ your favourite subject?
Where _ your parents last Sunday?
Who _ at the door?
I _ at the zoo, but my friends _ at home.
She _ happy, but her brother _ sad.
The weather _ cold, and the streets _ empty.
We _ hungry, but the food _ delicious.
My phone _ new, but my headphones _ old.
The boys _ tired, but the girl _ energetic.
You _ right, and I _ wrong.
The classroom _ clean, and the desks _ tidy.
He _ at work, but his children _ at school.
The film _ boring, and the actors _ terrible.
Yesterday _ Monday.
Last summer _ very hot.
My grandparents _ farmers.
The supermarket _ closed yesterday.
Our neighbours _ very friendly.
The questions _ easy.
My first English lesson _ interesting.
The windows _ open.
The bus _ late this morning.
We _ very excited about the trip.`.split('\n');
const KEY = ('srsrsrsrrs srsrsrsrsr ssrsrrsrsr rsrsrsrrsr srsrrsrsrs srsrsrrsrs srrsrsrsrr rsssrsrsrs ' +
  'sr ss sr rs sr rs rs sr sr sr ssrsrrsrsr').replace(/ /g,'').split('').map(c => c === 's' ? 'was' : 'were');
const TOPIC = 'was-were', TITLE = 'Was / Were';
const isAdmin = !!document.getElementById('navIndividuals');
const navId = isAdmin ? 'navGrammarAdmin' : 'navGrammar';
const nav = document.getElementById(navId);
const ref = document.getElementById(isAdmin ? 'view-individuals' : 'view-cefr-menu');
if(!nav || !ref) return;
const box = document.createElement('section');
box.id = 'view-grammar-task'; box.hidden = true;
ref.before(box);
document.head.insertAdjacentHTML('beforeend', `<style>
#view-grammar-task{max-width:760px;box-sizing:border-box;padding:14px 12px;border-radius:16px;background:#F3F5F9;color:#0F172A}
#view-grammar-task h2,#view-grammar-task h3,#view-grammar-task p{margin:8px 0;color:inherit !important}
#view-grammar-task h2{font-size:24px;font-weight:800}
.gt-btn{font:inherit;font-size:15px;font-weight:600;cursor:pointer;min-height:44px;padding:8px 16px;border-radius:12px;border:1px solid #CBD5E1;background:#fff;color:#0F172A;margin:4px 6px 4px 0}
.gt-main{background:#1D4ED8;border-color:#1D4ED8;color:#fff}
.gt-q{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 12px;margin:0 0 8px;background:#fff;border:1px solid #E2E8F0;border-radius:12px;font-size:16px;line-height:1.4}
.gt-n{color:#1D4ED8}
#view-grammar-task .gt-q input{box-sizing:border-box;width:68px;height:32px;margin:0;padding:0 4px;font-family:inherit;font-size:16px;font-weight:700;text-align:center;background:#F8FAFC;color:#0F172A;border:2px solid #64748B;border-radius:8px}
#view-grammar-task .gt-q input:focus{outline:none;border-color:#1D4ED8;background:#EFF6FF}
#view-grammar-task .gt-q input.ok{border-color:#15803D;background:#F0FDF4;color:#15803D}
#view-grammar-task .gt-q input.bad{border-color:#B91C1C;background:#FEF2F2;color:#B91C1C}
.gt-fix{color:#15803D;font-weight:700;font-size:.9em}
.gt-score{font-size:1.2rem;font-weight:700;margin:12px 0}
body.dark #view-grammar-task{background:#0d0d0d;color:#f1f1f1}
body.dark .gt-q,body.dark .gt-btn:not(.gt-main){background:#171717;border-color:#2a2a2a;color:#f1f1f1}
body.dark .gt-n{color:#7da2ff}
body.dark #view-grammar-task .gt-q input{background:#0d0d0d;color:#f1f1f1;border-color:#777}
body.dark #view-grammar-task .gt-q input.ok{border-color:#4ade80;color:#4ade80}
body.dark #view-grammar-task .gt-q input.bad{border-color:#f87171;color:#f87171}
body.dark .gt-fix{color:#4ade80}
</style>`);
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clean = v => String(v || '').trim().toLowerCase();
function grade(ans){
  const score = KEY.filter((k,i) => clean(ans[i]) === k).length;
  const pct = Math.floor(score * 100 / KEY.length);
  return { score, pct, baho: pct >= 86 ? 5 : pct >= 71 ? 4 : pct >= 56 ? 3 : 2 };
}
const summary = g => `${g.score} / ${KEY.length} to‘g‘ri (${g.pct}%), baho: ${g.baho}`;
const when = t => t && t.toDate ? t.toDate().toLocaleString('uz-UZ') : '';
function sheet(){
  let n = 0;
  return Q.map((q,i) => `<div class="gt-q"><b class="gt-n">${i+1}.</b>` + q.split('_').map((p,j,a) =>
    (p.trim() ? `<span>${esc(p.trim())}</span>` : '') + (j < a.length-1 ? `<input data-i="${n++}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${i+1}-gap">` : '')).join('') + '</div>').join('');
}
function mark(ans){
  box.querySelectorAll('input').forEach(el => {
    const i = +el.dataset.i, ok = clean(ans[i]) === KEY[i];
    el.value = ans[i] || ''; el.readOnly = true; el.className = ok ? 'ok' : 'bad';
    if(!ok) el.insertAdjacentHTML('afterend', `<span class="gt-fix">${KEY[i]}</span>`);
  });
}
function btn(text, fn, main){
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'gt-btn' + (main ? ' gt-main' : ''); b.textContent = text; b.onclick = () => fn(b);
  return b;
}

/* ---------- Talaba ---------- */
async function studentHome(){
  box.innerHTML = '<h2>Grammar Task</h2><p>Mavzuni tanlang.</p>';
  box.append(btn(`${TITLE} (${Q.length} ta mashq)`, exercise, true));
  const list = document.createElement('div'); box.append(list);
  try{
    const snap = await db.collection('grammarSubs').where('studentId','==',currentUid).get();
    const rows = snap.docs.map(d => d.data()).sort((a,b) => (b.at?.seconds||0) - (a.at?.seconds||0));
    list.innerHTML = rows.length ? '<h3>Natijalarim</h3>' + rows.map(r => `<div class="gt-q">${when(r.at)}: ${summary(grade(r.answers||[]))}</div>`).join('') : '';
  }catch(e){ list.textContent = 'Natijalar yuklanmadi. Sahifani yangilang.'; }
}
function exercise(){
  const draftKey = 'gt_' + TOPIC + '_' + currentUid;
  box.innerHTML = `<h2>${TITLE}</h2><p>Bo‘sh joylarga <b>was</b> yoki <b>were</b> yozing.</p>`;
  box.insertBefore(btn('Orqaga', studentHome), box.firstChild);
  box.insertAdjacentHTML('beforeend', sheet());
  const inputs = [...box.querySelectorAll('input')];
  let draft = []; try{ draft = JSON.parse(localStorage.getItem(draftKey)) || []; }catch(e){}
  inputs.forEach((el,i) => { el.value = draft[i] || ''; el.oninput = () => { try{ localStorage.setItem(draftKey, JSON.stringify(inputs.map(x => x.value))); }catch(e){} }; });
  const out = document.createElement('div'); out.className = 'gt-score'; out.setAttribute('role','status');
  const check = btn('Tekshirish', async b => {
    const ans = inputs.map(x => clean(x.value).slice(0,10));
    const empty = ans.findIndex(a => !a);
    if(empty >= 0){ out.textContent = `${ans.filter(a => !a).length} ta bo‘sh joy qoldi.`; inputs[empty].focus(); return; }
    b.disabled = true; out.textContent = 'Saqlanmoqda…';
    const g = grade(ans), s = state.student || {};
    try{
      await db.collection('grammarSubs').add({
        studentId: currentUid,
        studentName: (s.name || [s.firstName, s.lastName].filter(Boolean).join(' ') || 'Talaba').slice(0,80),
        topic: TOPIC, answers: ans, score: g.score,
        at: firebase.firestore.FieldValue.serverTimestamp()
      });
    }catch(e){ b.disabled = false; out.textContent = 'Saqlanmadi. Internetni tekshirib, qayta bosing.'; return; }
    try{ localStorage.removeItem(draftKey); }catch(e){}
    mark(ans); out.textContent = summary(g); b.remove();
    box.append(btn('Qayta ishlash', exercise));
  }, true);
  box.append(out, check);
  window.scrollTo(0,0);
}

/* ---------- Admin ---------- */
async function adminHome(){
  box.innerHTML = `<h2>Grammar Task: ${TITLE}</h2><p>Yuklanmoqda…</p>`;
  try{
    const snap = await db.collection('grammarSubs').orderBy('at','desc').limit(300).get();
    box.querySelector('p').textContent = snap.empty ? 'Hali hech kim topshirmagan.' : 'Xatolarni ko‘rish uchun natijani bosing.';
    snap.docs.forEach(doc => {
      const r = doc.data();
      const b = btn(`${r.studentName}: ${summary(grade(r.answers||[]))}, ${when(r.at)}`, () => adminOne(doc.ref, r));
      b.style.cssText = 'display:block;width:100%;text-align:left';
      box.append(b);
    });
  }catch(e){ box.querySelector('p').textContent = 'Yuklanmadi: ' + e.message; }
}
function adminOne(docRef, r){
  box.innerHTML = `<h2>${esc(r.studentName)}</h2><div class="gt-score">${summary(grade(r.answers||[]))}</div>` + sheet();
  mark(r.answers || []);
  let sure = false;
  box.prepend(btn('Orqaga', adminHome), btn('O‘chirish', async b => {
    if(!sure){ sure = true; b.textContent = 'Rostdan o‘chirilsinmi?'; return; }
    try{ await docRef.delete(); adminHome(); }catch(e){ b.textContent = 'O‘chmadi, qayta bosing'; }
  }));
  window.scrollTo(0,0);
}

/* ---------- Menyu ---------- */
const original = window.switchView;
if(isAdmin){
  window.switchView = function(view){
    original(view);
    box.hidden = view !== 'grammar-task';
    nav.classList.toggle('active', view === 'grammar-task');
  };
} else {
  VIEWS.push('grammar-task');
  STUDENT_VIEW_NAV_MAP['grammar-task'] = navId;
  // faqat tasdiqlangan individual talabaga ko'rinadi
  const sync = () => { const d = state.indVerified ? '' : 'none'; if(nav.style.display !== d) nav.style.display = d; };
  sync(); setInterval(sync, 1000);
}
nav.addEventListener('click', e => {
  e.preventDefault();
  switchView('grammar-task');
  if(typeof setActiveNav === 'function' && !isAdmin) setActiveNav(navId);
  isAdmin ? adminHome() : studentHome();
});
if(isAdmin) ADMIN_VIEW_NAV_MAP['grammar-task'] = navId;
})();
