#!/bin/bash

echo "🚀 Setting up School Management System Database..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# Push database schema
echo "🗄️ Creating database tables..."
npx prisma db push

# Seed the database
echo "🌱 Seeding database with sample data..."
npm run db:seed

echo "✅ Database setup complete!"
echo ""
echo "🎉 Your School Management System is ready!"
echo "📊 You can view your database with: npx prisma studio"
echo "🚀 Start the development server with: npm run dev"
echo ""
echo "Database URL: postgresql://postgres:123@localhost:5432/school_management"
