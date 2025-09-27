"use client"
import { useState, useMemo } from "react"
import { useSchool } from "@/contexts/SchoolContext"

export default function AttendanceManagement() {
  const {
    students,
    teachers,
    classes,
    studentAttendance,
    teacherAttendance,
    saveStudentAttendance,
    saveTeacherAttendance,
  } = useSchool()
  const [activeTab, setActiveTab] = useState<"students" | "teachers">("students")
  const [selectedClass, setSelectedClass] = useState("")
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0])
  const [searchTerm, setSearchTerm] = useState("")

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesClass = !selectedClass || student.assignedClass === selectedClass
      const matchesSearch =
        !searchTerm ||
        student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.phone.includes(searchTerm)
      return matchesClass && matchesSearch
    })
  }, [students, selectedClass, searchTerm])

  const filteredTeachers = useMemo(() => {
    return teachers.filter((teacher) => {
      const matchesSearch =
        !searchTerm ||
        teacher.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        teacher.phone.includes(searchTerm)
      return matchesSearch
    })
  }, [teachers, searchTerm])

  const getAttendanceStatus = (personId: string, date: string, type: "student" | "teacher") => {
    if (type === "student") {
      const record = studentAttendance.find((r) => r.className === selectedClass && r.date === date)
      return record?.attendance[personId] ? "present" : "absent"
    } else {
      const record = teacherAttendance.find((r) => r.date === date)
      return record?.attendance[personId] ? "present" : "absent"
    }
  }

  const markAttendance = (personId: string, status: "present" | "absent", type: "student" | "teacher") => {
    if (type === "student") {
      const existingRecord = studentAttendance.find((r) => r.className === selectedClass && r.date === selectedDate)

      if (existingRecord) {
        const updatedAttendance = { ...existingRecord.attendance, [personId]: status === "present" }
        saveStudentAttendance({
          date: selectedDate,
          className: selectedClass,
          attendance: updatedAttendance,
        })
      } else {
        const newAttendance = { [personId]: status === "present" }
        saveStudentAttendance({
          date: selectedDate,
          className: selectedClass,
          attendance: newAttendance,
        })
      }
    } else {
      const existingRecord = teacherAttendance.find((r) => r.date === selectedDate)

      if (existingRecord) {
        const updatedAttendance = { ...existingRecord.attendance, [personId]: status === "present" }
        saveTeacherAttendance({
          date: selectedDate,
          className: "teachers",
          attendance: updatedAttendance,
        })
      } else {
        const newAttendance = { [personId]: status === "present" }
        saveTeacherAttendance({
          date: selectedDate,
          className: "teachers",
          attendance: newAttendance,
        })
      }
    }
  }

  // Calculate statistics
  const todayStudentRecord = studentAttendance.find((r) => r.className === selectedClass && r.date === selectedDate)
  const todayTeacherRecord = teacherAttendance.find((r) => r.date === selectedDate)

  const studentStats = {
    total: filteredStudents.length,
    present: todayStudentRecord ? Object.values(todayStudentRecord.attendance).filter((present) => present).length : 0,
    absent: todayStudentRecord ? Object.values(todayStudentRecord.attendance).filter((present) => !present).length : 0,
    percentage:
      filteredStudents.length > 0 && todayStudentRecord
        ? (
            (Object.values(todayStudentRecord.attendance).filter((present) => present).length /
              filteredStudents.length) *
            100
          ).toFixed(1)
        : "0",
  }

  const teacherStats = {
    total: filteredTeachers.length,
    present: todayTeacherRecord ? Object.values(todayTeacherRecord.attendance).filter((present) => present).length : 0,
    absent: todayTeacherRecord ? Object.values(todayTeacherRecord.attendance).filter((present) => !present).length : 0,
    percentage:
      filteredTeachers.length > 0 && todayTeacherRecord
        ? (
            (Object.values(todayTeacherRecord.attendance).filter((present) => present).length /
              filteredTeachers.length) *
            100
          ).toFixed(1)
        : "0",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Attendance Management</h1>
          <p className="text-gray-600 dark:text-gray-400">Track daily attendance for students and teachers</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Present Today</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {activeTab === "students" ? studentStats.present : teacherStats.present}
              </p>
              <p className="text-sm text-gray-500">
                {activeTab === "students" ? `${studentStats.percentage}%` : `${teacherStats.percentage}%`}
              </p>
            </div>
            <div className="text-3xl">✅</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Absent Today</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {activeTab === "students" ? studentStats.absent : teacherStats.absent}
              </p>
              <p className="text-sm text-gray-500">
                {activeTab === "students"
                  ? `${(100 - Number.parseFloat(studentStats.percentage)).toFixed(1)}%`
                  : `${(100 - Number.parseFloat(teacherStats.percentage)).toFixed(1)}%`}
              </p>
            </div>
            <div className="text-3xl">❌</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Total {activeTab === "students" ? "Students" : "Teachers"}
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {activeTab === "students" ? studentStats.total : teacherStats.total}
              </p>
              <p className="text-sm text-gray-500">Registered</p>
            </div>
            <div className="text-3xl">👥</div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Attendance Rate</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {activeTab === "students" ? studentStats.percentage : teacherStats.percentage}%
              </p>
              <p className="text-sm text-gray-500">Today</p>
            </div>
            <div className="text-3xl">⏰</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab("students")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "students"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Mark Student Attendance
            </button>
            <button
              onClick={() => setActiveTab("teachers")}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === "teachers"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Mark Teacher Attendance
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            {activeTab === "students" && (
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Select Class *
                </label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">-- Select Class --</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.className}>
                      {cls.className} (Class {cls.classNumber})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Date *</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Search</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">🔍</div>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Search ${activeTab}...`}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Student Attendance */}
          {activeTab === "students" && (
            <div>
              {!selectedClass ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">👥</div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Select a Class</h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Please select a class to view and mark student attendance.
                  </p>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">👥</div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Students Found</h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    No students found in {selectedClass}. Please add students to this class first.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full table-auto">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-700">
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          No.
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Student Name
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Class
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredStudents.map((student, idx) => {
                        const status = getAttendanceStatus(student.id, selectedDate, "student")
                        return (
                          <tr key={student.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {idx + 1}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {student.fullName}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {student.assignedClass}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  status === "present"
                                    ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                                    : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                                }`}
                              >
                                {status === "present" ? "Present" : "Absent"}
                              </span>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                              <button
                                onClick={() => markAttendance(student.id, "present", "student")}
                                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                  status === "present"
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-200 text-gray-700 hover:bg-green-100 hover:text-green-700 dark:bg-gray-600 dark:text-gray-300"
                                }`}
                              >
                                Present
                              </button>
                              <button
                                onClick={() => markAttendance(student.id, "absent", "student")}
                                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                  status === "absent"
                                    ? "bg-red-600 text-white"
                                    : "bg-gray-200 text-gray-700 hover:bg-red-100 hover:text-red-700 dark:bg-gray-600 dark:text-gray-300"
                                }`}
                              >
                                Absent
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Teacher Attendance */}
          {activeTab === "teachers" && (
            <div>
              {filteredTeachers.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">👨‍🏫</div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No Teachers Found</h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {searchTerm
                      ? "No teachers match your search criteria."
                      : "No teachers registered yet. Please add teachers first."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full table-auto">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-700">
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Teacher Name
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Phone
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredTeachers.map((teacher) => {
                        const status = getAttendanceStatus(teacher.id, selectedDate, "teacher")
                        return (
                          <tr key={teacher.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {teacher.fullName}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {teacher.phone}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  status === "present"
                                    ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                                    : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                                }`}
                              >
                                {status === "present" ? "Present" : "Absent"}
                              </span>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                              <button
                                onClick={() => markAttendance(teacher.id, "present", "teacher")}
                                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                  status === "present"
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-200 text-gray-700 hover:bg-green-100 hover:text-green-700 dark:bg-gray-600 dark:text-gray-300"
                                }`}
                              >
                                Present
                              </button>
                              <button
                                onClick={() => markAttendance(teacher.id, "absent", "teacher")}
                                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                                  status === "absent"
                                    ? "bg-red-600 text-white"
                                    : "bg-gray-200 text-gray-700 hover:bg-red-100 hover:text-red-700 dark:bg-gray-600 dark:text-gray-300"
                                }`}
                              >
                                Absent
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
