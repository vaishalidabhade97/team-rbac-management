import { generateToken, hashPassword } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    try {
        const { name, email, password, teamCode } = await request.json()
        // Validate required fields
        if (!name || !email || !password) {
            return NextResponse.json({
                error: "Name, email, and password are required or not valid",
            },
                {
                    status: 400
                }
            )
        }

        // Find existing user
        const existingUser = await prisma.user.findUnique({
            where: { email }
        })

        if (existingUser) {
            return NextResponse.json({
                error: "User with this email already exists"
            }, {
                status: 409
            }
            )
        }

        let teamId: string | null = null;
        if (teamCode) {
            const team = await prisma.team.findUnique({
                where: { code: teamCode }
            })
            if (!team) {
                return NextResponse.json({
                    error: "Please enter a valid team code"
                }, {
                    status: 400
                })
            }
            teamId = team.id
        }

        const hashedPassword = await hashPassword(password)

        // First user to register becomes admin otherwise role will be user
        const userCount = await prisma.user.count()
        const role = userCount === 0 ? Role.ADMIN : Role.USER
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role,
                teamId
            },
            include: {
                team: true
            }
        })

        // Generate token
        const token = generateToken(user.id)

        const response = NextResponse.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                teamId: user.teamId,
                team: user.team,
                token
            }
        })

        // set token in httpOnly cookie
        response.cookies.set('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 // 7 days
        })

        return response
    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json({
            error: "Internal server error, Something went wrong!"
        }, {
            status: 500
        })
    }
}