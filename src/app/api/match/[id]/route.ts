import { NextResponse } from "next/server";
import { getFixtureDetail } from "@/lib/api-football";

type Params = {
  params: {
    id: string;
  };
};

export async function GET(_request: Request, { params }: Params) {
  const fixtureId = Number(params.id);

  if (Number.isNaN(fixtureId)) {
    return NextResponse.json({ error: "Geçersiz maç kimliği" }, { status: 400 });
  }

  try {
    const match = await getFixtureDetail(fixtureId);
    return NextResponse.json({ match });
  } catch (error) {
    console.error(`/api/match/${fixtureId} failed`, error);
    return NextResponse.json({ error: "Maç detayı getirilemedi" }, { status: 500 });
  }
}
