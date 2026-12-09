/* CDSTUHUE static dashboard. No third-party analytics, no client-side credentials. */
(() => {
'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const E = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fold = value => String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const pretty = new Intl.NumberFormat('vi-VN');
const DATE = d => {if(!d)return 'Chưa cập nhật';const p=Date.parse(d);return Number.isFinite(p)?new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(p):String(d)};
const PROCEDURES={
 'chinh-thuc':{title:'Chuyển sinh hoạt chính thức',short:'Sinh hoạt chính thức',help:'Tra cứu hướng dẫn, hồ sơ và tình huống vướng mắc đã được duyệt công khai.',icon:'⇄'},
 'tam-thoi':{title:'Chuyển sinh hoạt tạm thời',short:'Sinh hoạt tạm thời',help:'Tra cứu hướng dẫn và hỏi đáp liên quan đến chuyển sinh hoạt tạm thời.',icon:'◷'},
 'nhan-xet':{title:'Lấy ý kiến nhận xét nơi cư trú',short:'Nhận xét nơi cư trú',help:'Tra cứu hướng dẫn, câu hỏi và tình huống về lấy ý kiến nhận xét nơi cư trú.',icon:'☷'},
 'dang-phi':{title:'Thu, nộp đảng phí',short:'Thu nộp đảng phí',help:'Thống kê tổng hợp theo kỳ và giải đáp vướng mắc đảng phí; chỉ hiển thị bản đã duyệt.',icon:'▣'}
};
const GROUPS={tthc:{name:'TTHC',full:'Thủ tục hành chính',icon:'▣'},stdv:{name:'STDV',full:'Sổ tay Đảng viên',icon:'◷'},csdl:{name:'CSDL 4.0',full:'Cơ sở dữ liệu 4.0',icon:'▥'}};
const demoQA=[
{id:'VD001',group:'tthc',topic:'Giới thiệu chức năng',question:'Làm thế nào để tra cứu một câu hỏi về TTHC trên website?',answer:'Mở mục Hỏi – đáp TTHC ở thanh menu. Gõ từ khóa vào ô tìm kiếm để lọc câu hỏi. Bạn có thể bấm vào một kết quả để đọc câu trả lời. Đây chỉ là nội dung minh họa giao diện.',keywords:'tìm kiếm; hướng dẫn; TTHC',updated:'2026-10-23',demo:true},
{id:'VD002',group:'tthc',topic:'Kiểm duyệt công khai',question:'Làm sao phân biệt thông tin công khai và ghi chú nội bộ?',answer:'Website chỉ sử dụng bản xuất từ tab WEB_PUBLISH. Nội dung câu hỏi và câu trả lời từ các tab nguồn được xuất bản khi mã QA tương ứng có trạng thái ĐÃ DUYỆT. Các cột nguồn Messages nội bộ không được xuất.',keywords:'phê duyệt; công khai; nguồn',updated:'2026-10-23',demo:true},
{id:'VD003',group:'stdv',topic:'Tra cứu theo nhóm',question:'Làm sao chỉ xem các câu hỏi thuộc Sổ tay Đảng viên?',answer:'Chọn Hỏi – đáp Sổ tay ĐV ở menu hoặc bấm vào thẻ STDV trong mục tổng quan. Bộ lọc sẽ chỉ hiển thị dữ liệu thuộc đúng nhóm. Đây là ví dụ minh họa giao diện.',keywords:'Sổ tay; bộ lọc; câu hỏi',updated:'2026-10-23',demo:true},
{id:'VD004',group:'stdv',topic:'Chia sẻ câu hỏi',question:'Có thể gửi đường dẫn trực tiếp đến một câu hỏi không?',answer:'Có thể gửi URL chứa mã câu hỏi cho đồng nghiệp. Khi mở URL, website sẽ điều hướng tới câu hỏi tương ứng nếu nội dung đã được công khai.',keywords:'chia sẻ; đường dẫn; URL',updated:'2026-10-23',demo:true},
{id:'VD005',group:'csdl',topic:'Đồng bộ nội dung',question:'Website lấy các câu hỏi mới ở đâu?',answer:'Google Sheet Hỗ trợ kỹ thuật CDSTUHUE là nguồn gốc. Cơ chế Apps Script tạo JSON chỉ từ các mã QA được duyệt công khai, sau đó GitHub Actions cập nhật website theo lịch. Đây chỉ là mô tả hệ thống đồng bộ, không phải hướng dẫn nghiệp vụ CSDL 4.0.',keywords:'đồng bộ; Google Sheet; CSDL',updated:'2026-10-23',demo:true},
{id:'VD006',group:'csdl',topic:'Quản lý xuất bản',question:'Khi thu hồi quyền công khai, nội dung có biến mất khỏi website?',answer:'Đổi trạng thái sang TẠM ẨN hoặc CHỜ DUYỆT trong WEB_PUBLISH; từ lần xuất bản JSON tiếp theo, mục đó sẽ không có trong dữ liệu mới. Bản đã phát hành trên Internet hoặc đã được lưu trong bộ nhớ đệm có thể tồn tại; tránh duyệt thông tin nhạy cảm.',keywords:'thu hồi; ẩn; cập nhật',updated:'2026-10-23',demo:true}
];
// Snapshot only for local interactive demo. Never treated as verified/public/live data.
const demoFinance={period:'THÁNG MẪU',observedAt:'Ví dụ giả lập',source:'Dữ liệu giả lập để thử giao diện — không phải nguồn TTHC',reportRecords:1240,notDeclared:318,waitingApproval:47,waitingPayment:83,bankGroups:[{name:'Đảng bộ trực thuộc Trung ương',accounts:4},{name:'Đảng bộ cơ sở',accounts:24},{name:'Đảng bộ trực thuộc cơ sở',accounts:41},{name:'Đảng bộ bộ phận',accounts:8},{name:'Chi bộ',accounts:186}],notes:'Toàn bộ số liệu ví dụ là giả lập. Không phản ánh dữ liệu thực tế tại Huế và không được dùng làm báo cáo.'};
const demoProgress=[
{unit:'Đơn vị minh họa A',procedure:'chinh-thuc',progress:85,received:15,completed:12,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa B',procedure:'chinh-thuc',progress:62,received:10,completed:6,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa C',procedure:'chinh-thuc',progress:28,received:8,completed:2,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa A',procedure:'tam-thoi',progress:74,received:8,completed:6,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa B',procedure:'tam-thoi',progress:49,received:9,completed:3,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa C',procedure:'tam-thoi',progress:12,received:2,completed:0,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa A',procedure:'nhan-xet',progress:93,received:20,completed:18,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa B',procedure:'nhan-xet',progress:61,received:14,completed:9,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa C',procedure:'nhan-xet',progress:41,received:7,completed:3,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa A',procedure:'dang-phi',progress:98,received:170,completed:163,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa B',procedure:'dang-phi',progress:79,received:125,completed:99,updated:'2026-10-23',public:true,demo:true},
{unit:'Đơn vị minh họa C',procedure:'dang-phi',progress:54,received:88,completed:47,updated:'2026-10-23',public:true,demo:true}
];
const MENU_DEFAULTS={'overview':true,'finance':false,'units':false,
 'chinh-thuc':false,'tam-thoi':false,'nhan-xet':false,'dang-phi':false,
 'qa-all':true,'qa-tthc':true,'qa-stdv':true,'qa-csdl':true,
 'resources':false,'reports':false,'guide':false,'assistant':true};
const state={menu:{...MENU_DEFAULTS},menuReady:true,pendingView:null,qa:[],qaLoading:true,qaLoadError:false,progress:[],finance:null,stats:null,report:null,statsCheck:'checking',paymentArchive:null,paymentHistory:[],paymentQuery:'',paymentStatus:'all',paymentSort:'rank',view:'overview',filter:'',query:'',unitQuery:'',sort:'default',page:0,generatedAt:'',demo:false,local:false,loadError:null};
const NAV_FALLBACK=['overview','qa-all','qa-tthc','qa-stdv','qa-csdl',
  'resources','reports','guide','units','chinh-thuc','tam-thoi','nhan-xet','dang-phi'];
// Approved aggregate report and existing procedure guides; never reopen legacy ranking/progress.
const PUBLIC_SNAPSHOT_AND_QA_ONLY=true;
const REPORT_VIEWS=new Set(['overview']);
function viewAllowed(id){
 if(id==='tthc-stats'||id==='bank-stats')return false;
 return id==='closed'||(id!=='assistant'&&
 (!PUBLIC_SNAPSHOT_AND_QA_ONLY||REPORT_VIEWS.has(id)||id.startsWith('qa-'))&&
 Object.prototype.hasOwnProperty.call(MENU_DEFAULTS,id)&&
 (id==='overview'||state.menu[id]===true));
}
function firstVisibleView(){return NAV_FALLBACK.find(id=>viewAllowed(id))||'closed';}
function procedureMenu(){
 const entries=Object.entries(PROCEDURES).filter(([id])=>viewAllowed(id));
 const nav=$('#procedureNav'),group=$('#procedureMenuGroup');
 if(!nav||!group)return;
 nav.innerHTML=entries.map(([id,item])=>'<button type="button" class="nav-link" data-view="'+E(id)+'"><span class="nav-ico">'+E(item.icon)+'</span><span>'+E(item.title)+'</span></button>').join('');
 nav.hidden=!entries.length;group.hidden=!entries.length;
}
function applyMenuVisibility(){
 $$('[data-view]').forEach(el=>{
  const allowed=viewAllowed(el.dataset.view);el.hidden=!allowed;
  if(allowed)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden','true');
 });
 for(const [navID,groupID] of [['mainNav','coreMenuGroup'],['qaNav','qaMenuGroup'],
  ['utilityNav','utilityMenuGroup']]){
  const nav=$('#'+navID),heading=$('#'+groupID);
  if(!nav||!heading)continue;
  const anyVisible=$$('[data-view]',nav).some(el=>!el.hidden);
  nav.hidden=!anyVisible;heading.hidden=!anyVisible;
 }
 // An information card whose only destination is disabled must disappear too.
 $$('#page .category-grid > .panel').forEach(card=>{
  const links=$$('[data-view]',card);
  if(links.length&&links.every(link=>!viewAllowed(link.dataset.view)))card.hidden=true;
 });
 document.body.classList.remove('menu-loading');
 const helper=$('#openAssistant'),panel=$('#assistantWrap');
 for(const launcher of [helper,$('#assistantMobileFab')]){
  if(launcher)launcher.hidden=state.menu.assistant!==true;
 }
 if(panel&&state.menu.assistant!==true)panel.classList.add('hidden');
 if(state.menu.reports!==true)
  $$('[data-action="export-qa"],[data-action="export-progress"],[data-action="export-finance"]').forEach(el=>el.hidden=true);
 document.body.classList.remove('menu-loading');
}
const published = ()=>(state.demo?demoQA:state.qa).filter(x=>state.menu['qa-'+x.group]===true);
const progress = ()=>(state.demo?demoProgress:state.progress).filter(x=>state.menu[x.procedure]===true);
const finance = ()=>state.demo?demoFinance:state.finance;
const qgroup = item => ({'QA TTHC':'tthc','QA STDV':'stdv','QA CSDL 4.0':'csdl'}[item?.group]||item?.group||'');
const safeUrl = url => {try{const u=new URL(String(url||''));return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return''}};
/* Keep approved source data unchanged; hide only our own publishing links from public QA. */
function cleanPublishedQA(value){
 let out=String(value||'');
 const prelude=/(?:Xem toàn bộ các bước theo vai trò, nút thao tác và hai quy trình còn lại tại:|Hướng dẫn đầy đủ từng vai trò và nút bấm:|Hướng dẫn đầy đủ:|Xem hướng dẫn và trường hợp Bộ Ngoại giao tại|Xem bảng minh họa gọn:)\s*(?=https?:\/\/(?:ken1412-prog\.github\.io|github\.com))/gi;
 out=out.replace(prelude,'');
 out=out.replace(/https?:\/\/(?:ken1412-prog\.github\.io\/cdstuhue-tthc|github\.com\/ken1412-prog\/cdstuhue-tthc)\/[^\s]*/gi,'');
 return out.split('\n').map(line=>line.trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
window.CDSTUHUE_CLEAN_QA=cleanPublishedQA;
const normQA = item=>{const id=String(item.id||'').trim(),base={id,group:qgroup(item),topic:String(item.topic||'').trim(),question:String(item.question||'').trim(),answer:String(item.answer||'').trim(),keywords:String(item.keywords||''),alternatives:String(item.alternatives||''),updated:String(item.updated||''),sourceUrl:safeUrl(item.sourceUrl),publicNote:String(item.publicNote||'')};const current=!window.location.search.includes('demo=1')&&base.group==='tthc'?window.CDSTUHUE_TTHC_CORRECTIONS?.[id]:null;const prev=current?{...base,question:String(current.question||base.question),answer:String(current.answer||base.answer),updated:String(current.updated||'2026-11-05')}:base;const v36=window.CDSTUHUE_V36_QA?.revisions?.[id];const merged=!state.demo&&v36?{...prev,...v36}:prev;const dec=!state.demo?window.CDSTUHUE_STDV_DEC2026?.revisions?.[id]:null;const finalQA=dec?{...merged,...dec}:merged;return {...finalQA,answer:cleanPublishedQA(finalQA.answer)};};
function withV36QA(items){if(state.demo)return items;const aliases=window.CDSTUHUE_V36_QA?.mergedInto||{};const visible=items.filter(x=>!Object.prototype.hasOwnProperty.call(aliases,x.id));const add=[...(window.CDSTUHUE_V36_QA?.newItems||[]),...(window.CDSTUHUE_STDV_DEC2026?.items||[])];const known=new Set(visible.map(x=>x.id));for(const q of add){if(q.public===true&&['tthc','stdv'].includes(q.group)&&!known.has(q.id)){visible.push(normQA(q));known.add(q.id)}}return visible;}
const validProgress = item=>Boolean(item&&item.public===true&&String(item.unit||'').trim()&&PROCEDURES[item.procedure]&&Number.isFinite(Number(item.progress))&&Number(item.progress)>=0&&Number(item.progress)<=100);
// One startup/retry fetch at a time; mobile reconnects should recover without tapping ↻.
let dataLoadPromise=null,dataLoadRetryTimer=null,dataLoadRetryAttempts=0;
let firstPublicSync=true,lastStaticLoadHadError=false,liveRetryScheduled=false;
let calendarMonthAtLoad='';
const liveSourceAccepted={stats:false,qa:false,menu:false};
let pendingQuestionId=null;
function loadData(){
 if(dataLoadPromise)return dataLoadPromise;
 dataLoadPromise=loadDataCore().finally(()=>{dataLoadPromise=null});
 return dataLoadPromise;
}
function scheduleDataLoadRecovery(){
 if(dataLoadRetryTimer||state.demo||state.local)return;
 const delay=Math.min(180000,5000*Math.pow(2,Math.min(dataLoadRetryAttempts++,5)));
 dataLoadRetryTimer=setTimeout(()=>{
  dataLoadRetryTimer=null;
  if(document.visibilityState==='visible'&&lastStaticLoadHadError)loadData();
 },delay);
}
/* Public menu defaults are a verified copy of site/data/menu.json.
   They are only public navigation flags; hidden/private sections stay disabled.
   This makes the first screen usable without waiting for any network request.
   The server's reviewed menu immediately wins when it arrives. */
async function fetchPublishedJson(path){
 const controller=typeof AbortController!=='undefined'?new AbortController():null;
 const timeout=setTimeout(()=>{if(controller)controller.abort()},9000);
 try{
  const response=await fetch(path,{cache:'no-store',...(controller?{signal:controller.signal}:{})});
  if(!response.ok)throw Error('HTTP '+response.status);
  return await response.json();
 }finally{clearTimeout(timeout)}
}
async function loadDataCore(){
 // Six independent public files load concurrently. Never make QA wait for
 // payment-history/statistics, nor force the visible menu to wait for menu.json.
 let hadError=false;
 const issues=[];
 const read=async path=>{
  try{return await fetchPublishedJson(path)}
  catch(e){hadError=true;issues.push(path+': '+String(e?.message||e));return null}
 };
 const reportTask=read('data/current-report.json').then(payload=>{
   if(payload?.schema===1&&payload?.public===true&&payload?.tthc&&payload?.bank&&payload?.payment){
    state.reportUnitDetails=payload;
    if(!state.report?.reviewed||payload.asOf>state.report.asOf){state.report=payload;updateGlobal();if(REPORT_VIEWS.has(state.view))render();}
    else if(payload.asOf===state.report.asOf&&REPORT_VIEWS.has(state.view))render();
   }
 });
 const menuTask=read('data/menu.json').then(payload=>{
  if(payload&&payload.schema===1&&payload.visible&&typeof payload.visible==='object'){
   const next={...MENU_DEFAULTS};
   for(const id of Object.keys(next)){
    if(typeof payload.visible[id]!=='boolean'){
     hadError=true;issues.push('Invalid public menu visibility');return;
    }
    next[id]=payload.visible[id];
   }
   if(!liveSourceAccepted.menu)state.menu=next;
   procedureMenu();
   if(state.pendingView){const v=state.pendingView;state.pendingView=null;state.view=viewAllowed(v)?v:firstVisibleView();}
   if(!viewAllowed(state.view))state.view=firstVisibleView();
   updateGlobal();render();
  }else if(payload!==null){hadError=true;issues.push('Invalid public menu schema')}
 });
 const qaTask=read('data/approved.json').then(payload=>{
  if(payload!==null&&(payload.schema!==1||!Array.isArray(payload.items))){
   hadError=true;issues.push('Invalid reviewed QA schema');payload=null;
  }
  if(payload&&Array.isArray(payload.items)){
   const next=payload.items.filter(x=>x&&x.public===true).map(normQA)
    .filter(x=>x.id&&x.question&&x.answer&&GROUPS[x.group]);
   const unique=new Set();
   const filtered=next.filter(x=>{if(unique.has(x.id))return false;unique.add(x.id);return true});
   if(!liveSourceAccepted.qa){
    state.qa=withV36QA(filtered);
    state.generatedAt=String(payload.generatedAt||'');
   }
   state.qaLoadError=false;
  }else{state.qaLoadError=!liveSourceAccepted.qa}
  state.qaLoading=false;
  updateGlobal();render();
  if(pendingQuestionId&&state.qa.some(x=>x.id===(window.CDSTUHUE_V36_QA?.mergedInto?.[pendingQuestionId]||pendingQuestionId))){
   const id=pendingQuestionId;pendingQuestionId=null;openQA(id);
  }
 });
 const progressTask=read('data/progress.json').then(payload=>{
  if(payload!==null&&(payload.schema!==1||!Array.isArray(payload.records))){
   hadError=true;issues.push('Invalid progress schema');return;
  }
  if(payload){
   state.progress=payload.records.filter(validProgress).map(x=>({
    unit:String(x.unit),procedure:x.procedure,progress:Number(x.progress),
    received:Number(x.received)||0,completed:Number(x.completed)||0,
    updated:String(x.updated||'')
   }));
   if(state.view==='units'||Boolean(PROCEDURES[state.view]))render();
  }
 });
 const financeTask=read('data/finance.json').then(f=>{
  if(f&&f.schema===1&&f.public===true&&f.reviewed===true&&
     Array.isArray(f.bankGroups)&&f.bankGroups.every(v=>
       typeof v.name==='string'&&Number.isInteger(v.accounts)&&v.accounts>=0)&&
     [f.reportRecords,f.notDeclared,f.waitingApproval,f.waitingPayment].every(v=>
       v==null||(Number.isInteger(v)&&v>=0))&&
     [f.reportRecords,f.notDeclared,f.waitingApproval,f.waitingPayment,
      ...f.bankGroups.map(g=>g.accounts)].some(v=>v!=null)){
   state.finance=f;
   if(state.view==='finance')render();
  }
 });
 const statsTask=read('data/stats.json').then(stats=>{
  if(!liveSourceAccepted.stats){
   if(stats?.schema===1&&stats?.public===true&&stats?.reviewed===true&&
       stats?.modules&&typeof stats.modules==='object'&&!Array.isArray(stats.modules)){
    state.stats=stats;
    state.statsCheck=stats.period===currentReportMonth()?'ready':'unavailable';
   }else if(state.statsCheck==='checking')state.statsCheck='unavailable';
  }
  updateGlobal();render();
 });
 const archiveTask=read('data/payment-history.json').then(idx=>{
  if(idx?.schema===1&&Array.isArray(idx.months)){
   state.paymentHistory=idx.months.filter(x=>x&&
     /^20\d{2}-(0[1-9]|1[0-2])$/.test(x.period)&&x.closed===true);
   if(state.view==='finance')render();
  }
 });
 await Promise.all([reportTask,menuTask,qaTask,progressTask,financeTask,statsTask,archiveTask]);
 state.local=false;
 state.loadError=issues.length?issues.join('; '):null;
 lastStaticLoadHadError=hadError;
 calendarMonthAtLoad=currentReportMonth();
 if(hadError)scheduleDataLoadRecovery();
 else{
  dataLoadRetryAttempts=0;
  if(dataLoadRetryTimer){clearTimeout(dataLoadRetryTimer);dataLoadRetryTimer=null}
 }
}

/* Live approved statistics: public Google Apps Script /exec, no manual CI.
 * GitHub Pages JSON remains fallback when the live feed is temporarily down.
 */
let liveStatsEndpointPromise=null,liveStatsPending=false,
    liveStatsPollInstalled=false,liveStatsLastCheck=0;
function readLiveStatsEndpoint(){
 if(!liveStatsEndpointPromise){
  const validEndpoint=v=>{
    if(!v||v.schema!==1)return null;
    try{
      const u=new URL(String(v.endpoint||''));
      if(u.protocol!=='https:'||u.hostname!=='script.google.com'||
        !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname))return null;
      u.search='';u.hash='';
      return u;
    }catch(_){return null;}
  };
  const config=path=>fetch(path,{
    cache:'no-store',
    ...(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function'?
      {signal:AbortSignal.timeout(7000)}:{})
  })
    .then(r=>{if(!r.ok)throw Error('Missing public endpoint config');return r.json()})
    .then(validEndpoint).catch(()=>null);
  // The QA endpoint is already public and stored in two safe configurations.
  // The backup makes live stats/QA/menu independent of the scheduled CI build.
  liveStatsEndpointPromise=config('data/online-config.json')
    .then(u=>u||config('data/questions-config.json'))
    .then(u=>{if(!u)liveStatsEndpointPromise=null;return u;})
    .catch(()=>{liveStatsEndpointPromise=null;return null;});
 }
 return liveStatsEndpointPromise;
}
function applyLiveStats(data){
 if(state.demo||state.local||!data||data.schema!==1||data.error)return false;
 if(data.public===false&&data.reviewed===false){
  // Explicit revocation is different from the live response still loading.
  state.statsCheck='not-approved';
  state.stats=null;
 }else{
  if(data.public!==true||data.reviewed!==true||!data.modules||
     typeof data.modules!=='object'||Array.isArray(data.modules))return false;
  const report=data.currentReport;
  if(report?.schema===1&&report.public===true&&report.reviewed===true&&report.reportType==='owner-approved-v4'&&Array.isArray(report.tthc?.procedures)&&report.bank&&report.payment?.city&&report.payment?.subunits){
   if(!state.report||report.asOf>=state.report.asOf){state.report=report;updateGlobal();if(REPORT_VIEWS.has(state.view))render();}
  }
  const ranked=data.modules.ranking?.records;
  if(ranked!==undefined&&(!Array.isArray(ranked)||ranked.length>46))return false;
  const oldDate=state.stats?.modules?.payment?.sourceSnapshot||'';
  const newDate=data.modules?.payment?.sourceSnapshot||'';
  if(oldDate&&newDate&&newDate<oldDate)return false;
  if(JSON.stringify(state.stats)===JSON.stringify(data)){
   liveSourceAccepted.stats=true;return true;
  }
  state.stats=data;
 }
 if(state.stats)state.statsCheck=state.stats.period===currentReportMonth()?'ready':'unavailable';
 liveSourceAccepted.stats=true;
 if(!firstPublicSync){updateGlobal();render();}
 return true;
}
async function refreshLiveStats(){
 if(liveStatsPending||document.visibilityState==='hidden'||state.demo||state.local)return;
 liveStatsPending=true;
 let tag=null,timeout=null;
 try{
  const endpoint=await readLiveStatsEndpoint();
  if(!endpoint)return;
  const url=new URL(endpoint.toString());
  url.searchParams.set('kind','stats-live');
  url.searchParams.set('refresh',String(Date.now()));
  await new Promise((resolve,reject)=>{
   let received=false;
   tag=document.createElement('script');tag.async=true;
   window.cdstuhueStatsReceive=payload=>{received=true;applyLiveStats(payload)};
   tag.src=url.toString();
   tag.onload=()=>received?resolve():reject(Error('No callback'));
   tag.onerror=()=>reject(Error('Failed to fetch approved stats'));
   timeout=setTimeout(()=>reject(Error('Stats request timeout')),firstPublicSync?10000:25000);
   document.head.appendChild(tag);
  });
 }catch(_){/* Keep the already-reviewed GitHub Pages JSON fallback. */}
 finally{
  if(timeout)clearTimeout(timeout);
  if(tag)tag.remove();
  window.cdstuhueStatsReceive=()=>{};
  liveStatsPending=false;liveStatsLastCheck=Date.now();
  if(state.statsCheck==='checking'){
   state.statsCheck=state.stats?.period===currentReportMonth()?'ready':'unavailable';
   if(!firstPublicSync){updateGlobal();render();}
  }
 }
}
function startLiveStats(){
 if(!liveStatsPollInstalled){
  liveStatsPollInstalled=true;
  setInterval(()=>{
   if(document.visibilityState==='visible'){
     if(currentReportMonth()!==calendarMonthAtLoad){
       calendarMonthAtLoad=currentReportMonth();
       state.paymentArchive=null;
       loadData();
     }
     refreshLiveStats();
     refreshLivePublished();
   }
  },180000);
  document.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible'){
     if(lastStaticLoadHadError)loadData();
     if(Date.now()-liveStatsLastCheck>60000)refreshLiveStats();
     if(Date.now()-livePublicationLastCheck>60000)refreshLivePublished();
   }
  });
 }
 // First load already checked current data before showing any fallback.
 if(!liveStatsLastCheck){refreshLiveStats();refreshLivePublished();}
 // Give mobile connectivity another chance, with only one retry timer.
 if(!liveRetryScheduled){
  liveRetryScheduled=true;
  setTimeout(()=>{
   if(document.visibilityState==='visible'&&!state.demo&&!state.local){
     refreshLiveStats();
     refreshLivePublished();
   }
  },35000);
 }
}
/* Public-only approved QA and menu use the same /exec as stats-live.
 * No private Sheets, user tokens or unpublished records are exposed here.
 */
