import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  GraduationCap, Search, Bookmark, BookmarkCheck, Moon, Sun, Menu, X, ExternalLink,
  Landmark, Award, Tag, BookOpen, ChevronDown, Lightbulb, Laptop, PenTool, Sparkles,
  CheckCircle, Info, ArrowRight,
} from "lucide-react";

/* Information collected on 28 December 2026. checked: "official" | "third-party" | "unverified".
   Confirm everything on the official website before applying or buying. */
const item = (id, type, title, provider, about, link, extra = {}) => ({
  id, type, title, provider, about, link, checked: "official", categories: [], rules: {}, ...extra,
});

const UG = ["UG", "Diploma", "ITI"];
const TECH = ["Engineering", "Polytechnic"];
const NSP = "https://scholarships.gov.in/";

const DATA = [
  item("penn", "scheme", "Pudhumai Penn", "Govt. of Tamil Nadu", "Monthly support for girls from government schools in higher education.", "https://www.pudhumaipenn.tn.gov.in/", {
    categories: ["Tamil Nadu"], benefit: "₹1,000 per month",
    eligibility: "Girls who studied Classes 6–12 in Tamil Nadu government schools, or in Tamil medium in aided schools. First higher-education course only.",
    documents: "Commonly asked: Aadhaar, school study certificate, bank passbook, admission proof.",
    rules: { state: "Tamil Nadu", levels: UG, note: "For girls with the required school background" } }),
  item("pudhalvan", "scheme", "Tamil Pudhalvan", "Govt. of Tamil Nadu", "Monthly support for boys from government schools in higher education.", "https://www.tnsocialwelfare.tn.gov.in/en/specilisationswoman-welfare/tamil-pudhalvan", {
    categories: ["Tamil Nadu"], benefit: "₹1,000 per month",
    eligibility: "Boys who studied Classes 6–12 in government schools, or in Tamil medium in aided schools.",
    documents: "School study certificate and others requested by your college.",
    rules: { state: "Tamil Nadu", levels: UG, note: "For boys with the required school background" } }),
  item("nm", "scheme", "Naan Mudhalvan", "TN Skill Development Corporation", "Skill courses, language training and career support.", "https://naanmudhalvan.tn.gov.in/about", {
    categories: ["Tamil Nadu"], benefit: "Free skill training",
    eligibility: "College students and youth in Tamil Nadu; each programme has its own conditions.",
    documents: "College details and ID as requested.", rules: { state: "Tamil Nadu" } }),
  item("pms-bc", "scheme", "Post-Matric Scholarship: BC / MBC / DNC", "BC & MBC Welfare Dept, TN", "Fee assistance for backward classes students after Class 10.", "https://umis.tn.gov.in/", {
    categories: ["Tamil Nadu"], benefit: "Fee assistance", deadline: "2026-10-21", checked: "third-party",
    eligibility: "BC, MBC or DNC students; income limits differ by component (commonly ₹2.5 lakh).",
    documents: "Community and income certificates, bank account, UMIS ID.",
    rules: { state: "Tamil Nadu", maxIncome: 1, note: "Community condition applies" } }),
  item("pms-sc", "scheme", "Post-Matric Scholarship: SC / ST / SCC", "Adi Dravidar & Tribal Welfare Dept, TN", "Fee and maintenance support after Class 10.", "https://umis.tn.gov.in/", {
    categories: ["Tamil Nadu"], benefit: "Fee and maintenance support", checked: "third-party",
    eligibility: "SC, ST or SC-converted Christian students; income commonly capped at ₹2.5 lakh. 2026-27 last date not announced.",
    documents: "Community and income certificates, bank account, UMIS ID.",
    rules: { state: "Tamil Nadu", maxIncome: 1, note: "Community condition applies" } }),
  item("nsp", "scheme", "National Scholarship Portal", "Government of India", "One portal for many central and state scholarships.", NSP, {
    categories: ["All India"], benefit: "Single registration",
    eligibility: "Depends on the scheme you choose.", documents: "Aadhaar, mark sheets, certificates and bank details as required." }),

  item("csss", "scholarship", "PM-USP Central Sector Scholarship", "Government of India", "Merit scholarship for college and university students.", NSP, {
    categories: ["Government", "Merit-based"], benefit: "Yearly scholarship (see guidelines for amount)", deadline: "2026-12-31",
    eligibility: "Meritorious Class 12 passouts in regular courses; percentile and income limits apply.",
    documents: "Aadhaar, Class 12 mark sheet, income certificate, bank details.", rules: { levels: ["UG", "PG"], note: "Marks and income limits apply" } }),
  item("pragati", "scholarship", "AICTE Pragati (Girls)", "AICTE", "For girls in technical degree and diploma courses.", NSP, {
    categories: ["Government", "Merit-based", "Income-based"], benefit: "₹50,000 per year", deadline: "2026-12-31", dateNote: true,
    eligibility: "Girls in AICTE-approved courses, admitted in first year or by lateral entry; family income up to ₹8 lakh.",
    documents: "Income certificate, admission proof, mark sheets, bank details.",
    rules: { levels: ["UG", "Diploma"], courses: TECH, maxIncome: 2, note: "For girl students" } }),
  item("saksham", "scholarship", "AICTE Saksham", "AICTE", "For specially-abled students in technical courses.", NSP, {
    categories: ["Government", "Income-based"], benefit: "₹50,000 per year", deadline: "2026-12-31", dateNote: true,
    eligibility: "At least 40% disability; family income up to ₹8 lakh.", documents: "Disability and income certificates, admission proof.",
    rules: { levels: ["UG", "Diploma"], courses: TECH, maxIncome: 2, note: "Disability of 40% or more" } }),
  item("hdfc", "scholarship", "HDFC Bank Parivartan ECSS", "HDFC Bank", "Merit-cum-need support for students.", "https://www.parivartanecss.com/", {
    categories: ["Private", "Merit-based", "Income-based"], benefit: "₹15,000 to ₹75,000", deadline: "2026-12-15", checked: "third-party",
    eligibility: "At least 55% marks; family income up to ₹2.5 lakh.", documents: "Mark sheets, income proof, fee receipt, bank details.",
    rules: { maxIncome: 1 } }),
  item("reliance", "scholarship", "Reliance Foundation UG Scholarship", "Reliance Foundation", "For first-year undergraduates.", "https://scholarships.reliancefoundation.org/", {
    categories: ["Private", "Merit-based", "Income-based"], benefit: "Up to ₹2 lakh", deadline: "2026-10-05", checked: "third-party",
    eligibility: "First-year UG, 60% in Class 12, family income below ₹15 lakh.", documents: "Mark sheets, income and admission proof.",
    rules: { levels: ["UG"], maxIncome: 3 } }),

  item("github", "offer", "Student Developer Pack", "GitHub", "Developer tools from GitHub and partners.", "https://education.github.com/pack", {
    categories: ["Software"], benefit: "Free", verify: "College email or proof of enrolment", eligibility: "Verified students aged 13+.", rules: { minAge: 13, id: true } }),
  item("azure", "offer", "Azure for Students", "Microsoft", "Cloud credit with no credit card.", "https://azure.microsoft.com/en-in/free/students", {
    categories: ["Software"], benefit: "US$100 credit for 12 months", verify: "School email", eligibility: "Full-time university students.", rules: { minAge: 18, id: true, levels: ["UG", "PG", "PhD"] } }),
  item("jetbrains", "offer", "JetBrains Student Pack", "JetBrains", "Professional IDEs for study.", "https://www.jetbrains.com/academy/student-pack/", {
    categories: ["Software"], benefit: "Free, renewed yearly", verify: "University email, ISIC card or GitHub pack", eligibility: "Full-time programme of one year or more.", rules: { id: true } }),
  item("autodesk", "offer", "Autodesk Education", "Autodesk", "AutoCAD, Fusion, Revit and more.", "https://www.autodesk.com/in/education/home", {
    categories: ["Software"], benefit: "Free for 1 year, renewable", verify: "School email; documents may be asked", eligibility: "Students at qualified institutions.", rules: { id: true } }),
  item("notion", "offer", "Notion Education Plan", "Notion", "Notes, tasks and projects.", "https://www.notion.com/product/notion-for-education", {
    categories: ["Productivity"], benefit: "Free one-member workspace", verify: "Institutional email", eligibility: "Accredited college students.", rules: { id: true } }),
  item("figma", "offer", "Figma for Education", "Figma", "Design and prototyping tools.", "https://www.figma.com/education/", {
    categories: ["Software", "Productivity"], benefit: "Free for verified students", verify: "Education status check", eligibility: "Students over 13.", rules: { minAge: 13, id: true } }),
  item("spotify", "offer", "Premium Student", "Spotify", "Music streaming at a student price.", "https://www.spotify.com/in-en/student/", {
    categories: ["Entertainment"], benefit: "₹69/month (standard ₹139)", verify: "SheerID", eligibility: "Higher-education students.", checked: "third-party", rules: { id: true } }),
  item("youtube", "offer", "Premium Student", "YouTube", "Ad-free videos and music.", "https://www.youtube.com/premium/student", {
    categories: ["Entertainment"], benefit: "₹89/month (standard ₹149)", verify: "SheerID", eligibility: "Higher-education students.", checked: "third-party", rules: { id: true } }),
  item("apple", "offer", "Education Pricing", "Apple", "Lower prices on Mac and iPad.", "https://www.apple.com/in-edu/store", {
    categories: ["Electronics"], benefit: "Education pricing", verify: "Student verification", eligibility: "University students.", checked: "third-party", rules: { id: true } }),
  item("samsung", "offer", "Student Offers", "Samsung", "Student pricing on selected devices.", "https://www.samsung.com/in/", {
    categories: ["Electronics"], benefit: "Reported up to 10% extra off", verify: "Samsung student verification", eligibility: "Verified students.", checked: "third-party", rules: { id: true } }),
  item("adobe", "offer", "Creative Cloud for Students", "Adobe", "Photoshop, Premiere Pro and more.", "https://www.adobe.com/in/", {
    categories: ["Software"], benefit: "₹398.99/month in year 1, then ₹699.01", verify: "School email or enrolment proof", eligibility: "Students meeting Adobe's rules.", checked: "third-party", rules: { id: true } }),
  item("unidays", "offer", "Student Discounts", "UNiDAYS", "Deals from many brands.", "https://www.myunidays.com/", {
    categories: ["Shopping"], benefit: "Free to join", verify: "College email or student ID", eligibility: "Students at supported institutions.", checked: "third-party", rules: { id: true } }),

  item("nptel", "resource", "NPTEL", "IITs and IISc", "University courses from IIT and IISc faculty.", "https://nptel.ac.in/", {
    categories: ["Programming", "AI", "Cybersecurity"], benefit: "Free learning", certificate: "Paid exam, about ₹1,000 per course" }),
  item("swayam", "resource", "SWAYAM", "Government of India", "Courses from Class 9 to post-graduation.", "https://swayam.gov.in/", {
    categories: ["Programming", "Communication"], benefit: "Free learning", certificate: "Paid proctored exam" }),
  item("cisco", "resource", "Cisco Networking Academy", "Cisco", "Cybersecurity, networking and Python.", "https://www.netacad.com/", {
    categories: ["Cybersecurity", "Programming", "AI"], benefit: "Free courses", certificate: "Industry certification exams are paid" }),
  item("fcc", "resource", "freeCodeCamp", "freeCodeCamp.org", "Hands-on coding lessons.", "https://www.freecodecamp.org/", {
    categories: ["Programming", "Web"], benefit: "Free learning", certificate: "Check current terms", checked: "unverified" }),
  item("mslearn", "resource", "Microsoft Learn", "Microsoft", "Learning paths for cloud, AI and code.", "https://learn.microsoft.com/training/", {
    categories: ["Programming", "AI"], benefit: "Free learning", certificate: "Certification exams are paid", checked: "unverified" }),
  item("infosys", "resource", "Infosys Springboard", "Infosys", "Digital and professional skills.", "https://infyspringboard.onwingspan.com/", {
    categories: ["Programming", "Communication"], benefit: "Free learning", certificate: "Check each course", checked: "unverified" }),
];

