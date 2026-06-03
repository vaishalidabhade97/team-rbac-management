import { generateToken, hashPassword, verifyPassword } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    try {
        const { email, password } = await request.json()
        // Validate required fields
        if (!email || !password) {
            return NextResponse.json({
                error: "Email and password are required or not valid",
            },
                {
                    status: 400
                }
            )
        }

        // Find existing user
        const userFromDb = await prisma.user.findUnique({
            where: { email },
            include: { team: true }
        })

        if (!userFromDb) {
            return NextResponse.json({
                error: "Invalid credentials"
            }, {
                status: 401
            }
            )
        }


        const isValidPassword = await verifyPassword(password, userFromDb.password)

        if (!isValidPassword) {
            return NextResponse.json({
                error: "Invalid credentials"
            },
            {
                status: 401
            }
        
        )

        }


        // Generate token
        const token = generateToken(userFromDb.id)

        const response = NextResponse.json({
            user: {
                id: userFromDb.id,
                email: userFromDb.email,
                name: userFromDb.name,
                role: userFromDb.role,
                teamId: userFromDb.teamId,
                team: userFromDb.team,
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
        console.error('Login error:', error)
        return NextResponse.json({
            error: "Internal server error, Something went wrong!"
        }, {
            status: 500
        })
    }
}