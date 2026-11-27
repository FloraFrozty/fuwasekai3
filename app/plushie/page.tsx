"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { Mitr, Taviraj } from "next/font/google";
import "../kap-chabang/theme.css";
import { POEM, CAPTIONS, TOTAL, thaiNum, shuffle, reducedMotion } from "../lib/erawan-poem";

const display = Taviraj({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });
const ui = Mitr({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });

// --- Game tuning -----------------------------------------------------------

const STREAK_GOAL = 5;
const QUESTION_MS = 12_000;
const TUTORIAL_STORAGE_KEY = "plushie-tutorial-done-v1";
const GAME_STORAGE_KEYS = [TUTORIAL_STORAGE_KEY];

type CharState = "neutral" | "asking" | "right" | "wrong";

// Art assets are placeholders until the real ones are dropped in at these paths.
const CHARACTER_SPRITES: Record<CharState, string> = {
  neutral: "/plushie/character/neutral.png",
  asking: "/plushie/character/asking.png",
  right: "/plushie/character/right.png",
  wrong: "/plushie/character/wrong.png",
};
const CHARACTER_FALLBACK: Record<CharState, string> = {
  neutral: "🙂",
  asking: "❓",
  right: "🥳",
  wrong: "😵",
};
const BACKGROUND_SRC = "/plushie/bg.png";
const PLUSHIE_SRC = "/plushie/plushie.png";

// --- Question bank -----------------------------------------------------------
// Two clue flavors per request: a verbatim วรรค (direct match) and a short
// paraphrased clause lifted from the storyboard captions (paraphrasing only).
// Every clue maps to exactly one stanza, which the player must pick out of 4.

type QuestionKind = "direct" | "paraphrase";
type QuizQuestion = { kind: QuestionKind; clue: string; answer: number };

function buildQuestionBank(): QuizQuestion[] {
  const bank: QuizQuestion[] = [];
  POEM.forEach((stanza, i) => {
    stanza.lines.forEach((line) => bank.push({ kind: "direct", clue: line, answer: i }));
    CAPTIONS[i]
      .split(" ")
      .map((clause) => clause.trim())
      .filter(Boolean)
      .forEach((clause) => bank.push({ kind: "paraphrase", clue: clause, answer: i }));
  });
  return bank;
}
const QUESTION_BANK = buildQuestionBank();

function pickChoiceIndices(answer: number): number[] {
  const others = shuffle(Array.from({ length: TOTAL }, (_, i) => i).filter((i) => i !== answer));
  return shuffle([answer, others[0], others[1], others[2]]);
}

function stanzaPreview(idx: number) {
  return POEM[idx].lines.join(" ");
}

// --- Small shared bits -------------------------------------------------------

// A same-sized placeholder box standing in for art that hasn't been dropped in yet.
function AssetPlaceholder({ label, emoji, className }: { label: string; emoji?: string; className?: string }) {
  return (
    <div
      className={
        "flex h-full w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--kc-gold)]/60 bg-[var(--kc-surface-2)]/70 " +
        (className ?? "")
      }
    >
      {emoji && <span className="text-4xl">{emoji}</span>}
      <span className={`${ui.className} text-xs text-[var(--kc-ink-soft)]`}>{label}</span>
    </div>
  );
}

function BackgroundLayer() {
  const [errored, setErrored] = useState(false);
  return (
    <div className="absolute inset-0 -z-10">
      {errored ? (
        <div className="h-full w-full bg-gradient-to-b from-[var(--kc-maroon-strong)] via-[var(--kc-bg)] to-[var(--kc-surface-2)]" />
      ) : (
        <Image
          src={BACKGROUND_SRC}
          alt=""
          fill
          priority
          sizes="100vw"
          style={{ objectFit: "cover" }}
          onError={() => setErrored(true)}
        />
      )}
      <div className="absolute inset-0 bg-black/15" />
    </div>
  );
}

