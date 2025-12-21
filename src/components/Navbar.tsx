import React from 'react'
import Image from 'next/image'
import logo from "@/../public/sm.png"
import { NavUser } from './nav-user'
import { SidebarToggle } from './SidebarToggle'
import { AddMemoryButton } from './AddMemoryButton'

const Navbar = () => {
  return (
    <nav className='w-full shrink-0 py-2 px-4 flex justify-between items-center' >
      <div className='flex items-center gap-4'>
        <Image
            src={logo}
            alt="Logo"
            width={logo.width/6}
            height={logo.height/6}
            className="invert dark:invert-0"
        />
      </div>
      <div className='h-auto w-auto flex justify-end items-center gap-4' >
        <AddMemoryButton />
        <SidebarToggle />
        <NavUser />
      </div>
    </nav>
  )
}
export default Navbar