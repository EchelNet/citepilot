import { NextResponse } from "next/server";

export async function POST(_request: Request) {
  void _request;
  return NextResponse.json(
    { error: "Manage subscriptions through Formatly." },
    { status: 410 }
  );
}