function CharacterSprite({ state }: { state: CharState }) {
  const [erroredMap, setErroredMap] = useState<Partial<Record<CharState, boolean>>>({});
  const errored = erroredMap[state];
  return (
    <div className="relative mx-auto h-[34vh] w-[56vmin] max-h-[380px] max-w-[320px]">
      {errored ? (
        <AssetPlaceholder label={`[ตัวละคร: ${state}]`} emoji={CHARACTER_FALLBACK[state]} />
      ) : (
        <Image
          key={state}
          src={CHARACTER_SPRITES[state]}
          alt=""
          fill
          sizes="320px"
          style={{ objectFit: "contain" }}
          className="drop-shadow-2xl"
          onError={() => setErroredMap((m) => ({ ...m, [state]: true }))}
        />
      )}
    </div>
  );
}

function PlayerAvatar({ photo }: { photo: string | null }) {
  return (
    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[var(--kc-gold)] bg-[var(--kc-surface-2)] shadow-md sm:h-16 sm:w-16">
      {photo ? (
        // Captured client-side as a data URL; a plain <img> avoids next/image's
        // remote-optimization path, which data URLs don't need anyway.
        <img src={photo} alt="รูปของคุณ" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-2xl">🧑</div>
      )}
    </div>
  );
}

function ComicFrame({ index }: { index: number }) {
  const [errored, setErrored] = useState(false);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface-2)]">
      {errored ? (
        <AssetPlaceholder label="[placeholder]" />
      ) : (
        <Image
          src={`/erawan/${index + 1}.png`}
          alt={CAPTIONS[index]}
          fill
          sizes="(min-width: 1024px) 480px, 100vw"
          style={{ objectFit: "cover" }}
          onError={() => setErrored(true)}
        />
      )}
    </div>
  );
}

// First-play walkthrough: dims the screen and rings whatever element the
// player should look at next, with a short instruction bubble and a "next"
// button (the tutorial narrates itself rather than waiting on a specific
// real click, since a pop quiz has no single "correct" first move to probe for).
function TutorialCallout({
  targetRef,
  message,
  cta,
  onNext,
}: {
  targetRef: RefObject<HTMLElement | null>;
  message: string;
  cta: string;
  onNext: () => void;
}) {
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  useEffect(() => {
    const measure = () => {
      const el = targetRef.current;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();
    window.addEventListener("resize", measure);
    const id = window.setInterval(measure, 300);
    return () => {
      window.removeEventListener("resize", measure);
      window.clearInterval(id);
    };
  }, [targetRef]);

  if (!rect) return null;

  const pad = 6;
  const placeAbove = rect.top > (typeof window !== "undefined" ? window.innerHeight : 800) / 2;

  return (
    <div className="pointer-events-none fixed inset-0 z-[80]">
      <div
        className="absolute rounded-xl transition-all duration-200"
        style={{
          top: rect.top - pad,
          left: rect.left - pad,
          width: rect.width + pad * 2,
          height: rect.height + pad * 2,
          boxShadow: "0 0 0 4px var(--kc-gold-bright), 0 0 0 9999px rgba(10,6,3,0.6)",
        }}
      />
      <div
        className="pointer-events-auto absolute max-w-[260px] rounded-xl border border-[var(--kc-gold)] bg-[var(--kc-maroon)] p-3.5 text-sm text-[#fdf4e1] shadow-xl"
        style={{
          top: placeAbove ? Math.max(16, rect.top - pad - 120) : rect.top + rect.height + pad + 10,
          left: Math.min(Math.max(16, rect.left), (typeof window !== "undefined" ? window.innerWidth : 400) - 276),
        }}
      >
        <p className={`${ui.className} font-medium leading-relaxed`}>{message}</p>
        <button
          type="button"
          onClick={onNext}
          className={`${ui.className} mt-2.5 w-full rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-gold-bright)] px-3 py-1.5 text-xs font-semibold text-[var(--kc-maroon-strong)]`}
        >
          {cta}
        </button>
      </div>
    </div>
  );
}

// --- Phase 1: comic-panel carousel recap -------------------------------------

function IntroCarousel({ onDone }: { onDone: () => void }) {
  const [active, setActive] = useState(0);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--kc-bg)] px-5 py-8 text-[var(--kc-ink)]">
      <div className="w-full max-w-md">
        <p className="text-center text-xs uppercase tracking-wider text-[var(--kc-gold)]">ก่อนเริ่มเกมทายปัญหา</p>
        <h1 className={`${display.className} mt-1 text-center text-2xl font-semibold`}>ทวนเรื่องเอราวัณ</h1>
        <div className="mt-4">
          <ComicFrame index={active} key={active} />
          <p className={`${display.className} mt-3 text-sm leading-relaxed`}>{CAPTIONS[active]}</p>
        </div>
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
                aria-label={`ไปที่ภาพที่ ${thaiNum(i + 1)}`}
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
        <button
          type="button"
          onClick={onDone}
          className="mt-5 w-full rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
        >
          {active === TOTAL - 1 ? "เริ่มเกมทายปัญหา" : "ข้ามไปเริ่มเกม"}
        </button>
      </div>
    </div>
  );
}

