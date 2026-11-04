import { getTrainees, getTrainee, setAttendance, reviewLog, subscribeTrainees } from './traineesStore';
const KEY='cis-provider-daily-logs-v1';
const EVENT='cis-provider-daily-logs-updated';
const EVENT_ATT='cis-provider-attendance-v1';
const today='2025-12-18'; // Reference date shown in supplied design; demo mode only.
export const DISPLAY_DATE=today;
const tasks=['تنظيف بيانات المبيعات','فحص مسارات الشبكة','تصميم نموذج تسجيل الدخول','كتابة استعلامات SQL','ضبط أجهزة إنترنت الأشياء','ربط النموذج بقاعدة البيانات','صيانة أجهزة المكتب','إعداد تقرير تحليل البيانات'];
const rows=()=>{
 const trainees=getTrainees();
 return Array.from({length:258},(_,i)=>{
 const t=trainees[i%Math.max(1,trainees.length)];
 const status=i<7?'pending':i===7?'revision':'approved';
 return {id:`daily-${i+1}`,traineeId:t?.id||'',name:t?.name||'متدرب',date:i<7?'2025-12-'+(i<4?'18':'17'):'2025-12-'+String(18-Math.floor((i-7)/20)%17).padStart(2,'0'),title:tasks[i%tasks.length],hours:6,status,description:'أنجزت المهمة وفق الخطة الأسبوعية مع توثيق الخطوات.\nتمت مراجعة العمل مع المشرف الميداني.',attachment:`log-${1069+i}.png`,reviewNote:i===7?'يرجى توضيح خطوات تنفيذ المهمة وإرفاق النتيجة.':''};
 });
};
function emit(){window.dispatchEvent(new Event(EVENT));}
export function getDailyLogs(){try{const v=localStorage.getItem(KEY);return v===null?rows():JSON.parse(v);}catch{return rows();}}
export function subscribeDailyLogs(fn){window.addEventListener(EVENT,fn);const s=(e)=>{if(e.key===KEY)fn();};window.addEventListener('storage',s);return ()=>{window.removeEventListener(EVENT,fn);window.removeEventListener('storage',s);};}
export function saveDailyLogDecision(id,decision,note=''){
 if(!['approved','revision'].includes(decision))return {ok:false,message:'قرار غير صالح'};
 if(decision==='revision'&&!note.trim())return {ok:false,message:'اكتب ملاحظة توضح المطلوب تعديله'};
 const data=getDailyLogs(), current=data.find(r=>r.id===id);
 if(!current)return {ok:false,message:'السجل غير موجود'};
 const next=data.map(r=>r.id===id?{...r,status:decision,reviewNote:note.trim()}:r);
 try{localStorage.setItem(KEY,JSON.stringify(next));emit();return {ok:true};}catch{return {ok:false,message:'تعذر الحفظ'};}
}
export function getAttendanceRows(){
 const list=getTrainees().slice(0,11);
 return list.map((t,i)=>{
  const record=(t.attendanceRecords||[]).find(r=>r.date===today);
  const status=record?.status||(i===1?'late':[3,9].includes(i)?'absent':'present');
  return {id:t.id,name:t.name,opportunity:t.opportunity,status,inTime:record?.inTime??(status==='absent'?'':i===1?'08:45':i===2?'08:20':'08:30'),outTime:record?.outTime??(status==='absent'?'':'15:30'),rate:record?.rate??t.attendance??92};
 });
}
export function saveAttendanceRow(id,value){return setAttendance(id,{date:today,...value});}
export function downloadAttendanceCSV(items){
 const safe=(v)=>{const str=String(v??'');return '"'+str.replace(/^\s*[=+@-]/,"'$&").replace(/"/g,'""')+'"';};
 const content='\uFEFF'+items.map(row=>row.map(safe).join(',')).join('\r\n');
 const blob=new Blob([content],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='provider-attendance-logs.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
