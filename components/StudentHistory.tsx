"use client"

import type React from "react"
import { useState, useMemo } from "react"
import { useSchool, type AcademicRecord } from "@/contexts/SchoolContext"

export default function StudentHistory() {
  const { students, classes, academicRecords, addAcademicRecord, updateStudent } = useSchool()
  const [showPromoteForm, setShowPromoteForm] = useState(false)
  const [showGraduationReport, setShowGraduationReport] = useState(false)
  const [showBulkPromotion, setShowBulkPromotion] = useState(false)
  const [filters, setFilters] = useState({
    academicYear: "",
    fromClass: "",
    status: "",
  })
  const [searchTerm, setSearchTerm] = useState("")
  const [formData, setFormData] = useState({
    studentId: "",
    academicYear: new Date().getFullYear().toString(),
    fromClass: "",
    toClass: "",
    status: "promoted" as "promoted" | "graduated" | "repeated",
    finalGrade: 0,
    rank: 1,
    notes: "",
  })

  // Bulk promotion form data
  const [bulkPromotionData, setBulkPromotionData] = useState({
    academicYear: new Date().getFullYear().toString(),
    graduateClass12: true,
    promoteAllOthers: true,
  })

  // Graduation report filters
  const [graduationFilters, setGraduationFilters] = useState({
    year: "",
    className: "",
  })

  const academicYears = useMemo(() => {
    const years = new Set(academicRecords.map((record) => record.academicYear))
    const currentYear = new Date().getFullYear()
    for (let i = currentYear - 5; i <= currentYear + 1; i++) {
      years.add(i.toString())
    }
    return Array.from(years).sort().reverse()
  }, [academicRecords])

  const filteredRecords = useMemo(() => {
    return academicRecords.filter((record) => {
      const matchesSearch = record.studentName.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesYear = !filters.academicYear || record.academicYear === filters.academicYear
      const matchesClass = !filters.fromClass || record.fromClass === filters.fromClass
      const matchesStatus = !filters.status || record.status === filters.status
      return matchesSearch && matchesYear && matchesClass && matchesStatus
    })
  }, [academicRecords, searchTerm, filters])

  // Graduation report data - Class progression tracking
  const graduationReportData = useMemo(() => {
    const filteredGraduation = academicRecords.filter((record) => {
      const matchesYear = !graduationFilters.year || record.academicYear === graduationFilters.year
      const matchesClass = !graduationFilters.className || record.fromClass === graduationFilters.className
      return matchesYear && matchesClass
    })

    // Create class progression tracking from Class 1 to Class 12
    const classProgression: Record<string, any> = {}

    for (let i = 1; i <= 12; i++) {
      const className = classes.find((c) => c.classNumber === i)?.className || `Class ${i}`
      classProgression[className] = {
        classNumber: i,
        className: className,
        promoted: [],
        graduated: [],
        repeated: [],
        total: 0,
        progressionTo: {},
      }
    }

    filteredGraduation.forEach((record) => {
      if (classProgression[record.fromClass]) {
        classProgression[record.fromClass][record.status].push(record)
        classProgression[record.fromClass].total++
        if (record.status === "promoted" && record.toClass) {
          if (!classProgression[record.fromClass].progressionTo[record.toClass]) {
            classProgression[record.fromClass].progressionTo[record.toClass] = 0
          }
          classProgression[record.fromClass].progressionTo[record.toClass]++
        }
      }
    })

    return classProgression
  }, [academicRecords, graduationFilters, classes])

  const stats = useMemo(() => {
    const totalGraduated = academicRecords.filter((r) => r.status === "graduated").length
    const totalPromoted = academicRecords.filter((r) => r.status === "promoted").length
    const totalRecords = academicRecords.length

    const classStats = classes.reduce(
      (acc, cls) => {
        const completed = academicRecords.filter((r) => r.fromClass === cls.className).length
        const current = students.filter((s) => s.assignedClass === cls.className).length
        acc[cls.className] = { completed, current }
        return acc
      },
      {} as Record<string, { completed: number; current: number }>,
    )

    return {
      totalGraduated,
      totalPromoted,
      totalRecords,
      classStats,
    }
  }, [academicRecords, classes, students])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const student = students.find((s) => s.id === formData.studentId)
    if (!student) {
      alert("Please select a student")
      return
    }
    const newRecord: Omit<AcademicRecord, "id"> = {
      studentId: formData.studentId,
      studentName: student.fullName,
      academicYear: formData.academicYear,
      fromClass: formData.fromClass,
      toClass: formData.toClass,
      status: formData.status,
      finalGrade: formData.finalGrade,
      rank: formData.rank,
      date: new Date().toISOString().slice(0, 10),
      notes: formData.notes,
    }
    addAcademicRecord(newRecord)
    resetForm()
  }

  const handleBulkPromotion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!window.confirm("Are you sure you want to promote all students? This action cannot be undone.")) {
      return
    }
    try {
      const currentYear = bulkPromotionData.academicYear
      const promotionPromises = []
      for (const student of students) {
        const currentClass = classes.find((c) => c.className === student.assignedClass)
        if (!currentClass) continue
        let status: "promoted" | "graduated" | "repeated" = "promoted"
        let toClass = ""
        if (currentClass.classNumber === 12 && bulkPromotionData.graduateClass12) {
          status = "graduated"
          toClass = ""
          // Remove student from class (so they don't appear in any class list)
          await updateStudent(student.id, { assignedClass: "" })
        } else if (bulkPromotionData.promoteAllOthers && currentClass.classNumber < 12) {
          const nextClass = classes.find((c) => c.classNumber === currentClass.classNumber + 1)
          if (nextClass) {
            toClass = nextClass.className
            await updateStudent(student.id, { assignedClass: toClass })
          }
        }
        const academicRecord: Omit<AcademicRecord, "id"> = {
          studentId: student.id,
          studentName: student.fullName,
          academicYear: currentYear,
          fromClass: student.assignedClass,
          toClass: toClass,
          status: status,
          finalGrade: 75,
          rank: 1,
          date: new Date().toISOString().slice(0, 10),
          notes: `Bulk promotion for academic year ${currentYear}`,
        }
        promotionPromises.push(addAcademicRecord(academicRecord))
      }
      await Promise.all(promotionPromises)
      alert(`Successfully processed ${promotionPromises.length} student promotions!`)
      setShowBulkPromotion(false)
    } catch (error) {
      console.error("Error during bulk promotion:", error)
      alert("Error occurred during bulk promotion. Please try again.")
    }
  }

  const resetForm = () => {
    setFormData({
      studentId: "",
      academicYear: new Date().getFullYear().toString(),
      fromClass: "",
      toClass: "",
      status: "promoted",
      finalGrade: 0,
      rank: 1,
      notes: "",
    })
    setShowPromoteForm(false)
  }

  const clearFilters = () => {
    setFilters({
      academicYear: "",
      fromClass: "",
      status: "",
    })
    setSearchTerm("")
  }

  const printGraduationReport = () => {
    const reportData = Object.values(graduationReportData).filter((classData: any) => classData.total > 0)
    if (reportData.length === 0) {
      alert("No graduation data found for the selected criteria")
      return
    }
    const printWindow = window.open("", "_blank")
    if (!printWindow) return
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Class Progression Report - ${graduationFilters.className || "All Classes"}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
            .school-name { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
            .title { font-size: 18px; margin-bottom: 20px; }
            .class-section { margin-bottom: 40px; page-break-inside: avoid; }
            .class-title { font-size: 16px; font-weight: bold; margin-bottom: 15px; background-color: #f0f0f0; padding: 10px; border-left: 4px solid #007bff; }
            .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px; }
            .stat-card { background-color: #f9f9f9; padding: 15px; border-radius: 5px; text-align: center; }
            .stat-number { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
            .stat-label { font-size: 12px; color: #666; }
            .promoted { color: #10b981; }
            .graduated { color: #3b82f6; }
            .repeated { color: #f59e0b; }
            .progression-flow { background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .flow-title { font-weight: bold; margin-bottom: 10px; }
            .flow-item { display: inline-block; margin: 5px; padding: 5px 10px; background-color: #e9ecef; border-radius: 3px; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #ddd; padding: 6px; text-align: left; font-size: 12px; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .print-date { text-align: right; font-size: 12px; margin-top: 30px; border-top: 1px solid #ddd; padding-top: 10px; }
            @media print {
              body { margin: 0; }
              .class-section { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="school-name">Demo School</div>
            <div class="title">Class Progression & Graduation Report</div>
            <div>Academic Year: ${graduationFilters.year || "All Years"}</div>
            <div>Class Filter: ${graduationFilters.className || "All Classes"}</div>
          </div>
          ${reportData
            .sort((a: any, b: any) => a.classNumber - b.classNumber)
            .map(
              (classData: any) => `
            <div class="class-section">
              <div class="class-title">${classData.className} - Class ${classData.classNumber}</div>
              <div class="stats-grid">
                <div class="stat-card">
                  <div class="stat-number promoted">${classData.promoted.length}</div>
                  <div class="stat-label">Promoted to Next Class</div>
                </div>
                <div class="stat-card">
                  <div class="stat-number graduated">${classData.graduated.length}</div>
                  <div class="stat-label">Graduated from School</div>
                </div>
                <div class="stat-card">
                  <div class="stat-number repeated">${classData.repeated.length}</div>
                  <div class="stat-label">Repeated Same Class</div>
                </div>
                <div class="stat-card">
                  <div class="stat-number">${classData.total}</div>
                  <div class="stat-label">Total Students</div>
                </div>
              </div>
              ${
                Object.keys(classData.progressionTo).length > 0
                  ? `<div class="progression-flow">
                  <div class="flow-title">Student Progression Flow:</div>
                  ${Object.entries(classData.progressionTo)
                    .map(
                      ([toClass, count]: [string, any]) =>
                        `<span class="flow-item">${classData.className} → ${toClass}: ${count} students</span>`,
                    )
                    .join("")}
                </div>`
                  : ""
              }
              ${
                classData.promoted.length > 0
                  ? `<h4>Promoted Students (${classData.promoted.length})</h4>
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student Name</th>
                      <th>Final Grade</th>
                      <th>Promoted To</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${classData.promoted
                      .sort((a: any, b: any) => a.rank - b.rank)
                      .map(
                        (student: any) => `
                      <tr>
                        <td>${student.rank}</td>
                        <td>${student.studentName}</td>
                        <td>${student.finalGrade}%</td>
                        <td>${student.toClass || "graduated"}</td>
                        <td>${new Date(student.date).toLocaleDateString()}</td>
                      </tr>
                    `,
                      )
                      .join("")}
                  </tbody>
                </table>`
                  : ""
              }
              ${
                classData.graduated.length > 0
                  ? `<h4>Graduated Students (${classData.graduated.length})</h4>
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student Name</th>
                      <th>Final Grade</th>
                      <th>Date</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${classData.graduated
                      .sort((a: any, b: any) => a.rank - b.rank)
                      .map(
                        (student: any) => `
                      <tr>
                        <td>${student.rank}</td>
                        <td>${student.studentName}</td>
                        <td>${student.finalGrade}%</td>
                        <td>${new Date(student.date).toLocaleDateString()}</td>
                        <td>${student.notes || "graduated"}</td>
                      </tr>
                    `,
                      )
                      .join("")}
                  </tbody>
                </table>`
                  : ""
              }
              ${
                classData.repeated.length > 0
                  ? `<h4>Repeated Students (${classData.repeated.length})</h4>
                <table>
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Final Grade</th>
                      <th>Date</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${classData.repeated
                      .map(
                        (student: any) => `
                      <tr>
                        <td>${student.studentName}</td>
                        <td>${student.finalGrade}%</td>
                        <td>${new Date(student.date).toLocaleDateString()}</td>
                        <td>${student.notes || "graduated"}</td>
                      </tr>
                    `,
                      )
                      .join("")}
                  </tbody>
                </table>`
                  : ""
              }
            </div>
          `,
            )
            .join("")}
          <div class="print-date">
            Printed on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() {
                window.close();
              }
            }
          </script>
        </body>
      </html>
    `
    printWindow.document.write(printContent)
    printWindow.document.close()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Student Academic History</h1>
        {/* Add a button to open bulk promotion form */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowPromoteForm(!showPromoteForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
          >
            {showPromoteForm ? "Cancel" : "Promote/Graduate Student"}
          </button>
          <button
            onClick={() => setShowBulkPromotion(true)}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md transition-colors"
          >
            Bulk Promote All Students
          </button>
        </div>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-400">Track student progression and graduation records</div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Graduated</p>
              <p className="text-2xl font-bold text-green-600">{stats.totalGraduated}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Class 12 Graduates</p>
            </div>
            <div className="text-3xl">🎓</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Promoted</p>
              <p className="text-2xl font-bold text-blue-600">{stats.totalPromoted}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Academic Years</p>
            </div>
            <div className="text-3xl">📈</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Academic Years</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{academicYears.length}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Total Records</p>
            </div>
            <div className="text-3xl">📅</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Records</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalRecords}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">All Time</p>
            </div>
            <div className="text-3xl">📊</div>
          </div>
        </div>
      </div>

      {/* Class Completion Statistics */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Class Completion Statistics</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {classes.map((cls) => (
            <div key={cls.id} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Class {cls.classNumber}</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Completed:</span>
                  <span className="font-medium text-green-600">{stats.classStats[cls.className]?.completed || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Current:</span>
                  <span className="font-medium text-blue-600">{stats.classStats[cls.className]?.current || 0}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Promote/Graduate Form */}
      {showPromoteForm && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Promote/Graduate Student</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Select Student *
                </label>
                <select
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                >
                  <option value="">-- Select Student --</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName} ({student.assignedClass || "Graduated"})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Academic Year *
                </label>
                <input
                  type="text"
                  value={formData.academicYear}
                  onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="2024"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">From Class *</label>
                <select
                  value={formData.fromClass}
                  onChange={(e) => setFormData({ ...formData, fromClass: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                >
                  <option value="">-- Select From Class --</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.className}>
                      {cls.className} (Class {cls.classNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">To Class</label>
                <select
                  value={formData.toClass}
                  onChange={(e) => setFormData({ ...formData, toClass: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="">-- Select To Class (if promoted) --</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.className}>
                      {cls.className} (Class {cls.classNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status *</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as "promoted" | "graduated" | "repeated" })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                >
                  <option value="promoted">Promoted</option>
                  <option value="graduated">Graduated</option>
                  <option value="repeated">Repeated</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Final Grade (%)
                </label>
                <input
                  type="number"
                  value={formData.finalGrade}
                  onChange={(e) => setFormData({ ...formData, finalGrade: Number.parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  min="0"
                  max="100"
                  step="0.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Class Rank</label>
                <input
                  type="number"
                  value={formData.rank}
                  onChange={(e) => setFormData({ ...formData, rank: Number.parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  min="1"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                rows={3}
                placeholder="Additional notes about the student's progression..."
              />
            </div>
            <div className="flex space-x-4">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md transition-colors"
              >
                Save Record
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-md transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Promotion Modal */}
      {showBulkPromotion && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 w-full max-w-lg">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Bulk Promote All Students</h2>
            <form onSubmit={handleBulkPromotion} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Academic Year
                </label>
                <input
                  type="text"
                  value={bulkPromotionData.academicYear}
                  onChange={(e) => setBulkPromotionData({ ...bulkPromotionData, academicYear: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={bulkPromotionData.graduateClass12}
                  onChange={(e) => setBulkPromotionData({ ...bulkPromotionData, graduateClass12: e.target.checked })}
                  id="graduateClass12"
                />
                <label htmlFor="graduateClass12" className="text-sm text-gray-700 dark:text-gray-300">
                  Graduate Class 12 Students
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={bulkPromotionData.promoteAllOthers}
                  onChange={(e) => setBulkPromotionData({ ...bulkPromotionData, promoteAllOthers: e.target.checked })}
                  id="promoteAllOthers"
                />
                <label htmlFor="promoteAllOthers" className="text-sm text-gray-700 dark:text-gray-300">
                  Promote All Other Students
                </label>
              </div>
              <div className="flex gap-4 mt-4">
                <button
                  type="submit"
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-md transition-colors"
                >
                  Confirm Bulk Promotion
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkPromotion(false)}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-md transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Filter Records</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Academic Year</label>
            <select
              value={filters.academicYear}
              onChange={(e) => setFilters({ ...filters, academicYear: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">All Years</option>
              {academicYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">From Class</label>
            <select
              value={filters.fromClass}
              onChange={(e) => setFilters({ ...filters, fromClass: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.className}>
                  {cls.className} (Class {cls.classNumber})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">All Statuses</option>
              <option value="promoted">Promoted</option>
              <option value="graduated">Graduated</option>
              <option value="repeated">Repeated</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={clearFilters}
              className="w-full bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Academic Records */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Academic Records ({filteredRecords.length})
          </h2>
          <div className="w-64">
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No academic records found. Promote or graduate students to see their history.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Academic Year
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Class Progression
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Final Grade
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Rank
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {record.studentName}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                      {record.academicYear}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                      {record.fromClass} → {record.toClass || "Graduated"}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          record.status === "graduated"
                            ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                            : record.status === "promoted"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100"
                              : "bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100"
                        }`}
                      >
                        {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                      {record.finalGrade}%
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                      {record.rank}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                      {new Date(record.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-500 dark:text-gray-300 max-w-xs truncate">
                      {record.notes || "Graduated"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
