import type { Metadata } from "next";
import Link from "next/link";
import { OPTOUT_GIST_FILE } from "@/lib/github/fetch";
import OptoutForm from "./OptoutForm";

export const metadata: Metadata = { title: "Opt out · Year in Git-a-Life", description: "Remove your Year in Git-a-Life page and stop anyone from generating one." };

export default function Page() {
  return (
    <main className="min-h-svh bg-ink text-paper">
      <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 py-12">
        <Link href="/" className="font-display text-sm">year in git-a-life · 2026</Link>
        <h1 className="font-display text-4xl leading-tight sm:text-5xl">Not feeling roasted? <span className="text-blush">Fair.</span></h1>
        <p className="text-lg text-paper/80">Year in Git-a-Life only reads public GitHub data, but it’s your name on the page. Opting out deletes your wrap, removes you from comparisons and code-twin matches, and blocks anyone from generating it again.</p>
        <ol className="flex flex-col gap-4">
          <li className="rounded-2xl bg-white/5 p-5">
            <div className="font-display">1. Create a public gist</div>
            <p className="mt-2 text-paper/80">Go to <a className="underline" href="https://gist.github.com" target="_blank" rel="noopener">gist.github.com</a>, name the file <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono">{OPTOUT_GIST_FILE}</code>, write anything in it, and click “Create public gist”.</p>
          </li>
          <li className="rounded-2xl bg-white/5 p-5">
            <div className="font-display">2. Verify</div>
            <div className="mt-3"><OptoutForm file={OPTOUT_GIST_FILE} /></div>
          </li>
        </ol>
      </div>
    </main>
  );
}
