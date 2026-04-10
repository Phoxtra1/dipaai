import { VERSION_CONFIG } from "./systemConfig.ts";

export interface VersionResult {
  latestVersion: string;
  minimumSupportedVersion: string;
  recommendedVersion: string;
  updateType: "none" | "recommended" | "required";
  blockAI: boolean;
}

function compareSemver(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return -1;
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return 1;
  }
  return 0;
}

export function validateVersion(appVersion: string, platform: string): VersionResult {
  const config = VERSION_CONFIG[platform] ?? VERSION_CONFIG["web"];

  const { latestVersion, minimumSupportedVersion, recommendedVersion } = config;

  const belowMinimum = compareSemver(appVersion, minimumSupportedVersion) < 0;
  const belowRecommended = compareSemver(appVersion, recommendedVersion) < 0;

  let updateType: VersionResult["updateType"] = "none";
  if (belowMinimum) {
    updateType = "required";
  } else if (belowRecommended) {
    updateType = "recommended";
  }

  return {
    latestVersion,
    minimumSupportedVersion,
    recommendedVersion,
    updateType,
    blockAI: belowMinimum,
  };
}
