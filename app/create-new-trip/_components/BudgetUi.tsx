import React from 'react'

export const SelectBudgetOptions = [
  {
    id: 1,
    title: 'Cheap',
    desc: 'Stay conscious of costs',
    icon: '💵',
    color: 'bg-green-100 text-green-600'
  },
  {
    id: 2,
    title: 'Moderate',
    desc: 'Keep cost on the average side',
    icon: '🔥',
    color: 'bg-yellow-100 text-yellow-600'
  },
  {
    id: 3,
    title: 'Luxury',
    desc: "Don't worry about cost",
    icon: '💎',
    color: 'bg-purple-100 text-purple-600'
  }
]


const BudgetUi = ({onSelectedOption}:any) => {
  return (
    <div className='w-full max-w-md mx-auto'>
      <div className='grid grid-cols-3 gap-3'>
        {SelectBudgetOptions.map((item,index)=>(
          <div key={index} className='p-4 border border-border rounded-2xl bg-card hover:border-primary hover:border-2 cursor-pointer flex flex-col items-center text-center'
          onClick={()=>onSelectedOption(item.title+":"+item.desc)}
          >
            <div className={`text-2xl p-2 rounded-full ${item.color}`}>{item.icon}</div>
            <h2 className='text-sm font-medium mt-2'>{item.title}</h2>
          </div>
        ))}
      </div>
    </div>
  )
}

export default BudgetUi
