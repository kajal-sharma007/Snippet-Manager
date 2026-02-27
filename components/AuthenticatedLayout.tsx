"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Sidebar from "./Sidebar";
import GlobalSearch from "./GlobalSearch";
import UserProfileDropdown from "./UserProfileDropdown";

interface AuthenticatedLayoutProps {
  children: React.ReactNode;
  headerTitle?: string;
  headerActions?: React.ReactNode;
}

export default function AuthenticatedLayout({
  children,
  headerTitle,
  headerActions,
}: AuthenticatedLayoutProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Left Sidebar */}
      <Sidebar isCollapsed={isSidebarCollapsed} onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)} />

      {/* Main Content Area */}
      <motion.div 
        className="flex flex-1 flex-col"
        animate={{
          marginLeft: isSidebarCollapsed ? 80 : 256,
        }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 30,
        }}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white shadow-sm">
          <div className="flex h-16 items-center justify-between px-6 gap-4">
            <div className="flex items-center min-w-0 flex-1">
              {headerTitle && (
                <h2 className="text-xl font-semibold text-gray-900 mr-6 flex-shrink-0">
                  {headerTitle}
                </h2>
              )}
              <div className="flex-1 max-w-2xl">
                <GlobalSearch />
              </div>
            </div>
            <div className="flex items-center gap-4 flex-shrink-0">
              {headerActions || (
                <Link
                  href="/snippets/new"
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
                >
                  Add Snippet
                </Link>
              )}
              <UserProfileDropdown />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-6 py-8">{children}</main>
      </motion.div>
    </div>
  );
}
