'use client'
import React, {useContext, useEffect, useState, useCallback, useMemo } from 'react'
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useUser } from '@clerk/nextjs';
import { UserDetailContext } from '@/context/UserDetailContext';
import { User } from '@clerk/nextjs/server';
import { TripContextType, TripDetailContext } from '@/context/TripDetailContext';
import { TripInfo } from './create-new-trip/_components/ChatBox';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ToastProvider } from '@/components/ui/toast';
import { useRouter } from 'next/navigation';




const Provider = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {


const {user, isLoaded: userLoaded}=useUser();
const router = useRouter();

// userEmail needs to be defined early for queries
const userEmail = user?.primaryEmailAddress?.emailAddress ?? '';

const CreateUser = useMutation(api.user.CreateNewUser)
const getUserByEmail = useQuery(api.user.getUserByEmail, { email: userEmail });
const [userDetail,setUserDetail] = useState<any>();
const [tripDetailInfo,setTripDetailInfo] = useState<TripInfo | null>(null);
const [initialPrompt, setInitialPrompt] = useState<string | null>(null);
const [isEditing, setIsEditing] = useState(false);
const [editingTripId, setEditingTripId] = useState<string | null>(null);
const [suspensionChecked, setSuspensionChecked] = useState(false);
const [userCreationError, setUserCreationError] = useState<string | null>(null);
const [isCreatingUser, setIsCreatingUser] = useState(false);

const [mounted, setMounted] = useState(false);
useEffect(() => setMounted(true), []);

// Reset userDetail when user changes (handles logout/login with different email)
useEffect(() => {
  // When user logs out (user becomes null), reset everything
  if (!user && userDetail) {
    console.log('[Provider] User logged out, resetting userDetail');
    setUserDetail(undefined);
    setSuspensionChecked(false);
    setUserCreationError(null);
  }
  // When user logs in with a different email, reset old data
  else if (userDetail && user) {
    const currentUserEmail = user?.primaryEmailAddress?.emailAddress ?? '';
    if (userDetail.email !== currentUserEmail) {
      console.log('[Provider] User changed, resetting userDetail');
      setUserDetail(undefined);
      setSuspensionChecked(false);
      setUserCreationError(null);
    }
  }
}, [user, userDetail]);

// All hooks MUST be called unconditionally - even when not mounted yet
const suspensionStatus = useQuery(api.user.checkSuspension, { email: userEmail });

// useCallback must be at top level with other hooks
const CreateNewUser = useCallback(async () => {
  if (user && !isCreatingUser) {
    setIsCreatingUser(true);
    setUserCreationError(null);

    try {
      console.log('[Provider] Creating/syncing user:', user.primaryEmailAddress?.emailAddress);

      const result = await CreateUser({
        email: user?.primaryEmailAddress?.emailAddress ?? '',
        imageUrl: user?.imageUrl,
        name: user?.fullName ?? ''
      });

      if (result) {
        setUserDetail(result);
        console.log('[Provider] User created/synced successfully:', result.email, 'ID:', result._id);
      } else {
        console.error('[Provider] CreateUser returned null/undefined');
        setUserCreationError('Failed to create user record');
      }
    } catch (error) {
      console.error('[Provider] Error creating user:', error);
      setUserCreationError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsCreatingUser(false);
    }
  }
}, [user, CreateUser, isCreatingUser]);

// useEffect for user creation - only trigger when user is loaded and no userDetail exists
useEffect(() => {
  if (user && userLoaded && !userDetail && !isCreatingUser) {
    console.log('[Provider] Triggering user creation for:', user.primaryEmailAddress?.emailAddress);
    CreateNewUser();
  }
}, [user, userLoaded, userDetail, isCreatingUser, CreateNewUser]);

// Fallback: use getUserByEmail query to set userDetail if CreateNewUser didn't work
useEffect(() => {
  if (getUserByEmail && !userDetail && userLoaded) {
    console.log('[Provider] Fallback: Found user via getUserByEmail:', getUserByEmail.email);
    setUserDetail(getUserByEmail);
  }
}, [getUserByEmail, userDetail, userLoaded]);

// useEffect for suspension check
useEffect(() => {
  if (!user || !suspensionStatus) return;

  // If user is suspended, redirect to suspended page
  if (suspensionStatus.suspended) {
    if (!window.location.pathname.startsWith('/suspended')) {
      router.push('/suspended');
    }
  } else if (suspensionStatus.exists || userDetail) {
    // Either user exists in DB OR userDetail is set (new user created)
    setSuspensionChecked(true);
  }
}, [user, suspensionStatus, router, userDetail]);

// Prevent hydration mismatch - render placeholder before mounting
// This comes AFTER all hooks
if (!mounted || !userLoaded) {
  return (
    <TooltipProvider>
      <ToastProvider>
        {children}
      </ToastProvider>
    </TooltipProvider>
  );
}

  return (
    <UserDetailContext.Provider value={{ userDetail, setUserDetail}}>
      <TripDetailContext.Provider value={{tripDetailInfo,setTripDetailInfo, initialPrompt, setInitialPrompt, isEditing, setIsEditing, editingTripId, setEditingTripId}}>
        <TooltipProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </TooltipProvider>
      </TripDetailContext.Provider>
    </UserDetailContext.Provider>

  )
}

export default Provider

export const useUserDetail = () => {
    return useContext(UserDetailContext);
}

export const useTripDetail = (): TripContextType => {
    const context = useContext(TripDetailContext);
    if (!context) {
        throw new Error("useTripDetail must be used within a TripDetailProvider");
    }
    return context;
}