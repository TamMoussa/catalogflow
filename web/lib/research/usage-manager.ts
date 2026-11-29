import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
} from "node:fs";

import path from "node:path";
import { randomUUID } from "node:crypto";
import { estimateSearchCost } from "./smart-search";

interface UsageState {
  day: string;
  month: string;
  dailyRequests: number;
  monthlyRequests: number;
}

const DIRECTORY = path.join(
  process.cwd(),
  ".research-data"
);

const USAGE_FILE = path.join(
  DIRECTORY,
  "usage.json"
);

function getLimit(
  value: string | undefined,
  fallback: number
): number {
  const parsed = Number(value ?? fallback);

  return Number.isFinite(parsed)
    ? Math.max(0, Math.floor(parsed))
    : fallback;
}

function getUsageState(): UsageState {
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  const month = now.slice(0, 7);

  let state: UsageState = {
    day,
    month,
    dailyRequests: 0,
    monthlyRequests: 0,
  };

  if (existsSync(USAGE_FILE)) {
    const saved = JSON.parse(
      readFileSync(USAGE_FILE, "utf8")
    ) as UsageState;

    if (
      typeof saved.day !== "string" ||
      typeof saved.month !== "string" ||
      !Number.isSafeInteger(saved.dailyRequests) ||
      !Number.isSafeInteger(saved.monthlyRequests) ||
      saved.dailyRequests < 0 ||
      saved.monthlyRequests < 0
    ) {
      throw new Error("Invalid research usage data.");
    }

    state = saved;
  }

  if (state.month !== month) {
    state.month = month;
    state.monthlyRequests = 0;
  }

  if (state.day !== day) {
    state.day = day;
    state.dailyRequests = 0;
  }

  return state;
}

function saveUsageState(
  state: UsageState
): void {
  mkdirSync(DIRECTORY, {
    recursive: true,
    mode: 0o700,
  });

  const temporary =
    `${USAGE_FILE}.${randomUUID()}.tmp`;

  writeFileSync(
    temporary,
    JSON.stringify(state, null, 2),
    { encoding: "utf8", mode: 0o600 }
  );

  renameSync(temporary, USAGE_FILE);
}

export function getResearchUsage() {
  const state = getUsageState();

  const dailyLimit = getLimit(
    process.env.RESEARCH_DAILY_LIMIT,
    100
  );

  const monthlyLimit = getLimit(
    process.env.RESEARCH_MONTHLY_LIMIT,
    1000
  );

  const dailyRemaining = Math.max(
    0,
    dailyLimit - state.dailyRequests
  );

  const monthlyRemaining = Math.max(
    0,
    monthlyLimit - state.monthlyRequests
  );

  return {
    dailyLimit,
    monthlyLimit,
    dailyRequests: state.dailyRequests,
    monthlyRequests: state.monthlyRequests,
    dailyRemaining,
    monthlyRemaining,
    estimatedMonthlyCost: estimateSearchCost(
      state.monthlyRequests
    ),
    canSearch:
      dailyRemaining > 0 &&
      monthlyRemaining > 0,
    persistent: true,
    storage: "local",
    timezone: "UTC",
  };
}

export function reserveSearchRequest(): boolean {
  try {
    const usage = getResearchUsage();

    if (!usage.canSearch) return false;

    const state = getUsageState();

    state.dailyRequests += 1;
    state.monthlyRequests += 1;

    saveUsageState(state);

    return true;
  } catch (error) {
    console.error(
      "Research usage storage failed:",
      error
    );

    return false;
  }
}
