"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

// Types (keeping the same interface for compatibility)
export interface Student {
  id: string
  fullName: string
  motherName: string
  address: string
  phone: string
  fees: number
  assignedClass: string
  gender: "male" | "female"
  createdAt: string
}

export interface Teacher {
  id: string
  fullName: string
  address: string
  phone: string
  createdAt: string
}

export interface SchoolClass {
  id: string
  className: string
  classNumber: number
  createdAt: string
}

export interface Subject {
  subjectName: string
  teacherPhone: string
}

export interface Transaction {
  id: string
  date: string
  description: string
  amount: number
  type: "income" | "expense"
  studentId?: string
  teacherId?: string
}

export interface AttendanceRecord {
  id: string
  date: string
  className: string
  attendance: Record<string, boolean>
}

export interface ExamResult {
  id: string
  studentId: string
  studentName: string
  className: string
  examName: string
  subjects: Array<{
    name: string
    mark: number
    termMarkForEntry?: number
    finalMarkForEntry?: number
  }>
  totalMarks: number
  averageMark: number
}

export interface ExamTimetableEntry {
  id: string
  className: string
  examName: string
  subject: string
  date: string
  startTime: string
  endTime: string
  room: string
}

export interface AcademicRecord {
  id: string
  studentId: string
  studentName: string
  academicYear: string
  fromClass: string
  toClass: string
  status: "promoted" | "graduated" | "repeated"
  finalGrade: number
  rank: number
  date: string
  notes: string
}

export interface SchoolSettings {
  schoolName: string
  systemName: string
  academicYear: string
  phone: string
  email: string
  currency: string
  defaultFeeAmount: number
  address: string
}

export interface Notification {
  id: string
  message: string
  type: "success" | "error" | "warning" | "info"
  duration?: number
}

interface SchoolContextType {
  // Data
  students: Student[]
  teachers: Teacher[]
  classes: SchoolClass[]
  classSubjects: Record<string, Subject[]>
  transactions: Transaction[]
  studentAttendance: AttendanceRecord[]
  teacherAttendance: AttendanceRecord[]
  examResults: ExamResult[]
  examTimetable: ExamTimetableEntry[]
  academicRecords: AcademicRecord[]
  settings: SchoolSettings
  loading: boolean

  // Actions
  addStudent: (student: Omit<Student, "id" | "createdAt">) => Promise<void>
  updateStudent: (id: string, student: Partial<Student>) => Promise<void>
  deleteStudent: (id: string) => Promise<void>

  addTeacher: (teacher: Omit<Teacher, "id" | "createdAt">) => Promise<void>
  updateTeacher: (id: string, teacher: Partial<Teacher>) => Promise<void>
  deleteTeacher: (id: string) => Promise<void>

  addClass: (schoolClass: Omit<SchoolClass, "id" | "createdAt">) => Promise<void>
  updateClass: (id: string, schoolClass: Partial<SchoolClass>) => Promise<void>
  deleteClass: (id: string) => Promise<void>

  updateClassSubjects: (className: string, subjects: Subject[]) => Promise<void>

  addTransaction: (transaction: Omit<Transaction, "id">) => Promise<void>
  deleteTransaction: (id: string) => Promise<void>

  saveStudentAttendance: (record: Omit<AttendanceRecord, "id">) => Promise<void>
  saveTeacherAttendance: (record: Omit<AttendanceRecord, "id">) => Promise<void>

  addExamResult: (result: Omit<ExamResult, "id">) => Promise<void>
  updateExamResult: (id: string, result: Partial<ExamResult>) => Promise<void>
  deleteExamResult: (id: string) => Promise<void>

  saveExamTimetable: (
    className: string,
    examName: string,
    entries: Omit<ExamTimetableEntry, "id" | "className" | "examName">[],
  ) => Promise<void>
  deleteExamFromTimetable: (id: string) => Promise<void>

  addAcademicRecord: (record: Omit<AcademicRecord, "id">) => Promise<void>

  updateSettings: (settings: Partial<SchoolSettings>) => Promise<void>

  showNotification: (message: string, type?: "success" | "error" | "warning") => void

  // Notifications
  notifications: Notification[]
  addNotification: (notification: Omit<Notification, "id">) => void
  removeNotification: (id: string) => void

  // Refresh data
  refreshData: () => Promise<void>
}

const SchoolContext = createContext<SchoolContextType | undefined>(undefined)

export const useSchool = () => {
  const context = useContext(SchoolContext)
  if (context === undefined) {
    throw new Error("useSchool must be used within a SchoolProvider")
  }
  return context
}

const defaultSettings: SchoolSettings = {
  schoolName: "Demo School",
  systemName: "October Management",
  academicYear: "2024-2025",
  phone: "+1-234-567-8900",
  email: "admin@demoschool.edu",
  currency: "USD",
  defaultFeeAmount: 100,
  address: "",
}

