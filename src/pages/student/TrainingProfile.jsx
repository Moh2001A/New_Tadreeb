import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Award, Building2, CalendarDays, Check, CheckCircle2, Clock3, Download,
  FileText, Mail, Plus, Pencil, ArrowRight, AlertCircle, ClipboardList,
  XCircle, Hourglass, Info, Save
} from "lucide-react";
import Header from "../../components/student/Header";
import Sidebar from "../../components/student/Sidebar";
import AcademicFooter from "../../components/shared/AcademicFooter";
import { getCurrentTraining } from "../../services/dailyTrainingLogs";
import { getActiveStudentId } from "../../services/studentTrainingEligibility";
import { useApi } from "../../api/useApi";
import { fetchCurrentTraining, fetchAttendance, fetchProfile } from "../../api/student";

const STORE = "cis-student-training-reports-v1";
const demoReports = [
  { id:"weekly-1", title:"التقرير الأسبوعي 1", from:"2026/12/15", to:"2026/12/21", submitted:"2026/12/21", hours:20, status:"approved", tasks:"تعرفت على بيئة العمل وأدوات الفريق، وراجعت متطلبات النظام مع المشرف. شاركت في إعداد مخطط قاعدة البيانات وتوثيق الجداول والعلاقات بينها، وتدرّبت على كتابة استعلامات استخراج البيانات واختبار نتائجها.", file:"التقرير_الأسبوعي_1.pdf", size:"1.4 MB", review:"تم اعتماد التقرير الأسبوعي. استمر في توثيق المهام والمهارات المكتسبة في التقارير القادمة." },
  { id:"weekly-2", title:"التقرير الأسبوعي 2", from:"2026/12/22", to:"2026/12/28", submitted:"2026/12/28", hours:20, status:"pending", tasks:"شاركت في تطوير واجهات النظام واختبار وظائفها، وتابعت ملاحظات المشرف.", file:"التقرير_الأسبوعي_2.pdf", size:"1.2 MB", review:"" },
  { id:"weekly-3", title:"التقرير الأسبوعي 3", from:"2026/12/29", to:"2027/01/04", submitted:"2027/01/04", hours:20, status:"revision", tasks:"أجريت تصميم واجهات إدارة المستخدمين، وكتبت استعلامات لقاعدة البيانات، واختبرت عمليات إضافة السجلات وتعديلها بالتعاون مع المشرف.", file:"التقرير_الأسبوعي_3.pdf", size:"1.2 MB", review:"يرجى إضافة تفاصيل المهام المنفذة." },
];
const demoAttendance = [
  ["2026/12/15","الثلاثاء","present",4],["2026/12/16","الأربعاء","present",4],
  ["2026/12/17","الخميس","excused",0],["2026/12/20","الأحد","present",4],
  ["2026/12/21","الإثنين","absent",0],
];
const inputClass="h-11 w-full rounded-lg border border-[#D5DCE7] bg-white px-3 text-sm outline-none focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/10";
const statusText={approved:"معتمد",pending:"بانتظار المراجعة",revision:"مطلوب تعديل"};
function getReports(studentId) {
  try {
    const all=JSON.parse(localStorage.getItem(STORE)||"{}");
    if (Array.isArray(all[String(studentId)])) return all[String(studentId)];
  } catch {}
  return demoReports;
}
function saveReports(studentId, reports) {
  try {
    const all=JSON.parse(localStorage.getItem(STORE)||"{}");
    all[String(studentId)]=reports;
    localStorage.setItem(STORE,JSON.stringify(all));
    return true;
  } catch { return false; }
}
function StatusPill({status}) {
  const style=status==="approved"?"bg-emerald-100 text-emerald-700":status==="revision"?"bg-rose-100 text-rose-700":"bg-amber-100 text-amber-700";
  return <span className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold ${style}`}>{status==="approved"&&<Check size={13}/ >}{statusText[status]||status}</span>;
}
function InfoField({label,value}) { return <div><p className="mb-2 text-xs text-[#7A8494]">{label}</p><p className="text-sm font-bold text-[#202B3D]">{value||"—"}</p></div>; }
export default function TrainingProfile() {
  const navigate=useNavigate(), location=useLocation();
  const profileState=useApi(fetchProfile,[]);
  const liveState=useApi(fetchCurrentTraining,[]);
  const attendanceState=useApi(fetchAttendance,[]);
  const training=liveState.data||getCurrentTraining();
  const profile=profileState.data;
  const studentId=String(profile?.university_id||getActiveStudentId()||"student");
  const query=new URLSearchParams(location.search);
  const tab=query.get("tab")||"attendance";
  const reportId=query.get("report");
  const mode=query.get("mode");
  const [reports,setReports]=useState(()=>getReports(studentId));
  const [form,setForm]=useState({title:"",from:"",to:"",hours:"",tasks:"",file:null});
  const [notice,setNotice]=useState("");
  useEffect(()=>setReports(getReports(studentId)),[studentId]);
  const setView=(nextTab, extra={})=>{
    const params=new URLSearchParams({tab:nextTab,...extra});
    navigate(`/student/training-profile?${params.toString()}`);
    setNotice("");
  };
  const currentReport=reports.find(r=>String(r.id)===String(reportId));
  const completed=Number(training?.completedHours)||0;
  const required=Number(training?.requiredHours)||120;
  const status=training?.status||"not_started";
  const attendanceRows=attendanceState.data?.daily_breakdown?.filter(x=>x.is_working_day).map(x=>({
    date:String(x.date||"").replaceAll("-","/"),
    day:new Intl.DateTimeFormat("ar",{weekday:"long"}).format(new Date(`${x.date}T12:00:00`)),
    state:x.status_code==="present"?"present":x.status_code==="excused"?"excused":"absent",
    hours:Number(x.hours)||0
  })) || training?.attendanceRecords?.map(x=>({date:x.date,day:new Intl.DateTimeFormat("ar",{weekday:"long"}).format(new Date(`${x.date}T12:00:00`)),state:x.status,hours:Number(x.hours)||0})) || demoAttendance.map(([date,day,state,hours])=>({date,day,state,hours}));
  const reportTitle=mode==="add"?"إضافة تقرير":mode==="edit"?"تعديل التقرير":"تفاصيل التقرير";
  const openForm=(kind,report)=>{
    setForm(report?{title:report.title,from:report.from,to:report.to,hours:String(report.hours||""),tasks:report.tasks||"",file:null}:{title:"",from:"",to:"",hours:"",tasks:"",file:null});
    setView("reports",kind==="add"?{mode:"add"}:{mode:"edit",report:report.id});
  };
  const submitReport=()=>{
    if(!form.title.trim()||!form.from||!form.to||!form.hours||!form.tasks.trim()){setNotice("يرجى تعبئة جميع الحقول المطلوبة.");return;}
    if(form.from>form.to){setNotice("تاريخ البداية يجب ألا يكون بعد تاريخ النهاية.");return;}
    const existing=mode==="edit"?currentReport:null;
    const updated={id:existing?.id||`report-${Date.now()}`,title:form.title,from:form.from,to:form.to,submitted:new Date().toISOString().slice(0,10).replaceAll("-","/"),hours:Number(form.hours),status:"pending",tasks:form.tasks,file:form.file?.name||existing?.file||"",size:form.file?`${(form.file.size/1024/1024).toFixed(1)} MB`:existing?.size||"",review:""};
    const next=existing?reports.map(r=>r.id===existing.id?updated:r):[...reports,updated];
    if(!saveReports(studentId,next)){setNotice("تعذر حفظ التقرير في المتصفح.");return;}
    setReports(next);setView("reports");setNotice("تم إرسال التقرير بنجاح، وهو الآن بانتظار المراجعة.");
  };
  const downloadReport=(report)=>{
    const content=`${report.title}\nالفترة: ${report.from} - ${report.to}\nالساعات المنجزة: ${report.hours}\n\nالمهام والمهارات المكتسبة:\n${report.tasks}`;
    const url=URL.createObjectURL(new Blob([content],{type:"text/plain;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=(report.file||`${report.title}.txt`).replace(/\.pdf$/i,".txt");a.click();URL.revokeObjectURL(url);
  };
  const progress=required?Math.min(100,Math.round(completed/required*100)):0;
  const notStarted=status==="not_started";
  const finished=status==="completed";
  const detailMode=Boolean(reportId)&&!mode;
  return <div dir="rtl" className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#1E293B]">
    <Sidebar/>
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden"><Header/>
      <main className="student-page-main min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-[#F8FAFC] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 xl:px-[40px] xl:pb-[40px] xl:pt-[14px]">
        <div className="mx-auto w-full max-w-[1240px]">
          <nav aria-label="مسار التنقل" className="mb-2 flex items-center gap-[7px] text-[11px] font-medium sm:text-[12px] xl:mb-[5px] xl:text-[13px] tadreeb-page-breadcrumb">
            <button type="button" onClick={() => navigate("/student/dashboard")} className="text-[#64748B] hover:text-[#103B9B]">الرئيسية</button>
            <span className="text-[#94A3B8]">›</span>
            <span className="font-bold text-[#103B9B]">تدريبي</span>
            {(detailMode || mode) && <><span className="text-[#94A3B8]">›</span><span className="font-bold text-[#103B9B]">التقارير</span></>}
          </nav>
          <header className="mb-5 text-right">
            <h1 className="m-0 text-[23px] font-bold leading-[34px] text-[#172033] sm:text-[25px] xl:text-[28px] xl:leading-[40px]">{detailMode?"تفاصيل التقرير":mode?reportTitle:"تدريبي"}</h1>
            <p className="m-0 mt-[2px] text-[13px] leading-[22px] text-[#64748B] sm:text-[14px]">{detailMode&&currentReport?`${currentReport.title} · ${training?.organization||"جهة التدريب"}`:mode&&currentReport?`${currentReport.title} · تاريخ التسليم: ${currentReport.submitted||"—"}`:"تابع حضورك، وتقاريرك وتقييمك في مكان واحد"}</p>
          </header>
          {training && !notStarted && <section className="mb-5 rounded-xl border border-[#E1E6ED] bg-white px-6 py-5">
            {finished&&<div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-800"><div><p className="font-bold">اكتمل تدريبك بنجاح</p><p className="mt-1 text-xs">تم إنهاء التدريب واعتماد ساعاتك، شهادتك جاهزة للاستعراض والتحميل.</p></div><button onClick={()=>navigate("/student/certificate")} className="rounded-lg bg-[#103B9B] px-5 py-3 text-sm font-bold text-white">عرض الشهادة</button></div>}
            <div className="grid items-center gap-5 md:grid-cols-[1fr_1fr_1.2fr_1fr_auto]">
              <InfoField label="الجهة" value={training.organization||"شركة التدريب"}/>
              <InfoField label="التخصص" value={training.major||profile?.specialization_name||"—"}/>
              <div><div className="mb-2 flex justify-between gap-2 text-xs"><span>الساعات المنجزة: {completed} / {required}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className={`h-full rounded-full ${finished?"bg-emerald-500":"bg-[#103B9B]"}`} style={{width:`${progress}%`}}/></div></div>
              <div><p className="mb-2 text-xs text-[#7A8494]">حالة التدريب</p><span className={`rounded-lg px-3 py-2 text-xs font-bold ${finished?"bg-emerald-100 text-emerald-700":"bg-cyan-50 text-cyan-700"}`}>{finished?"منتهٍ":"جارٍ"}</span></div>
              <button onClick={()=>window.location.href="mailto:"} className="inline-flex items-center gap-2 rounded-lg border border-[#103B9B] px-4 py-2.5 text-xs font-bold text-[#103B9B]"><Mail size={15}/>مراسلة الجهة</button>
            </div>
          </section>}
          {notStarted&&!mode&&!detailMode&&<section className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-[#E1E6ED] bg-white p-8 text-center"><div className="mb-5 rounded-full bg-blue-50 p-5 text-[#103B9B]"><ClipboardList size={34}/></div><h2 className="text-xl font-bold">لم يبدأ تدريبك بعد</h2><p className="mt-3 max-w-md text-sm leading-7 text-[#8993A2]">بعد قبول طلبك ستظهر هنا متابعة الحضور والتقارير والتقييم.</p><button
              data-tadreeb-motion="button"
              type="button"
              onClick={() => navigate("/student/applications")}
              className="mt-6 inline-flex h-[44px] items-center justify-center rounded-[10px] border border-[#103B9B] bg-white px-6 text-[13px] font-semibold text-[#103B9B] transition-all duration-200 ease-out hover:-translate-y-px hover:bg-[#F0F4FF] hover:shadow-[0_6px_16px_rgba(9,55,154,.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103B9B] active:translate-y-0 motion-reduce:transform-none"
            >عرض حالة طلبي</button></section>}
          {training&&!notStarted&&!mode&&!detailMode&&<>
            <div className="mb-5 flex w-fit gap-1 rounded-xl border border-[#E1E6ED] bg-white p-1">
              {[["attendance","الحضور"],["reports","التقارير"],["evaluation","التقييم"]].map(([key,label])=><button key={key} onClick={()=>setView(key)} className={`min-w-[90px] border-b-[3px] px-4 py-3 text-sm ${tab===key?"border-[#103B9B] font-bold text-[#103B9B]":"border-transparent text-[#6B7280]"}`}>{label}</button>)}
            </div>
            {tab==="attendance"&&<>
              <div className="mb-5 rounded-xl bg-[#EEF2FF] px-5 py-4 text-right text-xs text-[#103B9B]"><Info className="ml-2 inline" size={16}/>سجل الحضور للقراءة فقط، وتقوم جهة التدريب بتسجيله.</div>
              <section className="overflow-hidden rounded-xl border border-[#E1E6ED] bg-white">
                <div className="grid grid-cols-4 bg-[#FBFCFD] px-5 py-4 text-xs font-semibold text-[#7A8494]"><span>التاريخ</span><span>اليوم</span><span>الحالة</span><span>الساعات</span></div>
                {attendanceRows.map((r,i)=><div key={`${r.date}-${i}`} className="grid grid-cols-4 items-center border-t border-slate-50 px-5 py-5 text-sm"><span>{r.date}</span><span>{r.day}</span><span><span className={`rounded-lg px-3 py-2 text-xs font-bold ${r.state==="present"?"bg-emerald-100 text-emerald-700":r.state==="excused"?"bg-amber-100 text-amber-700":"bg-rose-100 text-rose-700"}`}>{r.state==="present"?"حاضر":r.state==="excused"?"غائب بعذر":"غائب"}</span></span><span>{r.hours} ساعات</span></div>)}
              </section>
            </>}
            {tab==="reports"&&<><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">تقارير التدريب</h2><button onClick={()=>openForm("add")} className="inline-flex items-center gap-2 rounded-lg bg-[#103B9B] px-4 py-3 text-sm font-bold text-white"><Plus size={16}/>إضافة تقرير</button></div>
              <div className="space-y-4">{reports.map(report=><section key={report.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E1E6ED] bg-white p-5"><div className="flex items-center gap-4"><span className="rounded-xl bg-blue-50 p-3 text-[#103B9B]"><FileText size={22}/></span><div><h3 className="font-bold">{report.title}</h3><p className="mt-1 text-xs text-[#8993A2]">تاريخ التسليم: {report.submitted||"—"}</p>{report.status==="revision"&&<p className="mt-2 text-xs text-rose-700">{report.review}</p>}</div></div><div className="flex flex-wrap items-center gap-3"><StatusPill status={report.status}/><button onClick={()=>setView("reports",{report:report.id})} className="rounded-lg border border-[#103B9B] px-4 py-2 text-sm font-bold text-[#103B9B]">عرض</button>{report.status==="revision"&&<button onClick={()=>openForm("edit",report)} className="rounded-lg border border-[#103B9B] px-4 py-2 text-sm font-bold text-[#103B9B]">تعديل التقرير</button>}</div></section>)}</div>
            </>}
            {tab==="evaluation"&&<><p className="mb-5 text-sm text-[#8993A2]">تقييم جهة التدريب والمشرف والنتيجة النهائية.</p><div className="grid gap-5 md:grid-cols-2">{[{title:"تقييم جهة التدريب",value:training.evaluation?.score?`${training.evaluation.score}/5`:"بانتظار التقييم",note:training.evaluation?.note||"سيظهر تقييم جهة التدريب بعد اعتماده."},{title:"تقييم التدريب الميداني",value:training.evaluation?.scores?"تم التقييم":"بانتظار التقييم",note:training.evaluation?.note||"سيتم عرض نتيجة التقييم وملاحظات المشرف هنا."}].map(x=><section key={x.title} className="rounded-xl border border-[#E1E6ED] bg-white p-6"><h3 className="font-bold">{x.title}</h3><p className="mt-5 text-2xl font-bold text-[#103B9B]">{x.value}</p><p className="mt-3 text-sm leading-7 text-[#64748B]">{x.note}</p></section>)}</div><div className="mt-5 rounded-xl bg-[#EEF2FF] p-4 text-sm text-[#103B9B]"><Info className="ml-2 inline" size={16}/>نتيجة التقييم النهائية تعتمد بعد إدخال واعتماد تقييمات جهة التدريب والكلية.</div></>}
          </>}
          {(detailMode||mode)&&<section className="rounded-xl border border-[#E1E6ED] bg-white p-6 sm:p-8">
            {detailMode&&(!currentReport?<p>التقرير غير موجود.</p>:<><div className="mb-6 flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{currentReport.title}</h2><StatusPill status={currentReport.status}/></div><div className="grid gap-5 sm:grid-cols-3"><InfoField label="الفترة التدريبية" value={`${currentReport.from} – ${currentReport.to}`}/><InfoField label="الساعات المنجزة" value={`${currentReport.hours} ساعة`}/><InfoField label="تاريخ التسليم" value={currentReport.submitted}/></div><h3 className="mt-8 font-bold">المهام والمهارات المكتسبة</h3><p className="mt-4 text-sm leading-8 text-[#64748B]">{currentReport.tasks}</p><h3 className="mt-8 font-bold">المرفقات</h3><div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F8FAFC] p-4"><span className="text-sm text-[#103B9B]">{currentReport.file||"لا يوجد مرفق"}</span><button onClick={()=>downloadReport(currentReport)} className="rounded-lg border border-[#DCE3ED] bg-white px-4 py-2 text-sm font-bold text-[#103B9B]"><Download className="ml-2 inline" size={15}/>تحميل المرفق</button></div>{currentReport.review&&<div className={`mt-6 rounded-lg p-5 ${currentReport.status==="approved"?"bg-emerald-50 text-emerald-800":"bg-rose-50 text-rose-800"}`}><b>مراجعة المشرف</b><p className="mt-2 text-sm leading-7">{currentReport.review}</p></div>}</>)}
            {mode&&<><div className="mb-5 flex items-center gap-2 rounded-lg bg-amber-50 p-4 text-sm text-amber-800"><AlertCircle size={18}/>{mode==="edit"?"مطلوب تعديل التقرير: يرجى تحديث التفاصيل وفق ملاحظة المشرف.":"وثّق تقريرك الأسبوعي في شركة التدريب، ثم أرسله للمراجعة."}</div><div className="space-y-5">
              <label className="block text-sm font-bold">عنوان التقرير *<input className={`${inputClass} mt-2`} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="مثال: التقرير الأسبوعي 4"/></label>
              <div className="grid gap-4 sm:grid-cols-3"><label className="text-sm font-bold">من تاريخ *<input type="date" className={`${inputClass} mt-2`} value={form.from} onChange={e=>setForm({...form,from:e.target.value})}/></label><label className="text-sm font-bold">إلى تاريخ *<input type="date" className={`${inputClass} mt-2`} value={form.to} onChange={e=>setForm({...form,to:e.target.value})}/></label><label className="text-sm font-bold">الساعات المنجزة *<input type="number" min="0" className={`${inputClass} mt-2`} value={form.hours} onChange={e=>setForm({...form,hours:e.target.value})} placeholder="20 ساعة"/></label></div>
              <label className="block text-sm font-bold">المهام والمهارات المكتسبة *<textarea rows="5" className="mt-2 w-full rounded-lg border border-[#D5DCE7] p-3 text-sm outline-none focus:border-[#103B9B]" value={form.tasks} onChange={e=>setForm({...form,tasks:e.target.value})} placeholder="اكتب ملخصًا للمهام التي أنجزتها وما تعلمته خلال هذا الأسبوع."/></label>
              <div className="rounded-lg border border-[#E1E6ED] p-5"><p className="mb-3 text-sm font-bold">المرفقات (PDF بحد أقصى 5 ميجابايت)</p><input type="file" accept="application/pdf" onChange={e=>{const file=e.target.files?.[0];if(file&&(file.type!=="application/pdf"||file.size>5*1024*1024)){setNotice("يُسمح بملف PDF لا يتجاوز 5 ميجابايت.");e.target.value="";return;}setForm({...form,file});}}/><p className="mt-2 text-xs text-[#8993A2]">{form.file?.name||currentReport?.file||"لم يتم اختيار ملف"}</p></div>
              {notice&&<p role="alert" className="text-sm text-rose-700">{notice}</p>}
              <div className="flex justify-end gap-3"><button onClick={()=>setView("reports")} className="rounded-lg border px-5 py-3 text-sm font-bold">إلغاء</button><button onClick={submitReport} className="rounded-lg bg-[#103B9B] px-5 py-3 text-sm font-bold text-white"><Save className="ml-2 inline" size={16}/>{mode==="edit"?"حفظ وإعادة الإرسال":"إرسال التقرير"}</button></div>
            </div></>}
            <button onClick={()=>setView("reports")} className="mt-7 inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-bold text-[#103B9B]"><ArrowRight size={16}/>العودة إلى التقارير</button>
          </section>}
          {notice&&!mode&&<p role="status" className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
          <AcademicFooter audience="student"/>
        </div>
      </main>
    </div>
  </div>;
}