const livePublicationPending={qa:false,menu:false};
let livePublicationLastCheck=0;
function loadApprovedLiveScript(kind,receiver,apply){
 if(livePublicationPending[kind]||state.demo||state.local||
   document.visibilityState==='hidden')return Promise.resolve(false);
 livePublicationPending[kind]=true;
 let tag=null,timeout=null;
 return readLiveStatsEndpoint().then(endpoint=>{
  if(!endpoint)return false;
  const url=new URL(endpoint.toString());
  url.searchParams.set('kind',kind+'-live');
  url.searchParams.set('refresh',String(Date.now()));
  return new Promise((resolve,reject)=>{
   let delivered=false;
   tag=document.createElement('script');tag.async=true;
   window[receiver]=payload=>{delivered=true;resolve(apply(payload))};
   tag.src=url.toString();
   tag.onerror=()=>reject(Error('Public data feed unavailable'));
   tag.onload=()=>{if(!delivered)reject(Error('Public data callback missing'))};
   timeout=setTimeout(()=>reject(Error('Public data request timeout')),firstPublicSync?10000:25000);
   document.head.appendChild(tag);
  });
 }).catch(()=>false).finally(()=>{
   if(timeout)clearTimeout(timeout);
   if(tag)tag.remove();
   window[receiver]=()=>{};
   livePublicationPending[kind]=false;
   livePublicationLastCheck=Date.now();
 });
}
function applyLiveQA(feed){
 if(state.demo||state.local||!feed||feed.schema!==1||feed.error||
   !Array.isArray(feed.items)||feed.items.length>2000)return false;
 const raw=feed.items.filter(x=>x&&x.public===true);
 const parsed=raw.map(normQA).filter(x=>x.id&&x.question&&x.answer&&GROUPS[x.group]);
 if(parsed.length!==raw.length)return false;
 const next=withV36QA(parsed);
 const unique=new Set();
 if(next.some(x=>unique.has(x.id)||!unique.add(x.id)))return false;
 if(JSON.stringify(state.qa)===JSON.stringify(next)){liveSourceAccepted.qa=true;state.qaLoading=false;state.qaLoadError=false;return true;}
 state.qa=next;
 liveSourceAccepted.qa=true;state.qaLoading=false;state.qaLoadError=false;
 state.generatedAt=String(feed.generatedAt||'').slice(0,40);
 state.page=0;
 if(!firstPublicSync){updateGlobal();render();}
 if(pendingQuestionId&&state.qa.some(x=>x.id===(window.CDSTUHUE_V36_QA?.mergedInto?.[pendingQuestionId]||pendingQuestionId))){const id=pendingQuestionId;pendingQuestionId=null;openQA(id)}
 return true;
}
function applyLiveMenu(feed){
 if(state.demo||state.local||!feed||feed.schema!==1||feed.error||
   !feed.visible||typeof feed.visible!=='object')return false;
 const next={...MENU_DEFAULTS};
 for(const key of Object.keys(MENU_DEFAULTS)){
   if(typeof feed.visible[key]!=='boolean')return false;
   next[key]=feed.visible[key];
 }
 if(JSON.stringify(next)===JSON.stringify(state.menu)){liveSourceAccepted.menu=true;return true;}
 state.menu=next;state.menuReady=true;
 liveSourceAccepted.menu=true;
 procedureMenu();
 if(!viewAllowed(state.view))state.view=firstVisibleView();
 if(!firstPublicSync){updateGlobal();render();}
 return true;
}
function refreshLivePublished(){
 return Promise.all([
  loadApprovedLiveScript('qa','cdstuhueQAReceive',applyLiveQA),
  loadApprovedLiveScript('menu','cdstuhueMenuReceive',applyLiveMenu)
 ]);
}
function updateGlobal(){const q=published(),by=g=>q.filter(x=>x.group===g).length;const qc=state.qaLoading&&!state.demo?'…':null;$('#qaTotalSide').textContent=qc??q.length;$('#qaTthcSide').textContent=qc??by('tthc');$('#qaStdvSide').textContent=qc??by('stdv');$('#qaCsdlSide').textContent=qc??by('csdl');const approvedDate=PUBLIC_SNAPSHOT_AND_QA_ONLY?(state.report?.asOf||String(state.generatedAt||'').slice(0,10)):(state.stats?.period===currentReportMonth()?state.stats.approvedDate:null);
 const approvedMatch=typeof approvedDate==='string'?approvedDate.match(/^(\d{4})-(\d{2})-(\d{2})$/):null;
 const approvedFull=approvedMatch?approvedMatch[3]+'/'+approvedMatch[2]+'/'+approvedMatch[1]:state.statsCheck==='checking'?'Đang đồng bộ':'—';
 const approvedShort=approvedMatch?approvedMatch[3]+'/'+approvedMatch[2]:state.statsCheck==='checking'?'…':'—';
 const fullDate=$('#lastApprovedDate'),shortDate=$('#lastApprovedDateMobile');
 if(fullDate)fullDate.textContent=approvedFull;
 if(shortDate)shortDate.textContent=approvedShort;$('#demoBanner').classList.toggle('hidden',!(state.demo||state.local));$('#demoBanner strong').textContent=state.demo?'ĐANG XEM DỮ LIỆU MINH HỌA':'DỮ LIỆU NHẬP CỤC BỘ';$('#demoBanner span').textContent=state.demo?'Không phải số liệu hoặc câu trả lời thực tế.':'Bản ghi từ máy của bạn, chưa xuất bản hoặc lưu vào hệ thống.';$('#endDemo').textContent=state.demo?'Tắt minh họa ×':'Xóa dữ liệu cục bộ ×';const feeBadge=$('#financeNavRate'),feeRate=state.demo?null:typeof state.report?.payment?.city?.reportedRatePercent==='number'?state.report.payment.city.reportedRatePercent/100:null;if(feeBadge){feeBadge.hidden=!viewAllowed('finance')||typeof feeRate!=='number';if(typeof feeRate==='number')feeBadge.textContent=(feeRate*100).toFixed(1).replace('.',',')+'%';}}
