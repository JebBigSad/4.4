const DEFAULT_SETTINGS = { badgeColor: "#1f1f1f", maxItems: 50, autoMarkRead: true };

export async function getSettings() {
  const s = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return s;
}

export async function saveSettings(settings) {
  await chrome.storage.sync.set(settings);
}