const SECTIONS = [["home", "Home"], ["scheme", "Schemes"], ["scholarship", "Scholarships"], ["offer", "Offers"], ["resource", "Resources"], ["eligibility", "Eligibility"], ["saved", "Saved"]];
const CATS = [
  ["scheme", "Government Schemes", Landmark], ["scholarship", "Scholarships", Award],
  ["offer", "Student Offers", Tag], ["resource", "Free Resources", BookOpen],
];
const INCOMES = [["1", "Up to ₹2.5 lakh"], ["2", "₹2.5–8 lakh"], ["3", "₹8–15 lakh"], ["4", "Above ₹15 lakh"]];
const FAQS = [
  ["Do I need an account?", "No. Everything is open to browse."],
  ["Is the information guaranteed?", "No. Each listing shows how it was checked. Always confirm on the official website."],
  ["Is my eligibility data stored?", "No. It stays in this page and disappears when you reload."],
  ["Does CampusHub take payments?", "No. You redeem offers on the provider's own website."],
];

const daysLeft = (d) => (d ? Math.ceil((new Date(d + "T23:59:59+05:30") - new Date()) / 86400000) - 1 : null);
const isClosed = (x) => x.deadline && daysLeft(x.deadline) < 0;
const prettyDate = (d) => new Date(d + "T12:00:00+05:30").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function matchItem(x, p) {
  const r = x.rules;
  if (x.type === "resource" || isClosed(x)) return false;
  if (r.state && r.state !== p.state) return false;
  if (r.levels && !r.levels.includes(p.level)) return false;
  if (r.courses && !r.courses.includes(p.course)) return false;
  if (r.maxIncome && Number(p.income) > r.maxIncome) return false;
  if (r.minAge && Number(p.age) < r.minAge) return false;
  if (r.id && p.hasId !== "Yes") return false;
  return true;
}

