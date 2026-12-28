const $ = id => document.getElementById(id);
let links = [], current;

const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
async function api(path, options) {
  const res = await fetch(path, options).catch(() => { throw Error("Can't reach the server. Try again."); });
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) throw Error(data?.error || "Request failed. Try again.");
  return data;
}
async function copy(text, button) {
  const label = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; }
  catch { prompt("Copy this link:", text); }
  setTimeout(() => button.textContent = label, 1500);
}
function render() {
  const q = $("search").value.toLowerCase(), sort = $("sort").value;
  const rows = links.filter(l => (l.short + l.url).toLowerCase().includes(q));
  if (sort === "old") rows.reverse();
  if (sort === "top") rows.sort((a, b) => b.clicks - a.clicks);
  $("list").replaceChildren(...rows.map(l => {
    const copyBtn = el("button", {className: "quiet", textContent: "Copy", onclick: () => copy(l.short, copyBtn)});
    return el("li", {},
      el("div", {style: "min-width:0"},
        el("a", {href: l.short, target: "_blank", rel: "noopener", textContent: "/" + l.code}),
        el("p", {className: "cut", title: l.url, textContent: l.url}),
        el("small", {textContent: `${new Date(l.created).toLocaleDateString()}, ${l.clicks} clicks`})),
      el("div", {className: "actions"}, copyBtn,
        el("a", {href: l.short, target: "_blank", rel: "noopener", textContent: "Open"}),
        el("a", {href: `/qr/${l.code}.svg`, target: "_blank", textContent: "QR"}),
        el("button", {className: "quiet", textContent: "Delete", onclick: () => remove(l.code)})));
  }));
  if (!rows.length) $("list").append(el("li", {textContent: links.length ? "No links match your search." : "No links yet. Paste a URL above to make your first."}));
  const total = links.reduce((n, l) => n + l.clicks, 0);
  $("totals").textContent = `${links.length} links, ${total} total clicks`;
  const top = links.filter(l => l.clicks).sort((a, b) => b.clicks - a.clicks).slice(0, 5);
  $("chart").replaceChildren(...top.map(l => el("li", {},
    el("span", {className: "cut", textContent: "/" + l.code}),
    el("meter", {max: top[0].clicks, value: l.clicks}),
    el("span", {textContent: l.clicks}))));
}
async function load() {
  try { links = await api("/api/links"); render(); }
  catch (e) { $("list").replaceChildren(el("li", {textContent: e.message})); }
  $("list").removeAttribute("aria-busy");
}
function remove(code) {
  const box = $("confirm");
  box.returnValue = "";
  box.onclose = async () => {
    if (box.returnValue !== "yes") return;
    try {
      await api("/api/links/" + code, {method: "DELETE"});
      if (current?.code === code) $("result").hidden = true;
      await load();
    } catch (e) { alert(e.message); }
  };
  box.showModal();
}
$("form").onsubmit = async e => {
  e.preventDefault();
  $("msg").textContent = ""; $("go").disabled = true; $("go").textContent = "Shortening";
  try {
    current = await api("/api/links", {method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({url: $("url").value, alias: $("alias").value})});
    Object.assign($("short"), {href: current.short, textContent: current.short});
    $("original").textContent = current.url; $("qr").href = `/qr/${current.code}.svg`;
    $("result").hidden = false;
    await load();
  } catch (err) { $("msg").textContent = err.message; }
  $("go").disabled = false; $("go").textContent = "Shorten link";
};
$("paste").onclick = async () => {
  try { $("url").value = await navigator.clipboard.readText(); }
  catch { $("msg").textContent = "Paste with Ctrl+V or long-press the field."; }
  $("url").focus();
};
$("copy").onclick = () => copy(current.short, $("copy"));
$("again").onclick = () => { $("form").reset(); $("result").hidden = true; $("url").focus(); };
$("search").oninput = $("sort").onchange = render;
$("refresh").onclick = load;
// Magnetic button, adapted from the idea behind React Bits' Magnet
if (matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)").matches) {
  $("go").onpointermove = e => {
    const r = e.target.getBoundingClientRect();
    e.target.style.transform = `translate(${(e.clientX - r.x - r.width / 2) / 8}px,${(e.clientY - r.y - r.height / 2) / 6}px)`;
  };
  $("go").onpointerleave = e => e.target.style.transform = "";
}
const setTheme = t => document.documentElement.dataset.theme = t;
let saved; try { saved = localStorage.theme; } catch {}
setTheme(saved || (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light"));
$("theme").onclick = () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(t); try { localStorage.theme = t; } catch {}
};
load();
