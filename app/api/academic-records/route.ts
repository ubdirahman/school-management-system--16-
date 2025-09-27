import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const academicRecords = await prisma.academicRecord.findMany({
      orderBy: { date: "desc" },
      include: {
        student: true,
        schoolClass: true,
      },
    })
    return NextResponse.json(academicRecords)
  } catch (error) {
    console.error("Error fetching academic records:", error)
    return NextResponse.json({ error: "Failed to fetch academic records" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const academicRecord = await prisma.academicRecord.create({
      data: {
        ...data,
        date: new Date(data.date),
      },
    })
    return NextResponse.json(academicRecord)
  } catch (error) {
    console.error("Error creating academic record:", error)
    return NextResponse.json({ error: "Failed to create academic record" }, { status: 500 })
  }
}