export const SchoolProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [students, setStudents] = useState<Student[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [classSubjects, setClassSubjects] = useState<Record<string, Subject[]>>({})
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [studentAttendance, setStudentAttendance] = useState<AttendanceRecord[]>([])
  const [teacherAttendance, setTeacherAttendance] = useState<AttendanceRecord[]>([])
  const [examResults, setExamResults] = useState<ExamResult[]>([])
  const [examTimetable, setExamTimetable] = useState<ExamTimetableEntry[]>([])
  const [academicRecords, setAcademicRecords] = useState<AcademicRecord[]>([])
  const [settings, setSettings] = useState<SchoolSettings>(defaultSettings)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  // API helper function
  const apiCall = async (url: string, options?: RequestInit) => {
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      ...options,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "API call failed")
    }

    return response.json()
  }

  // Load all data from API
  const refreshData = async () => {
    try {
      setLoading(true)

      const [
        studentsData,
        teachersData,
        classesData,
        classSubjectsData,
        transactionsData,
        studentAttendanceData,
        teacherAttendanceData,
        examResultsData,
        academicRecordsData,
        settingsData,
      ] = await Promise.all([
        apiCall("/api/students"),
        apiCall("/api/teachers"),
        apiCall("/api/classes"),
        apiCall("/api/class-subjects"),
        apiCall("/api/transactions"),
        apiCall("/api/attendance/student"),
        apiCall("/api/attendance/teacher"),
        apiCall("/api/exam-results"),
        apiCall("/api/academic-records"),
        apiCall("/api/settings"),
      ])

      // Transform data to match frontend format
      setStudents(
        studentsData.map((s: any) => ({
          ...s,
          createdAt: new Date(s.createdAt).toISOString(),
        })),
      )

      setTeachers(
        teachersData.map((t: any) => ({
          ...t,
          createdAt: new Date(t.createdAt).toISOString(),
        })),
      )

      setClasses(
        classesData.map((c: any) => ({
          id: c.id,
          className: c.className,
          classNumber: c.classNumber,
          createdAt: new Date(c.createdAt).toISOString(),
        })),
      )

      setClassSubjects(classSubjectsData)

      setTransactions(
        transactionsData.map((t: any) => ({
          id: t.id,
          date: new Date(t.date).toISOString().split("T")[0],
          description: t.description,
          amount: t.amount,
          type: t.type as "income" | "expense",
          studentId: t.studentId || undefined,
          teacherId: t.teacherId || undefined,
        })),
      )

      setStudentAttendance(studentAttendanceData)
      setTeacherAttendance(teacherAttendanceData)

      setExamResults(
        examResultsData.map((r: any) => ({
          id: r.id,
          studentId: r.studentId,
          studentName: r.studentName,
          className: r.className,
          examName: r.examName,
          subjects: r.subjects as any,
          totalMarks: r.totalMarks,
          averageMark: r.averageMark,
        })),
      )

      setAcademicRecords(
        academicRecordsData.map((r: any) => ({
          id: r.id,
          studentId: r.studentId,
          studentName: r.studentName,
          academicYear: r.academicYear,
          fromClass: r.fromClass,
          toClass: r.toClass || "",
          status: r.status as "promoted" | "graduated" | "repeated",
          finalGrade: r.finalGrade,
          rank: r.rank,
          date: new Date(r.date).toISOString().split("T")[0],
          notes: r.notes || "",
        })),
      )

      setSettings({
        schoolName: settingsData.schoolName,
        systemName: settingsData.systemName,
        academicYear: settingsData.academicYear,
        phone: settingsData.phone,
        email: settingsData.email,
        currency: settingsData.currency,
        defaultFeeAmount: settingsData.defaultFeeAmount,
        address: settingsData.address,
      })
    } catch (error) {
      console.error("Error loading data:", error)
      showNotification("Error loading data from database", "error")
    } finally {
      setLoading(false)
    }
  }

  // Load data on mount
  useEffect(() => {
    refreshData()
  }, [])

  // Load client-side only data from localStorage
  useEffect(() => {
    try {
      const storedTimetable = localStorage.getItem("examTimetableData")
      if (storedTimetable) {
        setExamTimetable(JSON.parse(storedTimetable))
      }
    } catch (error) {
      console.error("Failed to load exam timetable from localStorage", error)
    }
  }, [])

  const addNotification = (notification: Omit<Notification, "id">) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
    }
    setNotifications((prev) => [...prev, newNotification])

    // Auto remove after duration
    setTimeout(() => {
      removeNotification(newNotification.id)
    }, notification.duration || 3000)
  }

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((notification) => notification.id !== id))
  }

  const showNotification = (message: string, type: "success" | "error" | "warning" = "success") => {
    addNotification({ message, type })
  }

  // Student actions
  const addStudent = async (studentData: Omit<Student, "id" | "createdAt">) => {
    try {
      await apiCall("/api/students", {
        method: "POST",
        body: JSON.stringify(studentData),
      })
      await refreshData()
      showNotification("Student added successfully!")
    } catch (error) {
      console.error("Error adding student:", error)
      showNotification("Error adding student", "error")
    }
  }

  const updateStudent = async (id: string, studentData: Partial<Student>) => {
    try {
      await apiCall(`/api/students/${id}`, {
        method: "PUT",
        body: JSON.stringify(studentData),
      })
      await refreshData()
      showNotification("Student updated successfully!")
    } catch (error) {
      console.error("Error updating student:", error)
      showNotification("Error updating student", "error")
    }
  }

  const deleteStudent = async (id: string) => {
    try {
      await apiCall(`/api/students/${id}`, {
        method: "DELETE",
      })
      await refreshData()
      showNotification("Student deleted successfully!")
    } catch (error) {
      console.error("Error deleting student:", error)
      showNotification("Error deleting student", "error")
    }
  }

  // Teacher actions
  const addTeacher = async (teacherData: Omit<Teacher, "id" | "createdAt">) => {
    try {
      await apiCall("/api/teachers", {
        method: "POST",
        body: JSON.stringify(teacherData),
      })
      await refreshData()
      showNotification("Teacher added successfully!")
    } catch (error) {
      console.error("Error adding teacher:", error)
      showNotification("Error adding teacher", "error")
    }
  }

  const updateTeacher = async (id: string, teacherData: Partial<Teacher>) => {
    try {
      await apiCall(`/api/teachers/${id}`, {
        method: "PUT",
        body: JSON.stringify(teacherData),
      })
      await refreshData()
      showNotification("Teacher updated successfully!")
    } catch (error) {
      console.error("Error updating teacher:", error)
      showNotification("Error updating teacher", "error")
    }
  }

  const deleteTeacher = async (id: string) => {
    try {
      await apiCall(`/api/teachers/${id}`, {
        method: "DELETE",
      })
      await refreshData()
      showNotification("Teacher deleted successfully!")
    } catch (error) {
      console.error("Error deleting teacher:", error)
      showNotification("Error deleting teacher", "error")
    }
  }

  // Class actions
  const addClass = async (classData: Omit<SchoolClass, "id" | "createdAt">) => {
    try {
      await apiCall("/api/classes", {
        method: "POST",
        body: JSON.stringify(classData),
      })
      await refreshData()
      showNotification("Class added successfully!")
    } catch (error) {
      console.error("Error adding class:", error)
      showNotification("Error adding class", "error")
    }
  }

  const updateClass = async (id: string, classData: Partial<SchoolClass>) => {
    try {
      await apiCall(`/api/classes/${id}`, {
        method: "PUT",
        body: JSON.stringify(classData),
      })
      await refreshData()
      showNotification("Class updated successfully!")
    } catch (error) {
      console.error("Error updating class:", error)
      showNotification("Error updating class", "error")
    }
  }

  const deleteClass = async (id: string) => {
    try {
      await apiCall(`/api/classes/${id}`, {
        method: "DELETE",
      })
      await refreshData()
      showNotification("Class deleted successfully!")
    } catch (error) {
      console.error("Error deleting class:", error)
      showNotification("Error deleting class", "error")
    }
  }

  const updateClassSubjects = async (className: string, subjects: Subject[]) => {
    try {
      await apiCall("/api/class-subjects", {
        method: "POST",
        body: JSON.stringify({ className, subjects }),
      })
      await refreshData()
      showNotification(`Subjects updated for ${className}!`)
    } catch (error) {
      console.error("Error updating class subjects:", error)
      showNotification("Error updating class subjects", "error")
    }
  }

  // Transaction actions
  const addTransaction = async (transactionData: Omit<Transaction, "id">) => {
    try {
      await apiCall("/api/transactions", {
        method: "POST",
        body: JSON.stringify(transactionData),
      })
      await refreshData()
      showNotification("Transaction recorded successfully!")
    } catch (error) {
      console.error("Error adding transaction:", error)
      showNotification("Error recording transaction", "error")
    }
  }

  const deleteTransaction = async (id: string) => {
    try {
      await apiCall(`/api/transactions/${id}`, {
        method: "DELETE",
      })
      await refreshData()
      showNotification("Transaction deleted successfully!")
    } catch (error) {
      console.error("Error deleting transaction:", error)
      showNotification("Error deleting transaction", "error")
    }
  }

  // Attendance actions
  const saveStudentAttendance = async (recordData: Omit<AttendanceRecord, "id">) => {
    try {
      await apiCall("/api/attendance/student", {
        method: "POST",
        body: JSON.stringify(recordData),
      })
      await refreshData()
      showNotification("Student attendance saved successfully!")
    } catch (error) {
      console.error("Error saving student attendance:", error)
      showNotification("Error saving student attendance", "error")
    }
  }

  const saveTeacherAttendance = async (recordData: Omit<AttendanceRecord, "id">) => {
    try {
      await apiCall("/api/attendance/teacher", {
        method: "POST",
        body: JSON.stringify({
          date: recordData.date,
          attendance: recordData.attendance,
        }),
      })
      await refreshData()
      showNotification("Teacher attendance saved successfully!")
    } catch (error) {
      console.error("Error saving teacher attendance:", error)
      showNotification("Error saving teacher attendance", "error")
    }
  }

  // Exam result actions
  const addExamResult = async (resultData: Omit<ExamResult, "id">) => {
    try {
      await apiCall("/api/exam-results", {
        method: "POST",
        body: JSON.stringify(resultData),
      })
      await refreshData()
      showNotification("Exam results saved successfully!")
    } catch (error) {
      console.error("Error saving exam results:", error)
      showNotification("Error saving exam results", "error")
    }
  }

  const updateExamResult = async (id: string, resultData: Partial<ExamResult>) => {
    try {
      await apiCall(`/api/exam-results/${id}`, {
        method: "PUT",
        body: JSON.stringify(resultData),
      })
      await refreshData()
      showNotification("Exam results updated successfully!")
    } catch (error) {
      console.error("Error updating exam results:", error)
      showNotification("Error updating exam results", "error")
    }
  }

  const deleteExamResult = async (id: string) => {
    try {
      await apiCall(`/api/exam-results/${id}`, {
        method: "DELETE",
      })
      await refreshData()
      showNotification("Exam results deleted successfully!")
    } catch (error) {
      console.error("Error deleting exam results:", error)
      showNotification("Error deleting exam results", "error")
    }
  }

  // Exam Timetable actions
  const saveExamTimetable = async (
    className: string,
    examName: string,
    entries: Omit<ExamTimetableEntry, "id" | "className" | "examName">[],
  ) => {
    try {
      // First, remove all existing entries for this specific class and exam name
      const remainingEntries = examTimetable.filter((e) => !(e.className === className && e.examName === examName))

      // Then, add the new entries with generated IDs
      const newEntries: ExamTimetableEntry[] = entries.map((entry) => ({
        ...entry,
        id: `${Date.now()}_${Math.random()}`,
        className,
        examName,
      }))

      const updatedTimetable = [...remainingEntries, ...newEntries]
      setExamTimetable(updatedTimetable)
      localStorage.setItem("examTimetableData", JSON.stringify(updatedTimetable))
      showNotification("Exam timetable saved successfully!")
    } catch (error) {
      console.error("Error saving exam timetable:", error)
      showNotification("Error saving exam timetable", "error")
    }
  }

  const deleteExamFromTimetable = async (id: string) => {
    const updatedTimetable = examTimetable.filter((e) => e.id !== id)
    setExamTimetable(updatedTimetable)
    localStorage.setItem("examTimetableData", JSON.stringify(updatedTimetable))
  }

  // Academic record actions
  const addAcademicRecord = async (recordData: Omit<AcademicRecord, "id">) => {
    try {
      await apiCall("/api/academic-records", {
        method: "POST",
        body: JSON.stringify(recordData),
      })
      await refreshData()
      showNotification("Academic record added successfully!")
    } catch (error) {
      console.error("Error adding academic record:", error)
      showNotification("Error adding academic record", "error")
    }
  }

  // Settings actions
  const updateSettings = async (settingsData: Partial<SchoolSettings>) => {
    try {
      await apiCall("/api/settings", {
        method: "PUT",
        body: JSON.stringify(settingsData),
      })
      await refreshData()
      showNotification("Settings updated successfully!")
    } catch (error) {
      console.error("Error updating settings:", error)
      showNotification("Error updating settings", "error")
    }
  }

  const value: SchoolContextType = {
    students,
    teachers,
    classes,
    classSubjects,
    transactions,
    studentAttendance,
    teacherAttendance,
    examResults,
    examTimetable,
    academicRecords,
    settings,
    loading,
    addStudent,
    updateStudent,
    deleteStudent,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    addClass,
    updateClass,
    deleteClass,
    updateClassSubjects,
    addTransaction,
    deleteTransaction,
    saveStudentAttendance,
    saveTeacherAttendance,
    addExamResult,
    updateExamResult,
    deleteExamResult,
    saveExamTimetable,
    deleteExamFromTimetable,
    addAcademicRecord,
    updateSettings,
    showNotification,
    notifications,
    addNotification,
    removeNotification,
    refreshData,
  }

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>
}
