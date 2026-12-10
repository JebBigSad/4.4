import { getSettings } from "./settings.js";

export async function getClips() {
  const { clips = [] } = await chrome.storage.local.get({ clips: [] });
  return clips;
}

export async function addClip(data) {
  const clips = await getClips();
  const settings = await getSettings();
  const exists = clips.some(c => c.url === data.url && c.text === data.text);
  if (exists) return { added: false, reason: "duplicate" };
  const clip = {
    id: crypto.randomUUID(),
    type: data.type,
    text: data.text || "",
    title: data.title || "",
    url: data.url || "",
    createdAt: Date.now(),
    read: false
  };
  let next = [clip, ...clips];
  if (next.length > settings.maxItems) next = next.slice(0, settings.maxItems);
  await chrome.storage.local.set({ clips: next });
  return { added: true };
}

export async function removeClip(id) {
  const clips = await getClips();
  await chrome.storage.local.set({ clips: clips.filter(c => c.id !== id) });
}

export async function toggleClipRead(id) {
  const clips = await getClips();
  const next = clips.map(c => c.id === id ? { ...c, read: !c.read } : c);
  await chrome.storage.local.set({ clips: next });
}

export async function clearReadClips() {
  const clips = await getClips();
  await chrome.storage.local.set({ clips: clips.filter(c => !c.read) });
}

export { getSettings, saveSettings } from './settings.js';
