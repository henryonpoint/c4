// C4 game directory. No server: the list is games.json in this repository.
// Members type the club password, which unlocks a GitHub key (club.json) that can only edit this repository.
{
const REPO = 'henryonpoint/c4', BRANCH = 'main', API = `https://api.github.com/repos/${REPO}/contents/`, ROUNDS = 600000, STORE = 'c4-member';
const $ = id => document.getElementById(id), te = new TextEncoder(), td = new TextDecoder();
let tag = '', games = [], me = null, practice = false, editing = null, newPic = null, order = Promise.resolve();
const fresh = {}; // pictures added just now, shown before the site has rebuilt

// ---------- small helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const b64 = buf => { let s = ''; for (const x of new Uint8Array(buf)) s += String.fromCharCode(x); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
const link = u => { try { const x = new URL(/^[a-z]+:/i.test(u.trim()) ? u.trim() : 'https://' + u.trim()); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : ''; } catch { return ''; } };
let tt; const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 4500); };
const fail = (d, m) => { const e = $(d).querySelector('.err'); if (e) { e.textContent = m; if (m) e.scrollIntoView({ block: 'nearest' }); } };
const open = d => { fail(d, ''); $(d).showModal(); };
const pic = g => fresh[g.pic] || (/^covers\/[\w.-]+$/.test(g.pic || '') ? g.pic : 'logo.svg');

