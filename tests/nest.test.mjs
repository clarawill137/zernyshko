// Гнездо без таверны: животик, фото, приданое, тотализатор, письма, колыбельные, ночи, имена, заметка модели.
import assert from 'node:assert/strict';

const ctx = { chat: [], chatMetadata: {}, extensionSettings: {}, name1: 'Хеди', saveMetadataDebounced() {}, saveSettingsDebounced() {} };
globalThis.SillyTavern = { getContext: () => ctx };
let date = '20.07.2025', time = '23:30';
const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();
let reply = {}, drawn = [], asked = [];
const A = {
    esc: (v) => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])),
    sec: (t, r = '') => `<h4>${t}${r ? ` · ${r}` : ''}</h4>`, icon: (n) => `<i class="ic-${n}"></i>`, fitAttr: () => '',
    worldState: () => ({ timestamp: { story_date: date, story_time: time }, scene: { location: 'квартира', characters_present: ['Баки'] } }),
    parseDate: (s) => { const m = String(s).match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; },
    canonName: (n) => String(n || '').trim(), sameName: (a, b) => norm(a) === norm(b), shortName: (n) => String(n).split(' ')[0],
    groupMembers: () => ['Баки', 'Тони Старк'], settings: () => ({}), saveSettings() {},
    askFillJson: async (msgs, tokens, o) => { asked.push({ msgs, o }); return JSON.parse(JSON.stringify(reply)); },
    askModel: async () => '{}', extractJson: (t) => JSON.parse(t),
    drawPicture: async (prompt, o) => { drawn.push({ prompt, o }); return `/user/images/${o.prefix}_${drawn.length}.jpg`; },
    refData: async () => 'data:ref', avatarUrl: () => '', style: () => 'масло, полуреализм', toast() {}, updatePrompt() {}, render() {},
    hand: (who) => (/баки/i.test(who) ? ['prop', 'пропись 40-х', 'marck', 0] : ['chicken', 'курица лапой', 'bad', 3]),
};
const E = await import('../engine.js');
E.setApi(A);
const N = await import('../nest.js');
const U = await import('../ui.js');

// малыш по лору: срок — около 28 недель
const k = E.newKid({ mother: 'Хеди', father: 'Баки', conception: new Date(2025, 0, 16).getTime(), lore: true });
const tm = E.term(k);
assert.ok(tm.ow >= 27 && tm.ow <= 29, `срок ${tm.ow}`);

// 1. животик: толчок, разговор, музыка, икота по дню
const r = N.kick(k);
assert.ok(r.ok && r.t.length > 5);
assert.equal(N.nest(k).belly.kicks, 1);
const t0 = k.preg.talk['Баки'] || 0;
for (let i = 0; i < 5; i++) N.talkTo(k, 'Баки');
assert.equal(k.preg.talk['Баки'], t0 + 5);
assert.match(N.talkTo(k, 'Баки'), /Баки/);
assert.ok(N.music(k, 'swing').length > 5);
// рано — толчков нет
const early = E.newKid({ mother: 'Хеди', father: 'Баки', conception: new Date(2025, 4, 20).getTime() });
assert.equal(N.kick(early).ok, false, 'на 10 неделе толчков не почувствовать');

// 2. фото недели: живот по сроку, Баки рядом, лица — рефами
await N.drawPhoto(k, { withDad: true });
const ph = N.nest(k).photos[0];
assert.equal(ph.key, `w${tm.ow}`);
assert.match(drawn.at(-1).prompt, /big round pregnant belly|clear round baby bump/);
assert.deepEqual(drawn.at(-1).o.who, ['Хеди', 'Баки']);
N.addPhoto(k, '/img/own.jpg');
assert.equal(N.nest(k).photos.length, 1, 'своё фото той же недели заменяет');

// 3. приданое: подобрать, купить (со счёта «за дом»), в Детскую Дома
let paid = null, domAdded = null, domImg = null;
globalThis.LifeMoney = { ready: () => true, fmt: (n) => `$${n}`, defaultPayer: (src) => (src === 'dom' ? 'acc-home' : 'acc-x'), pay: async (o) => { paid = o; return { ok: true, name: 'Баки · карта' }; } };
globalThis.Dom = { add: (kind, x) => { domAdded = { kind, x }; return 'd1'; }, setImg: (id, img) => { domImg = { id, img }; }, names: () => [{ id: 'n1', name: 'Уинни', meaning: 'в честь бабушки', votes: { 'Баки': 'love' } }], addName() {}, vote() {} };
reply = { opts: [{ name: 'Britax Römer', price: '420', why: 'лучшие краш-тесты', scene: 'Баки читал краш-тесты до трёх ночи', pic: 'a grey infant car seat' }, { name: 'Maxi-Cosi', price: 300, why: 'лёгкое' }] };
const opts = await N.gearOpts(k, 'carseat');
assert.equal(opts.length, 2); assert.equal(opts[0].price, 420);
const p1 = await N.gearBuy(k, 'carseat', opts[0]);
assert.equal(paid.acc, 'acc-home'); assert.equal(paid.amount, 420); assert.equal(paid.category, 'малыш');
assert.match(p1, /\$420 · Баки · карта/);
assert.equal(N.nest(k).gear.carseat.st, 'have');
assert.equal(domAdded.kind, 'nursery'); assert.equal(domAdded.x.spot, 'floor');
await new Promise(r2 => setTimeout(r2, 10));
assert.equal(domImg?.id, 'd1', 'картинка вещи — и в Дом');
await N.gearBuy(k, 'mobile', { name: 'Мобиль со звёздами', price: 60 }, { gift: 'Тони Старк' });
assert.equal(N.nest(k).gear.mobile.st, 'gift');
assert.deepEqual(N.gearStats(k), { done: 2, all: 29 });

