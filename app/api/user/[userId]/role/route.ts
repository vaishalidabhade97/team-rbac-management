import { checkUserPermission, getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { Role } from "@/app/types";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
    try {
        const { userId } = await context.params
        const currentUser = await getCurrentUser()

        if (!currentUser || !checkUserPermission(currentUser, Role.ADMIN)) {
            return NextResponse.json({
                error: "You are not authorized to assign role"
            }, { status: 401 })
        }
        console.log('Current user:', currentUser, 'Target user ID:', userId)
        // Prevent user from changing their own role
        if (currentUser.id === userId){
            return NextResponse.json({
                error: "You cannot change your own role"
            }, {
                status: 401
            })
        }

        const { role } = await request.json()

        // Validate role
        const validateRoles = [Role.MANAGER, Role.USER]

        if (!role || !validateRoles.includes(role)) {
            return NextResponse.json({
                error: "Invalid role or you cannot have more than one ADMIN role"
            }, {
                status: 404
            })
        }


        // Update user's team assignment
        const updatedUser = await prisma.user.update({
            where: {
                id: userId
            },
            data: {
                role
            },
            include: {
                team: true
            }
        })

        return NextResponse.json({
            user: updatedUser,
            message: `User role updated to ${role} successfully!`
        })

    } catch (error) {
        console.error('Role assignment error: ', error)
        if (error instanceof Error && error.message.includes("Record to update not found")) {
            return NextResponse.json({
                error: "User not found"
            }, {
                status: 404
            })
        }
        
        return NextResponse.json({
            error: "Internal server error, Something went wrong!"
        }, {
            status: 500
        })
    }
}