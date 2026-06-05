import React from 'react'

export const SelectTravelsList = [
  {
    id: 1,
    title: 'Just Me',
    desc: 'A sole traveler in exploration',
    icon: '✈️',
    people: '1'
  },
  {
    id: 2,
    title: 'A Couple',
    desc: 'Two travelers in tandem',
    icon: '🥂',
    people: '2 People'
  },
  {
    id: 3,
    title: 'Family',
    desc: 'A group of fun loving adventurers',
    icon: '🏡',
    people: '3 to 5 People'
  },
  {
    id: 4,
    title: 'Friends',
    desc: 'A bunch of thrill-seekers',
    icon: '⛺',
    people: '5 to 10 People'
  }
]


const GroupSizeUi = ({onSelectedOption}:any) => {
  return (
    <div className='w-full max-w-md mx-auto'>
      <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
        {SelectTravelsList.map((item,index)=>(
          <div key={index} className='p-4 border border-border rounded-2xl bg-card hover:border-primary hover:border-2 cursor-pointer text-center'
          onClick={()=>onSelectedOption(item.title+":"+item.people)}
        >
            <h2 className='text-2xl mb-1'>{item.icon}</h2>
            <h2 className='text-sm font-medium'>{item.title}</h2>
        </div>
        ))}
      </div>
    </div>
  )
}

export default GroupSizeUi
