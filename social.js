// Solo Hoops: profiles, avatars and friends. Loaded after the main script (see edits in index.html).
const sb = await new Promise(r => { const w = () => window.sb ? r(window.sb) : setTimeout(w, 50); w(); });
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const BASE = sb.supabaseUrl;
let me = null, P = null, D = { f: [], pm: {}, st: {} }, draft = {}, tab = "profile";

document.head.insertAdjacentHTML("beforeend", `<style>
.sh-av{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;overflow:hidden;background:#2b1750;color:#fff;flex:none;vertical-align:middle}
.sh-av svg{width:100%;height:100%}.sh-av img{width:100%;height:100%;object-fit:cover}
.sh-b{animation:shb .9s ease-in infinite alternate}.sh-sd{transform-box:fill-box;transform-origin:center;animation:shsd .9s ease-in infinite alternate}
.sh-s{transform-box:fill-box;transform-origin:center;animation:shs 2.2s linear infinite}
.sh-f{transform-box:fill-box;transform-origin:center;animation:shf 2s ease-in infinite}.sh-n{transform-box:fill-box;transform-origin:50% 0;animation:shn 2s ease-in infinite}
@keyframes shb{to{transform:translateY(27px)}}@keyframes shsd{from{transform:scale(.6);opacity:.15}to{transform:scale(1);opacity:.4}}@keyframes shs{to{transform:rotate(360deg)}}
@keyframes shf{0%{transform:translateY(0);opacity:1}55%{transform:translateY(38px);opacity:1}80%,100%{transform:translateY(62px);opacity:0}}
@keyframes shn{0%,50%{transform:scale(1)}62%{transform:scale(1.14,1.05)}78%{transform:scale(.94,1)}100%{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){.sh-av *{animation:none!important}}
#shd{max-width:560px}#shd .tabs{display:flex;gap:8px;margin:10px 0}#shd .tabs .ghost.on{background:var(--purple);color:var(--onp);border-color:var(--purple)}
.sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px;margin:10px 0}
.sh-opt{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;border:2px solid var(--line);border-radius:10px;background:none;color:var(--ink);font:14px inherit;cursor:pointer;margin:0;width:auto}
.sh-opt.on{border-color:var(--purple);background:var(--track)}.sh-opt:focus-within,.sh-opt:focus-visible{outline:3px solid var(--orange);outline-offset:2px}
.sh-up{position:relative}.sh-up input{position:absolute;inset:0;opacity:0;cursor:pointer}
.sh-p{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line)}.sh-p .grow{flex:1;min-width:0}.sh-p b,.sh-p .small{display:block;overflow:hidden;text-overflow:ellipsis}
#shd .acts{display:flex;gap:6px}#shd .acts button,#shd .addrow button{width:auto;margin:0;padding:6px 12px;font-size:14px}
#shd .addrow{display:flex;gap:8px;margin:8px 0}#shd .addrow input{flex:1}#shd h3{margin:18px 0 4px}#shp{display:inline-flex;align-items:center;gap:6px}
</style>`);

document.body.insertAdjacentHTML("beforeend", `<dialog id="shd"><div class="hd"><h2 style="margin:0">Profile and friends</h2><button class="ghost" id="shx">Close</button></div>
<div class="tabs"><button class="ghost" data-tab="profile">My profile</button><button class="ghost" data-tab="friends">Friends</button></div><div id="shb"></div></dialog>`);

// ---------- avatars ----------
const BALL = `<circle r="30" fill="#f58a1f" stroke="#7a3a00" stroke-width="3"/><path d="M0-30V30M-30 0H30M-20-21C-6-8-6 8-20 21M20-21C6-8 6 8 20 21" fill="none" stroke="#7a3a00" stroke-width="2.5"/>`;
const ART = {
  "ball-bounce": `<svg viewBox="0 0 100 100"><ellipse class="sh-sd" cx="50" cy="88" rx="20" ry="4"/><g transform="translate(50 36) scale(.8)"><g class="sh-b">${BALL}</g></g></svg>`,
  "ball-spin": `<svg viewBox="0 0 100 100"><g transform="translate(50 50) scale(1.4)"><g class="sh-s">${BALL}</g></g></svg>`,
  hoop: `<svg viewBox="0 0 100 100"><rect x="28" y="6" width="44" height="30" rx="2" fill="#fff"/><rect x="41" y="18" width="18" height="13" fill="none" stroke="#f58a1f" stroke-width="2"/><circle class="sh-f" cx="50" cy="12" r="7" fill="#f58a1f" stroke="#7a3a00" stroke-width="1.5"/><g class="sh-n" stroke="#fff" stroke-width="1.5" fill="none"><path d="M34 46L41 76M42 47L46 78M50 48V79M58 47L54 78M66 46L59 76M37 58H63M40 68H60"/></g><ellipse cx="50" cy="46" rx="17" ry="4.5" fill="none" stroke="#f58a1f" stroke-width="3"/></svg>`
};
ART["ball-bounce"] = ART["ball-bounce"].replace('rx="20" ry="4"', 'rx="20" ry="4" fill="#000"');
const AVS = [["ball-bounce", "Bouncing ball"], ["ball-spin", "Spinning ball"], ["hoop", "Swish"]];
const av = (p, sz = 44, fallback = "?") => {
  let inner;
  if (p?.avatar_type === "photo" && p.avatar_url?.startsWith(BASE)) inner = `<img src="${esc(p.avatar_url)}" alt="">`;
  else if (ART[p?.avatar_type]) inner = ART[p.avatar_type];
  else inner = `<b>${esc(((p?.username || fallback)[0] || "?").toUpperCase())}</b>`;
  return `<span class="sh-av" style="width:${sz}px;height:${sz}px">${inner}</span>`;
};