function stat(label,note,val,icon){return `<div class="stat-card"><div class="stat-top"><span>${E(label)}</span><span class="stat-icon">${icon}</span></div><div class="stat-number">${E(val)}</div></div>`}
function statusForProgress(rows){if(!rows.length)return null;let units=new Set(rows.map(x=>x.unit));const avg=rows.reduce((a,x)=>a+x.progress,0)/rows.length;const done=rows.filter(x=>x.progress>=99.9).length;const doing=rows.filter(x=>x.progress>0&&x.progress<99.9).length;return {units:units.size,avg,done,doing,records:rows.length}}
function msgEmpty(what){return `<div class="notice"><div class="big-icon">▤</div><strong>${E(what||'Chưa có dữ liệu công khai')}</strong><p>Bản giao diện đã sẵn sàng. Chỉ những dữ liệu được duyệt và đồng bộ mới xuất hiện. Không sử dụng số liệu của tỉnh khác làm số liệu địa phương.</p><button type="button" class="btn" data-action="demo">◈ Xem dữ liệu minh họa</button><button type="button" class="btn" data-view="guide">ⓘ Cách kết nối</button></div>`}
function progressBars(){const rows=progress();return `<div class="bars">${Object.entries(PROCEDURES).filter(([key])=>state.menu[key]===true).map(([key,p])=>{const n=rows.filter(x=>x.procedure===key),avg=n.length?n.reduce((a,x)=>a+x.progress,0)/n.length:null;return `<div class="bar-item"><span class="bar-name">${p.icon} ${E(p.short)}</span><div class="bar-track"><div class="bar-fill" style="width:${avg===null?0:avg.toFixed(1)}%"></div></div><span class="bar-value">${avg===null?'—':avg.toFixed(1)+'%'}</span></div>`}).join('')}</div>`}
function missingCardNote(stats){
 const missing=stats?.modules?.missing;
 if(!missing)return '';
 const reported=missing.unlinkedSourceRows;
 const oldReported=missing.level2Ranking?.unmatchedRows;
 const rows=Number.isInteger(reported)?reported:oldReported;
 // Snapshot fallback is valid ONLY for the checked 25/10 source;
 // future builds receive the recalculated distinct count from Apps Script.
 const snapshot=(rows===1075&&missing.rowCount===15238);
 const unitCount=Number.isInteger(missing.unlinkedUnitPairs)?missing.unlinkedUnitPairs:(snapshot?114:null);
 if(!Number.isInteger(rows)||rows<=0||!Number.isInteger(unitCount)||unitCount<=0)return '';
 return 'Bao gồm: '+pretty.format(rows)+' hồ sơ thuộc '+pretty.format(unitCount)+
  ' đơn vị không thuộc/cấu hình sai đơn vị cha.';
}
function bankExclusionNote(bank){
 const count=bank?.excludedCaQsUnits,city=bank?.excludedCityRoot;
 if(!Number.isInteger(count)||count<=0)return '';
 return 'Đã trừ '+pretty.format(count)+' đơn vị CA, QS khỏi thống kê'+
  (Number.isInteger(city)&&city>0?'; '+pretty.format(city)+' cơ quan gốc cấp Thành phố không tính':'')+'.';
}
// Only the approved monthly aggregate and public rank/name/rate are eligible for this view.
function paymentPeriod(stats=state.stats){
 const s=String(stats?.period||'').trim(),m=s.match(/^(\d{4})-(\d{1,2})$/);
 return m?'Tháng '+Number(m[2])+'/'+m[1]:(s||'Kỳ chưa cập nhật');
}
// Calendar transition uses Vietnam time; the latest approved upload never
// determines the active calendar month or relabels older numbers.
function currentReportMonth(date=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{
  timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit'
 }).formatToParts(date);
 return parts.find(p=>p.type==='year').value+'-'+parts.find(p=>p.type==='month').value;
}
function selectedFinanceStats(){
 if(state.paymentArchive)return state.paymentArchive;
 return state.stats?.period===currentReportMonth()?state.stats:null;
}
function paymentMonths(){
 const current=currentReportMonth(),months=state.paymentHistory
  .filter(x=>x.period<current&&x.closed===true).slice();
 months.push({period:current,closed:false,
  waiting:!(state.stats?.period===current&&state.stats?.public===true&&state.stats?.reviewed===true),
  checking:state.statsCheck==='checking',unavailable:state.statsCheck==='unavailable'});
 const old=state.stats?.period;
 if(typeof old==='string'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(old)&&
    old<current&&!months.some(x=>x.period===old))
  months.push({period:old,closed:false,pendingClose:true});
 return months.sort((a,b)=>b.period.localeCompare(a.period));
}
function paymentMonthControls(){
 if(state.demo)return '';
 const months=paymentMonths(),current=state.paymentArchive?.period||currentReportMonth();
 if(!months.length)return '';
 return '<section class="payment-period-toolbar"><div class="payment-period-select">'+
 '<span class="payment-period-symbol" aria-hidden="true">▣</span>'+
 '<label for="paymentMonthSelect"><b>THỐNG KÊ ĐẢNG PHÍ THEO THÁNG</b></label>'+
 '<select id="paymentMonthSelect" aria-label="Chọn tháng thu nộp">'+
 months.map(x=>'<option value="'+E(x.period)+'"'+(x.period===current?' selected':'')+'>'+E(paymentPeriod({period:x.period}))+(x.closed?' · Đã chốt':x.pendingClose?' · Chờ chốt':x.checking?' · Đang đồng bộ':x.unavailable?' · Chưa đồng bộ':x.waiting?' · Chưa công khai':' · Đang cập nhật')+'</option>').join('')+
 '</select></div>'+
 '</section>';
}
async function selectPaymentMonth(month){
 const archived=state.paymentHistory.some(x=>x.period===month&&x.closed===true);
 if(month===currentReportMonth()){
  state.paymentArchive=null;
  state.paymentQuery='';state.paymentStatus='all';state.paymentSort='rank';render();return;
 }
 if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)||!archived){
  toast('Tháng chưa có bản lưu đã duyệt');render();return;
 }
 try{
  const r=await fetch('data/payment-history/'+month+'.json',{cache:'no-store'});if(!r.ok)throw Error('HTTP');
  const data=await r.json();
  if(data?.schema!==1||data?.public!==true||data?.reviewed!==true||data?.closed!==true||
   data.period!==month||!data.modules?.payment||!Array.isArray(data.modules?.ranking?.records)||
   data.modules.ranking.records.length!==46)throw Error('Invalid');
  state.paymentArchive=data;
  state.paymentQuery='';state.paymentStatus='all';state.paymentSort='rank';render();
 }catch(e){toast('Không đọc được bản tháng đã chốt');render();}
}
function paymentFilteredRecords(records){
 const q=fold(state.paymentQuery.trim());
 const rows=records.map((x,i)=>({x,i})).filter(({x})=>
  (!q||fold(x.name).includes(q))&&
  (state.paymentStatus==='all'||(state.paymentStatus==='complete'?paymentCompleted(x):!paymentCompleted(x))));
 if(state.paymentSort==='low')rows.sort((a,b)=>(paymentRate(a.x)??0)-(paymentRate(b.x)??0)||a.i-b.i);
 if(state.paymentSort==='name')rows.sort((a,b)=>a.x.name.localeCompare(b.x.name,'vi'));
 return rows;
}
function exportPaymentMonth(){
 const data=selectedFinanceStats(),rows=data?.modules?.ranking?.records;
 if(state.demo||data?.public!==true||data?.reviewed!==true||!Array.isArray(rows)){
  toast('Không có dữ liệu được duyệt để xuất');return;
 }
 const items=paymentFilteredRecords(rows).map(({x})=>[x.rank,x.name,paymentPercent(x),
  paymentCompleted(x)?'Hoàn thành':'Đang triển khai',
  paymentCountPair(x.bankDone,x.bankTotal),
  paymentFiledText(x)]);
 exportCsv('dang-phi-'+data.period+(data.closed?'-da-chot':'')+'.csv',[
  ['Kỳ báo cáo',paymentPeriod(data),data.closed?'Đã chốt':'Đã duyệt'],
  ['Hạng','Đảng bộ','Thu trong kỳ (%)','Trạng thái','TK NH đã có / Tổng tổ chức','HS khai báo / Tổng ĐV'],...items
 ]);
 toast('Đã xuất dữ liệu công khai '+paymentPeriod(data));
}
function paymentCountPair(done,total){
 return Number.isInteger(done)&&Number.isInteger(total)&&total>0&&done>=0&&done<=total?
  pretty.format(done)+' / '+pretty.format(total):'—';
}
function paymentFiledText(row){
 const pair=paymentCountPair(row.filedDone,row.filedTotal);
 if(pair!=='—')return pair;
 return typeof row.filedRate==='number'&&row.filedRate>=0&&row.filedRate<=1?
  (row.filedRate*100).toFixed(1).replace('.',',')+'% (chỉ tỷ lệ)':'—';
}
function paymentRate(record){
 const n=Number(record?.rate);
 return record&&record.rate!==null&&record.rate!==undefined&&Number.isFinite(n)&&n>=0&&n<=1?n:null;
}
function paymentPercent(record){
 const n=paymentRate(record);
 if(n===null)return 'Chưa phát sinh';
 return (n>=1?100:Math.min(99.9,n*100)).toFixed(1).replace('.',',')+'%';
}
function paymentCompleted(record){return paymentRate(record)!==null&&paymentRate(record)>=1;}
function paymentProgressWidth(record){
 const n=paymentRate(record);
 return n===null?'0':(n*100).toFixed(1);
}
function paymentIncompleteUnits(title,units){
 const head='<h3>'+E(title)+'</h3>';
 if(!Array.isArray(units)){
  return '<section class="payment-incomplete-section">'+head+
   '<p class="payment-incomplete-note">Chưa có danh sách cấp con được duyệt để hiển thị.</p></section>';
 }
 if(!units.length){
  return '<section class="payment-incomplete-section">'+head+
   '<p class="payment-incomplete-note">Không ghi nhận đơn vị cấp con thuộc nhóm này trong nguồn đã đối chiếu.</p></section>';
 }
 return '<section class="payment-incomplete-section">'+head+
  '<span class="payment-incomplete-count">'+pretty.format(units.length)+' đơn vị cấp con</span>'+
  '<ul class="payment-incomplete-list">'+units.map(u=>'<li><strong>'+E(u.name)+
    '</strong>'+(u.parentName?'<small>Trực thuộc: '+E(u.parentName)+'</small>':'')+'</li>').join('')+
  '</ul></section>';
}
function paymentCompletePair(done,total){
 return Number.isInteger(done)&&Number.isInteger(total)&&total>0&&done===total;
}
function paymentFiledComplete(row){
 // Exact counts win over a separately approved rate when both are supplied.
 if(Number.isInteger(row.filedDone)&&Number.isInteger(row.filedTotal))
  return paymentCompletePair(row.filedDone,row.filedTotal);
 return typeof row.filedRate==='number'&&Number.isFinite(row.filedRate)&&row.filedRate===1;
}
function paymentDetailFinding(title,units,complete,completeText){
 if(complete){
  return '<section class="payment-incomplete-section is-complete">'+
   '<strong class="payment-complete-message">'+E(completeText)+'</strong></section>';
 }
 return paymentIncompleteUnits(title,units);
}
function paymentLastUpdateDate(stats){
 // Use only real source/approval dates; the page refresh time is not a data date.
 const mods=stats?.modules||{};
 const values=[
  stats?.approvedDate,mods.payment?.sourceSnapshot,
  mods.ranking?.sourceSnapshot,mods.banking?.sourceSnapshot,
  mods.missing?.sourceSnapshot
 ];
 const valid=values.filter(v=>{
  if(typeof v!=='string'||!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v))return false;
  const dt=new Date(v+'T00:00:00Z');
  return !Number.isNaN(dt.getTime())&&dt.toISOString().slice(0,10)===v;
 });
 const latest=valid.sort().at(-1);
 return latest?latest.slice(8,10)+'/'+latest.slice(5,7)+'/'+latest.slice(0,4):'—';
}
function openPaymentDetail(index){
 if(state.demo||selectedFinanceStats()?.public!==true||selectedFinanceStats()?.reviewed!==true)return;
 const stats=selectedFinanceStats();
 const records=stats?.modules?.ranking?.records;
 const row=Array.isArray(records)&&records[index];
 if(!row||paymentRate(row)===null)return;
 const done=paymentCompleted(row),pct=paymentPercent(row);
 const bankIsComplete=paymentCompletePair(row.bankDone,row.bankTotal);
 const filedIsComplete=paymentFiledComplete(row);
 const modal=$('#paymentModal'),body=$('#paymentDetailBody');
 $('#paymentDetailTitle').textContent=row.name;
 $('#paymentDetailPeriod').textContent=paymentPeriod(stats);
 body.innerHTML='<div class="payment-detail-head"><span class="payment-detail-rank">Hạng '+E(row.rank)+' / '+E(String(records.length))+'</span>'+
  '<span class="payment-state '+(done?'is-complete':'is-active')+'">'+(done?'Hoàn thành':'Đang triển khai')+'</span></div>'+
  '<div class="payment-detail-rate">'+E(pct)+'</div>'+
  '<div class="payment-detail-caption">Tỷ lệ thu nộp đảng phí · '+E(paymentPeriod(stats))+'</div>'+
  '<div class="payment-detail-track" role="'+(paymentRate(row)===null?'img':'progressbar')+'" aria-label="'+(paymentRate(row)===null?'Chưa phát sinh phải thu':'Tỷ lệ thu nộp')+'"'+(paymentRate(row)===null?'':' aria-valuenow="'+(paymentRate(row)*100).toFixed(1)+'" aria-valuemin="0" aria-valuemax="100"')+'><i style="width:'+paymentProgressWidth(row)+'%"></i></div>'+
  '<div class="payment-detail-extra"><div><small>Đơn vị đã có TK NH / tổng đơn vị</small><strong>'+E(paymentCountPair(row.bankDone,row.bankTotal))+'</strong></div><div><small>Hồ sơ đã khai báo / tổng ĐV</small><strong>'+E(paymentFiledText(row))+'</strong></div></div>'+
  '<div class="payment-unit-findings"><h3>'+(bankIsComplete&&filedIsComplete?
    'Tình trạng khai báo cấp con':'Đơn vị cấp con cần xử lý')+'</h3>'+
  paymentDetailFinding('Chưa có tài khoản ngân hàng',
   state.paymentArchive?null:row.bankPendingUnits,
   bankIsComplete,
   'Đã hoàn thành khai báo tài khoản Ngân hàng')+
  paymentDetailFinding('Còn hồ sơ chưa khai báo',
   state.paymentArchive?null:row.unfiledUnits,
   filedIsComplete,
   'Đã hoàn thành khai báo hồ sơ')+
  '</div>'+
  '<p class="payment-source-updated">Dữ liệu cập nhật lần cuối: '+
    E(paymentLastUpdateDate(stats))+'</p>';
 modal.classList.remove('hidden');
 document.body.style.overflow='hidden';
 $('#closePaymentDetail').focus();
}
function closePaymentDetail(){
 const modal=$('#paymentModal');
 if(!modal||modal.classList.contains('hidden'))return;
 modal.classList.add('hidden');
 document.body.style.overflow='';
}
function statsFinanceHero({compact=false}={}){
 const stats=selectedFinanceStats(), m=stats?.modules||{};
 const num=n=>typeof n==='number'?pretty.format(n):'—';
 const metrics=[
  m.payment&&['Thu nộp đảng phí',typeof m.payment.completionRate==='number'?(m.payment.completionRate*100).toFixed(1).replace('.',',')+'%':'—'],
  m.banking&&['Đăng ký tài khoản',typeof m.banking.registrationRate==='number'?(m.banking.registrationRate*100).toFixed(1).replace('.',',')+'%':'—'],
  m.missing&&['Số HS chưa khai báo',num(Number.isInteger(m.missing.sourceRowCount)&&m.missing.sourceRowCount>=m.missing.rowCount?m.missing.sourceRowCount:m.missing.rowCount)]
 ].filter(Boolean);
 const rec=m.ranking?.records||[];
 const top=rec.slice(0,3);
 return '<section class="stats-hero-home"><div class="stats-hero-title"><div>'+
  '<h2>'+(compact?'Tổng quan thu nộp đảng phí':'Thống kê & xếp hạng theo đơn vị')+'</h2>'+
  '<p>Số liệu được duyệt theo kỳ. Chỉ công bố số đếm và tỷ lệ tổng hợp.</p></div>'+
  '<button type="button" data-view="finance" class="stats-hero-open">Xem bảng 46 Đảng bộ →</button></div>'+
  '<div class="stats-hero-metrics">'+metrics.map(x=>'<div class="stats-hero-metric"><small>'+E(x[0])+(x[0]==='Số HS chưa khai báo'&&missingCardNote(stats)?'<span class="stats-context-line">'+E(missingCardNote(stats))+'</span>':'')+
  (x[0]==='Đăng ký tài khoản'&&Number.isInteger(m.banking?.registered)&&Number.isInteger(m.banking?.rowCount)?
  '<span class="stats-context-line">'+pretty.format(m.banking.registered)+' / '+pretty.format(m.banking.rowCount)+' tổ chức thuộc 46 Đảng bộ</span>':'')+
  (x[0]==='Đăng ký tài khoản'&&bankExclusionNote(m.banking)?
  '<span class="stats-context-line">'+E(bankExclusionNote(m.banking))+'</span>':'')+'</small><strong>'+E(x[1])+'</strong></div>').join('')+
  '<div class="stats-hero-metric stats-hero-guide"><small>Tài liệu hướng dẫn</small><strong>Đang cập nhật</strong></div></div>'+
  (compact&&top.some(x=>(paymentRate(x)??0)>0)?'<div class="stats-hero-ranking"><div class="stats-hero-rank-title"><b>🏆 Top 03 thu nộp · '+E(paymentPeriod(stats))+'</b><span>Bấm Đảng bộ để xem chi tiết</span></div>'+paymentTop3Cards(rec)+'</div>':'')+
  '</section>';
}
function financeCards({compact=false}={}){
 if(!state.demo&&selectedFinanceStats()?.public===true&&Object.keys(selectedFinanceStats().modules||{}).length)return statsFinanceHero({compact});
 const f=finance(); const flag=state.demo?'GIẢ LẬP · KHÔNG CÔNG BỐ':f?'ĐÃ DUYỆT CÔNG KHAI':'CHƯA KẾT NỐI';
 const p=v=>f&&v!=null?pretty.format(v):'—';
 return `<div class="fin-ribbon"><div class="fin-ribbon-copy"><div class="micro">PHÂN HỆ CHUYÊN ĐỀ <span class="micro-line"></span> THỐNG KÊ</div><h2>Thu &amp; nộp đảng phí</h2><p>Dữ liệu báo cáo theo kỳ và tình hình tài khoản ngân hàng tổ chức đảng, trình bày theo nguồn được duyệt.</p><div class="fin-ribbon-meta"><span class="fin-dot"></span>${E(flag)} <span class="sep">/</span> Kỳ: ${E(f?.period||'Chưa có')} ${state.demo?'<span class="sep">/</span> Không phải số liệu thật':''}</div></div><div class="fin-ribbon-graphic" aria-hidden="true"><div class="fin-orbit"><div class="fin-orbit-inner">₫</div></div><div class="fin-graph-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div></div>
 <div class="fin-stats">${[['Hồ sơ trong báo cáo',p(f?.reportRecords),'Theo kỳ báo cáo hiện có','▤'],['Chưa khai báo',p(f?.notDeclared),'Chỉ tiêu Dashboard quan sát','◷'],['Hồ sơ chờ phê duyệt',p(f?.waitingApproval),'Theo phạm vi Dashboard','◎'],['Hồ sơ chờ nộp',p(f?.waitingPayment),'Theo phạm vi Dashboard','↗']].map(([title,val,sub,ic],i)=>`<div class="fin-stat"><div class="fin-stat-top"><span>${title}</span><i>${ic}</i></div><div class="fin-stat-value">${val}</div></div>`).join('')}</div>
 ${compact?'':`<div class="fin-columns"><section class="panel fin-chart-panel"><div class="panel-head"><div><h2>Phân bố tài khoản ngân hàng theo loại tổ chức</h2><p>So sánh các số lượng hiển thị trong báo cáo tài khoản ngân hàng</p></div><span class="badge ${f?'warn':''}">${state.demo?'Số liệu giả lập':f?'Nguồn được duyệt':'Chưa có bản xuất'}</span></div>${f&&f.bankGroups.length?`<div class="fin-chart">${f.bankGroups.map((b,i)=>`<div class="fin-chart-row"><div class="fin-chart-label"><b>${E(b.name)}</b></div><div class="fin-chart-track"><div class="fin-chart-bar b${i}" style="width:${Math.max(1,b.accounts/Math.max(...f.bankGroups.map(z=>z.accounts),1)*100).toFixed(2)}%"></div></div><span class="fin-chart-n">${pretty.format(b.accounts)}</span></div>`).join('')}</div>`:msgEmpty('Chưa có thống kê tài khoản ngân hàng công khai')}</section>
 <section class="panel fin-info-panel"><div class="panel-head"><div><h2>Trạng thái dữ liệu</h2><p>Phân biệt dữ liệu được duyệt và số liệu quan sát</p></div><span class="fin-status-dot"></span></div><div class="fin-info-grid"><div class="fin-info-icon">◈</div><div><b>${state.demo?'Số liệu giả lập — chỉ để thử':f?'Đã kiểm tra điều kiện xuất bản':'Chưa có bản thống kê công khai'}</b><p>${state.demo?'Các số đang hiển thị được tạo giả lập để xem giao diện, không lấy từ cổng TTHC.':'Website chỉ đọc tệp đã được duyệt và không kết nối trực tiếp phiên VNeID.'}</p></div></div><div class="fin-detail-list"><div><span>Kỳ báo cáo</span><b>${E(f?.period||'—')}</b></div><div><span>Nguồn số liệu công khai</span><b>${E(f?.source||'Google Sheets (chưa có bản duyệt)')}</b></div><div><span>Ngày quan sát / cập nhật</span><b>${E(f?.observedAt||'—')}</b></div><div><span>Cơ chế đồng bộ</span><b>${state.demo?'Dữ liệu minh họa':f?'JSON công khai':'Chưa kích hoạt'}</b></div><div><span>Phạm vi hồ sơ cấp dưới</span><b>Chưa tích hợp</b></div></div><div class="fin-next"><b>Không phải dữ liệu thời gian thực</b><span>Số liệu các màn hình có thể có phạm vi và thời điểm khác nhau. Không dùng để xếp hạng hoặc tính tỷ lệ khi chưa xác minh.</span></div></section></div>`}
 `;
}

