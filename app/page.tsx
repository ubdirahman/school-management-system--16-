"use client"

import { useState } from "react"
import { SchoolProvider } from "@/contexts/SchoolContext"
import Sidebar from "@/components/Sidebar"
import Dashboard from "@/components/Dashboard"
import StudentManagement from "@/components/StudentManagement"
import StudentHistory from "@/components/StudentHistory"
import TeacherManagement from "@/components/TeacherManagement"
import ExamManagement from "@/components/ExamManagement"
import AttendanceManagement from "@/components/AttendanceManagement"
import ClassManagement from "@/components/ClassManagement"
import FinanceManagement from "@/components/FinanceManagement"
import Reports from "@/components/Reports"
import ParentPortal from "@/components/ParentPortal"
import Settings from "@/components/Settings"
import NotificationBanner from "@/components/NotificationBanner"

export type Section =
  | "dashboard"
  | "students"
  | "student-history"
  | "teachers"
  | "exam-timetable"
  | "exam-results"
  | "student-attendance"
  | "teacher-attendance"
  | "classes"
  | "class-specific"
  | "finance"
  | "reports"
  | "parent-portal"
  | "settings"

export default function Home() {
  const [activeSection, setActiveSection] = useState<Section>("dashboard")
  const [selectedClass, setSelectedClass] = useState<number | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const renderSection = () => {
    switch (activeSection) {
      case "dashboard":
        return <Dashboard />
      case "students":
        return <StudentManagement />
      case "student-history":
        return <StudentHistory />
      case "teachers":
        return <TeacherManagement />
      case "exam-timetable":
        return <ExamManagement section="timetable" />
      case "exam-results":
        return <ExamManagement section="results" />
      case "student-attendance":
        return <AttendanceManagement type="student" />
      case "teacher-attendance":
        return <AttendanceManagement type="teacher" />
      case "classes":
        return <ClassManagement />
      case "class-specific":
        return <ClassManagement classNumber={selectedClass} />
      case "finance":
        return <FinanceManagement />
      case "reports":
        return <Reports />
      case "parent-portal":
        return <ParentPortal />
      case "settings":
        return <Settings />
      default:
        return <Dashboard />
    }
  }

  return (
    <SchoolProvider>
      <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          setSelectedClass={setSelectedClass}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Mobile sidebar toggle */}
          <div className="lg:hidden">
            <button
              onClick={() => setSidebarOpen(true)}
              className="fixed top-4 left-4 z-50 p-2 bg-blue-600 text-white rounded-md shadow-lg"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

          <main className="flex-1 overflow-y-auto p-4 lg:p-6">{renderSection()}</main>
        </div>

        <NotificationBanner />
      </div>
    </SchoolProvider>
  )
}
