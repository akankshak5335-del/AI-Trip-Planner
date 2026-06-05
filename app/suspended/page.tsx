'use client'

import { useEffect } from 'react'
import { useClerk, useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { ShieldX } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function SuspendedPage() {
  const { signOut } = useClerk()
  const router = useRouter()

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-2xl p-8 text-center">
        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShieldX className="h-10 w-10 text-red-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Account Suspended</h1>
        <p className="text-slate-400 mb-6">
          Your account has been suspended and you no longer have access to the platform.
          If you believe this is a mistake, please contact support.
        </p>
        <Button
          onClick={() => signOut(() => router.push('/'))}
          variant="outline"
          className="border-slate-700 text-slate-300 hover:text-white hover:border-slate-500"
        >
          Sign Out
        </Button>
      </div>
    </div>
  )
}