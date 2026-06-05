import React from 'react'

const About = () => {
  return (
    <div className='min-h-screen bg-background'>
      <div className='max-w-4xl mx-auto px-6 py-20'>
        <h1 className='text-4xl font-bold gradient-text mb-6'>About Us</h1>
        <div className='space-y-6 text-muted-foreground'>
          <p className='text-lg'>
            AI Trip Planner is your intelligent travel companion, designed to make trip planning effortless and enjoyable.
          </p>
          <p>
            We leverage cutting-edge AI technology to create personalized travel itineraries tailored to your preferences, budget, and schedule. From finding the best flights to recommending hidden gems at your destination, we handle the details so you can focus on the adventure.
          </p>
          <p>
            Our mission is simple: transform how people plan their trips. No more endless scrolling through travel blogs or juggling multiple booking platforms. Just tell us where you want to go, and we&apos;ll craft the perfect journey for you.
          </p>
          <div className='mt-10'>
            <h2 className='text-2xl font-semibold text-foreground mb-4'>Contact Us</h2>
            <a href="mailto:prajwalrajput24@gmail.com" className='hover:text-foreground smooth-transition'>prajwalrajput24@gmail.com</a>
          </div>
        </div>
      </div>
    </div>
  )
}

export default About