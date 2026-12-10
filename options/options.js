import { getSettings, saveSettings } from "../utils/settings.js";

const form = document.getElementById("form");
const status = document.getElementById("status");

document.addEventListener("DOMContentLoaded", async () => {
  const s = await getSettings();
  document.getElementById("badgeColor").value = s.badgeColor;
  document.getElementById("maxItems").value = s.maxItems;
  document.getElementById("autoMarkRead").checked = s.autoMarkRead;
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const settings = {
    badgeColor: document.getElementById("badgeColor").value,
    maxItems: Math.max(10, Math.min(200, Number(document.getElementById("maxItems").value) || 50)),
    autoMarkRead: document.getElementById("autoMarkRead").checked
  };
  await saveSettings(settings);
  status.textContent = "Сохранено";
  setTimeout(() => { status.textContent = ""; }, 2000);
});
