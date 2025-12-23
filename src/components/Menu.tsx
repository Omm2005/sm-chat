'use client'
import React from 'react'
import { Button } from './ui/button'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Separator } from './ui/separator'
import { Toggle } from './ui/toggle'
import { useSidebar } from '@/hooks/use-sidebar'
import { useIsMobile } from '@/hooks/use-mobile'
import { MessageCircle } from 'lucide-react'

type Props = {}

const tabs = [
    {
        name: 'Memory',

    }
]
const Menu = (props: Props) => {
    const pathname = usePathname();
    const router = useRouter()
      const { isCollapsed, toggleSidebar } = useSidebar()
      const isMobile = useIsMobile()

  return (
      <div className={cn(
        'flex gap-2 bg-muted p-2 rounded-2xl',
        isMobile && 'bg-transparent p-0 rounded-none',
      )} >
        {
            !isMobile &&
            <>

        <Button variant={pathname === '/memory' ? 'default' : 'ghost'} className={cn('rounded-xl cursor-pointer')} onClick={() => {
            router.push('/memory')
        }}>
            Memory
        </Button>
        <Button variant={pathname === '/graph' ? 'default' : 'ghost'} className={cn('rounded-xl cursor-pointer')} onClick={() => {
            router.push('/graph')
        }}>
            Graph
        </Button>
        <Separator orientation='vertical' className='h-8 bg-muted-foreground'/>
                    </>
        }
            <Toggle   
              variant="outline"
              pressed={!isCollapsed}
              onClick={toggleSidebar}
              className={cn(
                "cursor-pointer gap-2 data-[state=on]:bg-foreground data-[state=on]:text-background data-[state=on]:border-foreground data-[state=on]:hover:bg-foreground rounded-xl",
                !isCollapsed && "bg-foreground text-background"
              )}
            >
                <MessageCircle className='size-4' />
                Chat
            </Toggle>
    </div>
  )
}

export default Menu
