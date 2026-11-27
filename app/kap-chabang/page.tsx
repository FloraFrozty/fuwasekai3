"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Mitr, Taviraj } from "next/font/google";
import { animate } from "animejs";
import Image from "next/image";
import "./theme.css";
import { POEM, CAPTIONS, TOTAL, thaiNum, shuffle, reducedMotion, type Line, type Stanza } from "../lib/erawan-poem";

const display = Taviraj({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });
const ui = Mitr({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });

const TUTORIAL_STORAGE_KEY = "kc-tutorial-done-v1";
// Every localStorage key this game writes, for the "reset saved progress" button below.
const GAME_STORAGE_KEYS = [TUTORIAL_STORAGE_KEY];
const MAX_HEARTS = 5;
// Reaction stickers for right/wrong picks (public/asset/true, public/asset/false). The "home" folder is unused for now.
const WRONG_STICKERS = ["/asset/false/IMG_7263.PNG", "/asset/false/IMG_7283.PNG"];
const RIGHT_STICKERS = ["/asset/true/IMG_7257.PNG", "/asset/true/IMG_7261.PNG"];

/* ============================================================================
 * SCAFFOLDING (disabled) — kept here, inert, for future recall.
 *
 * The game used to teach by rhyme (กาพย์ฉบัง ๑๖ sound rules): a streak counter
 * faded out green/maroon connector lines + a bold, blinking rhyme-word highlight
 * once the player got SCAFFOLD_STREAK_THRESHOLD placements right in a row, and
 * every miss brought the scaffolding back. This whole mechanic — including the
 * green "rhyme socket" circle on the pending-stanza block — was removed in favor
 * of the meaning-matching popup (see MatchPopup below). Nothing in this block
 * is referenced by the live component tree.
 *
 * const SCAFFOLD_STREAK_THRESHOLD = 3;
 *
 * // Rigid, circuit-style connector: a single 90-degree jog between two points.
 * function orthoPath(x1: number, y1: number, x2: number, y2: number) {
 *   if (Math.abs(y1 - y2) < 2) {
 *     const mid = Math.max(y1, y2) + 10;
 *     return `M ${x1} ${y1} L ${x1} ${mid} L ${x2} ${mid} L ${x2} ${y2}`;
 *   }
 *   const midY = (y1 + y2) / 2;
 *   return `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
 * }
 *
 * type ConnPath = { key: string; kind: "intra" | "inter"; d: string };
 *
 * function useRhymeConnectors(
 *   containerRef: RefObject<HTMLElement | null>,
 *   solved: number,
 *   pendingRef?: RefObject<HTMLElement | null>,
 *   scrollSourceRef?: RefObject<HTMLElement | null>
 * ) {
 *   // ... measured <mark data-stanza> positions and derived SVG paths between
 *   // intra-stanza (line0<->line1) and inter-stanza (line2 -> next line0) rhymes.
 * }
 *
 * function Connectors({ paths, size }: { paths: ConnPath[]; size: { w: number; h: number } }) {
 *   // ... rendered the <svg> of dashed/solid paths above, colored jade/maroon.
 * }
 *
 * function Dot() {
 *   return (
 *     <span
 *       aria-hidden="true"
 *       className="h-2 w-2 shrink-0 rounded-full bg-[var(--kc-surface-2)] ring-1 ring-inset ring-[var(--kc-ink-soft)]/35"
 *     />
 *   );
 * }
 *
 * function RhymeDiagram() {
 *   // ... a static legend SVG shown in the intro modal, previewing the 6/4/6
 *   // dot-and-line rhyme pattern before the player's first real stanza.
 * }
 *
 * // The dashed-gold 6/4/6 dot-grid "shape" placeholder for the stanza not yet
 * // placed, whose last dot of the first row was a green "rhyme socket" circle.
 * function PendingStanzaBlock({
 *   blockRef,
 *   targetRef,
 *   onActivate,
 * }: {
 *   blockRef: RefObject<HTMLDivElement | null>;
 *   targetRef: RefObject<HTMLSpanElement | null>;
 *   onActivate: () => void;
 * }) {
 *   // ... clickable dashed block; tapping it (after selecting a card) used to
 *   // trigger the old attemptPlace() directly. Replaced by MatchPopup, which
 *   // opens as soon as a card is chosen, with no separate "drop" tap needed.
 * }
 *
 * // Old Phrase: colored the rhyme word jade (line 0/1 "start") or maroon
 * // (line 2 "end"), bolded it, and appended a "-{cls}" sound-class superscript,
 * // unless `plain` was true (once scaffolding faded out).
 * // function Phrase({ stanza, line, stanzaIndex, indent, full, small, plain }) { ... }
 *
 * // Old ChoiceCard: toggled a persistent `selected` ring/checkmark on the card
 * // instead of opening the popup immediately, and only turned off its rhyme
 * // color-coding once `showScaffold` was false.
 * // function ChoiceCard({ option, selected, showScaffold, onToggle, registerRef }) { ... }
 *
 * // Old attemptPlace: compared chosen.cls[0] === required.cls[2] (sound class
 * // of the candidate's first syllable vs. the required stanza's last syllable)
 * // instead of checking matched meaning-tag count from the popup.
 *
 * // Pulse-glow effect: blinked the active stanza's last rhyme word's opacity
 * // between 1 and 0.55 forever while phase === "playing".
 * // useEffect(() => {
 * //   if (phase !== "playing" || reducedMotion()) return;
 * //   const mark = scrollRef.current?.querySelector('li:last-child mark[data-line="2"]');
 * //   if (!mark) return;
 * //   const glow = animate(mark, { opacity: [1, 0.55], duration: 900, loop: true, alternate: true, ease: "inOutSine" });
 * //   return () => glow.revert();
 * // }, [phase, solvedCount]);
 * ============================================================================ */

// A small keyword-level tag: `text` is a literal substring of either the clue
// caption or one specific stanza `line`, made individually tappable in the
// MatchPopup so the player can mark it as "this means the same thing".
type Tag = { id: string; text: string; line?: Line };
const FALLBACK_TAGS: [Tag, Tag] = [{ id: "none-a", text: "" }, { id: "none-b", text: "" }];