function paymentTop3Cards(records){
 const top=Array.isArray(records)?records.slice(0,3):[];
 if(!top.length||!top.some(x=>(paymentRate(x)??0)>0))return '';
 return '<div class="stats-payment-top3" aria-label="Top 3 Đảng bộ dẫn đầu thu nộp">'+
  top.map((x,i)=>'<button type="button" class="stats-payment-leader leader-'+(i+1)+'" data-payment-index="'+i+'" aria-label="Xem chi tiết '+E(x.name)+'">'+
   '<div class="stats-payment-leader-top"><span class="stats-payment-medal" aria-hidden="true">'+(i+1)+'</span>'+
   '<b>'+E(paymentPercent(x))+'</b></div><strong>'+E(x.name)+'</strong>'+
   '<div class="stats-meter"><i style="width:'+paymentProgressWidth(x)+'%"></i></div>'+
   '<span class="payment-leader-status">'+(paymentCompleted(x)?'Hoàn thành':'Đang triển khai')+' · Xem chi tiết ›</span></button>').join('')+'</div>';
}
function statsRankingPair(unitRanking,source,metricLabel='Tỷ lệ khai báo tài khoản ngân hàng'){
 if(!unitRanking||!Array.isArray(unitRanking.top)||!Array.isArray(unitRanking.bottom)||unitRanking.eligibleUnits!==46||unitRanking.top.length!==10||unitRanking.bottom.length!==10){
  return '<div class="stats-unit-unavailable">Chưa có bảng xếp hạng cấp 2 từ phiên bản Apps Script đang chạy. Top 10 sẽ hiện sau khi đồng bộ đủ dữ liệu theo Đảng bộ.</div>';
 }
 const show=(items,tone,heading)=>'<div class="stats-leaderboard-col '+tone+'"><div class="stats-leaderboard-head"><strong>'+heading+'</strong><span>10 đơn vị</span></div>'+items.map((x,i)=>
  '<div class="stats-leaderboard-row"><span class="stats-leaderboard-rank">'+(i+1)+'</span><div class="stats-leaderboard-unit"><strong>'+E(x.name)+'</strong><div class="stats-meter" role="meter" aria-label="'+E(metricLabel)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.max(0,Math.min(100,100*x.rate)).toFixed(1)+'"><i style="width:'+Math.max(0,Math.min(100,100*x.rate)).toFixed(1)+'%"></i></div><small>'+pretty.format(x.done)+' / '+pretty.format(x.total)+' '+source+'</small></div><b>'+((x.rate*100).toFixed(1).replace('.',','))+'%</b></div>').join('')+'</div>';
 return '<div class="stats-leaderboards">'+show(unitRanking.top,'is-good','Top 10 tốt nhất')+show(unitRanking.bottom,'is-weak','Top 10 thấp nhất')+'</div>';
}
function filingRankingFromApprovedUnits(records){
 // The published ranking module is regenerated from the private October
 // payment report for every approved export; never rank the missing-file rows.
 if(!Array.isArray(records)||records.length!==46)return null;
 const items=[];
 const names=new Set();
 for(const x of records){
  if(!x||typeof x.name!=='string'||!x.name.trim()||names.has(x.name))return null;
  if(!Number.isInteger(x.filedDone)||!Number.isInteger(x.filedTotal)||
     x.filedTotal<=0||x.filedDone<0||x.filedDone>x.filedTotal)return null;
  const rate=x.filedDone/x.filedTotal;
  if(typeof x.filedRate==='number'&&Math.abs(rate-x.filedRate)>0.000001)return null;
  names.add(x.name);
  items.push({name:x.name,done:x.filedDone,total:x.filedTotal,rate});
 }
 const byName=(x,y)=>x.name.localeCompare(y.name,'vi');
 const top=items.slice().sort((x,y)=>y.rate-x.rate||y.total-x.total||byName(x,y)).slice(0,10);
 const bottom=items.slice().sort((x,y)=>x.rate-y.rate||y.total-x.total||byName(x,y)).slice(0,10);
 return {eligibleUnits:items.length,top,bottom};
}
function statsDashboard(){
 const stats=state.demo?null:selectedFinanceStats();
 if(!stats||!Object.keys(stats.modules||{}).length){
  const note=state.statsCheck==='checking'?'Đang đồng bộ bản thống kê đã duyệt.':
   state.statsCheck==='not-approved'?'Chưa có bản thống kê được duyệt công khai cho kỳ này.':
   'Chưa nhận được dữ liệu công khai của kỳ này; hệ thống sẽ tự thử lại.';
  return '<div class="panel stats-notice"><h2>Thống kê '+E(paymentPeriod({period:currentReportMonth()}))+'</h2><p>'+E(note)+'</p></div>';
 }
 const m=stats.modules,amount=n=>typeof n==='number'?pretty.format(n):'—',percent=n=>typeof n==='number'?(n*100).toFixed(1).replace('.',',')+'%':'—';
 let panels='';

 if(m.ranking?.records?.length){
  const rec=m.ranking.records;
  const filtered=paymentFilteredRecords(rec);
  const complete=rec.filter(paymentCompleted).length;
  const notIncurred=rec.filter(x=>paymentRate(x)===null).length;
  const period=paymentPeriod(stats);
  const rows=filtered.map(({x,i})=>{
   const done=paymentCompleted(x);
   const bankX=Number.isInteger(x.bankDone)&&x.bankDone>=0?x.bankDone:null;
   const bankY=Number.isInteger(x.bankTotal)&&x.bankTotal>0?x.bankTotal:null;
   const bankLabel=bankX!==null&&bankY!==null?paymentCountPair(bankX,bankY):'—';
   const filed=paymentFiledText(x);
   return '<tr class="'+(done?'is-complete':'is-active')+'">'+
    '<td><span class="payment-rank-badge '+(i<3?'top-'+(i+1):'')+'">'+E(x.rank)+'</span></td>'+
    '<td><button type="button" class="payment-unit-button" data-payment-index="'+i+'" aria-label="Xem đơn vị cấp con cần xử lý của '+E(x.name)+'">'+E(x.name)+' <span class="payment-unit-more" aria-hidden="true">›</span></button></td>'+
    '<td class="payment-account-cell" title="Đã có TK NH / Tổng tổ chức có trạng thái hợp lệ">'+E(bankLabel)+'</td>'+
    '<td class="payment-filing-cell">'+E(filed)+'</td>'+
    '<td class="payment-rate-cell"><div class="payment-rate-inline"><div class="payment-table-meter" role="'+(paymentRate(x)===null?'img':'progressbar')+'" aria-label="'+(paymentRate(x)===null?'Chưa phát sinh phải thu':'Thu đảng phí '+E(x.name))+'"'+(paymentRate(x)===null?'':' aria-valuenow="'+(paymentRate(x)*100).toFixed(1)+'" aria-valuemin="0" aria-valuemax="100"')+'><i style="width:'+paymentProgressWidth(x)+'%"></i></div><b>'+E(paymentPercent(x))+'</b></div></td>'+
    '<td><span class="payment-state '+(done?'is-complete':'is-active')+'">'+(done?'Hoàn thành':paymentRate(x)===null?'Chưa phát sinh':'Đang triển khai')+'</span></td>'+
    '<td><button type="button" class="payment-table-open" data-payment-index="'+i+'" aria-label="Chi tiết '+E(x.name)+'">Xem ›</button></td></tr>';
  }).join('');
  panels+='<section class="panel stats-panel stats-panel-wide stats-payment-panel payment-tracker-panel">'+
   '<div class="payment-tracker-heading"><div><span class="payment-kicker">THEO DÕI THU NỘP ĐẢNG PHÍ · '+E(period)+'</span>'+
   '<h2>Bảng xếp hạng theo 46 Đảng bộ</h2></div>'+
   '<div class="payment-tracker-totals"><div><b>'+pretty.format(rec.length)+'</b><small>Đảng bộ</small></div>'+
   '<div><b>'+pretty.format(complete)+'</b><small>Hoàn thành 100%</small></div>'+
   '<div><b>'+pretty.format(rec.length-complete-notIncurred)+'</b><small>Đang triển khai</small></div>'+
   '<div><b>'+pretty.format(notIncurred)+'</b><small>Chưa phát sinh</small></div></div></div>'+
   '<div class="payment-table-tools">'+
 '<label class="payment-search-label"><span>⌕</span><input type="search" id="paymentSearch" aria-label="Tìm Đảng bộ" placeholder="Tìm trong 46 Đảng bộ…" value="'+E(state.paymentQuery)+'"></label>'+
 '<select id="paymentStatusFilter" aria-label="Lọc trạng thái"><option value="all"'+(state.paymentStatus==='all'?' selected':'')+'>Tất cả</option><option value="complete"'+(state.paymentStatus==='complete'?' selected':'')+'>Hoàn thành 100%</option><option value="active"'+(state.paymentStatus==='active'?' selected':'')+'>Đang triển khai</option></select>'+
 '<select id="paymentSort" aria-label="Sắp xếp"><option value="rank"'+(state.paymentSort==='rank'?' selected':'')+'>Theo thứ hạng</option><option value="low"'+(state.paymentSort==='low'?' selected':'')+'>Tỷ lệ thấp trước</option><option value="name"'+(state.paymentSort==='name'?' selected':'')+'>Theo tên</option></select>'+
 '<button type="button" class="payment-export-btn" data-action="export-payment-month">↓ Xuất CSV</button>'+
 '<small class="payment-result-count">'+filtered.length+' / '+rec.length+' đơn vị</small></div>'+
 '<div class="payment-table-viewport" role="region" tabindex="0" aria-label="Xếp hạng thu nộp đảng phí của 46 Đảng bộ">'+
   '<table class="payment-table"><thead><tr><th>Hạng</th><th>Đảng bộ</th><th title="Đơn vị đã có TK NH / tổng đơn vị được đối chiếu">TK NH đã có / Tổng đơn vị</th><th title="Hồ sơ chưa duyệt + đã duyệt chưa nộp + đã duyệt đã nộp / Tổng số đảng viên ở cột C báo cáo">HS khai báo / Tổng ĐV</th><th>Thu trong kỳ (%)</th><th>Trạng thái</th><th>Chi tiết</th></tr></thead><tbody>'+(rows||'<tr><td colspan="7" class="payment-empty">Không có Đảng bộ phù hợp bộ lọc.</td></tr>')+'</tbody></table></div>'+
   (rec.length!==46?'<p class="stats-sync-pending">Đang có '+E(String(rec.length))+'/46 Đảng bộ được duyệt trong bản xuất.</p>':'')+'</section>';
 }
 const statBreakdown=(data,total)=>'<div class="stats-breakdown">'+data.map(([name,count])=>'<div class="stats-breakdown-item"><span>'+E(name)+'</span><strong>'+amount(count)+'</strong><small>'+percent(count/(total||1))+'</small></div>').join('')+'</div>';
 if(m.banking){
  const v=m.banking;
  panels+='<section class="panel stats-panel stats-panel-wide stats-bank-panel"><div class="panel-head"><div><h2>Xếp hạng tỷ lệ khai báo tài khoản ngân hàng</h2></div></div>'+statBreakdown([['Đã có tài khoản',v.registered],['Chưa có tài khoản',v.notRegistered]],v.rowCount)+statsRankingPair(v.unitRanking,'bản ghi')+
    (bankExclusionNote(v)?'<p class="stats-scope-note">'+E(bankExclusionNote(v))+'</p>':'')+
    (Number.isInteger(v.unmappedForRanking)&&v.unmappedForRanking>0?
    '<p class="stats-scope-note">'+E(String(v.unmappedForRanking))+' bản ghi khác chưa ghép được vào 46 Đảng bộ, không tính vào chỉ tiêu.</p>':'')+'</section>';
 }
 if(m.missing){
  // Same unit-ranking method as the bank panel, with the three reviewed
  // aggregate filing statuses supplied by the private Sheet via Apps Script.
  const filingRank=filingRankingFromApprovedUnits(m.ranking?.records);
  const filing=m.filingSummary;
  const filingCounts=(filing&&Number.isInteger(filing.totalMembers)&&filing.totalMembers>0
     &&[filing.completed,filing.pendingApproval,filing.notFiled,filing.unclassified].every(Number.isInteger)
     &&filing.completed+filing.pendingApproval+filing.notFiled+filing.unclassified===filing.totalMembers)
     ?statBreakdown([['Đã hoàn thành',filing.completed],
       ['Đã khai báo HS nhưng chưa duyệt',filing.pendingApproval],
       ['Chưa khai báo hồ sơ',filing.notFiled]],filing.totalMembers)+
       (filing.unclassified>0?'<p class="stats-scope-note">Chênh lệch tổng hợp '+amount(filing.unclassified)+
        ' đảng viên chưa phân loại vào ba trạng thái; không tự gán vào nhóm nào.</p>':'')+
       ''
     :'';
  panels+='<section class="panel stats-panel stats-panel-wide stats-missing-panel"><div class="panel-head"><div><h2>Xếp hạng tỷ lệ khai báo hồ sơ</h2></div></div>'+
    filingCounts+statsRankingPair(filingRank,'hồ sơ','Tỷ lệ khai báo hồ sơ')+'</section>';
 }
 return '<div class="stats-grid stats-dashboard-grid">'+panels+'</div>';
}
function financeView(){return paymentMonthControls()+statsDashboard()}
function reportUnitComparison(r,fmt,pct){
 const c=r.payment.city,u=r.payment.subunits;
 const staticReport=state.reportUnitDetails, su=staticReport?.payment?.subunits;
 const matches=staticReport?.asOf===r.asOf&&staticReport?.reportingPeriod===r.reportingPeriod&&su&&['count','totalMembers','paidCases','overHundredPercentRows'].every(k=>su[k]===u[k]);
 const rows=Array.isArray(u.records)?u.records:matches&&Array.isArray(su.records)?su.records:[];
 const valid=rows.length===u.count&&new Set(rows.map(x=>x.name)).size===u.count&&rows.every(x=>typeof x.name==='string'&&Number.isInteger(x.totalMembers)&&Number.isInteger(x.paidCases)&&Number.isFinite(x.reportedRatePercent));
 const summary=(label,v)=>'<div class="cds-unit-summary"><strong>'+E(label)+'</strong><div><span>Đảng viên</span><b>'+fmt(v.totalMembers)+'</b></div><div><span>Hồ sơ đã nộp</span><b>'+fmt(v.paidCases)+'</b></div></div>';
 const list=valid?[...rows].sort((a,b)=>b.reportedRatePercent-a.reportedRatePercent||a.name.localeCompare(b.name,'vi')).map((x,i)=>{
  const over=x.reportedRatePercent>100;
  return '<li class="cds-unit-item"><div class="cds-unit-title"><span class="cds-unit-index">'+(i+1)+'</span><strong>'+E(x.name)+'</strong><b class="cds-unit-rate'+(over?' cds-unit-over':'')+'">'+pct(x.reportedRatePercent)+(over?' *':'')+'</b></div><div class="cds-unit-bar" aria-hidden="true"><i style="width:'+Math.max(0,Math.min(100,x.reportedRatePercent))+'%"></i></div><div class="cds-unit-counts"><span>Đảng viên <b>'+fmt(x.totalMembers)+'</b></span><span>Đã nộp <b>'+fmt(x.paidCases)+'</b></span></div></li>';
 }).join(''):'';
 return '<section class="cds-report-panel cds-report-wide cds-unit-comparison"><h3>Đối chiếu cấp thành phố và '+fmt(u.count)+' đơn vị</h3><div class="cds-unit-summary-grid">'+summary('Cấp thành phố',c)+summary('Tổng '+fmt(u.count)+' đơn vị',u)+'</div><p class="cds-report-footnote">Giữ riêng hai cấp, không cộng chung.</p><div class="cds-unit-list-head"><h3>Chi tiết thu nộp theo đơn vị</h3><span>'+ (valid?fmt(rows.length)+'/'+fmt(u.count)+' đơn vị':'')+'</span></div><p class="cds-report-footnote cds-unit-list-note">'+E(r.payment.periodLabel||reportPeriodLabel(r))+' · Sắp theo tỷ lệ hồ sơ đã nộp từ cao xuống thấp.</p>'+(valid?'<ol class="cds-unit-list">'+list+'</ol>':'<p class="cds-report-footnote">Chưa có dữ liệu chi tiết cùng kỳ để hiển thị.</p>')+'<p class="cds-report-footnote">* '+fmt(u.overHundredPercentRows)+' đơn vị có tỷ lệ theo nguồn vượt 100%; giữ nguyên tỷ lệ báo cáo và cần đối chiếu, không tự điều chỉnh. Thanh tiến độ chỉ hiển thị tối đa 100%.</p></section>';
}
function currentReportOverview(){
 const r=state.report;
 if(!r)return '<section class="panel cds-report-loading"><h2>Đang tải báo cáo mới</h2><p>Trong lúc số liệu chưa sẵn sàng, bạn vẫn có thể tra cứu các câu hỏi đã duyệt.</p><button class="btn" data-view="qa-all">Mở kho hỏi – đáp →</button></section>';
 const fmt=n=>Number.isFinite(n)?pretty.format(n):'—';
 const pct=n=>Number.isFinite(n)?n.toFixed(2).replace('.',',')+'%':'—';
 const row=(label,value)=>'<div class="cds-report-bank-row"><span>'+E(label)+'</span><b>'+E(value)+'</b></div>';
 const card=(label,value,note)=>'<article class="cds-report-card"><small>'+E(label)+'</small><strong>'+E(value)+'</strong><span>'+E(note)+'</span></article>';
 const t=r.tthc,b=r.bank,p=r.payment,city=p.city,u=p.subunits;
 const rows=t.procedures.map(x=>'<tr><th scope="row">'+E(x.name)+'</th><td>'+fmt(x.inProgress)+'</td><td>'+fmt(x.rejected)+'</td><td>'+fmt(x.completed)+'</td><td>'+fmt(x.onTimeReported)+'</td><td>'+fmt(x.lateReported)+'</td></tr>').join('');
 return '<div class="cds-report" id="currentReport">'+
  '<div class="cds-report-heading"><div><span class="cds-report-tag">SỐ LIỆU MỚI · '+E(r.asOf.split('-').reverse().join('/'))+'</span><h2>Tổng hợp hoạt động nghiệp vụ</h2><p>'+E(reportPeriodLabel(r))+' · Tổng hợp số liệu cấp thành phố.</p></div><span class="cds-report-date">Cập nhật '+E(r.asOf.split('-').reverse().join('/'))+'</span></div>'+
  '<div class="cds-report-kpis">'+
   card('TTHC đang xử lý',fmt(t.inProgress),fmt(t.procedures.length)+' loại thủ tục trong báo cáo')+
   card('TTHC xử lý xong',fmt(t.completed),'Không tính hồ sơ đang xử lý')+
   card('Cơ quan có tài khoản ngân hàng',fmt(b.configured)+' / '+fmt(b.totalOrganizations),b.configuredPercent.toFixed(2).replace('.',',')+'% đã cấu hình')+
   card('Hồ sơ đảng phí đã nộp',fmt(city.paidCases),city.reportedRatePercent.toFixed(2).replace('.',',')+'% theo công thức báo cáo')+
  '</div>'+
  '<div class="cds-report-grid">'+
    '<section class="cds-report-panel cds-report-wide"><div class="cds-report-panel-head"><div><span>THỦ TỤC HÀNH CHÍNH</span><h3>Tình trạng xử lý hồ sơ</h3><p>'+E(t.period)+'</p></div><span class="cds-report-note">'+fmt(t.rejected)+' đã từ chối</span></div>'+
      '<div class="cds-report-table-wrap"><table class="cds-report-table"><thead><tr><th scope="col">Thủ tục</th><th scope="col">Đang xử lý</th><th scope="col">Đã từ chối</th><th scope="col">Đã xử lý xong</th><th scope="col">Đúng hạn theo nguồn</th><th scope="col">Trễ hạn</th></tr></thead><tbody>'+rows+'<tr class="cds-report-total"><th scope="row">Tổng cộng</th><td>'+fmt(t.inProgress)+'</td><td>'+fmt(t.rejected)+'</td><td>'+fmt(t.completed)+'</td><td>'+fmt(t.onTimeReported)+'</td><td>'+fmt(t.lateReported)+'</td></tr></tbody></table></div>'+
      '<p class="cds-report-footnote">'+fmt(t.onTimeReported)+' hồ sơ được xếp “xử lý đúng hạn”, '+fmt(t.lateReported)+' trễ hạn. Chỉ tiêu đúng hạn bao gồm hồ sơ đang xử lý, không chỉ hồ sơ đã hoàn thành.</p></section>'+
    '<section class="cds-report-panel"><div class="cds-report-panel-head"><div><span>TÀI KHOẢN NGÂN HÀNG</span><h3>Trạng thái cấp cơ quan</h3></div></div>'+
       '<div class="cds-report-bank"><div class="cds-report-bank-track"><i style="width:'+Number(b.configuredPercent).toFixed(2)+'%"></i></div><div class="cds-report-bank-row"><span>Đã có tài khoản</span><b>'+fmt(b.configured)+'</b></div><div class="cds-report-bank-row"><span>Chưa có tài khoản</span><b>'+fmt(b.notConfigured)+'</b></div><div class="cds-report-bank-row cds-report-bank-total"><span>Tổng cơ quan</span><b>'+fmt(b.totalOrganizations)+'</b></div></div>'+
       ''+row('Tỷ lệ có tài khoản',pct(b.configuredPercent))+'<p class="cds-report-footnote">Đây là tình trạng của <b>cơ quan, tổ chức</b>, không phải tài khoản cá nhân. Không công khai số tài khoản ngân hàng.</p></section>'+
    '<section class="cds-report-panel"><div class="cds-report-panel-head"><div><span>ĐẢNG PHÍ</span><h3>Thu nộp cấp thành phố</h3><p>'+E(p.periodLabel)+'</p></div></div>'+

       row('Tổng số đảng viên',fmt(city.totalMembers))+row('Tỷ lệ nộp theo báo cáo',pct(city.reportedRatePercent))+
       '<div class="cds-report-bank-row"><span>Đã nộp</span><b>'+fmt(city.paidCases)+'</b></div>'+
       '<div class="cds-report-bank-row"><span>Chờ nộp</span><b>'+fmt(city.awaitingPayment)+'</b></div>'+
       '<div class="cds-report-bank-row"><span>Chờ điều chỉnh</span><b>'+fmt(city.awaitingCorrection)+'</b></div>'+
       '<div class="cds-report-bank-row"><span>Chưa phát sinh hồ sơ</span><b>'+fmt(city.noRecord)+'</b></div>'+
       '<p class="cds-report-footnote">Tỷ lệ '+city.reportedRatePercent.toFixed(2).replace('.',',')+'% lấy theo công thức trong báo cáo. Không cộng các trạng thái này như những nhóm loại trừ nhau.</p></section>'+
    '<section class="cds-report-panel"><h3>Cơ cấu đảng viên và mẫu số báo cáo</h3>'+row('Sinh hoạt chính thức',fmt(city.officialMembers))+row('Sinh hoạt tạm thời',fmt(city.temporaryMembers))+row('Được miễn giảm',fmt(city.exemptMembers))+row('Mẫu số tính tỷ lệ',fmt(city.rateDenominator))+'<p class="cds-report-footnote">Tỷ lệ = hồ sơ đã nộp / (chính thức + tạm thời − miễn giảm).</p></section>'+
    reportUnitComparison(r,fmt,pct)+
   '</div>'+
   '<div class="cds-report-actions"><button class="btn" type="button" data-view="qa-all">Tra cứu hỏi – đáp kỹ thuật →</button></div>'+
  '</div>';
}
function reportPeriodLabel(r){return r.reportingPeriod?'Kỳ '+r.reportingPeriod.split('-').reverse().join('/'):r.payment.periodLabel;}
function currentReportDetail(section){
 const r=state.report;
 if(!r)return '<section class="panel cds-report-loading"><h2>Đang tải báo cáo tổng hợp</h2><p>Chưa có số liệu mới để hiển thị.</p></section>';
 const fmt=n=>Number.isFinite(n)?pretty.format(n):'—', pct=n=>Number.isFinite(n)?n.toFixed(2).replace('.',',')+'%':'—';
 const card=(label,value,note='')=>'<article class="cds-report-card"><small>'+E(label)+'</small><strong>'+E(value)+'</strong>'+(note?'<span>'+E(note)+'</span>':'')+'</article>';
 const row=(label,value)=>'<div class="cds-report-bank-row"><span>'+E(label)+'</span><b>'+E(value)+'</b></div>';
 const t=r.tthc,b=r.bank,p=r.payment,c=p.city,u=p.subunits;
 const date=E(r.asOf.split('-').reverse().join('/')),period=E(reportPeriodLabel(r));
 const titles={'tthc-stats':'Tình trạng xử lý thủ tục hành chính','bank-stats':'Tài khoản ngân hàng cơ quan','finance':'Thu nộp đảng phí cấp thành phố'};
 let body='';
 if(section==='tthc-stats'){
  const procMap={'1.014534':'chinh-thuc','2.002815':'tam-thoi','2.002816':'nhan-xet'};
  const columns=['inProgress','rejected','completed','onTimeReported','lateReported'];
  const rows=t.procedures.map(x=>'<tr><th scope="row">'+(viewAllowed(procMap[x.code])?'<button type="button" class="card-link" data-view="'+E(procMap[x.code])+'">'+E(x.name)+'</button>':E(x.name))+'</th>'+columns.map(k=>'<td>'+fmt(x[k])+'</td>').join('')+'</tr>').join('');
  body='<div class="cds-report-kpis">'+card('Đang xử lý',fmt(t.inProgress))+card('Đã từ chối',fmt(t.rejected))+card('Đã xử lý xong',fmt(t.completed))+card('Xử lý trễ hạn theo nguồn',fmt(t.lateReported))+'</div>'+
   '<section class="cds-report-panel"><div class="cds-report-panel-head"><div><h3>Chi tiết theo từng thủ tục</h3><p>'+E(t.period)+'</p></div></div><div class="cds-report-table-wrap"><table class="cds-report-table"><thead><tr><th>Thủ tục</th><th>Đang xử lý</th><th>Từ chối</th><th>Xử lý xong</th><th>Đúng hạn theo nguồn</th><th>Trễ hạn</th></tr></thead><tbody>'+rows+'<tr class="cds-report-total"><th>Tổng cộng</th>'+columns.map(k=>'<td>'+fmt(t[k])+'</td>').join('')+'</tr></tbody></table></div><p class="cds-report-footnote">Chỉ tiêu đúng hạn theo nguồn không đồng nghĩa với số hồ sơ đã hoàn thành đúng hạn. Không có dữ liệu chi tiết theo đơn vị.</p></section>';
 }else if(section==='bank-stats'){
  body='<div class="cds-report-kpis">'+card('Tổng cơ quan',fmt(b.totalOrganizations))+card('Đã có tài khoản',fmt(b.configured))+card('Chưa có tài khoản',fmt(b.notConfigured))+card('Tỷ lệ có tài khoản',pct(b.configuredPercent))+'</div>'+
   '<section class="cds-report-panel"><h3>Tình trạng cấu hình tài khoản</h3><div class="cds-report-bank-track"><i style="width:'+Math.min(100,Math.max(0,Number(b.configuredPercent)||0)).toFixed(2)+'%"></i></div>'+row('Đã có tài khoản',fmt(b.configured))+row('Chưa có tài khoản',fmt(b.notConfigured))+'<p class="cds-report-footnote">Thống kê cấp cơ quan, tổ chức; không phải tài khoản cá nhân. Không công khai số tài khoản hoặc danh sách chi tiết.</p></section>';
 }else{
  body='<div class="cds-report-kpis">'+card('Tổng số đảng viên',fmt(c.totalMembers))+card('Hồ sơ đã nộp',fmt(c.paidCases))+card('Tỷ lệ nộp theo báo cáo',pct(c.reportedRatePercent))+card('Chờ nộp',fmt(c.awaitingPayment))+'</div>'+
   '<div class="cds-report-grid"><section class="cds-report-panel"><h3>Trạng thái hồ sơ cấp thành phố</h3>'+row('Đã nộp',fmt(c.paidCases))+row('Chờ nộp',fmt(c.awaitingPayment))+row('Chờ điều chỉnh',fmt(c.awaitingCorrection))+row('Chưa phát sinh hồ sơ',fmt(c.noRecord))+'<p class="cds-report-footnote">Không cộng các trạng thái như những nhóm loại trừ nhau.</p></section>'+
   '<section class="cds-report-panel"><h3>Cơ cấu và mẫu số báo cáo</h3>'+row('Sinh hoạt chính thức',fmt(c.officialMembers))+row('Sinh hoạt tạm thời',fmt(c.temporaryMembers))+row('Được miễn giảm',fmt(c.exemptMembers))+row('Mẫu số tính tỷ lệ',fmt(c.rateDenominator))+'<p class="cds-report-footnote">Tỷ lệ dựa trên số hồ sơ đã nộp / (chính thức + tạm thời − miễn giảm). Website chỉ công khai số hồ sơ và tỷ lệ, không công khai số tiền.</p></section>'+
   reportUnitComparison(r,fmt,pct)+'</div>';
 }
 return '<div class="cds-report"><div class="cds-report-heading"><div><span class="cds-report-tag">BÁO CÁO TỔNG HỢP</span><h2>'+E(titles[section])+'</h2><p>'+period+'</p></div><span class="cds-report-date">Ngày xuất '+date+'</span></div>'+body+'<div class="cds-report-source">'+E(r.note)+'</div><div class="cds-report-actions"><button class="btn" data-view="overview">← Tổng quan</button> <button class="btn" data-view="qa-all">Tra cứu hỏi – đáp →</button></div></div>';
}
function procedureReportSummary(id){
 const r=state.report;if(!r)return '';
 if(id==='dang-phi'){
  const c=r.payment.city;
  return '<div class="cds-report"><div class="cds-report-kpis">'+stat('Hồ sơ đã nộp','Cấp thành phố',pretty.format(c.paidCases),'✓')+stat('Chờ nộp','Cấp thành phố',pretty.format(c.awaitingPayment),'◷')+stat('Tỷ lệ theo báo cáo','Cấp thành phố',c.reportedRatePercent.toFixed(2)+'%','◔')+'</div><div class="cds-report-actions"><button class="btn" data-view="finance">Thống kê đảng phí →</button></div></div>';
 }
 const codes={'chinh-thuc':'1.014534','tam-thoi':'2.002815','nhan-xet':'2.002816'};
 const t=r.tthc.procedures.find(x=>x.code===codes[id]);if(!t)return '';
 return '<section class="cds-report"><div class="cds-report-heading"><div><h2>Thống kê thủ tục</h2><p>'+E(r.tthc.period)+'</p></div><span class="cds-report-date">Ngày xuất '+E(r.asOf.split('-').reverse().join('/'))+'</span></div><div class="cds-report-kpis">'+stat('Đang xử lý','',pretty.format(t.inProgress),'◷')+stat('Đã từ chối','',pretty.format(t.rejected),'×')+stat('Đã xử lý xong','',pretty.format(t.completed),'✓')+stat('Trễ hạn theo nguồn','',pretty.format(t.lateReported),'◔')+'</div><div class="cds-report-actions"><button class="btn" data-view="tthc-stats">Xem toàn bộ thống kê TTHC →</button></div></section>';
}
function overview(){if(PUBLIC_SNAPSHOT_AND_QA_ONLY)return currentReportOverview();
 const q=published(),cats=Object.keys(GROUPS).filter(k=>viewAllowed('qa-'+k));
 const procs=Object.entries(PROCEDURES).filter(([id])=>viewAllowed(id));
 const stats=[];
 if(cats.length){
  stats.push(stat('Kho hỏi – đáp','Nội dung đã duyệt trong các nhóm đang bật',pretty.format(q.length),'?'));
  stats.push(stat('Nhóm hỗ trợ','Các nhóm đang công khai',pretty.format(cats.length),'▥'));
 }
 if(viewAllowed('finance')){
  stats.push(stat('Bảng thống kê','Phân tích và xếp hạng theo kỳ',state.stats?'Đã có':'Chờ duyệt','⇄'));
  stats.push(stat('Báo cáo đảng phí','Phiên bản thống kê công khai',(finance()||state.stats)?'Đã có':'Chờ duyệt','◈'));
 }
 if(viewAllowed('units'))stats.push(stat('Bảng tiến độ','Tiến độ theo đơn vị khi có dữ liệu',progress().length||'—','▤'));
 const procedureCards=procs.length?'<div class="section-heading"><div><h2>Thủ tục và hướng dẫn</h2><p>Các mục hiện được quản trị cho phép.</p></div></div><div class="category-grid procedure-category-grid">'+
  procs.map(([id,item])=>'<button type="button" class="category-card procedure-launch" data-view="'+E(id)+'"><span class="c-icon">'+E(item.icon)+'</span><b>'+E(item.title)+'</b><p>'+E(item.help)+'</p><div class="c-count">Mở chuyên mục →</div></button>').join('')+'</div>':'';
 const qaCardsGroup=cats.length?'<div class="section-heading"><div><h2>Kho tri thức – hỏi đáp</h2><p>Chỉ các nhóm đang bật và đã được duyệt công khai.</p></div>'+
  (viewAllowed('qa-all')?'<button class="card-link" data-view="qa-all">Xem tất cả →</button>':'')+'</div><div class="category-grid">'+
  cats.map(k=>{const t=GROUPS[k],count=q.filter(x=>x.group===k).length;
   return '<button class="category-card" type="button" data-view="qa-'+E(k)+'"><span class="c-icon">'+E(t.icon)+'</span><b>'+E(t.full)+'</b><p>Tìm kiếm hướng dẫn và câu trả lời được duyệt</p><div class="c-count">'+count+' mục công khai ↗</div></button>';
  }).join('')+'</div>':'';
 const latest=(viewAllowed('qa-all')&&q.length)?'<div class="section-heading"><div><h2>Câu hỏi mới công bố</h2><p>Chỉ những câu hỏi trong nhóm đang bật</p></div><button class="card-link" data-view="qa-all">Vào kho hỏi đáp →</button></div><section class="panel qa-latest-panel">'+qaCards([...q].sort((a,b)=>qaPriority(b)-qaPriority(a)||String(b.updated||'').localeCompare(String(a.updated||''))).slice(0,4))+'</section>':'';
 return (viewAllowed('finance')?financeCards({compact:true})+'<div class="overview-quick"><button data-view="finance" class="overview-quick-link">Xem báo cáo tổng hợp <span>↗</span></button></div>':'')+
  (stats.length?'<div class="stat-grid">'+stats.join('')+'</div>':'')+
  procedureCards+qaCardsGroup+latest+
  (viewAllowed('guide')&&procs.length?'<div class="overview-info-notice"><strong>Hướng dẫn sử dụng website</strong><p>Tra cứu hướng dẫn cho các danh mục đang bật.</p><button class="btn" data-view="guide">Mở hướng dẫn →</button></div>':'');
}
function unitRows(rows){const map=new Map();for(const row of rows){let arr=map.get(row.unit)||[];arr.push(row);map.set(row.unit,arr)}return [...map].map(([unit,data])=>({unit,avg:data.reduce((a,x)=>a+x.progress,0)/data.length,count:data.length,received:data.reduce((a,x)=>a+x.received,0),completed:data.reduce((a,x)=>a+x.completed,0)})).sort((a,b)=>b.avg-a.avg||a.unit.localeCompare(b.unit,'vi'))}
function progressTable(rows,{limit=0}={}){if(!rows.length)return msgEmpty('Chưa có dữ liệu tiến độ theo đơn vị');const all=unitRows(rows),shown=limit?all.slice(0,limit):all;return `<div class="table-shell"><table><thead><tr><th>STT</th><th>Đơn vị</th><th>Thủ tục có dữ liệu</th><th>Tiếp nhận</th><th>Hoàn thành hồ sơ</th><th>Tiến độ bình quân</th><th>Trạng thái</th></tr></thead><tbody>${shown.map((x,i)=>`<tr><td>${i+1}</td><td class="td-bold">${E(x.unit)}</td><td>${x.count}/${Object.keys(PROCEDURES).filter(k=>state.menu[k]===true).length}</td><td>${pretty.format(x.received)}</td><td>${pretty.format(x.completed)}</td><td style="min-width:130px"><div class="bar-track"><div class="bar-fill" style="width:${x.avg.toFixed(1)}%"></div></div><small>${x.avg.toFixed(1)}%</small></td><td><span class="badge ${x.avg>=99.9?'good':'warn'}">${x.avg>=99.9?'Hoàn thành':x.avg>0?'Đang triển khai':'Chưa triển khai'}</span></td></tr>`).join('')}</tbody></table></div>${limit?`<div class="small-note">Đang hiển thị ${shown.length}/${all.length} đơn vị. Bấm “Xem bảng tổng” để xem đầy đủ.</div>`:''}`}
const PROCEDURE_GUIDES={
 'chinh-thuc':{label:'Chuyển sinh hoạt Đảng chính thức',summary:'Tập hợp câu hỏi về hồ sơ chuyển sinh hoạt, trạng thái xử lý, dữ liệu tổ chức và những tình huống cần hỗ trợ.',tags:['chuyển sinh hoạt chính thức','hồ sơ chuyển sinh hoạt','chuyển đi chuyển đến'],hints:['Xem đúng hướng dẫn đang có hiệu lực do cơ quan quản lý ban hành','Đối chiếu thông tin tổ chức và trạng thái hồ sơ trên hệ thống được phân quyền','Nếu có lỗi, tra cứu câu hỏi liên quan hoặc báo đầu mối hỗ trợ theo quy định']},
 'tam-thoi':{label:'Chuyển sinh hoạt Đảng tạm thời',summary:'Tra cứu vướng mắc về hồ sơ chuyển tạm thời, thời gian và nơi sinh hoạt trong những trường hợp đã có hướng dẫn công khai.',tags:['chuyển sinh hoạt tạm thời','sinh hoạt tạm','chuyển tạm thời'],hints:['Xác định đúng loại thủ tục: tạm thời hay chính thức','Kiểm tra hướng dẫn hồ sơ theo thời điểm, thẩm quyền và đơn vị tiếp nhận','Tìm các tình huống tương tự trong kho QA đã duyệt trước khi gửi hỗ trợ']},
 'dang-phi':{label:'Thu, nộp đảng phí',summary:'Tra cứu nghiệp vụ khai báo, nộp đảng phí và xử lý vướng mắc thanh toán.',tags:['đảng phí','thanh toán','nộp đảng phí'],hints:['Kiểm tra hướng dẫn đã được công bố cho đúng vai trò','Đối chiếu trạng thái hồ sơ và thanh toán trên hệ thống có thẩm quyền','Tra cứu quy trình tổng hợp và câu hỏi liên quan trong kho hỏi – đáp']},
 'nhan-xet':{label:'Lấy ý kiến nhận xét nơi cư trú',summary:'Thông tin tra cứu dành cho người tìm hiểu thủ tục nhận xét nơi cư trú, luồng thực hiện và lỗi thao tác thường gặp.',tags:['nhận xét nơi cư trú','213','lấy ý kiến nhận xét'],hints:['Xác định đúng mục thủ tục và hình thức nộp hồ sơ trên cổng chính thức','Theo dõi hồ sơ bằng tài khoản có quyền và đối chiếu trạng thái hiện có','Tra cứu câu hỏi tương tự hoặc liên hệ đầu mối khi hồ sơ phát sinh vướng mắc']}
};
function procedureGuideView(){
 const id=state.view,p=PROCEDURES[id],g=PROCEDURE_GUIDES[id];if(!g)return currentReportDetail('finance');
 const candidates=published().filter(x=>x.group==='tthc').map(x=>({x,score:Math.max(...g.tags.map(t=>scoreQA(x,t)))})).filter(z=>z.score>=9).sort((a,b)=>b.score-a.score).slice(0,5).map(z=>z.x);
 return procedureReportSummary(id)+`<div class="guide-hero-pro"><div><div class="micro">CHUYÊN MỤC HỖ TRỢ NGHIỆP VỤ <span class="micro-line"></span> ${E(p.short.toUpperCase())}</div><h2>${E(g.label)}</h2><p>${E(g.summary)}</p><div class="guide-hero-actions"><button class="btn dark" data-view="qa-tthc">Tra cứu toàn bộ QA TTHC →</button><button class="btn" data-view="resources">Tài liệu &amp; liên kết ↗</button></div></div><div class="guide-hero-symbol" aria-hidden="true">${p.icon}</div></div>
 <div class="section-heading"><div><h2>Hướng dẫn tra cứu và xử lý vướng mắc</h2><p>Những bước kiểm tra chung; nội dung nghiệp vụ cụ thể theo tài liệu và QA đã duyệt</p></div><span class="badge warn">Không phải thống kê tiến độ</span></div>
 <div class="guide-steps-grid">${g.hints.map((t,i)=>`<div class="guide-step-card"><span>0${i+1}</span><p>${E(t)}</p></div>`).join('')}</div>
 <div class="section-heading"><div><h2>Câu hỏi liên quan đã công khai</h2><p>Được gợi ý từ kho QA TTHC hiện có</p></div><button class="card-link" data-view="qa-tthc">Mở kho TTHC →</button></div><section class="panel">${candidates.length?qaCards(candidates):msgEmpty('Chưa có QA liên quan được duyệt công khai')}</section>
 <div class="overview-info-notice"><strong>Chưa kết nối tiến độ xử lý theo đơn vị</strong><p>Vai trò cấp tỉnh không mặc định thấy hồ sơ của tất cả cấp dưới. Chúng tôi chỉ bổ sung bảng tiến độ sau khi có dữ liệu tổng hợp hợp lệ được phép công khai.</p></div>`;
}
function progressView(){const id=state.view,rows=progress();const src=id==='units'?rows:rows.filter(x=>x.procedure===id),q=fold(state.unitQuery);let filtered=src.filter(x=>!q||fold(x.unit).includes(q));const title=id==='units'?'Bảng tiến độ theo đơn vị':PROCEDURES[id]?.title;
return `${id==='dang-phi'?'<div class="mini-fin-lead">'+financeCards({compact:true})+'<button class="btn subtle" data-view="finance">Xem phân tích tài khoản ngân hàng →</button></div>':''}<div class="stat-grid">${stat('Bản ghi','Theo nhóm đang xem',src.length||'—','▤')}${stat('Đơn vị','Đơn vị có dữ liệu',src.length?new Set(src.map(x=>x.unit)).size:'—','⌂')}${stat('Tiến độ bình quân','Không tính bản ghi thiếu',src.length?(src.reduce((a,x)=>a+x.progress,0)/src.length).toFixed(1)+'%':'—','◔')}${stat('Hồ sơ hoàn thành','Theo bản ghi dữ liệu',src.length?pretty.format(src.reduce((a,x)=>a+x.completed,0)):'—','✓')}</div><section class="panel"><div class="panel-head"><div><h2>${E(title)}</h2><p>${id==='units'?'Theo dõi các danh mục đang hiển thị':E(PROCEDURES[id]?.help||'')}</p></div><span class="badge ${src.length?'good':'warn'}">${src.length?'Có dữ liệu':'Chưa kết nối dữ liệu'}</span></div><div class="toolbar"><div class="search"><input id="unitSearch" type="search" placeholder="Tìm tên đơn vị..." value="${E(state.unitQuery)}"></div><button class="btn" data-action="export-progress">⇩ Xuất CSV</button></div>${id==='units'?progressTable(filtered):filtered.length?`<div class="table-shell"><table><thead><tr><th>STT</th><th>Đơn vị</th><th>Hồ sơ tiếp nhận</th><th>Đã hoàn thành</th><th>Tiến độ</th><th>Cập nhật</th></tr></thead><tbody>${filtered.map((x,i)=>`<tr><td>${i+1}</td><td class="td-bold">${E(x.unit)}</td><td>${pretty.format(x.received)}</td><td>${pretty.format(x.completed)}</td><td><span class="progress-data-badge">${x.progress.toFixed(1)}%</span></td><td>${E(x.updated)}</td></tr>`).join('')}</tbody></table></div>`:msgEmpty('Chưa có dữ liệu tiến độ cho thủ tục này')}<div class="small-note">Nguồn dữ liệu tiến độ phải được thiết lập riêng theo đơn vị. Các QA trong Google Sheet không phải bảng thống kê hồ sơ, vì vậy website không tự suy ra số liệu.</div></section>`}
function selectedGroup(){return state.view.startsWith('qa-')&&state.view!=='qa-all'?state.view.slice(3):null}
function scoreQA(item,q){const f=fold(q).trim();if(!f)return 1;let question=fold(item.question),topic=fold(item.topic),keywords=fold(item.keywords),alts=fold(item.alternatives),answer=fold(item.answer),id=fold(item.id);let score=(id===f?20:0)+(question.includes(f)?11:0)+(topic.includes(f)?7:0)+(keywords.includes(f)?5:0)+(alts.includes(f)?5:0)+(answer.includes(f)?2:0);let words=f.split(/\s+/).filter(x=>x.length>=2);for(const w of words)score+=(question.includes(w)?2:0)+(topic.includes(w)?1.5:0)+(keywords.includes(w)?1.3:0)+(alts.includes(w)?1:0)+(answer.includes(w)?.25:0);
 const preferred=String(item.publicNote||'').includes('BẢN CHUẨN ƯU TIÊN');
 if(score>0&&preferred&&(question.includes(f)||topic.includes(f)||
    (words.length>=2&&words.filter(w=>question.includes(w)).length>=2)))score+=12;
 return score}
