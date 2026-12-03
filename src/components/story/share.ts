"use client";
import { useCallback, useRef } from "react";
import type { Card } from "@/lib/copy/deck";

type Opts = { login: string; site: string; card: Card; text: string; spicy: boolean; notify: (m: string) => void };

/**
 * Share flows.
 *  - Instagram: 1080×1920 PNG via the native share sheet (Instagram → Stories), else download.
 *  - X: 1200×675 PNG. Mobile: share sheet with image + text + link. Desktop: copy PNG to clipboard,
 *    open a prefilled post with the link (the link also unfurls with the user's OG card), user pastes the image.
 * Images are fetched before the tap where possible: iOS rejects share() if the tap waits on a slow fetch.
 */
export function useShare({ login, site, card, text, spicy, notify }: Opts) {
  const cache = useRef(new Map<string, Promise<File>>());
  const link = `${site}/u/${login}?r=${encodeURIComponent(login)}`;
  const imgUrl = (f: "story" | "x") => `/api/card/${encodeURIComponent(login)}/${card.id}?f=${f}${spicy ? "&spicy=1" : ""}`;

  const file = useCallback((f: "story" | "x") => {
    const url = imgUrl(f);
    let p = cache.current.get(url);
    if (!p) {
      p = fetch(url).then(async (r) => {
        if (!r.ok) throw new Error("image failed");
        const b = await r.blob();
        return new File([b], `git-a-life-2026-${login}-${card.id}${f === "x" ? "-x" : ""}.png`, { type: "image/png" });
      });
      p.catch(() => cache.current.delete(url));
      cache.current.set(url, p);
    }
    return p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [login, card.id, spicy]);

  const prepare = useCallback(() => { file("story").catch(() => {}); file("x").catch(() => {}); }, [file]);

  const download = (f: File) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  const canShareFiles = (f: File) => typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [f] });
  const mobile = () => typeof navigator !== "undefined" && /iphone|ipad|android/i.test(navigator.userAgent);
  const track = (channel: string) => { navigator.sendBeacon?.("/api/share", JSON.stringify({ login, card: card.id, channel })); };
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };

  const postText = `${text} #GitALife`;

  return {
    prepare,
    instagram: async () => {
      track("instagram");
      const copied = await copy(link);
      try {
        const f = await file("story");
        if (mobile() && canShareFiles(f)) {
          // no title/text: some iOS versions drop the image when text is present
          await Promise.race([navigator.share({ files: [f] }), new Promise((r) => setTimeout(r, 15000))]);
          notify(copied ? "Tip: add a Link sticker in your Story and paste. Your link is already copied." : "Shared. Add a Link sticker with your wrap link.");
        } else {
          download(f);
          notify("Story PNG downloaded. Post it to Instagram Stories and add a Link sticker: your link is copied.");
        }
      } catch (e) {
        if ((e as Error)?.name !== "AbortError") notify("Couldn’t make the image. Try again.");
      }
    },
    x: async () => {
      track("x");
      const intent = `https://x.com/intent/post?text=${encodeURIComponent(postText)}&url=${encodeURIComponent(link)}`;
      try {
        const f = await file("x");
        if (mobile() && canShareFiles(f)) {
          await navigator.share({ files: [f], text: `${postText} ${link}` });
          return;
        }
        let pasted = false;
        if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
          try { await navigator.clipboard.write([new ClipboardItem({ "image/png": f })]); pasted = true; } catch { /* clipboard image not allowed */ }
        }
        if (!pasted) download(f);
        window.open(intent, "_blank", "noopener");
        notify(pasted ? "Image copied. Paste it into your post (⌘V / Ctrl+V). The link is already in the text." : "Image downloaded. Attach it to your post. The link is already in the text.");
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
        window.open(intent, "_blank", "noopener");
      }
    },
    linkedin: () => {
      track("linkedin");
      window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`, "_blank", "noopener");
    },
    downloadStory: async () => { track("download"); try { download(await file("story")); } catch { notify("Couldn’t make the image. Try again."); } },
    downloadX: async () => { track("download-x"); try { download(await file("x")); } catch { notify("Couldn’t make the image. Try again."); } },
    copyLink: async () => { track("copy"); notify((await copy(link)) ? "Link copied." : link); },
  };
}
