"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }) {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center gap-3">
      <h1 className="text-[20px] font-semibold text-foreground">
        Something went wrong
      </h1>
      <p className="text-[14px] text-muted-foreground max-w-md">
        {error?.message || "An unexpected error occurred."}
      </p>
      <Button onClick={() => reset()} className="mt-2">
        Try again
      </Button>
    </main>
  );
}
