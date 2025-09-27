import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    let settings = await prisma.schoolSettings.findFirst()

    if (!settings) {
      // Create default settings if none exist
      settings = await prisma.schoolSettings.create({
        data: {
          schoolName: "Demo School",
          systemName: "October Management",
          academicYear: "2024-2025",
          phone: "+1-234-567-8900",
          email: "admin@demoschool.edu",
          currency: "USD",
          defaultFeeAmount: 100,
          address: "",
        },
      })
    }

    return NextResponse.json(settings)
  } catch (error) {
    console.error("Error fetching settings:", error)
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const data = await request.json()
    const existingSettings = await prisma.schoolSettings.findFirst()

    let settings
    if (existingSettings) {
      settings = await prisma.schoolSettings.update({
        where: { id: existingSettings.id },
        data,
      })
    } else {
      settings = await prisma.schoolSettings.create({
        data,
      })
    }

    return NextResponse.json(settings)
  } catch (error) {
    console.error("Error updating settings:", error)
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
  }
}
