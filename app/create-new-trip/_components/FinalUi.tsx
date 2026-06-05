import { Button } from "@/components/ui/button";
import { Globe2 } from "lucide-react";
import React from "react";
import { useRouter } from "next/navigation";


interface FinalUiProps {
  disable?: boolean;
  tripId?: string;
  isGenerating?: boolean;
}

const FinalUi = ({ disable, tripId, isGenerating = false }: FinalUiProps) => {
  const router = useRouter();

  const handleViewTrip = () => {
    if (tripId) {
      router.push(`/trip/${tripId}`);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center mt-6 p-6 bg-card rounded-xl">
      <Globe2 className="text-primary text-4xl animate-bounce" />

      <h2 className="mt-3 text-lg font-semibold text-primary">
        ✈️ {isGenerating ? 'Planning your dream trip...' : 'Your trip is ready!'}
      </h2>

      <p className="text-muted-foreground text-sm text-center mt-1">
        {isGenerating ? 'Gathering best destinations, activities, and travel details for you.' : 'Click below to view your personalized itinerary.'}
      </p>

      <Button
        disabled={disable || isGenerating}
        onClick={handleViewTrip}
        className="mt-4 w-full bg-primary hover:bg-primary/80"
      >
        {isGenerating ? 'Generating...' : 'View Trip'}
      </Button>

    </div>
  )
}

export default FinalUi
