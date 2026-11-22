// ✦ Зёрнышко — Гнездо: уютное вокруг малыша, без драмы. Животик (тап — толчок, кто говорит — малыш отвечает, икота,
// танцы под музыку), фото по неделям и по месяцам с таймлапсом, приданое (подобрать, купить со счёта, подарили),
// тотализатор команды (после родов — кто выиграл), письма «открыть в 18» почерком из Life, колыбельные,
// ночные смены с недосыпом и суперслухом Баки, имена (доска — в Детской Дома).

import * as E from './engine.js';
import { A } from './engine.js';
import { lookEn } from './genes.js';

const esc = (v) => A.esc(v);
const DAY = 864e5;
const R = () => Math.random();
const pick = (a) => a[Math.floor(R() * a.length)];
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cut = (t, n) => { t = String(t ?? ''); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const uid = () => Math.random().toString(36).slice(2, 8);
export const nui = { sub: {}, who: {}, song: {}, last: {}, form: '' };

/** Данные Гнезда у ребёнка. */
export function nest(k) {
    if (!k.nest || typeof k.nest !== 'object') k.nest = {};
    const n = k.nest;
    for (const f of ['photos', 'pool', 'letters', 'songs', 'nights', 'shots', 'names']) if (!Array.isArray(n[f])) n[f] = [];
    for (const f of ['gear', 'belly', 'debt']) if (!n[f] || typeof n[f] !== 'object' || Array.isArray(n[f])) n[f] = {};
    if (!n.shift) n.shift = 'turns';
    return n;
}

/** Кто в семье и рядом: мама, папа, она сама, группа. */
export function people(k) {
    const out = [];
    const add = (x) => { const c = E.canon(x); if (c && !out.some(y => E.same(y, c))) out.push(c); };
    add(k.mother); add(k.father); add(E.userName());
    try { (A.groupMembers?.() || []).forEach(add); } catch { /* */ }
    return out.slice(0, 8);
}
const short = (n) => E.short(n);
/** Женский род: мама — да, папа — нет, остальные — по окончанию имени. */
const femOf = (k, n) => (E.same(n, k?.mother) ? true : E.same(n, k?.father) ? false : /а$|я$/.test(short(n)));

// ───────────── в сцену: разовые строки модели ─────────────

export function shot(k, text) { const n = nest(k); n.shots.push({ t: cut(text, 300), at: (E.ctx().chat?.length || 0) }); if (n.shots.length > 6) n.shots.shift(); E.save(); try { A.updatePrompt?.(); } catch { /* */ } }
/** После ответа модели: строки, которые она уже увидела, уходят. */
export function spend(i) {
    let changed = false;
    for (const k of E.kids()) { const n = k.nest; if (!n?.shots?.length) continue; const before = n.shots.length; n.shots = n.shots.filter(x => x.at > i); if (n.shots.length !== before) changed = true; }
    if (changed) E.save();
}

// ───────────── животик ─────────────

function bellyDay(k) {
    const n = nest(k);
    const day = E.clock().day || '';
    if (n.belly.day !== day) {
        const tm = E.term(k);
        n.belly = { day, kicks: 0, hic: !!tm && tm.ow >= 26 && R() < 0.3, log: [] };
        E.save();
    }
    return n.belly;
}
const KICK = {
    early: ['Пока тихо: она размером с ягоду, толчков не почувствовать. Но она там.'],
    flutter: ['Лёгкая щекотка изнутри — как пузырьки.', 'Будто рыбка махнула хвостом.', 'Что-то шевельнулось — или показалось? Нет, не показалось.'],
    soft: ['Тук! Маленький толчок в ладонь.', 'Толкнулась и затихла — проверяет, кто там.', 'Два мягких тычка — привет.'],
    strong: ['Тук! Прямо в ладонь — ощутимо.', 'Пнула так, что живот дёрнулся под рукой.', 'Перевернулась: по животу прошла волна.', 'Кулачок — или пятка? — упёрся в ладонь и не убирается.'],
    late: ['Пятка под рёбрами — и не уходит.', 'Потягивается: живот ходит буграми.', 'Упёрлась локтем — видно сквозь кофту.', 'Медленно перевернулась — тесно ей уже там.'],
    night: ['Ночная дискотека: толкается без остановки.', 'Пока все спят — у неё зарядка.'],
};
function kickLine(k) {
    const tm = E.term(k);
    const w = tm?.ow || 0;
    const first = k.preg?.first !== false;
    const h = E.clock().hour;
    if (w < (first ? 17 : 15)) return { ok: false, t: pick(KICK.early) };
    if (w < 21) return { ok: true, t: pick(KICK.flutter) };
    const night = Number.isFinite(h) && (h >= 22 || h < 5);
    if (night && R() < 0.5) return { ok: true, t: pick(KICK.night) };
    if (w < 26) return { ok: true, t: pick(KICK.soft) };
    return { ok: true, t: pick(w < 33 ? KICK.strong : KICK.late) };
}
/** Тап по животу: толчок (или ещё рано). */
export function kick(k) {
    const b = bellyDay(k);
    const r = kickLine(k);
    if (r.ok) {
        b.kicks = (b.kicks || 0) + 1;
        let echo = '';
        try { echo = E.powerEcho(k); } catch { /* */ }
        if (echo && R() < 0.15) r.t += ` (${echo})`;
        b.log = [{ t: r.t, at: E.clock().t }, ...(b.log || [])].slice(0, 6);
    }
    E.save();
    return r;
}
/** Кто-то говорит с животом: с ~23 недель она слышит и узнаёт голоса — чем чаще, тем охотнее отвечает. */
export function talkTo(k, who) {
    const tm = E.term(k);
    const w = tm?.ow || 0;
    const key = E.canon(who);
    k.preg.talk = k.preg.talk || {};
    const before = k.preg.talk[key] || 0;
    k.preg.talk[key] = before + 1;
    const top = Object.entries(k.preg.talk).sort((a, b) => b[1] - a[1])[0]?.[0];
    let t;
    if (w < 18) t = `${short(who)} говорит с животом. Она пока не слышит — но ${short(k.mother)} улыбается.`;
    else if (w < 23) t = `${short(who)} говорит с животом — она ещё не разбирает голоса, но под ладонью ${R() < 0.5 ? 'шевельнулось' : 'тихо'}.`;
    else if (E.same(top, key) && before >= 3) t = `Узнала голос ${short(who)} — сразу два толчка в ладонь.`;
    else if (R() < 0.35 + Math.min(0.45, before * 0.08)) t = `${short(who)} говорит — и она отвечает толчком${before >= 2 ? ': узнаёт' : ''}.`;
    else t = `${short(who)} говорит с животом — она затихла и слушает.`;
    E.save();
    return t;
}
const MUSIC = [['swing', 'Свинг 40-х', ['Танцует: толчки в такт, честное слово.', 'Под свинг она оживилась — Баки утверждает, что это гены.']],
    ['rock', 'Рок Тони', ['Брыкается — Тони был бы доволен.', 'Под гитары — серия пинков. Дедушкина внучка.']],
    ['lull', 'Колыбельная', ['Затихла. Будто заснула.', 'Медленно перевернулась и успокоилась.']],
    ['classic', 'Классика', ['Плавно потягивается под скрипки.', 'Слушает — шевелится реже, мягче.']]];
export function music(k, id) {
    const m = MUSIC.find(x => x[0] === id) || MUSIC[0];
    const tm = E.term(k);
    const t = (tm?.ow || 0) < 20 ? 'Музыку она пока не слышит, но маме нравится.' : pick(m[2]);
    const b = bellyDay(k);
    b.log = [{ t: `♪ ${m[1]}: ${t}`, at: E.clock().t }, ...(b.log || [])].slice(0, 6);
    E.save();
    return t;
}

function bellySvg(k) {
    const tm = E.term(k);
    const w = clamp(tm?.ow || 4, 4, 41);
    const s = 0.55 + (w / 41) * 0.45;
    const baby = 10 + (w / 41) * 46;
    return `<svg viewBox="0 0 220 200" class="zr-belly-svg" aria-hidden="true">
        <defs><radialGradient id="zrSkin" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffe2d4"/><stop offset=".7" stop-color="#f4bfa9"/><stop offset="1" stop-color="#e29f88"/></radialGradient>
        <radialGradient id="zrGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
        <g transform="translate(110 102) scale(${s.toFixed(3)})">
            <ellipse cx="0" cy="0" rx="92" ry="86" fill="url(#zrSkin)"/>
            <ellipse cx="-28" cy="-34" rx="30" ry="16" fill="#fff" opacity=".18"/>
            <circle cx="6" cy="10" r="${(baby * 1.5).toFixed(1)}" fill="url(#zrGlow)" class="zr-belly-glow"/>
            <g transform="translate(6 10) scale(${(baby / 40).toFixed(3)})" fill="#e9967f" opacity=".55">
                <circle cx="-8" cy="-14" r="13"/><path d="M-20 -2 C-26 22 4 34 18 18 C28 6 16 -10 2 -6 C-6 -4 -12 -6 -20 -2Z"/>
            </g>
            <circle cx="0" cy="42" r="3.2" fill="#d8826c" opacity=".55"/>
        </g></svg>`;
}

// ───────────── фото по неделям / месяцам ─────────────

function bellyEn(w) {
    if (w <= 12) return 'still-flat belly';
    if (w <= 16) return 'barely visible tiny bump';
    if (w <= 20) return 'small round bump';
    if (w <= 27) return 'clear round baby bump';
    if (w <= 33) return 'big round pregnant belly';
    return 'very big, low pregnant belly';
}
export async function drawPhoto(k, { withDad = true } = {}) {
    if (!A.drawPicture) throw new Error('Рисую через Life и Гардероб, а их нет');
    const n = nest(k);
    const c = E.clock();
    const style = A.style?.() || '';
    let prompt, label, key, who = [];
    if (k.stage === 'preg') {
        const tm = E.term(k, c.t);
        const w = tm?.ow || 0;
        key = `w${w}`; label = `${w} нед`;
        who = [k.mother, withDad && k.father].filter(Boolean);
        prompt = `A tender pregnancy progress photo, week ${w} of a weekly series: ${short(k.mother)} standing in profile by a tall window in their brick-walled Manhattan apartment, hands resting on her ${bellyEn(w)}, soft morning light${withDad && k.father ? `; ${short(k.father)} stands beside her, his hand on her belly, looking at her, not at the camera` : ''}. The same framing as every week. ${who.map((x, i) => `${short(x)} — the person from reference image ${i + 1} (keep the face exactly).`).join(' ')}\nStyle: ${style}. No text, no letters, no numbers.`;
    } else {
        const ag = E.age(k, c.t);
        const m = Math.max(1, Math.round(ag?.months || 1));
        key = `m${m}`; label = `${m} мес`;
        prompt = `A monthly milestone photo of a baby: ${lookEn(k, m)}, lying on her back on a soft knitted cream blanket, seen from directly above, a small round wooden milestone card with a heart beside her (no readable text), a plush toy and a few flowers around. Gentle daylight, tender and cosy.\nStyle: ${style}. No text, no letters, no numbers.`;
    }
    const refs = [];
    if (k.stage !== 'preg' && k.img) { try { const r = await A.refData(k.img, 768); if (r) refs.push(r); } catch { /* */ } }
    const img = await A.drawPicture(prompt, { aspect: '4:5', prefix: 'zr_week', refs, who: k.stage === 'preg' ? who : [] });
    n.photos = n.photos.filter(x => x.key !== key);
    n.photos.push({ id: uid(), key, label, img, at: c.t, stage: k.stage });
    n.photos.sort((a, b) => sortKey(a.key) - sortKey(b.key));
    E.save();
    return img;
}
const sortKey = (key) => (key[0] === 'w' ? Number(key.slice(1)) : 100 + Number(key.slice(1)));
export function addPhoto(k, img) {
    const n = nest(k);
    const c = E.clock();
    let key, label;
    if (k.stage === 'preg') { const w = E.term(k, c.t)?.ow || 0; key = `w${w}`; label = `${w} нед`; }
    else { const m = Math.max(1, Math.round(E.age(k, c.t)?.months || 1)); key = `m${m}`; label = `${m} мес`; }
    n.photos = n.photos.filter(x => x.key !== key);
    n.photos.push({ id: uid(), key, label, img, at: c.t, own: true, stage: k.stage });
    n.photos.sort((a, b) => sortKey(a.key) - sortKey(b.key));
    E.save();
}
export function timelapse(k) {
    const list = nest(k).photos.filter(x => x.img);
    if (list.length < 2) { A.toast?.('info', 'Для таймлапса нужно хотя бы два фото'); return; }
    A.openSheet('▶ Таймлапс', `<div class="zr-tl"><img src="${esc(list[0].img)}" alt=""><b>${esc(list[0].label)}</b></div>`, (box) => {
        let i = 0;
        const img = box.querySelector('.zr-tl img'), lab = box.querySelector('.zr-tl b');
        const t = setInterval(() => {
            if (!img?.isConnected) { clearInterval(t); return; }
            i = (i + 1) % list.length;
            img.src = list[i].img; lab.textContent = list[i].label;
        }, 800);
    });
}

// ───────────── приданое ─────────────

export const GEAR = [
    ['walk', 'Прогулка', [['stroller', 'Коляска'], ['carseat', 'Автокресло'], ['sling', 'Слинг'], ['bag', 'Сумка для мамы']]],
    ['sleep', 'Сон', [['crib', 'Кроватка'], ['mattress', 'Матрасик'], ['swaddle', 'Пелёнки-коконы'], ['nightlight', 'Ночник'], ['monitor', 'Радионяня']]],
    ['wear', 'Одежда', [['bodysuit', 'Боди'], ['romper', 'Комбинезоны'], ['hats', 'Шапочки'], ['socks', 'Носочки и царапки'], ['snowsuit', 'Зимний комбинезон']]],
    ['bath', 'Купание', [['tub', 'Ванночка'], ['towel', 'Полотенце с уголком'], ['bathkit', 'Шампунь и крем']]],
    ['feed', 'Кормление', [['bottles', 'Бутылочки'], ['steril', 'Стерилизатор'], ['bibs', 'Слюнявчики'], ['pump', 'Молокоотсос']]],
    ['care', 'Уход', [['diapers', 'Подгузники'], ['changing', 'Пеленальный столик'], ['firstaid', 'Аптечка малыша'], ['thermo', 'Термометр']]],
    ['joy', 'Радости', [['mobile', 'Мобиль'], ['rattle', 'Погремушки'], ['plush', 'Первая игрушка'], ['books', 'Книжки-картонки']]],
];
export const gearName = (id) => { for (const [, , list] of GEAR) { const x = list.find(y => y[0] === id); if (x) return x[1]; } return id; };
export function gearStats(k) {
    const g = nest(k).gear;
    const all = GEAR.flatMap(x => x[2].map(y => y[0]));
    const done = all.filter(id => g[id]?.st === 'have' || g[id]?.st === 'gift').length;
    return { done, all: all.length };
}
const GEAR_SYS = `Ты — подруга-шопоголик в ролевой истории God Complex (AU по Marvel): Хеди Барлоу (гений, дочь Тони Старка) и Баки Барнс ждут дочку. Подбираешь вещь для приданого.
Дай 3 варианта под эпоху истории: настоящие модели/бренды (в 40-х — то, что было тогда), цена в долларах числом, коротко «почему», и смешная или тёплая сцена — кто как выбирал (Баки дотошный: читает краш-тесты до трёх ночи, проверяет крепления; Хеди хочет «улучшить»; Тони шлёт самое дорогое). Без драмы.
Только JSON: {"opts":[{"name":"","price":0,"why":"","scene":"","pic":"English, how the item looks (for a product photo)"}]}`;
async function askJ(sys, user, tokens, what, who = []) {
    const msgs = [{ role: 'system', content: sys }, { role: 'user', content: user }];
    if (A.askFillJson) return A.askFillJson(msgs, tokens, { what }, { who });
    return A.extractJson(await A.askModel(msgs, tokens));
}
export async function gearOpts(k, id) {
    const c0 = E.clock();
    const y = c0.t ? new Date(c0.t).getFullYear() : new Date().getFullYear();
    const j = await askJ(GEAR_SYS, `Вещь: ${gearName(id)}. Год истории: ${y}. Малыш: ${E.sexWord(k)}.`, 1400, 'приданое: варианты', [k.mother, k.father].filter(Boolean));
    const opts = (Array.isArray(j?.opts) ? j.opts : []).slice(0, 3).map(o => ({ name: cut(o.name, 80), price: Math.max(0, Math.round(num(String(o.price).replace(/[^\d.]/g, ''), 0))), why: cut(o.why, 200), scene: cut(o.scene, 240), pic: cut(o.pic, 300) })).filter(o => o.name);
    if (!opts.length) throw new Error('модель не предложила вариантов');
    const g = nest(k).gear;
    g[id] = { ...(g[id] || {}), st: g[id]?.st || 'need', opts };
    E.save();
    return opts;
}
let bankMod = null;
async function phoneBank() {
    if (bankMod !== null) return bankMod;
    try { const b = await import('/scripts/extensions/third-party/Phone-ST/bank.js'); bankMod = typeof b.getBank === 'function' ? b : false; } catch { bankMod = false; }
    return bankMod;
}
const LM = () => { try { return globalThis.LifeMoney?.ready?.() ? globalThis.LifeMoney : null; } catch { return null; } };
export const fmtMoney = (n) => { try { const lm = LM(); if (lm) return lm.fmt(n); } catch { /* */ } return `$${Math.round(n).toLocaleString('ru-RU')}`; };
async function pay(amount, label) {
    const lm = LM();
    if (lm && amount > 0) { const r = await lm.pay({ acc: lm.defaultPayer('dom'), amount, label: cut(label, 80), category: 'малыш', src: 'zr' }); return r.ok ? { ok: true, name: r.name } : { ok: false, why: r.why || 'не вышло' }; }
    const b = await phoneBank();
    if (!b || !(amount > 0)) return { ok: false, why: '' };
    try { b.addTransaction({ amount: -amount, label: cut(label, 60), category: 'малыш' }); return { ok: true }; } catch (e) { return { ok: false, why: String(e?.message || e) }; }
}
/** Купить вариант: списать со счёта, нарисовать, поставить в Детскую Дома. */
export async function gearBuy(k, id, opt, { gift = '' } = {}) {
    const g = nest(k).gear;
    let paid = '';
    if (!gift && opt.price > 0) {
        const r = await pay(opt.price, `Приданое: ${opt.name}`);
        if (!r.ok && r.why) throw new Error(r.why);
        paid = r.ok ? `−${fmtMoney(opt.price)}${r.name ? ` · ${r.name}` : ''}` : '';
    }
    const it = { st: gift ? 'gift' : 'have', name: opt.name, price: opt.price || 0, why: opt.why || '', scene: opt.scene || '', who: gift || '', at: E.clock().t, pic: opt.pic || '' };
    g[id] = { ...(g[id] || {}), ...it, opts: g[id]?.opts || [] };
    E.save();
    let domId = '';
    try { if (globalThis.Dom?.add) domId = globalThis.Dom.add('nursery', { name: opt.name, desc: `${gearName(id)}${gift ? ` — подарок: ${short(gift)}` : ''}`, pic: opt.pic || '', price: opt.price || 0, room: 'nursery', spot: ['stroller', 'carseat', 'tub', 'changing'].includes(id) ? 'floor' : 'shelf' }); } catch (e) { console.warn('[Зёрнышко] в Дом', e); }
    if (A.drawPicture && (opt.pic || opt.name)) {
        A.drawPicture(`${opt.pic || opt.name}. A single baby product, centred, soft warm light on a plain cream background, product photo. Style: ${A.style?.() || ''}. No text, no logos.`, { aspect: '1:1', prefix: 'zr_gear' })
            .then(img => { g[id].img = img; E.save(); try { if (domId) globalThis.Dom?.setImg?.(domId, img); } catch { /* */ } A.render?.(); }).catch(e => console.warn('[Зёрнышко] картинка вещи', e));
    }
    return paid;
}

// ───────────── тотализатор ─────────────

export const BETS = [['date', 'Дата родов'], ['weight', 'Вес'], ['height', 'Рост'], ['eyes', 'Цвет глаз'], ['hair', 'Волосы'], ['time', 'Время суток'], ['looks', 'На кого похожа'], ['word', 'Первое слово']];
const POOL_SYS = `Ты ведёшь тотализатор команды в ролевой истории God Complex (AU по Marvel): Хеди Барлоу (дочь Тони Старка, гений) и Баки Барнс ждут дочку. Команда — Мстители и сотрудники А.И.М. из истории — делает ставки.
Сделай 6–8 ставок от разных людей ИЗ ИСТОРИИ (бери тех, кто в ней есть), каждый — в своём характере. Тони ставит больше всех и спорит. Темы: date (дата родов, ДД.ММ.ГГГГ), weight (вес в граммах), height (рост в см), eyes, hair, time (утро|день|вечер|ночь), looks (на кого похожа), word (первое слово).
Только JSON: {"bets":[{"who":"","what":"date|weight|height|eyes|hair|time|looks|word","bet":"","stake":100,"why":"одна смешная фраза в его духе"}]}`;
export async function poolGen(k) {
    const tm = E.term(k);
    const due = tm?.due ? E.fmtDate(tm.due, true) : '';
    const j = await askJ(POOL_SYS, `Срок сейчас: ${tm ? E.termLabel(tm) : '—'}. ПДР: ${due || 'неизвестна'}. Уже ставили: ${nest(k).pool.map(b => `${short(b.who)} — ${b.what}`).join(', ') || 'никто'}.`, 1800, 'тотализатор', [k.mother, k.father].filter(Boolean));
    const list = (Array.isArray(j?.bets) ? j.bets : []).filter(b => b?.who && BETS.some(x => x[0] === b.what) && b.bet).slice(0, 8);
    if (!list.length) throw new Error('модель не прислала ставок');
    for (const b of list) nest(k).pool.push({ id: uid(), who: E.canon(String(b.who)), what: b.what, bet: cut(String(b.bet), 60), stake: Math.max(1, Math.round(num(String(b.stake).replace(/[^\d.]/g, ''), 50))), why: cut(b.why, 160) });
    E.save();
    return list.length;
}
export function poolAdd(k, { who, what, bet, stake }) {
    if (!who || !bet || !BETS.some(x => x[0] === what)) return false;
    nest(k).pool.push({ id: uid(), who: E.canon(who), what, bet: cut(bet, 60), stake: Math.max(1, Math.round(num(stake, 20))), why: '' });
    E.save();
    return true;
}
function parseBetDate(s) { const m = String(s).match(/(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?/); if (!m) return null; const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : new Date().getFullYear(); return new Date(y, Number(m[2]) - 1, Number(m[1])).getTime(); }
const firstNum = (s) => { const m = String(s).replace(',', '.').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
/** Основной цвет (для глаз и волос): «серо-голубые» → голубой — по последней части. */
const COLORS = [[/голуб|син/, 'blue'], [/сер/, 'grey'], [/кар|корич/, 'brown'], [/зел/, 'green'], [/орех/, 'hazel'], [/черн/, 'black'], [/рыж/, 'red'], [/каштан/, 'chestnut'], [/рус/, 'ash'], [/светл|блонд|бел/, 'blond'], [/утро|morning/, 'утро'], [/день|днём|днем/, 'день'], [/вечер/, 'вечер'], [/ноч/, 'ночь']];
export function colorOf(t) {
    const s = String(t || '').toLowerCase().replace(/ё/g, 'е').trim();
    if (!s) return '';
    const last = s.split(/[-\s,]+/).filter(Boolean).pop() || s;
    for (const [re, v] of COLORS) if (re.test(last)) return v;
    for (const [re, v] of COLORS) if (re.test(s)) return v;
    return '';
}
const dayPart = (h) => (h < 5 || h >= 22 ? 'ночь' : h < 12 ? 'утро' : h < 17 ? 'день' : 'вечер');
/** Итоги после родов: по каждой теме — ближайшая ставка выигрывает. Внешность и первое слово — руками. */
export function poolSettle(k) {
    if (k.stage === 'preg' || !k.birth) return 0;
    const n = nest(k);
    const truth = {
        date: k.birth.at, weight: k.birth.weight, height: k.birth.length,
        eyes: String(k.genes?.eyes?.v || ''), hair: String(k.genes?.hair?.v || ''), time: dayPart(new Date(k.birth.at).getHours()),
    };
    let settled = 0;
    for (const [what] of BETS) {
        const list = n.pool.filter(b => b.what === what);
        if (!list.length || truth[what] == null || truth[what] === '') continue;
        let score;
        if (what === 'date') score = (b) => { const t = parseBetDate(b.bet); return t == null ? Infinity : Math.abs(t - truth.date); };
        else if (what === 'weight') score = (b) => { let v = firstNum(b.bet); if (v == null) return Infinity; if (v < 20) v *= 1000; return Math.abs(v - truth.weight); };
        else if (what === 'height') score = (b) => { const v = firstNum(b.bet); return v == null ? Infinity : Math.abs(v - truth.height); };
        else score = (b) => (colorOf(b.bet) && colorOf(b.bet) === colorOf(truth[what]) ? 0 : Infinity);
        const best = Math.min(...list.map(score));
        for (const b of list) b.won = Number.isFinite(best) && score(b) === best;
        settled++;
    }
    n.settled = true;
    E.save();
    return settled;
}
export function poolMark(k, id) { const b = nest(k).pool.find(x => x.id === id); if (b) { b.won = !b.won; E.save(); } }

// ───────────── письма в 18 ─────────────

const LETTER_SYS = `Ты пишешь письмо от лица персонажа ролевой истории God Complex (AU по Marvel) его дочери — «открыть в 18». Пиши по-русски, его голосом и характером (Баки — сдержанно, просто, с юмором 40-х и огромной нежностью; Хеди — сумбурно, умно, смешно и честно; другие — в своём духе), 6–12 предложений.
Опирайся на то, что было в истории, но не выдумывай будущих событий и не раскрывай тайн. Без пафоса и штампов, по-живому. Подпись — как он подписывается.
Только JSON: {"text":"письмо целиком"}`;
export async function letterGen(k, who) {
    const j = await askJ(LETTER_SYS, `Пишет: ${who}. Дочь: ${E.kidName(k)}${k.stage === 'preg' ? ' (ещё не родилась)' : `, ${E.age(k)?.label || ''}`}. Мама — ${k.mother}, папа — ${k.father || '—'}.`, 1600, 'письмо малышу', [who, k.mother, k.father].filter(Boolean));
    const text = String(j?.text || '').trim();
    if (!text) throw new Error('письмо не написалось');
    return letterAdd(k, who, text);
}
export function letterAdd(k, who, text) {
    const t = String(text || '').trim();
    if (!who || !t) return null;
    const c = E.clock();
    const x = { id: uid(), who: E.canon(who), text: cut(t, 4000), at: c.t };
    nest(k).letters.push(x);
    E.save();
    return x;
}
/** Почерк из Life (если Life отдаёт его соседям). */
function handCls(who) { try { const h = A.hand?.(who); return h ? `lf-hand lf-hand-${h[2]}` : ''; } catch { return ''; } }

// ───────────── колыбельные ─────────────

/** Только названия — слова не выводим (народные и старые песни; свою сочиняет модель). */
export const SONGS = [
    ['spi', '«Спи, моя радость, усни»', 'старая колыбельная'], ['brahms', 'Колыбельная Брамса', 'без слов, мелодия'], ['twinkle', '«Twinkle, Twinkle, Little Star»', 'старая английская'],
    ['bayu', '«Баю-баюшки-баю»', 'народная'], ['nani', '«Nani, nani» — румынская', 'народная, Баки знает румынский'], ['danny', '«Danny Boy»', 'старая ирландская'],
    ['rainbow', '«Over the Rainbow» (1939)', 'Баки — из 40-х'], ['sunshine', '«You Are My Sunshine» (1940)', 'Баки — из 40-х'],
];
const OWN_SYS = `Сочини ОРИГИНАЛЬНУЮ короткую колыбельную (не чужую песню!) по-русски — 2 куплета по 4 строки, просто и нежно, голосом персонажа ролевой истории God Complex для его дочки. Можно мягкий намёк на его жизнь (Баки: Бруклин, 40-е, сливы из Ваканды; Хеди: звёзды, мастерская), без грусти.
Только JSON: {"name":"название","text":"строки через \\n"}`;
export async function songGen(k, who) {
    const j = await askJ(OWN_SYS, `Поёт: ${who}. Дочь: ${E.kidName(k)}.`, 900, 'колыбельная', [who]);
    const text = String(j?.text || '').trim();
    if (!text) throw new Error('колыбельная не сочинилась');
    const s = { id: uid(), name: cut(j.name || `Колыбельная ${short(who)}`, 60), who: E.canon(who), text: cut(text, 1200), own: true };
    nest(k).songs.push(s);
    E.save();
    return s;
}
/** Спеть: в беременность — голос (она слышит с ~23 нед); малышу — уснёт ли, решают привязанность и любимчик. */
export function sing(k, who, songId) {
    const s = SONGS.find(x => x[0] === songId) || nest(k).songs.find(x => x.id === songId);
    const title = s ? (Array.isArray(s) ? s[1] : `«${s.name}»`) : 'колыбельную';
    const key = E.canon(who);
    if (k.stage === 'preg') {
        k.preg.talk = k.preg.talk || {};
        k.preg.talk[key] = (k.preg.talk[key] || 0) + 1;
        const w = E.term(k)?.ow || 0;
        E.save();
        return w < 23 ? `${short(who)} поёт ${title} животу. Она пока не слышит — а мама слышит, и ей хорошо.` : `${short(who)} поёт ${title} — и под ладонью ${R() < 0.5 ? 'мягкий толчок, будто в такт' : 'всё затихло: слушает'}.`;
    }
    const att = num(k.attach?.[key], 0);
    const fav = E.favorite(k);
    const chance = clamp(0.35 + att / 160 + (E.same(fav, key) ? 0.25 : 0), 0.1, 0.95);
    const ok = R() < chance;
    k.attach = k.attach || {};
    k.attach[key] = Math.min(100, att + 1);
    if (ok) { k.needs = k.needs || {}; k.needs.sleep = { asleep: true, since: E.clock().t }; }
    E.save();
    return ok ? `${short(who)} поёт ${title} — ${pick(['уснула на втором куплете', 'зевнула, вцепилась в палец и уснула', 'засопела, не дослушав', 'ещё моргала, но уже спит'])}.`
        : `${short(who)} поёт ${title}, но ${pick(['она ревёт и требует', 'она таращится и хочет', 'не спит: смотрит на потолок и ждёт'])}${fav && !E.same(fav, key) ? ` ${short(fav)}` : ' продолжения'}.`;
}

// ───────────── ночные смены ─────────────

export const SHIFTS = [['turns', 'По очереди'], ['mom', 'Мама'], ['dad', 'Папа'], ['both', 'Вместе']];
const REASONS = (m) => ['хочет есть', 'мокрый подгузник', 'просто хочет на ручки', ...(m >= 4 ? ['режутся зубки'] : []), ...(m >= 8 ? ['страшный сон'] : []), ...(m < 3 ? ['колики'] : [])];
const DEBT = [[2, 'норм'], [5, 'устал'], [8, 'зомби'], [99, 'спит стоя']];
export const debtWord = (h) => DEBT.find(([x]) => h < x)?.[1] || 'спит стоя';
/** Прожить ночь: сколько раз вставали, кто, почему. Баки встаёт раньше, чем она заплачет, — суперслух. */
export function night(k) {
    if (k.stage === 'preg' || !k.birth) return null;
    const n = nest(k);
    const c = E.clock();
    const m = E.age(k, c.t)?.months || 0;
    const [lo, hi] = m < 1 ? [3, 4] : m < 3 ? [2, 3] : m < 6 ? [1, 3] : m < 12 ? [0, 2] : [0, 1];
    const count = lo + Math.floor(R() * (hi - lo + 1));
    const mom = k.mother, dad = k.father || k.mother;
    const debt = n.debt;
    // та же ночь истории — переиграть: прошлый недосып этой ночи откатить
    if (n.nights[0] && n.nights[0].day && n.nights[0].day === c.day) { for (const [w, d] of Object.entries(n.nights[0].delta || {})) debt[w] = clamp(num(debt[w], 0) - num(d, 0), 0, 12); n.nights.shift(); }
    const before = { ...debt };
    const times = Array.from({ length: count }, () => 23 * 60 + Math.floor(R() * 7 * 60)).sort((a, b) => a - b);
    const list = [];
    let turn = num(debt[E.canon(mom)], 0) <= num(debt[E.canon(dad)], 0) ? mom : dad;
    for (const t of times) {
        const hh = Math.floor(t / 60) % 24, mm = t % 60;
        const time = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        const who = n.shift === 'mom' ? [mom] : n.shift === 'dad' ? [dad] : n.shift === 'both' ? [mom, dad] : [turn];
        const why = pick(REASONS(m));
        const sup = who.some(w => /баки|bucky|барнс|barnes/i.test(w)) && R() < 0.6;
        list.push({ time, who: who.map(E.canon), why, sup });
        for (const w of who) debt[E.canon(w)] = clamp(num(debt[E.canon(w)], 0) + 0.8, 0, 12);
        if (n.shift === 'turns') turn = E.same(turn, mom) ? dad : mom;
    }
    for (const w of [mom, dad]) if (!list.some(x => x.who.some(y => E.same(y, w)))) debt[E.canon(w)] = clamp(num(debt[E.canon(w)], 0) - 1.5, 0, 12);
    const delta = {};
    for (const w of [mom, dad]) delta[E.canon(w)] = num(debt[E.canon(w)], 0) - num(before[E.canon(w)], 0);
    const rec = { id: uid(), day: c.day || '', at: c.t, list, delta };
    n.nights = [rec, ...n.nights].slice(0, 14);
    E.save();
    return rec;
}
const nightLine = (x, k) => `${x.time} — ${x.who.map(short).join(' и ')} ${x.who.length > 1 ? 'встали' : (femOf(k, x.who[0]) ? 'встала' : 'встал')}: ${x.why}${x.sup ? '. Он уже стоял у кроватки, когда она только завозилась, — суперслух' : ''}`;

// ───────────── имена (доска — в Детской Дома) ─────────────

const dom = () => (globalThis.Dom?.names ? globalThis.Dom : null);
export function namesList(k) {
    const d = dom();
    if (d) { try { return d.names().map(x => ({ id: x.id, name: x.name, meaning: x.meaning || x.desc || '', votes: x.votes || {}, dom: true })); } catch { /* */ } }
    return nest(k).names;
}
export function nameAdd(k, name, meaning = '') {
    const t = String(name || '').trim();
    if (!t) return false;
    const d = dom();
    if (d?.addName) { d.addName({ name: t, meaning }); return true; }
    nest(k).names.push({ id: uid(), name: cut(t, 40), meaning: cut(meaning, 120), votes: {} });
    E.save();
    return true;
}
export function nameVote(k, id, who, v) {
    const d = dom();
    if (d?.vote && namesList(k).some(x => x.id === id && x.dom)) { d.vote(id, who, v); return; }
    const x = nest(k).names.find(y => y.id === id);
    if (!x) return;
    x.votes = x.votes || {};
    if (x.votes[who] === v) delete x.votes[who]; else x.votes[who] = v;
    E.save();
}
export function nameChoose(k, name) { k.name = String(name || '').trim(); E.save(); try { A.updatePrompt?.(); } catch { /* */ } }

// ───────────── заметка модели ─────────────

export function nestNote(type) {
    if (type === 'quiet' || type === 'impersonate') return '';
    const out = [];
    for (const k of E.kids()) {
        const n = k.nest;
        if (!n) continue;
        for (const s of n.shots || []) out.push(`[Сейчас в сцене (Зёрнышко): ${s.t}]`);
        if (k.stage === 'baby' && n.nights?.[0] && E.clock().t - n.nights[0].at < 1.5 * DAY) {
            const last = n.nights[0];
            const by = {};
            for (const x of last.list) for (const w of x.who) by[w] = (by[w] || 0) + 1;
            const who = Object.entries(by).map(([w, c]) => `${short(w)} ${c}`).join(', ');
            const debt = Object.entries(n.debt || {}).filter(([, h]) => h >= 2).map(([w, h]) => `${short(w)} — ${debtWord(h)}`).join(', ');
            out.push(`[Ночи с малышкой (Зёрнышко): последней ночью вставали ${last.list.length} раз${who ? ` (${who})` : ''}${last.list.some(x => x.sup) ? '; Баки встаёт раньше, чем она заплачет, — суперслух' : ''}${debt ? `. Недосып: ${debt}` : ''}. Покажи это бытом, без жалоб в лоб.]`);
        }
        if (k.stage === 'preg' && n.belly?.hic && n.belly.day === E.clock().day) out.push(`[Зёрнышко: у малышки сегодня икота — мерные толчики изнутри; ${short(k.mother)} это смешит.]`);
    }
    return out.join('\n');
}

// ───────────── экран ─────────────

const SUBS_PREG = [['belly', 'Животик'], ['photos', 'Фото'], ['gear', 'Приданое'], ['pool', 'Тотализатор'], ['letters', 'Письма'], ['songs', 'Колыбельные'], ['names', 'Имена']];
const SUBS_BABY = [['nights', 'Ночи'], ['songs', 'Колыбельные'], ['photos', 'Фото'], ['gear', 'Приданое'], ['pool', 'Тотализатор'], ['letters', 'Письма'], ['names', 'Имена']];
const chips = (list, cur, act, id, extra = '') => `<div class="lf-chips wrap">${list.map(([v, l]) => `<button class="lf-chip${cur === v ? ' on' : ''}" data-zact="${act}" data-id="${esc(id)}" data-v="${esc(v)}"${extra}>${l}</button>`).join('')}</div>`;
const whoChips = (k, act, cur = '') => chips(people(k).map(n => [n, esc(short(n))]), cur, act, k.id);
const btn = (act, k, label, cls = '', extra = '') => `<button class="lf-btn ${cls}" data-zact="${act}" data-id="${esc(k.id)}"${extra}>${label}</button>`;

export function nestTab(k, ic) {
    nest(k);
    const subs = k.stage === 'preg' ? SUBS_PREG : SUBS_BABY;
    let sub = nui.sub[k.id] || subs[0][0];
    if (!subs.some(x => x[0] === sub)) sub = subs[0][0];
    const body = { belly: bellyTab, photos: photosTab, gear: gearTab, pool: poolTab, letters: lettersTab, songs: songsTab, nights: nightsTab, names: namesTab }[sub]?.(k, ic) || '';
    return `<div class="zr-nest">${chips(subs, sub, 'nest-sub', k.id)}${body}</div>`;
}
const lastLine = (k) => (nui.last[k.id] ? `<div class="lf-note zr-nest-last">${esc(nui.last[k.id])}</div>` : '');
function bellyTab(k, ic) {
    const b = bellyDay(k);
    const tm = E.term(k);
    return `${A.sec('Животик', tm ? E.termLabel(tm) : '')}
        <button class="zr-belly" data-zact="nest-kick" data-id="${esc(k.id)}" aria-label="Погладить живот">${bellySvg(k)}<span class="zr-belly-n">${b.kicks ? `толчков сегодня: ${b.kicks}` : 'тап — погладить'}</span>${b.hic ? '<em class="zr-hic">икота · тик… тик…</em>' : ''}</button>
        ${lastLine(k)}
        ${A.sec('Кто говорит с животом', (tm?.ow || 0) >= 23 ? 'она узнаёт голоса' : 'слышит с ~23 нед')}
        ${whoChips(k, 'nest-talk')}
        ${A.sec('Под музыку')}
        ${chips(MUSIC.map(m => [m[0], m[1]]), '', 'nest-music', k.id)}
        <div class="lf-actions">${btn('nest-shot', k, `${ic('send')} В сцену`, '', ' data-v="belly"')}</div>
        ${(b.log || []).length ? `<div class="lf-timeline">${b.log.map(x => `<div class="lf-tl"><span class="lf-tl-dot"></span><span class="lf-tl-txt"><b>${esc(x.t)}</b></span></div>`).join('')}</div>` : ''}
        <div class="lf-hint">Кто чаще говорит с животом, тот после родов с форой: к его голосу она успокаивается быстрее.</div>`;
}
function photosTab(k, ic) {
    const n = nest(k);
    const preg = k.stage === 'preg';
    const cur = preg ? `w${E.term(k)?.ow || 0}` : `m${Math.max(1, Math.round(E.age(k)?.months || 1))}`;
    const has = n.photos.some(x => x.key === cur);
    return `${A.sec(preg ? 'Живот по неделям' : 'Карточки по месяцам', `${n.photos.length}`)}
        <div class="lf-actions">${btn('nest-photo', k, `${ic('camera')} ${has ? 'Переснять' : 'Снять'} ${preg ? `неделю ${E.term(k)?.ow || ''}` : `${cur.slice(1)} мес`}`, 'primary')}
        <label class="lf-btn">${ic('upload')} Своё<input type="file" accept="image/*" data-zfile="nest" data-id="${esc(k.id)}" hidden></label>
        ${n.photos.length > 1 ? btn('nest-tl', k, `${ic('play')} Таймлапс`) : ''}</div>
        ${preg ? `<label class="lf-check"><input type="checkbox" data-zact="nest-dad" data-id="${esc(k.id)}" ${nui.who[`dad:${k.id}`] === false ? '' : 'checked'}> ${esc(short(k.father || ''))} рядом на фото</label>` : ''}
        ${n.photos.length ? `<div class="zr-photos">${n.photos.map(x => `<button class="zr-photo" data-zact="zoom" data-src="${esc(x.img)}" data-cap="${esc(x.label)}"><img src="${esc(x.img)}" alt="" loading="lazy"><b>${esc(x.label)}</b></button>`).join('')}</div>` : `<div class="lf-empty small">${preg ? 'Каждую неделю — живот в профиль у того же окна, рядом Баки. Потом листаешь таймлапсом.' : 'Каждый месяц — малышка на пледе с карточкой «N месяцев».'}</div>`}`;
}
function gearTab(k, ic) {
    const g = nest(k).gear;
    const st = gearStats(k);
    const row = (id, name) => {
        const x = g[id] || {};
        const stCls = x.st === 'have' ? 'ok' : x.st === 'gift' ? 'gift' : '';
        const open = nui.form === `gear:${k.id}:${id}`;
        return `<div class="zr-dowry ${stCls}">
            <button class="zr-dowry-h" data-zact="nest-gear" data-id="${esc(k.id)}" data-v="${id}">
                <span class="zr-dowry-ph"${x.img ? ` style="background-image:url('${esc(x.img)}')"` : ''}>${x.img ? '' : ic(x.st ? 'check' : 'plus')}</span>
                <span class="zr-dowry-t"><b>${esc(name)}</b><small>${esc(x.st === 'have' ? `${x.name}${x.price ? ` · ${fmtMoney(x.price)}` : ''}` : x.st === 'gift' ? `${x.name} — подарок: ${short(x.who)}` : 'нужно')}</small></span>
            </button>
            ${open ? `<div class="zr-dowry-body">
                ${x.scene ? `<div class="lf-note">${esc(x.scene)}</div>` : ''}
                ${(x.opts || []).map((o, i) => `<div class="zr-opt"><b>${esc(o.name)}</b> <span>${o.price ? esc(fmtMoney(o.price)) : ''}</span><small>${esc(o.why)}</small>${o.scene ? `<em>${esc(o.scene)}</em>` : ''}
                    <div class="lf-actions">${btn('nest-buy', k, `${ic('check')} Купить`, 'primary', ` data-v="${id}" data-i="${i}"`)}${btn('nest-giftform', k, `${ic('gift')} Подарили`, '', ` data-v="${id}" data-i="${i}"`)}</div>
                    ${nui.gift === `${id}:${i}` ? `<div class="zr-giftwho"><small>Кто подарил?</small><div class="lf-chips wrap">${[...people(k), 'Тони Старк', 'Пеппер', 'Наташа'].filter((p, j, a) => a.findIndex(q => E.same(q, p)) === j).map(p => `<button class="lf-chip" data-zact="nest-gift" data-id="${esc(k.id)}" data-g="${id}:${i}" data-v="${esc(p)}">${esc(short(p))}</button>`).join('')}</div><div class="lf-field"><input data-zin="gift-who" placeholder="или кто"></div>${btn('nest-gift', k, `${ic('check')} Записать`, '', ` data-g="${id}:${i}" data-v=""`)}</div>` : ''}</div>`).join('')}
                <div class="lf-actions">${btn('nest-opts', k, `${ic('sparkles')} ${(x.opts || []).length ? 'Ещё варианты' : 'Подобрать'}`, (x.opts || []).length ? '' : 'primary', ` data-v="${id}"`)}${x.st ? btn('nest-unbuy', k, 'Снова нужно', 'ghost', ` data-v="${id}"`) : ''}</div>
            </div>` : ''}
        </div>`;
    };
    return `${A.sec('Приданое', `${st.done}/${st.all}`)}
        <div class="zr-prog"><i style="width:${Math.round(st.done / st.all * 100)}%"></i></div>
        ${GEAR.map(([, title, list]) => `${A.sec(title)}${list.map(([id, name]) => row(id, name)).join('')}`).join('')}
        <div class="lf-hint">Купленное списывается со счёта «за дом» (Life → Деньги) или с телефона и само встаёт в Детскую Дома.</div>`;
}
function poolTab(k, ic) {
    const n = nest(k);
    const pot = n.pool.reduce((a, b) => a + num(b.stake), 0);
    const by = BETS.map(([id, l]) => [id, l, n.pool.filter(b => b.what === id)]).filter(x => x[2].length);
    const big = [...n.pool].sort((a, b) => b.stake - a.stake)[0];
    return `${A.sec('Тотализатор команды', pot ? `банк ${esc(fmtMoney(pot))}` : '')}
        ${big ? `<div class="lf-note">${ic('crown')} Больше всех поставил${femOf(k, big.who) ? 'а' : ''} ${esc(short(big.who))} — ${esc(fmtMoney(big.stake))}.</div>` : ''}
        ${by.map(([id, l, list]) => `${A.sec(l)}${list.map(b => `<div class="zr-bet${b.won ? ' won' : b.won === false ? ' lost' : ''}"><b>${esc(short(b.who))}</b><span>${esc(b.bet)}</span><em>${esc(fmtMoney(b.stake))}</em>${b.why ? `<small>${esc(b.why)}</small>` : ''}${k.stage !== 'preg' ? `<button class="lf-mini" data-zact="nest-won" data-id="${esc(k.id)}" data-v="${b.id}">${b.won ? '🏆' : 'выиграл?'}</button>` : ''}</div>`).join('')}`).join('') || '<div class="lf-empty small">Ставок пока нет. Команда только и ждёт повода.</div>'}
        <div class="lf-actions">${btn('nest-poolgen', k, `${ic('sparkles')} Команда ставит`, 'primary')}${btn('nest-betform', k, `${ic('plus')} Своя ставка`)}${k.stage !== 'preg' ? btn('nest-settle', k, `${ic('crown')} Итоги`) : ''}</div>
        ${nui.form === `bet:${k.id}` ? `<div class="zr-form">${people(k).length ? `<div class="lf-field"><label>Кто</label><input data-zin="bet-who" list="zr-ppl" placeholder="Тони"></div><datalist id="zr-ppl">${people(k).map(p => `<option value="${esc(p)}">`).join('')}</datalist>` : ''}
            <div class="lf-field"><label>На что</label><select data-zin="bet-what">${BETS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
            <div class="lf-field"><label>Ставка</label><input data-zin="bet-bet" placeholder="14.07.2025 · 3400 г · голубые"></div>
            <div class="lf-field"><label>Сколько</label><input data-zin="bet-stake" type="number" value="50"></div>
            ${btn('nest-betadd', k, `${ic('check')} Поставить`, 'primary wide')}</div>` : ''}
        <div class="lf-hint">После родов «Итоги» сами найдут победителей по дате, весу, росту, глазам, волосам и времени суток.</div>`;
}
function lettersTab(k, ic) {
    const n = nest(k);
    const c0 = E.clock();
    const birthY = new Date(k.birth?.at || (k.conception ? k.conception + 266 * DAY : (c0.t || Date.now()))).getFullYear();
    const y = birthY + 18;
    const open = nui.who[`letter:${k.id}`] || '';
    return `${A.sec('Письма «открыть в 18»', `в ${y}-м`)}
        ${n.letters.length ? `<div class="zr-letters">${n.letters.map(x => `<button class="zr-env${open === x.id ? ' open' : ''}" data-zact="nest-letter" data-id="${esc(k.id)}" data-v="${x.id}"><i class="zr-seal">${esc(short(x.who).slice(0, 1))}</i><b>от ${esc(short(x.who))}</b><small>${esc(E.fmtDate(x.at, true))}</small></button>`).join('')}</div>` : '<div class="lf-empty small">Пока ни одного письма.</div>'}
        ${open && n.letters.find(x => x.id === open) ? (() => { const x = n.letters.find(z => z.id === open); return `<div class="zr-letter ${handCls(x.who)}">${esc(x.text).replace(/\n/g, '<br>')}</div><div class="lf-actions">${btn('nest-letterdel', k, `${ic('trash')} Убрать`, 'ghost', ` data-v="${x.id}"`)}</div>`; })() : ''}
        ${A.sec('Написать')}
        ${whoChips(k, 'nest-letterwho', nui.who[`lw:${k.id}`] || '')}
        <div class="lf-field"><textarea data-zin="letter-text" rows="4" placeholder="Своими словами — или пусть напишет ИИ его голосом"></textarea></div>
        <div class="lf-actions">${btn('nest-lettergen', k, `${ic('sparkles')} ИИ напишет`, 'primary')}${btn('nest-letteradd', k, `${ic('check')} Запечатать своё`)}</div>
        <div class="lf-hint">Конверты запечатаны до её 18-летия. Ты — автор истории, тебе можно подсмотреть. Почерк — из Life «Почерк».</div>`;
}
function songsTab(k, ic) {
    const n = nest(k);
    const who = nui.who[`sing:${k.id}`] || k.father || k.mother;
    const list = [...SONGS.map(([id, name, note]) => ({ id, name, note })), ...n.songs.map(s => ({ id: s.id, name: `«${s.name}»`, note: `сочинил${femOf(k, s.who) ? 'а' : ''} ${short(s.who)}`, own: s }))];
    return `${A.sec('Колыбельные', k.stage === 'preg' ? 'животу — тоже считается' : '')}
        ${A.sec('Кто поёт')}${whoChips(k, 'nest-singer', who)}
        ${lastLine(k)}
        <div class="zr-songs">${list.map(s => `<div class="zr-song"><button class="zr-song-h" data-zact="nest-sing" data-id="${esc(k.id)}" data-v="${esc(s.id)}">${ic('music')}<span><b>${esc(s.name)}</b><small>${esc(s.note)}</small></span></button>${s.own && nui.song[s.id] ? `<div class="zr-song-text">${esc(s.own.text).replace(/\n/g, '<br>')}</div>` : ''}${s.own ? `<button class="lf-mini" data-zact="nest-songtext" data-id="${esc(k.id)}" data-v="${s.id}">${nui.song[s.id] ? 'свернуть' : 'слова'}</button>` : ''}</div>`).join('')}</div>
        <div class="lf-actions">${btn('nest-songgen', k, `${ic('sparkles')} Своя колыбельная`, 'primary')}${btn('nest-shot', k, `${ic('send')} В сцену`, '', ' data-v="song"')}</div>
        <div class="lf-hint">${k.stage === 'preg' ? 'Песни животу — тот же голос: после родов к нему она успокаивается быстрее.' : 'Уснёт ли — решают привязанность и любимчик: под голос любимого человека — быстрее.'}</div>`;
}
function nightsTab(k, ic) {
    const n = nest(k);
    const ppl = [k.mother, k.father].filter(Boolean);
    return `${A.sec('Ночные смены')}
        ${chips(SHIFTS, n.shift, 'nest-shift', k.id)}
        <div class="zr-debts">${ppl.map(w => { const h = num(n.debt[E.canon(w)], 0); return `<div class="zr-debt"><b>${esc(short(w))}</b><div class="zr-prog"><i style="width:${Math.round(h / 12 * 100)}%"></i></div><small>недосып: ${esc(debtWord(h))}</small></div>`; }).join('')}</div>
        <div class="lf-actions">${btn('nest-night', k, `${ic('moon')} Прожить ночь`, 'primary')}${n.nights[0] ? btn('nest-shot', k, `${ic('send')} В сцену`, '', ' data-v="night"') : ''}</div>
        ${n.nights.slice(0, 5).map(r => `<div class="zr-night">${A.sec(r.day ? E.fmtDate(r.at) : 'ночь', r.list.length ? `${r.list.length} раз` : 'проспали!')}${r.list.length ? r.list.map(x => `<div class="zr-wake">${esc(nightLine(x, k))}</div>`).join('') : '<div class="lf-hint">Спала всю ночь. Никто не верит.</div>'}</div>`).join('')}
        <div class="lf-hint">Сколько раз будит — по возрасту. Баки встаёт раньше, чем она заплачет: суперслух.</div>`;
}
function namesTab(k, ic) {
    const list = namesList(k);
    const voters = [k.mother, k.father].filter(Boolean);
    const score = (x) => Object.values(x.votes || {}).reduce((a, v) => a + (v === 'love' ? 2 : v === 'ok' ? 1 : v === 'no' ? -2 : 0), 0);
    const sorted = [...list].sort((a, b) => score(b) - score(a));
    return `${A.sec('Имена', k.name ? `её зовут ${esc(k.name)}` : dom() ? 'доска — в Детской Дома' : '')}
        ${sorted.length ? sorted.map(x => `<div class="zr-name${k.name === x.name ? ' on' : ''}"><b>${esc(x.name)}</b>${x.meaning ? `<small>${esc(x.meaning)}</small>` : ''}
            <div class="zr-votes">${voters.map(v => `<span>${esc(short(v))}</span>${[['love', '♥'], ['ok', '✓'], ['no', '✕']].map(([t, s]) => `<button class="lf-mini${x.votes?.[v] === t ? ' on' : ''}" data-zact="nest-vote" data-id="${esc(k.id)}" data-v="${esc(x.id)}" data-who="${esc(v)}" data-t="${t}">${s}</button>`).join('')}`).join('')}</div>
            ${btn('nest-name', k, k.name === x.name ? `${ic('check')} Её имя` : 'Это её имя', k.name === x.name ? 'primary' : 'ghost', ` data-v="${esc(x.name)}"`)}</div>`).join('') : '<div class="lf-empty small">Шорт-лист пуст.</div>'}
        <div class="lf-field"><input data-zin="name-new" placeholder="Новое имя"></div>
        <div class="lf-actions">${btn('nest-nameadd', k, `${ic('plus')} В шорт-лист`)}${dom() ? btn('nest-domnames', k, `${ic('home')} Доска в Доме`) : ''}</div>`;
}

// ───────────── клики ─────────────

export async function onNestClick(act, el, k, { val, rerender }) {
    if (!k) return false;
    const v = el.dataset.v;
    const say = (t) => { nui.last[k.id] = t; rerender(); };
    switch (act) {
        case 'nest-sub': nui.sub[k.id] = v; nui.form = ''; rerender(); return true;
        case 'nest-kick': {
            const r = kick(k);
            el.classList.remove('kick'); void el.offsetWidth; el.classList.add('kick');
            const out = el.querySelector('.zr-belly-n');
            if (out) out.textContent = r.ok ? `толчков сегодня: ${bellyDay(k).kicks}` : 'ещё рано';
            const note = el.parentElement?.querySelector('.zr-nest-last');
            nui.last[k.id] = r.t;
            if (note) note.textContent = r.t; else setTimeout(rerender, 650);
            return true;
        }
        case 'nest-talk': say(talkTo(k, v)); return true;
        case 'nest-music': say(music(k, v)); return true;
        case 'nest-shot': {
            const line = v === 'night' ? (() => { const r = nest(k).nights[0]; return r ? `прошлой ночью вставали ${r.list.length} раз: ${r.list.map(x => nightLine(x, k)).join('; ')}` : ''; })() : nui.last[k.id];
            if (!line) { A.toast?.('info', 'Сначала что-нибудь сделайте — потом в сцену'); return true; }
            shot(k, line); A.toast?.('success', 'Уйдёт в следующий ответ'); return true;
        }
        case 'nest-photo': await A.withBusy(el, () => drawPhoto(k, { withDad: nui.who[`dad:${k.id}`] !== false })); rerender(); return true;
        case 'nest-dad': nui.who[`dad:${k.id}`] = !!el.checked; return true;
        case 'nest-tl': timelapse(k); return true;
        case 'nest-gear': nui.form = nui.form === `gear:${k.id}:${v}` ? '' : `gear:${k.id}:${v}`; rerender(); return true;
        case 'nest-opts': await A.withBusy(el, () => gearOpts(k, v), 'Подбираю…'); rerender(); return true;
        case 'nest-buy': { const o = nest(k).gear[v]?.opts?.[Number(el.dataset.i)]; if (!o) return true; const paid = await A.withBusy(el, () => gearBuy(k, v, o), 'Покупаю…'); A.toast?.('success', `${o.name} — куплено${paid ? ` (${paid})` : ''}`); nui.form = ''; rerender(); return true; }
        case 'nest-giftform': nui.gift = nui.gift === `${v}:${el.dataset.i}` ? '' : `${v}:${el.dataset.i}`; rerender(); return true;
        case 'nest-gift': { const [g, i] = String(el.dataset.g || '').split(':'); const o = nest(k).gear[g]?.opts?.[Number(i)]; const who = v || val(el.closest('.zr-opt'), 'gift-who'); if (!o || !who) { A.toast?.('info', 'Кто подарил?'); return true; } await A.withBusy(el, () => gearBuy(k, g, o, { gift: E.canon(who) }), 'Записываю…'); nui.gift = ''; nui.form = ''; rerender(); return true; }
        case 'nest-unbuy': { const g = nest(k).gear; if (g[v]) { g[v].st = ''; E.save(); } rerender(); return true; }
        case 'nest-poolgen': { const n = await A.withBusy(el, () => poolGen(k), 'Команда спорит…'); if (n) A.toast?.('success', `Ставок: ${n}`); rerender(); return true; }
        case 'nest-betform': nui.form = nui.form === `bet:${k.id}` ? '' : `bet:${k.id}`; rerender(); return true;
        case 'nest-betadd': { const box = el.closest('.zr-form'); if (poolAdd(k, { who: val(box, 'bet-who'), what: val(box, 'bet-what'), bet: val(box, 'bet-bet'), stake: val(box, 'bet-stake') })) { nui.form = ''; rerender(); } else A.toast?.('info', 'Кто и на что — обязательно'); return true; }
        case 'nest-settle': { const n = poolSettle(k); A.toast?.(n ? 'success' : 'info', n ? `Итоги подведены: ${n} тем` : 'Пока нечего подводить'); rerender(); return true; }
        case 'nest-won': poolMark(k, v); rerender(); return true;
        case 'nest-letter': nui.who[`letter:${k.id}`] = nui.who[`letter:${k.id}`] === v ? '' : v; rerender(); return true;
        case 'nest-letterwho': nui.who[`lw:${k.id}`] = v; rerender(); return true;
        case 'nest-lettergen': { const who = nui.who[`lw:${k.id}`]; if (!who) { A.toast?.('info', 'Выбери, кто пишет'); return true; } const x = await A.withBusy(el, () => letterGen(k, who), 'Пишет…'); if (x) nui.who[`letter:${k.id}`] = x.id; rerender(); return true; }
        case 'nest-letteradd': { const who = nui.who[`lw:${k.id}`]; const t = el.closest('.zr-nest')?.querySelector('[data-zin="letter-text"]')?.value || ''; if (!who || !t.trim()) { A.toast?.('info', 'Кто пишет и что — обязательно'); return true; } const x = letterAdd(k, who, t); nui.who[`letter:${k.id}`] = x.id; rerender(); return true; }
        case 'nest-letterdel': nest(k).letters = nest(k).letters.filter(x => x.id !== v); E.save(); rerender(); return true;
        case 'nest-singer': nui.who[`sing:${k.id}`] = v; rerender(); return true;
        case 'nest-sing': say(sing(k, nui.who[`sing:${k.id}`] || k.father || k.mother, v)); return true;
        case 'nest-songtext': nui.song[v] = !nui.song[v]; rerender(); return true;
        case 'nest-songgen': { const who = nui.who[`sing:${k.id}`] || k.father || k.mother; const s = await A.withBusy(el, () => songGen(k, who), 'Сочиняет…'); if (s) nui.song[s.id] = true; rerender(); return true; }
        case 'nest-shift': nest(k).shift = v; E.save(); rerender(); return true;
        case 'nest-night': { const r = night(k); if (r) A.toast?.('success', r.list.length ? `Вставали ${r.list.length} раз` : 'Проспали всю ночь!'); rerender(); return true; }
        case 'nest-vote': nameVote(k, v, el.dataset.who, el.dataset.t); rerender(); return true;
        case 'nest-name': nameChoose(k, v); A.toast?.('success', `Её зовут ${v}`); rerender(); return true;
        case 'nest-nameadd': { const box = el.closest('.zr-nest'); if (nameAdd(k, val(box, 'name-new'))) rerender(); return true; }
        case 'nest-domnames': try { globalThis.Dom.open('nursery'); } catch { /* */ } return true;
        default: return false;
    }
}
export const _test = { nui, parseBetDate, dayPart, bellyEn };
