#!/usr/bin/env tsx

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

console.log('Available Prisma models:')
console.log(Object.getOwnPropertyNames(prisma).filter(name => 
  !name.startsWith('_') && 
  !name.startsWith('$') && 
  typeof (prisma as any)[name] === 'object'
))

// Check specifically for email-related models
const emailModels = Object.getOwnPropertyNames(prisma).filter(name => 
  name.toLowerCase().includes('email')
)
console.log('Email-related models:', emailModels)

prisma.$disconnect()