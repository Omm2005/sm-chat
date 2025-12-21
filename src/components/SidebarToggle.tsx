'use client'

import { Button } from './ui/button'
import { PanelRightOpen, PanelRightClose, MessageCircle } from 'lucide-react'
import { useSidebar } from '@/hooks/use-sidebar'
import { Toggle } from './ui/toggle'
import { useIsMobile } from '@/hooks/use-mobile'

export function SidebarToggle() {
  const { isCollapsed, toggleSidebar } = useSidebar()
  const isMobile = useIsMobile()

  return (
    <Toggle  
      size="sm" 
      variant={'outline'}
      pressed={!isCollapsed}
      onClick={toggleSidebar}
      className="cursor-pointer gap-2"
    >
        <MessageCircle className='size-4' />
        {!isMobile && "Chat" }
    </Toggle>
  )
}
