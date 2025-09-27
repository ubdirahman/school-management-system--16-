"use client"

import React from "react"

import type { ReactElement } from "react"

import { useState, useMemo } from "react"
import { useSchool, type SchoolClass, type Subject } from "@/contexts/SchoolContext"

interface ClassManagementProps {
  classNumber?: number | null
}

export default function ClassManagement({ classNumber }: ClassManagementProps): ReactElement {
  const { classes, teachers, classSubjects, addClass, updateClass, deleteClass, updateClassSubjects } = useSchool()
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [formData, setFormData] = useState({
    className: "",
    classNumber: 1,
  })

  // Subject management for specific class
  const [subjectFormData, setSubjectFormData] = useState<Subject[]>([])

  const filteredClasses = useMemo(() => {
    return classes.filter(
      (cls) =>
        cls.className.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cls.classNumber.toString().includes(searchTerm),
    )
  }, [classes, searchTerm])

  const getSubjectCount = (classNum: number) => {
    if (classNum === 1) return 4
    if (classNum >= 2 && classNum <= 4) return 5
    if (classNum >= 5 && classNum <= 8) return 8
    if (classNum >= 9 && classNum <= 12) return 12
    return 4
  }

  const currentClass = useMemo(() => {
    if (classNumber) {
      return classes.find((cls) => cls.classNumber === classNumber)
    }
    return null
  }, [classes, classNumber])

  const currentSubjects = useMemo(() => {
    if (currentClass) {
      return classSubjects[currentClass.className] || []
    }
    return []
  }, [currentClass, classSubjects])

  // Initialize subject form data when class changes
  React.useEffect(() => {
    if (currentClass) {
      const subjectCount = getSubjectCount(currentClass.classNumber)
      const existingSubjects = classSubjects[currentClass.className] || []
      const newSubjects: Subject[] = []

      for (let i = 0; i < subjectCount; i++) {
        newSubjects.push(existingSubjects[i] || { subjectName: "", teacherPhone: "" })
      }

      setSubjectFormData(newSubjects)
    }
  }, [currentClass, classSubjects])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.className) {
      alert("Class name is required")
      return
    }

    if (editingClass) {
      updateClass(editingClass.id, formData)
      setEditingClass(null)
    } else {
      addClass(formData)
    }

    resetForm()
  }

  const resetForm = () => {
    setFormData({
      className: "",
      classNumber: 1,
    })
    setShowAddForm(false)
    setEditingClass(null)
  }

  const handleEdit = (cls: SchoolClass) => {
    setFormData({
      className: cls.className,
      classNumber: cls.classNumber,
    })
    setEditingClass(cls)
    setShowAddForm(true)
  }

  const handleDelete = (cls: SchoolClass) => {
    if (confirm(`Are you sure you want to delete ${cls.className}?`)) {
      deleteClass(cls.id)
    }
  }

  const handleSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!currentClass) return

    const validSubjects = subjectFormData.filter((subject) => subject.subjectName.trim() !== "")
    updateClassSubjects(currentClass.className, validSubjects)
  }

  const updateSubject = (index: number, field: keyof Subject, value: string) => {
    const newSubjects = [...subjectFormData]
    newSubjects[index] = { ...newSubjects[index], [field]: value }
    setSubjectFormData(newSubjects)
  }

  const clearAllSubjects = () => {
    if (currentClass && confirm(`Are you sure you want to clear all subjects for ${currentClass.className}?`)) {
      const subjectCount = getSubjectCount(currentClass.classNumber)
      const emptySubjects: Subject[] = Array(subjectCount).fill({ subjectName: "", teacherPhone: "" })
      setSubjectFormData(emptySubjects)
      updateClassSubjects(currentClass.className, [])
    }
  }

  // If viewing a specific class
  if (classNumber && currentClass) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {currentClass.className} (Class {currentClass.classNumber}) Details
          </h1>
        </div>

        <div className="text-sm text-gray-600 dark:text-gray-400">Manage subjects for {currentClass.className}</div>

        {/* Subject Management */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Manage Subjects for {currentClass.className}
            </h2>
            <button
              onClick={clearAllSubjects}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md transition-colors"
            >
              Clear All
            </button>
          </div>

          <form onSubmit={handleSubjectSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              {subjectFormData.map((subject, index) => (
                <div key={index} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Subject {index + 1}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Subject Name
                      </label>
                      <input
                        type="text"
                        value={subject.subjectName}
                        onChange={(e) => updateSubject(index, "subjectName", e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="Enter subject name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Assign Teacher
                      </label>
                      <select
                        value={subject.teacherPhone}
                        onChange={(e) => updateSubject(index, "teacherPhone", e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      >
                        <option value="">-- Select Teacher --</option>
                        {teachers.map((teacher) => (
                          <option key={teacher.id} value={teacher.phone}>
                            {teacher.fullName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md transition-colors"
            >
              Save Subjects for {currentClass.className}
            </button>
          </form>
        </div>

        {/* Current Subjects Display */}
        {currentSubjects.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Current Subjects</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentSubjects.map((subject, index) => (
                <div key={index} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 dark:text-white">{subject.subjectName}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Teacher: {teachers.find((t) => t.phone === subject.teacherPhone)?.fullName || "Not Assigned"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Default class management view
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Class Management</h1>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
        >
          {showAddForm ? "Cancel" : "Add Class"}
        </button>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-400">Manage classes and their subjects</div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Class List</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">({classes.length})</p>
            </div>
            <div className="text-3xl">🏫</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Add Class</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Create new classes</p>
            </div>
            <div className="text-3xl">➕</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Subject Management</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Class 1: 4 subjects • Class 2-4: 5 subjects • Class 5-8: 8 subjects • Class 9-12: 12 subjects
              </p>
            </div>
            <div className="text-3xl">📚</div>
          </div>
        </div>
      </div>

      {/* Add/Edit Class Form */}
      {showAddForm && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            {editingClass ? "Edit Class" : "Add New Class"}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Class Name *</label>
                <input
                  type="text"
                  value={formData.className}
                  onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="e.g., Form One, Grade A"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Class Number *
                </label>
                <select
                  value={formData.classNumber}
                  onChange={(e) => setFormData({ ...formData, classNumber: Number.parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => (
                    <option key={num} value={num}>
                      {num}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex space-x-4">
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md transition-colors"
              >
                {editingClass ? "Update Class" : "Add Class"}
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

      {/* Class List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Class List ({filteredClasses.length})</h2>
          <div className="w-64">
            <input
              type="text"
              placeholder="Search classes by name or number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
        </div>

        {filteredClasses.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            {searchTerm ? "No classes match your search." : "No classes found. Add classes to see them here."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Class Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Class Number
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Subjects
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredClasses.map((cls) => (
                  <tr key={cls.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {cls.className}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                      {cls.classNumber}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                      {classSubjects[cls.className]?.length || 0} configured
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => handleEdit(cls)}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(cls)}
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
    </div>
  )
}
