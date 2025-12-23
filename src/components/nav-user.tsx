'use client'
import {
  ArrowUpRight,
  BadgeCheck,
  Bell,
  ChevronsUpDown,
  CreditCard,
  LogOut,
  Sparkles,
} from "lucide-react"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { ThemeSwitcher } from '@/components/ui/shadcn-io/theme-switcher'
import { useSession, signOut } from "next-auth/react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
interface UserData {
  name: string
  email: string
  avatar: string
}

type Props = {}

const getDefaultUser = (): UserData => ({
  name: "Guest",
  email: "guest@example.com",
  avatar: ""
})

export function NavUser(props: Props) {
      const { data: session, status } = useSession()
    const { user } = session || {}
    const isMobile = useIsMobile()
    const router = useRouter()

    if(status === "loading") {
        return <Skeleton className="h-8 w-8 rounded-lg" />
    }

    if(!session || !user) {
        return null
    }

    const userData: UserData = {
        name: user?.name?.trim() || getDefaultUser().name,
        email: user?.email?.trim() || getDefaultUser().email,
        avatar: user?.image?.trim() || getDefaultUser().avatar
    }

  return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div 
            className={cn("flex justify-center items-center cursor-pointer gap-2 p-2 rounded-2xl bg-muted data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground",
              isMobile && "p-0 bg-transparent rounded-none"
            )}
            >
                <Avatar className="h-10 w-10 rounded-lg">
                <AvatarImage src={user.image!} alt={user.name!} />
                <AvatarFallback className="rounded-lg">CN</AvatarFallback>
              </Avatar>
              {
                !isMobile && 
                <>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate text-[10px] text-muted-foreground">Account</span>
                <span className="truncate font-semibold">{user.name}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
                </>
              }
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side="bottom"
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={userData.avatar} alt={userData.name} />
                  <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{userData.name}</span>
                  <span className="truncate text-xs">{userData.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            {
              isMobile &&
              <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="flex w-full h-auto justify-between items-center" onClick={() => router.push('/memory')}>
                Memory
                <ArrowUpRight className="ml-2 size-4" />
              </DropdownMenuItem>
              <DropdownMenuItem className="flex w-full h-auto justify-between items-center" onClick={() => router.push('/graph')}>
                Graph
                <ArrowUpRight className="ml-2 size-4" />
              </DropdownMenuItem>
            </DropdownMenuGroup>
              </>
            }
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <CreditCard />
                Billing
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Bell />
                Notifications
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
                <div className="flex items-center justify-between w-full px-2">
                  <span>Theme</span>
                  <ThemeSwitcher className="ml-auto" />
                </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => signOut()}>
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
  )
}
