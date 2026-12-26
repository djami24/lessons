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
// Standart mavzu. Admin uni tahrirlasa, grammarTopics/was-were hujjati ustun turadi.
let k = 0;
const BASE = { id: 'was-were', title: 'Was / Were', items: Q.map(q => q.replace(/_/g, () => `(${KEY[k++]})`)) };
const isAdmin = !!document.getElementById('navIndividuals');
const navId = isAdmin ? 'navGrammarAdmin' : 'navGrammar';
const nav = document.getElementById(navId);
const ref = document.getElementById(isAdmin ? 'view-individuals' : 'view-cefr-menu');
if(!nav || !ref) return;
const box = document.createElement('section');
box.id = 'view-grammar-task'; box.hidden = true;
ref.before(box);
const home = document.createComment('gt'); box.before(home);
document.head.insertAdjacentHTML('beforeend', `<style>
.gt-remind{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.65)}
.gt-remind>div{width:100%;max-width:360px;box-sizing:border-box;padding:18px;border-radius:14px;border:1px solid #888;background:#fff;color:#000}
.gt-remind h3{margin:0 0 8px;font-size:18px;color:inherit}
.gt-remind p{margin:0 0 6px;font-size:14px;color:inherit}
.gt-remind .gt-btn{display:block;width:100%;margin:8px 0 0;background:#fff;border-color:#000;color:#000}
.gt-remind .gt-btn.gt-main{background:#000;color:#fff}
body.dark .gt-remind>div{background:#000;color:#fff}
body.dark .gt-remind .gt-btn{background:#000;border-color:#fff;color:#fff}
body.dark .gt-remind .gt-btn.gt-main{background:#fff;color:#000}
.gt-homecard{display:flex;align-items:center;gap:12px;box-sizing:border-box;margin:0 0 12px;padding:14px 16px;border-radius:14px;border:1px solid rgba(128,128,128,.35);background:#fff;color:#000}
.gt-homecard>div{flex:1;min-width:0}
.gt-homecard small{display:block;margin-top:3px;font-size:12px;opacity:.75}
.gt-homecard .gt-btn{flex:none;margin:0;background:#000;border-color:#000;color:#fff}
body.dark .gt-homecard{background:#000;color:#fff}
body.dark .gt-homecard .gt-btn{background:#fff;border-color:#fff;color:#000}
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
.gt-card{padding:12px;margin:10px 0;background:#fff;border:1px solid #E2E8F0;border-radius:12px}
.gt-card div{font-size:14px;margin:4px 0;opacity:.75}
.gt-del{color:#B91C1C}
#view-grammar-task label{display:block;font-weight:700;font-size:14px;margin:10px 0}
#view-grammar-task .gt-field{display:block;box-sizing:border-box;width:100%;margin-top:6px;padding:10px;font-family:inherit;font-size:16px;font-weight:400;line-height:1.7;background:#fff;color:#0F172A;border:2px solid #64748B;border-radius:10px}
body.dark .gt-card{background:#171717;border-color:#2a2a2a}
body.dark .gt-del{color:#f87171}
body.dark #view-grammar-task .gt-field{background:#0d0d0d;color:#f1f1f1;border-color:#777}
#view-grammar-task label.gt-q{font-weight:400;cursor:pointer;margin:0 0 8px}
#view-grammar-task label.gt-q input{width:20px;height:20px;margin:0 6px 0 0;accent-color:#1D4ED8}
.gt-score{font-size:1.2rem;font-weight:700;margin:12px 0}
body.dark #view-grammar-task{background:#0d0d0d;color:#f1f1f1}
body.dark .gt-q,body.dark .gt-btn:not(.gt-main){background:#171717;border-color:#2a2a2a;color:#f1f1f1}
body.dark .gt-n{color:#7da2ff}
body.dark #view-grammar-task .gt-q input{background:#0d0d0d;color:#f1f1f1;border-color:#777}
body.dark #view-grammar-task .gt-q input.ok{border-color:#4ade80;color:#4ade80}
body.dark #view-grammar-task .gt-q input.bad{border-color:#f87171;color:#f87171}
body.dark .gt-fix{color:#4ade80}
#view-grammar-task .gt-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}
#view-grammar-task .gt-head h2{font-size:18px;margin:0}
#view-grammar-task .gt-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 8px 10px 14px;margin-bottom:8px;background:#fff;border:1px solid #E2E8F0;border-radius:10px}
#view-grammar-task .gt-info{flex:1;min-width:160px;font-size:14px}
#view-grammar-task .gt-info div{font-size:12px;opacity:.7;margin-top:2px}
#view-grammar-task .gt-head .gt-btn,#view-grammar-task .gt-row .gt-btn{min-height:32px;padding:4px 12px;font-size:13px;border-radius:8px;margin:0}
#view-grammar-task .gt-more{position:relative}
#view-grammar-task .gt-row .gt-dots{width:32px;padding:0;border-color:transparent;background:transparent;font-size:18px}
#view-grammar-task .gt-menu{position:absolute;right:0;top:36px;z-index:20;min-width:160px;padding:4px;background:#fff;border:1px solid #CBD5E1;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.25)}
#view-grammar-task .gt-menu[hidden]{display:none}
#view-grammar-task .gt-menu .gt-btn{display:block;width:100%;text-align:left;border-color:transparent;background:transparent;white-space:nowrap}
body.dark #view-grammar-task .gt-row,body.dark #view-grammar-task .gt-menu{background:#171717;border-color:#2a2a2a}
#view-grammar-task{--gt-bg:#fff;--gt-fg:#000}
body.dark #view-grammar-task{--gt-bg:#000;--gt-fg:#fff;background:transparent}
#view-grammar-task{background:transparent;padding:14px 0;border-radius:0}
#view-grammar-task:has(.gt-head){max-width:none;width:100%}
#view-grammar-task .gt-btn{background:var(--gt-bg);border-color:var(--gt-fg);color:var(--gt-fg)}
#view-grammar-task .gt-btn.gt-main{background:var(--gt-fg);border-color:var(--gt-fg);color:var(--gt-bg)}
#view-grammar-task .gt-btn.gt-del{color:#B91C1C}
body.dark #view-grammar-task .gt-btn.gt-del{color:#f87171}
#view-grammar-task .gt-row .gt-dots,#view-grammar-task .gt-menu .gt-btn{border-color:transparent;background:transparent}
#view-grammar-task .gt-head.gt-back{justify-content:flex-start;gap:12px}
#view-grammar-task .gt-table{border:1px solid #D4D4D4;border-radius:10px;overflow:hidden}
body.dark #view-grammar-task .gt-table,body.dark #view-grammar-task .gt-table .gt-tr{border-color:#333}
#view-grammar-task .gt-table .gt-tr{display:grid;grid-template-columns:1fr 110px 60px 50px 160px;gap:8px;align-items:center;width:100%;box-sizing:border-box;margin:0;padding:8px 14px;font-size:13px;text-align:left;border:0;border-top:1px solid #D4D4D4;border-radius:0}
#view-grammar-task .gt-table .gt-th{border-top:0;font-size:12px;opacity:.65}
@media (max-width:600px){#view-grammar-task .gt-table .gt-th{display:none}#view-grammar-task .gt-table .gt-tr{display:flex;flex-wrap:wrap}#view-grammar-task .gt-table .gt-tr b:first-child{width:100%}}
#view-grammar-task .gt-head.gt-back{flex-wrap:wrap}
#view-grammar-task .gt-compact .gt-q{gap:5px;padding:4px 10px;margin-bottom:4px;font-size:13px;border-radius:8px}
#view-grammar-task .gt-compact .gt-q input{width:74px !important;height:24px;font-size:13px;border-width:1.5px;border-radius:6px}
#view-grammar-task .gt-info-score{flex:1;font-size:13px}
#view-grammar-task .gt-tabs-type{display:flex;gap:6px;margin-bottom:8px}
#view-grammar-task .gt-editor .gt-field{font-size:13px;padding:8px 10px;border-width:1px;border-radius:8px;margin:0 0 8px}
#view-grammar-task .gt-editor p{font-size:12px;opacity:.7}
#view-grammar-task .gt-opts{flex-basis:100%;display:flex;flex-wrap:wrap;gap:4px 18px}
#view-grammar-task .gt-opts label{display:flex;align-items:center;gap:6px;margin:0;font-weight:400;font-size:inherit;cursor:pointer}
#view-grammar-task .gt-q .gt-opts input{width:16px;height:16px;margin:0;padding:0;border:0;accent-color:var(--gt-fg)}
#view-grammar-task .gt-opts label.ok{color:#15803D;font-weight:700}
#view-grammar-task .gt-opts label.bad{color:#B91C1C;font-weight:700}
#view-grammar-task .gt-ai{border:1px solid #D4D4D4;border-radius:10px;padding:10px 14px;margin-bottom:8px}
body.dark #view-grammar-task .gt-ai{border-color:#333}
#view-grammar-task .gt-ai .gt-head{margin:0;font-size:13px}
#view-grammar-task .gt-ai p{margin:6px 0}
#view-grammar-task .gt-ai-in{display:flex;gap:8px}
#view-grammar-task .gt-ai .gt-field{margin:0}
#view-grammar-task .gt-ai #gtCount{width:90px;flex:none}
#view-grammar-task.gt-ex{padding:10px;border-radius:16px;background:var(--gt-bg)}
#view-grammar-task.gt-ex .gt-top{display:flex;align-items:center;gap:10px}
#view-grammar-task.gt-ex .gt-top h2{flex:1;margin:0;font-size:18px}
#view-grammar-task.gt-ex .gt-count{font-size:13px;opacity:.7}
#view-grammar-task.gt-ex p{font-size:13px;margin:0 0 8px}
#view-grammar-task.gt-ex .gt-bar{display:block;width:100%;height:4px;margin:10px 0;accent-color:var(--gt-fg)}
#view-grammar-task.gt-ex .gt-q{display:block;margin:0;padding:6px 4px;border-width:0 0 1px;border-radius:0;font-size:14px;line-height:30px}
#view-grammar-task.gt-ex .gt-n{display:inline-block;min-width:24px;color:var(--gt-fg)}
#view-grammar-task.gt-ex .gt-q input:not([type=radio]){height:28px;max-width:100%;font-size:16px;border-width:0 0 2px;border-radius:6px 6px 0 0}
#view-grammar-task.gt-ex .gt-foot{position:sticky;bottom:0;z-index:5;padding:6px 0;background:var(--gt-bg)}
#view-grammar-task.gt-ex .gt-foot .gt-score{margin:0 0 6px;font-size:14px;text-align:center}
#view-grammar-task.gt-ex .gt-foot .gt-score:empty{display:none}
#view-grammar-task.gt-ex .gt-check{width:100%;margin:0}
#view-grammar-task.gt-ex{position:fixed;inset:0;z-index:2147483000;overflow-y:auto;overscroll-behavior:contain;width:auto;max-width:none;margin:0;border-radius:0;background:var(--gt-bg);padding:calc(12px + env(safe-area-inset-top,0px)) max(12px,calc((100% - 760px)/2)) calc(12px + env(safe-area-inset-bottom,0px))}
#view-grammar-task.gt-ex .gt-q input:not([type=radio]){width:130px !important}
#view-grammar-task .gt-why{position:relative;width:16px;height:16px;min-height:0;margin:0 5px;padding:0;border:0;border-radius:50%;background:#B91C1C;color:#fff;font-size:11px;font-weight:700;line-height:16px;font-family:inherit;vertical-align:middle;cursor:pointer;flex:none}
#view-grammar-task .gt-why::after{content:'';position:absolute;inset:-8px}
#view-grammar-task .gt-why-text{flex-basis:100%;margin:4px 0;padding:8px 10px;border:1.5px solid #B91C1C;border-radius:10px;font-size:13px;line-height:19px}
#view-grammar-task .gt-why-text[hidden]{display:none}
body.dark #view-grammar-task.gt-ex{background:#000}
#view-grammar-task .gt-modal{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.65)}
#view-grammar-task .gt-modal>div{width:100%;max-width:360px;padding:16px;border-radius:14px;border:1px solid #888;background:var(--gt-bg)}
#view-grammar-task .gt-modal .gt-btn{display:block;width:100%;margin:8px 0 0}
#view-grammar-task .gt-note{font-size:13px;margin:2px 0 10px}
#view-grammar-task.gt-ex .gt-hh{display:flex;align-items:center;gap:10px}
#view-grammar-task.gt-ex .gt-hh h2{flex:1;margin:0;font-size:19px}
#view-grammar-task.gt-ex .gt-hh .gt-btn{margin:0;min-height:36px;padding:4px 12px;font-size:13px}
#view-grammar-task.gt-ex .gt-hh .gt-round{flex:none;width:38px;height:38px;padding:0;border-radius:50%;border-color:#888;display:flex;align-items:center;justify-content:center}
#view-grammar-task .gt-item{display:flex;align-items:center;gap:10px;padding:12px 14px;margin:10px 0;border:1px solid rgba(128,128,128,.35);border-radius:12px}
#view-grammar-task .gt-item>div{flex:1;min-width:0}
#view-grammar-task .gt-item small{display:block;font-size:12px;opacity:.7;margin-top:2px}
#view-grammar-task .gt-item .gt-btn{flex:none;margin:0;min-height:36px;font-size:13px}
#view-grammar-task .gt-group{border:1px solid rgba(128,128,128,.35);border-radius:12px;margin:10px 0;overflow:hidden}
#view-grammar-task .gt-group h3{font-size:14px;margin:0;padding:10px 14px}
#view-grammar-task .gt-res{display:flex;align-items:center;gap:10px;padding:7px 14px;font-size:12px;border-top:1px solid rgba(128,128,128,.35)}
#view-grammar-task .gt-res span:first-child{flex:1}
#view-grammar-task .gt-res .gt-btn{flex:none;margin:0;min-height:32px;min-width:32px;padding:0 8px;border-color:transparent;background:transparent;display:inline-flex;align-items:center;justify-content:center;font-size:12px}
#view-grammar-task .gt-res b{padding:2px 9px;border:1px solid #888;border-radius:20px;white-space:nowrap}
#view-grammar-task .gt-table .gt-tr{grid-template-columns:1fr 110px 60px 50px 160px 80px}
#view-grammar-task .gt-line{position:relative}
#view-grammar-task .gt-line .gt-allow{position:absolute;right:10px;top:50%;transform:translateY(-50%);margin:0;min-height:28px;padding:2px 10px;font-size:12px;border-radius:8px}
#view-grammar-task .gt-line span.gt-allow{opacity:.7}
#view-grammar-task .gt-hh{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:10px}
#view-grammar-task .gt-hh h2{flex:1;margin:0;font-size:19px}
#view-grammar-task .gt-hh .gt-round{width:38px;height:38px;min-height:0;margin:0;padding:0;border-radius:50%;border-color:#888;display:flex;align-items:center;justify-content:center}
#view-grammar-task .gt-pick{width:100%;box-sizing:border-box;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
#view-grammar-task .gt-item .gt-more .gt-dots{width:32px;padding:0;border-color:transparent;background:transparent;font-size:18px}
#view-grammar-task:not(.gt-ex):has(.gt-hh),#view-grammar-task:not(.gt-ex):has(.gt-item){max-width:none;width:100%}
#view-grammar-task:not(.gt-ex) .gt-btn{min-height:30px;padding:3px 12px;font-size:12px;border-radius:8px}
#view-grammar-task:not(.gt-ex) .gt-item{padding:5px 10px 5px 14px;margin:6px 0;min-height:42px;font-size:13px;gap:8px}
#view-grammar-task:not(.gt-ex) .gt-item small{display:inline;margin-left:14px}
#view-grammar-task .gt-item .gt-name{flex:1;min-width:0;padding:4px 0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
#view-grammar-task:not(.gt-ex) .gt-item .gt-icon{flex:none;min-width:30px;padding:0 6px;border-color:transparent;background:transparent;display:inline-flex;align-items:center;justify-content:center}
#view-grammar-task:not(.gt-ex) .gt-hh .gt-round{width:32px;height:32px;padding:0}
</style>`);
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clean = v => String(v || '').trim().toLowerCase().replace(/[‘’ʻʼ`]/g, "'").replace(/\s+/g, ' ');
const GAP = /\(([^()]*)\)/; // qavs ichi: to'g'ri javob (bir nechtasi "/" bilan)
// multiple choice savoli bitta satrda saqlanadi: "savol || variant || *to'g'ri variant"
// (visit: visited) -> talaba "(visit)"ni ko'radi, "visited" javob bo'ladi. (visited) ham ishlaydi.
const whyOf = p => p.includes('|') ? p.slice(p.indexOf('|') + 1).trim() : '';
const ansOf = p => { const x = p.split('|')[0]; return x.slice(x.indexOf(':') + 1).trim(); };
const hintOf = p => { const x = p.split('|')[0]; return x.includes(':') ? x.slice(0, x.indexOf(':')).trim() : ''; };
const SEP = ' || ';
const isMc = line => line.includes(SEP);
const mc = line => {
  const [q, ...all] = line.split(SEP);
  const raw = all.filter(o => !o.startsWith('?'));
  return { q, why: (all.find(o => o.startsWith('?')) || '').slice(1), opts: raw.map(o => o.replace(/^\*/, '')), ans: (raw.find(o => o.startsWith('*')) || '').slice(1) };
};
// "(at: ... ishlatiladi)" ko'rinishida yozilsa: ikki nuqtadan oldingisi javob, keyingisi izoh
const fixGap = line => line.replace(/\(([^()|:]{1,30}):([^()|]+)\)/g, (all, a, why) =>
  why.trim().length > 40 || /\b(ishlatiladi|qo['‘’ʻ]llaniladi|bilan|uchun|oldidan|chunki)\b/i.test(why) ? `(${a.trim()} | ${why.trim()})` : all);
const keys = items => items.flatMap(line => isMc(line) ? [mc(line).ans] : line.split(GAP).filter((p,i) => i % 2).map(ansOf));
// matndan savollarni ajratadi: savol, keyin A) B) C) variantlar, to'g'risida *
// AI javobidagi ortiqcha belgilarni olib tashlaydi (``` va **qalin**)
const tidy = text => text.replace(/^\s*```.*$/gm, '').replace(/\*\*([^*\n]+)\*\*/g, '$1');
const aiPrompt = (type, topic, n) => (type === 'mc' ? [
  `Create ${n} multiple choice questions on the English grammar topic "${topic}".`,
  'Put the whole answer inside one code block, with no other text.',
  'Format every question exactly like this:', '',
  '1. She ___ a doctor.', 'A) am', 'B) is *', 'C) are', 'D) be', 'Izoh: She uchun to be fe’li "is" bo‘ladi.', '',
  'Rules: exactly one correct option, marked with * at the end. Each option is under 40 characters. Number the questions. After the options add one line starting with "Izoh:" that explains in simple Uzbek why the correct option is right. Leave an empty line between questions. No answer key, no headings.'
] : [
  `Create ${n} gap-fill sentences on the English grammar topic "${topic}".`,
  'Put the whole answer inside one code block, with no other text.',
  'One sentence per line. Where the gap should be, write round brackets with the base form of the verb, a colon, then the correct form, like this:', '',
  'I (visit: visited | "last weekend" o‘tgan zamonni bildiradi, visit + ed) my grandmother last weekend.', "She (not be: wasn't/was not | yesterday o‘tgan zamon, she bilan was ishlatiladi) at home yesterday.", '',
  'After | inside the brackets, explain in simple Uzbek, in under 150 characters, why that answer is right. The explanation must not contain brackets or the | sign.', '',
  'The student sees only the base form and types the correct form. If the topic is not about verbs, write only the correct answer, then |, then the explanation, with no colon, like: I have (an | unli tovush oldidan an ishlatiladi) apple.', '',
  'Rules: do not use ___ and do not use brackets or colons inside brackets for anything else. Separate alternative correct answers with /. No numbering, no answer key.'
]).join('\n');
function parseMc(text){
  const list = [];
  let cur = null;
  tidy(text).split('\n').map(x => x.trim()).filter(Boolean).forEach(line => {
    const why = line.match(/^Izoh\s*:\s*(.+)$/i);
    if(why && cur){ cur.why = why[1].replace(/\|/g, '¦'); return; }
    const opt = line.match(/^\*?\s*[A-Fa-f]\s*[).]\s*(.+)$/);
    if(opt && cur){
      const right = line.startsWith('*') || /\*/.test(opt[1].slice(0,1)) || opt[1].endsWith('*');
      cur.opts.push({ t: opt[1].replace(/^\*|\*$/g, '').trim().replace(/\//g, '∕').replace(/\|/g, '¦'), right });
      return;
    }
    if(!cur || cur.opts.length || /^\d+\s*[.)]/.test(line)){ cur = { q: '', opts: [] }; list.push(cur); }
    cur.q = `${cur.q} ${line.replace(/^\d+\s*[.)]\s*/, '').replace(/\|/g, '¦')}`.trim();
  });
  return list;
}
const mcError = x => x.opts.length < 2 ? 'kamida 2 ta variant bo‘lsin' :
  x.opts.filter(o => o.right).length !== 1 ? 'bitta to‘g‘ri javobga * qo‘ying' :
  x.opts.some(o => !o.t || o.t.length > 40) ? 'variant bo‘sh yoki 40 belgidan uzun' : '';
const mcLine = x => [x.q, ...x.opts.map(o => (o.right ? '*' : '') + o.t), ...(x.why ? ['?' + x.why] : [])].join(SEP);
const mcText = (line, i) => { const x = mc(line); return `${i+1}. ${x.q}\n` + x.opts.map((o,j) => `${'ABCDEF'[j]}) ${o}${o === x.ans ? ' *' : ''}`).join('\n') + (x.why ? `\nIzoh: ${x.why}` : ''); };
function grade(ans, items){
  const key = keys(items);
  const score = key.filter((a,i) => a.split('/').map(clean).includes(clean(ans[i]))).length;
  const pct = key.length ? Math.floor(score * 100 / key.length) : 0;
  return { score, total: key.length, pct, baho: pct >= 86 ? 5 : pct >= 71 ? 4 : pct >= 56 ? 3 : 2 };
}
const graded = r => ({ ...grade(r.answers || [], r.items || BASE.items), done: (r.answers || []).filter(Boolean).length });
const summary = g => (g.done < g.total ? `${g.done} / ${g.total} bajarilgan, ` : '') + `${g.score} / ${g.total} to‘g‘ri (${g.pct}%), baho: ${g.baho}`;
const when = t => t && t.toDate ? t.toDate().toLocaleString('uz-UZ') : '';
function sheet(items){
  let n = 0;
  // hamma katak bir xil kenglikda: javob uzunligi sezilmasin
  const len = Math.max(0, ...keys(items).map(a => a.split('/')[0].length));
  const width = Math.min(240, Math.max(80, len * 10 + 20));
  return items.map((q,i) => isMc(q) ? `<div class="gt-q"><b class="gt-n">${i+1}.</b><span>${esc(mc(q).q)}</span><div class="gt-opts">` +
    mc(q).opts.map(o => `<label><input type="radio" name="gt-mc-${i}" value="${esc(o)}">${esc(o)}</label>`).join('') +
    `</div><input type="hidden" data-i="${n++}"></div>` : `<div class="gt-q"><b class="gt-n">${i+1}.</b>` + q.split(GAP).map((p,j) =>
    j % 2 ? `<input data-i="${n++}" style="width:${width}px" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${i+1}-gap">` + (hintOf(p) ? ` <b>(${esc(hintOf(p))})</b>` : '')
          : (p.trim() ? `<span>${esc(p.trim())}</span>` : '')).join(' ') + '</div>').join('');
}
// izoh yozilmagan bo'lsa ham "?" chiqadi
function autoWhy(line, gap, right){
  const a = clean(right);
  if(a !== 'was' && a !== 'were') return `To‘g‘ri javob: “${right.split('/').join('” yoki “')}”. Bu savolga ustoz izoh yozmagan.`;
  // bo'sh joy oldidagi so'z olmosh bo'lsa, izohda uni aytamiz
  const word = ((line.split(GAP)[gap * 2] || '').trim().match(/(?:^|\s)(I|he|she|it|you|we|they)$/i) || [])[1];
  if(a === 'were') return (word ? `“${word}” bilan ` : 'Ega ko‘plik yoki “you” bo‘lsa, ') + 'o‘tgan zamonda “was” emas, “were” ishlatiladi.';
  return (word ? `“${word}” bilan ` : 'Ega birlik (I, he, she, it yoki bitta narsa) bo‘lsa, ') + 'o‘tgan zamonda “were” emas, “was” ishlatiladi.';
}
function addWhy(el, why){
  const q = el.closest('.gt-q'), b = document.createElement('button'), d = document.createElement('div');
  b.type = 'button'; b.className = 'gt-why'; b.textContent = '?'; b.setAttribute('aria-label', 'Nega xato?'); b.setAttribute('aria-expanded', 'false');
  d.className = 'gt-why-text'; d.hidden = true; d.innerHTML = `<b>Nega xato:</b> ${esc(why)}`;
  b.onclick = () => { d.hidden = !d.hidden; b.setAttribute('aria-expanded', String(!d.hidden)); };
  if(el.type === 'hidden') q.querySelector('.gt-n').after(b); else el.before(b);
  q.append(d);
}
function mark(ans, items, hideEmpty){
  const whys = items.flatMap(line => isMc(line) ? [mc(line).why || autoWhy('', 0, mc(line).ans)]
    : line.split(GAP).filter((p,i) => i % 2).map((p,g) => whyOf(p) || autoWhy(line, g, ansOf(p))));
  const key = keys(items);
  box.querySelectorAll('input[data-i]').forEach(el => {
    const i = +el.dataset.i, ok = key[i].split('/').map(clean).includes(clean(ans[i]));
    el.value = ans[i] || ''; el.readOnly = true; el.className = ok ? 'ok' : 'bad';
    if(el.type === 'hidden'){
      el.closest('.gt-q').querySelectorAll('input[type=radio]').forEach(o => {
        if(hideEmpty && !ans[i]){ o.disabled = true; return; }
        const chosen = clean(o.value).slice(0,40) === clean(ans[i]), right = clean(o.value) === clean(key[i]);
        o.checked = chosen; o.disabled = true;
        o.parentNode.className = right ? 'ok' : chosen ? 'bad' : '';
      });
      if(!ok && !(hideEmpty && !ans[i])) addWhy(el, whys[i]);
      return;
    }
    if(!ok && !(hideEmpty && !ans[i])) { el.insertAdjacentHTML('afterend', `<span class="gt-fix">${esc(key[i])}</span>`); addWhy(el, whys[i]); }
  });
}
async function loadTopics(){
  const snap = await db.collection('grammarTopics').get();
  const all = snap.docs.map(d => ({ ...d.data(), id: d.id }));
  if(!all.some(t => t.id === BASE.id)) all.push(BASE);
  return all.filter(t => !t.deleted).sort((a,b) =>
    (a.id === BASE.id ? -1 : b.id === BASE.id ? 1 : (a.createdAt || 0) - (b.createdAt || 0)));
}
function btn(text, fn, main){
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'gt-btn' + (main ? ' gt-main' : ''); b.textContent = text; b.onclick = () => fn(b);
  return b;
}

