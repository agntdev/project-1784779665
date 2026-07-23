import type { StorageAdapter } from "grammy";
import { MemorySessionStorage } from "../toolkit/session/memory.js";
import { SEED_STORIES, type Story } from "./stories.js";

export type { Story };

export interface DeliveryEntry {
  userId: number;
  storyId: string;
  timestamp: number;
}

interface GlobalData {
  stories: Story[];
  deliveryLog: DeliveryEntry[];
}

const GLOBAL_KEY = "bot_global";

let _storage: StorageAdapter<GlobalData> | null = null;

function createStorage(): StorageAdapter<GlobalData> {
  const env = typeof process === "undefined" ? {} : process.env;
  if (env.REDIS_URL) {
    // Lazy-load Redis storage to avoid Node-only imports in Workers bundle
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require("../toolkit/session/redis.js") as typeof import("../toolkit/session/redis.js");
      return mod.defaultRedisStorage<GlobalData>(env.REDIS_URL);
    } catch {
      // Fall back to in-memory if Redis unavailable
    }
  }
  return new MemorySessionStorage<GlobalData>();
}

export function getStorage(): StorageAdapter<GlobalData> {
  if (!_storage) _storage = createStorage();
  return _storage;
}

export function resetStorage(): void {
  _storage = null;
}

export async function getGlobalData(): Promise<GlobalData> {
  const storage = getStorage();
  let data = await storage.read(GLOBAL_KEY);
  if (!data || !data.stories || data.stories.length === 0) {
    data = { stories: [...SEED_STORIES], deliveryLog: [] };
    await storage.write(GLOBAL_KEY, data);
  }
  return data;
}

export async function getStories(): Promise<Story[]> {
  const data = await getGlobalData();
  return data.stories;
}

export async function addStory(story: Story): Promise<void> {
  const data = await getGlobalData();
  data.stories.push(story);
  await getStorage().write(GLOBAL_KEY, data);
}

export async function addDelivery(entry: DeliveryEntry): Promise<void> {
  const data = await getGlobalData();
  data.deliveryLog.push(entry);
  await getStorage().write(GLOBAL_KEY, data);
}

export async function getDeliveryLog(): Promise<DeliveryEntry[]> {
  const data = await getGlobalData();
  return data.deliveryLog;
}

export function now(): number {
  return Date.now();
}