// ---------- session and header button ----------
async function load() {
  me = (await sb.auth.getSession()).data.session?.user || null;
  P = me ? (await sb.from("profiles").select("*").eq("user_id", me.id).maybeSingle()).data : null;
  paint();
}
function paint() {
  const a = $("#acct"); if (!a) return;
  a.querySelector("#shp")?.remove();
  if (!me) return;
  const b = document.createElement("button");
  b.id = "shp"; b.className = "ghost";
  b.innerHTML = av(P, 24, me.email) + (P ? esc(P.username) : "Set up profile");
  b.onclick = openDlg; a.prepend(b);
}
new MutationObserver(() => { if (me && !$("#acct #shp")) paint(); }).observe($("#acct"), { childList: true });
sb.auth.onAuthStateChange(() => setTimeout(load, 0));

// ---------- dialog ----------
function openDlg() {
  draft = { username: P?.username || "", avatar_type: P?.avatar_type || "ball-bounce", avatar_url: P?.avatar_url || null };
  tab = P ? "friends" : "profile";
  $("#shd").showModal(); render();
}
$("#shx").onclick = () => $("#shd").close();
$("#shd .tabs").onclick = e => { const t = e.target.dataset?.tab; if (t) { tab = t; render(); } };

async function render() {
  document.querySelectorAll("#shd .tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  if (tab === "profile") return profileTab();
  if (!P) { $("#shb").innerHTML = `<p>Create your profile first so friends can find you.</p>`; return; }
  $("#shb").innerHTML = `<p class="small">Loading...</p>`;
  const { data: f } = await sb.from("friendships").select("*");
  const ids = [...new Set((f || []).map(r => r.requester === me.id ? r.addressee : r.requester))];
  const pr = ids.length ? (await sb.from("profiles").select("*").in("user_id", ids)).data || [] : [];
  const st = (await sb.rpc("friend_stats")).data || [];
  D = { f: f || [], pm: Object.fromEntries(pr.map(p => [p.user_id, p])), st: Object.fromEntries(st.map(s => [s.friend_id, s])) };
  friendsTab();
}

function profileTab() {
  const photoOn = draft.avatar_type === "photo";
  $("#shb").innerHTML = `<div style="text-align:center;margin:8px 0">${av(draft, 96, me.email)}</div>
  <div class="sh-grid">${AVS.map(([k, n]) => `<button type="button" class="sh-opt ${draft.avatar_type === k ? "on" : ""}" data-k="${k}" aria-pressed="${draft.avatar_type === k}">${av({ avatar_type: k }, 56)}<span>${n}</span></button>`).join("")}
  <div class="sh-opt sh-up ${photoOn ? "on" : ""}">${draft.avatar_url ? av({ avatar_type: "photo", avatar_url: draft.avatar_url }, 56) : `<span class="sh-av" style="width:56px;height:56px;font-size:26px">+</span>`}<span>${draft.avatar_url ? "Change photo" : "Upload photo"}</span><input type="file" id="shf" accept="image/*" aria-label="Upload a profile photo"></div></div>
  <label class="lbl" for="shu">Username</label><input id="shu" value="${esc(draft.username)}" maxlength="20" autocomplete="off" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)">
  <div class="small">3 to 20 lowercase letters, numbers or underscores. Friends find you by this name.</div>
  <button id="shs">Save profile</button><div id="shm" class="small" role="status" style="margin-top:8px"></div>`;
  $("#shu").oninput = e => draft.username = e.target.value;
  $("#shb").querySelectorAll(".sh-opt[data-k]").forEach(b => b.onclick = () => { draft.avatar_type = b.dataset.k; profileTab(); });
  $("#shf").onchange = e => uploadPhoto(e.target.files[0]);
  $("#shs").onclick = saveProfile;
}
const say = (t, bad) => { const m = $("#shm"); if (m) { m.textContent = t; m.style.color = bad ? "var(--lo)" : "var(--hi)"; } };

async function uploadPhoto(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) return say("Choose an image file.", 1);
  say("Uploading...");
  try {
    const bmp = await createImageBitmap(file), s = Math.min(bmp.width, bmp.height), c = document.createElement("canvas");
    c.width = c.height = 256;
    c.getContext("2d").drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .85)), path = `${me.id}/avatar.jpg`;
    const { error } = await sb.storage.from("avatars").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
    if (error) throw error;
    draft.avatar_url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?v=" + Date.now();
    draft.avatar_type = "photo"; profileTab(); say("Photo ready. Press Save profile to keep it.");
  } catch (e) { say("Could not upload that photo. " + (e.message || ""), 1); }
}

