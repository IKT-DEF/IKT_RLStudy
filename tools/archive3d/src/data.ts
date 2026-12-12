// IKT：阵列档案不再来自 archives.json，而是在运行时由 ikt-sections.js（window.IKT_SEC）生成。
// 阵列逻辑要求五列、每列恰好八份。中间列（默认落点）是全部开放课程，按 IKT_SEC.ORDER 排；
// 学习指南一列不足八份时用“筹建中”条目补齐；其余筹建条目集中在右侧两列，多余的截掉。

export type ArchiveKind = "course" | "guide" | "plan" | "hub";
export interface ArchiveRecord {
  id: string;
  title: string;
  en: string;
  department: string;
  category: string;
  date: string;
  lead: string;
  clearance: string;
  abstract: string;
  findings: string[];
  source: string;
  // IKT 扩展字段
  key: string;
  kind: ArchiveKind;
  href: string;
  sec: string;
  color: string;
  progress: [number, number];
  unit: string;
}

interface Sec { id: string; name: string; en: string; c: string; status: string; lore: string; role: string; why: string; who: string; majors: string[]; courses: string[]; plan: string[]; href?: string }
interface Course { id: string; sec: string; name: string; en: string; href: string; total: number; unit: string; d: string; guide?: string }
export interface MajorStep { sec: string; t: string; items: string[]; course?: string | (string | null)[] }
interface Major { name: string; en: string; note: string; steps: MajorStep[] }
interface IktSec {
  ORDER: string[];
  SECTIONS: Sec[]; BY: Record<string, Sec>; COURSES: Record<string, Course>; MAJORS: Record<string, Major>;
  courseProg(id: string): [number, number];
  DISCLAIMER: string;
}
declare global { interface Window { IKT_SEC?: IktSec } }

export const S = window.IKT_SEC!;
const MAJ: Record<string, string> = { auto: "自动化", cs: "计科", sec: "网安" };

/** 列定义（从左到右）。中间一列必须是开放课程：scene.ts 的 selectedSlot 与开场镜头都落在中间列第一份。 */
const COL = {
  guides: "学习指南",
  hub: "总辖档案",
  courses: "开放课程",
  planA: "筹建中 · 数理与硬件",
  planB: "筹建中 · 系统与安全",
} as const;
const COLUMN_ORDER = [COL.guides, COL.hub, COL.courses, COL.planA, COL.planB];
export const archiveColumns: string[] = [...COLUMN_ORDER];
export const COURSE_COLUMN = COL.courses;
/** 学习指南列用来补位的科室（按顺序轮流取筹建条目） */
const GUIDE_SECS = ["hr", "expl", "biz", "def"];
const GUIDE_FILL_SECS = ["hr", "expl", "biz"];
/** 两列筹建条目各自取哪些科室（轮流取，截到 8 份） */
const PLAN_SECS: Record<string, string[]> = {
  [COL.planA]: ["arts", "energy", "eng"],
  [COL.planB]: ["eco", "def"],
};

function secAnnotations(s: Sec) {
  return [`设定职能：${s.lore}`, `本站职能：${s.role}`, `为何对应：${s.why}`, `适合谁：${s.who}`];
}
function leadOf(s: Sec) {
  return s.majors.length ? s.majors.map((m) => MAJ[m]).join(" / ") : "全体学员";
}

