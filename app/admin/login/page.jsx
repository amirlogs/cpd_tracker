"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }

      router.push("/admin/students");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-[360px] flex flex-col gap-4">
        <div className="rounded-[10px] border border-hairline bg-surface p-6 flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-[20px] font-medium text-ink tracking-tight">
              Admin login
            </h1>
            <p className="text-[13px] text-muted-text">
              Enter the admin password to manage students, problems, and
              attendance.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 w-full">
              <span className="text-[12px] font-medium text-ink">Password</span>
              <Input
                type="password"
                name="password"
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-9 rounded-[6px] border-hairline"
              />
            </label>

            {error ? (
              <p role="alert" className="text-[12px] text-danger">
                {error}
              </p>
            ) : null}

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </div>

        <Link
          href="/"
          className="text-[12px] font-medium text-muted-text hover:text-ink text-center"
        >
          Back to Standings
        </Link>
      </div>
    </main>
  );
}
