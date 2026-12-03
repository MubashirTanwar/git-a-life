import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-start justify-center gap-6 bg-ink px-8 text-paper sm:px-16">
      <p className="font-mono text-sm text-muted">fatal: pathspec did not match any files</p>
      <h1 className="font-display text-6xl leading-none sm:text-8xl">404<span className="text-commit">.</span></h1>
      <p className="max-w-md text-lg text-paper/80">This page was force-pushed out of existence. No reflog can save it.</p>
      <Link href="/" className="rounded-full bg-commit px-6 py-3 font-bold text-ink">Unwrap someone real</Link>
    </main>
  );
}
