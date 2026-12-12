import {useEffect,useState} from "react";
import {useLocation,useNavigate,useParams} from "react-router-dom";
import {Award,CalendarDays,CheckCircle2,Clock3,ExternalLink,FileText,XCircle} from "lucide-react";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import {loadStudentRows,stageLabel,stageColor,evaluationText,buttonClass} from "./studentRegistrationView";
import {localDate} from "../../services/trainingEvaluation";
import {EXTERNAL_TRAINING_REQUESTS_EVENT} from "../../services/externalTrainingRequestsStore";

const STEPS=[["pending","التقديم"],["accepted","القبول"],["active","التدريب"],["completed","النتيجة"]];
const ORDER={none:0,pending:1,accepted:2,active:3,completed:4};

function Row({label,value}){return <div><dt className="mb-1 text-[12px] text-slate-500">{label}</dt><dd className="text-[13px] font-semibold text-[#17233B] [overflow-wrap:anywhere]">{value||"—"}</dd></div>}

export default function StudentDetails(){
 const {id}=useParams(),navigate=useNavigate(),location=useLocation();
 const [student,setStudent]=useState(location.state?.student||null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{let alive=true;const load=()=>loadStudentRows().then(r=>{if(alive)setStudent(r.rows.find(s=>String(s.id)===String(id))||null);}).catch(()=>{if(alive)setError("تعذر تحديث بيانات الطالب.");}).finally(()=>{if(alive)setLoading(false);});load();
  window.addEventListener("tadreeb-demo-data-changed",load);window.addEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT,load);window.addEventListener("storage",load);
  return()=>{alive=false;window.removeEventListener("tadreeb-demo-data-changed",load);window.removeEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT,load);window.removeEventListener("storage",load);};},[id]);
 const card="rounded-xl border border-[#E0E7F2] bg-white p-5";
 const s=student;const ev=s?.evaluation;const external=s?.source==="external";
 const evaluator=external?"المشرف الأكاديمي":"جهة التدريب";
 return <AdminPageLayout><nav className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-500"><button onClick={()=>navigate("/admin/dashboard")}>لوحة التحكم</button>‹<button onClick={()=>navigate("/admin/students")} className="hover:text-[#09379A]">الطلاب</button>‹<span className="font-bold text-[#09379A]">{s?.name||"تفاصيل الطالب"}</span></nav><h1 className="mb-7 text-[27px] font-bold">تفاصيل الطالب</h1>{error&&<p className="mb-4 text-red-600">{error}</p>}
 {!s?<p>{loading?"جارٍ التحميل...":"لم يتم العثور على الطالب."}</p>:<>
  <section className={card+" mb-6 flex flex-wrap items-center justify-between gap-4"}><div className="flex items-center gap-3"><span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E2E8F0] text-[#09379A]">{s.name?.split(" ").slice(0,2).map(x=>x[0]).join("")}</span><div><h2 className="text-xl font-bold">{s.name}</h2><p className="mt-1 text-sm text-slate-500">{s.id} · {s.major} · {s.course}</p></div></div><span className={`rounded-md px-3 py-1.5 text-sm font-semibold ${stageColor(s)}`}>{stageLabel(s)}</span></section>

  {s.stage!=="none"&&<section className={card+" mb-6"}><ol className="grid grid-cols-4 gap-2">{STEPS.map(([key,label])=>{const done=ORDER[s.stage]>ORDER[key]||(s.stage==="completed"&&key==="completed");const current=s.stage===key&&key!=="completed";const failed=key==="completed"&&s.stage==="completed"&&s.passed===false;return <li key={key} className="min-w-0"><div className={`h-1.5 rounded-full ${failed?"bg-rose-500":done?"bg-[#09379A]":current?"bg-[#7C9BE0]":"bg-[#E2E8F0]"}`}/><p className={`mt-2 truncate text-[12px] font-semibold ${failed?"text-rose-600":done||current?"text-[#09379A]":"text-slate-400"}`}>{label}</p></li>})}</ol></section>}

  <div className="grid items-start gap-5 md:grid-cols-2">
   <section className={card}><h2 className="mb-4 text-[17px] font-bold">بيانات التدريب</h2>{s.stage==="none"?<p className="text-sm text-slate-500">لم يتقدم الطالب لأي فرصة تدريب ولم يقترح فرصة خارجية بعد.</p>:<dl className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Row label="نوع التدريب" value={external?"فرصة خارجية اقترحها الطالب":"فرصة من جهة تدريب معتمدة"}/><Row label="جهة التدريب" value={s.organization}/><Row label="الفرصة" value={s.opportunityTitle}/><Row label="المادة" value={s.plan?.codes?.join(" / ")}/><Row label={external?"مسؤول التواصل":"المشرف الميداني"} value={s.supervisor}/><Row label="فترة التدريب" value={s.startDate?`${s.startDate} — ${s.endDate||"—"}`:""}/></dl>}
    {["active","completed"].includes(s.stage)&&<div className="mt-5"><div className="mb-2 flex items-center justify-between text-[13px]"><span className="text-slate-500">الساعات المنجزة</span><b dir="ltr">{s.completedHours} / {s.requiredHours}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#09379A]" style={{width:`${Math.min(100,Math.round(s.completedHours/s.requiredHours*100))}%`}}/></div>{s.progressUpdates.length>0&&<p className="mt-2 text-[12px] text-slate-500">آخر تحديث من الجهة: {s.progressUpdates[0].period} (+{s.progressUpdates[0].hours} ساعة{s.progressUpdates[0].rating?` · ${s.progressUpdates[0].rating}`:""}) — {localDate(s.progressUpdates[0].at)}</p>}{external&&s.stage==="active"&&<p className="mt-2 text-[12px] text-slate-500">تُعتمد ساعات التدريب الخارجي كاملة عند تقييم الاستمارة.</p>}</div>}
    {external&&<button className={buttonClass+" mt-5"} onClick={()=>navigate("/admin/external-training-requests")}><ExternalLink size={14} className="ml-2"/>فتح طلب الاعتماد الخارجي</button>}
   </section>

   <section className={card}><h2 className="mb-4 text-[17px] font-bold">التقييم النهائي</h2>
    {s.stage==="none"||s.stage==="pending"?<p className="text-sm text-slate-500">يظهر التقييم بعد قبول الطالب وبدء تدريبه.</p>
    :!ev?<div className="flex items-start gap-3 rounded-lg bg-[#F8FAFC] p-4"><Clock3 size={20} className="mt-0.5 shrink-0 text-[#A16207]"/><div><p className="text-sm font-bold">بانتظار تقييم {evaluator}</p><p className="mt-1 text-xs leading-6 text-slate-500">{external?(s.forms.length?"رفع الطالب استمارة التقييم، ويمكنك تقييمه من طلب الاعتماد الخارجي.":"لم يرفع الطالب استمارة التقييم الموقّعة بعد."):s.stage==="accepted"?"لم يبدأ التدريب بعد.":"تقيّم جهة التدريب الطالب في نهاية التدريب من صفحة الطلاب لديها."}</p></div></div>
    :<div className={`rounded-lg p-4 ${s.passed===false?"bg-rose-50":"bg-emerald-50"}`}><p className={`flex items-center gap-2 text-sm font-bold ${s.passed===false?"text-rose-700":"text-emerald-700"}`}>{s.passed===false?<XCircle size={18}/>:<CheckCircle2 size={18}/>}{evaluationText(ev)}</p><dl className="mt-3 space-y-2 text-xs text-slate-600"><div>قيّمه: {ev.by==="admin"?"المشرف الأكاديمي (الإدارة)":"جهة التدريب"}</div><div className="flex items-center gap-1"><CalendarDays size={13}/>تاريخ التقييم: {localDate(ev.at||s.completedAt)||"—"}</div>{ev.note&&<div>الملاحظات: {ev.note}</div>}</dl></div>}
    {external&&s.forms.length>0&&<div className="mt-4 space-y-2">{s.forms.map(f=><div key={f.key} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E0E7F2] px-3 py-2 text-xs"><span className="flex items-center gap-2"><FileText size={14} className="text-[#09379A]"/>{f.code&&<b>{f.code}</b>}<span dir="auto" className="break-all">{f.name}</span></span>{f.dataUrl?<a href={f.dataUrl} download={f.name} target="_blank" rel="noreferrer" className="font-semibold text-[#09379A] hover:underline">عرض الاستمارة</a>:null}</div>)}</div>}
    {s.stage==="completed"&&<p className={`mt-4 flex items-center gap-2 rounded-lg p-3 text-xs font-semibold ${s.passed===false?"bg-slate-50 text-slate-600":s.completedHours<s.requiredHours?"bg-amber-50 text-amber-800":"bg-[#EAF0FC] text-[#09379A]"}`}><Award size={15}/>{s.passed===false?"لم تصدر شهادة إنجاز التدريب.":s.completedHours<s.requiredHours?`لم تصدر الشهادة: الساعات المنجزة ${s.completedHours} من ${s.requiredHours}.`:`صدرت شهادة إنجاز التدريب بتاريخ ${localDate(s.completedAt)||"—"}.`}</p>}
   </section>
  </div>
 </>}</AdminPageLayout>;
}
