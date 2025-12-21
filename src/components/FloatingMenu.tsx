'use client'
import React from 'react'
import { Button } from './ui/button'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'

type Props = {}

const tabs = [
    {
        name: 'Memory',

    }
]
const FloatingMenu = (props: Props) => {
    const pathname = usePathname();
    const router = useRouter()
  return (
    <div className='absolute bottom-10 left-1/2 -translate-x-1/2 -translate-y-1/2 border-2 rounded-full p-1 gap-2 flex bg-transparent backdrop-blur-2xl z-10'>
        <Button variant={pathname === '/memory' ? 'default' : 'ghost'} className={cn('rounded-full cursor-pointer')} onClick={() => {
            router.push('/memory')
        }}>
            Memory
        </Button>
        <Button variant={pathname === '/graph' ? 'default' : 'ghost'} className={cn('rounded-full cursor-pointer')} onClick={() => {
            router.push('/graph')
        }}>
            Graph
        </Button>
    </div>
  )
}

export default FloatingMenu