// The two key concepts a round's clue caption carries, each as a tappable
// span inside CAPTIONS[target]. The correct stanza's own tags (in MATCH_TAGS
// below) share both ids; each decoy's tags share only one of the two ids
// (the other is a deliberately-unmatched "-wrong" id), so a decoy can at best
// register a partial match even if the player taps every span inside it.
const CLUE_TAGS: Record<number, [Tag, Tag]> = {
  1: [{ id: "t1-power", text: "ฤทธิ์" }, { id: "t1-color", text: "ผิวเผือกผ่องดั่งสังข์" }],
  2: [{ id: "t2-heads", text: "สามสิบสามเศียร" }, { id: "t2-tusks", text: "งาเจ็ดงา" }],
  3: [{ id: "t3-pools", text: "สระบัวเจ็ดสระ" }, { id: "t3-clusters", text: "กอบัวผุดขึ้นเจ็ดกอ" }],
  4: [{ id: "t4-flowers", text: "ดอกบัวเจ็ดดอก" }, { id: "t4-petals", text: "แบ่งกลีบได้เจ็ดกลีบ" }],
  5: [{ id: "t5-deities", text: "มีเทพธิดาสถิตอยู่เจ็ดองค์" }, { id: "t5-beauty", text: "งามแน่งน้อย" }],
  6: [{ id: "t6-retinue", text: "มีบริวารอีกเจ็ดองค์" }, { id: "t6-illusion", text: "เนรมิตขึ้นด้วยมายา" }],
  7: [{ id: "t7-dance", text: "ร่ายรำส่ายชำเลือง" }, { id: "t7-apsara", text: "ดุจนางอัปสรรำฟ้อน" }],
  8: [{ id: "t8-mansion", text: "มีวิมานแก้วงามเลิศ" }, { id: "t8-indra", text: "ดุจวิมานไพชยนต์ของพระอินทร์" }],
};

// Per-target tags for the correct stanza and each of its two decoys. A decoy
// always carries exactly one tag whose id is a real clue concept (so it looks
// like a genuine match up close) and one "-wrong" id standing in for the
// *other* concept — the decoy mentions something in that spot, just not the
// thing the clue actually means, so it can never reach a full match.
const MATCH_TAGS: Record<number, { correct: [Tag, Tag]; decoys: [Tag, Tag][] }> = {
  1: {
    correct: [{ id: "t1-power", text: "ฤทธิแรงแข็งขัน", line: 0 }, { id: "t1-color", text: "เผือกผ่องผิวพรรณ", line: 1 }],
    decoys: [
      [{ id: "t1-power", text: "ฤทธิ์มหันต์", line: 0 }, { id: "t1-color-wrong", text: "ผิวดำคล้ำครัน", line: 1 }],
      [{ id: "t1-color", text: "ช้างเผือก", line: 0 }, { id: "t1-power-wrong", text: "ไม่มีฤทธิ์ดัง", line: 1 }],
    ],
  },
  2: {
    correct: [{ id: "t2-heads", text: "สามสิบสามเศียร", line: 0 }, { id: "t2-tusks", text: "เจ็ดงา", line: 1 }],
    decoys: [
      [{ id: "t2-heads", text: "สามสิบสามเศียร", line: 0 }, { id: "t2-tusks-wrong", text: "คำรามดังเสียง", line: 1 }],
      [{ id: "t2-tusks", text: "งาเจ็ดงา", line: 1 }, { id: "t2-heads-wrong", text: "เพียงเศียรเดียวโต", line: 0 }],
    ],
  },
  3: {
    correct: [{ id: "t3-pools", text: "เจ็ดโบกขรณี", line: 0 }, { id: "t3-clusters", text: "เจ็ดกออุบลบันดาล", line: 2 }],
    decoys: [
      [{ id: "t3-pools", text: "สระเจ็ดบ่อ", line: 0 }, { id: "t3-clusters-wrong", text: "ปลาแหวกว่ายรอ", line: 1 }],
      [{ id: "t3-clusters", text: "กอบัวเจ็ดกอ", line: 1 }, { id: "t3-pools-wrong", text: "เนินเจ็ดด้าน", line: 0 }],
    ],
  },
  4: {
    correct: [{ id: "t4-flowers", text: "เจ็ดดอกดวงมาลย์", line: 0 }, { id: "t4-petals", text: "มีกลีบได้เจ็ดกลีบผกา", line: 2 }],
    decoys: [
      [{ id: "t4-flowers", text: "เจ็ดดอกบาน", line: 0 }, { id: "t4-petals-wrong", text: "ผึ้งภู่บินผ่าน", line: 1 }],
      [{ id: "t4-petals", text: "กลีบแบ่งเจ็ดกลีบมา", line: 1 }, { id: "t4-flowers-wrong", text: "มีใบงามตา", line: 0 }],
    ],
  },
  5: {
    correct: [{ id: "t5-deities", text: "มีเทพธิดา", line: 0 }, { id: "t5-beauty", text: "แน่งน้อยลำเพานงพาล", line: 2 }],
    decoys: [
      [{ id: "t5-deities", text: "มีเทพธิดา", line: 0 }, { id: "t5-beauty-wrong", text: "แต่ดุร้ายกล้า", line: 1 }],
      [{ id: "t5-beauty", text: "งามแน่งน้อยคล้าย", line: 1 }, { id: "t5-deities-wrong", text: "แบ่งซ้อนเรียงราย", line: 0 }],
    ],
  },
  6: {
    correct: [{ id: "t6-retinue", text: "อีกเจ็ดเยาวมาลย์", line: 1 }, { id: "t6-illusion", text: "ล้วนรูปนิรมิตมารยา", line: 2 }],
    decoys: [
      [{ id: "t6-retinue", text: "มีบริวารนับ", line: 0 }, { id: "t6-illusion-wrong", text: "ไม่มีมายา", line: 2 }],
      [{ id: "t6-illusion", text: "ด้วยมายาเวทวิทยา", line: 2 }, { id: "t6-retinue-wrong", text: "ยามหนึ่งยืนเฝ้าประตู", line: 0 }],
    ],
  },
  7: {
    correct: [{ id: "t7-dance", text: "จับระบำรำร่ายส่ายหา", line: 0 }, { id: "t7-apsara", text: "ทำทีดังเทพอัปสร", line: 2 }],
    decoys: [
      [{ id: "t7-dance", text: "จับระบำรำร่ายกรีด", line: 0 }, { id: "t7-apsara-wrong", text: "ทำทีดังนกยูงรำแพน", line: 2 }],
      [{ id: "t7-apsara", text: "ทำทีดังเทพอัปสร", line: 2 }, { id: "t7-dance-wrong", text: "เหล่านางขับร้องเพลงขาน", line: 0 }],
    ],
  },
  8: {
    correct: [{ id: "t8-mansion", text: "มีวิมานแก้วงามบวร", line: 0 }, { id: "t8-indra", text: "ดังเวไชยันต์อมรินทร์", line: 2 }],
    decoys: [
      [{ id: "t8-mansion", text: "มีวิมานทอง", line: 0 }, { id: "t8-indra-wrong", text: "ดังปราสาทพญานาคา", line: 2 }],
      [{ id: "t8-indra", text: "ดังเวไชยันต์อมรินทร์", line: 2 }, { id: "t8-mansion-wrong", text: "เหนือเกศมีมงกุฎเพชร", line: 0 }],
    ],
  },
};

