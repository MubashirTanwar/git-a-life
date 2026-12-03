"use client";
import { useActionState } from "react";
import { optOut, type OptoutState } from "./actions";

export default function OptoutForm({ file }: { file: string }) {
  const [state, action, pending] = useActionState<OptoutState, FormData>(optOut, { status: "idle" });
  if (state.status === "done") {
    return (
      <div className="rounded-3xl bg-commit p-6 text-ink">
        <p className="font-display text-xl">Done. @{state.login} is out.</p>
        <p className="mt-2">We deleted your wrap and nobody can generate a new one. You can delete the gist now.</p>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <input name="login" defaultValue={state.login} placeholder="your GitHub username" required autoCapitalize="none" autoComplete="off"
          className="h-14 min-w-[220px] flex-1 rounded-full bg-white px-5 font-mono text-ink outline-none" />
        <button disabled={pending} className="h-14 rounded-full bg-blush px-6 font-bold text-ink disabled:opacity-60">{pending ? "Checking…" : "Verify & opt out"}</button>
      </div>
      {state.status === "error" && <p role="alert" className="text-blush">{state.message}</p>}
      <p className="text-sm text-muted">We check for a public gist named <code className="font-mono text-paper">{file}</code>. Only you can create gists on your account, so that proves it’s you.</p>
    </form>
  );
}
