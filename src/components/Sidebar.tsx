'use client'

import { cn } from '@/lib/utils'
import { usePathname } from 'next/navigation'
import React, { useRef, useCallback, useEffect } from 'react'
import { useMediaQuery } from "usehooks-ts"
import { useSidebar } from '@/hooks/use-sidebar'
import Chat from './Chat'

const MIN_WIDTH = 350
const MAX_WIDTH = 700
const DEFAULT_WIDTH = 400

const Sidebar = () => {
    const pathname = usePathname();
    const isMobile = useMediaQuery('(max-width: 768px)');
    const { isCollapsed, collapseSidebar, expandSidebar } = useSidebar();

    const isResizing = useRef(false);
    const sidebarRef = useRef<HTMLElement | null>(null);
    const [sidebarWidth, setSidebarWidth] = React.useState(DEFAULT_WIDTH);
    const [isDragging, setIsDragging] = React.useState(false);
    const hasDragged = useRef(false);

    const handleMouseMove = useCallback((e: MouseEvent) => {
        if (!isResizing.current) return;
        
        // Only set dragging after some movement to distinguish from click
        if (!hasDragged.current) {
            hasDragged.current = true;
            setIsDragging(true);
        }
        
        // For right sidebar, calculate width from right edge
        const windowWidth = window.innerWidth;
        let newWidth = windowWidth - e.clientX;
        
        // Clamp width between min and max
        if (newWidth < MIN_WIDTH) newWidth = MIN_WIDTH;
        if (newWidth > MAX_WIDTH) newWidth = MAX_WIDTH;
        
        // If dragged too far right, collapse
        if (windowWidth - e.clientX < MIN_WIDTH / 2) {
            collapseSidebar();
            isResizing.current = false;
            setIsDragging(false);
            return;
        }
        
        setSidebarWidth(newWidth);
    }, [collapseSidebar]);

    const handleMouseUp = useCallback(() => {
        isResizing.current = false;
        
        // If it was just a click (no drag), reset width with animation
        if (!hasDragged.current) {
            setSidebarWidth(DEFAULT_WIDTH);
        }
        
        hasDragged.current = false;
        setIsDragging(false);
        
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
    }, [handleMouseMove]);

    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        isResizing.current = true;
        hasDragged.current = false;
        // Don't set isDragging to true immediately - wait for actual movement
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, [handleMouseMove, handleMouseUp]);

    // Collapse on mobile
    useEffect(() => {
        if (isMobile) {
            collapseSidebar();
        } else {
            expandSidebar();
        }
    }, [isMobile, collapseSidebar, expandSidebar]);

    // Collapse on route change for mobile
    useEffect(() => {
        if (isMobile) {
            collapseSidebar();
        }
    }, [pathname, isMobile, collapseSidebar]);

    // Cleanup event listeners on unmount
    useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

    const mobileOpen = isMobile && !isCollapsed;

    return (
        <aside 
        suppressHydrationWarning
            className={cn(
                'group/sidebar h-full bg-background border-l border-foreground/5 overflow-hidden relative flex flex-col z-40',
                !isDragging && 'transition-[width,margin-right,opacity] duration-300 ease-[cubic-bezier(0.33,1,0.68,1)]',
                !isMobile && isCollapsed && 'opacity-0 pointer-events-none',
                isMobile && 'absolute inset-y-0 right-0 w-full max-w-full border-l-0 shadow-2xl transform transition-transform duration-300 ease-out bg-background',
                mobileOpen ? 'translate-x-0 pointer-events-auto' : isMobile ? 'translate-x-full pointer-events-none' : '',
            )}
            ref={sidebarRef}
            style={!isMobile ? { 
                width: sidebarWidth,
                marginRight: isCollapsed ? -sidebarWidth : 0,
            } : undefined}
        >

            {/* Chat component */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <Chat />
            </div>

            {/* Resize handle - on left side for right sidebar */}
            <div 
                onMouseDown={handleMouseDown}
                className='opacity-0 group-hover/sidebar:opacity-100 transition cursor-ew-resize absolute h-full w-2 bg-primary/10 hover:bg-primary/20 left-0 top-0' 
            />
        </aside>
    )
}
export default Sidebar