/* Training 05/11/2026: these approved QA have a separate reviewed process-update supplement. */
const TTHC_REVISED_QA=new Set(["QA006","QA007","QA017","QA026","QA030","QA033","QA042","QA063","QA104","QA110","QA111","QA120","QA122","QA003","QA005","QA008","QA012","QA014","QA018","QA022","QA027","QA028","QA034","QA036","QA047","QA052","QA053","QA056","QA057","QA058","QA059","QA060","QA061","QA062","QA087","QA093","QA094","QA095","QA101","QA103","QA112","QA113","QA114","QA115","QA004","QA029","QA031","QA089","QA090","QA106","QA121"]);
const V36_EDITED=new Set(['QA007','QA101','QA104','QA110','QA111','QA112','QA113','QA114','QA115','QA116','QA124']);
const V36_NEW=new Set(['QA128','QA129','QA132']);
const qaIsNew=x=>!state.demo&&Boolean(window.CDSTUHUE_STDV_DEC2026?.diagrams?.[x.id]);
const qaPriority=x=>qaIsNew(x)?(['STDV137','STDV138','STDV139'].includes(x.id)?11:10):0;
function qaPreview(answer){
 const s=String(answer||'').replace(/\s+/g,' ').trim();
 if(s.length<=210)return s;
 const chunk=s.slice(0,207),last=chunk.lastIndexOf(' ');
 return (last>=155?chunk.slice(0,last):chunk).trimEnd()+'…';
}
function qaCards(items){return `<div class="qa-list">${items.map(x=>`<button type="button" class="qa-item" data-qa="${E(x.id)}"><div class="qa-item-top"><span class="qa-id">${E(x.id)}</span>${qaIsNew(x)?`<span class="qa-flash-star" aria-label="Mới ngày 02/12/2026">Mới*(02/12/2026)</span>`:''}${(window.CDSTUHUE_V36_QA?.media?.[x.id]?.length||qaIsNew(x))?'<span class="qa-v36-featured">▣ CÓ HÌNH HƯỚNG DẪN</span>':''}<span class="qa-category">${E(GROUPS[x.group]?.name||'QA')}</span><span class="badge">${E(x.topic||'Hỏi đáp')}</span>${state.demo?'<span class="demo-demo">MINH HỌA</span>':''}</div><h3>${E(x.question)}</h3><p>${E(qaPreview(x.answer))}</p><div class="qa-item-bottom"><span>${E(x.updated||'')} · ${qaIsNew(x)?'Hướng dẫn mới':(V36_NEW.has(x.id)||V36_EDITED.has(x.id))?'Nội dung đã cập nhật':'Được xuất bản'}</span><span class="qa-arrow">↗</span></div></button>`).join('')}</div>`}
function qaView(){if(state.qaLoading&&!state.demo)return '<section class="panel cds-qa-loading" aria-busy="true"><h2>Kho hỏi – đáp kỹ thuật</h2><p>Đang kiểm tra danh sách câu hỏi đã duyệt công khai…</p><div class="cds-qa-skeleton" aria-hidden="true"><i></i><i></i><i></i></div><small>Không cần tải lại trang. Kho hỏi – đáp sẽ tự hiển thị khi nguồn công khai phản hồi.</small></section>';if(state.qaLoadError&&!state.qa.length&&!state.demo)return '<section class="panel"><h2>Kho hỏi – đáp kỹ thuật</h2><p>Chưa tải được dữ liệu công khai. Bạn có thể thử lại hoặc quay lại khi kết nối ổn định.</p><button type="button" class="btn" data-action="retry-qa">↻ Thử tải lại câu hỏi</button></section>';const q=published(),group=selectedGroup(),scope=group?q.filter(x=>x.group===group):q;const results=scope.map(x=>({x,s:scoreQA(x,state.query)})).filter(z=>!state.query||z.s>0).sort((a,b)=>(state.query?(b.s-a.s||qaPriority(b.x)-qaPriority(a.x)):(qaPriority(b.x)-qaPriority(a.x)))||String(b.x.updated||'').localeCompare(String(a.x.updated||''))||a.x.id.localeCompare(b.x.id)).map(z=>z.x);const total=results.length,pageSize=10,numPages=Math.max(1,Math.ceil(total/pageSize));state.page=Math.min(Math.max(0,state.page),numPages-1);
return `<div class="stat-grid">${stat('Công khai',group?GROUPS[group].full:'Các nhóm đang bật',scope.length,'?')}${Object.entries(GROUPS).filter(([k])=>viewAllowed('qa-'+k)).map(([k,v])=>stat(v.full,'QA được duyệt',q.filter(x=>x.group===k).length,v.icon)).join('')}</div><section class="panel"><div class="panel-head"><div><h2>Tra cứu câu hỏi – hướng dẫn xử lý</h2><p>Tìm cả từ khóa không dấu, câu hỏi tương tự và nội dung trả lời</p></div><span class="badge good">Danh sách được duyệt công khai</span></div><div class="toolbar"><div class="search"><input id="qaSearch" type="search" value="${E(state.query)}" placeholder="Nhập lỗi, nghiệp vụ hoặc câu hỏi..." autocomplete="off"></div><select id="qaGroup" class="selector" aria-label="Nhóm câu hỏi">${viewAllowed('qa-all')?`<option value="all" ${!group?'selected':''}>Tất cả hệ thống</option>`:''}${Object.entries(GROUPS).filter(([k])=>viewAllowed('qa-'+k)).map(([k,v])=>`<option value="${k}" ${group===k?'selected':''}>${E(v.full)}</option>`).join('')}</select></div>${scope.length?`${qaCards(results.slice(state.page*pageSize,(state.page+1)*pageSize))}${results.length?`<div class="page-nav"><span>${Math.min(state.page*pageSize+1,total)}–${Math.min((state.page+1)*pageSize,total)} / ${total} kết quả</span><div><button type="button" class="btn" data-action="prev" ${state.page===0?'disabled':''}>‹ Trước</button> <button type="button" class="btn" data-action="next" ${state.page>=numPages-1?'disabled':''}>Sau ›</button></div></div>`:msgEmpty('Không tìm thấy câu hỏi phù hợp')}`:msgEmpty('Chưa xuất bản câu hỏi nào trong nhóm này')}</section>`}
function resourcesView(){return `<div class="category-grid"><div class="panel"><div class="panel-head"><h2>◈ Kho TTHC</h2><span class="badge">Hỏi – đáp</span></div><p class="small-note">Hướng dẫn thủ tục, vướng mắc thanh toán và phân quyền từ các câu hỏi đã duyệt.</p><button class="btn dark" data-view="qa-tthc">Mở hỏi đáp →</button></div><div class="panel"><div class="panel-head"><h2>◷ Sổ tay Đảng viên</h2><span class="badge">Hỏi – đáp</span></div><p class="small-note">Tra cứu các tình huống sử dụng, tài khoản, sinh hoạt và điểm danh.</p><button class="btn dark" data-view="qa-stdv">Mở hỏi đáp →</button></div><div class="panel"><div class="panel-head"><h2>▥ CSDL 4.0</h2><span class="badge">Hỏi – đáp</span></div><p class="small-note">Tra cứu lỗi dữ liệu, đồng bộ và thông tin tài khoản.</p><button class="btn dark" data-view="qa-csdl">Mở hỏi đáp →</button></div></div><div class="section-heading"><h2>Tài liệu và hệ thống tham khảo</h2></div><section class="panel"><div class="guide-list"><div class="guide-item"><h3>Dịch vụ công của Đảng</h3><p>Truy cập bằng địa chỉ do cơ quan quản lý cung cấp. Website này chỉ hỗ trợ tra cứu, không tiếp nhận hay xử lý hồ sơ.</p></div><div class="guide-item"><h3>Website tham khảo Lào Cai</h3><p><a href="https://laocai-cds.github.io/tthc/" target="_blank" rel="noopener noreferrer">laocai-cds.github.io/tthc/ ↗</a> — giao diện dashboard tham khảo độc lập, số liệu và nghiệp vụ của Lào Cai không được nhập vào bản thống kê này.</p></div><div class="guide-item"><h3>Kho tài liệu địa phương</h3><p>Chưa cấu hình liên kết công khai. Khi có danh mục tài liệu được duyệt, có thể bổ sung ở trang này mà không cần thay các QA gốc.</p></div></div></section>`}
function guideView(){return `<div class="columns"><section class="panel"><div class="panel-head"><h2>Hướng dẫn sử dụng cho người xem</h2><span class="badge">Tra cứu công khai</span></div><div class="guide-list"><div class="guide-item"><h3>1. Tra cứu thủ tục và thống kê</h3><p>Tra cứu danh mục đang được hiển thị, kho QA công khai và chuyên đề thống kê đã duyệt. Dấu “—” nghĩa là chưa có dữ liệu, không phải số 0.</p></div><div class="guide-item"><h3>2. Tìm câu hỏi</h3><p>Mở Hỏi – đáp, gõ từ khóa có dấu hoặc không dấu. Chọn câu phù hợp để đọc đầy đủ nội dung trả lời.</p></div><div class="guide-item"><h3>3. Dùng trợ lý tra cứu nhanh</h3><p>Bấm nút ở góc menu, nhập vấn đề đang gặp. Công cụ gợi ý kết quả dựa trên tìm kiếm nội bộ; không gửi dữ liệu cho mô hình AI và không suy luận thêm câu trả lời.</p></div><div class="guide-item"><h3>4. In và xuất báo cáo</h3><p>Trong Báo cáo & xuất dữ liệu, chọn tải CSV công khai hoặc in báo cáo. Bảng tiến độ đang thiếu dữ liệu thì báo cáo sẽ ghi rõ tình trạng chưa kết nối.</p></div></div></section><section class="panel"><div class="panel-head"><h2>Hướng dẫn biên tập & xuất bản</h2><span class="badge warn">Dành cho quản trị</span></div><ol class="utility-steps"><li>Chỉnh nội dung gốc trong ba tab <b>QA TTHC</b>, <b>QA STDV</b>, <b>QA CSDL 4.0</b> như bình thường.</li><li>Mở tab <b>WEB_PUBLISH</b>, kiểm tra từng QA và đặt trạng thái <b>ĐÃ DUYỆT</b> nếu đủ điều kiện công khai.</li><li>Nếu nội dung có dữ liệu nhạy cảm, không duyệt trước khi sửa bản gốc hoặc tạo phiên bản công khai an toàn.</li><li>Thiết lập Apps Script và GitHub Actions theo README của gói mã nguồn; khi đó hệ thống mới tự cập nhật.</li><li>Đối với thống kê đảng phí, nhập số liệu đã cho phép công khai vào tab <b>WEB_FINANCE_PUBLIC</b> và xác nhận duyệt qua menu Apps Script. Sau khi đổi trạng thái thành <b>TẠM ẨN</b>, chờ lần xuất bản mới.</li></ol><div class="small-note"><strong>Lưu ý:</strong> Trang này là giao diện tra cứu và báo cáo. Không chứa mật khẩu, mã truy cập hoặc đường dẫn chỉnh sửa nội bộ của Google Sheet.</div><button class="btn" data-action="demo">◈ Thử giao diện với dữ liệu minh họa</button></section></div>`}
function reportsView(){const qa=published(),p=progress();return `<div class="report-hero"><div><h3>Xuất báo cáo từ dữ liệu đã công khai</h3><p>Không bao gồm cột Messages nội bộ, độ tin cậy nội bộ, nguồn hỏi và nguồn trả lời chưa duyệt.</p></div><div class="head-actions"><button class="btn dark" data-action="export-qa">⇩ QA (CSV)</button> <button class="btn" data-action="export-finance">⇩ Thống kê đảng phí</button> <button class="btn" data-action="export-progress">⇩ Tiến độ (CSV)</button> <button class="btn" data-action="upload-progress">⇧ Nhập JSON để xem thử</button><input type="file" id="progressFile" accept="application/json,.json" class="hidden"> <button class="btn" data-action="print">▤ In / PDF</button></div></div><div class="columns"><section class="panel"><div class="panel-head"><h2>Kho hỏi – đáp được xuất bản</h2><span class="badge good">${qa.length} QA</span></div><div class="mini-grid">${Object.entries(GROUPS).filter(([k])=>viewAllowed('qa-'+k)).map(([k,v])=>`<div class="mini-card"><span>${E(v.full)}</span><strong>${qa.filter(x=>x.group===k).length}</strong></div>`).join('')}<div class="mini-card"><span>Bản xuất</span><strong style="font-size:13px">${E(DATE(state.generatedAt))}</strong></div></div></section><section class="panel"><div class="panel-head"><h2>Tiến độ hành chính</h2><span class="badge ${p.length?'good':'warn'}">${p.length} bản ghi</span></div>${progressBars()}<div class="small-note">Khi chưa có số liệu được kết nối, không tự suy ra mức hoàn thành.</div></section></div><section class="panel"><div class="panel-head"><h2>Kiểm soát trước khi công khai</h2></div><p style="font-size:12px;color:#748396">Mọi nội dung đã xuất bản trên Internet có thể được lưu lại bởi công cụ tìm kiếm và người truy cập. Chỉ duyệt những câu hỏi và câu trả lời được phép công khai. Mặc định không xuất bản mã CCCD, số điện thoại, hồ sơ cụ thể, các đoạn hội thoại nội bộ và nguồn Messages.</p></section>`}
function subtitle(view){if(view==='overview')return ['Không gian điều hành số','Tổng hợp xử lý TTHC, tài khoản ngân hàng cơ quan và đảng phí theo báo cáo mới.'];if(view==='finance')return ['Thống kê đảng phí','Báo cáo tổng hợp cấp thành phố và 46 đơn vị'];if(view==='tthc-stats')return ['Thống kê TTHC','Tình trạng xử lý theo từng thủ tục'];if(view==='bank-stats')return ['Tài khoản ngân hàng cơ quan','Thống kê cấp cơ quan, tổ chức'];if(view==='units')return ['Bảng tiến độ tổng','Báo cáo tiến độ cho các danh mục hiện được phép hiển thị.'];if(PROCEDURES[view])return [PROCEDURES[view].title,PROCEDURES[view].help];if(view.startsWith('qa-')){const group=selectedGroup();return [group?'Hỏi – đáp '+GROUPS[group].full:'Kho hỏi – đáp kỹ thuật','Tra cứu các tình huống đã được xét duyệt công khai; tìm kiếm có dấu hoặc không dấu.']}if(view==='resources')return ['Tài liệu & liên kết','Thư viện tài nguyên và các hệ thống tham khảo được phép truy cập công khai.'];if(view==='reports')return ['Báo cáo & xuất dữ liệu','In báo cáo, tải bảng dữ liệu và kiểm tra trạng thái đồng bộ.'];if(view==='guide')return ['Hướng dẫn sử dụng','Cách tra cứu, báo cáo và kiểm duyệt nội dung xuất bản.'];return subtitle('overview')}
function render(){
 if(!state.menuReady){$('#page').innerHTML='<div class="notice"><strong>Đang tải danh mục công khai...</strong></div>';return;}
 if(!viewAllowed(state.view))state.view=firstVisibleView();
 const view=state.view;
 const page=view==='closed'?'<section class="panel"><h2>Chưa có danh mục công khai</h2><p>Trang hiện không có chuyên mục được bật. Quản trị viên có thể thay đổi danh mục trong bảng quản trị riêng tư.</p></section>':
 view==='overview'?overview():['finance','tthc-stats','bank-stats'].includes(view)?currentReportDetail(view):
 view==='units'?progressView():PROCEDURE_GUIDES[view]?procedureGuideView():
 view.startsWith('qa-')?qaView():view==='resources'?resourcesView():
 view==='reports'?reportsView():guideView();
 $('#page').innerHTML=page;
 const [title,sub]=view==='closed'?['Không có danh mục công khai','Các chức năng đã được quản trị viên tạm ẩn.']:subtitle(view);
 $('#pageTitle').textContent=title;const subtitleEl=$('#pageSubtitle');subtitleEl.textContent=sub;subtitleEl.hidden=!sub;
 $('#crumb').textContent=view.startsWith('qa-')?'Hỏi – đáp':title;
 $('#heroIndicator').textContent=view==='finance'||view==='dang-phi'?'₫':String(published().length).padStart(2,'0');
 
 $$('.nav-link').forEach(el=>el.classList.toggle('active',el.dataset.view===view));
 bindPage();
 applyMenuVisibility();
}
function route(view,{replace=false}={}){closePaymentDetail();
 if(!viewAllowed(view))view=firstVisibleView();
 if(state.view!==view){state.query='';state.page=0;state.unitQuery='';}
 state.view=view;
 const path=view.startsWith('qa-')?'hoi-dap.html':'index.html';
 const url=path+'?view='+encodeURIComponent(view);
 if(replace)history.replaceState({},'',url);else history.pushState({},'',url);
 render();window.scrollTo(0,0);closeMobile();
}
function syncFromUrl(){
 const url=new URL(location.href),v=url.searchParams.get('view');
 const requested=v||(/hoi-dap\.html$/.test(url.pathname)?'qa-all':'overview');
 if(!state.menuReady)state.pendingView=requested;
 state.view=viewAllowed(requested)?requested:firstVisibleView();
 state.query='';state.page=0;
 if(state.menuReady&&!viewAllowed(requested))
  history.replaceState({},'','index.html?view='+encodeURIComponent(state.view));
 render();
 const id=url.searchParams.get('id');
 if(id&&state.menuReady&&state.view.startsWith('qa-')){if(state.qaLoading)pendingQuestionId=id;else setTimeout(()=>openQA(id),0)};
}
function qaAllocationVisual(){
 const rows=[
  ['70%','Chi bộ thôn, tổ dân phố, sinh viên và nhóm đặc thù được quy định','Trên số thu tại chi bộ'],
  ['50%','Các chi bộ còn lại','Trên số thu tại chi bộ'],
  ['30%','Đảng ủy bộ phận','Trên phần còn lại sau khi chi bộ được giữ'],
  ['70%','Đảng ủy trực thuộc cơ sở','Trên phần còn lại sau cấp dưới'],
  ['70%','Đảng ủy cơ sở xã, phường, đặc khu','Trên phần còn lại sau cấp dưới'],
  ['50%','Các đảng ủy cơ sở còn lại','Trên phần còn lại sau cấp dưới']
 ];
 return '<div class="qa-alloc-inline"><h4>Bảng tỷ lệ phân bổ cần đối chiếu</h4><div class="qa-alloc-scroll"><table><thead><tr><th>Giữ lại</th><th>Loại tổ chức đảng</th><th>Cơ sở tính</th></tr></thead><tbody>'+rows.map(r=>'<tr><td><strong>'+E(r[0])+'</strong></td><td>'+E(r[1])+'</td><td>'+E(r[2])+'</td></tr>').join('')+'</tbody></table></div><p><strong>Ví dụ:</strong> Thu 100.000 đồng → Chi bộ thôn giữ 70.000 đồng → Chuyển lên 30.000 đồng → Nếu có Đảng ủy bộ phận, cấp này giữ 9.000 đồng (30% × 30.000 đồng).</p></div>';
}
function qaLegalAnswer(x){
 const lines=String(x.answer||'').split(/\n+/).map(z=>z.trim()).filter(Boolean);
 return '<div class="answer qa-inline-answer">'+lines.map(line=>'<p class="qa-answer-step">'+E(line)+'</p>'+(line.startsWith('6. Các đảng ủy cơ sở còn lại')?qaAllocationVisual():'')).join('')+'</div>';
}
function stdvDecVisual(x){
 const d=window.CDSTUHUE_STDV_DEC2026?.diagrams?.[x.id];if(!d||!Array.isArray(d.steps))return '';
 const steps=d.steps;const w=480,top=24,gap=92,h=top+steps.length*gap+12;
 const wrap=t=>{const a=[];let line='';for(const word of String(t).split(/\s+/)){if(line&&line.length+word.length>37){a.push(line);line=word}else line+=(line?' ':'')+word}if(line)a.push(line);return a;};
 const boxes=steps.map((step,i)=>{const y=top+i*gap,ls=wrap(step);return '<g><rect x="16" y="'+y+'" width="448" height="70" rx="12" fill="#fff" stroke="#cbdbe6"/><circle cx="44" cy="'+(y+35)+'" r="16" fill="#9d1420"/><text x="44" y="'+(y+40)+'" text-anchor="middle" fill="white" font-size="16" font-weight="bold">'+(i+1)+'</text>'+ls.map((v,j)=>'<text x="72" y="'+(y+35-(ls.length-1)*10+j*20+5)+'" fill="#243b50" font-size="17" font-weight="600">'+E(v)+'</text>').join('')+'</g>'+(i<steps.length-1?'<path d="M240 '+(y+72)+' v12 m-5 -5 l5 5 5 -5" fill="none" stroke="#9d1420" stroke-width="2"/>':'')}).join('');
 return '<figure class="qa-inline-photo" style="margin:16px 0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+E('Sơ đồ minh họa '+d.title)+'" style="display:block;width:100%;height:auto;max-width:600px;margin:auto;background:#f0f5f8;border-radius:12px;font-family:Arial,sans-serif">'+boxes+'</svg><figcaption>Sơ đồ minh họa quy trình, không phải ảnh chụp giao diện.</figcaption></figure>';
}
function stdvDecPhotos(x){
 const history={src:'assets/stdv-20261202-lich-su.svg',alt:'Ảnh trích màn hình Lịch sử miễn SHĐ và Đề nghị miễn SHĐ',caption:'Tài liệu HDSD Web – Miễn sinh hoạt: giao diện lịch sử và đề nghị, ảnh đã cắt bỏ thông tin cá nhân.'};
 const form={src:'assets/stdv-20261202-bieu-mau.svg',alt:'Ảnh trích biểu mẫu lập đề nghị miễn sinh hoạt trên Web',caption:'Tài liệu HDSD Web – Miễn sinh hoạt: biểu mẫu đề nghị, ảnh đã cắt bỏ thông tin cá nhân.'};
 const photos=({STDV118:[form],STDV119:[history],STDV120:[history,form],STDV121:[history],STDV125:[history]})[x.id]||[];
 return photos.map(p=>'<figure class="qa-inline-photo"><a href="'+E(p.src)+'" target="_blank" rel="noopener noreferrer" aria-label="Xem ảnh hướng dẫn kích thước lớn"><img loading="lazy" decoding="async" src="'+E(p.src)+'" alt="'+E(p.alt)+'" style="width:100%;height:auto;max-width:900px"></a><figcaption>'+E(p.caption)+'</figcaption></figure>').join('');
}
function qaAnswerContent(x){
 if(qaIsNew(x))return '<div class="answer qa-inline-answer">'+String(x.answer||'').split(/\n+/).map(line=>line.trim()).filter(Boolean).map(line=>'<p class="qa-answer-step">'+E(line)+'</p>').join('')+stdvDecVisual(x)+stdvDecPhotos(x)+'</div>';
 if(x.id==='QA124')return qaLegalAnswer(x);
 const photoSet=state.demo?[]:(window.CDSTUHUE_V36_QA?.media?.[x.id]||[]);
 const pics=photoSet.filter(p=>p.reviewed===true&&/^assets\/img\/v36-(?:photo-\d{2,3}|pdf)-[a-z0-9-]+\.(?:png|jpe?g)$/.test(p.src)&&typeof p.after==='string');
 if(!pics.length)return '<div class="answer">'+E(x.answer)+'</div>';
 const lines=String(x.answer||'').split(/\n+/).map(line=>line.trim()).filter(Boolean);
 const grouped=new Map();
 for(const pic of pics){
  const ix=lines.findIndex(line=>line.startsWith(pic.after));
  if(ix<0)continue;
  if(!grouped.has(ix))grouped.set(ix,[]);
  grouped.get(ix).push(pic);
 }
 const photograph=(pic)=>'<figure class="qa-inline-photo"><a href="'+E(pic.src)+'" target="_blank" rel="noopener noreferrer" aria-label="Xem ảnh thao tác kích thước lớn"><img loading="lazy" decoding="async" src="'+E(pic.src)+'" alt="'+E(pic.alt)+'"></a><figcaption>'+E(pic.caption)+'</figcaption></figure>';
 return '<div class="answer qa-inline-answer">'+lines.map((line,i)=>'<p class="qa-answer-step">'+E(line)+'</p>'+(grouped.has(i)?'<div class="qa-step-photos">'+grouped.get(i).map(photograph).join('')+'</div>':'')).join('')+'</div>';
}
function openQA(id){const resolved=window.CDSTUHUE_V36_QA?.mergedInto?.[id]||id;const x=published().find(x=>x.id===resolved);if(!x){toast('Không tìm thấy mã QA này trong bản công khai');return}$('#modalTitle').textContent=x.question;$('#modalGroup').textContent=GROUPS[x.group]?.full||x.group;$('#modalId').textContent=x.id+(state.demo?' · MINH HỌA':qaIsNew(x)?' · Mới*(02/12/2026)':'');$('#modalBody').innerHTML=`<h3>Trả lời</h3>${qaAnswerContent(x)}`;$('#qaModal').classList.remove('hidden');document.body.style.overflow='hidden';}
function closeQA(){if($('#qaModal').classList.contains('hidden'))return;$('#qaModal').classList.add('hidden');document.body.style.overflow='';}
function closeMobile(){$('#sidebar').classList.remove('mobile-open');$('#shade').classList.remove('mobile-open')}
function toast(msg){let el=$('#toast');el.textContent=msg;el.classList.remove('hidden');clearTimeout(toast._timer);toast._timer=setTimeout(()=>el.classList.add('hidden'),2600)}
function exportCsv(filename,rows){const s=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const b=new Blob(['\uFEFF'+s],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function exportProgress(){const rows=progress().filter(x=>state.view==='units'||!PROCEDURES[state.view]||x.procedure===state.view);exportCsv('tien-do-cong-khai.csv',[['Đơn vị','Thủ tục','Tiến độ %','Hồ sơ tiếp nhận','Hồ sơ hoàn thành','Cập nhật'],...rows.map(x=>[x.unit,PROCEDURES[x.procedure]?.title,x.progress,x.received,x.completed,x.updated])]);toast('Đã tạo CSV từ dữ liệu '+(state.demo?'MINH HỌA':'công khai'))}
function exportFinance(){
 const approved=state.demo?null:selectedFinanceStats();
 if(approved?.public===true&&approved?.reviewed===true&&approved.modules&&
   Object.keys(approved.modules).length){
  const m=approved.modules,rows=[
   ['Chỉ tiêu công khai','Giá trị'],
   ['Kỳ báo cáo',approved.period||''],
   ['Ngày xác nhận',approved.approvedDate||'']
  ];
  if(typeof m.payment?.completionRate==='number')
   rows.push(['Tỷ lệ thu nộp 46 Đảng bộ',m.payment.completionRate]);
  if(Number.isInteger(m.missing?.rowCount))
   rows.push(['Số dòng hồ sơ chưa khai báo',m.missing.rowCount]);
  if(Number.isInteger(m.banking?.registered))
   rows.push(['Tổ chức đã có tài khoản ngân hàng',m.banking.registered]);
  if(Number.isInteger(m.banking?.notRegistered))
   rows.push(['Tổ chức chưa có tài khoản ngân hàng',m.banking.notRegistered]);
  if(Array.isArray(m.ranking?.records)){
   rows.push([],['Thứ hạng','Đảng bộ','Tỷ lệ thu nộp']);
   m.ranking.records.forEach(r=>rows.push([r.rank,r.name,
     typeof r.rate==='number'?r.rate:'']));
  }
  exportCsv('thong_ke_dang_phi_da_duyet_'+(approved.period||'moi_nhat')+'.csv',rows);
  toast('Đã xuất thống kê từ cùng nguồn đã duyệt đang hiển thị');
  return;
 }
 const f=finance();
 if(!f){toast('Chưa có thống kê công khai để xuất');return;}
 exportCsv(state.demo?'THAM_KHAO_thong_ke_dang_phi.csv':'thong_ke_dang_phi_cong_khai.csv',
  [['CHÚ Ý',state.demo?'DỮ LIỆU MINH HỌA – CHƯA ĐƯỢC DUYỆT':'BẢN ĐÃ DUYỆT'],
   ['Kỳ',f.period],['Hồ sơ báo cáo',f.reportRecords],
   ['Chưa khai báo',f.notDeclared],['Chờ phê duyệt',f.waitingApproval],
   ['Chờ nộp',f.waitingPayment],['Nhóm tổ chức','Số tài khoản'],
   ...f.bankGroups.map(z=>[z.name,z.accounts])]);
 toast('Đã xuất bản '+(state.demo?'tham chiếu':'công khai'));
}
function exportQA(){exportCsv('hoi-dap-cong-khai.csv',[['Mã QA','Nhóm','Chủ đề','Câu hỏi','Trả lời','Cập nhật','Nguồn công khai'],...published().map(x=>[x.id,GROUPS[x.group]?.full,x.topic,x.question,x.answer,x.updated,x.sourceUrl||''])]);toast('Đã tạo CSV từ dữ liệu '+(state.demo?'MINH HỌA':'công khai'))}
function bindPage(){const uploader=$('#progressFile');if(uploader)uploader.onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>4*1024*1024)throw Error('Tệp quá lớn');const data=JSON.parse(await file.text());if(data.schema!==1||!Array.isArray(data.records))throw Error('Định dạng không hợp lệ');const clean=data.records.filter(validProgress).map(x=>({unit:String(x.unit),procedure:x.procedure,progress:Number(x.progress),received:Number(x.received)||0,completed:Number(x.completed)||0,updated:String(x.updated||'')}));if(!clean.length)throw Error('Không có bản ghi hợp lệ (cần public:true)');state.demo=false;state.local=true;state.progress=clean;updateGlobal();render();toast('Đã nhập '+clean.length+' bản ghi xem thử – KHÔNG tải lên mạng')}catch(err){toast('Không thể nhập tệp: '+err.message)}};const inp=$('#qaSearch');if(inp)inp.addEventListener('input',e=>{const pos=e.target.selectionStart;state.query=e.target.value;state.page=0;render();let x=$('#qaSearch');x.focus();x.setSelectionRange(Math.min(pos,x.value.length),Math.min(pos,x.value.length))});const sel=$('#qaGroup');if(sel)sel.onchange=e=>route(e.target.value==='all'?'qa-all':'qa-'+e.target.value);const unit=$('#unitSearch');if(unit)unit.oninput=e=>{const pos=e.target.selectionStart;state.unitQuery=e.target.value;render();let el=$('#unitSearch');el.focus();el.setSelectionRange(Math.min(pos,el.value.length),Math.min(pos,el.value.length))};
 const mon=$('#paymentMonthSelect');if(mon)mon.onchange=e=>selectPaymentMonth(e.target.value);
 const search=$('#paymentSearch');if(search)search.oninput=e=>{const pos=e.target.selectionStart;state.paymentQuery=e.target.value;render();let x=$('#paymentSearch');if(x){x.focus();x.setSelectionRange(Math.min(pos,x.value.length),Math.min(pos,x.value.length));}};
 const status=$('#paymentStatusFilter');if(status)status.onchange=e=>{state.paymentStatus=e.target.value;render()};
 const sort=$('#paymentSort');if(sort)sort.onchange=e=>{state.paymentSort=e.target.value;render()};
}
function toggleDemo(on){state.demo=on;state.page=0;updateGlobal();render();toast(on?'Đây là dữ liệu mẫu, KHÔNG PHẢI kết quả thực tế':'Đã tắt chế độ minh họa')}
function assistantResults(term){const q=term.trim();if(!q)return;const best=published().map(x=>({x,score:scoreQA(x,q)})).filter(o=>o.score>0).sort((a,b)=>b.score-a.score||a.x.id.localeCompare(b.x.id)).slice(0,5);const box=$('#assistantResults');if(!best.length){box.innerHTML='<div class="small-note">Chưa tìm thấy câu trả lời được duyệt phù hợp. Bạn có thể gửi câu hỏi mới khi quản trị bật tính năng tiếp nhận.</div>';return;}const lead=best[0],intro=lead.score>=10?'<div class="assistant-answer"><strong>Gợi ý phù hợp nhất từ kho đã duyệt</strong><p>'+E(lead.x.answer.slice(0,630))+(lead.x.answer.length>630?'…':'')+'</p><small>Chỉ là kết quả tra cứu theo từ khóa; hãy mở QA để đọc đầy đủ.</small></div>':'<div class="small-note">Có các câu liên quan; vui lòng kiểm tra nội dung trước khi áp dụng.</div>';box.innerHTML=intro+best.map(o=>'<button type="button" class="assistant-suggestion" data-qa="'+E(o.x.id)+'">'+E(o.x.question)+' <small>'+E(o.x.id)+' · Đọc câu trả lời →</small></button>').join('')}
async function loadQuestionFormConfig(){const notice=$('#questionNotice'),submit=$('#questionSubmit'),form=$('#questionForm');if(!notice||!submit||!form)return;try{const r=await fetch('data/questions-config.json',{cache:'no-store'});if(!r.ok)throw Error('Chưa có cấu hình');const data=await r.json();const url=new URL(data.endpoint||'');if(data.schema!==1||data.enabled!==true||url.protocol!=='https:'||url.hostname!=='script.google.com'||!url.pathname.endsWith('/exec'))throw Error('Chưa kích hoạt');form.action=url.href;submit.disabled=false;notice.textContent='Câu hỏi sẽ được gửi sang hộp tiếp nhận riêng tư để hỗ trợ xử lý. Không gửi CCCD, số điện thoại, mật khẩu, mã OTP hoặc thông tin cá nhân. Một tab mới sẽ hiển thị xác nhận.';}catch(e){submit.disabled=true;notice.textContent='Chức năng nhận câu hỏi mới chưa kích hoạt. Bạn vẫn tra cứu được QA đã duyệt trong kho.';}}

