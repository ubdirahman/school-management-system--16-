import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Seeding database...")

  // Create school settings
  const settings = await prisma.schoolSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      schoolName: "Demo School",
      systemName: "October Management",
      academicYear: "2024-2025",
      phone: "+1-234-567-8900",
      email: "admin@demoschool.edu",
      currency: "USD",
      defaultFeeAmount: 7,
      address: "123 Education Street, Learning City",
    },
  })

  // Create teachers
  const teachers = await Promise.all([
    prisma.teacher.upsert({
      where: { phone: "+1-555-0101" },
      update: {},
      create: {
        fullName: "John Smith",
        address: "123 Teacher Lane",
        phone: "+1-555-0101",
      },
    }),
    prisma.teacher.upsert({
      where: { phone: "+1-555-0102" },
      update: {},
      create: {
        fullName: "Sarah Johnson",
        address: "456 Education Ave",
        phone: "+1-555-0102",
      },
    }),
    prisma.teacher.upsert({
      where: { phone: "+1-555-0103" },
      update: {},
      create: {
        fullName: "Michael Brown",
        address: "789 Learning Blvd",
        phone: "+1-555-0103",
      },
    }),
  ])

  // Create school classes
  const classes = await Promise.all([
    prisma.schoolClass.upsert({
      where: { className: "Class 1" },
      update: {},
      create: {
        className: "Class 1",
        classNumber: 1,
      },
    }),
    prisma.schoolClass.upsert({
      where: { className: "Class 2" },
      update: {},
      create: {
        className: "Class 2",
        classNumber: 2,
      },
    }),
    prisma.schoolClass.upsert({
      where: { className: "Class 3" },
      update: {},
      create: {
        className: "Class 3",
        classNumber: 3,
      },
    }),
  ])

  // Create class subjects
  await prisma.classSubject.createMany({
    data: [
      { className: "Class 1", subjectName: "Mathematics", teacherPhone: "+1-555-0101" },
      { className: "Class 1", subjectName: "English", teacherPhone: "+1-555-0102" },
      { className: "Class 1", subjectName: "Science", teacherPhone: "+1-555-0103" },
      { className: "Class 1", subjectName: "Social Studies", teacherPhone: "+1-555-0101" },
      { className: "Class 2", subjectName: "Mathematics", teacherPhone: "+1-555-0101" },
      { className: "Class 2", subjectName: "English", teacherPhone: "+1-555-0102" },
      { className: "Class 2", subjectName: "Science", teacherPhone: "+1-555-0103" },
      { className: "Class 2", subjectName: "Social Studies", teacherPhone: "+1-555-0102" },
      { className: "Class 2", subjectName: "Art", teacherPhone: "+1-555-0103" },
    ],
    skipDuplicates: true,
  })

  // Create students
  const students = await Promise.all([
    prisma.student.upsert({
      where: { id: "student1" },
      update: {},
      create: {
        id: "student1",
        fullName: "Alice Johnson",
        motherName: "Mary Johnson",
        address: "123 Student St",
        phone: "+1-555-1001",
        fees: 7,
        assignedClass: "Class 1",
        gender: "female",
      },
    }),
    prisma.student.upsert({
      where: { id: "student2" },
      update: {},
      create: {
        id: "student2",
        fullName: "Bob Smith",
        motherName: "Linda Smith",
        address: "456 Learning Ave",
        phone: "+1-555-1002",
        fees: 7,
        assignedClass: "Class 1",
        gender: "male",
      },
    }),
    prisma.student.upsert({
      where: { id: "student3" },
      update: {},
      create: {
        id: "student3",
        fullName: "Charlie Brown",
        motherName: "Susan Brown",
        address: "789 Education Blvd",
        phone: "+1-555-1003",
        fees: 7,
        assignedClass: "Class 2",
        gender: "male",
      },
    }),
  ])

  // Create sample transactions
  await prisma.transaction.createMany({
    data: [
      {
        date: new Date("2024-01-15"),
        description: "Monthly fee payment - Alice Johnson",
        amount: 100,
        type: "income",
        studentId: "student1",
      },
      {
        date: new Date("2024-01-15"),
        description: "Monthly fee payment - Bob Smith",
        amount: 100,
        type: "income",
        studentId: "student2",
      },
      {
        date: new Date("2024-01-20"),
        description: "Office supplies",
        amount: 50,
        type: "expense",
      },
    ],
    skipDuplicates: true,
  })

  console.log("✅ Database seeded successfully!")
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
