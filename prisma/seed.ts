import { hashPassword } from "@/app/lib/auth";
import { Role } from "@/app/types";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg"

const databaseUrl = process.env.DATABASE_URL!
if (!databaseUrl) {
    throw new Error(
        'DATABASE_URL is not set. Create a .env file or set DATABASE_URL in your environment before starting the app.'
    )
}

const prisma = new PrismaClient({
    adapter: new PrismaPg(databaseUrl)
})

async function main() {
    console.log("Starting database seeding...")
    // Create teams
    const teams = await Promise.all([
        prisma.team.create({
            data: {
                name: "Engineering",
                description: "Software Development Team",
                code: "ENG-2024"
            }
        }),
        prisma.team.create({
            data: {
                name: "Marketing",
                description: "Marketing and Sales Team",
                code: "MKT-2024"
            }
        }),
        prisma.team.create({
            data: {
                name: "Operations",
                description: "Operations and Support Team",
                code: "OPS-2024"
            }
        })

    ])

    // Create sample users
    const sampleUsers = [
        {
            name: "John Developer",
            email: "john@company.com",
            team: teams[0],
            role: Role.MANAGER
        },
        {
            name: "Jane Designer",
            email: "jane@company.com",
            team: teams[0],
            role: Role.USER
        },
        {
            name: "Bob Marketer",
            email: "bob@company.com",
            team: teams[1],
            role: Role.MANAGER
        },
        {
            name: "Alice Sales",
            email: "alice@company.com",
            team: teams[1],
            role: Role.USER
        }
    ]
    for (const userData of sampleUsers) {
        await prisma.user.create({
            data: {
                name: userData.name,
                email: userData.email,
                password: await hashPassword("123456"),
                role: userData.role,
                teamId: userData.team.id
            }
        })
    }
    console.log("Database seeded successfully!")
}

main()
.catch((e) => {
    console.error("Seeding error:", e)
    process.exit(1)
})
.finally(async () => {
    await prisma.$disconnect()
})