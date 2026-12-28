const $ = id => document.getElementById(id);
let links = [], current;
const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
async function api(path, options) {
  const res = await fetch(path, options).catch(() => { throw Error("Can't reach the server."); });
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) throw Error(data?.error || "Something failed. Try again.");
  return data;
}
async function copy(text, button) {
  try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; }
  catch { prompt("Copy this link:", text); }
  setTimeout(() => button.textContent = "Copy", 1500);
}
// Rows rise into view as you scroll (idea from React Bits' AnimatedContent)
const watch = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.remove("off"); watch.unobserve(e.target); }
}));
function render() {
  const q = $("search").value.toLowerCase();
  const rows = links.filter(l => (l.short + l.url).toLowerCase().includes(q));
  if ($("sort").value === "top") rows.sort((a, b) => b.clicks - a.clicks);
  $("list").replaceChildren(...rows.map(l => {
    const c = el("button", {textContent: "Copy", onclick: () => copy(l.short, c)});
    const li = el("li", {className: "off"},
      el("div", {}, el("a", {href: l.short, target: "_blank", rel: "noopener", textContent: "/" + l.code}), el("p", {textContent: l.url, title: l.url})),
      el("span", {textContent: `${l.clicks} clicks`}), c,
      el("button", {textContent: "QR", onclick: () => showQR(l)}),
      el("button", {textContent: "Delete", onclick: () => remove(l.code)}));
    watch.observe(li);
    return li;
  }));
  if (!rows.length) $("list").append(el("li", {textContent: links.length ? "No matches." : "Your first link will appear here."}));
  $("count").textContent = links.length;
  $("clicks").textContent = links.reduce((n, l) => n + l.clicks, 0);
}
async function load() {
  try { links = await api("/api/links"); render(); }
  catch (e) { $("list").replaceChildren(el("li", {textContent: e.message})); }
}
function showQR(link) {
  $("qrimg").src = `/qr/${link.code}.svg`;
  $("qrtext").textContent = link.short.replace(/^https?:\/\//, "");
  Object.assign($("qrsave"), {href: $("qrimg").src, download: `tinylink-${link.code}.svg`});
  $("qrbox").showModal();
}
$("qr").onclick = () => showQR(current);
$("qrbox").onclick = e => { if (e.target === $("qrbox")) $("qrbox").close(); };
function remove(code) {
  const box = $("confirm");
  box.returnValue = "";
  box.onclose = async () => {
    if (box.returnValue !== "yes") return;
    try { await api("/api/links/" + code, {method: "DELETE"}); if (current?.code === code) $("result").hidden = true; await load(); }
    catch (e) { alert(e.message); }
  };
  box.showModal();
}
$("form").onsubmit = async e => {
  e.preventDefault();
  $("msg").textContent = ""; $("result").hidden = true; $("go").disabled = true;
  try {
    current = await api("/api/links", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({url: $("url").value})});
    Object.assign($("short"), {href: current.short, textContent: current.short.replace(/^https?:\/\//, "")});
    $("result").hidden = false;
    await load();
  } catch (err) { $("msg").textContent = err.message; }
  $("go").disabled = false;
};
$("paste").onclick = async () => {
  try { $("url").value = await navigator.clipboard.readText(); }
  catch { $("msg").textContent = "Press Ctrl+V or long-press to paste."; }
  $("url").focus();
};
$("copy").onclick = () => copy(current.short, $("copy"));
$("search").oninput = $("sort").onchange = render;
addEventListener("scroll", () => document.body.style.setProperty("--p", Math.min(scrollY / innerHeight, 1)), {passive: true});
load();