type Draft = Omit<ArchiveRecord, "id" | "category">;
function courseDraft(id: string): Draft {
  const c = S.COURSES[id], s = S.BY[c.sec], p = S.courseProg(id);
  return {
    key: id, kind: c.guide ? "guide" : "course", title: c.name, en: c.en, department: s.name,
    date: `${p[0]} / ${p[1]} ${c.unit}`, lead: leadOf(s), clearance: p[1] && p[0] >= p[1] ? "COMPLETED" : "OPEN ACCESS",
    abstract: c.d, findings: secAnnotations(s), source: c.href, href: c.href, sec: s.id, color: s.c, progress: p, unit: c.unit,
  };
}
function planDraft(s: Sec, name: string): Draft {
  return {
    key: `plan:${s.id}:${name}`, kind: "plan", title: name, en: "UNDER CONSTRUCTION", department: s.name,
    date: "筹建中", lead: leadOf(s), clearance: "RESTRICTED",
    abstract: `「${name}」还在筹建，暂时没有可读的内容。它属于${s.name}：${s.role}`,
    findings: secAnnotations(s), source: "", href: "", sec: s.id, color: s.c, progress: [0, 0], unit: "",
  };
}
function hubDraft(key: string, title: string, en: string, abstract: string, findings: string[], href = ""): Draft {
  const s = S.BY.hub;
  return {
    key, kind: "hub", title, en, department: s.name, date: "首页功能", lead: "全体学员", clearance: "GENERAL CONSTRUCT",
    abstract, findings, source: href, href, sec: "hub", color: "#c5d23e", progress: [0, 0], unit: "",
  };
}

function hubColumn(): Draft[] {
  const hub = S.BY.hub, majors = S.MAJORS;
  const route = (k: string) => {
    const M = majors[k];
    return hubDraft(`route:${k}`, `专业路线 · ${M.name}`, `ROUTE · ${M.en}`, M.note,
      M.steps.map((st, i) => `${String(i + 1).padStart(2, "0")} ${S.BY[st.sec].name}：${st.t}（${st.items.join("、")}）`), `#route=${k}`);
  };
  return [
    hubDraft("hub", "科室总览", "GENERAL CONSTRUCT DIV.",
      "本站把自动化、计算机科学、网络安全要学的内容，分给莱茵生命的十个科室：每个科室管一类知识。阵列里每一列是一类档案：开放课程、学习指南、总辖档案，以及两列还在筹建的内容。找课程：正中间一列「开放课程」就是全部已开放的课程（开场后默认停在这里）；右上角「课程目录」（快捷键 /）可以按专业筛选和搜索。",
      S.SECTIONS.map((s) => `${s.name}：${s.role}`), "#divisions"),
    route("auto"), route("cs"), route("sec"),
    hubDraft("archive", "学员档案", "PERSONNEL FILE",
      "各门课的进度汇总。进度只保存在这台设备的浏览器里，不需要注册，也不收集任何个人信息。",
      Object.keys(S.COURSES).map((id) => { const c = S.COURSES[id], p = S.courseProg(id); return `${c.name}：${p[0]} / ${p[1]} ${c.unit}`; }), "#archive"),
    hubDraft("savecode", "存档码", "SAVE CODE",
      "换设备、换浏览器或清理数据之前，先导出存档码；到新设备上导入，就能接着学。存档码不含姓名、账号或任何个人信息。",
      ["生成存档码：把全部进度打包成一串文字", "下载存档文件 .json", "导入：粘贴存档码或选择文件，会覆盖本机同名记录"], "#archive"),
    hubDraft("contract", "危机合约", "CONTINGENCY CONTRACT",
      "完成指定科室的课程后会下发一串权限码，在课程页最上方的终端编号处输入，就能进入对应科室的合约终端。",
      S.SECTIONS.filter((s) => (s as Sec & { contract?: { rule: string } }).contract).map((s) => `${s.name}：${(s as Sec & { contract: { rule: string } }).contract.rule}`), "#archive"),
    hubDraft("about", "关于本站", "ABOUT",
      "讲解、动画和练习题由本站编写；首页三维档案界面基于开源项目 LBEILC / RhineLabUI（MIT 许可）改造。科室名称借用自《明日方舟》莱茵生命设定，本站与鹰角网络无关。",
      [S.DISCLAIMER, "首页三维档案界面：原作 PV 的音效采样、MiSans 与 Novecento 字体不在 MIT 授权范围内，本站没有使用；开场文字用 Saira 字体，键击声为程序合成。", "视频、课件与题目版权归原作者，本站只给出链接与时间点。", "发现错误，欢迎到商务科（筹建中）反馈。"], "#about"),
  ];
}

