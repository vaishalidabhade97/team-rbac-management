import 'dotenv/config'
import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
    throw new Error(
        'DATABASE_URL is not set. Create a .env file or set DATABASE_URL in your environment before starting the app.'
    )
}

export const prisma = new PrismaClient({
    adapter: new PrismaPg(databaseUrl),
})

// Database connection helper function

export async function checkDatabaseConnection() {
    try {
        await prisma.$queryRaw `SELECT 1`
        console.log("Database connection successful.")
        return true
    } catch (error) {
        console.error(`Database connection failed: ${error}`)
        return false
    }
}