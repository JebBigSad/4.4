import { getClips, addClip, removeClip, toggleClipRead, clearReadClips, getSettings } from "../utils/storage.js";

const list = document.getElementById("list");
const searchInput = document.getElementById("search");
const filterSelect = document.getElementById("filter");
const msg = document.getElementById("msg");

let clips = [];

function message(text) {
  msg.textContent = text;
  setTimeout(() => { msg.textContent = ""; }, 2500);
}

function matches(clip) {
  const q = searchInput.value.toLowerCase();
  const f = filterSelect.value;
  if (f === "unread" && clip.read) return false;
  if (f === "quotes" && clip.type !== "quote") return false;
  if (!q) return true;
  return (clip.text + " " + clip.title + " " + clip.url).toLowerCase().includes(q);
}

async function render() {
  clips = await getClips();
  list.textContent = "";
  clips.filter(matches).forEach(clip => {
    const li = document.createElement("li");
    li.dataset.id = clip.id;

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = clip.type === "quote" ? "Цитата" : "Страница";
    li.appendChild(badge);

    if (clip.read) {
      const r = document.createElement("span");
      r.textContent = "прочитано";
      li.appendChild(r);
    }

    const main = document.createElement("div");
    main.className = "clip-text";
    if (clip.type === "quote") {
      main.textContent = clip.text;
    } else {
      const a = document.createElement("a");
      a.href = "#";
      a.className = "open";
      a.textContent = clip.title || clip.url;
      main.appendChild(a);
    }
    li.appendChild(main);

    const meta = document.createElement("div");
    meta.className = "meta";
    let host = "";
    try { host = new URL(clip.url).hostname; } catch (e) { host = ""; }
    meta.textContent = host + " · " + new Date(clip.createdAt).toLocaleString();
    li.appendChild(meta);

    const actions = document.createElement("div");
    const toggle = document.createElement("button");
    toggle.dataset.action = "toggle";
    toggle.textContent = clip.read ? "Не прочитано" : "Прочитано";
    const copy = document.createElement("button");
    copy.dataset.action = "copy";
    copy.textContent = "Копировать";
    const del = document.createElement("button");
    del.dataset.action = "delete";
    del.textContent = "Удалить";
    actions.append(toggle, copy, del);
    li.appendChild(actions);

    list.appendChild(li);
  });
}

list.addEventListener("click", async (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  const clip = clips.find(c => c.id === li.dataset.id);
  if (!clip) return;

  if (e.target.classList.contains("open")) {
    await chrome.tabs.create({ url: clip.url });
    const settings = await getSettings();
    if (settings.autoMarkRead && !clip.read) await toggleClipRead(clip.id);
    render();
    return;
  }

  const action = e.target.dataset.action;
  if (action === "toggle") {
    await toggleClipRead(clip.id);
    render();
  } else if (action === "copy") {
    await navigator.clipboard.writeText(clip.type === "quote" ? clip.text : clip.url);
    message("Скопировано");
  } else if (action === "delete") {
    await removeClip(clip.id);
    render();
  }
});

document.getElementById("save-tab").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("edge://")) {
    message("Системные страницы сохранить нельзя");
    return;
  }
  const res = await addClip({ type: "page", text: "", title: tab.title || "", url: tab.url || "" });
  message(res.added ? "Сохранено" : "Уже есть в списке");
  render();
});

document.getElementById("clear-read").addEventListener("click", async () => {
  await clearReadClips();
  render();
});

document.getElementById("export-json").addEventListener("click", async () => {
  const data = await getClips();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "web-clipper-export.json";
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("open-options").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

searchInput.addEventListener("input", render);
filterSelect.addEventListener("change", render);

render();
