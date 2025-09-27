import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const subjects = await prisma.classSubject.findMany({
      include: {
        teacher: true,
        schoolClass: true,
      },
    })

    // Group by className
    const groupedSubjects: Record<
      string,
      Array<{
        subjectName: string
        teacherPhone: string
      }>
    > = {}

    subjects.forEach((subject) => {
      if (!groupedSubjects[subject.className]) {
        groupedSubjects[subject.className] = []
      }
      groupedSubjects[subject.className].push({
        subjectName: subject.subjectName,
        teacherPhone: subject.teacherPhone,
      })
    })

    return NextResponse.json(groupedSubjects)
  } catch (error) {
    console.error("Error fetching class subjects:", error)
    return NextResponse.json({ error: "Failed to fetch class subjects" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { className, subjects } = await request.json()

    // Delete existing subjects for this class
    await prisma.classSubject.deleteMany({
      where: { className },
    })

    // Create new subjects
    if (subjects.length > 0) {
      await prisma.classSubject.createMany({
        data: subjects.map((subject: any) => ({
          ...subject,
          className,
        })),
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating class subjects:", error)
    return NextResponse.json({ error: "Failed to update class subjects" }, { status: 500 })
  }
}
