import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const examResults = await prisma.examResult.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        student: true,
        schoolClass: true,
      },
    })
    return NextResponse.json(examResults)
  } catch (error) {
    console.error("Error fetching exam results:", error)
    return NextResponse.json({ error: "Failed to fetch exam results" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const examResult = await prisma.examResult.create({
      data,
    })
    return NextResponse.json(examResult)
  } catch (error) {
    console.error("Error creating exam result:", error)
    return NextResponse.json({ error: "Failed to create exam result" }, { status: 500 })
  }
}