// --- Phase 2: webcam photo booth ---------------------------------------------

type CameraState = "idle" | "requesting" | "live" | "denied" | "captured";

function PhotoBooth({ onDone }: { onDone: (photo: string | null) => void }) {
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [photo, setPhoto] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const openCamera = useCallback(async () => {
    setCameraState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraState("live");
    } catch {
      setCameraState("denied");
    }
  }, []);

  const takePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const size = Math.min(video.videoWidth, video.videoHeight) || 480;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const sx = (video.videoWidth - size) / 2;
      const sy = (video.videoHeight - size) / 2;
      // Mirror horizontally so the captured photo matches the mirrored preview (feels like a selfie, not a mugshot).
      ctx.translate(size, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);
      setPhoto(canvas.toDataURL("image/png"));
    }
    stopCamera();
    setCameraState("captured");
  }, [stopCamera]);

  const retake = useCallback(() => {
    setPhoto(null);
    void openCamera();
  }, [openCamera]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--kc-bg)] px-5 py-8 text-[var(--kc-ink)]">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] p-6 text-center shadow-2xl">
        <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">ก่อนเริ่มเกม</p>
        <h2 className={`${display.className} mt-1.5 text-2xl font-semibold`}>ถ่ายรูปตัวคุณ</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--kc-ink-soft)]">
          รูปนี้จะใช้แสดงในเกมเท่านั้น อยู่ในเบราว์เซอร์ของคุณ ไม่ถูกอัปโหลดไปที่ใด เลือกถ่ายหรือข้ามได้ตามสบาย
        </p>

        <div className="mt-4 aspect-square w-full overflow-hidden rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface-2)]">
          {cameraState === "live" && (
            <video ref={videoRef} playsInline muted className="h-full w-full object-cover" style={{ transform: "scaleX(-1)" }} />
          )}
          {cameraState === "captured" && photo && (
            <img src={photo} alt="รูปที่ถ่าย" className="h-full w-full object-cover" />
          )}
          {(cameraState === "idle" || cameraState === "requesting" || cameraState === "denied") && (
            <AssetPlaceholder
              label={
                cameraState === "requesting"
                  ? "กำลังขอสิทธิ์เข้าถึงกล้อง..."
                  : cameraState === "denied"
                    ? "เข้าถึงกล้องไม่ได้ ลองใหม่หรือข้ามได้"
                    : "ยังไม่ได้ถ่ายรูป"
              }
              emoji="📷"
            />
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {cameraState === "idle" && (
            <button
              type="button"
              onClick={openCamera}
              className="rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
            >
              เปิดกล้อง
            </button>
          )}
          {cameraState === "denied" && (
            <button
              type="button"
              onClick={openCamera}
              className="rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
            >
              ลองอีกครั้ง
            </button>
          )}
          {cameraState === "live" && (
            <button
              type="button"
              onClick={takePhoto}
              className="rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
            >
              ถ่ายรูป
            </button>
          )}
          {cameraState === "captured" && (
            <>
              <button
                type="button"
                onClick={() => onDone(photo)}
                className="rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
              >
                ใช้รูปนี้ ไปต่อ
              </button>
              <button
                type="button"
                onClick={retake}
                className="rounded-lg border border-[var(--kc-surface-2)] px-5 py-2 text-sm text-[var(--kc-ink-soft)]"
              >
                ถ่ายใหม่
              </button>
            </>
          )}
          {cameraState !== "captured" && (
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onDone(null);
              }}
              className="px-5 py-1.5 text-xs text-[var(--kc-ink-soft)] underline opacity-80 hover:opacity-100"
            >
              ข้ามขั้นตอนนี้
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Phase 3: the quiz scene --------------------------------------------------

type Status = { text: string; kind: "ok" | "bad" | "" };

function ChoiceButton({
  idx,
  label,
  disabled,
  tone,
  onPick,
}: {
  idx: number;
  label: string;
  disabled: boolean;
  tone: "idle" | "correct" | "wrong";
  onPick: (idx: number) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPick(idx)}
      className={
        `${display.className} w-full rounded-xl border px-3.5 py-2.5 text-left text-sm leading-snug shadow-sm transition-all duration-150 ` +
        (tone === "correct"
          ? "border-[var(--kc-success)] bg-[color-mix(in_srgb,var(--kc-success)_18%,var(--kc-surface))] text-[var(--kc-ink)]"
          : tone === "wrong"
            ? "border-[var(--kc-danger)] bg-[color-mix(in_srgb,var(--kc-danger)_16%,var(--kc-surface))] text-[var(--kc-ink)]"
            : "border-[var(--kc-surface-2)] bg-[var(--kc-surface)]/95 text-[var(--kc-ink)] hover:-translate-y-0.5 hover:border-[var(--kc-gold)] disabled:opacity-80")
      }
    >
      {label}
    </button>
  );
}

function QuizScene({
  playerPhoto,
  startTutorial,
  onWin,
  onTutorialDone,
}: {
  playerPhoto: string | null;
  startTutorial: boolean;
  onWin: () => void;
  onTutorialDone: () => void;
}) {
  const queueRef = useRef<QuizQuestion[]>(shuffle(QUESTION_BANK));
  const drawQuestion = useCallback((excludeClue?: string): QuizQuestion => {
    let q = queueRef.current.pop();
    if (!q) {
      queueRef.current = shuffle(QUESTION_BANK);
      q = queueRef.current.pop()!;
    }
    if (q.clue === excludeClue && queueRef.current.length > 0) {
      const alt = queueRef.current.pop()!;
      queueRef.current.push(q);
      q = alt;
    }
    return q;
  }, []);

  // Seeded independently of queueRef (never read a ref during render) — the very
  // first question may occasionally repeat early in the shuffled queue, which is
  // a harmless cosmetic coincidence.
  const [question, setQuestion] = useState<QuizQuestion>(() => shuffle(QUESTION_BANK)[0]);
  const [choices, setChoices] = useState<number[]>(() => pickChoiceIndices(question.answer));
  const [streak, setStreak] = useState(0);
  const [resolved, setResolved] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>({ text: "", kind: "" });
  const [charState, setCharState] = useState<CharState>("asking");
  const [remainingMs, setRemainingMs] = useState(QUESTION_MS);
  const [tutorialStep, setTutorialStep] = useState<0 | 1 | 2 | null>(startTutorial ? 0 : null);

  const questionRef = useRef(question);
  const streakRef = useRef(streak);
  const resolvedRef = useRef(resolved);
  useEffect(() => {
    questionRef.current = question;
  }, [question]);
  useEffect(() => {
    streakRef.current = streak;
  }, [streak]);
  useEffect(() => {
    resolvedRef.current = resolved;
  }, [resolved]);

  const dialogueRef = useRef<HTMLDivElement>(null);
  const choicesRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<HTMLDivElement>(null);

  const advanceQuestion = useCallback(() => {
    const q = drawQuestion(questionRef.current.clue);
    setQuestion(q);
    setChoices(pickChoiceIndices(q.answer));
    setSelectedChoice(null);
    setStatus({ text: "", kind: "" });
    setCharState("asking");
    setResolved(false);
    setRemainingMs(QUESTION_MS);
  }, [drawQuestion]);

  const settleWrong = useCallback(
    (text: string) => {
      setStreak(0);
      setStatus({ text, kind: "bad" });
      setCharState("wrong");
      window.setTimeout(() => advanceQuestion(), 1700);
    },
    [advanceQuestion]
  );

  const handleTimeout = useCallback(() => {
    if (resolvedRef.current) return;
    setResolved(true);
    const answerPreview = stanzaPreview(questionRef.current.answer);
    settleWrong(`หมดเวลา! บทที่ใช่คือ "${answerPreview}"`);
  }, [settleWrong]);

  const handlePick = useCallback(
    (idx: number) => {
      if (resolvedRef.current) return;
      setResolved(true);
      setSelectedChoice(idx);
      if (idx === questionRef.current.answer) {
        const nextStreak = streakRef.current + 1;
        setStreak(nextStreak);
        setStatus({ text: `ถูกต้อง! ต่อเนื่อง ${thaiNum(nextStreak)}/${thaiNum(STREAK_GOAL)}`, kind: "ok" });
        setCharState("right");
        window.setTimeout(() => {
          if (nextStreak >= STREAK_GOAL) onWin();
          else advanceQuestion();
        }, 1100);
      } else {
        const answerPreview = stanzaPreview(questionRef.current.answer);
        settleWrong(`ยังไม่ถูก บทที่ใช่คือ "${answerPreview}"`);
      }
    },
    [advanceQuestion, onWin, settleWrong]
  );

  // Per-question countdown; paused while the tutorial callouts are up front.
  useEffect(() => {
    if (resolved || tutorialStep !== null) return;
    const start = Date.now();
    const id = window.setInterval(() => {
      const left = QUESTION_MS - (Date.now() - start);
      if (left <= 0) {
        window.clearInterval(id);
        setRemainingMs(0);
        handleTimeout();
      } else {
        setRemainingMs(left);
      }
    }, 100);
    return () => window.clearInterval(id);
    // `question` isn't read here, but a new question is what should restart the clock.
  }, [question, resolved, tutorialStep, handleTimeout]);

  const finishTutorial = useCallback(() => {
    setTutorialStep(null);
    setRemainingMs(QUESTION_MS);
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    onTutorialDone();
  }, [onTutorialDone]);

  const pct = Math.max(0, Math.min(100, (remainingMs / QUESTION_MS) * 100));

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden text-[var(--kc-ink)]">
      <BackgroundLayer />

      <header className="relative z-10 flex items-center justify-between gap-3 px-4 pt-4 sm:px-6">
        <Link
          href="/"
          className={`${ui.className} rounded-full border border-[var(--kc-gold)]/70 bg-black/30 px-3 py-1.5 text-xs text-[#fdf4e1] backdrop-blur hover:bg-black/45`}
        >
          ‹ หน้าหลัก
        </Link>
        <div
          aria-label="ความต่อเนื่องที่ตอบถูก"
          className="flex items-center gap-1.5 rounded-full border border-[var(--kc-gold)]/70 bg-black/30 px-3 py-1.5 backdrop-blur"
        >
          {Array.from({ length: STREAK_GOAL }).map((_, i) => (
            <span
              key={i}
              className={
                "h-2.5 w-2.5 rounded-full " + (i < streak ? "bg-[var(--kc-gold-bright)]" : "bg-white/25")
              }
            />
          ))}
        </div>
      </header>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-2 px-4">
        <CharacterSprite state={charState} />
      </div>

      <div className="relative z-10 px-3 pb-[max(14px,env(safe-area-inset-bottom,0px))] sm:px-6">
        {/* Choices float above the dialogue box, decision-prompt style. */}
        <div ref={choicesRef} className="mx-auto mb-3 flex w-full max-w-xl flex-col gap-2">
          {choices.map((idx) => {
            const tone: "idle" | "correct" | "wrong" =
              !resolved
                ? "idle"
                : idx === question.answer
                  ? "correct"
                  : idx === selectedChoice
                    ? "wrong"
                    : "idle";
            return (
              <ChoiceButton
                key={`${question.clue}-${idx}`}
                idx={idx}
                label={stanzaPreview(idx)}
                disabled={resolved}
                tone={tone}
                onPick={handlePick}
              />
            );
          })}
        </div>

        <div
          ref={dialogueRef}
          className="mx-auto flex w-full max-w-xl items-start gap-3 rounded-2xl border border-[var(--kc-gold)] bg-[color-mix(in_srgb,var(--kc-maroon-strong)_82%,black)]/90 p-4 text-[#fdf4e1] shadow-2xl"
        >
          <PlayerAvatar photo={playerPhoto} />
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className={`${ui.className} text-[0.65rem] uppercase tracking-wider text-[#f0cf93]`}>
                {question.kind === "direct" ? "คำใบ้ตรงจากบท" : "คำใบ้แบบบรรยาย"}
              </span>
              <span className={`${ui.className} text-[0.65rem] text-[#f0cf93]`}>
                ต่อเนื่อง {thaiNum(streak)}/{thaiNum(STREAK_GOAL)}
              </span>
            </div>
            <p className={`${display.className} mt-1 text-base leading-relaxed`}>
              บทไหนกล่าวถึง{question.kind === "direct" ? " วรรคที่ว่า" : ""} “{question.clue}”
            </p>
            <p
              aria-live="polite"
              className={
                "mt-1.5 min-h-[1.3em] text-sm font-medium " +
                (status.kind === "ok" ? "text-[#bff0c9]" : status.kind === "bad" ? "text-[#f3b7b7]" : "text-transparent")
              }
            >
              {status.text || " "}
            </p>
            <div ref={timerRef} className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[var(--kc-gold-bright)] transition-[width] duration-100 linear"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {tutorialStep === 0 && (
        <TutorialCallout
          targetRef={dialogueRef}
          message="นี่คือกล่องคำถาม จะมีคำใบ้ขึ้นมาว่าเนื้อหานี้อยู่ในบทไหนของกาพย์เอราวัณ"
          cta="ถัดไป"
          onNext={() => setTutorialStep(1)}
        />
      )}
      {tutorialStep === 1 && (
        <TutorialCallout
          targetRef={choicesRef}
          message="แตะคำตอบที่คิดว่าใช่ตรงนี้ แต่ละปุ่มคือเนื้อความของแต่ละบท"
          cta="ถัดไป"
          onNext={() => setTutorialStep(2)}
        />
      )}
      {tutorialStep === 2 && (
        <TutorialCallout
          targetRef={timerRef}
          message={`ตอบให้ทันก่อนแถบนี้หมด ตอบถูกต่อกัน ${thaiNum(STREAK_GOAL)} ครั้งเพื่อรับตุ๊กตา ตอบผิดหรือหมดเวลาจะต่อใหม่ตั้งแต่ ๑`}
          cta="เริ่มเล่นจริง"
          onNext={finishTutorial}
        />
      )}
    </div>
  );
}

