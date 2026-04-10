import {
  MODEL_ROUTING,
  MODEL_PROVIDER_MAP,
  KILL_SWITCH,
  MODEL_ROLLOUT,
  AB_TESTING,
} from "./systemConfig.ts";

export interface ModelSelection {
  internalModel: string;
  provider: "lovable" | "openai";
  providerModel: string;
  experiment?: string;
  variant?: string;
}

/**
 * Deterministic hash for rollout/AB assignment.
 * Uses a simple string hash to get a stable 0-99 bucket per userId.
 */
function hashToBucket(userId: string, seed: string): number {
  let hash = 0;
  const str = userId + ":" + seed;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 100;
}

export function getModelForUser(userPlan: string, userId?: string): ModelSelection {
  // 1. Base model from plan
  let internalModel = MODEL_ROUTING[userPlan] ?? MODEL_ROUTING["free"];

  // 2. Check kill switch for disabled models
  if (KILL_SWITCH.disabledModels.includes(internalModel)) {
    // Fall back to free tier model
    internalModel = MODEL_ROUTING["free"];
  }

  // 3. Apply rollout percentage logic (deterministic by userId)
  if (userId) {
    for (const [rolloutModel, config] of Object.entries(MODEL_ROLLOUT)) {
      if (internalModel === config.fallback) {
        const bucket = hashToBucket(userId, rolloutModel);
        if (bucket < config.rolloutPercentage) {
          internalModel = rolloutModel;
        }
      }
    }
  }

  // 4. A/B Testing variant assignment (stable per user)
  let experiment: string | undefined;
  let variant: string | undefined;

  if (AB_TESTING.experiment && userId && Object.keys(AB_TESTING.variants).length > 0) {
    experiment = AB_TESTING.experiment;
    const bucket = hashToBucket(userId, AB_TESTING.experiment);

    // Assign variant based on cumulative weights
    let cumulative = 0;
    const entries = Object.entries(AB_TESTING.variants);
    for (const [variantName, config] of entries) {
      cumulative += config.weight;
      if (bucket < cumulative) {
        variant = variantName;
        internalModel = config.model;
        break;
      }
    }
  }

  // 5. Resolve to actual provider model
  const providerInfo = MODEL_PROVIDER_MAP[internalModel] ?? MODEL_PROVIDER_MAP["odeneho-v1"];

  return {
    internalModel,
    provider: providerInfo.provider,
    providerModel: providerInfo.model,
    experiment,
    variant,
  };
}
