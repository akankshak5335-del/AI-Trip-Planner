'use client'

import React from "react";
import {
  DraggableCardBody,
  DraggableCardContainer,
} from "@/components/ui/draggable-card";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useTripDetail } from "@/app/provider";
import { motion } from "motion/react";
import { MapPin } from "lucide-react";

const cityInfo: Record<string, { country: string; description: string }> = {
  Dubai: {
    country: "United Arab Emirates",
    description: "Luxury shopping, ultramodern architecture and a lively nightlife scene."
  },
  India: {
    country: "South Asia",
    description: "Ancient temples, vibrant cultures, and breathtaking landscapes."
  },
  Iceland: {
    country: "Nordic Island",
    description: "Dramatic landscapes with volcanoes, glaciers, and Northern Lights."
  },
  Japan: {
    country: "East Asia",
    description: "Ancient temples, cherry blossoms, and cutting-edge technology."
  },
  Norway: {
    country: "Scandinavia",
    description: "Fjords, northern lights, and stunning natural beauty."
  },
  "New Zealand": {
    country: "Oceania",
    description: "Adventure capital with stunning beaches and Maori culture."
  },
  Canada: {
    country: "North America",
    description: "Wild forests, mountain peaks, and vibrant city life."
  },
  Switzerland: {
    country: "Central Europe",
    description: "Alpine scenery, luxury watches, and world-class skiing."
  },
};

export function PopularCityList() {
  const { user, isLoaded: userLoaded } = useUser();
  const router = useRouter();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  if (!mounted || !userLoaded) {
    return (
      <div className="w-full flex flex-col items-center justify-center py-16 px-4">
        <div className="text-center mb-12">
          <p className="text-2xl md:text-4xl font-bold text-muted-foreground mb-2">
            If you&apos;re stuck, it&apos;s time to{" "}
            <span className="gradient-text">take off..</span>
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 md:gap-7 w-full max-w-6xl">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-44 w-44 md:h-52 md:w-52 bg-muted/30 animate-pulse rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const handleCityClick = (city: string) => {
    if (!user) {
      router.push("/sign-in");
      return;
    }
    router.push(`/create-new-trip?destination=${encodeURIComponent(city)}`);
  };

  const items = [
    {
      title: "Dubai",
      image: "https://images.unsplash.com/photo-1619806840163-38e329be64bb?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8ODB8fER1YmFpfGVufDB8fDB8fHww",
      rotation: -5,
    },
    {
      title: "India",
      image: "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8aW5kaWF8ZW58MHx8MHx8fDA%3D",
      rotation: -7,
    },
    {
      title: "Iceland",
      image: "https://images.unsplash.com/photo-1529963183134-61a90db47eaf?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8aWNlbGFuZHxlbnwwfHwwfHx8MA%3D%3D",
      rotation: 8,
    },
    {
      title: "Japan",
      image: "https://plus.unsplash.com/premium_photo-1661964177687-57387c2cbd14?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
      rotation: 10,
    },
    {
      title: "Norway",
      image: "https://images.unsplash.com/photo-1737728987249-37dff953f5a4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
      rotation: 2,
    },
    {
      title: "New Zealand",
      image: "https://images.unsplash.com/photo-1591640040362-f55d95a6b2bc?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Nnx8bmV3JTIwemVhbGFuZCUyMGxhbmRzY2FwZXxlbnwwfHwwfHx8MA%3D%3D",
      rotation: -7,
    },
    {
      title: "Canada",
      image: "https://images.unsplash.com/photo-1508693926297-1d61ee3df82a?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTB8fGNhbmFkYXxlbnwwfHwwfHx8MA%3D%3D",
      rotation: 4,
    },
    {
      title: "Switzerland",
      image: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8c3dpdHplcmxhbmR8ZW58MHx8fHww",
      rotation: -3,
    },
  ];

  return (
    <div className="w-full flex flex-col items-center justify-center py-16 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="text-center mb-12"
      >
        <p className="text-2xl md:text-4xl font-bold text-muted-foreground mb-2">
          If you&apos;re stuck, it&apos;s time to{" "}
          <span className="gradient-text">take off..</span>
        </p>
        <p className="text-sm text-muted-foreground/70">Click on a destination to start planning</p>
      </motion.div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 md:gap-7 w-full max-w-6xl">
        {items.map((item, index) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            whileHover={{ scale: 1.05, zIndex: 50 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            style={{
              transform: `rotate(${item.rotation}deg)`,
            }}
            className="flex items-center justify-center"
          >
            <DraggableCardBody
              className="cursor-pointer group relative overflow-hidden rounded-2xl"
              onClick={() => handleCityClick(item.title)}
            >
              <div className="relative h-44 w-44 md:h-52 md:w-52 overflow-hidden rounded-2xl">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                  <h3 className="text-white text-sm font-bold text-center drop-shadow-lg">
                    {item.title}
                  </h3>
                </div>
              </div>
              <div className="p-3 text-center bg-glass border-t border-border">
                <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors duration-300">
                  {item.title}
                </h3>
                <div className="flex items-center justify-center gap-1 mt-1">
                  <MapPin className="h-3 w-3 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">{cityInfo[item.title]?.country}</p>
                </div>
                <p className="text-xs text-muted-foreground/80 mt-1 line-clamp-2 leading-tight">
                  {cityInfo[item.title]?.description}
                </p>
              </div>
            </DraggableCardBody>
          </motion.div>
        ))}
      </div>
    </div>
  );
}