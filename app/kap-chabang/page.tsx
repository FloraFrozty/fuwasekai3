"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { Mitr, Taviraj } from "next/font/google";
import { animate } from "animejs";
import Image from "next/image";
import "./theme.css";

const display = Taviraj({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });
const ui = Mitr({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });

type Line = 0 | 1 | 2;
type Stanza = {
  lines: [string, string, string];
  hi: [string, string, string];
  cls: [string, string, string];
};

const POEM: Stanza[] = [
  {
    lines: ["อินทรชิตบิดเบือนกายิน", "เหมือนองค์อมรินทร์", "ทรงคชเอราวัณ"],
    hi: ["กายิน", "อมรินทร์", "เอราวัณ"],
    cls: ["อิน", "อิน", "อัน"],
  },
  {
    lines: ["ช้างนิรมิตฤทธิแรงแข็งขัน", "เผือกผ่องผิวพรรณ", "สีสังข์สะอาดโอฬาร์"],
    hi: ["แข็งขัน", "พรรณ", "โอฬาร์"],
    cls: ["อัน", "อัน", "อา"],
  },
  {
    lines: ["สามสิบสามเศียรโสภา", "เศียรหนึ่งเจ็ดงา", "ดังเพชรรัตน์รูจี"],
    hi: ["โสภา", "งา", "รูจี"],
    cls: ["อา", "อา", "อี"],
  },
  {
    lines: ["งาหนึ่งเจ็ดโบกขรณี", "สระหนึ่งย่อมมี", "เจ็ดกออุบลบันดาล"],
    hi: ["โบกขรณี", "มี", "บันดาล"],
    cls: ["อี", "อี", "อาน"],
  },
  {
    lines: ["กอหนึ่งเจ็ดดอกดวงมาลย์", "ดอกหนึ่งแบ่งบาน", "มีกลีบได้เจ็ดกลีบผกา"],
    hi: ["ดวงมาลย์", "บาน", "ผกา"],
    cls: ["อาน", "อาน", "อา"],
  },
  {
    lines: ["กลีบหนึ่งมีเทพธิดา", "เจ็ดองค์โสภา", "แน่งน้อยลำเพานงพาล"],
    hi: ["เทพธิดา", "โสภา", "นงพาล"],
    cls: ["อา", "อา", "อาน"],
  },
  {
    lines: ["นางหนึ่งย่อมมีบริวาร", "อีกเจ็ดเยาวมาลย์", "ล้วนรูปนิรมิตมารยา"],
    hi: ["บริวาร", "เยาวมาลย์", "มารยา"],
    cls: ["อาน", "อาน", "อา"],
  },
  {
    lines: ["จับระบำรำร่ายส่ายหา", "ชำเลืองหางตา", "ทำทีดังเทพอัปสร"],
    hi: ["ส่ายหา", "หางตา", "อัปสร"],
    cls: ["อา", "อา", "ออน"],
  },
  {
    lines: ["มีวิมานแก้วงามบวร", "ทุกเกศกุญชร", "ดังเวไชยันต์อมรินทร์"],
    hi: ["บวร", "กุญชร", "อมรินทร์"],
    cls: ["ออน", "ออน", "อิน"],
  },
];

// One short caption per stanza for the storyboard, paraphrasing its content.
const CAPTIONS = [
  "อินทรชิตแปลงกายเป็นพระอินทร์ ทรงช้างเอราวัณ",
  "ช้างเนรมิตทรงฤทธิ์ ผิวเผือกผ่องดั่งสังข์ งามสง่า",
  "ช้างมีสามสิบสามเศียร แต่ละเศียรมีงาเจ็ดงา เปล่งประกายดั่งเพชร",
  "แต่ละงามีสระบัวเจ็ดสระ แต่ละสระมีกอบัวผุดขึ้นเจ็ดกอ",
  "แต่ละกอมีดอกบัวเจ็ดดอก แต่ละดอกแบ่งกลีบได้เจ็ดกลีบ",
  "แต่ละกลีบมีเทพธิดาสถิตอยู่เจ็ดองค์ งามแน่งน้อย",
  "แต่ละนางมีบริวารอีกเจ็ดองค์ ล้วนเป็นรูปที่เนรมิตขึ้นด้วยมายา",
  "เหล่านางร่ายรำส่ายชำเลือง ดุจนางอัปสรรำฟ้อน",
  "เหนือทุกเศียรมีวิมานแก้วงามเลิศ ดุจวิมานไพชยนต์ของพระอินทร์",
];

const TOTAL = POEM.length;
const TUTORIAL_STORAGE_KEY = "kc-tutorial-done-v1";
// Every localStorage key this game writes, for the "reset saved progress" button below.
const GAME_STORAGE_KEYS = [TUTORIAL_STORAGE_KEY];
const MAX_HEARTS = 5;
const THAI_DIGIT = ["๐", "๑", "๒", "๓", "๔", "๕", "๖", "๗", "๘", "๙"];
// Reaction stickers for right/wrong picks (public/asset/true, public/asset/false). The "home" folder is unused for now.
const WRONG_STICKERS = ["/asset/false/IMG_7263.PNG", "/asset/false/IMG_7283.PNG"];
const RIGHT_STICKERS = ["/asset/true/IMG_7257.PNG", "/asset/true/IMG_7261.PNG"];

function thaiNum(n: number) {
  return String(n)
    .split("")
    .map((d) => THAI_DIGIT[Number(d)])
    .join("");
}

