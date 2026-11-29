import { NextResponse } from "next/server";
import { connection } from "next/server";

import {
  getResearchUsage,
} from "../../../../lib/research/usage-manager";

export async function GET() {
  await connection();

  return NextResponse.json(
    getResearchUsage()
  );
}