// --- Phase 4: win screen -------------------------------------------------------

function WinScreen({ playerPhoto, onRestart }: { playerPhoto: string | null; onRestart: () => void }) {
  const confettiRef = useRef<HTMLDivElement>(null);
  const [plushieErrored, setPlushieErrored] = useState(false);

  useEffect(() => {
    const layer = confettiRef.current;
    if (!layer || reducedMotion()) return;
    const colors = ["#a9792e", "#c99a3f", "#7c2430", "#1f5c4a"];
    for (let i = 0; i < 36; i++) {
      const span = document.createElement("span");
      span.style.position = "absolute";
      span.style.top = "-12px";
      span.style.left = Math.random() * 100 + "%";
      span.style.width = "8px";
      span.style.height = "14px";
      span.style.borderRadius = "2px";
      span.style.background = colors[i % colors.length];
      span.style.animation = `plushie-fall ${1.8 + Math.random() * 1.2}s linear ${Math.random() * 0.4}s forwards`;
      layer.appendChild(span);
    }
    return () => {
      layer.innerHTML = "";
    };
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--kc-bg)] px-5 py-8 text-[var(--kc-ink)]">
      <style>{`@keyframes plushie-fall { to { transform: translateY(110vh) rotate(540deg); opacity: 0.1; } }`}</style>
      <div ref={confettiRef} className="pointer-events-none absolute inset-0 z-0 overflow-hidden" />
      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] p-6 text-center shadow-2xl">
        <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">ตอบถูกต่อเนื่องครบ {thaiNum(STREAK_GOAL)} ข้อ</p>
        <h2 className={`${display.className} mt-1.5 text-2xl font-semibold`}>ยินดีด้วย! คุณได้รับตุ๊กตา 🎉</h2>

        <div className="mt-4 flex items-center justify-center gap-3">
          <div className="relative h-28 w-28 overflow-hidden rounded-full border-2 border-[var(--kc-gold)]">
            {playerPhoto ? (
              <img src={playerPhoto} alt="รูปของคุณ" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[var(--kc-surface-2)] text-3xl">🧑</div>
            )}
          </div>
          <span className="text-3xl">🤝</span>
          <div className="relative h-28 w-28 overflow-hidden rounded-2xl border-2 border-[var(--kc-gold)] bg-[var(--kc-surface-2)]">
            {plushieErrored ? (
              <AssetPlaceholder label="[ตุ๊กตา]" emoji="🧸" />
            ) : (
              <Image
                src={PLUSHIE_SRC}
                alt="ตุ๊กตารางวัล"
                fill
                sizes="112px"
                style={{ objectFit: "contain" }}
                onError={() => setPlushieErrored(true)}
              />
            )}
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--kc-ink-soft)]">
          คุณตอบคำถามเกี่ยวกับบทพากย์เอราวัณถูกต่อกัน {thaiNum(STREAK_GOAL)} ข้อทันเวลา รับตุ๊กตาตัวนี้ไปได้เลย!
        </p>

        <button
          type="button"
          onClick={onRestart}
          className="mt-5 w-full rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]"
        >
          เล่นอีกครั้ง
        </button>
      </div>
    </div>
  );
}

