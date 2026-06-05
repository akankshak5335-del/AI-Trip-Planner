import React from 'react'
import Link from 'next/link'
import { Plane } from 'lucide-react'

const Footer = () => {
  return (
    <footer className='border-t border-border bg-background'>
      <div className='max-w-7xl mx-auto px-6 py-10'>
        <div className='flex flex-col md:flex-row items-center justify-between gap-6'>
          {/* Logo */}
          <Link href='/' className='flex items-center gap-2'>
            <Plane className='h-4 w-4 text-primary' />
            <span className='font-semibold'>AI Trip Planner</span>
          </Link>

          {/* Links */}
          <div className='flex gap-6 text-sm text-muted-foreground'>
            <Link href='/about' className='hover:text-foreground smooth-transition'>About Us</Link>
          </div>

          {/* Copyright */}
          <p className='text-sm text-muted-foreground'>
            © {new Date().getFullYear()} AI Trip Planner
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer