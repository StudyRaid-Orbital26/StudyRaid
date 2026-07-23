import AsyncStorage from "@react-native-async-storage/async-storage";

import type { GroupRaidTarget, PendingGroupContribution } from "../types/cooperative";

const targetKey = "studyraid.groupRaidTarget";
const pendingKey = "studyraid.pendingGroupContribution";

export async function loadGroupRaidTarget() {
  return readJson<GroupRaidTarget>(targetKey);
}

export async function saveGroupRaidTarget(target: GroupRaidTarget | null) {
  await writeJson(targetKey, target);
}

export async function loadPendingGroupContribution() {
  return readJson<PendingGroupContribution>(pendingKey);
}

export async function savePendingGroupContribution(pending: PendingGroupContribution | null) {
  await writeJson(pendingKey, pending);
}

async function readJson<T>(key: string): Promise<T | null> {
  const value = await AsyncStorage.getItem(key);
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    await AsyncStorage.removeItem(key);
    return null;
  }
}

async function writeJson(key: string, value: unknown | null) {
  if (value === null) {
    await AsyncStorage.removeItem(key);
  } else {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  }
}