// --- Top-level page -----------------------------------------------------------

type Phase = "intro" | "capture" | "playing" | "win";

export default function PlushieQuizPage() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [playerPhoto, setPlayerPhoto] = useState<string | null>(null);
  const [tutorialDone, setTutorialDone] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(TUTORIAL_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  // Bumping this remounts QuizScene with a fresh question queue/streak on replay.
  const [round, setRound] = useState(0);

  return (
    <div className={`${ui.className} kc-root`}>
      {phase === "intro" && <IntroCarousel onDone={() => setPhase("capture")} />}
      {phase === "capture" && (
        <PhotoBooth
          onDone={(photo) => {
            setPlayerPhoto(photo);
            setPhase("playing");
          }}
        />
      )}
      {phase === "playing" && (
        <QuizScene
          key={round}
          playerPhoto={playerPhoto}
          startTutorial={!tutorialDone}
          onWin={() => setPhase("win")}
          onTutorialDone={() => setTutorialDone(true)}
        />
      )}
      {phase === "win" && (
        <WinScreen
          playerPhoto={playerPhoto}
          onRestart={() => {
            setRound((r) => r + 1);
            setPhase("playing");
          }}
        />
      )}

      {phase === "playing" && (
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
          className="fixed bottom-2 right-2 z-20 px-1.5 py-1 text-[0.65rem] text-white/50 underline"
        >
          รีเซ็ตคำแนะนำ
        </button>
      )}
    </div>
  );
}
