'use client'
import React, { useState, useEffect } from 'react'
import Image from 'next/image';
import Link from 'next/link'
import { Button } from '@/components/ui/button';
import { SignInButton, UserButton, useUser } from '@clerk/nextjs';
import { usePathname } from 'next/navigation';
import { Plane } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { ADMIN_ID } from '@/convex/schema';

const ADMIN_EMAIL = "omkarkakade701@gmail.com";

const menuOptions = [
  {
    name: 'Home',
    path: '/'
  },
  {
    name: 'Pricing',
    path: '/pricing'
  },
  {
    name: 'About Us',
    path: '/about'
  }
]

const Header = () => {
  const {user, isLoaded: userLoaded}=useUser();
  const path=usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch - render placeholder until mounted
  if (!mounted || !userLoaded) {
    return (
      <div className='sticky top-0 z-50 w-full border-b border-border bg-background'>
        <div className='max-w-7xl mx-auto flex items-center justify-between px-6 py-3'>
          <div className='w-32 h-8 bg-muted animate-pulse rounded' />
          <div className='hidden md:flex gap-1 items-center'>
            <div className='w-16 h-8 bg-muted animate-pulse rounded' />
            <div className='w-16 h-8 bg-muted animate-pulse rounded' />
            <div className='w-16 h-8 bg-muted animate-pulse rounded' />
          </div>
          <div className='w-24 h-9 bg-muted animate-pulse rounded-lg' />
        </div>
      </div>
    );
  }

  return (
    <div className='sticky top-0 z-50 w-full border-b border-border bg-background'>
      <div className='max-w-7xl mx-auto flex items-center justify-between px-6 py-3'>
        {/* Logo */}
        <Link href='/' className='flex items-center gap-3 group'>
          <div className='p-2 rounded-lg hover:bg-secondary smooth-transition'>
            <Plane className='h-5 w-5 text-primary' />
          </div>
          <h2 className='text-lg font-bold gradient-text'>AI Trip Planner</h2>
        </Link>

        {/* menu options */}
        <div className='hidden md:flex gap-1 items-center'>
          {menuOptions.map((menu,index) => (
            <Link key={index} href={menu.path}>
              <div className={`px-4 py-2 rounded-lg text-sm font-medium smooth-transition ${
                path === menu.path
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}>
                {menu.name}
              </div>
            </Link>
          ))}
        </div>

        {/* get started button */}
        <div className='flex gap-3 items-center'>
          {path !== '/admin' && <ThemeToggle />}
          {!user ? (
            <SignInButton mode='modal'>
              <Button className='rounded-lg font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-4'>
                Get Started
              </Button>
            </SignInButton>
          ) : (
            <div className='flex items-center gap-2'>
              {(user.id === ADMIN_ID || user.primaryEmailAddress?.emailAddress === ADMIN_EMAIL) && (
                <Link href='/admin'>
                  <Button className='rounded-lg h-9 text-sm font-medium bg-purple-500 text-white hover:bg-purple-600'>
                    Admin
                  </Button>
                </Link>
              )}
              {path === '/create-new-trip' ? (
                <Link href='/my-trips'>
                  <Button className='rounded-lg h-9 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/80'>
                    View Trips
                  </Button>
                </Link>
              ) : (
                <Link href='/create-new-trip'>
                  <Button className='rounded-lg h-9 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5'>
                    <span>+</span> New Trip
                  </Button>
                </Link>
              )}
              <div className='ml-1 scale-135'>
                <UserButton />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Header