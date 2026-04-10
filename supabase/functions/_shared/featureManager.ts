import { FEATURE_FLAGS, KILL_SWITCH } from "./systemConfig.ts";

export function getFeatureFlags(userPlan: string): Record<string, boolean> {
  const baseFlags = { ...(FEATURE_FLAGS[userPlan] ?? FEATURE_FLAGS["free"]) };

  // Remove features disabled by kill switch
  for (const feature of KILL_SWITCH.disabledFeatures) {
    if (feature in baseFlags) {
      baseFlags[feature] = false;
    }
  }

  return baseFlags;
}