// Soft keyboard deterrence only. Browser menus, DevTools and published source remain accessible.
// Do not block contextmenu, text selection, clipboard shortcuts, print or screenshots.
function discourageSourceHotkeys(e){
 if(e.isComposing||e.altKey)return;
 const k=String(e.key||'').toLowerCase();
 const modifier=e.ctrlKey||e.metaKey;
 const sourceShortcut=modifier&&!e.shiftKey&&k==='u';
 const devtoolsShortcut=modifier&&e.shiftKey&&(k==='i'||k==='j'||k==='c');
 if(k==='f12'||sourceShortcut||devtoolsShortcut)e.preventDefault();
}
/* Public online session estimate: active tabs ping a short-lived Apps Script cache.
 * Do not store IPs, accounts or anything identifying a visitor. 
 * A failed/unconfigured service must show "—" rather than an invented count.
 */
function startOnlinePresence(){
 const element=document.getElementById('footerOnlineCount');
 const badge=document.getElementById('footerOnline');
 if(!element||!badge)return;
 let endpoint='',pending=false,request=null;
 const unavailable=()=>{
  element.textContent='—';
  badge.classList.remove('is-live');
 };
 const show=data=>{
  if(!data||data.schema!==1||data.ok!==true||
     !Number.isInteger(data.online)||data.online<0||data.online>1000){
   unavailable();return;
  }
  element.textContent=new Intl.NumberFormat('vi-VN').format(data.online)+(data.limited?'+':'');
  badge.classList.add('is-live');
  const visits=document.getElementById('sidebarVisitCount');
  if(visits&&Number.isSafeInteger(data.totalVisits)&&data.totalVisits>=123){
    visits.textContent=new Intl.NumberFormat('vi-VN').format(data.totalVisits);
    visits.parentElement.title='Tổng lượt truy cập tích lũy; mốc ban đầu 123, mỗi phiên mới cộng một lần';
  }
 };
 unavailable();
 let sid='';
 try{
  sid=sessionStorage.getItem('cdstuhue-online-session-v1')||'';
  if(!/^[0-9a-f]{32}$/.test(sid)){
   const bytes=crypto.getRandomValues(new Uint8Array(16));
   sid=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
   sessionStorage.setItem('cdstuhue-online-session-v1',sid);
  }
 }catch(_){return;}
 window.cdstuhueOnlineReceive=show; // Fixed JSONP callback in public Apps Script.
 const ping=()=>{
  if(!endpoint||document.visibilityState!=='visible'||pending)return;
  pending=true;
  const script=document.createElement('script');
  request=script;
  const u=new URL(endpoint);
  u.searchParams.set('kind','presence');
  u.searchParams.set('visitor',sid);
  // Anonymous browsing-session token, renewed after 30 minutes idle.
  let visit=sid;
  try{
    const now=Date.now(),key='cdstuhue-last-visit-v1';
    const last=JSON.parse(localStorage.getItem(key)||'null');
    if(last&&/^[0-9a-f]{32}$/.test(last.id)&&
      Number.isFinite(last.last)&&now>=last.last&&now-last.last<1800000){
      visit=last.id;
    }else{
      const bytes=crypto.getRandomValues(new Uint8Array(16));
      visit=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    }
    localStorage.setItem(key,JSON.stringify({id:visit,last:now}));
  }catch(_){/* Keep the in-tab token as fallback. */}
  u.searchParams.set('visit',visit);
  u.searchParams.set('r',String(Date.now()));
  script.src=u.toString();
  script.async=true;
  script.onerror=unavailable;
  script.onload=()=>{
   if(request===script)request=null;
   pending=false;
   script.remove();
  };
  // A timeout also covers script responses that never finish.
  document.head.appendChild(script);
  setTimeout(()=>{
   if(request!==script)return;
   request=null;pending=false;script.remove();unavailable();
  },15000);
 };
 readLiveStatsEndpoint().then(url=>{
  if(!url)throw Error('Public Apps Script endpoint unavailable');
  endpoint=url.toString();
  ping();
  setInterval(ping,75000);
  document.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible')ping();
  });
 }).catch(unavailable);
}
/* Independent QA timeout guard: even a stalled network promise must not
   leave the publicly visible QA page in an endless skeleton state. */
