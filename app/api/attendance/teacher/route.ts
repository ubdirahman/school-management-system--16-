import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const records = await prisma.attendanceRecord.findMany({
      where: {
        className: "teachers",
      },
      include: {
        teacherAttendance: {
          include: {
            teacher: true,
          },
        },
      },
      orderBy: { date: "desc" },
    })

    // Transform to match the old format
    const transformedRecords = records.map((record) => ({
      id: record.id,
      date: record.date.toISOString().split("T")[0],
      className: record.className,
      attendance: record.teacherAttendance.reduce(
        (acc, att) => {
          acc[att.teacherId] = att.present
          return acc
        },
        {} as Record<string, boolean>,
      ),
    }))

    return NextResponse.json(transformedRecords)
  } catch (error) {
    console.error("Error fetching teacher attendance:", error)
    return NextResponse.json({ error: "Failed to fetch teacher attendance" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const attendanceDate = new Date(data.date)

    // Find or create attendance record for teachers
    let attendanceRecord = await prisma.attendanceRecord.findUnique({
      where: {
        date_className: {
          date: attendanceDate,
          className: "teachers",
        },
      },
    })

    if (!attendanceRecord) {
      attendanceRecord = await prisma.attendanceRecord.create({
        data: {
          date: attendanceDate,
          className: "teachers",
        },
      })
    }

    // Delete existing teacher attendance for this record
    await prisma.attendanceTeacher.deleteMany({
      where: { attendanceRecordId: attendanceRecord.id },
    })

    // Create new attendance records
    const attendanceData = Object.entries(data.attendance).map(([teacherId, present]) => ({
      attendanceRecordId: attendanceRecord.id,
      teacherId,
      present: present as boolean,
    }))

    if (attendanceData.length > 0) {
      await prisma.attendanceTeacher.createMany({
        data: attendanceData,
      })
    }

    return NextResponse.json(attendanceRecord)
  } catch (error) {
    console.error("Error saving teacher attendance:", error)
    return NextResponse.json({ error: "Failed to save teacher attendance" }, { status: 500 })
  }
}
