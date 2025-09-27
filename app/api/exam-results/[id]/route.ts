import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const data = await request.json()
    const examResult = await prisma.examResult.update({
      where: { id: params.id },
      data,
    })
    return NextResponse.json(examResult)
  } catch (error) {
    console.error("Error updating exam result:", error)
    return NextResponse.json({ error: "Failed to update exam result" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.examResult.delete({
      where: { id: params.id },
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting exam result:", error)
    return NextResponse.json({ error: "Failed to delete exam result" }, { status: 500 })
  }
}
