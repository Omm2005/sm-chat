import React from 'react'
import Image from 'next/image'
import logo from "@/../public/sm.png"
import { NavUser } from './nav-user'
import { SidebarToggle } from './SidebarToggle'
import { AddMemoryButton } from './AddMemoryButton'
import small_logo from "@/../public/sm-small-logo.svg"
import Menu from './Menu'

const Navbar = () => {
  return (
    <nav className='w-full shrink-0 py-2 px-4 flex justify-between items-center'>
      <div className='flex items-center gap-4'>
        {/* <Image
            src={logo}
            alt="Logo"
            width={logo.width/5}
            height={logo.height/5}
            className="invert dark:invert-0 md:flex hidden"
        />
        <Image
            src={small_logo}
            alt="Logo"
            width={small_logo.width/6}
            height={small_logo.height/6}
            className="invert-0 dark:invert md:hidden flex"
        /> */}
        <div className='text-3xl font-semibold'>Better Chatbot</div>
      </div>
      <Menu />
      <div className='h-auto w-auto flex justify-end items-center gap-4' >
        {/* <AddMemoryButton /> */}
        {/* <SidebarToggle /> */}
        <NavUser />
      </div>
    </nav>
  )
}
export default Navbar