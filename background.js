import { addClip, getClips } from "./utils/storage.js";
import { getSettings } from "./utils/settings.js";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "save-selection",
      title: "Сохранить цитату в Web Clipper",
      contexts: ["selection"]
    });
    chrome.contextMenus.create({
      id: "save-page",
      title: "Сохранить страницу в Web Clipper",
      contexts: ["page"]
    });
  });
  updateBadge();
});

chrome.runtime.onStartup.addListener(() => {
  updateBadge();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "save-selection" && info.selectionText) {
    const res = await addClip({
      type: "quote",
      text: info.selectionText,
      title: tab?.title || "",
      url: tab?.url || ""
    });
    flashBadge(res.added ? "OK" : "DUP");
  }
  if (info.menuItemId === "save-page" && tab) {
    const res = await addClip({
      type: "page",
      text: "",
      title: tab.title || "",
      url: tab.url || ""
    });
    flashBadge(res.added ? "OK" : "DUP");
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "save-current-tab") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("edge://")) return;
  const res = await addClip({ type: "page", text: "", title: tab.title || "", url: tab.url || "" });
  flashBadge(res.added ? "OK" : "DUP");
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.clips) updateBadge();
  if (areaName === "sync" && changes.settings) {
    updateBadge();
    if (changes.settings.newValue?.badgeColor) {
      chrome.action.setBadgeBackgroundColor({ color: changes.settings.newValue.badgeColor });
    }
  }
});

async function updateBadge() {
  const clips = await getClips();
  const settings = await getSettings();
  const unread = clips.filter(c => !c.read).length;
  await chrome.action.setBadgeBackgroundColor({ color: settings.badgeColor });
  if (unread === 0) {
    await chrome.action.setBadgeText({ text: "" });
  } else {
    await chrome.action.setBadgeText({ text: unread > 99 ? "99+" : String(unread) });
  }
}

async function flashBadge(label) {
  await chrome.action.setBadgeText({ text: label });
  setTimeout(updateBadge, 800);
}