// ---------- hashtags ----------
const tidy = v => [...new Set((Array.isArray(v) ? v.join(' ') : String(v || '')).toLowerCase().split(/[\s,#]+/).map(t => t.replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 20)).filter(Boolean))].slice(0, 6);
const allTags = () => { const n = {}; for (const g of games) for (const t of tidy(g.tags)) n[t] = (n[t] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b)); };
const chip = (t, on) => `<button type="button" class="tag" data-tag="${esc(t)}" aria-pressed="${on}">#${esc(t)}</button>`;

// ---------- drawing the page ----------
// Comic tiers: two panels, then three, and so on, never leaving one panel alone.
const tiers = n => { const t = []; while (n > 0) { const k = Math.min(n, t.length % 2 ? 3 : 2); t.push(k); n -= k; } if (t.length > 1 && t.at(-1) === 1) { t.pop(); if (t.at(-1) === 2) t[t.length - 1] = 3; else t.splice(-1, 1, 2, 2); } return t; };
const panel = (g, i) => `<article class="panel" data-id="${esc(g.id)}">
  <a class="art" href="${esc(link(g.url))}" aria-label="Play ${esc(g.name)}"><img src="${esc(pic(g))}" alt="" ${i > 4 ? 'loading="lazy"' : ''}></a>
  <div class="words"><h3>${esc(g.name)}</h3>${g.about ? `<p>${esc(g.about)}</p>` : ''}${g.by ? `<p class="by">By ${esc(g.by)}</p>` : ''}
  <div class="go"><a class="btn" href="${esc(link(g.url))}" aria-label="Play ${esc(g.name)}">Play</a>${g.multi ? '<span class="pals">Play online with friends</span>' : ''}</div>
  ${tidy(g.tags).length ? `<div class="tags">${tidy(g.tags).map(t => chip(t, t === tag)).join('')}</div>` : ''}
  ${me ? `<div class="tools"><button class="btn" data-do="edit">Edit</button>${tag ? '' : `<button class="btn" data-do="up" ${i ? '' : 'disabled'} aria-label="Move ${esc(g.name)} earlier">Move up</button><button class="btn" data-do="down" ${i < games.length - 1 ? '' : 'disabled'} aria-label="Move ${esc(g.name)} later">Move down</button>`}</div>` : ''}</div></article>`;
function draw() {
  const every = allTags(); if (!every.includes(tag)) tag = '';
  const list = tag ? games.filter(g => tidy(g.tags).includes(tag)) : games, at = $('tagbar').scrollLeft; let i = 0;
  $('tagbar').hidden = !every.length; $('tagbar').innerHTML = `<button type="button" class="tag" data-tag="" aria-pressed="${!tag}">All games</button>` + every.map(t => chip(t, t === tag)).join(''); $('tagbar').scrollLeft = at;
  $('page').innerHTML = games.length ? tiers(list.length).map(k => `<div class="tier ${['', 'one', 'two', 'three'][k]}">${list.slice(i, i + k).map(g => panel(g, i++)).join('')}</div>`).join('') : '<p class="empty">No games here yet. Sign in and add the first one.</p>';
  $('page').querySelectorAll('.art img').forEach(m => m.onerror = () => { // a new picture can be a minute ahead of the site
    const g = games.find(x => x.id === m.closest('.panel').dataset.id); m.onerror = () => { m.onerror = null; m.src = 'logo.svg'; };
    m.src = g && /^covers\//.test(g.pic) ? `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${g.pic}` : 'logo.svg'; });
  $('count').textContent = games.length ? `${games.length} game${games.length > 1 ? 's' : ''} made by cousins. Pick one and play.` : 'Games made by cousins.';
  $('add').hidden = !me; $('sign').textContent = me ? 'Sign out' : 'Member sign in';
  $('bar').hidden = !me; if (me) $('bar').textContent = practice ? 'Practice mode. You can try everything, but nothing is saved.' : `Signed in as ${me.name}. Everyone sees your changes when they next open the page.`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('#tagbar .tag, #page .tag'); if (!b) return; const inPage = !!b.closest('#page');
  tag = b.dataset.tag === tag ? '' : b.dataset.tag; draw();
  const c = [...$('tagbar').children].find(x => x.dataset.tag === tag); c.focus({ preventScroll: true }); $('tagbar').scrollLeft = c.offsetLeft - 20;
  if (inPage) $('tagbar').scrollIntoView({ block: 'start' });
});

// ---------- talking to GitHub ----------
async function gh(path, opt = {}, key = me?.key) {
  let r; try { r = await fetch(path.startsWith('https') ? path : API + path + (opt.method ? '' : `?ref=${BRANCH}`), { cache: 'no-store', ...opt, headers: { Accept: 'application/vnd.github+json', ...(key ? { Authorization: `Bearer ${key}` } : {}) } }); }
  catch { throw Error("Can't reach GitHub. Check your internet and try again."); }
  if (r.ok) return r.json();
  const e = Error(r.status === 401 ? 'The club key has expired or was turned off. The GitHub owner needs to set up the password again.' : r.status === 403 || r.status === 429 ? "GitHub won't allow this right now. Wait a few minutes. If it keeps happening, the key needs setting up again." : `GitHub said no (error ${r.status}). Try again.`); e.status = r.status; throw e;
}
const put = (path, data, msg, sha, key) => gh(path, { method: 'PUT', body: JSON.stringify({ message: msg, content: data, branch: BRANCH, ...(sha ? { sha } : {}) }) }, key);
const pull = async key => { const f = await gh('games.json', {}, key); return { sha: f.sha, list: JSON.parse(td.decode(un64(f.content))) }; };

// Every change is replayed on the newest list, so two cousins editing together don't wipe each other out.
function change(msg, op) {
  if (practice) { games = op(structuredClone(games)); draw(); return Promise.resolve(); }
  const job = order.then(async () => {
    for (let t = 0; ; t++) { const now = await pull(), next = op(now.list);
      try { await put('games.json', b64(te.encode(JSON.stringify(next, null, 2) + '\n')), `${me.name}: ${msg}`, now.sha); games = next; draw(); return; }
      catch (e) { if (t > 3 || (e.status !== 409 && e.status !== 422)) throw e; await new Promise(r => setTimeout(r, 400 * (t + 1))); } }
  });
  order = job.catch(() => {}); return job;
}

// ---------- the club password ----------
const lockKey = async (pw, salt, n) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: n }, await crypto.subtle.importKey('raw', te.encode(pw.trim().toLowerCase().replace(/\s+/g, ' ')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function club() {
  if (window.C4_PREVIEW) return null;
  try { return JSON.parse(td.decode(un64((await gh('club.json', {}, null)).content))); } catch (e) { if (e.status === 404) return null; }
  try { return await (await fetch('club.json?t=' + Date.now(), { cache: 'no-store' })).json(); } catch { throw Error("Can't reach the club. Check your internet and try again."); }
}
let box = null;
$('sign').onclick = async () => {
  if (me) { me = null; practice = false; try { localStorage.removeItem(STORE); } catch {} for (const k in fresh) delete fresh[k]; await load(); return toast('Signed out'); }
  $('sign').disabled = true;
  try { box = await club(); if (box?.data) { open('login'); } else open('unset'); } catch (e) { toast(e.message); }
  $('sign').disabled = false;
};
async function enter(name, key, keep) {
  const now = await pull(key); me = { name, key }; practice = false; games = now.list; draw();
  if (keep) try { localStorage.setItem(STORE, JSON.stringify(me)); } catch {}
}
const busy = (d, fn) => $(d).querySelector('form').addEventListener('submit', async e => {
  e.preventDefault(); const b = e.submitter || $(d).querySelector('.main'); fail(d, ''); b.disabled = true;
  try { await fn(); $(d).close(); } catch (x) { fail(d, x.message); } b.disabled = false; });
busy('login', async () => {
  let key; try { key = td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(box.iv) }, await lockKey($('pw').value, un64(box.salt), box.rounds), un64(box.data))); }
  catch { throw Error("That's not the club password. Check the spelling and try again."); }
  await enter($('who').value.trim(), key, $('keep').checked); $('pw').value = ''; toast(`Welcome, ${me.name}`);
});
$('practice').onclick = () => { $('unset').close(); me = { name: 'Practice' }; practice = true; draw(); };

const WORDS = 'acorn alley amber anchor apple apron arrow atlas autumn bacon badge bagel banjo barn basil beach beacon berry bike biscuit blanket blossom bonfire boot bottle bounce breeze brick bridge bubble bucket butter button cabin cactus camel candle canoe canyon carrot castle cedar cello cherry chess chili cinema circus clover cobalt cocoa comet copper coral cosmic cotton cousin cozy cricket crown crystal cupcake curtain dancer desert diner dinosaur dolphin donut dragon drum dune eagle easel echo ember engine falcon feather fern ferry fiddle flannel flute forest fossil fox galaxy garden garlic gecko ginger giraffe glacier glove goblin gravel guitar hammer harbor harvest hazel hedge helmet honey hoodie igloo island ivory jacket jaguar jelly jigsaw jungle juniper kayak kettle kitten koala ladder lagoon lantern lemon lentil library lizard lobster locket magnet mango maple marble marsh meadow melon meteor mitten monkey moss muffin mustard napkin nectar noodle nutmeg oasis ocean olive onion opal orbit orchid otter owl paddle panda pancake papaya parade parrot peanut pebble pelican penguin pepper piano pickle pigeon pillow pine pirate planet plum pocket pony popcorn potato pretzel prism puddle pumpkin puzzle quartz quilt rabbit radar radish raft rainbow raven ribbon river robin rocket saddle saffron salad salmon sandal satchel scooter seal shadow sherbet shovel silver skate sketch sloth snorkel snow soda spark sparrow spinach spiral squid stadium stencil sunset syrup taco tango teapot temple thunder tiger timber toast tomato topaz torch tractor trumpet tulip tundra turtle umbrella valley vanilla velvet violin volcano waffle walnut walrus wagon whale whistle willow window winter wizard wombat yarn yogurt zebra zigzag zipper'.split(' ');
const phrase = () => { const o = []; while (o.length < 5) { const x = crypto.getRandomValues(new Uint32Array(1))[0]; if (x < Math.floor(2 ** 32 / WORDS.length) * WORDS.length) o.push(WORDS[x % WORDS.length]); } return o.join(' '); };
$('mk').href = `https://github.com/settings/personal-access-tokens/new?name=C4+club+key&description=Lets+club+members+edit+the+game+directory&target_name=${REPO.split('/')[0]}&expires_in=365&contents=write`;
$('gen').onclick = () => { $('npw').value = phrase(); };
const setup = () => { $('unset').close(); $('npw').value = phrase(); open('setup'); };
$('goset').onclick = setup;
busy('setup', async () => {
  if (window.C4_PREVIEW) throw Error('This is the preview. Set the password up on the real site.');
  const key = $('tok').value.trim(), pw = $('npw').value;
  if (!key.startsWith('github_pat_')) throw Error('Use a key that starts with github_pat_. Other kinds can open every repository you own.');
  if (pw.trim().length < 16) throw Error('Make the password at least 16 letters long. Anyone can try to guess it, so longer is safer.');
  // On a public repository only a write proves the key can write, so this saves straight away.
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lockKey(pw, salt, ROUNDS), te.encode(key));
  let sha; try { sha = (await gh('club.json', {}, key)).sha; } catch (e) { if (e.status === 401) throw Error('GitHub did not recognize that key. Copy it again, all of it.'); if (e.status !== 404) throw e; }
  try { await put('club.json', b64(te.encode(JSON.stringify({ rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(data) }, null, 2) + '\n')), 'Set the club password', sha, key); }
  catch (e) { if (e.status === 403 || e.status === 404) throw Error("That key can't edit c4. On GitHub, pick c4 under Repository access and set Contents to Read and write."); throw e; }
  $('tok').value = ''; await enter('Owner', key, false); toast('Sign in is on. Share the password with the cousins.');
});

// ---------- adding and editing ----------
$('add').onclick = () => form(null);
function form(g) {
  editing = g; newPic = null; $('pic').value = '';
  $('edit-t').textContent = g ? `Edit ${g.name}` : 'Add a game'; $('save').textContent = g ? 'Save changes' : 'Add game'; $('del').hidden = !g; $('del').textContent = 'Remove game';
  $('name').value = g?.name || ''; $('url').value = g?.url || ''; $('about').value = g?.about || ''; $('by').value = g?.by || ''; $('multi').checked = !!g?.multi;
  $('tags').value = tidy(g?.tags).map(t => '#' + t).join(' '); hints();
  show(g ? pic(g) : ''); open('edit'); $('edit').scrollTop = 0;
}
const hints = () => { const has = tidy($('tags').value); $('taghints').innerHTML = allTags().filter(t => !has.includes(t)).slice(0, 10).map(t => chip(t, false)).join(''); };
$('tags').oninput = hints;
$('taghints').onclick = e => { const b = e.target.closest('.tag'); if (!b) return; if (tidy($('tags').value).length >= 6) return fail('edit', 'Six hashtags is the most a game can have.'); $('tags').value = [...tidy($('tags').value), b.dataset.tag].map(t => '#' + t).join(' '); hints(); };
const show = src => { $('prev').hidden = !src; if (src) $('prev').src = src; $('hint').textContent = src ? 'Change picture' : 'Choose a picture, or drop one here'; };
async function take(file) {
  if (!file) return; fail('edit', '');
  try { const m = new Image(), u = URL.createObjectURL(file); m.src = u; await m.decode();
    const W = 1200, H = 750, c = document.createElement('canvas'); c.width = W; c.height = H; const s = Math.max(W / m.naturalWidth, H / m.naturalHeight), w = m.naturalWidth * s, h = m.naturalHeight * s;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(m, (W - w) / 2, (H - h) / 2, w, h); URL.revokeObjectURL(u); newPic = c.toDataURL('image/jpeg', .85); show(newPic); }
  catch { fail('edit', "That file isn't a picture this browser can open. Try a JPG or PNG."); }
}
$('pic').onchange = e => take(e.target.files[0]);
for (const n of ['dragover', 'dragleave', 'drop']) $('drop').addEventListener(n, e => { e.preventDefault(); $('drop').classList.toggle('over', n === 'dragover'); if (n === 'drop') take(e.dataTransfer.files[0]); });
$('edit').addEventListener('paste', e => { const f = [...e.clipboardData.files].find(f => f.type.startsWith('image/')); if (f) { e.preventDefault(); take(f); } });
busy('edit', async () => {
  const url = link($('url').value), name = $('name').value.trim(), was = editing; if (!url) throw Error('Check the link. It should look like https://henryonpoint.github.io/shreddie/');
  if (!name) throw Error('Give the game a name.');
  if (!was && !newPic) throw Error('Add a picture so people can see the game.');
  const id = was?.id || (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game') + '-' + Math.random().toString(36).slice(2, 6);
  const g = { name, url, about: $('about').value.trim(), by: $('by').value.trim(), multi: $('multi').checked, tags: tidy($('tags').value) };
  if (newPic) { g.pic = `covers/${id}-${Date.now().toString(36)}.jpg`; if (!practice) await put(g.pic, newPic.split(',')[1], `${me.name}: picture for ${name}`); fresh[g.pic] = newPic; }
  await change(`${was ? 'edited' : 'added'} ${name}`, l => { const i = l.findIndex(x => x.id === id); if (i >= 0) l[i] = { ...l[i], ...g }; else if (was) throw Error('Someone else just removed this game.'); else l.unshift({ id, ...g }); return l; }); if (!was && tag) { tag = ''; draw(); }
  toast(practice ? 'Changed here only. Practice mode saves nothing.' : was ? 'Changes saved' : `${name} added`);
});
$('del').onclick = async () => {
  if ($('del').textContent !== 'Tap again to remove') { $('del').textContent = 'Tap again to remove'; return; }
  const g = editing; $('del').disabled = true;
  try { await change(`removed ${g.name}`, l => l.filter(x => x.id !== g.id)); $('edit').close(); toast(`${g.name} removed`); } catch (e) { fail('edit', e.message); } $('del').disabled = false;
};
$('page').addEventListener('click', async e => {
  const b = e.target.closest('[data-do]'); if (!b) return; const g = games.find(x => x.id === b.closest('.panel').dataset.id); if (b.dataset.do === 'edit') return form(g);
  const d = b.dataset.do === 'up' ? -1 : 1; b.disabled = true;
  try { await change(`moved ${g.name}`, l => { const i = l.findIndex(x => x.id === g.id), j = i + d; if (i >= 0 && l[j]) [l[i], l[j]] = [l[j], l[i]]; return l; }); $('page').querySelector(`[data-id="${CSS.escape(g.id)}"] [data-do="${b.dataset.do}"]`)?.focus(); } catch (x) { toast(x.message); b.disabled = false; }
});
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

// ---------- start ----------
async function load() {
  try { if (window.C4_PREVIEW) games = structuredClone(window.C4_PREVIEW);
    else try { games = (await pull(null)).list; } // straight from the repository, so edits show at once
    catch { games = await (await fetch('games.json?t=' + Date.now(), { cache: 'no-store' })).json(); } // GitHub is busy: use the site's own copy
    draw(); }
  catch { $('page').innerHTML = '<p class="empty">The games didn\'t load. Check your internet, then refresh.</p>'; }
}
load().then(async () => {
  let m; try { m = JSON.parse(localStorage.getItem(STORE)); } catch {}
  if (m?.key && !window.C4_PREVIEW) try { await enter(m.name, m.key, false); } catch (e) { if (e.status === 401) { try { localStorage.removeItem(STORE); } catch {} } toast(e.message); }
  if (location.hash === '#setup') setup();
});
}
