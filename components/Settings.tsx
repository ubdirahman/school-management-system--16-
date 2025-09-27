"use client"

import type React from "react"

import { useState } from "react"
import { useSchool } from "@/contexts/SchoolContext"

export default function Settings() {
  const { settings, updateSettings } = useSchool()
  const [formData, setFormData] = useState(settings)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateSettings(formData)
  }

  const handleExportData = () => {
    const dataToExport = {
      students: JSON.parse(localStorage.getItem("students") || "[]"),
      teachers: JSON.parse(localStorage.getItem("teachers") || "[]"),
      classes: JSON.parse(localStorage.getItem("schoolClasses") || "[]"),
      classSubjects: JSON.parse(localStorage.getItem("classSubjects") || "{}"),
      transactions: JSON.parse(localStorage.getItem("financeTransactions") || "[]"),
      studentAttendance: JSON.parse(localStorage.getItem("studentAttendance") || "[]"),
      teacherAttendance: JSON.parse(localStorage.getItem("teacherAttendanceRecords") || "[]"),
      examResults: JSON.parse(localStorage.getItem("examResultsData") || "[]"),
      academicRecords: JSON.parse(localStorage.getItem("academicRecords") || "[]"),
      settings: JSON.parse(localStorage.getItem("schoolSettings") || "{}"),
    }

    const jsonData = JSON.stringify(dataToExport, null, 2)
    const blob = new Blob([jsonData], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${settings.schoolName.replace(/\s+/g, "_")}_Backup_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleClearAllData = () => {
    if (confirm("ARE YOU ABSOLUTELY SURE you want to delete ALL school data? This action cannot be undone!")) {
      const confirmationText = prompt('To confirm deletion, please type "DELETE ALL DATA" in capital letters:')
      if (confirmationText === "DELETE ALL DATA") {
        const keysToClear = [
          "students",
          "teachers",
          "schoolClasses",
          "classSubjects",
          "financeTransactions",
          "studentAttendance",
          "teacherAttendanceRecords",
          "examResultsData",
          "academicRecords",
          "schoolSettings",
        ]
        keysToClear.forEach((key) => localStorage.removeItem(key))
        alert("All school data has been cleared. Please refresh the page.")
        window.location.reload()
      } else {
        alert("Deletion cancelled. Confirmation text did not match.")
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">System Settings</h1>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-400">
        Configure school information and system preferences
      </div>

      <div className="text-xs text-gray-500 dark:text-gray-400">Last saved: {new Date().toLocaleString()}</div>

      {/* Tab Navigation */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex space-x-8 px-6">
            <button className="py-4 px-1 border-b-2 border-blue-500 text-blue-600 dark:text-blue-400 font-medium text-sm">
              <span className="mr-2">🏫</span>
              School Info
            </button>
            <button className="py-4 px-1 border-b-2 border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 font-medium text-sm">
              <span className="mr-2">💾</span>
              Data Management
            </button>
            <button className="py-4 px-1 border-b-2 border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 font-medium text-sm">
              <span className="mr-2">⚙️</span>
              System
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* School Information Form */}
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">School Information</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                Configure basic school information and contact details
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">System Name</label>
                  <input
                    type="text"
                    value={formData.systemName}
                    onChange={(e) => setFormData({ ...formData, systemName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    placeholder="This name appears in the sidebar header"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">School Name</label>
                  <input
                    type="text"
                    value={formData.schoolName}
                    onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Currency</label>
                  <select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="$">$</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Default Fee Amount
                  </label>
                  <input
                    type="number"
                    value={formData.defaultFeeAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, defaultFeeAmount: Number.parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  School Address
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  rows={3}
                />
              </div>
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md transition-colors"
              >
                Save Settings
              </button>
            </form>

            {/* Data Management Section */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-6 mt-8">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Data Management</h2>
              <div className="space-y-4">
                <button
                  onClick={handleExportData}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-md transition-colors mr-4"
                >
                  <span className="mr-2">📤</span>
                  Export All Data
                </button>
                <button
                  onClick={handleClearAllData}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-md transition-colors"
                >
                  <span className="mr-2">🗑️</span>
                  Clear All School Data
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