// 4. тотализатор: команда ставит, после родов — итоги
reply = { bets: [{ who: 'Тони Старк', what: 'date', bet: '01.10.2025', stake: '1000', why: 'в день запуска Марка' }, { who: 'Наташа', what: 'date', bet: '12.10.2025', stake: 100 }, { who: 'Сэм', what: 'weight', bet: '3,2 кг', stake: 50 }, { who: 'Пеппер', what: 'weight', bet: '3600', stake: 50 }, { who: 'Рамлоу', what: 'nonsense', bet: 'x' }] };
assert.equal(await N.poolGen(k), 4, 'чужая тема отброшена');
assert.ok(N.poolAdd(k, { who: 'Баки', what: 'eyes', bet: 'голубые', stake: 10 }));
assert.equal(N.poolAdd(k, { who: '', what: 'eyes', bet: 'x' }), false);

// 5. письма: ИИ его голосом и своё; почерк — из Life
reply = { text: 'Малышка. Пишу это, пока ты пинаешь маму изнутри.\nБ.' };
const L = await N.letterGen(k, 'Баки');
assert.ok(L && /Малышка/.test(L.text));
assert.ok(N.letterAdd(k, 'Хеди', 'Привет из прошлого!'));
assert.equal(N.nest(k).letters.length, 2);
N.nui.who[`letter:${k.id}`] = L.id;
N.nui.sub[k.id] = 'letters';
assert.match(N.nestTab(k, U.ic), /lf-hand lf-hand-marck/, 'письмо Баки — прописью 40-х');

// 6. колыбельные: животу — это голос
const tb = k.preg.talk['Тони Старк'] || 0;
assert.match(N.sing(k, 'Тони Старк', 'brahms'), /Тони/);
assert.equal(k.preg.talk['Тони Старк'], tb + 1);
reply = { name: 'Сливы из Ваканды', text: 'Спи, малышка, сливы зреют,\nв Бруклине огни.' };
const own = await N.songGen(k, 'Баки');
assert.equal(own.name, 'Сливы из Ваканды');

// 7. в сцену — разово, уходит после ответа
ctx.chat = new Array(10).fill({});
N.shot(k, 'Баки говорит с животом — она отвечает толчком.');
assert.match(N.nestNote('normal'), /Сейчас в сцене \(Зёрнышко\): Баки говорит/);
N.spend(10);
assert.doesNotMatch(N.nestNote('normal'), /Сейчас в сцене/);

// 8. роды → итоги тотализатора, ночи, имена
date = '05.10.2025'; time = '04:10';
E.birth(k, { at: new Date(2025, 9, 5, 4, 10).getTime() });
assert.equal(k.stage, 'baby');
const settled = N.poolSettle(k);
assert.ok(settled >= 2);
const pool = N.nest(k).pool;
assert.equal(pool.find(b => b.who === 'Тони Старк').won, true, '1 октября ближе к 5-му, чем 12-е');
assert.equal(pool.find(b => b.who === 'Наташа').won, false);
const wSam = Math.abs(3200 - k.birth.weight), wPep = Math.abs(3600 - k.birth.weight);
assert.equal(pool.find(b => b.who === 'Сэм').won, wSam <= wPep);
const eyesNow = String(k.genes.eyes.v);
assert.equal(pool.find(b => b.who === 'Баки').won, N.colorOf(eyesNow) === 'blue', `глаза ${eyesNow}`);
assert.equal(N.colorOf('серо-голубые'), 'blue'); assert.equal(N.colorOf('карие'), 'brown'); assert.equal(N.colorOf('тёмно-каштановые'), 'chestnut');
// ночи
const night = N.night(k);
assert.ok(night.list.length >= 3 && night.list.length <= 4, 'новорождённая будит 3–4 раза');
assert.ok(Object.values(N.nest(k).debt).some(h => h > 0));
N.nest(k).shift = 'dad';
const n2 = N.night(k);
assert.ok(n2.list.every(x => x.who[0] === 'Баки'));
assert.match(N.nestNote('normal'), /Ночи с малышкой/);
// колыбельная малышу — шанс уснуть, привязанность растёт
const a0 = k.attach['Баки'] || 0;
N.sing(k, 'Баки', 'nani');
assert.equal(k.attach['Баки'], Math.min(100, a0 + 1));
// имена — доска Дома, выбор — имя малышки
assert.equal(N.namesList(k)[0].name, 'Уинни');
N.nameChoose(k, 'Уинни');
assert.equal(k.name, 'Уинни');

// 9. все вкладки Гнезда рисуются
for (const sub of ['nights', 'songs', 'photos', 'gear', 'pool', 'letters', 'names']) { N.nui.sub[k.id] = sub; const h = N.nestTab(k, U.ic); assert.ok(h.includes('zr-nest') && h.length > 200, sub); }
N.nui.sub[early.id] = 'belly';
assert.match(N.nestTab(early, U.ic), /zr-belly/);
U._zui.tab[k.id] = 'nest';
assert.match(U.renderKid(k.id), /Гнездо/);
assert.equal(N._test.dayPart(4), 'ночь'); assert.equal(N._test.parseBetDate('1.10.2025'), new Date(2025, 9, 1).getTime());
console.log('гнездо: все проверки прошли');
