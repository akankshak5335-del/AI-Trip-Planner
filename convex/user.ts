import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { ADMIN_ID } from "./schema";

export const CreateNewUser=mutation({
    args:{
        name:v.string(),
        email:v.string(),
        imageUrl:v.string()
    },
    handler: async(ctx,args) =>{
        console.log('[Convex] CreateNewUser called with email:', args.email);

        try {
            // Check if user already exists - use first() for efficiency
            const existingUser = await ctx.db.query("UserTable")
                .filter((q)=>q.eq(q.field('email'), args.email))
                .first();

            if (existingUser) {
                console.log('[Convex] User already exists:', args.email, 'ID:', existingUser._id);
                return existingUser;
            }

            // Create new user
            const userData = {
                name: args.name,
                email: args.email,
                imageUrl: args.imageUrl,
                role: "user" as const,
                suspended: false,
            };

            console.log('[Convex] Creating new user:', args.email);
            const result = await ctx.db.insert("UserTable", userData);

            // Return the full inserted document
            const inserted = await ctx.db.get(result);
            console.log('[Convex] User created successfully:', args.email, 'ID:', result);

            return inserted;
        } catch (error) {
            console.error('[Convex] Error in CreateNewUser:', error);
            throw error;
        }
    }
})

export const listAllUsers = query({
    args: {
        page: v.optional(v.number()),
        limit: v.optional(v.number()),
        search: v.optional(v.string()),
        sortBy: v.optional(v.union(v.literal("name"), v.literal("email"), v.literal("createdAt"))),
        sortOrder: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
    },
    handler: async (ctx, args) => {
        const limit = args.limit ?? 10;
        const page = args.page ?? 0;
        const search = args.search?.toLowerCase() ?? "";
        const sortBy = args.sortBy ?? "name";
        const sortOrder = args.sortOrder ?? "asc";

        let allUsers = await ctx.db.query("UserTable").collect();

        if (search) {
            allUsers = allUsers.filter(u =>
                u.name.toLowerCase().includes(search) ||
                u.email.toLowerCase().includes(search)
            );
        }

        allUsers.sort((a, b) => {
            let valA: string, valB: string;
            if (sortBy === "name") {
                valA = a.name.toLowerCase();
                valB = b.name.toLowerCase();
            } else if (sortBy === "email") {
                valA = a.email.toLowerCase();
                valB = b.email.toLowerCase();
            } else {
                valA = a._id;
                valB = b._id;
            }
            if (valA < valB) return sortOrder === "asc" ? -1 : 1;
            if (valA > valB) return sortOrder === "asc" ? 1 : -1;
            return 0;
        });

        const total = allUsers.length;
        const skip = page * limit;
        const paginatedUsers = allUsers.slice(skip, skip + limit);

        return {
            users: paginatedUsers,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        };
    },
});

export const getPlatformStats = query({
    args: {},
    handler: async (ctx) => {
        const allUsers = await ctx.db.query("UserTable").collect();
        const allTrips = await ctx.db.query("TripDetailTable").collect();

        const destinationCounts: Record<string, number> = {};
        for (const trip of allTrips) {
            const dest = (trip.tripDetail as any)?.destination;
            if (dest) {
                destinationCounts[dest] = (destinationCounts[dest] || 0) + 1;
            }
        }

        const popularDestinations = Object.entries(destinationCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([destination, count]) => ({ destination, count }));

        return {
            totalUsers: allUsers.length,
            totalTrips: allTrips.length,
            activeUsers: allUsers.filter(u => !u.suspended).length,
            suspendedUsers: allUsers.filter(u => u.suspended).length,
            popularDestinations,
        };
    },
});

export const suspendUser = mutation({
    args: {
        userId: v.id("UserTable"),
        suspended: v.boolean(),
    },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.userId, { suspended: args.suspended });
    },
});

export const deleteUser = mutation({
    args: {
        userId: v.id("UserTable"),
    },
    handler: async (ctx, args) => {
        const userTrips = await ctx.db.query("TripDetailTable")
            .filter((q) => q.eq(q.field("uid"), args.userId))
            .collect();

        for (const trip of userTrips) {
            await ctx.db.delete(trip._id);
        }

        await ctx.db.delete(args.userId);
    },
});

export const setUserRole = mutation({
    args: {
        userId: v.id("UserTable"),
        role: v.union(v.literal("admin"), v.literal("user")),
    },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.userId, { role: args.role });
    },
});

export const isAdmin = query({
    args: { userId: v.string() },
    handler: async (ctx, args) => {
        return args.userId === ADMIN_ID;
    },
});

export const getUserByEmail = query({
    args: { email: v.string() },
    handler: async (ctx, args) => {
        const user = await ctx.db.query("UserTable")
            .filter((q) => q.eq(q.field('email'), args.email))
            .first();
        return user;
    },
});

export const checkSuspension = query({
    args: { email: v.string() },
    handler: async (ctx, args) => {
        const user = await ctx.db.query("UserTable")
            .filter((q) => q.eq(q.field('email'), args.email))
            .first();
        if (!user) return { exists: false, suspended: false };
        return { exists: true, suspended: user.suspended ?? false };
    },
});