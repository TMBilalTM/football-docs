import { NextResponse } from "next/server";
import { searchFixtures } from "@/lib/api-football";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";

  if (!query.trim()) {
    return NextResponse.json({ matches: [] });
  }

  try {
    const matches = await searchFixtures(query);
    return NextResponse.json({ matches });
  } catch (error) {
    console.error("/api/search failed", error);
    return NextResponse.json({ error: "Arama yapılamadı" }, { status: 500 });
  }
}
