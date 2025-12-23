"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import logo from "@/../public/sm.png"

export default function LoginPage() {
  return (
    <div className="relative isolate flex h-screen items-center justify-center overflow-hidden bg-background">
      {/* Content */}
      <div className="relative z-10 flex w-full max-w-md flex-col items-center justify-center px-6">
        {/* Logo with Glow */}
          <Image
            src={logo}
            alt="Logo"
            width={logo.width}
            height={logo.height}
            className="invert dark:invert-0 mb-8"
          />
        {/* Card */}
        <Card className="w-full border border-border/40 bg-card/40 p-12 rounded-3xl backdrop-blur-xl">
          <div className="mb-2 text-center">
            <h1 className="mb-4 text-4xl font-bold text-foreground">
              Welcome back
            </h1>
            <p className="text-base text-muted-foreground">
              Sign in to access your second brain.
            </p>
          </div>

          {/* Google Sign In Button */}
          <Button
            onClick={() => signIn("google", { redirectTo: "/" })}
            variant="outline"
            className="w-full gap-3 py-6 text-base rounded-2xl cursor-pointer"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
            <svg className="ml-auto h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Button>
        </Card>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-muted-foreground">
          By continuing, you agree to our{" "}
          <a href="#" className="underline hover:text-foreground">
            Terms
          </a>
          {" "}and{" "}
          <a href="#" className="underline hover:text-foreground">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
}
