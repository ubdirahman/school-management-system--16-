"use client"
import { useState } from "react"
import { useSchool } from "@/contexts/SchoolContext"

export default function ParentPortal() {
  const { students, transactions, studentAttendance, examResults, classes } = useSchool()
  const [selectedStudentId, setSelectedStudentId] = useState("")
  const [selectedClass, setSelectedClass] = useState("")
  const [searchTerm, setSearchTerm] = useState("")

  const selectedStudent = students.find((s) => s.id === selectedStudentId)

  const getStudentFinancialInfo = (studentId: string) => {
    const student = students.find((s) => s.id === studentId)
    if (!student) return null

    const studentTransactions = transactions.filter((t) => t.studentId === studentId && t.type === "income")
    const totalPaid = studentTransactions.reduce((sum, t) => sum + t.amount, 0)
    const balance = student.fees - totalPaid

    return {
      totalFees: student.fees,
      totalPaid,
      balance: Math.max(0, balance),
      payments: studentTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    }
  }

  const getStudentAttendance = (studentId: string) => {
    const student = students.find((s) => s.id === studentId)
    if (!student) return null

    const classAttendance = studentAttendance.filter((r) => r.className === student.assignedClass)
    let totalDays = 0
    let presentDays = 0

    classAttendance.forEach((record) => {
      if (record.attendance.hasOwnProperty(studentId)) {
        totalDays++
        if (record.attendance[studentId]) {
          presentDays++
        }
      }
    })

    const percentage = totalDays > 0 ? (presentDays / totalDays) * 100 : 0

    return {
      totalDays,
      presentDays,
      absentDays: totalDays - presentDays,
      percentage: percentage.toFixed(1),
      records: classAttendance
        .filter((r) => r.attendance.hasOwnProperty(studentId))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    }
  }

  const getStudentExamResults = (studentId: string) => {
    return examResults
      .filter((r) => r.studentId === studentId)
      .sort((a, b) => Number.parseInt(b.id) - Number.parseInt(a.id))
  }

  const financialInfo = selectedStudentId ? getStudentFinancialInfo(selectedStudentId) : null
  const attendanceInfo = selectedStudentId ? getStudentAttendance(selectedStudentId) : null
  const studentExamResults = selectedStudentId ? getStudentExamResults(selectedStudentId) : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Parent Portal</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Class: {selectedStudent?.assignedClass || "N/A"} • Select your child to view their information
          </p>
        </div>
      </div>

      {/* Class and Student Selection */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Select Student</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Class *</label>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value)
                setSelectedStudentId("") // Reset student selection
                setSearchTerm("") // Reset search
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="">-- Select Class --</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.className}>
                  {cls.className} (Class {cls.classNumber})
                </option>
              ))}
              <option value="Graduated">Graduated</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Student Name</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              disabled={!selectedClass}
            >
              <option value="">-- Select Student --</option>
              {students
                .filter((student) => {
                  if (selectedClass === "Graduated") {
                    return !student.assignedClass
                  }
                  return student.assignedClass === selectedClass
                })
                .map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.fullName}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Search functionality */}
        {selectedClass && (
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <div className="text-xl">👤</div>
              <input
                type="text"
                placeholder="Search by student name, mother's name, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>

            {/* Search Results */}
            {searchTerm && (
              <div className="mt-2 max-h-40 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-md">
                {students
                  .filter(
                    (student) => {
                      const classMatch =
                        selectedClass === "Graduated" ? !student.assignedClass : student.assignedClass === selectedClass
                      const searchMatch =
                        student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        student.motherName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        student.phone.includes(searchTerm)
                      return classMatch && searchMatch
                    },
                  )
                  .map((student) => (
                    <button
                      key={student.id}
                      onClick={() => {
                        setSelectedStudentId(student.id)
                        setSearchTerm("")
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 border-b border-gray-200 dark:border-gray-600 last:border-b-0"
                    >
                      <div className="font-medium text-gray-900 dark:text-white">{student.fullName}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        Mother: {student.motherName} • Phone: {student.phone}
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}

        {!selectedClass && (
          <div className="text-center py-4">
            <p className="text-gray-500 dark:text-gray-400">Please select a class first to view students</p>
          </div>
        )}
      </div>

      {/* Student Report */}
      {selectedStudent && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
            Student Report: {selectedStudent.fullName} (Class: {selectedStudent.assignedClass || "N/A"})
          </h2>

          {/* Financial Report */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <div className="text-xl">💰</div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Financial Report</h3>
            </div>

            {financialInfo && (
              <div className="overflow-x-auto">
                <table className="w-full table-auto">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-700">
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    <tr>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        Total School Fees
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        ${financialInfo.totalFees.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        Fees Paid
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-green-600">
                        ${financialInfo.totalPaid.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        Pending Fees
                      </td>
                      <td
                        className={`px-4 py-4 whitespace-nowrap text-sm ${
                          financialInfo.balance <= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {financialInfo.balance < 0
                          ? `Overpaid: $${Math.abs(financialInfo.balance).toFixed(2)}`
                          : `$${financialInfo.balance.toFixed(2)}`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Attendance Report */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <div className="text-xl">📅</div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Attendance Report</h3>
            </div>

            {attendanceInfo && attendanceInfo.totalDays > 0 ? (
              <div>
                <p className="mb-4 text-gray-600 dark:text-gray-300">
                  Overall Attendance: <strong>{attendanceInfo.percentage}%</strong> ({attendanceInfo.presentDays} days
                  present / {attendanceInfo.totalDays} days recorded)
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full table-auto">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-700">
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {attendanceInfo.records.slice(0, 10).map((record) => (
                        <tr key={record.date} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                            {record.date}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                record.attendance[selectedStudentId]
                                  ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                                  : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                              }`}
                            >
                              {record.attendance[selectedStudentId] ? "Present" : "Absent"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400">No attendance records found for this student.</p>
            )}
          </div>

          {/* Exam Results */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="text-xl">📚</div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Exam Results</h3>
            </div>

            {studentExamResults.length > 0 ? (
              <div className="space-y-4">
                {studentExamResults.map((result) => (
                  <div key={result.id} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        Exam: {result.examName} (Class: {result.className})
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Marks</p>
                        <p className="font-semibold text-gray-900 dark:text-white">{result.totalMarks.toFixed(0)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Average Mark</p>
                        <p className="font-semibold text-gray-900 dark:text-white">{result.averageMark.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Status</p>
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            result.averageMark >= 50
                              ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                              : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                          }`}
                        >
                          {result.averageMark >= 50 ? "Passed" : "Failed"}
                        </span>
                      </div>
                    </div>

                    <details className="mt-3">
                      <summary className="cursor-pointer text-blue-600 hover:text-blue-800 text-sm">
                        Show Subject Marks
                      </summary>
                      <div className="mt-2 overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-gray-200 dark:border-gray-600">
                              <th className="text-left py-2 px-3 font-medium text-gray-900 dark:text-white">Subject</th>
                              <th className="text-left py-2 px-3 font-medium text-gray-900 dark:text-white">Mark</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.subjects.map((subject, index) => (
                              <tr key={index} className="border-b border-gray-100 dark:border-gray-600">
                                <td className="py-2 px-3 text-gray-900 dark:text-white">{subject.name}</td>
                                <td className="py-2 px-3 text-gray-600 dark:text-gray-300">{subject.mark}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400">No exam results found for this student.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
