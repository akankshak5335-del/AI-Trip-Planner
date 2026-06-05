import { TripInfo } from "@/app/create-new-trip/_components/ChatBox";
import { createContext } from "react";

export type TripContextType = {
    tripDetailInfo: TripInfo | null,
    setTripDetailInfo: React.Dispatch<React.SetStateAction<TripInfo | null>>,
    initialPrompt: string | null,
    setInitialPrompt: (prompt: string | null) => void,
    isEditing: boolean,
    setIsEditing: (editing: boolean) => void,
    editingTripId: string | null,
    setEditingTripId: (tripId: string | null) => void
}

export const TripDetailContext = createContext<TripContextType | undefined>(undefined)