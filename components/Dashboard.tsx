"use client"

import { useSchool } from "@/contexts/SchoolContext"
import { useMemo } from "react"

export default function Dashboard() {
  const { students, teachers, classes, transactions, studentAttendance, examResults, settings } = useSchool()

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    const currentMonth = new Date().getMonth()
    const currentYear = new Date().getFullYear()

    // Calculate today's attendance
    const todayAttendance = studentAttendance.find((record) => record.date === today)
    let attendancePercentage = 0
    if (todayAttendance) {
      const totalStudents = Object.keys(todayAttendance.attendance).length
      const presentStudents = Object.values(todayAttendance.attendance).filter(Boolean).length
      attendancePercentage = totalStudents > 0 ? (presentStudents / totalStudents) * 100 : 0
    }

    // Calculate financial data
    const totalIncome = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)
    const totalExpenses = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)
    const netBalance = totalIncome - totalExpenses

    // Calculate pending fees
    const totalExpectedFees = students.reduce((sum, student) => sum + student.fees, 0)
    const totalFeesPaid = transactions
      .filter((t) => t.type === "income" && t.description.toLowerCase().includes("fee"))
      .reduce((sum, t) => sum + t.amount, 0)
    const pendingFees = totalExpectedFees - totalFeesPaid

    // Monthly fee status
    const monthlyFeeTransactions = transactions.filter((t) => {
      const transactionDate = new Date(t.date)
      return (
        t.type === "income" &&
        t.description.toLowerCase().includes("fee") &&
        transactionDate.getMonth() === currentMonth &&
        transactionDate.getFullYear() === currentYear
      )
    })

    const studentsWithPayments = new Set(monthlyFeeTransactions.map((t) => t.studentId).filter(Boolean))
    const unpaidStudents = students.filter((s) => !studentsWithPayments.has(s.id))

    return {
      totalStudents: students.length,
      totalTeachers: teachers.length,
      totalClasses: classes.length,
      attendancePercentage: Math.round(attendancePercentage),
      pendingFees,
      examResults: examResults.length,
      totalIncome,
      totalExpenses,
      netBalance,
      unpaidStudents: unpaidStudents.length,
      paidStudents: studentsWithPayments.size,
    }
  }, [students, teachers, classes, transactions, studentAttendance, examResults])

  const StatCard = ({
    title,
    value,
    subtitle,
    icon,
    color = "blue",
  }: {
    title: string
    value: string | number
    subtitle: string
    icon: string
    color?: string
  }) => (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border-l-4 border-blue-500">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>
        </div>
        <div className="text-3xl">{icon}</div>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Students" value={stats.totalStudents} subtitle="Active enrolled" icon="👥" />
        <StatCard
          title="Today's Attendance"
          value={`${stats.attendancePercentage}%`}
          subtitle="Present today"
          icon="✅"
        />
        <StatCard
          title="Pending Fees"
          value={`${settings.currency}${stats.pendingFees.toFixed(2)}`}
          subtitle="Outstanding amount"
          icon="💰"
        />
        <StatCard
          title="Net Balance"
          value={`${settings.currency}${stats.netBalance.toFixed(2)}`}
          subtitle={stats.netBalance >= 0 ? "Surplus" : "Deficit"}
          icon="📊"
        />
      </div>

      {/* Secondary Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Teachers" value={stats.totalTeachers} subtitle="Faculty members" icon="👨‍🏫" />
        <StatCard title="Total Classes" value={stats.totalClasses} subtitle="Academic levels" icon="🏫" />
        <StatCard title="Exam Results" value={stats.examResults} subtitle="Published results" icon="📝" />
        <StatCard
          title="Monthly Fee Status"
          value={stats.unpaidStudents}
          subtitle="students have unpaid fees for this month"
          icon="⚠️"
        />
      </div>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Income</p>
              <p className="text-2xl font-bold text-green-600">
                {settings.currency}
                {stats.totalIncome.toFixed(2)}
              </p>
            </div>
            <div className="text-3xl">📈</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Expenses</p>
              <p className="text-2xl font-bold text-red-600">
                {settings.currency}
                {stats.totalExpenses.toFixed(2)}
              </p>
            </div>
            <div className="text-3xl">📉</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Net Balance</p>
              <p className={`text-2xl font-bold ${stats.netBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                {settings.currency}
                {stats.netBalance.toFixed(2)}
              </p>
            </div>
            <div className="text-3xl">⚖️</div>
          </div>
        </div>
      </div>

      {/* Monthly Fee Status Details */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Monthly Fee Status - {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Students Paid</span>
              <span className="font-semibold text-green-600">{stats.paidStudents}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Students Unpaid</span>
              <span className="font-semibold text-red-600">{stats.unpaidStudents}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Payment Rate</span>
              <span className="font-semibold">
                {stats.totalStudents > 0 ? Math.round((stats.paidStudents / stats.totalStudents) * 100) : 0}%
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Monthly Collected</span>
              <span className="font-semibold text-green-600">
                {settings.currency}
                {transactions
                  .filter((t) => {
                    const date = new Date(t.date)
                    return (
                      t.type === "income" &&
                      t.description.toLowerCase().includes("fee") &&
                      date.getMonth() === new Date().getMonth() &&
                      date.getFullYear() === new Date().getFullYear()
                    )
                  })
                  .reduce((sum, t) => sum + t.amount, 0)
                  .toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