function shuffle<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickChoices(correct: number, avoid?: number): number[] {
  const others = shuffle(
    Array.from({ length: TOTAL }, (_, i) => i).filter((i) => i !== correct && i !== avoid)
  );
  return shuffle([correct, others[0], others[1]]);
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Rigid, circuit-style connector: a single 90-degree jog between two points.
// Same-row pairs get a bracket that dips below the baseline; different-row
// pairs get a step at the vertical midpoint.
function orthoPath(x1: number, y1: number, x2: number, y2: number) {
  if (Math.abs(y1 - y2) < 2) {
    const mid = Math.max(y1, y2) + 10;
    return `M ${x1} ${y1} L ${x1} ${mid} L ${x2} ${mid} L ${x2} ${y2}`;
  }
  const midY = (y1 + y2) / 2;
  return `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
}

// One วรรค (6, 4 or 6 syllables). Line 0/1 share a row (col 1 indented / col 2);
// line 2 spans the full row, flush with col 1's left edge (no indent).
function Phrase({
  stanza,
  line,
  stanzaIndex,
  indent,
  full,
  small,
}: {
  stanza: Stanza;
  line: Line;
  stanzaIndex: number;
  indent?: boolean;
  full?: boolean;
  small?: boolean;
}) {
  const text = stanza.lines[line];
  const word = stanza.hi[line];
  const cls = stanza.cls[line];
  const pos = text.lastIndexOf(word);
  const pre = text.slice(0, pos);
  const kind = line === 2 ? "end" : "start";
  return (
    <p
      style={full ? { gridColumn: "1 / -1" } : undefined}
      className={
        `${display.className} whitespace-nowrap leading-[1.7] ` +
        (small ? "text-[0.92rem]" : "text-[1.05rem]") +
        (indent ? (small ? " pl-6" : " pl-8") : "")
      }
    >
      {pre}
      <mark
        data-stanza={stanzaIndex}
        data-line={line}
        className={
          "bg-transparent font-bold " + (kind === "end" ? "text-[var(--kc-maroon)]" : "text-[var(--kc-jade)]")
        }
      >
        {word}
        <sup className={`${ui.className} ml-0.5 text-[0.55em] font-semibold opacity-60`}>-{cls}</sup>
      </mark>
    </p>
  );
}

type ConnPath = { key: string; kind: "intra" | "inter"; d: string };

// Measures the rendered rhyme-word <mark>s (and an optional pending target)
// inside containerRef and derives rigid, right-angled SVG connector paths:
// intra-stanza (line0<->line1) and inter-stanza (line2 -> next line0 / pending).
function useRhymeConnectors(
  containerRef: RefObject<HTMLElement | null>,
  solved: number,
  pendingRef?: RefObject<HTMLElement | null>,
  scrollSourceRef?: RefObject<HTMLElement | null>
) {
  const [paths, setPaths] = useState<ConnPath[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();

    const points = new Map<string, { x: number; top: number; bottom: number }>();
    container.querySelectorAll<HTMLElement>("mark[data-stanza]").forEach((m) => {
      const r = m.getBoundingClientRect();
      points.set(`${m.dataset.stanza}-${m.dataset.line}`, {
        x: r.left - containerRect.left + r.width / 2,
        top: r.top - containerRect.top,
        bottom: r.top - containerRect.top + r.height,
      });
    });

    const next: ConnPath[] = [];
    for (let i = 0; i < solved; i++) {
      const a = points.get(`${i}-0`);
      const b = points.get(`${i}-1`);
      if (a && b) {
        next.push({ key: `intra-${i}`, kind: "intra", d: orthoPath(a.x, a.bottom, b.x, b.bottom) });
      }
      if (i < solved - 1) {
        const c = points.get(`${i}-2`);
        const d = points.get(`${i + 1}-0`);
        if (c && d) {
          next.push({ key: `inter-${i}`, kind: "inter", d: orthoPath(c.x, c.bottom, d.x, d.top) });
        }
      }
    }
    if (pendingRef?.current && solved > 0) {
      const c = points.get(`${solved - 1}-2`);
      const pr = pendingRef.current.getBoundingClientRect();
      const px = pr.left - containerRect.left + pr.width / 2;
      const py = pr.top - containerRect.top + pr.height / 2;
      if (c) {
        next.push({ key: "pending", kind: "inter", d: orthoPath(c.x, c.bottom, px, py) });
      }
    }

    setPaths(next);
    setSize({ w: container.clientWidth, h: container.clientHeight });
  }, [containerRef, solved, pendingRef]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    window.addEventListener("resize", measure);
    const scrollEl = scrollSourceRef?.current;
    scrollEl?.addEventListener("scroll", measure, { passive: true });
    let cancelled = false;
    document.fonts?.ready
      .then(() => {
        if (!cancelled) measure();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      ro.disconnect();
      window.removeEventListener("resize", measure);
      scrollEl?.removeEventListener("scroll", measure);
    };
  }, [containerRef, measure, scrollSourceRef]);

  return { paths, size };
}

function Connectors({ paths, size }: { paths: ConnPath[]; size: { w: number; h: number } }) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none"
      style={{ position: "absolute", top: 0, left: 0, width: size.w, height: size.h }}
    >
      {paths.map((p) => (
        <path
          key={p.key}
          d={p.d}
          fill="none"
          stroke={p.kind === "intra" ? "var(--kc-jade)" : "var(--kc-maroon)"}
          strokeWidth={1.4}
          strokeDasharray={p.kind === "inter" ? "4 3" : undefined}
          strokeLinecap="square"
          strokeLinejoin="miter"
          opacity={0.55}
        />
      ))}
    </svg>
  );
}

function Dot() {
  return (
    <span
      aria-hidden="true"
      className="h-2 w-2 shrink-0 rounded-full bg-[var(--kc-surface-2)] ring-1 ring-inset ring-[var(--kc-ink-soft)]/35"
    />
  );
}

// A small static legend, shown in the intro tutorial, previewing what the
// 6 / 4 / 6 dot-and-line rhyme pattern looks like before the player sees a real one.
function RhymeDiagram() {
  const textProps = { fontSize: 7, className: ui.className, fill: "var(--kc-ink-soft)" } as const;
  return (
    <div className="mt-3.5 rounded-xl border border-[var(--kc-surface-2)] bg-[color-mix(in_srgb,var(--kc-surface-2)_55%,transparent)] p-3">
      <p className={`${ui.className} text-[0.68rem] uppercase tracking-wide text-[var(--kc-ink-soft)]`}>
        ตัวอย่างผังสัมผัส ๖–๔–๖ คำ
      </p>
      <svg
        viewBox="0 0 220 112"
        className="mt-2 block w-full"
        role="img"
        aria-label="แผนผังตัวอย่าง: คำท้ายวรรคแรกคล้องเสียงกับคำท้ายวรรคที่สองในบทเดียวกัน ส่วนคำท้ายวรรคที่สามคล้องเสียงต่อไปยังวรรคแรกของบทถัดไป ซึ่งเป็นเพียงตัวอย่างบทที่ยังไม่ได้วาง"
      >
        {/* intra-stanza rhyme: last word of วรรค ๑ <-> last word of วรรค ๒ */}
        <path
          d="M 95 18 L 95 32 L 166 32 L 166 18"
          fill="none"
          stroke="var(--kc-jade)"
          strokeWidth={1.6}
          strokeLinecap="square"
          strokeLinejoin="miter"
          opacity={0.8}
        />
        {/* inter-stanza rhyme: last word of วรรค ๓ -> first word of the next stanza's วรรค ๑ */}
        <path
          d="M 75 55 L 75 75 L 95 75 L 95 95"
          fill="none"
          stroke="var(--kc-maroon)"
          strokeWidth={1.6}
          strokeDasharray="3 3"
          strokeLinecap="square"
          strokeLinejoin="miter"
          opacity={0.8}
        />

        {/* stanza already placed: วรรค ๑ (6), วรรค ๒ (4), วรรค ๓ (6) - solid dots */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle
            key={`a${i}`}
            cx={30 + i * 13}
            cy={18}
            r={i === 5 ? 4.5 : 3}
            fill={i === 5 ? "var(--kc-jade)" : "var(--kc-ink-soft)"}
            opacity={i === 5 ? 1 : 0.4}
          />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <circle
            key={`b${i}`}
            cx={130 + i * 12}
            cy={18}
            r={i === 3 ? 4.5 : 3}
            fill={i === 3 ? "var(--kc-jade)" : "var(--kc-ink-soft)"}
            opacity={i === 3 ? 1 : 0.4}
          />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle
            key={`c${i}`}
            cx={10 + i * 13}
            cy={55}
            r={i === 5 ? 4.5 : 3}
            fill={i === 5 ? "var(--kc-maroon)" : "var(--kc-ink-soft)"}
            opacity={i === 5 ? 1 : 0.4}
          />
        ))}

        {/* second placeholder paragraph: the next stanza, not placed yet - outlined/dashed dots */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle
            key={`a2-${i}`}
            cx={30 + i * 13}
            cy={95}
            r={i === 5 ? 4.5 : 3}
            fill="none"
            stroke={i === 5 ? "var(--kc-jade)" : "var(--kc-ink-soft)"}
            strokeWidth={1.3}
            strokeDasharray="1.5 1.5"
            opacity={i === 5 ? 0.9 : 0.4}
          />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <circle
            key={`b2-${i}`}
            cx={130 + i * 12}
            cy={95}
            r={3}
            fill="none"
            stroke="var(--kc-ink-soft)"
            strokeWidth={1.3}
            strokeDasharray="1.5 1.5"
            opacity={0.4}
          />
        ))}

        <text x={30} y={10} {...textProps}>
          วรรค ๑ (๖ คำ)
        </text>
        <text x={130} y={10} {...textProps}>
          วรรค ๒ (๔ คำ)
        </text>
        <text x={10} y={47} {...textProps}>
          วรรค ๓ (๖ คำ)
        </text>
        <text x={30} y={87} {...textProps}>
          บทถัดไป (ตัวอย่าง)
        </text>
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.72rem] text-[var(--kc-ink-soft)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="block h-0 w-4 border-t-2 border-[var(--kc-jade)]" aria-hidden="true" />
          สัมผัสในบทเดียวกัน
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="block h-0 w-4 border-t-2 border-dashed border-[var(--kc-maroon)]" aria-hidden="true" />
          สัมผัสต่อไปบทถัดไป
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="block h-2 w-2 rounded-full border border-dashed border-[var(--kc-ink-soft)]" aria-hidden="true" />
          บทถัดไปที่ยังไม่ได้วาง
        </span>
      </div>
    </div>
  );
}

// A "shape" placeholder for the stanza that hasn't been placed yet: 6 / 4 / 6
// dots laid out exactly like a real stanza's phrases, inside one clickable
// block. The last dot of the first row is the actual rhyme socket - the
// syllable that must carry on the previous stanza's ending sound.
function PendingStanzaBlock({
  blockRef,
  targetRef,
  onActivate,
}: {
  blockRef: RefObject<HTMLDivElement | null>;
  targetRef: RefObject<HTMLSpanElement | null>;
  onActivate: () => void;
}) {
  return (
    <div
      ref={blockRef}
      role="button"
      tabIndex={0}
      onClick={onActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate();
        }
      }}
      aria-label="วางบทที่เลือกไว้ที่นี่"
      className="mt-3 cursor-pointer rounded-xl border-2 border-dashed border-[var(--kc-gold)] bg-[color-mix(in_srgb,var(--kc-gold)_6%,transparent)] p-3.5 transition-colors hover:bg-[color-mix(in_srgb,var(--kc-gold)_14%,transparent)]"
    >
      <div className="grid gap-x-5 gap-y-2" style={{ gridTemplateColumns: "max-content 1fr" }}>
        <div className="flex items-center gap-1.5 pl-8">
          {Array.from({ length: 5 }).map((_, i) => (
            <Dot key={i} />
          ))}
          <span ref={targetRef} aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[var(--kc-jade)] bg-[color-mix(in_srgb,var(--kc-jade)_20%,transparent)]" />
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Dot key={i} />
          ))}
        </div>
        <div className="flex items-center gap-1.5" style={{ gridColumn: "1 / -1" }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Dot key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

type Status = { text: string; kind: "ok" | "bad" | "" };
type Phase = "intro" | "playing" | "win" | "gameover";

function ChoiceCard({
  idx,
  selected,
  onToggle,
  registerRef,
}: {
  idx: number;
  selected: boolean;
  onToggle: () => void;
  registerRef: (idx: number, el: HTMLDivElement | null) => void;
}) {
  const st = POEM[idx];
  return (
    <div
      ref={(el) => registerRef(idx, el)}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label="บทที่เลือกไว้ แตะเพื่อเลือก แล้วแตะบล็อกวรรคถัดไปเพื่อวาง"
      onClick={(e) => {
        animate(e.currentTarget, {
          scale: reducedMotion() ? 1 : [1, 0.96, 1.015, 1],
          duration: 320,
          ease: "outBack",
        });
        onToggle();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle();
        }
      }}
      className={
        "relative cursor-pointer select-none rounded-xl border p-3.5 shadow-sm transition-all duration-200 " +
        (selected
          ? "border-[var(--kc-gold-bright)] bg-[color-mix(in_srgb,var(--kc-gold)_14%,var(--kc-surface))] shadow-[0_0_0_3px_var(--kc-gold-bright)]"
          : "border-[var(--kc-surface-2)] bg-[var(--kc-surface)] hover:-translate-y-1 hover:border-[var(--kc-gold)] hover:shadow-md")
      }
    >
      {selected && (
        <span
          aria-hidden="true"
          className="absolute -right-2.5 -top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--kc-gold-bright)] text-xs font-bold text-[var(--kc-maroon-strong)] shadow"
        >
          ✓
        </span>
      )}
      <div className="grid gap-x-4 gap-y-0.5" style={{ gridTemplateColumns: "max-content 1fr" }}>
        <Phrase stanza={st} line={0} stanzaIndex={0} indent small />
        <Phrase stanza={st} line={1} stanzaIndex={0} small />
        <Phrase stanza={st} line={2} stanzaIndex={0} full small />
      </div>
    </div>
  );
}

function PoemCanvas({
  solved,
  phase,
  status,
  hintPrev,
  canvasRef,
  scrollRef,
  blockRef,
  dropzoneRef,
  onActivateDropzone,
}: {
  solved: number;
  phase: Phase;
  status: Status;
  hintPrev: Stanza | null;
  canvasRef: RefObject<HTMLDivElement | null>;
  scrollRef: RefObject<HTMLOListElement | null>;
  blockRef: RefObject<HTMLDivElement | null>;
  dropzoneRef: RefObject<HTMLSpanElement | null>;
  onActivateDropzone: () => void;
}) {
  const showPending = phase === "playing" && solved < TOTAL;
  const { paths, size } = useRhymeConnectors(canvasRef, solved, showPending ? dropzoneRef : undefined, scrollRef);

  // Follow the poem as new stanzas land, so the latest one (and the socket below it) stays in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [solved, scrollRef]);

  return (
    <div>
      <div ref={canvasRef} className="relative">
        <Connectors paths={paths} size={size} />
        <ol
          ref={scrollRef}
          className="grid max-h-[42vh] gap-x-5 gap-y-1 overflow-y-auto overflow-x-auto"
          style={{ gridTemplateColumns: "max-content 1fr" }}
        >
          {POEM.slice(0, solved).map((st, i) => (
            <li key={i} style={{ display: "contents" }}>
              <span
                className={`${ui.className} ${i === 0 ? "" : "mt-2"} block text-[0.68rem] tracking-wide text-[var(--kc-ink-soft)]`}
                style={{ gridColumn: "1 / -1" }}
              >
                ๏ บทที่ {thaiNum(i + 1)}
              </span>
              <Phrase stanza={st} line={0} stanzaIndex={i} indent />
              <Phrase stanza={st} line={1} stanzaIndex={i} />
              <Phrase stanza={st} line={2} stanzaIndex={i} full />
            </li>
          ))}
        </ol>
        {showPending && (
          <PendingStanzaBlock blockRef={blockRef} targetRef={dropzoneRef} onActivate={onActivateDropzone} />
        )}
      </div>

      {phase === "playing" && hintPrev && (
        <div className="mt-3 text-center">
          <p className="text-[0.88rem] text-[var(--kc-ink-soft)]">
            หาบทที่คำท้ายวรรคแรกคล้องเสียง{" "}
            <mark className="bg-transparent font-bold text-[var(--kc-maroon)]">
              {hintPrev.hi[2]}
              <sup className="ml-0.5 text-[0.55em] font-semibold opacity-60">-{hintPrev.cls[2]}</sup>
            </mark>{" "}
            แล้วแตะบล็อกด้านบนเพื่อวาง
          </p>
          <p
            aria-live="polite"
            className={
              "mt-1.5 min-h-[1.2em] text-sm font-semibold " +
              (status.kind === "ok"
                ? "text-[var(--kc-success)]"
                : status.kind === "bad"
                  ? "text-[var(--kc-danger)]"
                  : "text-transparent")
            }
          >
            {status.text || " "}
          </p>
        </div>
      )}
    </div>
  );
}

// --- Storyboard: one comic-panel image per stanza, from /public/erawan/<n>.png.
// Falls back to a same-sized [placeholder] box when that file hasn't been added yet.

function ComicFrame({ index }: { index: number }) {
  const [errored, setErrored] = useState(false);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface-2)]">
      {errored ? (
        <div className="flex h-full w-full items-center justify-center">
          <span className={`${ui.className} text-sm font-medium text-[var(--kc-ink-soft)]`}>[placeholder]</span>
        </div>
      ) : (
        <Image
          src={`/erawan/${index + 1}.png`}
          alt={CAPTIONS[index]}
          fill
          sizes="(min-width: 1024px) 320px, 100vw"
          style={{ objectFit: "cover" }}
          onError={() => setErrored(true)}
        />
      )}
    </div>
  );
}

// The game's one and only "recap": all nine comic panels, always fully browsable
// (unlike the in-game sidebar, which only reveals panels as they're solved), with every
// caption run together into one paragraph and the sentence matching the current image
// highlighted. Shown before the player's first move, and reopenable from the sidebar.
function StoryOverviewCarousel() {
  const [active, setActive] = useState(0);

  return (
    <div>
      <ComicFrame index={active} key={active} />
      <p className={`${display.className} mt-3 text-left text-sm leading-relaxed`}>
        {CAPTIONS.map((caption, i) => (
          <span
            key={i}
            className={
              i === active
                ? "font-semibold text-[var(--kc-maroon)]"
                : "text-[var(--kc-ink-soft)] opacity-50"
            }
          >
            {caption}
            {i < CAPTIONS.length - 1 ? " " : ""}
          </span>
        ))}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActive((a) => Math.max(0, a - 1))}
          disabled={active === 0}
          aria-label="ภาพก่อนหน้า"
          className="rounded-full border border-[var(--kc-surface-2)] px-2.5 py-1 text-sm text-[var(--kc-ink-soft)] disabled:opacity-30"
        >
          ‹
        </button>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {Array.from({ length: TOTAL }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`ไปที่บทที่ ${thaiNum(i + 1)}`}
              className={
                "h-2 w-2 rounded-full transition-colors " +
                (i === active ? "bg-[var(--kc-maroon)]" : "bg-[var(--kc-surface-2)]")
              }
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setActive((a) => Math.min(TOTAL - 1, a + 1))}
          disabled={active === TOTAL - 1}
          aria-label="ภาพถัดไป"
          className="rounded-full border border-[var(--kc-surface-2)] px-2.5 py-1 text-sm text-[var(--kc-ink-soft)] disabled:opacity-30"
        >
          ›
        </button>
      </div>
    </div>
  );
}

function Storyboard({
  solvedCount,
  onOpenRecap,
}: {
  solvedCount: number;
  onOpenRecap: () => void;
}) {
  const [active, setActive] = useState(0);
  const prevCountRef = useRef(solvedCount);

  useEffect(() => {
    if (solvedCount > prevCountRef.current) setActive(solvedCount - 1);
    prevCountRef.current = solvedCount;
  }, [solvedCount]);

  if (solvedCount < 1) return null;

  const frames = Math.min(solvedCount, TOTAL);
  const safeActive = Math.min(active, frames - 1);

  return (
    <div className="rounded-2xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface)] p-4 shadow-sm">
      <p className={`${ui.className} mb-2 text-[0.7rem] uppercase tracking-wider text-[var(--kc-ink-soft)]`}>
        สมุดภาพเล่าเรื่อง · บทที่ {thaiNum(safeActive + 1)}
      </p>
      <ComicFrame index={safeActive} key={safeActive} />
      <button
        type="button"
        onClick={onOpenRecap}
        className={`${ui.className} mt-2.5 w-full rounded-lg border border-[var(--kc-surface-2)] px-3 py-2 text-sm text-[var(--kc-ink-soft)] transition-colors hover:border-[var(--kc-gold)] hover:text-[var(--kc-ink)]`}
      >
        ดูเรื่องย่อทั้งหมด
      </button>
      <p className={`${display.className} mt-2.5 text-[0.95rem] leading-relaxed`}>{CAPTIONS[safeActive]}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActive((a) => Math.max(0, a - 1))}
          disabled={safeActive === 0}
          aria-label="ภาพก่อนหน้า"
          className="rounded-full border border-[var(--kc-surface-2)] px-2.5 py-1 text-sm text-[var(--kc-ink-soft)] disabled:opacity-30"
        >
          ‹
        </button>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {Array.from({ length: frames }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`ไปที่บทที่ ${thaiNum(i + 1)}`}
              className={
                "h-2 w-2 rounded-full transition-colors " +
                (i === safeActive ? "bg-[var(--kc-maroon)]" : "bg-[var(--kc-surface-2)]")
              }
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setActive((a) => Math.min(frames - 1, a + 1))}
          disabled={safeActive === frames - 1}
          aria-label="ภาพถัดไป"
          className="rounded-full border border-[var(--kc-surface-2)] px-2.5 py-1 text-sm text-[var(--kc-ink-soft)] disabled:opacity-30"
        >
          ›
        </button>
      </div>
    </div>
  );
}

// First-play walkthrough: dims the screen and rings whatever element the
// player should act on next, with a short instruction bubble beside it.
// pointer-events stay off so the real card/block underneath still gets the click.
function Spotlight({ getTarget, message }: { getTarget: () => HTMLElement | null; message: string }) {
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = getTarget();
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    const id = window.setInterval(measure, 300);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      window.clearInterval(id);
    };
  }, [getTarget]);

  if (!rect) return null;

  const pad = 6;
  const placeBelow = typeof window === "undefined" || rect.top + rect.height + pad + 70 < window.innerHeight;

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      <div
        className="absolute rounded-xl transition-all duration-200"
        style={{
          top: rect.top - pad,
          left: rect.left - pad,
          width: rect.width + pad * 2,
          height: rect.height + pad * 2,
          boxShadow: "0 0 0 4px var(--kc-gold-bright), 0 0 0 9999px rgba(10,6,3,0.55)",
        }}
      />
      <div
        className={`${ui.className} absolute max-w-[240px] rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-3 py-2 text-sm font-medium text-[#fdf4e1] shadow-lg transition-all duration-200`}
        style={{
          top: placeBelow ? rect.top + rect.height + pad + 10 : Math.max(16, rect.top - pad - 60),
          left: Math.min(Math.max(16, rect.left), (typeof window !== "undefined" ? window.innerWidth : 400) - 256),
        }}
      >
        {message}
      </div>
    </div>
  );
}

export default function KapChabangPage() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [solvedCount, setSolvedCount] = useState(1);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>({ text: "", kind: "" });
  const [helpOpen, setHelpOpen] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState<"select" | "submit" | "done" | null>(null);
  // Lazy-read once per mount: whether this browser has already finished the walkthrough.
  const [tutorialDone] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(TUTORIAL_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });

  const canvasRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);
  const dropzoneRef = useRef<HTMLSpanElement>(null);
  const scrollRef = useRef<HTMLOListElement>(null);
  const heartsRef = useRef<HTMLDivElement>(null);
  const confettiRef = useRef<HTMLDivElement>(null);
  const reactionRef = useRef<HTMLDivElement>(null);
  const reactionTimeoutRef = useRef<number | null>(null);
  const [reaction, setReaction] = useState<{ src: string; kind: "right" | "wrong" } | null>(null);
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const solvedCountRef = useRef(solvedCount);
  const heartsValueRef = useRef(hearts);
  const prevHeartsRef = useRef(hearts);
  const tutorialStepRef = useRef(tutorialStep);

  useEffect(() => {
    solvedCountRef.current = solvedCount;
  }, [solvedCount]);
  useEffect(() => {
    heartsValueRef.current = hearts;
  }, [hearts]);
  useEffect(() => {
    tutorialStepRef.current = tutorialStep;
  }, [tutorialStep]);

  // First-timers: once the recap is dismissed, kick off the live walkthrough (the recap's
  // own backdrop blocks the board underneath, so phase/solvedCount are still at their
  // just-started values whenever this actually runs).
  const closeRecap = useCallback(() => {
    setRecapOpen(false);
    if (!tutorialDone) setTutorialStep("select");
  }, [tutorialDone]);

  const restart = useCallback(() => {
    setSolvedCount(1);
    setHearts(MAX_HEARTS);
    setSelected(null);
    setStatus({ text: "", kind: "" });
    setPhase("playing");
    setRecapOpen(true);
  }, []);

  // A fresh set of 3 candidate cards for the stanza currently being solved.
  const choices = useMemo(
    () => (phase === "playing" && solvedCount < TOTAL ? pickChoices(solvedCount, solvedCount - 1) : []),
    [phase, solvedCount]
  );

  // Jolt the hearts row whenever a heart is lost.
  useEffect(() => {
    if (hearts < prevHeartsRef.current && heartsRef.current) {
      animate(heartsRef.current, {
        translateX: reducedMotion() ? 0 : [0, -6, 6, -4, 4, 0],
        duration: 350,
        ease: "linear",
      });
    }
    prevHeartsRef.current = hearts;
  }, [hearts]);

  // Pulse-glow the active stanza's ending rhyme word so players know what to match next.
  useEffect(() => {
    if (phase !== "playing" || reducedMotion()) return;
    const mark = scrollRef.current?.querySelector<HTMLElement>('li:last-child mark[data-line="2"]');
    if (!mark) return;
    const glow = animate(mark, {
      opacity: [1, 0.55],
      duration: 900,
      loop: true,
      alternate: true,
      ease: "inOutSine",
    });
    return () => {
      glow.revert();
    };
  }, [phase, solvedCount]);

  // Slide a random reaction sticker up from the bottom of the screen, hold it a couple
  // seconds, then slide it back down and unmount. Lives on a ref (not an effect) since
  // it's fired straight from the click handler below, like the other feedback animations.
  const triggerReaction = useCallback((kind: "right" | "wrong") => {
    if (reactionTimeoutRef.current) window.clearTimeout(reactionTimeoutRef.current);
    const pool = kind === "right" ? RIGHT_STICKERS : WRONG_STICKERS;
    const src = pool[Math.floor(Math.random() * pool.length)];
    setReaction({ src, kind });
    requestAnimationFrame(() => {
      const el = reactionRef.current;
      if (el && !reducedMotion()) {
        animate(el, { translateY: ["130%", "0%"], duration: 420, ease: "outExpo" });
      }
    });
    reactionTimeoutRef.current = window.setTimeout(() => {
      const el = reactionRef.current;
      if (el && !reducedMotion()) {
        animate(el, {
          translateY: ["0%", "130%"],
          duration: 380,
          ease: "inExpo",
          onComplete: () => setReaction(null),
        });
      } else {
        setReaction(null);
      }
    }, 1600);
  }, []);

  const attemptPlace = useCallback((idx: number, el: HTMLDivElement) => {
    const target = solvedCountRef.current;
    if (idx === target) {
      animate(el, {
        scale: reducedMotion() ? 1 : [1, 1.06, 0.2],
        opacity: [1, 1, 0],
        duration: 460,
        ease: "outExpo",
      });
      setStatus({ text: "ถูกต้อง! สัมผัสคล้องจองกัน", kind: "ok" });
      // No reaction sticker while the first-time walkthrough is still guiding them.
      if (tutorialStepRef.current !== "select" && tutorialStepRef.current !== "submit") {
        triggerReaction("right");
      }
      window.setTimeout(() => {
        const next = target + 1;
        if (tutorialStepRef.current === "submit") {
          // That was the guided practice placement - finish the walkthrough, then do a
          // real browser refresh (not a soft in-place reset) so the game comes back
          // completely clean. The flag below survives the reload, so it won't trigger again.
          try {
            window.localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
          } catch {
            // ignore
          }
          setTutorialStep("done");
          setStatus({ text: "", kind: "" });
          setSelected(null);
          window.setTimeout(() => {
            window.location.reload();
          }, 1600);
          return;
        }
        setSolvedCount(next);
        setStatus({ text: "", kind: "" });
        setSelected(null);
        if (next >= TOTAL) setPhase("win");
      }, 440);
    } else {
      animate(el, {
        translateX: reducedMotion() ? 0 : [0, -8, 8, -6, 6, 0],
        duration: 420,
        ease: "inOutSine",
      });

      const required = POEM[target - 1];
      const chosen = POEM[idx];
      const soundMatches = chosen.cls[0] === required.cls[2];

      setStatus({
        text: soundMatches
          ? "สัมผัสคำถูกแล้ว แต่เนื้อเรื่องยังไม่ต่อกัน ลองเลือกบทอื่นที่เข้าเรื่องมากกว่านี้ดูนะ"
          : `เกือบแล้ว! คำท้ายวรรคแรกยังไม่คล้องเสียงกัน ต้องการเสียง "-${required.cls[2]}" แบบคำว่า "${required.hi[2]}" แต่บทนี้ลงท้ายด้วยเสียง "-${chosen.cls[0]}" แบบคำว่า "${chosen.hi[0]}" ลองหาบทที่ลงเสียงเดียวกันอีกครั้งนะ`,
        kind: "bad",
      });
      // No heart cost (and no reaction sticker) while the first-time walkthrough is still guiding them.
      if (tutorialStepRef.current !== "select" && tutorialStepRef.current !== "submit") {
        triggerReaction("wrong");
        const next = Math.max(0, heartsValueRef.current - 1);
        setHearts(next);
        if (next <= 0) window.setTimeout(() => setPhase("gameover"), 480);
      }
    }
  }, [triggerReaction]);

  const handleDropzoneActivate = useCallback(() => {
    if (selected == null) return;
    const el = cardRefs.current.get(selected);
    if (!el) return;
    attemptPlace(selected, el);
    setSelected(null);
  }, [selected, attemptPlace]);

  // Confetti on win.
  useEffect(() => {
    if (phase !== "win" || !confettiRef.current || reducedMotion()) return;
    const layer = confettiRef.current;
    const colors = ["var(--kc-gold)", "var(--kc-maroon)", "var(--kc-jade)", "var(--kc-gold-bright)"];
    const pieces: HTMLSpanElement[] = [];
    for (let i = 0; i < 32; i++) {
      const span = document.createElement("span");
      span.style.position = "absolute";
      span.style.top = "-12px";
      span.style.left = Math.random() * 100 + "%";
      span.style.width = "8px";
      span.style.height = "14px";
      span.style.borderRadius = "2px";
      span.style.background = colors[i % colors.length];
      layer.appendChild(span);
      pieces.push(span);
    }
    pieces.forEach((p) => {
      animate(p, {
        translateY: [0, 420 + Math.random() * 160],
        rotate: [0, 540],
        opacity: [0.95, 0.2],
        duration: 2100 + Math.random() * 1200,
        delay: Math.random() * 400,
        ease: "linear",
      });
    });
    return () => {
      layer.innerHTML = "";
    };
  }, [phase]);

  const hintPrev = solvedCount > 0 ? POEM[solvedCount - 1] : null;

  return (
    <div className={`${ui.className} kc-root min-h-full flex-1 bg-[var(--kc-bg)] text-[var(--kc-ink)]`}>
      <div
        className="mx-auto max-w-5xl"
        style={{ paddingLeft: "max(16px, env(safe-area-inset-left, 0px))", paddingRight: "max(16px, env(safe-area-inset-right, 0px))", paddingBlock: "20px 48px" }}
      >
        <header className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[var(--kc-gold)] bg-gradient-to-br from-[var(--kc-maroon)] to-[var(--kc-maroon-strong)] px-5 py-4 shadow-lg">
          <div>
            <span className="block text-[0.7rem] uppercase tracking-wider text-[#f0cf93]">
              บทพากย์เอราวัณ · กาพย์ฉบัง ๑๖
            </span>
            <h1 className={`${display.className} text-2xl font-semibold text-[#fdf4e1]`}>ต่อกาพย์เอราวัณ</h1>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <div ref={heartsRef} className="flex gap-1" aria-label="จำนวนดวงใจที่เหลือ">
              {Array.from({ length: MAX_HEARTS }).map((_, i) => (
                <svg
                  key={i}
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  aria-hidden="true"
                  className={i < hearts ? "text-[#f0c266]" : "text-[#f0cf93] opacity-45"}
                >
                  <path
                    d="M12 20.5s-7.1-4.35-9.8-8.6C.6 9 1.7 5.3 5 4.3c2.1-.63 4.2.3 5.3 2.1.6-1.9 2.6-2.95 4.9-2.3 3.6 1 4.7 5.3 2.7 8.3-2.6 3.9-6 6.6-6 6.6"
                    fill={i < hearts ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth={i < hearts ? 0 : 1.6}
                  />
                </svg>
              ))}
            </div>
            <div className="font-variant-numeric-tabular text-sm text-[#f0cf93]">
              บทที่ {thaiNum(Math.min(solvedCount, TOTAL))} / {thaiNum(TOTAL)}
            </div>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          <main className="flex flex-col gap-6">
            <section className="rounded-2xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface)] p-4 shadow-sm">
              <PoemCanvas
                solved={solvedCount}
                phase={phase}
                status={status}
                hintPrev={hintPrev}
                canvasRef={canvasRef}
                scrollRef={scrollRef}
                blockRef={blockRef}
                dropzoneRef={dropzoneRef}
                onActivateDropzone={handleDropzoneActivate}
              />
            </section>

            {phase === "playing" && (
              <section aria-label="เลือกบทต่อไป" className="flex flex-col gap-2.5">
                <p className="text-sm text-[var(--kc-ink-soft)]">
                  แตะเลือกบทที่คำท้ายวรรคแรกคล้องเสียงกับคำท้ายบทก่อนหน้า แล้วแตะบล็อกด้านบนเพื่อวาง
                </p>
                <div className="flex flex-col gap-3">
                  {choices.map((idx) => (
                    <ChoiceCard
                      // Keyed per round (not just by idx): a distractor can legitimately repeat
                      // across rounds, but its card must always mount fresh. Reusing the same
                      // DOM node would inherit the anime.js opacity/scale left over from the
                      // previous round's correct-answer fade-out, since React never owns that
                      // inline style and so never resets it - that was the "card goes blank" bug.
                      key={`${solvedCount}-${idx}`}
                      idx={idx}
                      selected={selected === idx}
                      onToggle={() => {
                        const next = selected === idx ? null : idx;
                        setSelected(next);
                        if (tutorialStep === "select" && next === solvedCount) {
                          setTutorialStep("submit");
                        }
                      }}
                      registerRef={(i, el) => {
                        if (el) cardRefs.current.set(i, el);
                        else cardRefs.current.delete(i);
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            <footer className="text-center">
              <button
                type="button"
                onClick={() => setHelpOpen((v) => !v)}
                aria-expanded={helpOpen}
                className="px-1.5 py-1 text-sm text-[var(--kc-ink-soft)] underline"
              >
                วิธีเล่น &amp; กฎกาพย์ฉบัง ๑๖
              </button>
              {helpOpen && (
                <div className="mt-2.5 rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface)] p-3.5 text-left text-[0.88rem] leading-relaxed text-[var(--kc-ink-soft)]">
                  <p>
                    <b className="text-[var(--kc-ink)]">กาพย์ฉบัง ๑๖</b> หนึ่งบทมี ๓ วรรค แบ่งคำเป็น ๖–๔–๖ รวม ๑๖ คำ วรรคแรกกับวรรคที่สองอยู่บรรทัดเดียวกัน (วรรคแรกเยื้องเข้า) ส่วนวรรคที่สามอยู่บรรทัดถัดไปชิดซ้าย
                  </p>
                  <p>
                    • <b className="text-[var(--kc-ink)]">สัมผัสในบท</b> (เส้นสีเขียว) — คำท้ายวรรคแรกต้องคล้องเสียงกับคำท้ายวรรคที่สองของบทเดียวกัน
                  </p>
                  <p>
                    • <b className="text-[var(--kc-ink)]">สัมผัสระหว่างบท</b> (เส้นประสีแดง) — คำท้ายวรรคที่สาม (ท้ายบท) ต้องคล้องเสียงกับคำท้ายวรรคแรกของบทถัดไป
                  </p>
                  <p className="mt-1.5">
                    ช่องประจุดไข่ปลาคือรูปร่างของบทถัดไปที่ยังไม่ได้วาง (๖-๔-๖ คำ) แตะเลือกบทที่ถูกจากด้านล่าง แล้วแตะที่บล็อกนี้เพื่อวาง ถ้าผิดจะเสียดวงใจหนึ่งดวงแล้วลองใหม่ได้ทันที — ระบบจะช่วยบอกด้วยว่าผิดเพราะเสียงไม่คล้องจองกัน หรือเสียงถูกแล้วแต่เนื้อเรื่องยังไม่ต่อกัน
                  </p>
                </div>
              )}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      GAME_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
                    } catch {
                      // ignore
                    }
                    window.location.reload();
                  }}
                  className="mt-2 px-1.5 py-1 text-xs text-[var(--kc-ink-soft)] underline opacity-70 hover:opacity-100"
                >
                  รีเซ็ตข้อมูลที่บันทึกไว้ในเบราว์เซอร์
                </button>
              </div>
            </footer>
          </main>

          <aside className="lg:sticky lg:top-6">
            <Storyboard
              solvedCount={phase === "intro" ? 0 : solvedCount}
              onOpenRecap={() => setRecapOpen(true)}
            />
          </aside>
        </div>
      </div>

      {phase === "intro" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5">
          <div className="w-full max-w-md rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] p-6 text-center shadow-2xl">
            <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">เกมสัมผัสคำ</p>
            <h2 className={`${display.className} mt-1.5 text-2xl font-semibold`}>ต่อกาพย์เอราวัณ</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--kc-ink-soft)]">
              เรียงร้อยบทพากย์เอราวัณจากรามเกียรติ์ให้ครบ ๙ บท โดยเลือกบทต่อไปที่สัมผัสเสียงถูกต้องตามกฎกาพย์ฉบัง ๑๖
            </p>
            <div className="mt-3.5 flex flex-col gap-1.5 text-left text-sm text-[var(--kc-ink-soft)]">
              <p>
                <b className="text-[var(--kc-ink)]">1.</b> ดูคำท้ายวรรคสุดท้าย (สีแดง) ของบทล่าสุด
              </p>
              <p>
                <b className="text-[var(--kc-ink)]">2.</b> แตะเลือกบทที่คำท้ายวรรคแรก (สีเขียว) คล้องเสียงกับคำนั้น แล้วแตะบล็อกด้านบนเพื่อวาง
              </p>
              <p>
                <b className="text-[var(--kc-ink)]">3.</b> เลือกผิดจะเสียดวงใจ หมดดวงใจต้องเริ่มใหม่ — ต่อให้ครบทุกบทเพื่อผ่านเกม
              </p>
            </div>
            <RhymeDiagram />
            <p className="mt-3 text-xs text-[var(--kc-ink-soft)]">
              ผู้เล่นใหม่จะเห็นคำแนะนำแบบอินเทอร์แอกทีฟชี้ตำแหน่งที่ต้องแตะในรอบแรก ก่อนเริ่มเกมจริง
            </p>
            <button
              type="button"
              onClick={restart}
              className="mt-5 rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
            >
              เริ่มเล่น
            </button>
          </div>
        </div>
      )}

      {recapOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5"
          onClick={closeRecap}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] p-6 shadow-2xl"
          >
            <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">คำแนะนำ</p>
            <h2 className={`${display.className} mt-1.5 text-2xl font-semibold`}>เรื่องย่อบทพากย์เอราวัณ</h2>
            <p className="mt-2 text-left text-sm leading-relaxed text-[var(--kc-ink-soft)]">
              ไล่ดูภาพเพื่อทวนเนื้อเรื่องทั้งหมด ประโยคที่ตรงกับภาพจะไฮไลต์ไว้ให้
            </p>
            <div className="mt-3">
              <StoryOverviewCarousel />
            </div>
            <button
              type="button"
              onClick={closeRecap}
              className="mt-5 w-full rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
            >
              เข้าใจแล้ว ไปเล่นต่อ
            </button>
          </div>
        </div>
      )}

      {tutorialStep === "select" && (
        <Spotlight
          getTarget={() => cardRefs.current.get(solvedCount) ?? null}
          message="แตะบทนี้เพื่อเลือกเป็นคำตอบของคุณ"
        />
      )}
      {tutorialStep === "submit" && (
        <Spotlight
          getTarget={() => blockRef.current}
          message="เยี่ยม! ตอนนี้แตะที่บล็อกนี้เพื่อวางคำตอบที่เลือกไว้"
        />
      )}
      {tutorialStep === "done" && (
        <div className="pointer-events-none fixed inset-x-0 top-5 z-50 flex justify-center px-4">
          <div
            className={`${ui.className} rounded-full border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-4 py-2 text-center text-sm font-semibold text-[#fdf4e1] shadow-lg`}
          >
            เข้าใจวิธีเล่นแล้ว! กำลังเริ่มเกมจริงให้คุณใหม่อีกครั้ง…
          </div>
        </div>
      )}

      {reaction && (
        // Horizontal centering (outer, static) and the vertical slide (inner, owned by anime.js)
        // are split across two elements - anime writes the inner div's `transform` wholesale
        // when it animates translateY, which would otherwise wipe out a translateX set here.
        <div className="pointer-events-none fixed bottom-0 z-[60]" style={{ left: "75%", transform: "translateX(-50%)" }}>
          <div ref={reactionRef} style={{ transform: "translateY(130%)" }}>
            <div className="relative h-[46vmin] w-[46vmin] max-h-[560px] max-w-[560px]">
              <Image src={reaction.src} alt="" fill sizes="560px" className="object-contain drop-shadow-2xl" />
            </div>
          </div>
        </div>
      )}

      {phase === "win" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5">
          <div className="relative flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] shadow-2xl">
            <div ref={confettiRef} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" />
            <div className="max-h-[88vh] overflow-y-auto p-6 text-center">
              <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">ครบบทพากย์เอราวัณ</p>
              <h2 className={`${display.className} mt-1.5 text-2xl font-semibold`}>ยินดีด้วย! 🎉</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--kc-ink-soft)]">
                ต่อกาพย์ฉบัง ๑๖ ครบทั้ง ๙ บทได้สำเร็จ สัมผัสคล้องจองถูกทุกวรรค
              </p>

              <div className="mt-5 flex flex-col gap-3 text-left">
                {POEM.map((st, i) => (
                  <div key={i} className="rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface-2)]/40 p-3">
                    <ComicFrame index={i} />
                    <span className="mt-2.5 block text-[0.68rem] text-[var(--kc-ink-soft)]">๏ บทที่ {thaiNum(i + 1)}</span>
                    <div className="mt-1 grid gap-x-4 gap-y-0.5" style={{ gridTemplateColumns: "max-content 1fr" }}>
                      <Phrase stanza={st} line={0} stanzaIndex={i} indent small />
                      <Phrase stanza={st} line={1} stanzaIndex={i} small />
                      <Phrase stanza={st} line={2} stanzaIndex={i} full small />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={restart}
                className="mt-5 w-full rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
              >
                เล่นใหม่อีกครั้ง
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === "gameover" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5">
          <div className="w-full max-w-md rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] p-6 text-center shadow-2xl">
            <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">หมดดวงใจ</p>
            <h2 className={`${display.className} mt-1.5 text-2xl font-semibold`}>ลองอีกครั้งนะ</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--kc-ink-soft)]">
              สัมผัสเสียงยังไม่ตรงตามกฎกาพย์ฉบัง ๑๖ ลองไล่คำท้ายวรรคอีกครั้งตั้งแต่ต้น
            </p>
            <button
              type="button"
              onClick={restart}
              className="mt-5 rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
            >
              เริ่มใหม่
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
