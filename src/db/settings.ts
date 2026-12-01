import { db } from "./database";
import { type Settings } from "./models";

const SETTINGS_KEY = "appSettings";

export async function getSettings() {
    return await db.settings.get(SETTINGS_KEY);
}

export async function updateSettings(settings: Settings) {
    await db.settings.put(settings, SETTINGS_KEY);
}