async function saveProfile() {
  const username = draft.username.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return say("Username must be 3 to 20 lowercase letters, numbers or underscores.", 1);
  if (draft.avatar_type === "photo" && !draft.avatar_url) return say("Upload a photo or pick another avatar.", 1);
  const row = { user_id: me.id, username, avatar_type: draft.avatar_type, avatar_url: draft.avatar_type === "photo" ? draft.avatar_url : null };
  const { data, error } = await sb.from("profiles").upsert(row, { onConflict: "user_id" }).select().single();
  if (error) return say(error.code === "23505" ? "That username is taken. Try another." : error.message, 1);
  P = data; draft.username = username; paint(); say("Saved.");
}

// ---------- friends ----------
function person(id, extra) {
  const p = D.pm[id], s = D.st[id];
  const line = s ? (s.n_sessions ? `${s.n_sessions} session${s.n_sessions > 1 ? "s" : ""}, average ${Math.round(s.avg_score)}, best ${Math.round(s.best_score)}` : "No sessions yet") : "";
  return `<div class="sh-p">${av(p, 44)}<div class="grow"><b>${esc(p?.username || "Player")}</b>${line ? `<span class="small">${esc(line)}</span>` : ""}</div><div class="acts">${extra}</div></div>`;
}
function friendsTab() {
  const other = r => r.requester === me.id ? r.addressee : r.requester,
    inc = D.f.filter(r => r.status === "pending" && r.addressee === me.id),
    out = D.f.filter(r => r.status === "pending" && r.requester === me.id),
    fr = D.f.filter(r => r.status === "accepted");
  const btn = (act, id, label, cls = "ghost") => `<button class="${cls}" data-act="${act}" data-id="${id}">${label}</button>`;
  $("#shb").innerHTML = `<label class="lbl" for="shn">Add a friend by username</label>
  <div class="addrow"><input id="shn" maxlength="20" autocomplete="off" placeholder="username" style="padding:9px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)"><button id="sha">Send request</button></div><div id="shm" class="small" role="status"></div>
  ${inc.length ? `<h3>Requests for you</h3>` + inc.map(r => person(r.requester, btn("accept", r.id, "Accept", "alt") + btn("del", r.id, "Decline"))).join("") : ""}
  <h3>Friends</h3>${fr.length ? fr.map(r => person(other(r), btn("del", r.id, "Remove"))).join("") : `<p class="small">No friends yet. Send a request using a friend's username.</p>`}
  ${out.length ? `<h3>Sent requests</h3>` + out.map(r => person(r.addressee, btn("del", r.id, "Cancel"))).join("") : ""}`;
  $("#sha").onclick = sendRequest;
  $("#shn").onkeydown = e => { if (e.key === "Enter") sendRequest(); };
  $("#shb").querySelectorAll("[data-act]").forEach(b => b.onclick = async () => {
    b.disabled = true;
    const q = b.dataset.act === "accept" ? sb.from("friendships").update({ status: "accepted" }).eq("id", b.dataset.id) : sb.from("friendships").delete().eq("id", b.dataset.id);
    const { error } = await q; if (error) say(error.message, 1); else render();
  });
}
async function sendRequest() {
  const u = $("#shn").value.trim().toLowerCase();
  if (!u) return;
  const { data: t } = await sb.from("profiles").select("user_id").eq("username", u).maybeSingle();
  if (!t) return say("No player has that username.", 1);
  if (t.user_id === me.id) return say("That is your own username.", 1);
  const ex = D.f.find(r => r.requester === t.user_id || r.addressee === t.user_id);
  if (ex) {
    if (ex.status === "pending" && ex.addressee === me.id) { await sb.from("friendships").update({ status: "accepted" }).eq("id", ex.id); return render(); }
    return say(ex.status === "accepted" ? "You are already friends." : "You already sent that request.", 1);
  }
  const { error } = await sb.from("friendships").insert({ addressee: t.user_id });
  if (error) return say(error.message, 1);
  await render(); say("Request sent to " + u + ".");
}

load();