function finalizeQaLoadFromTimeout(){
 if(state.qaLoading&&!state.demo){
  state.qaLoading=false;
  state.qaLoadError=state.qa.length===0;
  updateGlobal();render();
 }
}
function boot(){document.addEventListener('keydown',discourageSourceHotkeys,true);startOnlinePresence();if(new URL(location.href).searchParams.get('demo')==='1')state.demo=true;syncFromUrl();loadData();const clock=()=>$('#clock').textContent=new Intl.DateTimeFormat('vi-VN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());clock();setInterval(clock,60000);
 document.addEventListener('click',async e=>{const node=e.target.closest('[data-view],[data-action],[data-qa],[data-payment-index]');if(!node)return;if(node.hasAttribute('data-payment-index')){openPaymentDetail(Number(node.dataset.paymentIndex));return}if(node.dataset.view){route(node.dataset.view);return}if(node.dataset.qa){openQA(node.dataset.qa);return}const a=node.dataset.action;if(a==='demo')toggleDemo(true);if(a==='retry-qa'){state.qaLoading=true;state.qaLoadError=false;render();setTimeout(finalizeQaLoadFromTimeout,12000);loadData().then(()=>refreshLivePublished());}if(a==='prev'){state.page=Math.max(0,state.page-1);render();}if(a==='next'){state.page++;render()}if(a==='upload-progress')$('#progressFile')?.click();if(a==='export-progress')exportProgress();if(a==='export-qa')exportQA();if(a==='export-finance')exportFinance();if(a==='export-payment-month')exportPaymentMonth();if(a==='print')window.print()});
 $('#endDemo').onclick=()=>{if(state.local){loadData();toast('Đã xóa dữ liệu xem thử cục bộ')}else toggleDemo(false)};$('#refreshBtn').onclick=()=>loadData().then(()=>toast('Đã tải lại dữ liệu xuất bản'));$('#openMenu').onclick=()=>{$('#sidebar').classList.add('mobile-open');$('#shade').classList.add('mobile-open')};$('#closeMenu').onclick=closeMobile;$('#shade').onclick=closeMobile;
 $('#closeModal').onclick=closeQA;$('#qaModal').onclick=e=>{if(e.target===$('#qaModal'))closeQA()};$('#closePaymentDetail').onclick=closePaymentDetail;$('#paymentModal').onclick=e=>{if(e.target===$('#paymentModal'))closePaymentDetail()};
 const assistant=$('#assistantWrap');
 const toggleAssistant=()=>{
  if(state.menu.assistant!==true)return;
  const opening=assistant.classList.contains('hidden');
  assistant.classList.toggle('hidden');
  if(opening){closeMobile();$('#assistantInput').focus();}
 };
 $('#openAssistant').onclick=toggleAssistant;
 $('#assistantMobileFab').onclick=toggleAssistant;$('#closeAssistant').onclick=()=>assistant.classList.add('hidden');$('#assistantForm').onsubmit=e=>{e.preventDefault();assistantResults($('#assistantInput').value)};if($('#askToggle'))$('#askToggle').onclick=()=>{const panel=$('#askPanel');panel.classList.toggle('hidden');$('#askToggle').setAttribute('aria-expanded',String(!panel.classList.contains('hidden')));if(!panel.classList.contains('hidden'))$('#questionText').focus()};if($('#questionForm'))$('#questionForm').onsubmit=e=>{if($('#questionSubmit').disabled){e.preventDefault();toast('Chưa kích hoạt nhận câu hỏi mới');return}const text=$('#questionText').value.trim();if(text.length<12||text.length>1200||/([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\b(?:0[35789]\d{8}|\d{12})\b)/i.test(text)){e.preventDefault();toast('Vui lòng không gửi thông tin cá nhân; câu hỏi dài 12–1200 ký tự');return}setTimeout(()=>{$('#questionText').value=''},200)};loadQuestionFormConfig();
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeQA();closePaymentDetail();assistant.classList.add('hidden');closeMobile()}});window.addEventListener('popstate',syncFromUrl);
 // Android Chrome can restore a frozen tab from back/forward cache.
 window.addEventListener('pageshow',e=>{
  if(e.persisted&&!state.demo&&!state.local){
   loadData().then(()=>{refreshLiveStats();refreshLivePublished();});
  }
 });
 // Public navigation is already embedded and safe to show immediately.
 // The data feeds run in parallel; live updates never block initial paint.
 firstPublicSync=false;
 updateGlobal();render();
 setTimeout(finalizeQaLoadFromTimeout,12000);
 startLiveStats();
 loadData();}
window.CDSTUHUE_TEST={fold,scoreQA,normQA,validProgress};
boot();
})();
