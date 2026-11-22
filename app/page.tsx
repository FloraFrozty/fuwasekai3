"use client";

import { animate } from "animejs";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Mitr, Taviraj } from "next/font/google";
import { useCallback, useRef, useState } from "react";
import "./kap-chabang/theme.css";

const display = Taviraj({ subsets: ["thai", "latin"], weight: ["500", "600", "700"] });
const ui = Mitr({ subsets: ["thai", "latin"], weight: ["400", "500", "600"] });

const HOME_STICKERS = ["/asset/home/IMG_7275.PNG", "/asset/home/IMG_7278.PNG"];

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function Home() {
  const router = useRouter();
  const [hover, setHover] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  const handlePlay = useCallback(() => {
    setLeaving(true);
    const el = overlayRef.current;
    if (el && !reducedMotion()) {
      animate(el, {
        opacity: [0, 1],
        duration: 500,
        ease: "inOutQuad",
        onComplete: () => router.push("/kap-chabang"),
      });
    } else {
      router.push("/kap-chabang");
    }
  }, [router]);

  return (
    <div className={`${ui.className} kc-root relative flex min-h-screen flex-1 flex-col items-center justify-center overflow-hidden bg-[var(--kc-bg)] text-[var(--kc-ink)]`}>
      <div className="pointer-events-none absolute bottom-0 left-0 z-0">
        <div
          className={`relative h-[58vmin] w-[58vmin] max-h-[640px] max-w-[640px] transition-transform duration-300 ease-out ${
            hover ? "-translate-y-6" : "translate-y-0"
          }`}
        >
          <Image src={HOME_STICKERS[0]} alt="" fill sizes="640px" className="object-contain drop-shadow-2xl" />
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-0 right-0 z-0">
        <div
          className={`relative h-[58vmin] w-[58vmin] max-h-[640px] max-w-[640px] transition-transform duration-300 ease-out ${
            hover ? "-translate-y-6" : "translate-y-0"
          }`}
        >
          <Image src={HOME_STICKERS[1]} alt="" fill sizes="640px" className="object-contain drop-shadow-2xl" />
        </div>
      </div>
      <main className="relative z-10 flex flex-col items-center gap-5 px-6 text-center">
        <span className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">บทพากย์เอราวัณ · กาพย์ฉบัง ๑๖</span>
        <h1 className={`${display.className} text-4xl font-semibold sm:text-5xl`}>ต่อกาพย์เอราวัณ</h1>
        <p className="max-w-sm text-sm leading-relaxed text-[var(--kc-ink-soft)] sm:text-base">
          เกมสัมผัสคำจากรามเกียรติ์ เรียงร้อยบทพากย์เอราวัณให้ครบ ๙ บทตามกฎกาพย์ฉบัง ๑๖
        </p>
        <button
          type="button"
          disabled={leaving}
          onClick={handlePlay}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          className="mt-2 rounded-full border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-8 py-3 text-base font-semibold text-[#fdf4e1] shadow-lg transition-colors hover:bg-[var(--kc-maroon-strong)] disabled:opacity-70"
        >
          เริ่มเล่น
        </button>
      </main>

      {leaving && (
        <div ref={overlayRef} className="pointer-events-none fixed inset-0 z-[70] bg-[var(--kc-maroon)]" style={{ opacity: 0 }} />
      )}

      <p className="pointer-events-none absolute bottom-3 left-0 right-0 z-10 text-center text-xs text-[var(--kc-ink-soft)]">
        All rights reserved by Tony
      </p>
    </div>
  );
}