/** 计划条目在各科室之间轮流取，避免某个科室的计划全部被截掉 */
function roundRobin(secIds: string[], used: Set<string>): Draft[] {
  const byS = secIds.map((id) => S.BY[id].plan.map((p) => planDraft(S.BY[id], p)).filter((d) => !used.has(d.key)));
  const total = byS.reduce((n, l) => n + l.length, 0);
  const mixed: Draft[] = [];
  for (let i = 0; mixed.length < total; i++) byS.forEach((list) => { if (list[i]) mixed.push(list[i]); });
  return mixed;
}

function courseColumn(): Draft[] {
  const order = S.ORDER || [];
  const missing = order.filter((id) => !S.COURSES[id] || S.COURSES[id].guide);
  if (missing.length) throw Error(`IKT_SEC.ORDER 里的「${missing.join("、")}」不是已开放的课程（不在 COURSES 里，或是指南）`);
  const notListed = Object.keys(S.COURSES).filter((id) => !S.COURSES[id].guide && !order.includes(id));
  if (order.length !== 8 || notListed.length)
    throw Error(
      `「开放课程」列需要正好 8 门课，现在 ORDER 有 ${order.length} 门` +
        (notListed.length ? `，另有未登记进 ORDER 的课程：${notListed.join("、")}` : "") +
        "。开放课程超过 8 门时要拆成两列（编程与数学 / 硬件与工程），并相应调整 data.ts 的列定义；少于 8 门时要补位。",
    );
  return order.map(courseDraft);
}

function guideColumn(used: Set<string>): Draft[] {
  const guides = GUIDE_SECS.flatMap((sid) => S.BY[sid].courses.filter((id) => S.COURSES[id]?.guide));
  // 没挂在上面几个科室下的指南也收进来
  Object.keys(S.COURSES).forEach((id) => { if (S.COURSES[id].guide && !guides.includes(id)) guides.push(id); });
  if (guides.length > 8) throw Error(`「学习指南」列最多 8 份，现在有 ${guides.length} 份指南，需要拆列`);
  const fill = roundRobin(GUIDE_FILL_SECS, used).slice(0, 8 - guides.length);
  fill.forEach((d) => used.add(d.key));
  return [...guides.map(courseDraft), ...fill];
}

function planColumn(name: string, used: Set<string>): Draft[] {
  const list = roundRobin(PLAN_SECS[name], used).slice(0, 8);
  list.forEach((d) => used.add(d.key));
  return list;
}

const usedPlans = new Set<string>();
const byName: Record<string, Draft[]> = {};
byName[COL.courses] = courseColumn();
byName[COL.hub] = hubColumn();
byName[COL.guides] = guideColumn(usedPlans);
byName[COL.planA] = planColumn(COL.planA, usedPlans);
byName[COL.planB] = planColumn(COL.planB, usedPlans);
COLUMN_ORDER.forEach((name) => {
  if (byName[name].length !== 8) throw Error(`档案列「${name}」有 ${byName[name].length} 份，需要正好 8 份`);
});
// 记录顺序：中间一列（开放课程）排在最前，这样 select(0) 落在中间列第一份（C 语言），与原片开场一致
const laneOrder = [2, 1, 0, 3, 4];
export const records: ArchiveRecord[] = laneOrder.flatMap((lane) =>
  byName[COLUMN_ORDER[lane]].map((d) => ({ ...d, category: COLUMN_ORDER[lane], id: "" })),
).map((r, i) => ({ ...r, id: `X-${String(i + 1).padStart(3, "0")}` }));

export function recordIndexByKey(key: string) {
  return records.findIndex((r) => r.key === key);
}
export function columnFiles(lane: number) {
  return records
    .map((record, index) => ({ record, index }))
    .filter(({ record }) => record.category === archiveColumns[lane])
    .map(({ index }) => index);
}
export function fileLocation(index: number) {
  const lane = archiveColumns.indexOf(records[index].category);
  const row = 12 + columnFiles(lane).indexOf(index);
  return { lane, row, slot: lane * 32 + row };
}
export function fileAtSlot(slot: number) {
  const files = columnFiles(Math.floor(slot / 32));
  return files[Math.max(0, Math.min(files.length - 1, (slot % 32) - 12))];
}
