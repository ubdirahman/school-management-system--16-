"use client"

import { useState } from "react"
import type { Section } from "@/app/page"
import { useSchool } from "@/contexts/SchoolContext"

interface SidebarProps {
  activeSection: Section
  setActiveSection: (section: Section) => void
  setSelectedClass: (classNumber: number | null) => void
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
}

export default function Sidebar({
  activeSection,
  setActiveSection,
  setSelectedClass,
  sidebarOpen,
  setSidebarOpen,
}: SidebarProps) {
  const { settings } = useSchool()
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({})

  const toggleMenu = (menuName: string) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [menuName]: !prev[menuName],
    }))
  }

  const handleSectionChange = (section: Section, classNumber?: number) => {
    setActiveSection(section)
    if (classNumber) {
      setSelectedClass(classNumber)
    }
    setSidebarOpen(false)
  }

  const menuItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: "📊",
      section: "dashboard" as Section,
    },
    {
      id: "students",
      label: "Students",
      icon: "👥",
      submenu: [
        { label: "Manage Students", section: "students" as Section },
        { label: "Student History", section: "student-history" as Section },
      ],
    },
    {
      id: "teachers",
      label: "Teachers",
      icon: "👨‍🏫",
      section: "teachers" as Section,
    },
    {
      id: "examination",
      label: "Examination",
      icon: "📝",
      submenu: [
        { label: "Timetable", section: "exam-timetable" as Section },
        { label: "Enter Results", section: "exam-results" as Section },
      ],
    },
    {
      id: "attendance",
      label: "Attendance",
      icon: "✅",
      submenu: [
        { label: "Students Attendance", section: "student-attendance" as Section },
        { label: "Teachers Attendance", section: "teacher-attendance" as Section },
      ],
    },
    {
      id: "classes",
      label: "Classes",
      icon: "🏫",
      section: "classes" as Section,
      submenu: [
        { label: "Manage Classes", section: "classes" as Section },
        { label: "QUICK CLASS ACCESS", isHeader: true },
        ...Array.from({ length: 12 }, (_, i) => ({
          label: `Class ${i + 1}`,
          section: "class-specific" as Section,
          classNumber: i + 1,
        })),
      ],
    },
    {
      id: "finance",
      label: "Finance",
      icon: "💰",
      section: "finance" as Section,
    },
    {
      id: "reports",
      label: "Reports",
      icon: "📄",
      section: "reports" as Section,
    },
    {
      id: "parent-portal",
      label: "Parent Portal",
      icon: "👨‍👩‍👧‍👦",
      section: "parent-portal" as Section,
    },
    {
      id: "settings",
      label: "Settings",
      icon: "⚙️",
      section: "settings" as Section,
    },
  ]

  return (
    <>
      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-blue-600 text-white transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-blue-500">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">🏫</span>
            <h2 className="text-lg font-semibold">{settings.systemName}</h2>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 rounded-md hover:bg-blue-500">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => (
              <li key={item.id}>
                {item.submenu ? (
                  <div>
                    <button
                      onClick={() => toggleMenu(item.id)}
                      className={`w-full flex items-center justify-between p-2 rounded-md hover:bg-blue-500 transition-colors ${
                        expandedMenus[item.id] ? "bg-blue-500" : ""
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-lg">{item.icon}</span>
                        <span>{item.label}</span>
                      </div>
                      <svg
                        className={`w-4 h-4 transition-transform ${expandedMenus[item.id] ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {expandedMenus[item.id] && (
                      <ul className="mt-2 ml-6 space-y-1">
                        {item.submenu.map((subItem, index) => (
                          <li key={index}>
                            {subItem.isHeader ? (
                              <div className="px-2 py-1 text-xs font-semibold text-blue-200 uppercase tracking-wider">
                                {subItem.label}
                              </div>
                            ) : (
                              <button
                                onClick={() => handleSectionChange(subItem.section, subItem.classNumber)}
                                className={`w-full text-left p-2 rounded-md hover:bg-blue-500 transition-colors ${
                                  activeSection === subItem.section ? "bg-blue-500" : ""
                                }`}
                              >
                                {subItem.label}
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => handleSectionChange(item.section!)}
                    className={`w-full flex items-center space-x-3 p-2 rounded-md hover:bg-blue-500 transition-colors ${
                      activeSection === item.section ? "bg-blue-500" : ""
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  )
}
