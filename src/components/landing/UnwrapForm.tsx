"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export default function UnwrapForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  return (
    <form
      className="flex flex-wrap gap-3 w-full max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        const login = v.trim().replace(/^@/, "").replace(/^https?:\/\/github\.com\//i, "").replace(/\/.*$/, "");
        if (!LOGIN_RE.test(login)) return setErr("That doesn’t look like a GitHub username.");
        router.push(`/u/${login}`);
      }}
    >
      <label htmlFor="login" className="sr-only">GitHub username</label>
      <div className="flex flex-1 min-w-[220px] items-center rounded-full bg-white text-ink pl-5 h-14">
        <span className="font-mono text-ink/50">github.com/</span>
        <input
          id="login"
          value={v}
          onChange={(e) => { setV(e.target.value); setErr(""); }}
          placeholder="username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="flex-1 bg-transparent outline-none font-mono text-base h-full pr-4"
        />
      </div>
      <button type="submit" className="h-14 w-full sm:w-auto px-7 rounded-full bg-commit text-ink font-bold text-base hover:bg-volt transition-colors">
        {compact ? "Go" : "Unwrap my 2026"}
      </button>
      <p className="w-full text-sm text-blush min-h-5" role="alert">{err}</p>
    </form>
  );
}