function Count({ to }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let v = 0;
    const t = setInterval(() => { v += 1; setN(Math.min(v, to)); if (v >= to) clearInterval(t); }, 30);
    return () => clearInterval(t);
  }, [to]);
  return <span>{n}</span>;
}

function Badge({ x }) {
  if (!x.deadline) return null;
  const d = daysLeft(x.deadline);
  const text = d < 0 ? "Closed" : d === 0 ? "Closes today" : `${d} day${d === 1 ? "" : "s"} left`;
  return <span className={`rounded-full px-2 py-1 text-xs font-semibold ${d < 0 ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>{text}</span>;
}

function Card({ x, saved, toggle, open, dark }) {
  const on = saved.includes(x.id);
  return (
    <article className={`ch-card flex flex-col gap-3 rounded-2xl border p-5 shadow-lg ${dark ? "border-slate-700 bg-slate-800" : "border-slate-200 bg-white"}`}>
      <div className="flex items-start gap-3">
        <div className="ch-grad flex h-12 w-12 flex-none items-center justify-center rounded-xl text-lg font-bold text-white">{x.provider.slice(0, 2)}</div>
        <div className="min-w-0 flex-1">
          <p className="text-xs opacity-60">{x.provider}</p>
          <h3 className="font-bold leading-tight">{x.title}</h3>
        </div>
        <button onClick={() => toggle(x.id)} aria-label={(on ? "Remove bookmark: " : "Bookmark: ") + x.title} aria-pressed={on} className="p-1 text-blue-500">
          {on ? <BookmarkCheck /> : <Bookmark />}
        </button>
      </div>
      <p className="text-sm opacity-80">{x.about}</p>
      <div className="flex flex-wrap gap-2">
        <span className="rounded-full bg-indigo-100 px-2 py-1 text-xs font-semibold text-indigo-800">{x.benefit}</span>
        <Badge x={x} />
      </div>
      {x.certificate && <p className="text-xs opacity-70">Certificate: {x.certificate}</p>}
      <div className="mt-auto flex gap-2 pt-2">
        <button onClick={() => open(x)} className="flex-1 rounded-xl border border-blue-500 py-2 text-sm font-semibold">View Details</button>
        <a href={x.link} target="_blank" rel="noopener noreferrer" className="ch-grad flex flex-1 items-center justify-center gap-1 rounded-xl py-2 text-sm font-semibold text-white">
          {isClosed(x) ? "Official site" : x.type === "offer" ? "Get Offer" : x.type === "resource" ? "Learn" : "Apply"} <ExternalLink size={14} />
        </a>
      </div>
    </article>
  );
}

function Modal({ x, close, dark }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [close]);
  const rows = [
    ["Benefit", x.benefit], ["Eligibility", x.eligibility], ["Required documents", x.documents],
    ["Student verification", x.verify], ["Certificate", x.certificate],
    ["Last date", x.deadline && prettyDate(x.deadline) + (x.dateNote ? " (from third-party reports; confirm on the portal)" : "")],
  ].filter((r) => r[1]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 p-4" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label={x.title} onClick={(e) => e.stopPropagation()} className={`ch-pop max-h-full w-full max-w-lg overflow-y-auto rounded-3xl p-6 shadow-2xl ${dark ? "bg-slate-800 text-slate-100" : "bg-white text-slate-800"}`}>
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-sm opacity-60">{x.provider}</p><h2 className="text-2xl font-bold">{x.title}</h2></div>
          <button autoFocus onClick={close} aria-label="Close"><X /></button>
        </div>
        <p className="mt-3">{x.about}</p>
        {rows.map(([k, v]) => <div key={k} className="mt-3"><p className="text-sm font-bold text-blue-500">{k}</p><p className="text-sm">{v}</p></div>)}
        <p className="mt-4 flex items-start gap-2 text-xs opacity-70"><Info size={14} className="flex-none" />
          {x.checked === "official" ? "Checked against an official source on 28 Dec 2026." : x.checked === "third-party" ? "From a third-party source (28 Dec 2026). Confirm on the official website." : "Details not verified. Check the official website."}
        </p>
        <a href={x.link} target="_blank" rel="noopener noreferrer" className="ch-grad mt-4 flex items-center justify-center gap-2 rounded-xl py-3 font-semibold text-white">Open official website <ExternalLink size={16} /></a>
      </div>
    </div>
  );
}

export default function CampusHub() {
  const [page, setPage] = useState("home");
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [faq, setFaq] = useState(null);
  const [profile, setProfile] = useState({ state: "Tamil Nadu", age: "19", course: "Engineering", level: "UG", income: "1", hasId: "Yes" });
  const [results, setResults] = useState(null);
  const timer = useRef();
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem("campushub-saved")) || []; } catch { return []; }
  });

  useEffect(() => {
    try { window.localStorage.setItem("campushub-saved", JSON.stringify(saved)); } catch { /* preview without storage: kept in memory */ }
  }, [saved]);

  const go = (p) => { setPage(p); setQuery(""); setCategory("All"); setMenu(false); window.scrollTo(0, 0); };
  const toggle = (id) => {
    setToast(saved.includes(id) ? "Removed from saved benefits" : "Saved to your benefits");
    setSaved(saved.includes(id) ? saved.filter((s) => s !== id) : [...saved, id]);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2500);
  };

  const inPage = useMemo(() => {
    if (page === "saved") return DATA.filter((x) => saved.includes(x.id));
    if (page === "home") return DATA;
    return DATA.filter((x) => x.type === page);
  }, [page, saved]);
  const categories = ["All", ...new Set(inPage.flatMap((x) => x.categories))];
  const words = query.toLowerCase().trim().split(/\s+/);
  const shown = inPage.filter((x) =>
    (category === "All" || x.categories.includes(category)) &&
    words.every((w) => `${x.title} ${x.provider} ${x.about} ${x.type} ${x.categories.join(" ")}`.toLowerCase().includes(w)));

  const grid = (list) => list.length ? (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((x) => <Card key={x.id} x={x} saved={saved} toggle={toggle} open={setModal} dark={dark} />)}</div>
  ) : <p className="py-10 text-center opacity-60">{page === "saved" && !saved.length ? "Nothing saved yet. Tap a bookmark icon to add one." : "No matching benefits. Try another search."}</p>;

  const panel = dark ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200";
  const field = (key, label, options) => (
    <label className="text-sm font-semibold">{label}
      <select value={profile[key]} onChange={(e) => { setProfile({ ...profile, [key]: e.target.value }); setResults(null); }} className={`mt-1 w-full rounded-xl border p-2 font-normal ${panel}`}>
        {options.map((o) => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>)}
      </select>
    </label>
  );
  const title = { scheme: "Government Schemes", scholarship: "Scholarships", offer: "Student ID Offers", resource: "Free Learning Resources", saved: "Saved Benefits" }[page];

  return (
    <div className={`min-h-screen font-sans ${dark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-800"}`}>
      <style>{`
        .ch-grad{background:linear-gradient(120deg,#1d4ed8,#7c3aed)}
        .ch-hero{background:linear-gradient(120deg,#1e3a8a,#1d4ed8,#7c3aed,#4c1d95);background-size:300% 300%;animation:chFlow 14s ease infinite}
        .ch-glass{backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
        .ch-light{background:rgba(255,255,255,.75)} .ch-night{background:rgba(15,23,42,.75)}
        .ch-card{transition:transform .25s,box-shadow .25s;animation:chUp .4s ease both}
        .ch-card:hover{transform:translateY(-6px);box-shadow:0 18px 36px rgba(79,70,229,.22)}
        .ch-pop{animation:chUp .25s ease both}
        .ch-float{animation:chFloat 6s ease-in-out infinite;opacity:.22}
        @keyframes chFlow{0%,100%{background-position:0 50%}50%{background-position:100% 50%}}
        @keyframes chUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        @keyframes chFloat{50%{transform:translateY(-18px)}}
        @media(prefers-reduced-motion:reduce){.ch-hero,.ch-card,.ch-float,.ch-pop{animation:none}}
      `}</style>

      <header className={`ch-glass sticky top-0 z-40 border-b ${dark ? "ch-night border-slate-700" : "ch-light border-slate-200"}`}>
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
          <button onClick={() => go("home")} className="mr-auto flex items-center gap-2 text-xl font-bold">
            <span className="ch-grad rounded-xl p-2 text-white"><GraduationCap size={22} /></span>CampusHub
          </button>
          <nav className={`${menu ? "flex" : "hidden"} absolute left-0 right-0 top-full flex-col gap-1 p-3 shadow-lg lg:static lg:flex lg:flex-row lg:p-0 lg:shadow-none ${menu ? (dark ? "bg-slate-900" : "bg-white") : ""}`}>
            {SECTIONS.map(([k, l]) => (
              <button key={k} onClick={() => go(k)} className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${page === k ? "ch-grad text-white" : ""}`}>
                {l}{k === "saved" && saved.length > 0 ? ` (${saved.length})` : ""}
              </button>
            ))}
          </nav>
          <button onClick={() => setDark(!dark)} aria-label="Toggle dark mode" className="rounded-lg p-2">{dark ? <Sun size={20} /> : <Moon size={20} />}</button>
          <button onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} className="rounded-lg p-2 lg:hidden">{menu ? <X /> : <Menu />}</button>
        </div>
      </header>

      {page === "home" ? (
        <section className="ch-hero relative overflow-hidden px-4 py-20 text-center text-white">
          {[[GraduationCap, "8%", "15%"], [BookOpen, "14%", "70%"], [Lightbulb, "85%", "18%"], [Laptop, "88%", "68%"], [PenTool, "30%", "6%"], [Sparkles, "70%", "78%"]].map(([Icon, left, top], i) => (
            <Icon key={i} size={40} aria-hidden="true" className="ch-float absolute" style={{ left, top, animationDelay: `${i}s` }} />
          ))}
          <div className="relative mx-auto max-w-3xl">
            <p className="mb-3 text-sm opacity-90">One Student ID. Countless Opportunities.</p>
            <h1 className="text-4xl font-extrabold md:text-6xl">Unlock the Power of Your Student ID</h1>
            <p className="mt-4 opacity-90">Scholarships, government schemes, student discounts and free learning, in one place.</p>
            <div className="mx-auto mt-7 flex max-w-xl items-center gap-2 rounded-2xl bg-white px-4 text-slate-800 shadow-xl">
              <Search size={18} className="flex-none" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search schemes, brands, courses..." aria-label="Search benefits" className="w-full bg-transparent py-3 outline-none" />
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button onClick={() => document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" })} className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-blue-700">Explore Benefits <ArrowRight size={16} /></button>
              <button onClick={() => go("eligibility")} className="rounded-xl border-2 border-white px-5 py-3 font-semibold">Check Eligibility</button>
            </div>
          </div>
        </section>
      ) : (
        <section className="ch-grad px-4 py-10 text-white"><h1 className="mx-auto max-w-6xl text-3xl font-extrabold md:text-4xl">{title || "Eligibility Checker"}</h1></section>
      )}

      <main id="explore" className="mx-auto max-w-6xl space-y-12 px-4 py-10">
        {page === "home" && query.trim() && <div><h2 className="mb-4 text-2xl font-bold">{shown.length} search result{shown.length === 1 ? "" : "s"}</h2>{grid(shown)}</div>}

        {page === "home" && !query.trim() && (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {CATS.map(([k, name, Icon]) => (
                <button key={k} onClick={() => go(k)} className={`ch-card rounded-2xl border p-5 text-left shadow-lg ${panel}`}>
                  <span className="ch-grad inline-block rounded-xl p-3 text-white"><Icon /></span>
                  <h3 className="mt-3 font-bold">{name}</h3>
                  <p className="text-sm text-blue-500">{DATA.filter((x) => x.type === k).length} listings</p>
                </button>
              ))}
            </div>
            <div><h2 className="mb-4 text-2xl font-bold">Featured offers</h2>{grid(DATA.filter((x) => ["github", "azure", "spotify"].includes(x.id)))}</div>
            <div><h2 className="mb-4 text-2xl font-bold">Latest schemes</h2>{grid(DATA.filter((x) => ["penn", "pudhalvan", "nm"].includes(x.id)))}</div>
            <div className="ch-grad grid grid-cols-2 gap-6 rounded-3xl p-8 text-center text-white md:grid-cols-4">
              {[["Total listings", DATA.length], ["Open or ongoing", DATA.filter((x) => !isClosed(x)).length], ["Checked officially", DATA.filter((x) => x.checked === "official").length], ["Student offers", DATA.filter((x) => x.type === "offer").length]].map(([l, v]) => (
                <div key={l}><p className="text-4xl font-extrabold"><Count to={v} /></p><p className="text-sm opacity-80">{l}</p></div>
              ))}
            </div>
            <div className="mx-auto max-w-3xl">
              <h2 className="mb-4 text-2xl font-bold">Frequently asked questions</h2>
              {FAQS.map(([q, a], i) => (
                <div key={q} className={`mb-3 rounded-xl border ${panel}`}>
                  <button onClick={() => setFaq(faq === i ? null : i)} aria-expanded={faq === i} className="flex w-full items-center justify-between gap-3 p-4 text-left font-semibold">{q}<ChevronDown size={18} className={faq === i ? "rotate-180 transform" : ""} /></button>
                  {faq === i && <p className="ch-pop px-4 pb-4 text-sm opacity-80">{a}</p>}
                </div>
              ))}
            </div>
          </>
        )}

        {page === "eligibility" && (
          <>
            <form onSubmit={(e) => { e.preventDefault(); setResults(DATA.filter((x) => matchItem(x, profile))); }} className={`grid gap-4 rounded-3xl border p-6 shadow-lg sm:grid-cols-2 lg:grid-cols-3 ${panel}`}>
              {field("state", "State", ["Tamil Nadu", "Kerala", "Karnataka", "Andhra Pradesh", "Other"])}
              <label className="text-sm font-semibold">Age
                <input type="number" min="15" max="60" required value={profile.age} onChange={(e) => { setProfile({ ...profile, age: e.target.value }); setResults(null); }} className={`mt-1 w-full rounded-xl border p-2 font-normal ${panel}`} />
              </label>
              {field("course", "Course", ["Engineering", "Polytechnic", "Arts and Science", "Medical", "Law", "Management", "Other"])}
              {field("level", "Education level", ["UG", "PG", "Diploma", "ITI", "PhD"])}
              {field("income", "Annual family income", INCOMES)}
              {field("hasId", "Student ID or college email?", ["Yes", "No"])}
              <button type="submit" className="ch-grad rounded-xl py-3 font-semibold text-white sm:col-span-2 lg:col-span-3">Find my benefits</button>
            </form>
            {results && (
              <div>
                <h2 className="mb-2 text-2xl font-bold">{results.length} possible matches</h2>
                <p className="mb-4 flex items-start gap-2 text-sm opacity-70"><Info size={16} className="flex-none" />Suggestions only. The official provider decides final eligibility.</p>
                <div className={`mb-5 rounded-2xl border p-4 ${panel}`}>
                  {results.filter((x) => x.rules.note).map((x) => <p key={x.id} className="flex gap-2 text-sm"><CheckCircle size={16} className="flex-none text-amber-500" /><span><b>{x.title}:</b> also check: {x.rules.note}.</span></p>)}
                  <p className="mt-2 text-sm opacity-70">Matched on your state, level, course, income, age and ID, wherever a listing has that rule.</p>
                </div>
                {grid(results)}
              </div>
            )}
          </>
        )}

        {page !== "home" && page !== "eligibility" && (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 md:flex-row">
              <div className={`flex flex-1 items-center gap-2 rounded-xl border px-3 ${panel}`}>
                <Search size={18} />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search this section..." aria-label="Search this section" className="w-full bg-transparent py-2 outline-none" />
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={`rounded-full border px-4 py-2 text-sm ${category === c ? "ch-grad border-transparent text-white" : panel}`}>{c}</button>)}
              </div>
            </div>
            {grid(shown)}
          </div>
        )}
      </main>

      <footer className="bg-slate-950 px-4 py-10 text-slate-300">
        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
          <div><p className="flex items-center gap-2 text-lg font-bold text-white"><GraduationCap /> CampusHub</p><p className="mt-2 text-sm">One Student ID. Countless Opportunities.</p></div>
          <div className="flex flex-col items-start gap-1 text-sm">{SECTIONS.map(([k, l]) => <button key={k} onClick={() => go(k)}>{l}</button>)}</div>
          <p className="text-sm">A student project, not a government or brand website. Brand names belong to their owners. Information was collected on 28 December 2026.</p>
        </div>
      </footer>

      {modal && <Modal x={modal} close={() => setModal(null)} dark={dark} />}
      {toast && <div role="status" className="ch-pop fixed bottom-4 right-4 z-50 rounded-xl bg-emerald-700 px-4 py-3 text-sm text-white shadow-xl">{toast}</div>}
    </div>
  );
}