// Decoy stanzas, keyed by the target stanza index (1..TOTAL-1) they stand in for.
// Each one is freshly written (not from the real poem). Unlike the old sound-alike
// decoys, these are now meaning-alike: each one borrows ONE of the clue's two key
// concepts outright, but swaps the other for something unrelated — so a player who
// only half-reads the clue can be fooled, while someone who checks both concepts
// in the MatchPopup (see MATCH_TAGS above) will find the mismatch.
// `hi`/`cls` are vestigial (left over from the retired rhyme mechanic) and unused.
const DECOYS: Record<number, [Stanza, Stanza]> = {
  1: [
    { lines: ["ช้างป่าดุร้ายฤทธิ์มหันต์", "ผิวดำคล้ำครัน", "ลากซุงทุกวันไม่หยุดพัก"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
    { lines: ["ช้างเผือกเลี้ยงไว้ในวัง", "ไม่มีฤทธิ์ดัง", "เดินเล่นสวนหลวงทุกเวลา"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
  ],
  2: [
    { lines: ["ยักษ์มีสามสิบสามเศียร", "คำรามดังเสียง", "สะเทือนทั่วท้องป่าไพร"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
    { lines: ["ช้างมีเพียงเศียรเดียวโต", "งาเจ็ดงาโผล่", "เปล่งประกายดั่งเพชรตา"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
  ],
  3: [
    { lines: ["งาหนึ่งมีสระเจ็ดบ่อ", "ปลาแหวกว่ายรอ", "เล่นน้ำสำราญทุกเวลา"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
    { lines: ["งาหนึ่งมีเนินเจ็ดด้าน", "กอบัวเจ็ดกอขาน", "ผลิดอกงามพร้อมทุกกอ"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
  ],
  4: [
    { lines: ["กอหนึ่งผลิเจ็ดดอกบาน", "ผึ้งภู่บินผ่าน", "ดอมดมเกสรทุกเวลา"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
    { lines: ["กอหนึ่งมีใบงามตา", "กลีบแบ่งเจ็ดกลีบมา", "ซ้อนกันเรียงงามวิจิตร"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
  ],
  5: [
    { lines: ["กลีบหนึ่งมีเทพธิดา", "แต่ดุร้ายกล้า", "ถือกระบี่เฝ้ายามราตรี"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
    { lines: ["กลีบหนึ่งแบ่งซ้อนเรียงราย", "งามแน่งน้อยคล้าย", "ดอกไม้บานในสวนสวรรค์"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
  ],
  6: [
    { lines: ["นางหนึ่งมีบริวารนับ", "อีกเจ็ดคนรับ", "เป็นมนุษย์แท้ไม่มีมายา"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
    { lines: ["ยามหนึ่งยืนเฝ้าประตู", "นิรมิตขึ้นดู", "ด้วยมายาเวทวิทยา"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
  ],
  7: [
    { lines: ["จับระบำรำร่ายกรีด", "ชำเลืองงามสนิท", "ทำทีดังนกยูงรำแพน"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
    { lines: ["เหล่านางขับร้องเพลงขาน", "เสียงใสเจื้อยหวาน", "ทำทีดังเทพอัปสร"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
  ],
  8: [
    { lines: ["เหนือเศียรมีวิมานทอง", "ผ่องอร่ามครอง", "ดังปราสาทพญานาคา"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
    { lines: ["เหนือเกศมีมงกุฎเพชร", "ส่องแสงประเสริฐ", "ดังเวไชยันต์อมรินทร์"], hi: ["-", "-", "-"], cls: ["-", "-", "-"] },
  ],
};

type ChoiceOption = { id: string; stanza: Stanza; correct: boolean; tags: Tag[] };

// The correct next stanza plus its 2 meaning-alike decoys, shuffled into a fresh
// set of cards for this round, each carrying the match tags a MatchPopup round
// will check against the round's clue tags.
function buildChoiceOptions(target: number): ChoiceOption[] {
  const decoys = DECOYS[target] ?? [];
  const match = MATCH_TAGS[target];
  return shuffle([
    { id: "correct", stanza: POEM[target], correct: true, tags: match?.correct ?? [] },
    ...decoys.map((stanza, i) => ({ id: `decoy-${i}`, stanza, correct: false, tags: match?.decoys[i] ?? [] })),
  ]);
}

// One วรรค (6, 4 or 6 syllables), rendered plain — no rhyme color-coding, no
// bold rhyme word, no sound-class label. See the SCAFFOLDING block above for
// the retired version that had all three.
function Phrase({
  stanza,
  line,
  indent,
  full,
  small,
}: {
  stanza: Stanza;
  line: Line;
  indent?: boolean;
  full?: boolean;
  small?: boolean;
}) {
  return (
    <p
      style={full ? { gridColumn: "1 / -1" } : undefined}
      className={
        `${display.className} whitespace-nowrap leading-[1.7] text-[var(--kc-ink)] ` +
        (small ? "text-[0.92rem]" : "text-[1.05rem]") +
        (indent ? (small ? " pl-6" : " pl-8") : "")
      }
    >
      {stanza.lines[line]}
    </p>
  );
}

type Status = { text: string; kind: "ok" | "bad" | "" };
type Phase = "intro" | "playing" | "win" | "gameover";

// The guided walkthrough, tap by tap: pick the right card, then tag each of the
// clue's two key concepts on the clue side and the matching side in turn, then
// confirm. Confirm stays disabled and the "pick a different stanza" escape hatch
// stays hidden until every tag has been found, so the walkthrough can't be
// short-circuited or abandoned halfway — the player always ends up at "confirm"
// with a guaranteed full match underneath it.
type TutorialStep = "select" | "tagClueA" | "tagAnswerA" | "tagClueB" | "tagAnswerB" | "confirm" | "done";

function isTutorialGuiding(step: TutorialStep | null) {
  return step !== null && step !== "done";
}

function ChoiceCard({
  option,
  onChoose,
  registerRef,
}: {
  option: ChoiceOption;
  onChoose: () => void;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
}) {
  const st = option.stanza;
  return (
    <div
      ref={(el) => registerRef(option.id, el)}
      role="button"
      tabIndex={0}
      aria-label="แตะเพื่อเลือกบทนี้เป็นคำตอบ แล้วเทียบความหมายในหน้าต่างที่เปิดขึ้น"
      onClick={(e) => {
        animate(e.currentTarget, {
          scale: reducedMotion() ? 1 : [1, 0.96, 1.015, 1],
          duration: 320,
          ease: "outBack",
        });
        onChoose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onChoose();
        }
      }}
      className="relative cursor-pointer select-none rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface)] p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[var(--kc-gold)] hover:shadow-md"
    >
      <div className="grid gap-x-4 gap-y-0.5" style={{ gridTemplateColumns: "max-content 1fr" }}>
        <Phrase stanza={st} line={0} indent small />
        <Phrase stanza={st} line={1} small />
        <Phrase stanza={st} line={2} full small />
      </div>
    </div>
  );
}

// Step 2 of answering: a popup comparing the clue caption against the stanza the
// player picked in step 1. Tapping a tagged word on either side toggles it
// selected; "ยืนยันคำตอบ" then checks how many of the clue's key concepts got a
// match on both sides at once. A decoy can borrow one of the two concepts for
// real, but never both — so only the actually-correct stanza can reach a full
// match no matter how the player selects.
//
// Selected words use a solid maroon background with cream text (the same
// high-contrast pairing as the app's primary buttons) instead of the old
// gold-on-gold tint, which was hard to read against the surrounding text.
function MatchPopup({
  option,
  clueTags,
  captionText,
  confirmRef,
  registerTagRef,
  onTagToggled,
  confirmDisabled,
  hideCancel,
  allowedTagKey,
  locked,
  onCancel,
  onConfirm,
}: {
  option: ChoiceOption;
  clueTags: [Tag, Tag];
  captionText: string;
  confirmRef: RefObject<HTMLButtonElement | null>;
  registerTagRef: (key: string, el: HTMLElement | null) => void;
  onTagToggled: (side: "clue" | "answer", id: string, selected: boolean) => void;
  confirmDisabled?: boolean;
  hideCancel?: boolean;
  // While the walkthrough is running, only the one tag it's currently waiting on
  // (`${side}-${id}`) responds to taps - every other tag is inert - so a stray
  // tap can never desync guided progress from what's actually selected. Once
  // both pairs are found and `locked` is true (the "confirm" step), every tag
  // is inert, so the guaranteed full match can't be undone before confirming.
  allowedTagKey?: string | null;
  locked?: boolean;
  onCancel: () => void;
  onConfirm: (matched: number, total: number) => void;
}) {
  const [clueSelected, setClueSelected] = useState<Set<string>>(new Set());
  const [answerSelected, setAnswerSelected] = useState<Set<string>>(new Set());

  const toggle = (which: "clue" | "answer", id: string) => {
    const selected = which === "clue" ? clueSelected : answerSelected;
    const setFn = which === "clue" ? setClueSelected : setAnswerSelected;
    const nowSelected = !selected.has(id);
    const next = new Set(selected);
    if (nowSelected) next.add(id);
    else next.delete(id);
    setFn(next);
    // Called after the state update above, not from inside its updater, so this
    // parent-driven setTutorialStep() doesn't fire mid-render of MatchPopup.
    onTagToggled(which, id, nowSelected);
  };

  // Splits `text` around each tag whose literal substring is found in it, in
  // left-to-right order, and wraps each found tag in a tappable <mark> (also
  // registered by `${side}-${id}` so the tutorial's Spotlight can ring it).
  // Tags with no match in this particular string (e.g. a stanza-side tag
  // whose `line` doesn't match the line being rendered) are simply skipped.
  const renderWithTags = (text: string, tags: Tag[], selected: Set<string>, side: "clue" | "answer") => {
    const found = tags
      .map((t) => ({ tag: t, idx: text.indexOf(t.text) }))
      .filter((f) => f.idx >= 0 && f.tag.text.length > 0)
      .sort((a, b) => a.idx - b.idx);

    const nodes: ReactNode[] = [];
    let cursor = 0;
    found.forEach((f) => {
      if (f.idx > cursor) nodes.push(<span key={`plain-${side}-${f.tag.id}`}>{text.slice(cursor, f.idx)}</span>);
      const isSel = selected.has(f.tag.id);
      const key = `${side}-${f.tag.id}`;
      const interactive = !locked && (allowedTagKey == null || allowedTagKey === key);
      nodes.push(
        <mark
          key={f.tag.id}
          ref={(el) => registerTagRef(key, el)}
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          onClick={interactive ? () => toggle(side, f.tag.id) : undefined}
          onKeyDown={
            interactive
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle(side, f.tag.id);
                  }
                }
              : undefined
          }
          className={
            "rounded px-1 font-semibold transition-colors " +
            (interactive ? "cursor-pointer " : "cursor-default ") +
            (isSel
              ? "bg-[var(--kc-maroon)] text-[#fdf4e1] ring-2 ring-[var(--kc-gold-bright)]"
              : "bg-[color-mix(in_srgb,var(--kc-gold)_22%,transparent)] text-[var(--kc-ink)] " +
                (interactive ? "hover:bg-[color-mix(in_srgb,var(--kc-gold)_38%,transparent)]" : "opacity-60"))
          }
        >
          {f.tag.text}
        </mark>
      );
      cursor = f.idx + f.tag.text.length;
    });
    if (cursor < text.length) nodes.push(<span key={`plain-end-${side}`}>{text.slice(cursor)}</span>);
    return nodes;
  };

  const handleConfirm = () => {
    if (confirmDisabled) return;
    let matched = 0;
    clueTags.forEach((t) => {
      if (clueSelected.has(t.id) && answerSelected.has(t.id)) matched += 1;
    });
    onConfirm(matched, clueTags.length);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={hideCancel ? undefined : onCancel}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] p-5 shadow-2xl"
      >
        <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">เทียบความหมาย</p>
        <h3 className={`${display.className} mt-1 text-lg font-semibold`}>
          แตะคำในเนื้อเรื่อง แล้วแตะคำในบทที่เลือก ที่มีความหมายตรงกัน (เลือกได้หลายคำ)
        </h3>

        <div className="mt-3 rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface-2)]/30 p-3">
          <p className={`${ui.className} text-[0.68rem] uppercase tracking-wide text-[var(--kc-ink-soft)]`}>
            เนื้อเรื่องบทถัดไป
          </p>
          <p className={`${display.className} mt-1 text-[1.02rem] leading-relaxed`}>
            {renderWithTags(captionText, clueTags, clueSelected, "clue")}
          </p>
        </div>

        <div className="mt-3 rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface-2)]/30 p-3">
          <p className={`${ui.className} text-[0.68rem] uppercase tracking-wide text-[var(--kc-ink-soft)]`}>
            บทที่คุณเลือก
          </p>
          <div className="mt-1 flex flex-col gap-0.5">
            {([0, 1, 2] as Line[]).map((line) => (
              <p key={line} className={`${display.className} text-[1.02rem] leading-relaxed`}>
                {renderWithTags(
                  option.stanza.lines[line],
                  option.tags.filter((t) => t.line === line),
                  answerSelected,
                  "answer"
                )}
              </p>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          {!hideCancel && (
            <button type="button" onClick={onCancel} className="px-3 py-2 text-sm text-[var(--kc-ink-soft)] underline">
              เลือกบทอื่น
            </button>
          )}
          <button
            ref={confirmRef}
            type="button"
            disabled={confirmDisabled}
            onClick={handleConfirm}
            className={
              "rounded-lg border border-[var(--kc-gold)] px-4 py-2 text-sm font-semibold text-[#fdf4e1] " +
              (confirmDisabled
                ? "cursor-not-allowed bg-[var(--kc-maroon)]/45 opacity-50"
                : "bg-[var(--kc-maroon)] hover:bg-[var(--kc-maroon-strong)]")
            }
          >
            ยืนยันคำตอบ
          </button>
        </div>
      </div>
    </div>
  );
}

function PoemCanvas({ solved, phase, status }: { solved: number; phase: Phase; status: Status }) {
  const lastIndex = solved - 1;
  const stanzaRef = useRef<HTMLDivElement>(null);

  // Slow reveal for the newly-placed stanza. Only the most-recent stanza is ever
  // rendered, so there's nothing behind it to scroll back to — the "can't scroll
  // back" requirement is satisfied by there simply being no history to scroll
  // through, while this animation still gives each new placement a slow,
  // one-directional entrance instead of popping in instantly.
  useEffect(() => {
    if (!stanzaRef.current || reducedMotion()) return;
    const a = animate(stanzaRef.current, {
      translateY: [-18, 0],
      opacity: [0, 1],
      duration: 1100,
      ease: "outQuad",
    });
    return () => {
      a.revert();
    };
  }, [solved]);

  return (
    <div>
      <div
        ref={stanzaRef}
        className="grid gap-x-5 gap-y-1 overflow-x-auto"
        style={{ gridTemplateColumns: "max-content 1fr" }}
      >
        {lastIndex >= 0 && (
          <>
            <span
              className={`${ui.className} block text-[0.68rem] tracking-wide text-[var(--kc-ink-soft)]`}
              style={{ gridColumn: "1 / -1" }}
            >
              ๏ บทที่ {thaiNum(lastIndex + 1)}
            </span>
            <Phrase stanza={POEM[lastIndex]} line={0} indent />
            <Phrase stanza={POEM[lastIndex]} line={1} />
            <Phrase stanza={POEM[lastIndex]} line={2} full />
          </>
        )}
      </div>

      {phase === "playing" && solved < TOTAL && (
        <div className="mt-3 text-center">
          <p className="text-[0.88rem] text-[var(--kc-ink-soft)]">
            เนื้อเรื่องบทถัดไป:{" "}
            <span className={`${display.className} font-medium text-[var(--kc-ink)]`}>{CAPTIONS[solved]}</span>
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
            {status.text || " "}
          </p>
        </div>
      )}
    </div>
  );
}

// One comic-panel image per stanza, from /public/erawan/<n>.png.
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

/* ============================================================================
 * SKIPPED (disabled) — kept here, inert, for future recall.
 *
 * The game used to show a "story so far" recap modal (all nine comic panels,
 * browsable, with the caption matching the current panel highlighted) right
 * after the intro, before the interactive walkthrough ever started. That
 * extra stop was removed — restart() now goes straight from the intro into
 * the tutorial (or straight into play, for a returning player) — but the
 * carousel itself is kept here in case it's wanted again later.
 *
 * function StoryOverviewCarousel() {
 *   const [active, setActive] = useState(0);
 *   return (
 *     <div>
 *       <ComicFrame index={active} key={active} />
 *       <p className={`${display.className} mt-3 text-left text-sm leading-relaxed`}>
 *         {CAPTIONS.map((caption, i) => (
 *           <span key={i} className={i === active ? "font-semibold text-[var(--kc-maroon)]" : "text-[var(--kc-ink-soft)] opacity-50"}>
 *             {caption}
 *             {i < CAPTIONS.length - 1 ? " " : ""}
 *           </span>
 *         ))}
 *       </p>
 *       <div className="mt-3 flex items-center justify-between gap-2">
 *         <button type="button" onClick={() => setActive((a) => Math.max(0, a - 1))} disabled={active === 0} aria-label="ภาพก่อนหน้า" className="rounded-full border border-[var(--kc-surface-2)] px-2.5 py-1 text-sm text-[var(--kc-ink-soft)] disabled:opacity-30">‹</button>
 *         <div className="flex flex-wrap items-center justify-center gap-1.5">
 *           {Array.from({ length: TOTAL }).map((_, i) => (
 *             <button key={i} type="button" onClick={() => setActive(i)} aria-label={`ไปที่บทที่ ${thaiNum(i + 1)}`} className={"h-2 w-2 rounded-full transition-colors " + (i === active ? "bg-[var(--kc-maroon)]" : "bg-[var(--kc-surface-2)]")} />
 *           ))}
 *         </div>
 *         <button type="button" onClick={() => setActive((a) => Math.min(TOTAL - 1, a + 1))} disabled={active === TOTAL - 1} aria-label="ภาพถัดไป" className="rounded-full border border-[var(--kc-surface-2)] px-2.5 py-1 text-sm text-[var(--kc-ink-soft)] disabled:opacity-30">›</button>
 *       </div>
 *     </div>
 *   );
 * }
 *
 * // Recap modal JSX that used to sit between the intro and the tutorial:
 * // {recapOpen && (
 * //   <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5" onClick={closeRecap}>
 * //     <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] p-6 shadow-2xl">
 * //       <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">คำแนะนำ</p>
 * //       <h2 className={`${display.className} mt-1.5 text-2xl font-semibold`}>เรื่องย่อบทพากย์เอราวัณ</h2>
 * //       <p className="mt-2 text-left text-sm leading-relaxed text-[var(--kc-ink-soft)]">ไล่ดูภาพเพื่อทวนเนื้อเรื่องทั้งหมด ประโยคที่ตรงกับภาพจะไฮไลต์ไว้ให้</p>
 * //       <div className="mt-3"><StoryOverviewCarousel /></div>
 * //       <button type="button" onClick={closeRecap} className="mt-5 w-full rounded-lg border border-[var(--kc-gold)] bg-[var(--kc-maroon)] px-5 py-2.5 text-sm font-semibold text-[#fdf4e1] hover:bg-[var(--kc-maroon-strong)]">เข้าใจแล้ว ไปเล่นต่อ</button>
 * //     </div>
 * //   </div>
 * // )}
 * ============================================================================ */

// First-play walkthrough: dims the screen and rings whatever element the
// player should act on next, with a short instruction bubble beside it.
// pointer-events stay off so the real card/button underneath still gets the click.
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
    <div className="pointer-events-none fixed inset-0 z-[70]">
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
  const [status, setStatus] = useState<Status>({ text: "", kind: "" });
  const [helpOpen, setHelpOpen] = useState(false);
  const [popupOption, setPopupOption] = useState<ChoiceOption | null>(null);
  const [tutorialStep, setTutorialStep] = useState<TutorialStep | null>(null);
  // Lazy-read once per mount: whether this browser has already finished the walkthrough.
  const [tutorialDone] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(TUTORIAL_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });

  const heartsRef = useRef<HTMLDivElement>(null);
  const confettiRef = useRef<HTMLDivElement>(null);
  const reactionRef = useRef<HTMLDivElement>(null);
  const reactionTimeoutRef = useRef<number | null>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [reaction, setReaction] = useState<{ src: string; kind: "right" | "wrong" } | null>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  // Popup tag elements, keyed "clue-<id>" / "answer-<id>", so the tutorial's
  // Spotlight can ring the exact word it wants the player to tap next.
  const tagRefs = useRef<Map<string, HTMLElement>>(new Map());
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

  // The round's clue tags - the two key concepts the popup will ask the player
  // to match. Computed up front so the tutorial-progression callback below can
  // check tapped ids against it without re-deriving it itself.
  const clueTags = useMemo(() => CLUE_TAGS[solvedCount] ?? FALLBACK_TAGS, [solvedCount]);

  // No more story recap - restart() goes straight from the intro into the
  // walkthrough (first-timers) or straight into play (everyone else).
  const restart = useCallback(() => {
    setSolvedCount(1);
    setHearts(MAX_HEARTS);
    setStatus({ text: "", kind: "" });
    setPopupOption(null);
    setPhase("playing");
    setTutorialStep(tutorialDone ? null : "select");
  }, [tutorialDone]);

  // A fresh set of 3 candidate cards for the stanza currently being solved: the
  // correct one plus its 2 meaning-alike decoys.
  const choices = useMemo(
    () => (phase === "playing" && solvedCount < TOTAL ? buildChoiceOptions(solvedCount) : []),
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

  // Resolves a MatchPopup result: `matched` is how many of the clue's key concepts
  // got tagged on both the clue and the chosen stanza; `total` is always 2. A full
  // match (matched === total) places the stanza; anything less costs a heart
  // (outside the tutorial) and leaves the player to try again.
  const attemptPlace = useCallback((option: ChoiceOption, el: HTMLDivElement, matched: number, total: number) => {
    const target = solvedCountRef.current;
    const fullMatch = matched >= total;

    if (fullMatch) {
      animate(el, {
        scale: reducedMotion() ? 1 : [1, 1.06, 0.2],
        opacity: [1, 1, 0],
        duration: 460,
        ease: "outExpo",
      });
      setStatus({ text: "ถูกต้อง! ความหมายตรงกัน", kind: "ok" });
      // No reaction sticker while the walkthrough is still guiding them.
      if (!isTutorialGuiding(tutorialStepRef.current)) {
        triggerReaction("right");
      }
      window.setTimeout(() => {
        const next = target + 1;
        if (tutorialStepRef.current === "confirm") {
          // That was the guided practice placement - mark the walkthrough done (so it
          // never shows again) and show a brief "got it" banner, then carry straight on
          // into real play with the next stanza. No page reload: the player keeps the
          // run they're already on instead of losing it to a refresh.
          try {
            window.localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
          } catch {
            // ignore
          }
          setTutorialStep("done");
          window.setTimeout(() => {
            setTutorialStep(null);
            setSolvedCount(next);
            setStatus({ text: "", kind: "" });
            if (next >= TOTAL) setPhase("win");
          }, 1200);
          return;
        }
        setSolvedCount(next);
        setStatus({ text: "", kind: "" });
        if (next >= TOTAL) setPhase("win");
      }, 440);
    } else {
      animate(el, {
        translateX: reducedMotion() ? 0 : [0, -8, 8, -6, 6, 0],
        duration: 420,
        ease: "inOutSine",
      });

      setStatus({
        text:
          matched > 0
            ? "ใกล้เคียงแล้ว! มีบางคำตรงกัน แต่ยังไม่ครบทุกประเด็นของเรื่อง ลองหาคำที่ตรงกันอีกคำในบทนี้ หรือเลือกบทอื่นดูนะ"
            : "คำที่เลือกยังไม่มีความหมายตรงกันเลย ลองแตะคำอื่นในเนื้อเรื่องกับบทที่เลือก หรือเลือกบทอื่นดูนะ",
        kind: "bad",
      });
      // No heart cost (and no reaction sticker) while the walkthrough is guiding them -
      // though in practice the walkthrough never reaches here: confirm stays disabled
      // until both required tag pairs are selected, so its one confirm press always
      // lands a full match.
      if (!isTutorialGuiding(tutorialStepRef.current)) {
        triggerReaction("wrong");
        const next = Math.max(0, heartsValueRef.current - 1);
        setHearts(next);
        if (next <= 0) window.setTimeout(() => setPhase("gameover"), 480);
      }
    }
  }, [triggerReaction]);

  // Step 1: choosing a card opens the MatchPopup immediately (no separate "drop"
  // tap anymore). During the walkthrough, a wrong pick is simply ignored (the
  // spotlight stays on the correct card) so there's no way to wander off down
  // the wrong path; picking the correct one advances to tagging its first concept.
  const handleChooseCard = useCallback((option: ChoiceOption) => {
    // "done" means the guided walkthrough just finished and the brief "got it" banner
    // is showing while attemptPlace waits to carry on into the next stanza - block
    // further picks so a stray tap in that window can't double-advance the round.
    if (tutorialStepRef.current === "done") return;
    if (tutorialStepRef.current === "select" && !option.correct) return;
    setPopupOption(option);
    if (tutorialStepRef.current === "select" && option.correct) {
      setTutorialStep("tagClueA");
    }
  }, []);

  // Drives the walkthrough one tap at a time: each step only advances once the
  // specific concept id it's waiting for gets tapped on the specific side it's
  // waiting for. Tapping anything else (or de-selecting) is a no-op, so the
  // player can't skip ahead or wander off step order.
  const handleTagToggled = useCallback((side: "clue" | "answer", id: string, selected: boolean) => {
    if (!selected) return;
    const [a, b] = clueTags;
    switch (tutorialStepRef.current) {
      case "tagClueA":
        if (side === "clue" && id === a.id) setTutorialStep("tagAnswerA");
        break;
      case "tagAnswerA":
        if (side === "answer" && id === a.id) setTutorialStep("tagClueB");
        break;
      case "tagClueB":
        if (side === "clue" && id === b.id) setTutorialStep("tagAnswerB");
        break;
      case "tagAnswerB":
        if (side === "answer" && id === b.id) setTutorialStep("confirm");
        break;
      default:
        break;
    }
  }, [clueTags]);

  const registerTagRef = useCallback((key: string, el: HTMLElement | null) => {
    if (el) tagRefs.current.set(key, el);
    else tagRefs.current.delete(key);
  }, []);

  // Step 2: the popup reports how many concepts matched; resolve it the same way
  // the old rhyme check used to, via attemptPlace.
  const handlePopupConfirm = useCallback((matched: number, total: number) => {
    setPopupOption((current) => {
      if (current) {
        const el = cardRefs.current.get(current.id);
        if (el) attemptPlace(current, el, matched, total);
      }
      return null;
    });
  }, [attemptPlace]);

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

        <main className="mt-6 flex flex-col gap-6">
          <section className="rounded-2xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface)] p-4 shadow-sm">
            <PoemCanvas solved={solvedCount} phase={phase} status={status} />
          </section>

          {phase === "playing" && (
            <section aria-label="เลือกบทต่อไป" className="flex flex-col gap-2.5">
              <p className="text-sm text-[var(--kc-ink-soft)]">
                แตะเลือกบทที่คิดว่าเนื้อเรื่องต่อเนื่องกับตอนก่อนหน้า แล้วเทียบคำที่มีความหมายตรงกันในหน้าต่างที่เปิดขึ้น
              </p>
              <div className="flex flex-col gap-3">
                {choices.map((option) => (
                  <ChoiceCard
                    // Keyed per round (not just by option id): a decoy's id can repeat across
                    // rounds, but its card must always mount fresh. Reusing the same DOM node
                    // would inherit the anime.js opacity/scale left over from the previous
                    // round's correct-answer fade-out, since React never owns that inline
                    // style and so never resets it - that was the "card goes blank" bug.
                    key={`${solvedCount}-${option.id}`}
                    option={option}
                    onChoose={() => handleChooseCard(option)}
                    registerRef={(id, el) => {
                      if (el) cardRefs.current.set(id, el);
                      else cardRefs.current.delete(id);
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
                    • <b className="text-[var(--kc-ink)]">เลือกบท</b> — แตะบทที่คิดว่าเป็นเนื้อเรื่องถัดไปจากทั้ง 3 ตัวเลือก
                  </p>
                  <p>
                    • <b className="text-[var(--kc-ink)]">เทียบความหมาย</b> — หน้าต่างจะเปิดขึ้นพร้อมคำบรรยายเนื้อเรื่องและบทที่เลือก แตะคำในทั้งสองฝั่งที่ความหมายตรงกัน (เลือกได้หลายคำ) แล้วแตะ &quot;ยืนยันคำตอบ&quot;
                  </p>
                  <p className="mt-1.5">
                    ถ้าคำที่เลือกตรงกันครบทุกประเด็นของเรื่อง ถือว่าตอบถูก บทนั้นจะถูกวางต่อ ถ้าตรงกันแค่บางส่วนหรือไม่ตรงเลย จะเสียดวงใจหนึ่งดวงแล้วลองใหม่ได้ทันที — ระบบจะช่วยบอกว่าใกล้เคียงแค่ไหน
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
      </div>

      {phase === "intro" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5">
          <div className="w-full max-w-md rounded-2xl border border-[var(--kc-gold)] bg-[var(--kc-surface)] p-6 text-center shadow-2xl">
            <p className="text-xs uppercase tracking-wider text-[var(--kc-gold)]">เกมต่อเนื้อเรื่อง</p>
            <h2 className={`${display.className} mt-1.5 text-2xl font-semibold`}>ต่อกาพย์เอราวัณ</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--kc-ink-soft)]">
              เรียงร้อยบทพากย์เอราวัณจากรามเกียรติ์ให้ครบ ๙ บท โดยเลือกบทต่อไปที่เนื้อเรื่องต่อเนื่องกันจริง ๆ
            </p>
            <div className="mt-3.5 flex flex-col gap-1.5 text-left text-sm text-[var(--kc-ink-soft)]">
              <p>
                <b className="text-[var(--kc-ink)]">1.</b> แตะเลือกบทที่คิดว่าเนื้อเรื่องต่อเนื่องกับตอนก่อนหน้า
              </p>
              <p>
                <b className="text-[var(--kc-ink)]">2.</b> หน้าต่างจะเปิดขึ้น ให้แตะคำในเนื้อเรื่องกับคำในบทที่เลือกที่ความหมายตรงกัน (เลือกได้หลายคำ) แล้วแตะ &quot;ยืนยันคำตอบ&quot;
              </p>
              <p>
                <b className="text-[var(--kc-ink)]">3.</b> ถ้าคำที่เลือกตรงกันครบทุกประเด็นถือว่าตอบถูก ตรงแค่บางส่วนหรือไม่ตรงเลยจะเสียดวงใจ — หมดดวงใจต้องเริ่มใหม่ ต่อให้ครบทุกบทเพื่อผ่านเกม
              </p>
            </div>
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

      {popupOption && (
        <MatchPopup
          option={popupOption}
          clueTags={clueTags}
          captionText={CAPTIONS[solvedCount] ?? ""}
          confirmRef={confirmRef}
          registerTagRef={registerTagRef}
          onTagToggled={handleTagToggled}
          confirmDisabled={tutorialStep !== null && tutorialStep !== "confirm" && tutorialStep !== "done"}
          hideCancel={isTutorialGuiding(tutorialStep)}
          allowedTagKey={
            tutorialStep === "tagClueA"
              ? `clue-${clueTags[0].id}`
              : tutorialStep === "tagAnswerA"
                ? `answer-${clueTags[0].id}`
                : tutorialStep === "tagClueB"
                  ? `clue-${clueTags[1].id}`
                  : tutorialStep === "tagAnswerB"
                    ? `answer-${clueTags[1].id}`
                    : null
          }
          locked={tutorialStep === "confirm"}
          onCancel={() => setPopupOption(null)}
          onConfirm={handlePopupConfirm}
        />
      )}

      {tutorialStep === "select" && (
        <Spotlight
          getTarget={() => cardRefs.current.get("correct") ?? null}
          message="แตะบทนี้เพื่อเลือกเป็นคำตอบของคุณ"
        />
      )}
      {tutorialStep === "tagClueA" && (
        <Spotlight
          getTarget={() => tagRefs.current.get(`clue-${clueTags[0].id}`) ?? null}
          message="แตะคำนี้ในเนื้อเรื่องก่อน"
        />
      )}
      {tutorialStep === "tagAnswerA" && (
        <Spotlight
          getTarget={() => tagRefs.current.get(`answer-${clueTags[0].id}`) ?? null}
          message="เยี่ยม! ทีนี้แตะคำที่ความหมายตรงกันในบทที่เลือก"
        />
      )}
      {tutorialStep === "tagClueB" && (
        <Spotlight
          getTarget={() => tagRefs.current.get(`clue-${clueTags[1].id}`) ?? null}
          message="ดีมาก! ยังมีอีกคำ แตะคำนี้ในเนื้อเรื่อง"
        />
      )}
      {tutorialStep === "tagAnswerB" && (
        <Spotlight
          getTarget={() => tagRefs.current.get(`answer-${clueTags[1].id}`) ?? null}
          message="แล้วแตะคำที่ตรงกันในบทที่เลือกอีกครั้ง"
        />
      )}
      {tutorialStep === "confirm" && (
        <Spotlight
          getTarget={() => confirmRef.current}
          message="ครบแล้ว! แตะปุ่มนี้เพื่อยืนยันคำตอบ"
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
                ต่อกาพย์ฉบัง ๑๖ ครบทั้ง ๙ บทได้สำเร็จ เนื้อเรื่องต่อเนื่องถูกทุกบท
              </p>

              <div className="mt-5 flex flex-col gap-3 text-left">
                {POEM.map((st, i) => (
                  <div key={i} className="rounded-xl border border-[var(--kc-surface-2)] bg-[var(--kc-surface-2)]/40 p-3">
                    <ComicFrame index={i} />
                    <span className="mt-2.5 block text-[0.68rem] text-[var(--kc-ink-soft)]">๏ บทที่ {thaiNum(i + 1)}</span>
                    <div className="mt-1 grid gap-x-4 gap-y-0.5" style={{ gridTemplateColumns: "max-content 1fr" }}>
                      <Phrase stanza={st} line={0} indent small />
                      <Phrase stanza={st} line={1} small />
                      <Phrase stanza={st} line={2} full small />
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
              เนื้อเรื่องยังต่อกันไม่ถูกตามที่กาพย์ฉบัง ๑๖ เล่า ลองไล่ความหมายอีกครั้งตั้งแต่ต้น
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
