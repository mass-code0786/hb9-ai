/* eslint-env node */
/* global console, process */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const dockerRequiredMessage =
  "Docker Desktop is required for local PostgreSQL. Install Docker Desktop, open it, then run npm run dev:setup.";

const result = spawnSync("docker", ["--version"], { stdio: "ignore", shell: true });

if (result.status !== 0) {
  console.error(dockerRequiredMessage);
  process.exit(1);
}

const dockerInfo = spawnSync("docker", ["info"], { stdio: "ignore", shell: true });

if (dockerInfo.status !== 0) {
  console.error(dockerRequiredMessage);
  process.exit(1);
}

const envPath = join(process.cwd(), ".env");
const envExamplePath = join(process.cwd(), ".env.example");

if (!existsSync(envPath) && existsSync(envExamplePath)) {
  copyFileSync(envExamplePath, envPath);
}
