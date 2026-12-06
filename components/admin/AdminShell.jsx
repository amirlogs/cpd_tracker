"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdminSidebar } from "@/components/layout/AdminSidebar";

/**
 * Client shell for `/admin/*`: provides React Query and renders the sidebar
 * on authenticated admin pages (hiding it on `/admin/login`).
 */
export function AdminShell({ bootcampName, children }) {
  const pathname = usePathname();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const isLogin = pathname === "/admin/login";

  return (
    <QueryClientProvider client={queryClient}>
      {isLogin ? (
        children
      ) : (
        <div className="min-h-screen flex flex-col md:flex-row bg-background">
          <AdminSidebar bootcampName={bootcampName} />
          <div className="flex-1 min-w-0 flex flex-col">{children}</div>
        </div>
      )}
    </QueryClientProvider>
  );
}
