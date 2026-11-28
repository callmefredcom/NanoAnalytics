import { defineRailway, github, project, service, volume } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "NanoAnalytics";

// This repo deploys to two Railway projects. Apply once per project:
//   railway link --project <FlaskVibe or SUMMERSTOWN182> --environment production
//   railway config plan && railway config apply
export default defineRailway((ctx) => {
  const repo = github("callmefredcom/NanoAnalytics", { branch: "main", checkSuites: false });

  if (ctx.projectName === "SUMMERSTOWN182") {
    const NanoAnalytics = service("NanoAnalytics", {
      source: repo,
      build: { buildEnvironment: "V3", builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
      healthcheck: "/health",
      replicas: { "europe-west4-drams3a": 1 },
      networking: { privateNetworkEndpoint: "nanoanalytics" },
    });
    return project("SUMMERSTOWN182", {
      variables: { managed: false },
      resources: [NanoAnalytics],
    });
  }

  // Each service's /data volume must stay declared: omitting it makes
  // `railway config apply` detach the volume.
  const nanoanalyticsVolume = volume("nanoanalytics-volume", { alerts: { usage: { "100": {}, "80": {}, "95": {} } }, allowOnlineResize: true, region: "europe-west4-drams3a", sizeMB: 50000 });
  const nanotypeclerkVolume = volume("nanotypeclerk-volume", { alerts: { usage: { "100": {}, "80": {}, "95": {} } }, allowOnlineResize: true, region: "europe-west4-drams3a", sizeMB: 50000 });
  const NanoAnalytics = service("NanoAnalytics", {
    source: repo,
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    healthcheck: "/health",
    replicas: { "europe-west4-drams3a": 1 },
    networking: { privateNetworkEndpoint: "nanoanalytics" },
    volumeMounts: { "/data": nanoanalyticsVolume },
  });
  const NanoTypeClerk = service("NanoTypeClerk", {
    source: repo,
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    healthcheck: "/health",
    replicas: { "europe-west4-drams3a": 1 },
    networking: { privateNetworkEndpoint: "affectionate-embrace" },
    volumeMounts: { "/data": nanotypeclerkVolume },
  });
  return project("FlaskVibe", {
    variables: { managed: false },
    resources: [NanoAnalytics, NanoTypeClerk, nanoanalyticsVolume, nanotypeclerkVolume],
  });
});
