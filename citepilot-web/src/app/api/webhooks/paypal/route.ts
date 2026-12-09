import { NextResponse } from "next/server";

export async function POST(_request: Request) {
  void _request;
  return NextResponse.json(
    { error: "CitePilot billing is disabled. Formatly manages subscriptions." },
    { status: 410 }
  );
}
