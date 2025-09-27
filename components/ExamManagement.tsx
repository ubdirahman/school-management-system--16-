"use client"

import type React from "react"
import { useState, useMemo, useRef, useEffect } from "react"
import { useSchool, type ExamTimetableEntry } from "@/contexts/SchoolContext"

interface ExamManagementProps {
  section: "timetable" | "results" | "schedule" | "analysis"
}

interface TimetableRow {
  key: number // For React list rendering
  date: string
  startTime: string
  endTime: string
  subject: string
  room: string
}

export default function ExamManagement({ section }: ExamManagementProps) {
  const {
    classes,
    students,
    classSubjects,
    examResults,
    examTimetable,
    addExamResult,
    deleteExamResult,
    saveExamTimetable,
    deleteExamFromTimetable,
    settings,
    showNotification,
  } = useSchool()
  const [activeTab, setActiveTab] = useState<"timetable" | "schedule" | "results" | "analysis">(
    section === "timetable" ? "timetable" : "results",
  )
  const [selectedClass, setSelectedClass] = useState("")
  const [selectedExam, setSelectedExam] = useState("")
  const schedulePrintRef = useRef<HTMLDivElement>(null)
  const timetablePrintRef = useRef<HTMLDivElement>(null)

  // Timetable state
  const [timetableExamName, setTimetableExamName] = useState("")
  const [timetableRows, setTimetableRows] = useState<TimetableRow[]>([
    { key: Date.now(), date: "", startTime: "", endTime: "", subject: "", room: "" },
  ])

  // Results state
  const [resultForm, setResultForm] = useState({
    className: "",
    examName: "",
    studentResults: [] as Array<{
      studentId: string
      studentName: string
      subjects: Array<{ name: string; mark: number }>
    }>,
  })

  const handleAddTimetableRow = () => {
    setTimetableRows([
      ...timetableRows,
      { key: Date.now(), date: "", startTime: "", endTime: "", subject: "", room: "" },
    ])
  }

  const handleRemoveTimetableRow = (key: number) => {
    setTimetableRows(timetableRows.filter((row) => row.key !== key))
  }

  const handleTimetableRowChange = (key: number, field: keyof Omit<TimetableRow, "key">, value: string) => {
    setTimetableRows(timetableRows.map((row) => (row.key === key ? { ...row, [field]: value } : row)))
  }

  const handleSaveTimetable = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClass || !timetableExamName) {
      showNotification("Please select a class and provide an exam name.", "warning")
      return
    }

    const validRows = timetableRows.filter((row) => row.date && row.startTime && row.endTime && row.subject && row.room)
    if (validRows.length === 0) {
      showNotification("Please add at least one complete row to the timetable.", "warning")
      return
    }

    await saveExamTimetable(selectedClass, timetableExamName, validRows)

    // Reset form
    setSelectedClass("")
    setTimetableExamName("")
    setTimetableRows([{ key: Date.now(), date: "", startTime: "", endTime: "", subject: "", room: "" }])
  }

  const handlePrintTimetable = () => {
    const printContent = timetablePrintRef.current?.innerHTML
    if (!printContent || !selectedClass || !timetableExamName) {
      showNotification("Please select a class and enter an exam name to print.", "warning")
      return
    }

    const printWindow = window.open("", "_blank")
    if (!printWindow) {
      showNotification("Could not open print window.", "error")
      return
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${settings.schoolName} - ${timetableExamName} Timetable for ${selectedClass}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .print-header { text-align: center; margin-bottom: 20px; }
            h2, h3 { margin: 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
          </style>
        </head>
        <body>
          <div class="print-header">
            <h2>${settings.schoolName}</h2>
            <h3>${timetableExamName} - Timetable for ${selectedClass}</h3>
          </div>
          ${printContent}
        </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.print()
  }

  const handleDeleteExam = (examId: string) => {
    if (confirm("Are you sure you want to delete this exam?")) {
      deleteExamFromTimetable(examId)
    }
  }

  const initializeResultForm = (className: string, examName: string) => {
    const classStudents = students.filter((s) => s.assignedClass === className)

    // Get subjects from the saved timetable for this specific exam
    const subjectsForExam = examTimetable
      .filter((e) => e.className === className && e.examName === examName)
      .map((e) => ({ name: e.subject, mark: 0 }))

    if (subjectsForExam.length === 0) {
      showNotification("No subjects found in the timetable for this exam. Please schedule it first.", "warning")
      setResultForm({ className: "", examName: "", studentResults: [] })
      return
    }

    const studentResults = classStudents.map((student) => ({
      studentId: student.id,
      studentName: student.fullName,
      subjects: JSON.parse(JSON.stringify(subjectsForExam)), // Deep copy
    }))

    setResultForm({
      className,
      examName,
      studentResults,
    })
  }

  const handleSaveResults = () => {
    if (!resultForm.className || !resultForm.examName) {
      showNotification("Please select a class and exam.", "warning")
      return
    }

    const results = resultForm.studentResults.map((studentResult) => {
      const totalMarks = studentResult.subjects.reduce((sum, subject) => sum + subject.mark, 0)
      const averageMark = studentResult.subjects.length > 0 ? totalMarks / studentResult.subjects.length : 0

      return {
        className: resultForm.className,
        studentId: studentResult.studentId,
        studentName: studentResult.studentName,
        examName: resultForm.examName,
        subjects: studentResult.subjects,
        totalMarks,
        averageMark,
      }
    })

    // To prevent duplicates, first delete any existing results for this specific exam.
    const resultsToDelete = examResults.filter(
      (r) => r.className === resultForm.className && r.examName === resultForm.examName,
    )
    resultsToDelete.forEach((result) => deleteExamResult(result.id))

    // Then, add the new results.
    results.forEach((result) => addExamResult(result))

    // Refresh the timetable by removing the exam for which results were just entered.
    const examNameToDelete = resultForm.examName
    // This part is tricky as one exam name can have multiple subject entries. We'll delete all.
    examTimetable
      .filter((e) => e.className === resultForm.className && e.examName === examNameToDelete)
      .forEach((e) => deleteExamFromTimetable(e.id))

    // Reset the exam selection and the results form, allowing for entry for another exam in the same class.
    setSelectedExam("")
    setResultForm({ className: "", examName: "", studentResults: [] })

    showNotification(`Results for ${examNameToDelete} saved. Timetable updated.`, "success")
  }

  const updateStudentMark = (studentIndex: number, subjectIndex: number, mark: number) => {
    setResultForm((prev) => ({
      ...prev,
      studentResults: prev.studentResults.map((student, sIndex) =>
        sIndex === studentIndex
          ? {
              ...student,
              subjects: student.subjects.map((subject, subIndex) =>
                subIndex === subjectIndex ? { ...subject, mark } : subject,
              ),
            }
          : student,
      ),
    }))
  }

  // Statistics
  const totalExams = examTimetable.length
  const totalResults = examResults.length
  const classesWithTimetables = [...new Set(examTimetable.map((e) => e.className))].length
  const averageScore =
    examResults.length > 0 ? examResults.reduce((sum, r) => sum + r.averageMark, 0) / examResults.length : 0

  const handlePrintSchedule = () => {
    const printContent = schedulePrintRef.current?.innerHTML
    if (!printContent) {
      showNotification("No schedule to print.", "warning")
      return
    }

    const printWindow = window.open("", "_blank")
    if (!printWindow) {
      showNotification("Could not open print window.", "error")
      return
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Exam Schedule</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .print-header { text-align: center; margin-bottom: 20px; border-bottom: 1px solid #ccc; padding-bottom: 10px; }
            .school-name { font-size: 24px; font-weight: bold; }
            h2 { font-size: 20px; color: #333; }
            h4 { font-size: 16px; margin-top: 20px; border-bottom: 1px solid #eee; padding-bottom: 5px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            @media print {
              body { margin: 1in; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="print-header">
            <div class="school-name">${settings.schoolName}</div>
            <h2>Exam Schedule</h2>
          </div>
          ${printContent}
          <script>
            window.onload = () => { window.print(); window.onafterprint = () => window.close(); };
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  // Group exams by date for the schedule view
  const groupedExams = useMemo(
    () =>
      examTimetable.reduce((acc, exam) => {
        const date = exam.date
        if (!acc[date]) {
          acc[date] = []
        }
        acc[date].push(exam)
        return acc
      }, {} as Record<string, ExamTimetableEntry[]>),
    [examTimetable],
  )

  const sortedDates = useMemo(
    () => Object.keys(groupedExams).sort((a, b) => new Date(a).getTime() - new Date(b).getTime()),
    [groupedExams],
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Examination Management</h1>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-400">
        {section === "timetable" ? "Manage exam schedules and timetables" : "Enter and manage exam results"}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Exams</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalExams}</p>
              <p className="text-sm text-gray-500">Scheduled exams</p>
            </div>
            <div className="text-3xl">📝</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Results Recorded</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalResults}</p>
              <p className="text-sm text-gray-500">Student results</p>
            </div>
            <div className="text-3xl">📊</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Classes with Timetables</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{classesWithTimetables}</p>
              <p className="text-sm text-gray-500">Timetables created</p>
            </div>
            <div className="text-3xl">📅</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Score</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{averageScore.toFixed(1)}%</p>
              <p className="text-sm text-gray-500">Overall performance</p>
            </div>
            <div className="text-3xl">🎯</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab("timetable")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "timetable"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Timetable
            </button>
            <button
              onClick={() => setActiveTab("schedule")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "schedule"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Exam Schedule
            </button>
            <button
              onClick={() => setActiveTab("results")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "results"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Enter Results
            </button>
            <button
              onClick={() => setActiveTab("analysis")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "analysis"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Results Analysis
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === "timetable" && (
            <form onSubmit={handleSaveTimetable} className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Create/View Exam Timetable</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Class Name *
                  </label>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    required
                  >
                    <option value="">-- Select Class --</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.className}>
                        {cls.className} (Class {cls.classNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Exam Name/Identifier *
                  </label>
                  <input
                    type="text"
                    value={timetableExamName}
                    onChange={(e) => setTimetableExamName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="e.g., Final Exam 2025"
                    required
                    disabled={!selectedClass}
                  />
                </div>
              </div>

              {selectedClass && (
                <div className="overflow-x-auto" ref={timetablePrintRef}>
                  <table className="w-full table-auto">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-700">
                        <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Start Time
                        </th>
                        <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          End Time
                        </th>
                        <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Subject
                        </th>
                        <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Room No.
                        </th>
                        <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {timetableRows.map((row, index) => (
                        <tr key={row.key}>
                          <td>
                            <input
                              type="date"
                              value={row.date}
                              onChange={(e) => handleTimetableRowChange(row.key, "date", e.target.value)}
                              className="w-full p-2 border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                          </td>
                          <td>
                            <input
                              type="time"
                              value={row.startTime}
                              onChange={(e) => handleTimetableRowChange(row.key, "startTime", e.target.value)}
                              className="w-full p-2 border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                          </td>
                          <td>
                            <input
                              type="time"
                              value={row.endTime}
                              onChange={(e) => handleTimetableRowChange(row.key, "endTime", e.target.value)}
                              className="w-full p-2 border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                          </td>
                          <td>
                            <select
                              value={row.subject}
                              onChange={(e) => handleTimetableRowChange(row.key, "subject", e.target.value)}
                              className="w-full p-2 border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600"
                            >
                              <option value="">-- Select Subject --</option>
                              {(classSubjects[selectedClass] || []).map((s) => (
                                <option key={s.subjectName} value={s.subjectName}>
                                  {s.subjectName}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              type="text"
                              value={row.room}
                              onChange={(e) => handleTimetableRowChange(row.key, "room", e.target.value)}
                              placeholder="e.g., Hall A"
                              className="w-full p-2 border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => handleRemoveTimetableRow(row.key)}
                              className="text-red-500 hover:text-red-700"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-4 flex gap-4">
                    <button
                      type="button"
                      onClick={handleAddTimetableRow}
                      className="bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 px-4 py-2 rounded-md"
                    >
                      Add Row
                    </button>
                    <button
                      type="submit"
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                    >
                      Save Timetable
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintTimetable}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md"
                    >
                      Print Timetable
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}

          {activeTab === "schedule" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Full Exam Schedule</h3>
                <button
                  onClick={handlePrintSchedule}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
                >
                  Print Schedule
                </button>
              </div>

              <div ref={schedulePrintRef}>
                {examTimetable.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    No exams have been scheduled yet. Go to the 'Timetable' tab to schedule an exam.
                  </div>
                ) : (
                  sortedDates.map((date) => (
                    <div key={date} className="mb-8">
                      <h4 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4 border-b pb-2">
                        {new Date(date).toLocaleDateString("en-US", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="w-full table-auto">
                          <thead>
                            <tr className="bg-gray-50 dark:bg-gray-700">
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Time</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Class</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Exam Name</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Subject</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Room</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Duration</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {groupedExams[date].sort((a, b) => a.startTime.localeCompare(b.startTime)).map((exam) => (
                              <tr key={exam.id}>
                                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                  {exam.startTime} - {exam.endTime}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                                  {exam.className}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                  {exam.examName}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                  {exam.subject}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                  {exam.room}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                  {(() => {
                                    if (!exam.startTime || !exam.endTime) return "N/A"
                                    const start = new Date(`1970-01-01T${exam.startTime}`)
                                    const end = new Date(`1970-01-01T${exam.endTime}`)
                                    const diff = (end.getTime() - start.getTime()) / (1000 * 60) // difference in minutes
                                    return `${Math.floor(diff / 60)}h ${diff % 60}m`
                                  })()}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                                  <button
                                    onClick={() => handleDeleteExam(exam.id)}
                                    className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "results" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Enter Exam Results</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Select Class *
                  </label>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">-- Select Class --</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.className}>
                        {cls.className} (Class {cls.classNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Select Exam *
                  </label>
                  <select
                    value={selectedExam}
                    onChange={(e) => {
                      setSelectedExam(e.target.value)
                      if (e.target.value && selectedClass) {
                        initializeResultForm(selectedClass, e.target.value)
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    disabled={!selectedClass}
                  >
                    <option value="">-- Select Exam --</option>
                    {[...new Set(examTimetable.filter((exam) => exam.className === selectedClass).map((exam) => exam.examName))].map(
                      (examName) => (
                        <option key={examName} value={examName}>
                          {examName}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              </div>

              {resultForm.studentResults.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Enter Marks for {selectedClass} - {selectedExam}
                    </h4>
                    <button
                      onClick={handleSaveResults}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md transition-colors"
                    >
                      Save Results
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full table-auto">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-700">
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Student Name
                          </th>
                          {resultForm.studentResults[0]?.subjects.map((subject, index) => (
                            <th
                              key={index}
                              className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
                            >
                              {subject.name}
                            </th>
                          ))}
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Average
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {resultForm.studentResults.map((student, studentIndex) => (
                          <tr key={student.studentId} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {student.studentName}
                            </td>
                            {student.subjects.map((subject, subjectIndex) => (
                              <td key={subjectIndex} className="px-4 py-4 whitespace-nowrap">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={subject.mark}
                                  onChange={(e) =>
                                    updateStudentMark(studentIndex, subjectIndex, Number.parseInt(e.target.value) || 0)
                                  }
                                  className="w-20 px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                />
                              </td>
                            ))}
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {(student.subjects.reduce((sum, s) => sum + s.mark, 0) / student.subjects.length).toFixed(
                                1,
                              )}
                              %
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {selectedClass && selectedExam && resultForm.studentResults.length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No students found in {selectedClass}. Please add students to this class first.
                </div>
              )}
            </div>
          )}

          {activeTab === "analysis" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Results Analysis</h3>

              {/* Class Filter & Print Button */}
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Select Class
                  </label>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full md:w-64 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">All Classes</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.className}>
                        {cls.className} (Class {cls.classNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => {
                    // Print only the table
                    const printContents = document.getElementById("analysis-table")?.outerHTML
                    if (printContents) {
                      const printWindow = window.open("", "", "height=600,width=900")
                      printWindow?.document.write(`
                        <html>
                          <head>
                            <title>Print Results</title>
                            <style>
                              table { width: 100%; border-collapse: collapse; }
                              th, td { border: 1px solid #ccc; padding: 8px; }
                              th { background: #f3f4f6; }
                            </style>
                          </head>
                          <body>
                            ${printContents}
                          </body>
                        </html>
                      `)
                      printWindow?.document.close()
                      printWindow?.focus()
                      printWindow?.print()
                    }
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors mt-2 md:mt-7"
                >
                  Print by Class
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 dark:text-white">Total Students Examined</h4>
                  <p className="text-2xl font-bold text-blue-600">{examResults.length}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 dark:text-white">Average Score</h4>
                  <p className="text-2xl font-bold text-green-600">{averageScore.toFixed(1)}%</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 dark:text-white">Pass Rate</h4>
                  <p className="text-2xl font-bold text-purple-600">
                    {examResults.length > 0
                      ? ((examResults.filter((r) => r.averageMark >= 50).length / examResults.length) * 100).toFixed(1)
                      : 0}
                    %
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table id="analysis-table" className="w-full table-auto">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-700">
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Student
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Class
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Exam
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Total Marks
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Average
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {(selectedClass
                      ? examResults.filter((r) => r.className === selectedClass)
                      : examResults
                    ).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-gray-500 dark:text-gray-400">
                          No exam results available yet.
                        </td>
                      </tr>
                    ) : (
                      (selectedClass
                        ? examResults.filter((r) => r.className === selectedClass)
                        : examResults
                      ).map((result) => (
                        <tr key={result.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                            {result.studentName}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                            {result.className}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                            {result.examName}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                            {result.totalMarks}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                            {result.averageMark.toFixed(1)}%
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                result.averageMark >= 50
                                  ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                                  : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                              }`}
                            >
                              {result.averageMark >= 50 ? "Pass" : "Fail"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
