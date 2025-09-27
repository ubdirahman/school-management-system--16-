import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const classes = await prisma.schoolClass.findMany({
      orderBy: { classNumber: "asc" },
      include: {
        subjects: {
          include: {
            teacher: true,
          },
        },
      },
    })
    return NextResponse.json(classes)
  } catch (error) {
    console.error("Error fetching classes:", error)
    return NextResponse.json({ error: "Failed to fetch classes" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const schoolClass = await prisma.schoolClass.create({
      data,
    })
    return NextResponse.json(schoolClass)
  } catch (error) {
    console.error("Error creating class:", error)
    return NextResponse.json({ error: "Failed to create class" }, { status: 500 })
  }
}
