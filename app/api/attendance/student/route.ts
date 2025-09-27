import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const records = await prisma.attendanceRecord.findMany({
      where: {
        className: {
          not: "teachers",
        },
      },
      include: {
        studentAttendance: {
          include: {
            student: true,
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
      attendance: record.studentAttendance.reduce(
        (acc, att) => {
          acc[att.studentId] = att.present
          return acc
        },
        {} as Record<string, boolean>,
      ),
    }))

    return NextResponse.json(transformedRecords)
  } catch (error) {
    console.error("Error fetching student attendance:", error)
    return NextResponse.json({ error: "Failed to fetch student attendance" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const attendanceDate = new Date(data.date)

    // Find or create attendance record
    let attendanceRecord = await prisma.attendanceRecord.findUnique({
      where: {
        date_className: {
          date: attendanceDate,
          className: data.className,
        },
      },
    })

    if (!attendanceRecord) {
      attendanceRecord = await prisma.attendanceRecord.create({
        data: {
          date: attendanceDate,
          className: data.className,
        },
      })
    }

    // Delete existing student attendance for this record
    await prisma.attendanceStudent.deleteMany({
      where: { attendanceRecordId: attendanceRecord.id },
    })

    // Create new attendance records
    const attendanceData = Object.entries(data.attendance).map(([studentId, present]) => ({
      attendanceRecordId: attendanceRecord.id,
      studentId,
      present: present as boolean,
    }))

    if (attendanceData.length > 0) {
      await prisma.attendanceStudent.createMany({
        data: attendanceData,
      })
    }

    return NextResponse.json(attendanceRecord)
  } catch (error) {
    console.error("Error saving student attendance:", error)
    return NextResponse.json({ error: "Failed to save student attendance" }, { status: 500 })
  }
}
