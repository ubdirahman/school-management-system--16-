import { prisma } from "./prisma"
import type { Student, Teacher, SchoolClass, ExamResult, SchoolSettings } from "@prisma/client"

// Student Actions
export async function createStudent(data: {
  fullName: string
  motherName: string
  address: string
  phone: string
  fees: number
  assignedClass: string
  gender: "male" | "female"
}) {
  return await prisma.student.create({
    data,
  })
}

export async function getAllStudents() {
  return await prisma.student.findMany({
    orderBy: { createdAt: "desc" },
  })
}

export async function updateStudent(id: string, data: Partial<Student>) {
  return await prisma.student.update({
    where: { id },
    data,
  })
}

export async function deleteStudent(id: string) {
  return await prisma.student.delete({
    where: { id },
  })
}

// Teacher Actions
export async function createTeacher(data: {
  fullName: string
  address: string
  phone: string
}) {
  return await prisma.teacher.create({
    data,
  })
}

export async function getAllTeachers() {
  return await prisma.teacher.findMany({
    orderBy: { createdAt: "desc" },
  })
}

export async function updateTeacher(id: string, data: Partial<Teacher>) {
  return await prisma.teacher.update({
    where: { id },
    data,
  })
}

export async function deleteTeacher(id: string) {
  return await prisma.teacher.delete({
    where: { id },
  })
}

// School Class Actions
export async function createSchoolClass(data: {
  className: string
  classNumber: number
}) {
  return await prisma.schoolClass.create({
    data,
  })
}

export async function getAllSchoolClasses() {
  return await prisma.schoolClass.findMany({
    orderBy: { classNumber: "asc" },
    include: {
      subjects: {
        include: {
          teacher: true,
        },
      },
    },
  })
}

export async function updateSchoolClass(id: string, data: Partial<SchoolClass>) {
  return await prisma.schoolClass.update({
    where: { id },
    data,
  })
}

export async function deleteSchoolClass(id: string) {
  return await prisma.schoolClass.delete({
    where: { id },
  })
}

// Class Subject Actions
export async function updateClassSubjects(
  className: string,
  subjects: Array<{
    subjectName: string
    teacherPhone: string
  }>,
) {
  // Delete existing subjects for this class
  await prisma.classSubject.deleteMany({
    where: { className },
  })

  // Create new subjects
  if (subjects.length > 0) {
    return await prisma.classSubject.createMany({
      data: subjects.map((subject) => ({
        ...subject,
        className,
      })),
    })
  }
}

export async function getAllClassSubjects() {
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

  return groupedSubjects
}

// Transaction Actions
export async function createTransaction(data: {
  date: string
  description: string
  amount: number
  type: "income" | "expense"
  studentId?: string
  teacherId?: string
}) {
  return await prisma.transaction.create({
    data: {
      ...data,
      date: new Date(data.date),
    },
  })
}

export async function getAllTransactions() {
  return await prisma.transaction.findMany({
    orderBy: { date: "desc" },
    include: {
      student: true,
      teacher: true,
    },
  })
}

export async function deleteTransaction(id: string) {
  return await prisma.transaction.delete({
    where: { id },
  })
}

// Attendance Actions
export async function saveStudentAttendance(data: {
  date: string
  className: string
  attendance: Record<string, boolean>
}) {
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
    present,
  }))

  if (attendanceData.length > 0) {
    await prisma.attendanceStudent.createMany({
      data: attendanceData,
    })
  }

  return attendanceRecord
}

export async function saveTeacherAttendance(data: {
  date: string
  attendance: Record<string, boolean>
}) {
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
    present,
  }))

  if (attendanceData.length > 0) {
    await prisma.attendanceTeacher.createMany({
      data: attendanceData,
    })
  }

  return attendanceRecord
}

export async function getAllStudentAttendance() {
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
  return records.map((record) => ({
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
}

export async function getAllTeacherAttendance() {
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
  return records.map((record) => ({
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
}

// Exam Result Actions
export async function createExamResult(data: {
  studentId: string
  studentName: string
  className: string
  examName: string
  subjects: Array<{ name: string; mark: number }>
  totalMarks: number
  averageMark: number
}) {
  return await prisma.examResult.create({
    data,
  })
}

export async function getAllExamResults() {
  return await prisma.examResult.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      student: true,
      schoolClass: true,
    },
  })
}

export async function updateExamResult(id: string, data: Partial<ExamResult>) {
  return await prisma.examResult.update({
    where: { id },
    data,
  })
}

export async function deleteExamResult(id: string) {
  return await prisma.examResult.delete({
    where: { id },
  })
}

// Academic Record Actions
export async function createAcademicRecord(data: {
  studentId: string
  studentName: string
  academicYear: string
  fromClass: string
  toClass?: string
  status: "promoted" | "graduated" | "repeated"
  finalGrade: number
  rank: number
  date: string
  notes?: string
}) {
  return await prisma.academicRecord.create({
    data: {
      ...data,
      date: new Date(data.date),
    },
  })
}

export async function getAllAcademicRecords() {
  return await prisma.academicRecord.findMany({
    orderBy: { date: "desc" },
    include: {
      student: true,
      schoolClass: true,
    },
  })
}

// Settings Actions
export async function getSchoolSettings() {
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
        defaultFeeAmount: 7,
        address: "",
      },
    })
  }

  return settings
}

export async function updateSchoolSettings(data: Partial<SchoolSettings>) {
  const existingSettings = await prisma.schoolSettings.findFirst()

  if (existingSettings) {
    return await prisma.schoolSettings.update({
      where: { id: existingSettings.id },
      data,
    })
  } else {
    return await prisma.schoolSettings.create({
      data: data as any,
    })
  }
}