/* ---------- Talaba ---------- */
let allTopics = [], groupId = '', lastCode = null, subscribed = false;
const myTopics = () => allTopics.filter(t => !t.deleted && (
  (state.indVerified && (t.students || []).includes(currentUid)) || (groupId && (t.groups || []).includes(groupId))
)).sort((a,b) => addedAt(b) - addedAt(a));
const addedAt = t => Math.max((t.assigned || {})[currentUid] || 0, (t.assigned || {})[groupId] || 0) || t.createdAt || 0;
// deadline: mavzuda { guruh yoki talaba id: vaqt }. Biror biriktirishda muddat bo'lmasa, mavzu ochiq
function deadlineOf(t){
  t = allTopics.find(x => x.id === t.id) || t;
  const ids = [];
  if(state.indVerified && (t.students || []).includes(currentUid)) ids.push(currentUid);
  if(groupId && (t.groups || []).includes(groupId)) ids.push(groupId);
  const list = ids.map(id => (t.deadlines || {})[id]);
  return list.length && list.every(Boolean) ? Math.max(...list) : 0;
}
const expired = t => { const d = deadlineOf(t); return !!d && Date.now() >= d; };
const two = n => String(n).padStart(2,'0');
const dateText = ms => { const d = new Date(ms); return `${two(d.getDate())}.${two(d.getMonth()+1)}.${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`; };
// deadline'gacha qolgan vaqt: har soniyada yangilanib turadi
function leftText(end){
  const t = Math.floor((end - Date.now()) / 1000);
  if(t <= 0) return 'Muddat tugadi';
  const d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60);
  return '⏳ ' + (d ? `${d} kun ${h} soat ${m} daqiqa` : h ? `${h} soat ${m} daqiqa` : `${m} daqiqa ${t % 60} soniya`) + ' qoldi';
}
const leftTag = t => { const end = deadlineOf(t); return end ? `<b class="gt-left" data-end="${end}">${leftText(end)}</b>` : ''; };
setInterval(() => document.querySelectorAll('.gt-left').forEach(el => { el.textContent = leftText(+el.dataset.end); }), 1000);
const stateRef = id => db.collection('grammarState').doc(id + '__' + currentUid);
const myName = () => { const x = state.student || {}; return (x.name || [x.firstName, x.lastName].filter(Boolean).join(' ') || 'Talaba').slice(0,80); };
let stopSaving = () => {};
let homeRun = 0;
const ARROW = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>';
function header(title, back){
  const h = document.createElement('div'); h.className = 'gt-hh';
  h.innerHTML = `<h2>${esc(title)}</h2>`;
  const b = btn('', back); b.classList.add('gt-round'); b.innerHTML = ARROW; b.setAttribute('aria-label','Orqaga');
  h.prepend(b);
  return h;
}
function goMain(){
  switchView('home');
  if(typeof setActiveNav === 'function') setActiveNav(STUDENT_VIEW_NAV_MAP.home);
}
function history(rows, hidden){
  homeRun++;
  box.innerHTML = '';
  box.append(header('Topshirgan mashqlarim', studentHome));
  const groups = new Map();
  rows.filter(r => !hidden.has(r.id)).forEach(r => { const k = r.topic; if(!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
  if(!groups.size) box.insertAdjacentHTML('beforeend', '<p>Hali topshirilgan mashq yo‘q.</p>');
  groups.forEach(list => box.insertAdjacentHTML('beforeend', `<div class="gt-group"><h3>${esc(list[0].title || BASE.title)}</h3>` + list.map(r => {
    const g = graded(r);
    return `<div class="gt-res"><span>${when(r.at)}${g.done < g.total ? `<br>${g.done} / ${g.total} bajarilgan` : ''}</span><span>${g.score} / ${g.total} (${g.pct}%)</span><b>Baho ${g.baho}</b><i data-del="${esc(r.id)}"></i></div>`;
  }).join('') + '</div>'));
  const remove = async id => {
    hidden.add(id);
    try{
      await stateRef('_hidden').set({ studentId: currentUid, studentName: myName(), topic: '_hidden', answers: [...hidden], status: 'hidden', rev: 0, savedAt: Date.now() });
    }catch(e){ hidden.delete(id); throw e; }
    history(rows, hidden);
  };
  box.querySelectorAll('[data-del]').forEach(slot => {
    const id = slot.dataset.del, row = slot.parentNode, r = rows.find(x => x.id === id);
    const del = btn('', () => askRemove(() => remove(id)));
    del.classList.add('gt-del'); del.innerHTML = TRASH; del.setAttribute('aria-label', 'O‘chirish');
    slot.replaceWith(del);
    // natija ustiga bosilsa, yechilgan mashq ochiladi
    row.tabIndex = 0; row.setAttribute('role', 'button'); row.style.cursor = 'pointer';
    const open = () => review(r, () => history(rows, hidden));
    row.onclick = e => { if(!e.target.closest('button')) open(); };
    row.onkeydown = e => { if(e.target === row && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); open(); } };
  });
  box.scrollTop = 0;
}
function askRemove(yes){
  const m = document.createElement('div'); m.className = 'gt-modal';
  m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true');
  m.innerHTML = '<div><h3>Rostdan o‘chirmoqchimisiz?</h3><p role="status"></p></div>';
  const ok = btn('Ha', async b => {
    b.disabled = true;
    try{ await yes(); m.remove(); }
    catch(e){ b.disabled = false; m.querySelector('[role=status]').textContent = 'O‘chmadi. Qayta urinib ko‘ring.'; }
  }, true);
  m.firstChild.append(ok, btn('Yo‘q', () => m.remove()));
  box.append(m);
}
function review(r, back){
  const items = r.items || BASE.items;
  box.innerHTML = '';
  box.append(header(r.title || BASE.title, back));
  const g = graded(r);
  box.insertAdjacentHTML('beforeend', `<p>${when(r.at)}<br>${summary(g)}</p>` + sheet(items));
  mark(r.answers || [], items, true);
  box.scrollTop = 0;
}
async function studentHome(){
  stopSaving(); stopSaving = () => {};
  const run = ++homeRun;
  box.classList.add('gt-ex');
  document.body.append(box); // to'liq ekran: orqa fon butunlay qora yoki oq
  box.innerHTML = '';
  const head = header('Grammar Task', goMain);
  box.append(head);
  box.insertAdjacentHTML('beforeend', '<p>Yuklanmoqda…</p>');
  box.scrollTop = 0;
  const msg = box.querySelector('p');
  let rows, states = {};
  try{
    const [a, b] = await Promise.all(['grammarSubs','grammarState'].map(c => db.collection(c).where('studentId','==',currentUid).get()));
    rows = a.docs.map(d => ({ ...d.data(), id: d.id })).sort((x,y) => (y.at?.seconds||0) - (x.at?.seconds||0));
    b.docs.forEach(d => { states[d.data().topic] = d.data(); });
  }catch(e){ msg.textContent = 'Yuklanmadi. Internetni tekshirib, sahifani yangilang.'; return; }
  if(run !== homeRun) return;
  const hidden = new Set(states._hidden?.answers || []);
  head.append(btn(`Topshirganlarim (${rows.filter(r => !hidden.has(r.id)).length})`, () => history(rows, hidden)));
  const topics = myTopics();
  msg.textContent = topics.length ? 'Mavzuni tanlang.' : '';
  topics.forEach(t => {
    const st = states[t.id], total = keys(t.items).length;
    // eski natijasi bor, holati yozilmagan mavzu ham qulflangan
    const locked = st ? st.status === 'done' : rows.some(r => r.topic === t.id);
    const done = (st?.answers || []).filter(Boolean).length;
    const dl = deadlineOf(t), late = !locked && expired(t);
    const card = document.createElement('div'); card.className = 'gt-item';
    card.innerHTML = `<div><b>${esc(t.title)}</b><small>${late ? `⛔ Muddat tugagan (${dateText(dl)}). Mashq yopilgan.` : locked ? '🔒 Topshirilgan. Qayta ishlash uchun ustozingizdan ruxsat oling.'
      : done ? `⏸ Pauzada: ${done} / ${total}. Tugatishni unutmang.` : st ? 'Qayta ishlashga ruxsat berildi.' : `${total} ta mashq`}</small>${dl && !locked && !late ? `<small>${leftTag(t)}</small>` : ''}</div>`;
    if(!locked && !late) card.append(btn(done ? 'Davom ettirish' : 'Boshlash', () => exercise(t, st), true));
    box.append(card);
  });
}
function exercise(topic, st){
  if(expired(topic)) return studentHome();
  stopSaving();
  homeRun++;
  const items = topic.items;
  const draftKey = 'gt_' + topic.id + '_' + (topic.updatedAt || 0) + '_' + currentUid;
  const verbs = items.some(q => !isMc(q) && q.split(GAP).some((p,j) => j % 2 && hintOf(p)));
  box.classList.add('gt-ex');
  document.body.append(box); // to'liq ekran: ota element ta'sir qilmasin
  box.innerHTML = `<div class="gt-top"><h2>${esc(topic.title)}</h2><span class="gt-count"></span></div><progress class="gt-bar" value="0" aria-label="Bajarilgani"></progress><p>${leftTag(topic)}</p><p>${items.some(isMc) ? 'To‘g‘ri javobni tanlang.' : verbs ? 'Qavsdagi fe’lni zamonga moslab yozing.' : 'Bo‘sh joylarga to‘g‘ri so‘zni yozing.'}</p>`;
  box.firstChild.prepend(btn('Orqaga', () => leave()));
  box.insertAdjacentHTML('beforeend', sheet(items));
  const inputs = [...box.querySelectorAll('input[data-i]')];
  const rev = topic.updatedAt || 0;
  let local = null; try{ local = JSON.parse(localStorage.getItem(draftKey)); }catch(e){}
  if(Array.isArray(local)) local = { a: local, t: 0 };
  const remote = st && st.rev === rev ? st : null;
  const draft = (local && (!st || local.t > (st.savedAt || 0)) ? local.a : remote?.answers) || [];
  let timer = 0, dirty = false, closed = false;
  const values = () => inputs.map(x => x.value.slice(0,40));
  const stateData = status => ({ studentId: currentUid, studentName: myName(), topic: topic.id, answers: values(), status, rev, savedAt: Date.now() });
  const push = () => {
    clearTimeout(timer);
    if(!dirty || closed) return;
    dirty = false;
    stateRef(topic.id).set(stateData('paused')).catch(() => { dirty = true; });
  };
  const changed = () => {
    dirty = true;
    try{ localStorage.setItem(draftKey, JSON.stringify({ a: values(), t: Date.now() })); }catch(e){}
    clearTimeout(timer); timer = setTimeout(push, 2000);
  };
  // ilova yopilsa yoki fonga o'tsa: avtomatik pauza
  const hidden = () => { if(document.visibilityState === 'hidden') push(); };
  document.addEventListener('visibilitychange', hidden);
  // muddat tugasa mashq ochiq turgan joyida yopiladi
  const watch = setInterval(() => { if(!closed && !sending && expired(topic)) shut(); }, 1000);
  function shut(){
    push(); closed = true; clearInterval(watch);
    inputs.forEach(el => { el.readOnly = true; });
    box.querySelectorAll('input[type=radio]').forEach(o => { o.disabled = true; });
    box.querySelectorAll('.gt-modal, .gt-check').forEach(el => el.remove());
    out.textContent = 'Muddat tugadi. Mashq yopildi.';
  }
  stopSaving = () => { push(); closed = true; clearInterval(watch); document.removeEventListener('visibilitychange', hidden); };
  inputs.forEach((el,i) => { el.value = draft[i] || ''; if(el.type === 'hidden') el.closest('.gt-q').querySelectorAll('input[type=radio]').forEach(o => { o.checked = clean(o.value) === clean(el.value); }); el.oninput = changed; });
  const progress = () => {
    const done = inputs.filter(x => x.value.trim()).length;
    box.querySelector('.gt-count').textContent = done + ' / ' + inputs.length;
    const bar = box.querySelector('.gt-bar'); bar.max = inputs.length || 1; bar.value = done;
  };
  inputs.forEach(el => { const save = el.oninput; el.oninput = () => { save(); progress(); }; el.addEventListener('input', () => { if(el.type !== 'hidden') progress(); }); });
  progress();
  const out = document.createElement('div'); out.className = 'gt-score'; out.setAttribute('role','status');
  let sending = false;
  async function finish(){
    if(sending || closed) return;
    if(expired(topic)) return shut();
    const ans = inputs.map(x => clean(x.value).slice(0,40));
    sending = true; check.disabled = true; out.textContent = 'Saqlanmoqda…';
    clearTimeout(timer); closed = true;
    const g = grade(ans, items);
    const batch = db.batch();
    batch.set(stateRef(topic.id), stateData('done'));
    batch.set(db.collection('grammarSubs').doc(), {
      studentId: currentUid, studentName: myName(), topic: topic.id, title: topic.title,
      answers: ans, score: g.score, items, // keyin mavzu o'zgarsa ham eski natija buzilmaydi
      at: firebase.firestore.FieldValue.serverTimestamp()
    });
    try{ await batch.commit(); }
    catch(e){ sending = false; closed = false; dirty = true; check.disabled = false; out.textContent = 'Saqlanmadi. Internetni tekshiring yoki sahifani yangilang.'; return; }
    try{ localStorage.removeItem(draftKey); }catch(e){}
    mark(ans, items, true); out.textContent = summary({ ...g, done: ans.filter(Boolean).length }); check.remove();
  }
  function leave(){ ask('Mashqdan chiqyapsiz', true); }
  // Orqaga va Tekshirish bir xil oynani ochadi
  function ask(title, exit){
    const done = inputs.filter(x => x.value.trim()).length;
    if(exit && (sending || closed || !done)) return studentHome();
    if(sending || closed) return;
    const m = document.createElement('div'); m.className = 'gt-modal';
    m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true');
    m.innerHTML = `<div><h3>${title}</h3><p>${done} / ${inputs.length} bajarildi. Tugatsangiz, qayta ishlash uchun ustoz ruxsati kerak bo‘ladi.</p><p>${leftTag(topic)}</p></div>`;
    m.firstChild.append(
      btn('Pauza qilish', () => { dirty = true; studentHome(); }, true),
      btn('Tugatib, ustozga topshirish', () => { m.remove(); finish(); }),
      btn('Davom etaman', () => m.remove()));
    box.append(m);
  }
  const check = btn('Tekshirish', () => {
    if(!inputs.some(x => x.value.trim())){ out.textContent = 'Kamida bitta javob yozing.'; return; }
    out.textContent = '';
    ask('Mashqni tekshirish');
  }, true);
  check.classList.add('gt-check');
  const foot = document.createElement('div'); foot.className = 'gt-foot';
  foot.append(out, check); box.append(foot);
  box.scrollTop = 0;
  window.scrollTo(0,0);
}

// radio tanlanganda javob yashirin katakka yoziladi (tekshirish va qoralama o'sha katak bilan ishlaydi)
box.addEventListener('change', e => {
  if(e.target.type !== 'radio' || !e.target.name.startsWith('gt-mc-')) return;
  const el = e.target.closest('.gt-q').querySelector('input[data-i]');
  el.value = e.target.value; if(el.oninput) el.oninput();
});

/* ---------- Admin ---------- */
// ⋮ menyudan tashqariga bosilsa, menyu yopiladi
document.addEventListener('click', e => {
  if(!e.target.closest('.gt-more')) box.querySelectorAll('.gt-menu').forEach(m => { m.hidden = true; });
});
function confirmBtn(text, fn){
  let sure = false;
  const b = btn(text, async () => {
    if(!sure){ sure = true; b.textContent = 'Rostdan o‘chirilsinmi?'; return; }
    try{ await fn(); }catch(e){ b.textContent = 'O‘chmadi, qayta bosing'; }
  });
  b.classList.add('gt-del');
  return b;
}
let owner = null, ownerTab = 'groups'; // tanlangan guruh yoki individual talaba
const back = () => owner ? ownerPage() : adminHome();
const saveTopic = (t, patch) => db.collection('grammarTopics').doc(t.id).set({
  title: t.title, items: t.items, gaps: keys(t.items).length, createdAt: t.createdAt || 0, updatedAt: t.updatedAt || 0,
  groups: t.groups || [], students: t.students || [], ...(t.deadlines ? { deadlines: t.deadlines } : {}), ...(t.assigned ? { assigned: t.assigned } : {}), ...patch
});
function askDeadline(t){
  const old = (t.deadlines || {})[owner.id];
  const m = document.createElement('div'); m.className = 'gt-modal';
  m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true');
  m.innerHTML = `<div><h3>Deadline</h3><p>${esc(t.title)}: shu vaqtgacha topshirilmasa, mashq yopiladi.</p><input type="datetime-local" class="gt-field" aria-label="Deadline sanasi va vaqti"><p role="status"></p></div>`;
  const input = m.querySelector('input'), msg = m.querySelector('[role=status]');
  if(old) input.value = new Date(old - new Date(old).getTimezoneOffset() * 60000).toISOString().slice(0,16);
  const save = async ms => {
    const deadlines = { ...(t.deadlines || {}) };
    if(ms) deadlines[owner.id] = ms; else delete deadlines[owner.id];
    try{ await saveTopic(t, { deadlines }); ownerPage(); }
    catch(e){ msg.textContent = 'Saqlanmadi: ' + e.message; }
  };
  m.firstChild.append(
    btn('Saqlash', () => {
      const ms = new Date(input.value).getTime();
      if(!(ms > Date.now())){ msg.textContent = 'Kelajakdagi sana va vaqtni tanlang.'; return; }
      save(ms);
    }, true),
    ...(old ? [btn('Deadline’ni olib tashlash', () => save(0))] : []),
    btn(old ? 'Bekor qilish' : 'Deadline’siz qoldirish', () => m.remove()));
  box.append(m);
}
const svg = d => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}"/></svg>`;
const TRASH = svg('M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6'), PEN = svg('M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z');
function iconBtn(html, label, fn){
  const b = btn('', fn); b.classList.add('gt-icon'); b.innerHTML = html; b.title = label; b.setAttribute('aria-label', label);
  return b;
}
// o'chirish ikonkasi: birinchi bosishda tasdiq so'raydi
function trashBtn(label, fn){
  let sure = false;
  const b = iconBtn(TRASH, label, async () => {
    if(!sure){
      sure = true; b.textContent = 'Rostdanmi?';
      setTimeout(() => { sure = false; b.innerHTML = TRASH; }, 3000); return;
    }
    b.disabled = true;
    try{ await fn(); }catch(e){ b.disabled = false; b.textContent = 'Qayta bosing'; }
  });
  b.classList.add('gt-del');
  return b;
}
// Grammar Task ro'yxatidan olib tashlangan guruh va talabalar (ma'lumotlari o'chmaydi)
const hiddenRef = () => db.collection('settings').doc('grammarTask');
let showHidden = false;
async function adminHome(){
  owner = null;
  box.innerHTML = '<h2>Grammar Task</h2><p>Yuklanmoqda…</p>';
  let topics, lists, hidden;
  try{
    const [t, g, u, h] = await Promise.all([loadTopics(), db.collection('oquv_groups').get(), db.collection('individuals').get(), hiddenRef().get()]);
    const rows = snap => snap.docs.map(d => ({ id: d.id, name: d.data().name || d.data().email || d.id }))
      .sort((a,b) => a.name.localeCompare(b.name));
    topics = t; lists = { groups: rows(g), students: rows(u) }; hidden = new Set(h.data()?.hidden || []);
  }catch(e){ box.querySelector('p').textContent = 'Yuklanmadi: ' + e.message; return; }
  box.innerHTML = '<div class="gt-head"><h2>Grammar Task</h2></div>';
  const tabs = document.createElement('div'), list = document.createElement('div');
  const tabBtns = [['groups','Guruhlarim'],['students','Individual talabalarim']].map(([k,label]) => btn(label, () => { ownerTab = k; showHidden = false; draw(); }));
  tabs.append(...tabBtns);
  const setHidden = async (id, hide) => {
    const op = firebase.firestore.FieldValue[hide ? 'arrayUnion' : 'arrayRemove'](id);
    await hiddenRef().set({ hidden: op }, { merge: true });
    hide ? hidden.add(id) : hidden.delete(id); draw();
  };
  function draw(){
    tabBtns.forEach((b,i) => b.classList.toggle('gt-main', (i === 0) === (ownerTab === 'groups')));
    const gone = lists[ownerTab].filter(x => hidden.has(x.id));
    if(!gone.length) showHidden = false;
    const shown = showHidden ? gone : lists[ownerTab].filter(x => !hidden.has(x.id));
    list.innerHTML = shown.length ? '' : '<p>Ro‘yxat bo‘sh.</p>';
    shown.forEach(x => {
      const row = document.createElement('div'); row.className = 'gt-item';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gt-name';
      b.innerHTML = `<b>${esc(x.name)}</b><small>${topics.filter(t => (t[ownerTab] || []).includes(x.id)).length} ta mavzu</small>`;
      b.onclick = () => { owner = { ...x, kind: ownerTab }; sortBy = 'new'; openFolder = null; ownerPage(); };
      b.dataset.owner = x.id;
      row.append(b, showHidden ? btn('Qaytarish', () => setHidden(x.id, false).catch(e => alert('Saqlanmadi: ' + e.message)))
        : trashBtn(`${x.name}: ro‘yxatdan olib tashlash`, () => setHidden(x.id, true)));
      list.append(row);
    });
    paint();
    if(gone.length) list.append(btn(showHidden ? 'Asosiy ro‘yxat' : `Olib tashlanganlar (${gone.length})`, () => { showHidden = !showHidden; draw(); }));
  }
  box.append(tabs, list);
  draw();
}
// Papkalar faqat admin ro'yxatini tartiblaydi: settings/grammarTask.folders.{guruh yoki talaba}
let openFolder = null;
const saveFolder = (id, value) => hiddenRef().set({ folders: { [owner.id]: { [id]: value } } }, { merge: true });
function folderModal(id, folders, mine){
  const f = folders[id];
  const m = document.createElement('div'); m.className = 'gt-modal';
  m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true');
  m.innerHTML = `<div><h3>${f ? 'Papkani tahrirlash' : 'Yangi papka'}</h3><input class="gt-field" maxlength="60" placeholder="Papka nomi" aria-label="Papka nomi"><div style="max-height:40vh;overflow:auto;text-align:left;margin:10px 0">${
    mine.map(t => `<label style="display:flex;gap:8px;align-items:center;padding:6px 0"><input type="checkbox" value="${esc(t.id)}"${f?.topics?.includes(t.id) ? ' checked' : ''}>${esc(t.title)} (${t.items.length} ta)</label>`).join('')}</div><p role="status"></p></div>`;
  const name = m.querySelector('.gt-field'), msg = m.querySelector('[role=status]');
  name.value = f?.name || '';
  m.firstChild.append(btn('Saqlash', async b => {
    if(!name.value.trim()){ msg.textContent = 'Papka nomini yozing.'; return; }
    const key = id || 'f' + Date.now(), picked = [...m.querySelectorAll('input:checked')].map(x => x.value);
    b.disabled = true;
    try{
      // bitta mashq faqat bitta papkada turadi
      for(const [other, o] of Object.entries(folders))
        if(other !== key && o.topics?.some(x => picked.includes(x))) await saveFolder(other, { topics: o.topics.filter(x => !picked.includes(x)) });
      await saveFolder(key, { name: name.value.trim(), topics: picked });
      ownerPage();
    }catch(e){ b.disabled = false; msg.textContent = 'Saqlanmadi: ' + e.message; }
  }, true), btn('Bekor qilish', () => m.remove()));
  box.append(m);
}
async function ownerPage(askId){
  if(typeof askId === 'string') { sortBy = 'new'; openFolder = null; } // yangi qo'shilgan mashq tepada tursin
  box.innerHTML = '<p>Yuklanmoqda…</p>';
  let topics;
  try{ topics = await loadTopics(); }
  catch(e){ box.textContent = 'Yuklanmadi: ' + e.message; return; }
  const k = owner.kind, has = t => (t[k] || []).includes(owner.id);
  let folders = {};
  try{ folders = (await hiddenRef().get()).data()?.folders?.[owner.id] || {}; }catch(e){ console.warn('Papkalar:', e); }
  if(!folders[openFolder]) openFolder = null;
  box.innerHTML = '';
  const head = openFolder ? header(folders[openFolder].name, () => { openFolder = null; ownerPage(); }) : header(owner.name, adminHome);
  const sorter = document.createElement('select'); sorter.className = 'gt-btn'; sorter.setAttribute('aria-label', 'Saralash');
  sorter.innerHTML = SORTS.map(([v,l]) => `<option value="${v}">${l}</option>`).join('');
  sorter.value = sortBy; sorter.onchange = () => { sortBy = sorter.value; ownerPage(); };
  const newFolder = btn('Papka ochish', () => folderModal(null, folders, topics.filter(has)));
  if(openFolder) head.append(sorter, btn('Mashqlarni tanlash', () => folderModal(openFolder, folders, topics.filter(has)), true));
  else head.append(newFolder, sorter, btn('Mavjud mavzudan', () => pick(topics.filter(t => !has(t)))), btn('+ Yangi mavzu', () => editor(), true));
  box.append(head);
  const when_ = t => (t.assigned || {})[owner.id] || t.createdAt || 0;
  const mine = topics.filter(has).sort((a,b) => when_(a) - when_(b));
  const num = new Map(mine.map((t,i) => [t.id, i + 1])); // raqam qo'shilish tartibida
  let marks = {};
  try{
    // ochilgan zahoti natijalar tayyor bo'lsin
    subs = (await db.collection('grammarSubs').get()).docs.map(d => ({ ...d.data(), id: d.id }));
    await Promise.all(subs.map(async r => { r.gid = (await info(r.studentId)).gid; }));
    marks = await progress(mine);
  }catch(e){ console.warn('Grammar holat:', e); }
  if(sortBy === 'new') mine.reverse();
  if(sortBy === 'solved'){ // oxirgi topshirilgani tepada, hech kim yechmagani oxirida
    const last = new Map(mine.map(t => [t.id, Math.max(0, ...subs.filter(r => r.topic === t.id && belongs(r, owner.id)).map(atMs))]));
    mine.sort((a,b) => last.get(b.id) - last.get(a.id));
  }
  if(sortBy === 'best' || sortBy === 'worst'){
    const dir = sortBy === 'best' ? -1 : 1, avg = new Map(mine.map(t => [t.id, average(t)]));
    mine.sort((a,b) => (avg.get(a.id) === null) - (avg.get(b.id) === null) || dir * (avg.get(a.id) - avg.get(b.id)));
  }
  const stored = new Set(Object.values(folders).flatMap(f => f.topics || []));
  const shown = mine.filter(t => openFolder ? folders[openFolder].topics?.includes(t.id) : !stored.has(t.id));
  if(!openFolder) Object.entries(folders).sort(([a],[b]) => b.localeCompare(a)).forEach(([id, f]) => {
    const inside = mine.filter(t => f.topics?.includes(t.id));
    const row = document.createElement('div'); row.className = 'gt-item';
    const open = document.createElement('button'); open.type = 'button'; open.className = 'gt-name';
    open.innerHTML = `<b>📁 ${esc(f.name)}</b><small>${inside.length} ta mavzu</small>`;
    open.onclick = () => { openFolder = id; ownerPage(); };
    open.dataset.folder = inside.map(t => t.id).join(' ');
    row.append(open, iconBtn(PEN, 'Papkani tahrirlash', () => folderModal(id, folders, topics.filter(has))),
      trashBtn('Papkani o‘chirish (mashqlar qoladi)', async () => { await saveFolder(id, firebase.firestore.FieldValue.delete()); ownerPage(); }));
    box.append(row);
  });
  if(!mine.length || (openFolder && !shown.length)) box.insertAdjacentHTML('beforeend', `<p>${openFolder ? 'Papka bo‘sh.' : 'Hali mashq qo‘shilmagan.'}</p>`);
  shown.forEach(t => {
    const row = document.createElement('div'); row.className = 'gt-item';
    const m = marks[t.id];
    row.innerHTML = `${m ? `<span class="gt-mark ${m}" title="${m === 'done' ? 'Hamma topshirgan' : 'Hali yechilyapti'}">${m === 'done' ? '✓' : ''}</span>` : ''}<div><b>${num.get(t.id)}. ${esc(t.title)}</b><small>${t.items.some(isMc) ? 'MCQ Test' : 'Gap Filling'} · ${t.items.length} ta mashq${(t.deadlines || {})[owner.id] ? ` · ⏰ ${dateText(t.deadlines[owner.id])}${t.deadlines[owner.id] <= Date.now() ? ' (tugagan)' : ''}` : ''}</small></div>`;
    const res = btn('Natijalar', () => results(t)); res.dataset.topic = t.id;
    const added_ = when_(t) ? `<span class="gt-date" title="Qo‘shilgan sana">${dateText(when_(t))}</span>` : '';
    row.insertAdjacentHTML('beforeend', added_);
    row.append(btn('Deadline', () => askDeadline(t)), res, iconBtn(PEN, 'Tahrirlash', () => editor(t)),
      trashBtn(k === 'groups' ? 'Shu guruhdan olib tashlash' : 'Shu talabadan olib tashlash', async () => {
        const deadlines = { ...(t.deadlines || {}) }; delete deadlines[owner.id];
        await saveTopic(t, { [k]: t[k].filter(id => id !== owner.id), ...(t.deadlines ? { deadlines } : {}) });
        for(const [fid, f] of Object.entries(folders)) if(f.topics?.includes(t.id)) await saveFolder(fid, { topics: f.topics.filter(x => x !== t.id) });
        ownerPage();
      }));
    box.append(row);
  });
  paint();
  const added = mine.find(t => t.id === askId);
  if(added) askDeadline(added);
  window.scrollTo(0,0);
}
function pick(topics){
  box.innerHTML = '';
  box.append(header('Mavjud mavzudan qo‘shish', () => ownerPage()));
  if(!topics.length) box.insertAdjacentHTML('beforeend', '<p>Qo‘shiladigan boshqa mavzu yo‘q.</p>');
  topics.forEach(t => {
    const row = document.createElement('div'); row.className = 'gt-item';
    row.innerHTML = `<div><b>${esc(t.title)}</b><small>${t.items.some(isMc) ? 'MCQ Test' : 'Gap Filling'} · ${t.items.length} ta mashq</small></div>`;
    row.append(btn('Qo‘shish', async b => {
      b.disabled = true;
      try{ await saveTopic(t, { [owner.kind]: [...(t[owner.kind] || []), owner.id], assigned: { ...(t.assigned || {}), [owner.id]: Date.now() } });
        t.assigned = { ...(t.assigned || {}), [owner.id]: Date.now() }; ownerPage(t.id); }
      catch(e){ b.disabled = false; b.textContent = 'Qayta bosing'; }
    }, true), trashBtn('Mavzuni butunlay o‘chirish', async () => {
      const ref = db.collection('grammarTopics').doc(t.id);
      await (t.id === BASE.id ? ref.set({ title: BASE.title, items: BASE.items, gaps: keys(BASE.items).length, deleted: true }) : ref.delete());
      row.remove();
    }));
    box.append(row);
  });
}
function editor(topic){
  let type = topic && topic.items.some(isMc) ? 'mc' : 'gap';
  const drafts = { gap: '', mc: '' };
  if(topic) drafts[type] = type === 'mc' ? topic.items.map(mcText).join('\n\n') : topic.items.join('\n');
  const help = {
    gap: ['I (visit: visited) my grandmother.\nShe (go: went) to school.', 'Har qatorga bitta gap: (fe’l: to‘g‘ri javob | izoh). Izoh ixtiyoriy. Fe’lsiz mashqda faqat javob: (an). Bir nechta javob: (isn\'t/is not). 50 yoki 100 tasini birdan qo‘yish mumkin.'],
    mc: ['1. She ___ a doctor.\nA) am\nB) is *\nC) are', 'To‘g‘ri javob oxiriga * qo‘ying. 50 yoki 100 ta savolni birdan qo‘yish mumkin.']
  };
  box.innerHTML = `<div class="gt-head gt-back"><h2>${topic ? 'Mavzuni tahrirlash' : 'Yangi mavzu'}</h2></div>
    <div class="gt-editor"><div class="gt-tabs-type"></div>
    <input class="gt-field" id="gtTitle" maxlength="80" placeholder="Mavzu nomi" aria-label="Mavzu nomi">
    <div class="gt-ai"><div class="gt-head"><b>Sun’iy intellekt uchun prompt</b></div>
    <p>1. Mavzu va sonini yozing. 2. Promptni nusxalab, AI’ga yuboring. 3. Javobini pastdagi katakka qo‘ying.</p>
    <div class="gt-ai-in"><input class="gt-field" id="gtAiTopic" placeholder="Grammatika mavzusi, masalan: Past Simple" aria-label="Prompt mavzusi"><input class="gt-field" id="gtCount" type="number" min="1" max="100" value="50" aria-label="Savollar soni"></div></div>
    <textarea class="gt-field" id="gtItems" rows="10" aria-label="Savollar"></textarea>
    <p></p><div class="gt-head"><b class="gt-count"></b></div>
    <div class="gt-score" role="status"></div></div>`;
  box.firstChild.prepend(btn('← Orqaga', back));
  const title = box.querySelector('#gtTitle'), area = box.querySelector('#gtItems'), out = box.querySelector('.gt-score');
  const count = box.querySelector('.gt-count');
  const lines = () => tidy(area.value).split('\n').map(x => fixGap(x.trim())).filter(Boolean);
  const recount = () => { count.textContent = type === 'mc' ? `${parseMc(area.value).length} ta savol topildi` : `${lines().length} ta gap topildi`; };
  const tabs = [['gap','Bo‘sh joyni to‘ldirish'],['mc','Multiple choice']].map(([k,t]) => btn(t, () => { drafts[type] = area.value; type = k; show(); }));
  box.querySelector('.gt-tabs-type').append(...tabs);
  function show(){
    area.value = drafts[type]; area.placeholder = help[type][0];
    box.querySelector('.gt-editor p').textContent = help[type][1];
    tabs.forEach((b,i) => b.classList.toggle('gt-main', (i === 1) === (type === 'mc')));
    out.textContent = ''; recount();
  }
  area.oninput = recount;
  if(topic) title.value = topic.title;
  box.querySelector('.gt-ai .gt-head').append(btn('Promptni nusxalash', async b => {
    const subject = box.querySelector('#gtAiTopic').value.trim() || title.value.trim();
    const n = Math.min(100, Math.max(1, parseInt(box.querySelector('#gtCount').value, 10) || 50));
    if(!subject){ out.textContent = 'Prompt uchun grammatika mavzusini yozing.'; return; }
    const text = aiPrompt(type, subject, n);
    try{ await navigator.clipboard.writeText(text); }
    catch(e){
      const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
      const ok = document.execCommand('copy'); t.remove();
      if(!ok){ out.textContent = 'Nusxalanmadi. Brauzer ruxsatini tekshiring.'; return; }
    }
    out.textContent = ''; b.textContent = 'Nusxalandi';
    setTimeout(() => { b.textContent = 'Promptni nusxalash'; }, 2000);
  }));
  count.after(btn('Saqlash', async b => {
    const name = title.value.trim();
    let items;
    if(!name){ out.textContent = 'Mavzu nomini yozing.'; return; }
    if(type === 'mc'){
      const list = parseMc(area.value), bad = list.findIndex(mcError);
      if(!list.length){ out.textContent = 'Kamida bitta savol yozing.'; return; }
      if(bad >= 0){ out.textContent = `${bad+1}-savol: ${mcError(list[bad])}.`; return; }
      items = list.map(mcLine);
    } else {
      items = lines();
      const bad = items.findIndex(line => { const a = keys([line]); return isMc(line) || !a.length || a.some(x => x.split('/').some(y => !y.trim() || y.trim().length > 200)); });
      if(!items.length){ out.textContent = 'Kamida bitta gap yozing.'; return; }
      if(bad >= 0){ out.textContent = `${bad+1}-gapda qavs ichidagi javob yo‘q yoki juda uzun.`; return; }
    }
    const gaps = keys(items).length;
    if(gaps > 300){ out.textContent = 'Bitta mavzuda 300 tagacha javob bo‘lsin.'; return; }
    b.disabled = true; out.textContent = 'Saqlanmoqda…';
    const col = db.collection('grammarTopics'), ref = topic ? col.doc(topic.id) : col.doc();
    try{ await ref.set({ ...(topic?.deadlines ? { deadlines: topic.deadlines } : {}), ...(topic?.assigned ? { assigned: topic.assigned } : {}), title: name, items, gaps, groups: topic?.groups || (owner?.kind === 'groups' ? [owner.id] : []), students: topic?.students || (owner?.kind === 'students' ? [owner.id] : []), createdAt: topic?.createdAt || Date.now(), updatedAt: Date.now() }); !topic && owner ? ownerPage(ref.id) : back(); }
    catch(e){ b.disabled = false; out.textContent = 'Saqlanmadi: ' + e.message; }
  }, true));
  show();
  window.scrollTo(0,0);
}
// guruh natijalari: talabaning hozirgi guruhi bo'yicha saralanadi
async function ofOwner(docs){
  if(owner.kind === 'students') return docs.filter(d => d.data().studentId === owner.id);
  const ids = [...new Set(docs.map(d => d.data().studentId))];
  const inGroup = new Set();
  await Promise.all(ids.map(async id => {
    const code = (await db.collection('students').doc(id).get()).data()?.oquvProgressCode;
    if(code && (await db.collection('oquv_progress').doc(code).get()).data()?.groupId === owner.id) inGroup.add(id);
  }));
  return docs.filter(d => inGroup.has(d.data().studentId));
}
async function results(topic){
  box.innerHTML = `<div class="gt-head gt-back"><h2>${esc(topic.title)}: natijalar</h2></div><p>Yuklanmoqda…</p>`;
  box.firstChild.prepend(btn('← Orqaga', ownerPage));
  try{
    const snap = await db.collection('grammarSubs').where('topic','==',topic.id).get();
    const docs = (await ofOwner(snap.docs)).sort((a,b) => (b.data().at?.seconds||0) - (a.data().at?.seconds||0));
    box.querySelector('p').textContent = docs.length ? 'Xatolarni ko‘rish uchun natijani bosing.' : 'Hali hech kim topshirmagan.';
    if(!docs.length) return;
    const viewed = {};
    docs.forEach(d => { const r = d.data(); viewed[seenKey(r)] = Math.max(viewed[seenKey(r)] || 0, atMs(r)); });
    hiddenRef().set({ seen: viewed }, { merge: true }).catch(e => console.warn(e));
    const table = document.createElement('div'); table.className = 'gt-table';
    table.innerHTML = '<div class="gt-tr gt-th"><span>Talaba</span><span>To‘g‘ri</span><span>Foiz</span><span>Baho</span><span>Sana</span></div>';
    docs.forEach(doc => {
      const r = doc.data(), g = graded(r);
      const b = btn('', () => adminOne(doc.ref, r, topic));
      b.classList.add('gt-tr');
      b.innerHTML = `<b>${esc(r.studentName)}</b><span>${g.score} / ${g.total}</span><span>${g.pct}%</span><b>${g.baho}</b><span>${when(r.at)}</span>`;
      table.append(b);
    });
    box.append(table);
    const stateDocs = await db.collection('grammarState').where('topic','==',topic.id).get();
    const states = {}; stateDocs.docs.forEach(d => { states[d.data().studentId] = d.data(); });
    const seen = new Set();
    const rowEls = [...table.children].slice(1);
    docs.forEach((doc,i) => {
      const r = doc.data();
      if(seen.has(r.studentId)) return;
      seen.add(r.studentId);
      const st = states[r.studentId];
      const line = document.createElement('div'); line.className = 'gt-line';
      rowEls[i].before(line); line.append(rowEls[i]);
      if(st && st.status !== 'done'){ line.insertAdjacentHTML('beforeend', '<span class="gt-allow">Berildi</span>'); return; }
      const allow = btn('Ruxsat', async b => {
        b.disabled = true;
        const g = graded(r);
        try{
          // chala bo'lsa to'xtagan joyidan, to'liq bo'lsa boshidan
          await db.collection('grammarState').doc(topic.id + '__' + r.studentId).set({
            studentId: r.studentId, studentName: r.studentName, topic: topic.id, status: 'paused',
            answers: g.done < g.total ? r.answers : [], rev: st ? st.rev : (topic.updatedAt || 0), savedAt: Date.now() });
          b.textContent = 'Berildi';
        }catch(e){ b.disabled = false; b.textContent = 'Qayta bosing'; }
      });
      allow.classList.add('gt-allow'); allow.setAttribute('aria-label', `${r.studentName}: qayta ishlashga ruxsat berish`);
      line.append(allow);
    });
    const list = docs.map(d => d.data()), title = `${owner.name}, ${topic.title}: natijalar`, name = title.replace(/[\\/:*?"<>|]+/g, '-');
    const h2 = box.querySelector('h2'); h2.style.flex = '1';
    h2.after(btn('PDF yuklash', b => savePdf(drawTable(title, list, 1123), name, b)),
      btn('Rasm yuklash', () => savePng(drawTable(title, list)[0], name)));
  }catch(e){ box.querySelector('p').textContent = 'Yuklanmadi: ' + e.message; }
}
// natijani oq fonli sahifa(lar)ga chizadi; pageH berilmasa bitta uzun rasm bo'ladi
function drawResult(r, items, pageH){
  const W = 794, M = 32, LH = 20, S = 2, ans = r.answers || [];
  const font = bold => `${bold ? '700' : '400'} 13px Arial, sans-serif`;
  const m = document.createElement('canvas').getContext('2d');
  let n = 0;
  const rows = items.map((q,i) => {
    const words = [{ t: `${i+1}.`, b: true }];
    const add = (text, color, b) => String(text).split(/\s+/).filter(Boolean).forEach(t => words.push({ t, color, b }));
    const x0 = isMc(q) ? mc(q) : null;
    if(x0){
      add(x0.q);
      const a = ans[n++] || '', chosen = x0.opts.find(o => clean(o).slice(0,40) === clean(a)), ok = clean(a) === clean(x0.ans);
      add(`— ${chosen || '?'}`, ok ? '#15803D' : '#B91C1C', true);
      if(!ok) add(`(${x0.ans})`, '#15803D', true);
    } else q.split(GAP).forEach((p,j) => {
      if(!(j % 2)) return add(p);
      const a = ans[n++] || '', ok = ansOf(p).split('/').map(clean).includes(clean(a));
      add(a || '—', ok ? '#15803D' : '#B91C1C', true);
      if(hintOf(p)) add(`(${hintOf(p)})`);
      if(!ok) add(`(${ansOf(p)})`, '#15803D', true);
    });
    const lines = [[]];
    let x = 0;
    words.forEach(w => {
      m.font = font(w.b); w.w = m.measureText(w.t).width;
      if(x && x + w.w > W - 2*M){ lines.push([]); x = 0; }
      lines[lines.length-1].push({ ...w, x }); x += w.w + 5;
    });
    return lines;
  });
  const top = M + 56, pages = [[]];
  let y = top;
  rows.forEach(lines => {
    const h = lines.length * LH + 6;
    if(pageH && y + h > pageH - M){ pages.push([]); y = M; }
    pages[pages.length-1].push({ lines, y }); y += h;
  });
  return pages.map((page,k) => {
    const c = document.createElement('canvas'), H = pageH || y + M;
    c.width = W*S; c.height = H*S;
    const g = c.getContext('2d');
    g.scale(S,S); g.fillStyle = '#fff'; g.fillRect(0,0,W,H); g.textBaseline = 'top';
    if(!k){
      g.fillStyle = '#000';
      g.font = '700 18px Arial, sans-serif'; g.fillText(r.studentName, M, M);
      g.font = font(false); g.fillText(`${r.title || BASE.title}: ${summary(graded(r))}, ${when(r.at)}`, M, M+28);
    }
    page.forEach(row => row.lines.forEach((line,l) => line.forEach(w => {
      g.font = font(w.b); g.fillStyle = w.color || '#000'; g.fillText(w.t, M + w.x, row.y + l*LH);
    })));
    return c;
  });
}
const fileName = r => `${r.studentName || 'natija'} - ${r.title || BASE.title}`.replace(/[\\/:*?"<>|]+/g, '-');
// barcha talabalar natijalari jadvali; pageH berilmasa bitta rasm
function drawTable(title, list, pageH){
  const W = 794, M = 32, H1 = 34, S = 2, x = [M, 310, 400, 455, 510];
  const per = pageH ? Math.floor((pageH - 2*M - 80) / H1) : Math.max(1, list.length);
  return Array.from({ length: Math.max(1, Math.ceil(list.length / per)) }, (_,k) => {
    const part = list.slice(k*per, (k+1)*per), c = document.createElement('canvas');
    const H = pageH || 2*M + 70 + part.length * H1;
    c.width = W*S; c.height = H*S;
    const g = c.getContext('2d');
    g.scale(S,S); g.fillStyle = '#fff'; g.fillRect(0,0,W,H); g.textBaseline = 'middle';
    g.fillStyle = '#000'; g.font = '700 18px Arial, sans-serif'; g.fillText(title, M, M+10, W - 2*M);
    const line = (cells, y, bold) => {
      g.font = `${bold ? '700' : '400'} 13px Arial, sans-serif`; g.fillStyle = '#000';
      cells.forEach((t,i) => g.fillText(t, x[i], y + H1/2, (x[i+1] || W - M) - x[i] - 8));
      g.fillStyle = '#D4D4D4'; g.fillRect(M, y + H1, W - 2*M, 1);
    };
    line(['Talaba','To‘g‘ri','Foiz','Baho','Sana'], M+36, true);
    part.forEach((r,i) => {
      const s = graded(r);
      line([String(r.studentName || ''), `${s.score} / ${s.total}`, `${s.pct}%`, String(s.baho), when(r.at)], M+36 + (i+1)*H1);
    });
    return c;
  });
}
function savePng(canvas, name){
  canvas.toBlob(blob => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name + '.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}
function savePdf(pages, name, b){
  if(!window.jspdf){ b.textContent = 'PDF yuklanmadi: sahifani yangilang'; return; }
  const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  pages.forEach((c,i) => {
    if(i) pdf.addPage();
    pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
  });
  pdf.save(name + '.pdf');
}
function adminOne(docRef, r, topic){
  const items = r.items || BASE.items, data = { ...r, title: r.title || topic.title };
  box.innerHTML = `<div class="gt-head gt-back"><h2>${esc(r.studentName)}</h2><div class="gt-info-score">${summary(graded(r))}</div></div><div class="gt-compact">${sheet(items)}</div>`;
  mark(r.answers || [], items);
  const head = box.firstChild;
  head.prepend(btn('← Orqaga', () => results(topic)));
  head.append(btn('PDF yuklash', b => savePdf(drawResult(data, items, 1123), fileName(data), b)),
    btn('Rasm yuklash', () => savePng(drawResult(data, items)[0], fileName(data))),
    confirmBtn('O‘chirish', async () => { await docRef.delete(); await db.collection('grammarState').doc(r.topic + '__' + r.studentId).delete(); results(topic); }));
  window.scrollTo(0,0);
}

/* ---------- Yangi topshiriqlar belgisi va grammar pointlar (admin) ---------- */
const SINCE = new Date(2026, 11, 25).getTime(); // shu sanadan boshlab point va qizil belgi hisoblanadi
let subs = [], seen = {}, liveTopics = [], sortBy = 'new';
const who = {}; // uid -> { code, gid }
const info = uid => who[uid] || (who[uid] = (async () => {
  const code = (await db.collection('students').doc(uid).get()).data()?.oquvProgressCode || '';
  const gid = code ? (await db.collection('oquv_progress').doc(code).get()).data()?.groupId || '' : '';
  return { code, gid };
})().catch(e => { delete who[uid]; throw e; }));
const atMs = r => r.at?.toMillis ? r.at.toMillis() : 0;
const seenKey = r => r.topic + '__' + r.studentId;
const isNew = r => atMs(r) > Math.max(SINCE, seen[seenKey(r)] || 0);
const pointsFor = p => p >= 99 ? 10 : p >= 80 ? 8 : p >= 60 ? 5 : p >= 40 ? 2 : 0;
const belongs = (r, id) => r.studentId === id || r.gid === id;
function paint(){
  const fresh = subs.filter(isNew).map(r => ({ r, t: liveTopics.find(t => t.id === r.topic) })).filter(x => x.t);
  const mine = (x, id) => belongs(x.r, id) && [...(x.t.groups || []), ...(x.t.students || [])].includes(id);
  nav.classList.toggle('gt-new', fresh.some(x => [...(x.t.groups || []), ...(x.t.students || [])].some(id => belongs(x.r, id))));
  box.querySelectorAll('[data-owner]').forEach(el => el.classList.toggle('gt-new', fresh.some(x => mine(x, el.dataset.owner))));
  box.querySelectorAll('[data-folder]').forEach(el => el.classList.toggle('gt-new', !!owner && fresh.some(x => el.dataset.folder.split(' ').includes(x.t.id) && mine(x, owner.id))));
  box.querySelectorAll('[data-topic]').forEach(el => el.classList.toggle('gt-new', !!owner && fresh.some(x => x.t.id === el.dataset.topic && mine(x, owner.id))));
}
// Point bonus ichida saqlanadi: mashq o'chirilsa ham qoladi. Faqat guruh talabalari uchun.
async function award(r){
  const at = atMs(r), mark_ = 'gt-pt-' + r.id;
  if(at < SINCE) return;
  try{ if(localStorage.getItem(mark_)) return; }catch(e){}
  const t = (await db.collection('grammarTopics').doc(r.topic).get()).data() || {};
  const { code, gid } = await info(r.studentId);
  const individualOnly = (t.students || []).includes(r.studentId) && !(t.groups || []).includes(gid);
  const g = graded(r), points = pointsFor(g.pct);
  if(code && gid && !individualOnly && points){
    const ref = db.collection('oquv_progress').doc(code).collection('bonus').doc('gr_' + r.topic + '_' + r.studentId);
    const old = await ref.get(), d = new Date(at);
    if(!old.exists || old.data().points < points) await ref.set({ points, source: 'grammar',
      date: `${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`, reason: `Grammar Task: ${r.title || t.title || ''} (${g.pct}%)` });
  }
  try{ localStorage.setItem(mark_, '1'); }catch(e){}
}
function watch(){
  let stops = [];
  firebase.auth().onAuthStateChanged(user => {
    stops.forEach(f => f()); stops = []; subs = [];
    if(!user) return;
    const no = () => {};
    stops = [
      db.collection('grammarTopics').onSnapshot(s => { liveTopics = s.docs.map(d => ({ ...d.data(), id: d.id })).filter(t => !t.deleted); paint(); }, no),
      hiddenRef().onSnapshot(s => { seen = s.data()?.seen || {}; paint(); }, no),
      db.collection('grammarSubs').onSnapshot(async s => {
        const list = s.docs.map(d => ({ ...d.data(), id: d.id }));
        await Promise.all(list.map(async r => {
          try{ r.gid = (await info(r.studentId)).gid; await award(r); }catch(e){ console.warn('Grammar point:', e); }
        }));
        subs = list; paint();
      }, no)
    ];
  });
}
const SORTS = [['new','Eng so‘nggi qo‘shilgan'],['old','Eng oldin qo‘shilgan'],['solved','Eng so‘nggi yechilgan'],['best','Eng yaxshi yechilgan'],['worst','Eng yomon yechilgan']];
// o'rtacha natija: har talabaning eng yaxshi urinishi olinadi; hech kim yechmagan bo'lsa null
function average(t){
  const best = {};
  subs.filter(r => r.topic === t.id && belongs(r, owner.id)).forEach(r => { best[r.studentId] = Math.max(best[r.studentId] || 0, graded(r).pct); });
  const v = Object.values(best);
  return v.length ? v.reduce((a,b) => a + b, 0) / v.length : null;
}
// ko'k belgi: hamma topshirgan; jigarrang: hali yechyapti
async function progress(mine){
  const [roster, paused] = await Promise.all([
    owner.kind === 'groups' ? db.collection('oquv_progress').where('groupId','==',owner.id).get()
      .then(s => s.docs.filter(d => d.data().status !== 'left').map(d => d.id)) : [owner.id],
    db.collection('grammarState').where('status','==','paused').get().then(s => s.docs.map(d => d.data()))
  ]);
  const idOf = async uid => owner.kind === 'groups' ? (await info(uid)).code : uid;
  const out = {};
  await Promise.all(mine.map(async t => {
    const done = new Set(await Promise.all(subs.filter(r => r.topic === t.id).map(r => idOf(r.studentId))));
    const n = roster.filter(id => done.has(id)).length;
    const busy = await Promise.all(paused.filter(x => x.topic === t.id && (x.answers || []).some(Boolean)).map(x => idOf(x.studentId)));
    out[t.id] = roster.length && n === roster.length ? 'done' : n || busy.some(id => roster.includes(id)) ? 'half' : '';
  }));
  return out;
}

/* ---------- Menyu ---------- */
const original = window.switchView;
if(isAdmin){
  document.head.insertAdjacentHTML('beforeend', `<style>.gt-new{position:relative}.gt-new::after{content:'';position:absolute;top:4px;right:4px;width:10px;height:10px;border-radius:50%;background:#ef4444}
.gt-mark{flex:none!important;width:18px;height:18px;border-radius:50%;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;color:#fff;font:800 12px/1 sans-serif}.gt-mark.done{background:#2563eb}.gt-mark.half{background:#8b5a2b}.gt-date{font-size:12px;opacity:.7;white-space:nowrap}
#view-grammar-task select.gt-btn{background:transparent;color:inherit}#view-grammar-task select.gt-btn option{color:#111;background:#fff}</style>`);
  watch();
  window.switchView = function(view){
    original(view);
    box.hidden = view !== 'grammar-task';
    nav.classList.toggle('active', view === 'grammar-task');
  };
} else {
  VIEWS.push('grammar-task');
  STUDENT_VIEW_NAV_MAP['grammar-task'] = navId;
  // pauzadagi mashq eslatmasi: saytga har kirganda (yoki ilovaga qaytganda) chiqadi
  let paused = null, asked = '', remindEl = null, started = null;
  const offered = new Set(); // shu kirishda taklif qilingan mashqlar
  const loadPaused = () => Promise.all(['grammarState','grammarSubs'].map(c => db.collection(c).where('studentId','==',currentUid).get()))
    .then(([r, s]) => {
      const states = r.docs.map(d => d.data());
      started = new Set([...states, ...s.docs.map(d => d.data())].map(x => x.topic));
      paused = states.filter(x => x.status === 'paused' && (x.answers || []).some(Boolean)).sort((a,b) => (b.savedAt || 0) - (a.savedAt || 0));
      remind();
    })
    .catch(() => { asked = ''; });
  function popup(title, text, yes, run){
    const m = document.createElement('div'); m.className = 'gt-remind';
    m.setAttribute('role','dialog'); m.setAttribute('aria-modal','true');
    m.innerHTML = `<div><h3>${title}</h3><p>${text}</p></div>`;
    const close = () => { m.remove(); remindEl = null; };
    m.firstChild.append(
      btn(yes, () => {
        close(); switchView('grammar-task');
        if(typeof setActiveNav === 'function') setActiveNav(navId);
        run();
      }, true),
      btn('Keyinroq', close));
    remindEl = m; document.body.append(m);
  }
  // yangi biriktirilgan: hali boshlanmagan, muddati o'tmagan mashq
  function offerNew(){
    const key = t => t.id + ':' + addedAt(t);
    const fresh = myTopics().filter(t => !started.has(t.id) && !live.some(x => x.topic === t.id) && !offered.has(key(t)) && !expired(t));
    if(!fresh.length) return;
    fresh.forEach(t => offered.add(key(t)));
    const t = fresh[0], dl = deadlineOf(t);
    popup('Sizga yangi Grammar Task biriktirildi', `“${esc(t.title)}” (${keys(t.items).length} ta mashq)${fresh.length > 1 ? ` va yana ${fresh.length - 1} ta mavzu` : ''}.${dl ? ` Muddat: ${dateText(dl)}.` : ''} Hozir bajarasizmi?`,
      'Ha, bajaraman', () => fresh.length > 1 ? studentHome() : exercise(t));
  }
  function remind(){
    if(!started || remindEl || !box.hidden) return;
    const st = (paused || []).find(x => myTopics().some(t => t.id === x.topic && !expired(t)));
    if(!st) return offerNew();
    const topic = myTopics().find(t => t.id === st.topic);
    paused = null;
    popup('Grammar Task pauzada', `Siz “${esc(topic.title)}” mashqini pauza qilgansiz (${st.answers.filter(Boolean).length} / ${keys(topic.items).length} bajarilgan).${deadlineOf(topic) ? ` Muddat: ${dateText(deadlineOf(topic))}.` : ''} Yechasizmi?`,
      'Ha, davom etaman', () => exercise(topic, st));
  }
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState === 'visible' && asked && box.hidden && !remindEl) loadPaused();
  });
  // bosh sahifada pauzadagi mashqlar: Orqaga bilan chiqqanda ham ko'rinib turadi
  let live = [], liveFor = '', stopLive = null, drawn = '';
  const homeBox = document.createElement('div'); homeBox.className = 'gt-homecards';
  function homeCards(){
    const uid = typeof currentUid !== 'undefined' && currentUid || '';
    if(uid !== liveFor){
      if(stopLive) stopLive();
      liveFor = uid; live = []; stopLive = null;
      if(uid) stopLive = db.collection('grammarState').where('studentId','==',uid).onSnapshot(
        r => { live = r.docs.map(d => d.data()); homeCards(); }, () => {});
    }
    const home = document.getElementById('view-home');
    if(!home) return;
    if(homeBox.parentNode !== home) home.prepend(homeBox);
    const list = live.filter(x => x.status === 'paused' && (x.answers || []).some(Boolean))
      .map(st => ({ st, t: myTopics().find(t => t.id === st.topic) })).filter(x => x.t && !expired(x.t));
    const sign = JSON.stringify(list.map(x => [x.t.id, x.t.title, x.st.savedAt, deadlineOf(x.t)]));
    if(sign === drawn) return;
    drawn = sign; homeBox.innerHTML = '';
    list.forEach(({ st, t }) => {
      const card = document.createElement('div'); card.className = 'gt-homecard';
      card.innerHTML = `<div><b>${esc(t.title)}</b><small>⏸ Pauzada: ${st.answers.filter(Boolean).length} / ${keys(t.items).length}. Tugatishni unutmang.</small><small>${leftTag(t)}</small></div>`;
      card.append(btn('Davom ettirish', () => {
        switchView('grammar-task');
        if(typeof setActiveNav === 'function') setActiveNav(navId);
        exercise(t, st);
      }, true));
      homeBox.append(card);
    });
  }
  // menyu doim ko'rinadi
  const sync = () => {
    if(typeof currentUid !== 'undefined' && currentUid){
      if(!subscribed){
        subscribed = true;
        db.collection('grammarTopics').onSnapshot(
          snap => { allTopics = snap.docs.map(d => ({ ...d.data(), id: d.id })); sync(); },
          () => setTimeout(() => { subscribed = false; }, 30000));
      }
      const code = state.student?.oquvProgressCode || '';
      if(code !== lastCode){
        lastCode = code; groupId = '';
        if(code) db.collection('oquv_progress').doc(code).get()
          .then(d => { groupId = (d.exists && d.data().groupId) || ''; sync(); })
          .catch(() => { lastCode = null; });
      }
    }
    if(typeof currentUid !== 'undefined' && currentUid && asked !== currentUid){
      asked = currentUid; started = null; offered.clear(); if(remindEl){ remindEl.remove(); remindEl = null; } loadPaused();
    }
    remind(); // mavzular kechroq yuklansa ham chiqadi
    homeCards();
    if(remindEl && (typeof currentUid === 'undefined' || !currentUid)){ remindEl.remove(); remindEl = null; asked = ''; }
    if(nav.style.display) nav.style.display = '';
  };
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
