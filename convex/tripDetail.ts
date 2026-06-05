import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { nanoid } from "nanoid";


export const CreateTripDetail = mutation({
    args:{
        tripId:v.string(),
        uid:v.id('UserTable'),
        tripDetail:v.any()
    },
    handler:async(ctx,args)=>{
        const result = await ctx.db.insert('TripDetailTable',{
            tripDetail:args.tripDetail,
            tripId:args.tripId,
            uid:args.uid
        });
    }
})

export const getUserTrips = query({
    args:{
        uid:v.id('UserTable')
    },
    handler:async(ctx,args)=>{
        return await ctx.db
            .query('TripDetailTable')
            .filter((q) => q.eq(q.field('uid'), args.uid))
            .collect();
    }
})

export const getTripById = query({
    args:{
        tripId:v.string()
    },
    handler:async(ctx,args)=>{
        const trip = await ctx.db
            .query('TripDetailTable')
            .filter((q) => q.eq(q.field('tripId'), args.tripId))
            .first();
        return trip;
    }
})

export const deleteTrip = mutation({
    args:{
        tripId:v.string()
    },
    handler:async(ctx,args)=>{
        const trip = await ctx.db
            .query('TripDetailTable')
            .filter((q) => q.eq(q.field('tripId'), args.tripId))
            .first();

        if(trip){
            await ctx.db.delete(trip._id);
        }
    }
})

export const deleteAllTrips = mutation({
    args:{
        uid:v.id('UserTable')
    },
    handler:async(ctx,args)=>{
        const trips = await ctx.db
            .query('TripDetailTable')
            .filter((q) => q.eq(q.field('uid'), args.uid))
            .collect();

        for(const trip of trips){
            await ctx.db.delete(trip._id);
        }
    }
})

export const updateTripImages = mutation({
    args:{
        tripId:v.string(),
        tripDetail:v.any()
    },
    handler:async(ctx,args)=>{
        const trip = await ctx.db
            .query('TripDetailTable')
            .filter((q) => q.eq(q.field('tripId'), args.tripId))
            .first();

        if(trip){
            await ctx.db.patch(trip._id, { tripDetail: args.tripDetail });
        }
    }
})

export const generateShareToken = mutation({
    args:{
        tripId:v.string()
    },
    handler:async(ctx,args)=>{
        const trip = await ctx.db
            .query('TripDetailTable')
            .filter((q) => q.eq(q.field('tripId'), args.tripId))
            .first();

        if(trip){
            const shareToken = nanoid(12);
            await ctx.db.patch(trip._id, { shareToken });
            return shareToken;
        }
        return null;
    }
})

export const getTripByShareToken = query({
    args:{
        shareToken:v.string()
    },
    handler:async(ctx,args)=>{
        const trip = await ctx.db
            .query('TripDetailTable')
            .filter((q) => q.eq(q.field('shareToken'), args.shareToken))
            .first();
        return trip;
    }
})

export const listAllTrips = query({
    args: {
        page: v.optional(v.number()),
        limit: v.optional(v.number()),
        search: v.optional(v.string()),
        sortBy: v.optional(v.union(v.literal("destination"), v.literal("createdAt"))),
        sortOrder: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
    },
    handler: async (ctx, args) => {
        const limit = args.limit ?? 10;
        const page = args.page ?? 0;
        const search = args.search?.toLowerCase() ?? "";
        const sortBy = args.sortBy ?? "destination";
        const sortOrder = args.sortOrder ?? "asc";

        let allTrips = await ctx.db.query("TripDetailTable").collect();

        if (search) {
            allTrips = allTrips.filter(t => {
                const dest = (t.tripDetail as any)?.destination?.toLowerCase() ?? "";
                return dest.includes(search);
            });
        }

        allTrips.sort((a, b) => {
            let valA: string, valB: string;
            if (sortBy === "destination") {
                valA = (a.tripDetail as any)?.destination?.toLowerCase() ?? "";
                valB = (b.tripDetail as any)?.destination?.toLowerCase() ?? "";
            } else {
                valA = a._id;
                valB = b._id;
            }
            if (valA < valB) return sortOrder === "asc" ? -1 : 1;
            if (valA > valB) return sortOrder === "asc" ? 1 : -1;
            return 0;
        });

        const total = allTrips.length;
        const skip = page * limit;
        const paginatedTrips = allTrips.slice(skip, skip + limit);

        return {
            trips: paginatedTrips,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        };
    },
});

export const adminDeleteTrip = mutation({
    args: {
        tripId: v.id("TripDetailTable"),
    },
    handler: async (ctx, args) => {
        await ctx.db.delete(args.tripId);
    },
});

export const getTripWithUser = query({
    args: {
        tripId: v.id("TripDetailTable"),
    },
    handler: async (ctx, args) => {
        const trip = await ctx.db.get(args.tripId);
        if (!trip) return null;

        const user = await ctx.db.get(trip.uid);
        return {
            ...trip,
            user: user ? {
                name: user.name,
                email: user.email,
                imageUrl: user.imageUrl,
            } : null,
        };
    },
});