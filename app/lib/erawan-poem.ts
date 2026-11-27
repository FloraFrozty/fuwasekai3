// Shared source data for every Erawan-stanza game in this project (กาพย์ฉบัง ๑๖,
// บทพากย์เอราวัณ from รามเกียรติ์). Keep this the single place the poem text and
// per-stanza paraphrase captions live, so every game quizzes/displays the same nine
// stanzas instead of drifting copies.

export type Line = 0 | 1 | 2;
export type Stanza = {
  lines: [string, string, string];
  hi: [string, string, string];
  cls: [string, string, string];
};

export const POEM: Stanza[] = [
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
export const CAPTIONS = [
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

export const TOTAL = POEM.length;

export const THAI_DIGIT = ["๐", "๑", "๒", "๓", "๔", "๕", "๖", "๗", "๘", "๙"];

export function thaiNum(n: number) {
  return String(n)
    .split("")
    .map((d) => THAI_DIGIT[Number(d)])
    .join("");
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
