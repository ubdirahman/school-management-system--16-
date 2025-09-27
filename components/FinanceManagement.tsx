"use client"

import type React from "react"

import { useState, useMemo, useRef } from "react"
import { useSchool } from "@/contexts/SchoolContext"

export default function FinanceManagement() {
  const { students, transactions, addTransaction, deleteTransaction, settings, classes } = useSchool()
  const [activeTab, setActiveTab] = useState<"overview" | "payment" | "expense" | "history">("overview")
  const [searchTerm, setSearchTerm] = useState("")
  const [paymentForm, setPaymentForm] = useState({
    studentId: "",
    amount: 0,
  })
  const [expenseForm, setExpenseForm] = useState({
    description: "",
    amount: 0,
  })

  const [filters, setFilters] = useState({
    fromClass: "",
    paidStatus: "", // "paid" | "unpaid" | ""
  })

  const tableRef = useRef<HTMLDivElement>(null)

  const financialStats = useMemo(() => {
    const totalIncome = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0)
    const totalExpenses = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0)
    const netBalance = totalIncome - totalExpenses

    const totalExpectedFees = students.reduce((sum, student) => sum + student.fees, 0)
    const totalFeesPaid = transactions
      .filter((t) => t.type === "income" && t.description.toLowerCase().includes("fee"))
      .reduce((sum, t) => sum + t.amount, 0)
    const pendingFees = totalExpectedFees - totalFeesPaid

    const currentMonth = new Date().getMonth()
    const currentYear = new Date().getFullYear()
    const monthlyCollected = transactions
      .filter((t) => {
        const date = new Date(t.date)
        return (
          t.type === "income" &&
          t.description.toLowerCase().includes("fee") &&
          date.getMonth() === currentMonth &&
          date.getFullYear() === currentYear
        )
      })
      .reduce((sum, t) => sum + t.amount, 0)

    const studentsWithPayments = new Set(
      transactions
        .filter((t) => {
          const date = new Date(t.date)
          return (
            t.type === "income" &&
            t.studentId &&
            t.description.toLowerCase().includes("fee") &&
            date.getMonth() === currentMonth &&
            date.getFullYear() === currentYear
          )
        })
        .map((t) => t.studentId),
    )

    return {
      totalIncome,
      totalExpenses,
      netBalance,
      pendingFees,
      monthlyCollected,
      studentsPaid: studentsWithPayments.size,
      studentsUnpaid: students.length - studentsWithPayments.size,
    }
  }, [transactions, students])

  const monthlyFeeStatus = useMemo(() => {
    const currentMonth = new Date().getMonth()
    const currentYear = new Date().getFullYear()

    return students
      .map((student) => {
        const studentPayments = transactions.filter((t) => {
          const date = new Date(t.date)
          return (
            t.studentId === student.id &&
            t.type === "income" &&
            t.description.toLowerCase().includes("fee") &&
            date.getMonth() === currentMonth &&
            date.getFullYear() === currentYear
          )
        })

        const amountPaid = studentPayments.reduce((sum, t) => sum + t.amount, 0)
        const balance = student.fees - amountPaid
        // Haddii uusan jirin wax payment ah bishan, status = "unpaid"
        // Haddii uu bixiyay lacagta oo dhan ama ka badan, status = "paid"
        let status = "unpaid"
        if (amountPaid >= student.fees) {
          status = "paid"
        }
        const paymentDate = studentPayments.length > 0 ? studentPayments[studentPayments.length - 1].date : null

        return {
          ...student,
          amountDue: student.fees,
          amountPaid,
          balance,
          status,
          paymentDate,
        }
      })
      .filter(
        (student) =>
          (filters.fromClass === "" || student.assignedClass === filters.fromClass) &&
          (filters.paidStatus === "" || student.status === filters.paidStatus) &&
          (searchTerm === "" ||
            student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            student.assignedClass.toLowerCase().includes(searchTerm.toLowerCase())),
      )
  }, [students, transactions, searchTerm, filters])

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const student = students.find((s) => s.id === paymentForm.studentId)
    if (!student) {
      alert("Please select a student")
      return
    }

    if (paymentForm.amount <= 0) {
      alert("Please enter a valid amount")
      return
    }

    addTransaction({
      date: new Date().toISOString().slice(0, 10),
      description: `School fee payment for ${student.fullName}`,
      amount: paymentForm.amount,
      type: "income",
      studentId: student.id,
    })

    setPaymentForm({ studentId: "", amount: 0 })
  }

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!expenseForm.description || expenseForm.amount <= 0) {
      alert("Please enter description and valid amount")
      return
    }

    addTransaction({
      date: new Date().toISOString().slice(0, 10),
      description: expenseForm.description,
      amount: expenseForm.amount,
      type: "expense",
    })

    setExpenseForm({ description: "", amount: 0 })
  }

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((t) => searchTerm === "" || t.description.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [transactions, searchTerm])

  const handlePrint = () => {
    if (!tableRef.current) return
    const printContents = tableRef.current.innerHTML
    const originalContents = document.body.innerHTML
    document.body.innerHTML = printContents
    window.print()
    document.body.innerHTML = originalContents
    window.location.reload()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Financial Management</h1>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-400">Manage school finances and student fee payments</div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Income</p>
              <p className="text-2xl font-bold text-green-600">
                {settings.currency}
                {financialStats.totalIncome.toFixed(2)}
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
                {financialStats.totalExpenses.toFixed(2)}
              </p>
            </div>
            <div className="text-3xl">📉</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Net Balance</p>
              <p className={`text-2xl font-bold ${financialStats.netBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                {settings.currency}
                {financialStats.netBalance.toFixed(2)}
              </p>
            </div>
            <div className="text-3xl">⚖️</div>
          </div>
        </div>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Pending Fees</p>
              <p className="text-2xl font-bold text-red-600">
                {settings.currency}
                {financialStats.pendingFees.toFixed(2)}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{financialStats.studentsUnpaid} students</p>
            </div>
            <div className="text-3xl">⚠️</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Students Paid</p>
              <p className="text-2xl font-bold text-green-600">{financialStats.studentsPaid}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {students.length > 0 ? Math.round((financialStats.studentsPaid / students.length) * 100) : 0}% of
                students
              </p>
            </div>
            <div className="text-3xl">✅</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Students Unpaid</p>
              <p className="text-2xl font-bold text-red-600">{financialStats.studentsUnpaid}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {students.length > 0 ? Math.round((financialStats.studentsUnpaid / students.length) * 100) : 0}% of
                students
              </p>
            </div>
            <div className="text-3xl">❌</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Monthly Collected</p>
              <p className="text-2xl font-bold text-green-600">
                {settings.currency}
                {financialStats.monthlyCollected.toFixed(2)}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </p>
            </div>
            <div className="text-3xl">💰</div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex space-x-8 px-6">
            {[
              { id: "overview", label: "Monthly Fee Status", icon: "📊" },
              { id: "payment", label: "Record Payment", icon: "💳" },
              { id: "expense", label: "Add Expense", icon: "📝" },
              { id: "history", label: "Transaction History", icon: "📋" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600 dark:text-blue-400"
                    : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === "overview" && (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Monthly Fee Status - {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                </h2>
                <div className="flex gap-2">
                  <select
                    value={filters.fromClass}
                    onChange={(e) => setFilters({ ...filters, fromClass: e.target.value })}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">All Classes</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.className}>
                        {cls.className} (Class {cls.classNumber})
                      </option>
                    ))}
                  </select>
                  <select
                    value={filters.paidStatus}
                    onChange={(e) => setFilters({ ...filters, paidStatus: e.target.value })}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">All</option>
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                  <button
                    onClick={handlePrint}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
                  >
                    Print
                  </button>
                </div>
              </div>

              <div ref={tableRef}>
                {monthlyFeeStatus.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">No students found</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full table-auto">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-700">
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Student Name
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Class
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Amount Due
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Amount Paid
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Balance
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Payment Date
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {monthlyFeeStatus.map((student) => (
                          <tr key={student.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {student.fullName}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {student.assignedClass || "N/A"}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {settings.currency}
                              {student.amountDue.toFixed(2)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-green-600">
                              {settings.currency}
                              {student.amountPaid.toFixed(2)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm">
                              <span className={student.balance <= 0 ? "text-green-600" : "text-red-600"}>
                                {settings.currency}
                                {student.balance.toFixed(2)}
                              </span>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  student.status === "paid"
                                    ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                                    : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                                }`}
                              >
                                {student.status === "paid" ? "Paid" : "Unpaid"}
                              </span>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                              {student.paymentDate ? new Date(student.paymentDate).toLocaleDateString() : "N/A"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "payment" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Record Student Fee Payment</h2>
              <form onSubmit={handlePaymentSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Select Class First *
                    </label>
                    <select
                      value={filters.fromClass}
                      onChange={(e) => {
                        setFilters({ ...filters, fromClass: e.target.value })
                        setPaymentForm({ ...paymentForm, studentId: "" }) // Reset student selection
                      }}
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
                      Select Student *
                    </label>
                    <select
                      value={paymentForm.studentId}
                      onChange={(e) => setPaymentForm({ ...paymentForm, studentId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      disabled={!filters.fromClass}
                      required
                    >
                      <option value="">-- Select Student --</option>
                      {students
                        .filter((student) => student.assignedClass === filters.fromClass)
                        .map((student) => (
                          <option key={student.id} value={student.id}>
                            {student.fullName} ({student.assignedClass})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Payment Amount ({settings.currency}) *
                    </label>
                    <input
                      type="number"
                      value={paymentForm.amount}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, amount: Number.parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>

                {filters.fromClass && (
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Students in {filters.fromClass}:{" "}
                    {students.filter((s) => s.assignedClass === filters.fromClass).length}
                  </div>
                )}

                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md transition-colors"
                  disabled={!paymentForm.studentId || !paymentForm.amount}
                >
                  Record Payment
                </button>
              </form>
            </div>
          )}

          {activeTab === "expense" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Add General Expense</h2>
              <form onSubmit={handleExpenseSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Expense Description *
                    </label>
                    <input
                      type="text"
                      value={expenseForm.description}
                      onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      placeholder="e.g., Office supplies, Utilities, Maintenance"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Expense Amount ({settings.currency}) *
                    </label>
                    <input
                      type="number"
                      value={expenseForm.amount}
                      onChange={(e) =>
                        setExpenseForm({ ...expenseForm, amount: Number.parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md transition-colors"
                >
                  Add Expense
                </button>
              </form>
            </div>
          )}

          {activeTab === "history" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Transaction History</h2>
                <div className="w-64">
                  <input
                    type="text"
                    placeholder="Search transactions by description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>

              {filteredTransactions.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">No transactions found</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full table-auto">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-700">
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Description
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Type
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredTransactions.map((transaction) => (
                        <tr key={transaction.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                            {new Date(transaction.date).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-4 text-sm text-gray-900 dark:text-white">{transaction.description}</td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                transaction.type === "income"
                                  ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                                  : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                              }`}
                            >
                              {transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
                            </span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm">
                            <span className={transaction.type === "income" ? "text-green-600" : "text-red-600"}>
                              {settings.currency}
                              {transaction.amount.toFixed(2)}
                            </span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => {
                                if (confirm("Are you sure you want to delete this transaction?")) {
                                  deleteTransaction(transaction.id)
                                }
                              }}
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
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
