/**
 * CDSTUHUE OWNER-ONLY ADMIN PORTAL (standalone Apps Script project).
 *
 * CRITICAL: Deploy as a SECOND Web App, "Execute as Me", access "Only myself".
 * NEVER deploy as "Anyone" or add this file to the public QA Web App project.
 * All privileged RPCs check a short-lived server-side session. The static
 * GitHub Pages website never receives a password, credential or sheet ID.
 *
 * Script Properties (private):
 *  CDSTUHUE_STATS_HUB_ID = the private STATS HUB ID
 *  CDSTUHUE_ADMIN_INITIAL_PASSWORD = one-time 12+ character password
 * Run cdsAdminBootstrap from the editor ONCE; it writes a salted hash and
 * deletes CDSTUHUE_ADMIN_INITIAL_PASSWORD. Only then deploy this Web App.
 */
const CDS_ADMIN_MENU_KEYS_=[
 'overview','finance','units','chinh-thuc','tam-thoi','nhan-xet','dang-phi',
 'qa-all','qa-tthc','qa-stdv','qa-csdl','resources','reports','guide','assistant'
];
const CDS_ADMIN_MODULE_KEYS_=[
 'TỔNG HỢP THU NỘP','XẾP HẠNG 46 ĐƠN VỊ',
 'CHƯA KHAI BÁO THEO ĐƠN VỊ CHA','TÀI KHOẢN NGÂN HÀNG'
];
const CDS_ADMIN_SOURCE_KEYS_=['THU_NOP','THU_NOP_CITY','CHUA_KHAI','NGAN_HANG'];
const CDS_ADMIN_SOURCE_KEYS_V4_=['THU_NOP','THU_NOP_CITY','TTHC','NGAN_HANG'];
function cdsAdminStageKeys_(rows){
 return rows.some(r=>String(r[0]||'').trim()==='TTHC')?
  CDS_ADMIN_SOURCE_KEYS_V4_:CDS_ADMIN_SOURCE_KEYS_;
}
// No manual KY_BAO_CAO switch: use the review date of the current Excel batch.
function cdsAdminCurrentMonth_(){
 return Utilities.formatDate(new Date(),'Asia/Ho_Chi_Minh','yyyy-MM').slice(0,7);
}
function cdsAdminGuardMonth_(candidate,live){
 const now=cdsAdminCurrentMonth_();
 if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(candidate)||candidate>now)
  throw Error('Kỳ '+candidate+' chưa đến hoặc không hợp lệ; hiện tại '+now);
 if(/^20\d{2}-(0[1-9]|1[0-2])$/.test(live)&&candidate<live)
  throw Error('Không được thay nguồn kỳ '+live+' bằng dữ liệu kỳ cũ '+candidate);
 return now;
}
const CDS_ADMIN_TTL_=1500; // 25 minutes, nothing persisted in browser
function cdsAdminProps_(){return PropertiesService.getScriptProperties();}
function cdsAdminHash_(s){
 const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s));
 return bytes.map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
}
function cdsAdminEquals_(a,b){
 const x=String(a||''),y=String(b||'');
 let mismatch=x.length^y.length;
 for(let i=0;i<Math.max(x.length,y.length);i++)
   mismatch|=(x.charCodeAt(i)||0)^(y.charCodeAt(i)||0);
 return mismatch===0;
}
/** Run manually from Apps Script editor, never from the public site. */
function cdsAdminBootstrap(){
 const p=cdsAdminProps_();
 if(p.getProperty('CDSTUHUE_ADMIN_PASSWORD_HASH'))
   throw Error('Mật khẩu quản trị đã được cài; không tự ghi đè.');
 if(!p.getProperty('CDSTUHUE_STATS_HUB_ID'))
   throw Error('Thiếu CDSTUHUE_STATS_HUB_ID');
 const initial=p.getProperty('CDSTUHUE_ADMIN_INITIAL_PASSWORD')||'';
 if(initial.length<12||initial.length>128)
   throw Error('Mật khẩu ban đầu phải có từ 12 đến 128 ký tự.');
 const salt=Utilities.getUuid()+Utilities.getUuid();
 p.setProperties({
   CDSTUHUE_ADMIN_PASSWORD_SALT:salt,
   CDSTUHUE_ADMIN_PASSWORD_HASH:cdsAdminHash_(salt+'|'+initial)
 },false);
 p.deleteProperty('CDSTUHUE_ADMIN_INITIAL_PASSWORD');
 console.log('Đã thiết lập mật khẩu băm và xóa mật khẩu ban đầu. Không ghi lại mật khẩu.');
 return 'Đã tạo mật khẩu. Tiếp theo hãy triển khai Web App chỉ cho chủ sở hữu.';
}
function doGet(){
 return HtmlService.createHtmlOutputFromFile('Admin')
   .setTitle('Quản trị CDSTUHUE')
   .addMetaTag('viewport','width=device-width, initial-scale=1');
}
function cdsAdminSession_(token){
 if(typeof token!=='string'||!(/^[0-9a-f-]{73}$/i.test(token)))
   throw Error('Phiên đăng nhập không hợp lệ. Đăng nhập lại.');
 const key='cdsadmin_session_'+cdsAdminHash_(token);
 if(CacheService.getScriptCache().get(key)!=='YES')
   throw Error('Phiên đã hết hạn. Vui lòng đăng nhập lại.');
 return key;
}
function cdsAdminLogin(password){
 const p=cdsAdminProps_(),cache=CacheService.getScriptCache();
 const key='cdsadmin_failed_login',fail=Number(cache.get(key)||0);
 if(fail>=5)throw Error('Quá nhiều lượt đăng nhập. Hãy thử lại sau 15 phút.');
 if(!p.getProperty('CDSTUHUE_ADMIN_PASSWORD_HASH'))
   throw Error('Chưa thiết lập mật khẩu quản trị trong Apps Script.');
 const candidate=cdsAdminHash_((p.getProperty('CDSTUHUE_ADMIN_PASSWORD_SALT')||'')+
   '|'+String(password||''));
 if(!cdsAdminEquals_(candidate,p.getProperty('CDSTUHUE_ADMIN_PASSWORD_HASH'))){
   cache.put(key,String(fail+1),900);
   throw Error('Mật khẩu không đúng.');
 }
 cache.remove(key);
 const token=Utilities.getUuid()+'-'+Utilities.getUuid();
 cache.put('cdsadmin_session_'+cdsAdminHash_(token),'YES',CDS_ADMIN_TTL_);
 return {token,expiresInSeconds:CDS_ADMIN_TTL_};
}
function cdsAdminLogout(token){
 const key=cdsAdminSession_(token);
 CacheService.getScriptCache().remove(key);
 return {ok:true};
}
function cdsAdminHub_(token){
 cdsAdminSession_(token);
 const id=cdsAdminProps_().getProperty('CDSTUHUE_STATS_HUB_ID');
 if(!id)throw Error('Chưa cấu hình STATS HUB');
 return SpreadsheetApp.openById(id);
}
/**
 * Suggest the actual Excel export date only if BOTH payment filenames carry
 * the same unambiguous DDMMYYYY date. Never derive it from the current clock.
 */
function cdsAdminSuggestedStageDate_(rows){
 const keys=['THU_NOP','THU_NOP_CITY'],dates=[];
 for(const key of keys){
   const item=rows.find(r=>String(r[0]||'').trim()===key);
   if(!item)return '';
   const source=String(item[6]||'').trim();
   const matches=[...source.matchAll(/(?:^|[_-])([0-3]\d)(0[1-9]|1[0-2])(20\d{2})(?=[_.-]|$)/g)];
   if(matches.length!==1)return '';
   const m=matches[0],date=m[3]+'-'+m[2]+'-'+m[1];
   const stamp=new Date(date+'T00:00:00Z');
   if(!Number.isFinite(stamp.getTime())||stamp.toISOString().slice(0,10)!==date)return '';
   dates.push(date);
 }
 return dates[0]===dates[1]?dates[0]:'';
}
function cdsAdminValidateReportDate_(date){
 const iso=String(date||'').trim();
 if(!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(iso))
   throw Error('Chọn ngày nguồn theo YYYY-MM-DD, ví dụ 2026-10-28');
 const parsed=new Date(iso+'T00:00:00Z');
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==iso)
   throw Error('Ngày nguồn không tồn tại trên lịch');
 return iso;
}
// Export date and reporting month are separate. First-of-month exports
// suggest the preceding month, but the owner explicitly chooses the period.
function cdsAdminV4DefaultPeriod_(exportDate){
 const d=cdsAdminValidateReportDate_(exportDate);
 if(d.slice(8)!=='01')return d.slice(0,7);
 const y=Number(d.slice(0,4)),m=Number(d.slice(5,7));
 return m===1?(y-1)+'-12':y+'-'+String(m-1).padStart(2,'0');
}
function cdsAdminV4SelectedPeriod_(confirmation,exportDate,livePeriod){
 const m=String(confirmation||'').trim().match(/^DUYET (20\d{2}-(?:0[1-9]|1[0-2]))$/);
 if(!m)throw Error('Xác nhận sai. Chọn kỳ báo cáo và nhập DUYET YYYY-MM');
 const date=cdsAdminValidateReportDate_(exportDate);
 if(m[1]>date.slice(0,7))throw Error('Kỳ báo cáo không được sau tháng xuất Excel');
 cdsAdminGuardMonth_(m[1],livePeriod);
 return m[1];
}
function cdsAdminGetSnapshot(token){
 const hub=cdsAdminHub_(token);
 const menu=hub.getSheetByName('QUAN_TRI_DANH_MUC'),
   policy=hub.getSheetByName('DUYET_WEBSITE'),
   staging=hub.getSheetByName('DU_LIEU_CHO_DUYET');
 if(!menu||!policy)throw Error('STATS HUB thiếu tab quản trị');
 const menuValues=menu.getRange(2,1,Math.min(30,menu.getLastRow()-1),5).getDisplayValues();
 const moduleValues=policy.getRange(2,1,Math.min(20,policy.getLastRow()-1),5).getDisplayValues();
 const nav=menuValues.filter(r=>CDS_ADMIN_MENU_KEYS_.includes(r[0]))
  .map(r=>({id:r[0],name:String(r[1]||r[0]).slice(0,110),
    visible:String(r[2]).trim()==='HIỆN',group:String(r[4]||'').slice(0,80)}));
 const modules=moduleValues.filter(r=>CDS_ADMIN_MODULE_KEYS_.includes(r[0]))
  .map(r=>({name:r[0],approved:String(r[1]).trim()==='ĐÃ DUYỆT',
    approvedOn:String(r[3]||'').slice(0,30),
    scope:String(r[4]||'').slice(0,300)}));
 const staged=staging?staging.getRange(2,1,4,9).getDisplayValues()
  .filter(r=>[...CDS_ADMIN_SOURCE_KEYS_,'TTHC'].includes(r[0]))
  .map(r=>({code:r[0],name:String(r[1]||'').slice(0,130),
    rows:Number(r[4])||0,snapshot:String(r[5]||'').slice(0,20),
    status:String(r[7]||'').slice(0,50)})):[];
 const qaId=cdsAdminProps_().getProperty('CDSTUHUE_QA_SHEET_ID')||'';
 const current=hub.getSheetByName('NGUON_4_FILE');
 const live=current?current.getRange(2,1,4,8).getDisplayValues():[];
 const stageRows=staging?staging.getRange(2,1,4,9).getDisplayValues():[];
 const exportDate=staged.length===4?String(staged[0].snapshot||''):'';
 const exportMonth=exportDate.slice(0,7);
 const currentPeriod=cdsAdminCurrentMonth_();
 const stageKeys=cdsAdminStageKeys_(stageRows),v4=stageKeys.includes('TTHC');
 const complete=stageKeys.every(k=>staged.some(r=>r.code===k&&
   r.status==='ĐÃ DUYỆT'&&(v4?r.snapshot===exportDate:r.snapshot.slice(0,7)===exportMonth)));
 const alreadyLive=stageKeys.every(k=>{
   const row=stageRows.find(r=>r[0]===k),active=live.find(r=>r[0]===k);
   return row&&active&&row[2]===active[2]&&row[3]===active[3];
 });
 let pendingWarning='';
 try{
   const rawStage=cdsAdminProps_().getProperty('CDSTUHUE_PENDING_STAGE_JSON');
   if(rawStage){
     const pending=JSON.parse(rawStage),a=pending.sources?.THU_NOP_CITY?.summary?.notFiled,
       b=pending.sources?.CHUA_KHAI?.summary?.rows;
     if(Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&Math.abs(a-b)===1)
       pendingWarning=cdstuhueMissingCountReconcile_(a,b);
   }
 }catch(error){console.warn('Cannot read optional pre-promotion warning');}
 const suggestedSnapshot=cdsAdminSuggestedStageDate_(stageRows);
 const activePeriod=String(live.find(r=>r[0]==='THU_NOP')?.[5]||'').slice(0,7);
 let period=exportMonth,validDate=false;
 if(v4&&complete){try{cdsAdminValidateReportDate_(exportDate);validDate=true;period=cdsAdminV4DefaultPeriod_(exportDate);if(activePeriod>period&&activePeriod<=exportMonth)period=activePeriod;}catch(e){}}
 const publisherStatus=v4&&complete&&!alreadyLive?cdsAdminV4PublisherStatus_():{ready:!v4,reason:''};
 const eligible=complete&&!alreadyLive&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(period)&&period<=currentPeriod&&(!v4||validDate);
 const promotion={period,currentPeriod,warning:pendingWarning,v4,exportDate,exportMonth,activePeriod,
  canChoosePeriod:!!(v4&&eligible),publisherReady:publisherStatus.ready,
  reason:!complete?'Chưa đủ 4 nguồn đã duyệt.':v4&&!validDate?'Ngày xuất Excel chưa hợp lệ.':v4&&!publisherStatus.ready?publisherStatus.reason:'',
  ready:!!(publisherStatus.ready&&eligible),
   completed:!!alreadyLive};
 return {nav,modules,staged,promotion,suggestedSnapshot,serverTime:new Date().toISOString(),
   links:{hub:hub.getUrl(),
     qa:/^[A-Za-z0-9_-]{20,}$/.test(qaId)?
       'https://docs.google.com/spreadsheets/d/'+qaId+'/edit':''},
   excelInputConfigured:!!cdsAdminProps_().getProperty('CDSTUHUE_EXCEL_INBOX_FOLDER_ID'),
   hasPendingBatch:!!cdsAdminProps_().getProperty('CDSTUHUE_PENDING_STAGE_JSON'),
   info:'Thay đổi tại đây được lưu vào STATS HUB. Website đồng bộ theo lịch GitHub.'};
}
function cdsAdminAudit_(hub,action,key,oldValue,newValue){
 let sheet=hub.getSheetByName('NHAT_KY_QUAN_TRI');
 if(!sheet){
   sheet=hub.insertSheet('NHAT_KY_QUAN_TRI');
   sheet.getRange(1,1,1,6).setValues([[
     'THỜI GIAN','HÀNH ĐỘNG','ĐỐI TƯỢNG','TRƯỚC','SAU','NGUỒN']]);
   sheet.setFrozenRows(1);
 }
 sheet.appendRow([new Date(),action,key,String(oldValue).slice(0,120),
   String(newValue).slice(0,120),'OWNER-ONLY ADMIN PORTAL']);
}
function cdsAdminSetMenu(token,id,on){
 if(typeof on!=='boolean'||!CDS_ADMIN_MENU_KEYS_.includes(id))
   throw Error('Danh mục không hợp lệ');
 if(id==='overview'&&!on)throw Error('Tổng quan bắt buộc hiển thị');
 const hub=cdsAdminHub_(token);
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(10000))throw Error('Đang có thao tác quản trị khác');
 try{
   const sh=hub.getSheetByName('QUAN_TRI_DANH_MUC');
   const rows=sh.getRange(2,1,sh.getLastRow()-1,3).getDisplayValues();
   const index=rows.findIndex(r=>r[0]===id);
   if(index<0)throw Error('Không thấy danh mục trong STATS HUB');
   const newValue=on?'HIỆN':'ẨN',oldValue=rows[index][2];
   if(oldValue!==newValue){
     sh.getRange(index+2,3).setValue(newValue);
     cdsAdminAudit_(hub,'ẨN/HIỆN DANH MỤC',id,oldValue,newValue);
   }
   return {ok:true,id,visible:on};
 }finally{lock.releaseLock();}
}
function cdsAdminSetModule(token,name,on){
 if(typeof on!=='boolean'||!CDS_ADMIN_MODULE_KEYS_.includes(name))
   throw Error('Phân hệ không được phép quản trị');
 const hub=cdsAdminHub_(token),lock=LockService.getScriptLock();
 if(!lock.tryLock(10000))throw Error('Đang có thao tác quản trị khác');
 try{
   const sh=hub.getSheetByName('DUYET_WEBSITE');
   const rows=sh.getRange(2,1,sh.getLastRow()-1,5).getDisplayValues();
   const index=rows.findIndex(r=>r[0]===name);
   if(index<0)throw Error('Không tìm thấy phân hệ');
   const row=index+2,oldValue=rows[index][1],newValue=on?'ĐÃ DUYỆT':'TẠM ẨN';
   if(on&&!String(rows[index][4]||'').trim())
     throw Error('Chưa có phạm vi công khai được duyệt; không thể tự cấp quyền mới');
   if(oldValue!==newValue){
     sh.getRange(row,2).setValue(newValue);
     if(on)sh.getRange(row,4).setValue(
       Utilities.formatDate(new Date(),'Asia/Ho_Chi_Minh','yyyy-MM-dd'));
     cdsAdminAudit_(hub,'DUYỆT/ẨN THỐNG KÊ',name,oldValue,newValue);
   }
   return {ok:true,name,approved:on};
 }finally{lock.releaseLock();}
}
function cdsAdminSetStagedReview(token,code,on,snapshot){
 if(typeof on!=='boolean'||![...CDS_ADMIN_SOURCE_KEYS_,'TTHC'].includes(code))
   throw Error('Mã nguồn không hợp lệ');
 const iso=String(snapshot||'').trim();
 if(!/^20\d{2}-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.test(iso))
   throw Error('Ngày nguồn phải có dạng YYYY-MM hoặc YYYY-MM-DD');
 const hub=cdsAdminHub_(token),lock=LockService.getScriptLock();
 if(!lock.tryLock(10000))throw Error('Đang có thao tác quản trị khác');
 try{
   const sh=hub.getSheetByName('DU_LIEU_CHO_DUYET');
   if(!sh)throw Error('Chưa có bảng dữ liệu chờ duyệt');
   const rows=sh.getRange(2,1,4,9).getDisplayValues();
   const index=rows.findIndex(r=>r[0]===code);
   if(index<0)throw Error('Không tìm thấy nguồn chờ duyệt');
   if(!String(rows[index][2]||'').trim()||
      !String(rows[index][3]||'').trim()||
      !(Number(rows[index][4])>0))
     throw Error('Nguồn chưa có Sheet nháp hợp lệ');
   // Does NOT switch NGUON_4_FILE and never overrides owner promotion gate.
   const oldValue=rows[index][7],next=on?'ĐÃ DUYỆT':'CHỜ DUYỆT';
   sh.getRange(index+2,6).setValue(iso);
   sh.getRange(index+2,8).setValue(next);
   cdsAdminAudit_(hub,'DUYỆT NHÁP (CHƯA CHUYỂN NGUỒN)',code,oldValue,next);
   return {ok:true,code,reviewed:on,activated:false};
 }finally{lock.releaseLock();}
}


/**
 * Explicit owner approval of the entire validated staged batch. Does not
 * promote sources or publish anything. The suggested date must agree with
 * BOTH report filenames and the owner's selected reporting period.
 */
function cdsAdminApproveStagedBatch(token,reportDate){
 const hub=cdsAdminHub_(token),date=cdsAdminValidateReportDate_(reportDate);
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(30000))throw Error('Đang có người xử lý Excel; vui lòng thử lại');
 try{
   const sh=hub.getSheetByName('DU_LIEU_CHO_DUYET');
   if(!sh)throw Error('Không có dữ liệu nháp để duyệt');
   const rows=sh.getRange(2,1,4,9).getDisplayValues();
   const keys=cdsAdminStageKeys_(rows);
   if(rows.length!==4||keys.some(k=>rows.filter(r=>r[0]===k).length!==1))
     throw Error('Không có đủ bốn nguồn nháp khác loại');
   const autoDate=cdsAdminSuggestedStageDate_(rows);
   if(autoDate&&autoDate!==date)
     throw Error('Ngày nhập '+date+' không trùng ngày xuất báo cáo '+autoDate+
       '. Vui lòng kiểm tra lại hai Excel thu nộp.');
   const activeRegistry=hub.getSheetByName('NGUON_4_FILE');
   const liveRows=activeRegistry?activeRegistry.getRange(2,1,4,8).getDisplayValues():[];
   const oldPayment=liveRows.find(r=>r[0]==='THU_NOP');
   if(!keys.includes('TTHC'))cdsAdminGuardMonth_(date.slice(0,7),String(oldPayment?.[5]||'').slice(0,7));
   else if(date>Utilities.formatDate(new Date(),'Asia/Ho_Chi_Minh','yyyy-MM-dd'))throw Error('Ngày xuất Excel không được nằm trong tương lai');
   const pendingRaw=cdsAdminProps_().getProperty('CDSTUHUE_PENDING_STAGE_JSON');
   if(!pendingRaw)throw Error('Không có bản kiểm tra Excel đang chờ. Cần tạo nháp lại.');
   let pending;
   try{pending=JSON.parse(pendingRaw)}catch(_){throw Error('Bản kiểm tra Excel không hợp lệ; tạo lại nháp');}
   if(pending.mode!=='STAGED_AWAITING_REVIEW'||pending.reconciled!==true)
     throw Error('Bốn Excel chưa qua bước kiểm tra đối chiếu');
   for(const key of keys){
     const row=rows.find(r=>r[0]===key),src=pending.sources?.[key];
     if(!src||row[2]!==src.id||row[3]!==src.tab||
       Number(row[4])!==src.summary?.rows||row[6]!==src.sourceName)
       throw Error('Nguồn '+key+' đã khác lúc kiểm tra; cần tạo lại bản nháp');
     if(row[7]!=='ĐẠT - CHỜ DUYỆT'&&row[7]!=='ĐÃ DUYỆT')
       throw Error('Nguồn '+key+' chưa ở trạng thái cho phép duyệt');
   }
   const inbox=cdstuhueInputFiles_();
   if(inbox.signature!==pending.signature)
     throw Error('Bốn Excel gốc đã thay đổi từ lúc kiểm tra; tạo nháp lại để tránh duyệt nhầm');
   const oldDate=rows.map(r=>[r[5]]),oldStatus=rows.map(r=>[r[7]]);
   try{
     sh.getRange(2,6,4,1).setValues(keys.map(()=>[date]));
     sh.getRange(2,8,4,1).setValues(keys.map(()=>['ĐÃ DUYỆT']));
   }catch(e){
     try{
       sh.getRange(2,6,4,1).setValues(oldDate);
       sh.getRange(2,8,4,1).setValues(oldStatus);
     }catch(rollback){console.error('Không thể hoàn nguyên batch duyệt nháp');}
     throw e;
   }
   try{cdsAdminAudit_(hub,'DUYỆT NHÁP 4 NGUỒN (CHƯA CHUYỂN)',date,'CHỜ DUYỆT','ĐÃ DUYỆT');}
   catch(e){console.warn('Đã duyệt nháp nhưng nhật ký quản trị bị lỗi');}
   return {ok:true,approved:4,date,
     info:'Đã xác nhận ngày xuất '+date+' và duyệt đủ 4 bản nháp. Nguồn chính thức vẫn giữ nguyên. Chọn kỳ báo cáo tại bước 3 để chuyển nguồn.'};
 }finally{lock.releaseLock();}
}

/** Excel intake actions in the OWNER-ONLY administration project. */
function cdsAdminCheckExcel(token){
  cdsAdminSession_(token);
  const result=cdstuhuePreflightExcel4_();
  if(!result.valid||!result.reconciled)throw Error('Bộ bốn file chưa đối chiếu khớp');
  const safe={};
  (result.sources.TTHC?CDS_ADMIN_SOURCE_KEYS_V4_:CDS_ADMIN_SOURCE_KEYS_).forEach(k=>{
   const r=result.sources[k];
    safe[k]={rows:r.rows,
      members:r.members||0,registered:r.registered||0,notRegistered:r.notRegistered||0,
      required:r.required||0,received:r.received||0,notFiled:r.notFiled||0,
     inProgress:r.inProgress||0,rejected:r.rejected||0,completed:r.completed||0,
     onTimeReported:r.onTimeReported||0,lateReported:r.lateReported||0};
  });
  return {ok:true,reconciled:true,sources:safe,
    warnings:result.warnings||[],
    info:'Đối chiếu đạt. Chưa cập nhật bất kỳ nguồn dữ liệu đang chạy nào.'+
      (result.warnings?.length?' '+result.warnings.join(' '):'')};
}
function cdsAdminStageExcel(token){
  cdsAdminSession_(token);
  const out=cdstuhueStageExcel4_();
  const safe={};
  if(out.sources)(out.sources.TTHC?CDS_ADMIN_SOURCE_KEYS_V4_:CDS_ADMIN_SOURCE_KEYS_).forEach(k=>{
    const r=out.sources[k]||{};
    safe[k]={rows:r.rows||0,members:r.members||0,notFiled:r.notFiled||0,
      registered:r.registered||0,notRegistered:r.notRegistered||0,
     inProgress:r.inProgress||0,rejected:r.rejected||0,completed:r.completed||0};
  });
  const hub=cdsAdminHub_(token);
  cdsAdminAudit_(hub,'TẠO BỘ NHÁP EXCEL','Bốn nguồn','',out.mode);
  return {ok:true,mode:out.mode,changed:out.mode==='STAGED_AWAITING_REVIEW',
    reconciled:out.reconciled===true,sources:safe,
    info:out.mode==='UNCHANGED'?'Đã có bộ nháp cùng dữ liệu, không tạo trùng.':
      'Bốn Google Sheets nháp đã tạo và ghi chờ duyệt. Nguồn live không đổi.'+
      (out.warnings?.length?' '+out.warnings.join(' '):''),
    warnings:out.warnings||[]};
}


/**
 * Owner-only final promotion of an approved 4-Excel staging batch.
 * Called ONLY from the private authenticated Admin Web App, never doGet/doPost.
 * Each stage is revalidated against its current private Google Sheet before
 * switching NGUON_4_FILE. Public scopes are preserved (never broadened).
 * Requires a fresh explicit owner confirmation "DUYET YYYY-MM".
 */
function cdsAdminPromoteStaged(token,confirmation,acceptMissingDrift){
  const hub=cdsAdminHub_(token),props=cdsAdminProps_();
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(30000))throw Error('Đang có thao tác nhập liệu khác; vui lòng thử lại');
  try{
    const stage=hub.getSheetByName('DU_LIEU_CHO_DUYET'),
      registry=hub.getSheetByName('NGUON_4_FILE'),
      policy=hub.getSheetByName('DUYET_WEBSITE'),
      overview=hub.getSheetByName('TONG_QUAN'),
      rank=hub.getSheetByName('XEP_HANG_SNAPSHOT');
    if(!stage||!registry||!policy||!overview||!rank)
      throw Error('STATS HUB thiếu tab bắt buộc, chưa chuyển nguồn');
    const rows=stage.getRange(2,1,4,9).getDisplayValues(),byKey={};
    const keys=cdsAdminStageKeys_(rows),v4=keys.includes('TTHC');
    rows.forEach(row=>{
      const key=String(row[0]||'').trim();
      if(!keys.includes(key)||byKey[key])
        throw Error('Bảng nháp phải có đúng 4 mã nguồn, không trùng');
      byKey[key]=row;
    });
    if(keys.some(key=>!byKey[key]))
      throw Error('Chưa có đủ bốn nguồn nháp');
    const active=registry.getRange(2,1,4,8).getValues();
    if(keys.every(key=>{
      const prior=active.find(row=>String(row[0]).trim()===key);
      return prior&&String(prior[2])===String(byKey[key][2])&&
        String(prior[3])===String(byKey[key][3]);
    }))throw Error('Bốn nguồn này đã được chuyển chính thức rồi');
    const snapshots={},summaries={},sources={};
    keys.forEach(key=>{
      const row=byKey[key];
      if(String(row[7]||'').trim()!=='ĐÃ DUYỆT')
        throw Error('Nguồn '+key+' chưa được chủ sở hữu duyệt');
      const snapshot=String(row[5]||'').trim();
      if(!/^20\d{2}-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.test(snapshot))
        throw Error('Nguồn '+key+' chưa khai báo kỳ/ngày YYYY-MM[-DD]');
      snapshots[key]=snapshot;
      const id=String(row[2]||'').trim(),tab=String(row[3]||'').trim();
      if(!/^[A-Za-z0-9_-]{20,}$/.test(id)||!tab||tab.length>100)
        throw Error('Thiếu tham chiếu nguồn nháp '+key);
      const book=SpreadsheetApp.openById(id),sheet=book.getSheetByName(tab);
      if(!sheet)throw Error('Không mở được tab nguồn nháp '+key);
      const summary=cdstuhueExcelValidate_(key,sheet);
      if(summary.rows!==Number(row[4]))
        throw Error('Nguồn '+key+' có số dòng khác lúc duyệt; dừng chuyển');
      sources[key]={id,tab,name:String(row[6]||'').trim()};
      summaries[key]=summary;
    });
    const exportDate=snapshots.THU_NOP,exportMonth=exportDate.slice(0,7);
    if(keys.some(key=>v4?snapshots[key]!==exportDate:snapshots[key].slice(0,7)!==exportMonth))
      throw Error('Bốn nguồn không cùng ngày xuất/kỳ xác nhận; chưa chuyển');
    const oldPayment=registry.getRange(2,1,4,8).getDisplayValues().find(r=>String(r[0]).trim()==='THU_NOP');
    const livePeriod=String(oldPayment?.[5]||'').slice(0,7);
    let period=exportMonth;
    if(v4){
      const expectedDate=cdsAdminSuggestedStageDate_(rows);
      if(expectedDate&&exportDate!==expectedDate)throw Error('Ngày xuất khác tên hai file thu nộp');
      if(exportDate>Utilities.formatDate(new Date(),'Asia/Ho_Chi_Minh','yyyy-MM-dd'))throw Error('Ngày xuất Excel nằm trong tương lai');
      period=cdsAdminV4SelectedPeriod_(confirmation,exportDate,livePeriod);
    }else{
      cdsAdminGuardMonth_(period,livePeriod);
      if(typeof confirmation!=='string'||confirmation.trim()!=='DUYET '+period)
        throw Error('Xác nhận sai. Hãy nhập chính xác DUYET '+period);
    }
    // Reject changed input files if the set is still available. For earlier
    // portal batches without a manifest, match four original filenames as a
    // provenance gate; never silently promote unrelated staging sheets.
    const input=cdstuhueInputFiles_();
    const stagedNames=keys.map(k=>sources[k].name).sort();
    const inboxNames=input.files.map(f=>f.getName()).sort();
    if(stagedNames.some((name,i)=>!name||name!==inboxNames[i]))
      throw Error('Tên bốn Excel trong thư mục đã khác lúc tạo nháp; cần tạo lại nháp và duyệt');
    const raw=props.getProperty('CDSTUHUE_PENDING_STAGE_JSON');
    const pending=raw?JSON.parse(raw):null;
    if(v4&&(!pending||pending.mode!=='STAGED_AWAITING_REVIEW'||pending.reconciled!==true||pending.sourceSchema!=='TTHC_V4'))
      throw Error('Thiếu manifest V4 hợp lệ; cần tạo và duyệt lại nháp');
    if(pending&&pending.mode==='STAGED_AWAITING_REVIEW'&&pending.reconciled){
      const sameStage=keys.every(k=>
        pending.sources?.[k]?.id===sources[k].id&&
        pending.sources[k].tab===sources[k].tab);
      if(sameStage){
        if(input.signature!==pending.signature)
          throw Error('4 Excel đã thay đổi sau khi tạo nháp; cần kiểm tra và duyệt lại');
        for(const key of keys){
          if(JSON.stringify(pending.sources[key].summary)!==JSON.stringify(summaries[key]))
            throw Error('Dữ liệu nguồn nháp '+key+' thay đổi sau lần kiểm tra');
        }
      }else{
        throw Error('Bản nháp đã duyệt không khớp đợt tạo nháp mới nhất. Cần tạo và duyệt lại 4 nguồn');
      }
    }
    if(v4)return cdsAdminV4Promote_(hub,props,stage,registry,active,byKey,snapshots,summaries,sources,input,period);
    const payment=sources.THU_NOP,city=sources.THU_NOP_CITY;
    const citySummary=summaries.THU_NOP_CITY,sourceSummary=summaries.THU_NOP;
    if(citySummary.members<sourceSummary.members||
       citySummary.required<sourceSummary.required||
       citySummary.received!==sourceSummary.received||
       summaries.NGAN_HANG.registered+summaries.NGAN_HANG.notRegistered!==summaries.NGAN_HANG.rows)
      throw Error('Đối chiếu bốn nguồn không khớp; không chuyển');
    const missingWarning=cdstuhueMissingCountReconcile_(
      citySummary.notFiled,summaries.CHUA_KHAI.rows);
    if(missingWarning&&acceptMissingDrift!==true)
      throw Error('Cần đọc và xác nhận riêng chênh lệch 1 hồ sơ trước khi chuyển. '+missingWarning);
    const payRows=SpreadsheetApp.openById(payment.id).getSheetByName(payment.tab)
      .getRange(3,1,46,14).getValues();
    const cityRow=SpreadsheetApp.openById(city.id).getSheetByName(city.tab)
      .getRange(3,1,1,14).getValues()[0];
    const toInt=v=>cdstuhueExcelInt_(v,'Đối chiếu nội bộ');
    const sum=i=>payRows.reduce((total,row)=>total+toInt(row[i]),0);
    const totalMembers=sum(2),totalDue=sum(11),totalPaid=sum(12),
      totalMissing=sum(10),cityMembers=toInt(cityRow[2]),cityMissing=toInt(cityRow[10]),
      cityDue=toInt(cityRow[11]),cityPaid=toInt(cityRow[12]);
    if(totalMembers!==sourceSummary.members||totalDue!==sourceSummary.required||
       totalPaid!==sourceSummary.received||totalMissing!==sourceSummary.notFiled||
       cityMembers!==citySummary.members||cityMissing!==citySummary.notFiled||
       cityDue!==citySummary.required||cityPaid!==citySummary.received||
       cityPaid!==totalPaid||cityDue<totalDue||cityMembers<totalMembers)
      throw Error('Tổng tiền/số người không khớp giữa các nguồn');
    const ranking=payRows.map(row=>({
      name:String(row[1]||'').trim(),members:toInt(row[2]),due:toInt(row[11]),
      paid:toInt(row[12]),noFile:toInt(row[10]),pending:toInt(row[7]),
      paidFiled:toInt(row[9])
    }));
    // At the beginning of a month a unit can have 0 due and 0 paid.
    // That is "not yet incurred", NOT a rate of 0% or 100%.
    // Keep all 46 organizations; zero-due units sort after rate-eligible
    // units and have a blank percentage in the private snapshot.
    if(ranking.length!==46||ranking.some(r=>!r.name||r.paid>r.due||
      (r.due===0&&r.paid!==0)))
      throw Error('Dữ liệu xếp hạng không hợp lệ: kiểm tra tên, số phải thu/đã thu của 46 Đảng bộ');
    const rate=r=>r.due>0?r.paid/r.due:null;
    ranking.sort((a,b)=>Number(b.due>0)-Number(a.due>0)||
      (a.due>0?rate(b)-rate(a):0)||a.name.localeCompare(b.name,'vi'));
    const displayRank=ranking.map((r,i)=>[
      i+1,r.name,r.members,r.due,r.paid,rate(r),
      r.noFile,r.pending,r.paidFiled,r.members>=100?'ĐỦ':'KHÔNG'
    ]);
    const previousPolicy=policy.getRange(2,1,5,5).getValues();
    const old={
      registry:active,policy:previousPolicy,b1:overview.getRange('B1').getValue(),
      b2b9:overview.getRange('B2:B9').getValues(),
      a10e12:overview.getRange('A10:E12').getValues(),
      b13b19:overview.getRange('B13:B19').getValues(),
      ranking:rank.getRange('A2:J47').getValues(),
      stageStatus:stage.getRange(2,8,4,1).getValues()
    };
    const stamp=Utilities.formatDate(new Date(),'Asia/Ho_Chi_Minh','yyyy-MM-dd');
    const backup=JSON.stringify({changedAt:new Date().toISOString(),
      registry:active,approvals:previousPolicy.map(r=>[r[0],r[1],r[3],r[4]])});
    if(backup.length>9000)throw Error('Bản sao cấu hình vượt giới hạn; dừng để kiểm tra');
    const registryNew=keys.map(key=>{
      const x=sources[key],r=byKey[key],prev=active.find(row=>row[0]===key);
      return [key,r[1],x.id,x.tab,summaries[key].rows,snapshots[key],
        prev?.[6]||'Đã đối chiếu 4 Excel trong CDSTUHUE','RIÊNG TƯ'];
    });
    const refreshed=previousPolicy.map(row=>{
      if(String(row[1]).trim()==='ĐÃ DUYỆT')row[3]=stamp;
      return row;
    });
    // Only already-approved public fields will be exported by Code.gs.
    // Approval of source data does not create new public publication scopes.
    try{
      registry.getRange(2,1,4,8).setValues(registryNew);
      overview.getRange('B1').setValue('SỐ LIỆU '+snapshots.THU_NOP.split('-').reverse().join('/'));
      overview.getRange('B2:B9').setValues([
        [46],[totalMembers],[totalDue],[totalPaid],[totalDue>0?totalPaid/totalDue:null],
        [totalMissing],[summaries.CHUA_KHAI.rows],
        [summaries.CHUA_KHAI.rows-totalMissing]
      ]);
      overview.getRange('A10:E12').clearContent(); // legacy allocation retired
      overview.getRange('B13:B19').setValues([
        [summaries.NGAN_HANG.registered],[summaries.NGAN_HANG.notRegistered],
        [summaries.NGAN_HANG.registered/summaries.NGAN_HANG.rows],
        [cityMembers],[cityMissing],[cityMembers-totalMembers],
        [cityDue>0?cityPaid/cityDue:null]
      ]);
      rank.getRange('A2:J47').setValues(displayRank);
      policy.getRange(2,1,5,5).setValues(refreshed);
      stage.getRange(2,8,4,1).setValues(keys.map(()=>['ĐÃ CHUYỂN NGUỒN']));
    }catch(error){
      // Restore original private HUB values if any update failed.
      try{
        registry.getRange(2,1,4,8).setValues(old.registry);
        overview.getRange('B1').setValue(old.b1);
        overview.getRange('B2:B9').setValues(old.b2b9);
        overview.getRange('A10:E12').setValues(old.a10e12);
        overview.getRange('B13:B19').setValues(old.b13b19);
        rank.getRange('A2:J47').setValues(old.ranking);
        policy.getRange(2,1,5,5).setValues(old.policy);
        stage.getRange(2,8,4,1).setValues(old.stageStatus);
      }catch(rollback){console.error('CDSTUHUE rollback needs owner inspection');}
      throw error;
    }
    props.setProperty('CDSTUHUE_PREVIOUS_CONFIG_JSON',backup);
    props.setProperty('CDSTUHUE_ACTIVE_STAGE_SIGNATURE',input.signature);
    props.deleteProperty('CDSTUHUE_PENDING_STAGE_JSON');
    try{cdsAdminAudit_(hub,'CHUYỂN NGUỒN CHÍNH THỨC 4 EXCEL',period,
      'Đã duyệt nháp',missingWarning?'ĐÃ CHUYỂN NGUỒN - WARN 1 HỒ SƠ':'ĐÃ CHUYỂN NGUỒN');}
    catch(auditError){console.error('Đã chuyển nguồn; ghi nhật ký bổ sung thất bại');}
    return {ok:true,promoted:true,period,sourceCount:4,
      info:'Đã chuyển chính thức bốn nguồn kỳ '+period+
        '. Website sẽ đọc thống kê đã duyệt trực tiếp khi mở hoặc tải lại, không cần chạy GitHub Actions thủ công.'+
        (missingWarning?' '+missingWarning:'')};
  }finally{
    lock.releaseLock();
  }
}

/* === FLEXIBLE EXCEL IMPORT SUPPORT / INTERNAL ONLY === */
const CDSTUHUE_EXCEL_ALIASES_={
  payment:{
    name:['ten don vi','ten dang bo','ten to chuc'],
    official:['so luong dv sinh hoat chinh thuc'],
    temporary:['so luong dv sinh hoat tam thoi'],
    transferred:['so luong dv da chuyen sinh hoat dang tam thoi'],
    exempt:['so luong duoc mien giam dp'],
    adjustment:['cho dieu chinh'],
    awaitingPayment:['cho nop dang phi'],
    paidCases:['da nop dang phi'],
    noRecord:['chua phat sinh ho so'],
    members:['tong sl dang vien','tong so dang vien','tong dang vien','tong so luong dang vien','so luong dang vien'],
    pending:['chua duyet','ho so chua duyet','khai bao chua duyet'],
    approvedNotPaid:['da duyet chua nop','da duyet chua thu','ho so da duyet chua nop'],
    approvedPaid:['da duyet da nop','da duyet da thu','ho so da duyet da nop'],
    noFile:['so dang vien chua co ho so','so luong dang vien chua co ho so','chua co ho so','so dang vien chua khai bao ho so'],
    due:['tong tien theo ho so da khai bao','tong tien phai nop','tong tien phai thu','tong tien ho so da khai bao'],
    paid:['tong tien da nop','so tien da nop','tong so tien da nop','tong tien da thu'],
    stt:['stt','so thu tu']
  },
  missing:{
    unit:['ten don vi','ten to chuc','ten co quan','don vi'],
    parent:['don vi cha','ten don vi cha','co quan cha','ten co quan cha','don vi cap tren'],
    code:['ma don vi','ma co quan','ma to chuc'],
    stt:['stt','so thu tu'],period:['ky dang phi','ky bao cao']
  },
  banking:{
    code:['ma co quan','ma don vi','ma to chuc'],
    name:['ten co quan','ten don vi','ten to chuc'],
    parentCode:['ma co quan cha','ma don vi cha','ma don vi cap tren','ma co quan cap tren'],
    parentName:['co quan cha','ten co quan cha','don vi cha','ten don vi cha'],
    status:['trang thai cau hinh tai khoan ngan hang','trang thai tai khoan ngan hang',
      'trang thai dang ky tai khoan ngan hang','trang thai dang ky tknh','trang thai cau hinh tknh'],
    stt:['stt','so thu tu']
  }
};
function cdstuhueExcelNormalize_(value) {
  return String(value == null ? '' : value).normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d')
    .toLowerCase().replace(/\(\s*\d+\s*\)/g,' ')
    .replace(/[^a-z0-9]+/g,' ').trim();
}
function cdstuhueExcelInt_(v,where) {
  let n=NaN;
  if(typeof v==='number')n=v;
  else if(typeof v==='string'){
    const s=v.trim();
    if(/^\d+$/.test(s))n=Number(s);
    else if(/^\d{1,3}([., ]\d{3})+$/.test(s))n=Number(s.replace(/[., ]/g,''));
  }
  if(!Number.isSafeInteger(n)||n<0)throw Error('Số không hợp lệ ở '+where);
  return n;
}
function cdstuhueExcelHeaders_(sh,type) {
  const cols=Math.min(sh.getLastColumn(),80);
  if(cols<1)throw Error('Excel không có tiêu đề cột');
  const two=type==='payment'&&sh.getLastRow()>=2;
  const rows=sh.getRange(1,1,two?2:1,cols).getDisplayValues();
  const aliases=CDSTUHUE_EXCEL_ALIASES_[type];
  const found={}; const duplicates={};
  Object.keys(aliases).forEach(field=>{
    const allowed=aliases[field];
    const indices=[];
    for(let c=0;c<cols;c++){
      if(rows.some(row=>allowed.includes(cdstuhueExcelNormalize_(row[c]))))
        indices.push(c+1);
    }
    if(indices.length>1&&!(type==='banking'&&field==='status'))
      throw Error('Cột '+field+' xuất hiện nhiều lần, cần kiểm tra tránh nhập nhầm');
    if(indices.length)found[field]=indices[indices.length-1];
    if(indices.length>1)duplicates[field]=indices;
  });
  const isPaySecond=two&&rows[1].some(v=>[
    ...aliases.members,...aliases.pending,...aliases.approvedNotPaid,
    ...aliases.approvedPaid,...aliases.noFile,...aliases.due,...aliases.paid
  ].includes(cdstuhueExcelNormalize_(v)));
  return {cols:found,duplicates,headerRows:isPaySecond?2:1};
}
function cdstuhueExcelRequired_(type,found) {
  const needed=type==='paymentV4'?['name','members','official','temporary',
    'transferred','exempt','adjustment','awaitingPayment','paidCases','noRecord','paid']:
    type==='payment'?
    ['name','members','pending','approvedNotPaid','approvedPaid','noFile','due','paid']:
    type==='paymentCity'?['name','members','noFile','due','paid']:
    type==='missing'?['unit','parent']:
    ['code','name','parentCode','parentName','status'];
  const absent=needed.filter(k=>!found[k]);
  if(absent.length)throw Error('Thiếu trường BẮT BUỘC: '+type+' / '+absent.join(', ')+
    '. Các cột khác có thể xóa hoặc đổi thứ tự.');
}
function cdstuhueExcelDescribe_(sh,type) {
  const info=cdstuhueExcelHeaders_(sh,type);
  return {cols:info.cols,duplicates:info.duplicates,
    first:info.headerRows+1,rows:sh.getLastRow()-info.headerRows};
}
function cdstuhueExcelIdentify_(sh) {
  if(sh.getLastRow()<2)return '';
  const payment=cdstuhueExcelDescribe_(sh,'payment');
  if(payment.cols.name&&payment.cols.members&&
     (payment.cols.due||payment.cols.paid)){
    return payment.rows===46?'THU_NOP':payment.rows===1?'THU_NOP_CITY':'';
  }
  const bank=cdstuhueExcelDescribe_(sh,'banking');
  if(bank.cols.code&&bank.cols.name&&(bank.cols.status||bank.cols.parentCode))
    return 'NGAN_HANG';
  const missing=cdstuhueExcelDescribe_(sh,'missing');
  if(missing.cols.unit&&(missing.cols.parent||missing.cols.code))
    return 'CHUA_KHAI';
  if(cdstuhueTthcSchema_(sh))return 'TTHC';
  return '';
}
function cdstuhueExcelRead_(sh,desc,field) {
  const col=desc.cols[field];
  if(!col)return Array.from({length:desc.rows},()=>null);
  // Chunk large exports: avoid a single 56K-row Apps Script range read.
  const values=[];
  for(let offset=0;offset<desc.rows;offset+=1000){
    const size=Math.min(1000,desc.rows-offset);
    const block=sh.getRange(desc.first+offset,col,size,1).getValues();
    for(const row of block)values.push(row[0]);
  }
  return values;
}
function cdstuhueExcelValidate_(type,sh) {
  if(type==='TTHC')return cdstuhueTthcValidate_(sh);
  const family=type==='THU_NOP'||type==='THU_NOP_CITY'?'payment':
    type==='CHUA_KHAI'?'missing':'banking';
  const desc=cdstuhueExcelDescribe_(sh,family),n=desc.rows;
  const newPayment=family==='payment'&&cdstuhueExcelIsPaymentV4_(desc);
  cdstuhueExcelRequired_(newPayment?'paymentV4':
    type==='THU_NOP_CITY'?'paymentCity':family,desc.cols);
  // The verified missing-filing export can exceed 56K organizational rows.
  // Keep a firm 100K ceiling only for CHUA_KHAI; other sources retain 25K.
  const maxRows=type==='CHUA_KHAI'?100000:25000;
  if(n<1||n>maxRows)throw Error(type+': số dòng vượt giới hạn ('+n+'; tối đa '+maxRows+')');
  if(family==='payment'){
    if(newPayment)return cdstuhuePaymentV4Validate_(type,sh,desc);
    if(n!==(type==='THU_NOP'?46:1))
      throw Error(type+': phải đúng '+(type==='THU_NOP'?46:1)+' dòng báo cáo');
    const fields=['name','members','pending','approvedNotPaid','approvedPaid','noFile','due','paid'];
    const data=Object.fromEntries(fields.map(k=>[k,cdstuhueExcelRead_(sh,desc,k)]));
    const names=new Set();
    let members=0,required=0,received=0,notFiled=0;
    for(let i=0;i<n;i++){
      const line=desc.first+i;
      const name=cdstuhueExcelNormalize_(data.name[i]);
      if(!name||names.has(name))throw Error(type+': trùng/thiếu tên đơn vị tại dòng '+line);
      names.add(name);
      const total=cdstuhueExcelInt_(data.members[i],type+' / members dòng '+line);
      const h=type==='THU_NOP_CITY'&&!desc.cols.pending?0:
        cdstuhueExcelInt_(data.pending[i],type+' / pending dòng '+line);
      const j=type==='THU_NOP_CITY'&&!desc.cols.approvedNotPaid?0:
        cdstuhueExcelInt_(data.approvedNotPaid[i],type+' / approvedNotPaid dòng '+line);
      const k=type==='THU_NOP_CITY'&&!desc.cols.approvedPaid?0:
        cdstuhueExcelInt_(data.approvedPaid[i],type+' / approvedPaid dòng '+line);
      const noFile=cdstuhueExcelInt_(data.noFile[i],type+' / noFile dòng '+line);
      const due=cdstuhueExcelInt_(data.due[i],type+' / due dòng '+line);
      const done=cdstuhueExcelInt_(data.paid[i],type+' / paid dòng '+line);
      if(h+j+k>total+1||noFile>total||done>due)
        throw Error(type+': dữ liệu hồ sơ/tiền không hợp lệ tại dòng '+line);
      members+=total;required+=due;received+=done;notFiled+=noFile;
    }
    if(type==='THU_NOP_CITY'&&
        cdstuhueExcelNormalize_(data.name[0])!=='dang bo thanh pho hue')
      throw Error('Tệp tổng thành phố thiếu dòng Đảng bộ Thành phố Huế');
    if(required<=0)throw Error(type+': tổng tiền theo hồ sơ phải lớn hơn 0');
    return {rows:n,members,required,received,notFiled,optionalColumnsAllowed:true};
  }
  if(family==='missing'){
    // Read ONLY public organizational columns, not personal names or identifiers.
    const unit=cdstuhueExcelRead_(sh,desc,'unit');
    const parent=cdstuhueExcelRead_(sh,desc,'parent');
    for(let i=0;i<n;i++)
      if(!String(unit[i]??'').trim()||!String(parent[i]??'').trim())
        throw Error('CHUA_KHAI: thiếu đơn vị/đơn vị cha tại dòng '+(i+desc.first));
    return {rows:n,optionalColumnsAllowed:true};
  }
  const code=cdstuhueExcelRead_(sh,desc,'code');
  const name=cdstuhueExcelRead_(sh,desc,'name');
  const parentCode=cdstuhueExcelRead_(sh,desc,'parentCode');
  const parentName=cdstuhueExcelRead_(sh,desc,'parentName');
  const status=cdstuhueExcelRead_(sh,desc,'status');
  const repeated=desc.duplicates.status;
  if(repeated){
    // Old canonical exports can contain the status twice (F/H). Reject
    // conflicting values instead of silently choosing one by column index.
    const first=sh.getRange(desc.first,repeated[0],n,1).getDisplayValues();
    for(let i=0;i<n;i++){
      const a=String(first[i][0]||'').trim(),b=String(status[i]||'').trim();
      if(a&&b&&a!==b)throw Error('NGAN_HANG: hai cột trạng thái mâu thuẫn tại dòng '+(desc.first+i));
    }
  }
  let registered=0,notRegistered=0;const seen=new Set();
  for(let i=0;i<n;i++){
    const id=String(code[i]??'').trim(),state=String(status[i]??'').trim();
    if(!id||!String(name[i]??'').trim()||!String(parentCode[i]??'').trim()||
       !String(parentName[i]??'').trim()||seen.has(id))
      throw Error('NGAN_HANG: thiếu/trùng mã, đơn vị hoặc cấp cha dòng '+(desc.first+i));
    seen.add(id);
    if(state==='Đã có tài khoản ngân hàng')registered++;
    else if(state==='Chưa có tài khoản ngân hàng')notRegistered++;
    else throw Error('NGAN_HANG: trạng thái không hợp lệ tại dòng '+(desc.first+i));
  }
  return {rows:n,registered,notRegistered,optionalColumnsAllowed:true};
}
/**
 * Always create a fixed-format *private* downstream tab. Public Apps Script
 * reads B/D for missing and B:E/H for bank; changing Excel columns must never
 * change those stable internal contracts.
 *
 * Personal names are NOT copied into CHUA_KHAI_CHUAN (column C stays empty).
 */
function cdstuhueNormalizeStagedSheet_(type,sh) {
  if(type==='TTHC')return cdstuhueNormalizeTthcStagedSheet_(sh);
  if((type==='THU_NOP'||type==='THU_NOP_CITY')&&
     cdstuhueExcelIsPaymentV4_(cdstuhueExcelDescribe_(sh,'payment')))
    return cdstuhueNormalizePaymentV4_(type,sh);
  const family=type==='THU_NOP'||type==='THU_NOP_CITY'?'payment':
    type==='CHUA_KHAI'?'missing':'banking';
  const desc=cdstuhueExcelDescribe_(sh,family);
  cdstuhueExcelRequired_(type==='THU_NOP_CITY'?'paymentCity':family,desc.cols);
  const ss=sh.getParent(),n=desc.rows,tab='CDSTUHUE_CHUAN';
  if(ss.getSheetByName(tab))throw Error('Excel nguồn đã có tên tab chuẩn hóa, cần đổi tên tab nguồn');
  const normalized=ss.insertSheet(tab);
  const width=family==='payment'?14:family==='missing'?6:8;
  const head=family==='payment'?
    [['STT','Tên đơn vị','Đảng viên','','','','','Hồ sơ đảng phí','','','','Số tiền','',''],
     ['','','Tổng sl đảng viên (1)','','','','','Chưa duyệt (6)',
      'Đã duyệt, chưa nộp (7)','Đã duyệt, đã nộp (8)','Số đảng viên chưa có hồ sơ (9)',
      'Tổng tiền theo hồ sơ đã khai báo','Tổng tiền đã nộp','Tỷ lệ hoàn thành']]:
    family==='missing'?
      [['STT','TÊN ĐƠN VỊ','TÊN ĐẢNG VIÊN','ĐƠN VỊ CHA','KỲ ĐẢNG PHÍ','MÃ ĐƠN VỊ']]:
      [['STT','Mã cơ quan','Tên cơ quan','Mã cơ quan cha','Cơ quan cha',
        'Trạng thái cấu hình tài khoản ngân hàng','Ngày tạo TKNH',
        'Trạng thái cấu hình tài khoản ngân hàng']];
  const height=n+head.length;
  if(normalized.getMaxRows()<height)
    normalized.insertRowsAfter(normalized.getMaxRows(),height-normalized.getMaxRows());
  normalized.getRange(1,1,head.length,width).setValues(head);
  normalized.setFrozenRows(head.length);
  const maps=family==='payment'?
    {1:'name',2:'members',7:'pending',8:'approvedNotPaid',9:'approvedPaid',
      10:'noFile',11:'due',12:'paid'}:
    family==='missing'?{1:'unit',3:'parent',4:'period',5:'code'}:
      {1:'code',2:'name',3:'parentCode',4:'parentName',5:'status',7:'status'};
  // Batch only approved organizational columns; never read personal names.
  // 1,000 rows for a large missing-filing export reduces Sheets API calls.
  const chunkSize=family==='missing'?1000:400;
  for(let begin=0;begin<n;begin+=chunkSize){
    const count=Math.min(chunkSize,n-begin),data={};
    Object.keys(maps).forEach(index=>{
      const field=maps[index],col=desc.cols[field];
      if(col&&!data[field])
        data[field]=sh.getRange(desc.first+begin,col,count,1).getValues().map(r=>r[0]);
    });
    const rows=Array.from({length:count},(_,i)=>{
      const row=Array(width).fill('');
      row[0]=begin+i+1;
      Object.keys(maps).forEach(idx=>{
        const field=maps[idx];
        if(data[field])row[Number(idx)]=data[field][i];
      });
      // The one-row city control does not need three filing-status fields.
      // Canonicalize absent optional city fields to 0 so a second validation
      // does not confuse deliberately omitted columns with corrupt values.
      if(type==='THU_NOP_CITY'){
        [7,8,9].forEach(idx=>{if(row[idx]==='')row[idx]=0;});
      }
      return row;
    });
    normalized.getRange(head.length+begin+1,1,count,width).setValues(rows);
  }
  return tab;
}
/**
 * Preserve independently exported counts. A one-record timing drift is a
 * reviewable WARNING, never silently rewritten; larger differences hard-fail.
 * Both values remain visible and retain their distinct reporting scopes.
 */
function cdstuhueMissingCountReconcile_(cityCount,listCount){
  if(!Number.isSafeInteger(cityCount)||!Number.isSafeInteger(listCount)||
     cityCount<0||listCount<0)
    throw Error('Số hồ sơ chưa khai báo không hợp lệ');
  const delta=listCount-cityCount;
  if(Math.abs(delta)>1)throw Error(
    'Chưa khai báo lệch quá 1 hồ sơ: tổng thành phố '+cityCount+
    ', danh sách '+listCount+' (chênh '+(delta>0?'+':'')+delta+
    '). Cần xuất lại hai nguồn tại cùng thời điểm, chưa tạo nháp.');
  return delta===0?'':'CẢNH BÁO: số chưa khai báo lệch 1 hồ sơ giữa báo cáo tổng thành phố ('+
    cityCount+') và danh sách ('+listCount+'). Hai chỉ tiêu giữ nguyên theo nguồn; người quản trị cần xác nhận trước khi chuyển.';
}
function cdstuhuePreflightExcel4_() {
  const id=PropertiesService.getScriptProperties().getProperty('CDSTUHUE_EXCEL_INBOX_FOLDER_ID');
  if(!id||!/^[A-Za-z0-9_-]{20,}$/.test(id))throw Error('Chưa cấu hình ID thư mục Excel riêng tư');
  if(typeof Drive==='undefined'||!Drive.Files||!Drive.Files.create)throw Error('Chưa bật Advanced Drive API v3');
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(30000))throw Error('Đã có lượt kiểm tra đang chạy');
  const temp=[];
  try{
    const itr=DriveApp.getFolderById(id).getFiles(),files=[];
    while(itr.hasNext()){
      const f=itr.next(),mime=f.getMimeType();
      if(!['application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].includes(mime)||!/\.xlsx?$/i.test(f.getName()))
        throw Error('Thư mục chỉ nhận 4 tệp Excel .xlsx / .xls');
      files.push(f);
    }
    if(files.length!==4)throw Error('Cần đúng 4 file Excel, hiện có '+files.length);
    const report={schema:1,mode:'DRY_RUN_ONLY',imported:false,valid:true,sources:{}};
    for(const f of files){
      const converted=Drive.Files.create({name:'_CDSTUHUE_TEMP_CHECK_',mimeType:'application/vnd.google-apps.spreadsheet',parents:[id]},f.getBlob(),{fields:'id'});
      if(!converted||!converted.id)throw Error('Chuyển đổi Excel thất bại');
      temp.push(converted.id);
      const matched=SpreadsheetApp.openById(converted.id).getSheets()
        .map(sh=>({sh,type:cdstuhueExcelIdentify_(sh)})).filter(x=>x.type);
      if(matched.length!==1){
        const filename=String(f.getName()||'Excel').slice(0,160);
        if(matched.length===0)throw Error(
          'Sai mẫu Excel: '+filename+
          '. Bốn nguồn yêu cầu: 46 Đảng bộ, tổng thành phố, ngân hàng và TTHC (bộ mới) hoặc chưa khai báo (bộ cũ). '+
          'Không dùng danh sách chi tiết từng đảng viên thay cho báo cáo tổng hợp.');
        throw Error('Excel có nhiều sheet khớp mẫu: '+filename+
          '. Kiểm tra và giữ một sheet đúng loại báo cáo.');
      }
      const type=matched[0].type;
      if(report.sources[type])throw Error('Trùng loại Excel: '+type);
      report.sources[type]={file:f.getName(),...cdstuhueExcelValidate_(type,matched[0].sh)};
    }
    const tthcBatch=!!report.sources.TTHC;
    const requiredKeys=tthcBatch?['THU_NOP','THU_NOP_CITY','TTHC','NGAN_HANG']:
      ['THU_NOP','THU_NOP_CITY','CHUA_KHAI','NGAN_HANG'];
    if(requiredKeys.some(k=>!report.sources[k]))
      throw Error('Chưa đủ 4 loại báo cáo Excel khác nhau, kiểm tra nguồn TTHC/ngân hàng/thu nộp');
    const detailed=report.sources.THU_NOP,city=report.sources.THU_NOP_CITY;
    if(city.members<detailed.members||city.required<detailed.required||
      (tthcBatch?city.received<detailed.received:
        city.received!==detailed.received||city.notFiled<detailed.notFiled))
      throw Error('Dữ liệu cấp thành phố thấp hơn 46 đơn vị hoặc số liệu cũ không khớp');
    if(tthcBatch){
      const diff=city.received-detailed.received;
      report.warnings=diff?['CẢNH BÁO: tiền đã nộp cấp thành phố chênh '+
        diff+' đồng so với 46 đơn vị. Giữ riêng hai nguồn; không tự cộng hay làm tròn.']:[];
      if(city.paidCases!==detailed.paidCases)report.warnings.push(
        'CẢNH BÁO: số hồ sơ đã nộp cấp thành phố chênh '+
        (city.paidCases-detailed.paidCases)+' so với 46 đơn vị.');
      if(detailed.overHundredCount>0)report.warnings.push(
        detailed.overHundredCount+' đơn vị có tỷ lệ hồ sơ nộp vượt 100%; giữ theo nguồn để đối chiếu.');
      report.sourceSchema='TTHC_V4';
    }else{
      const warning=cdstuhueMissingCountReconcile_(city.notFiled,report.sources.CHUA_KHAI.rows);
      report.warnings=warning?[warning]:[];
      report.sourceSchema='LEGACY_V3';
    }
    report.reconciled=true;
    console.log(JSON.stringify(report)); // Aggregate counts only. Never log person/account data.
    return report;
  }finally{
    temp.forEach(x=>{try{DriveApp.getFileById(x).setTrashed(true)}catch(e){console.warn('Cannot trash temporary validation file')}});
    lock.releaseLock();
  }
}


/**
 * Phase 2: stage a complete, validated four-file batch to NEW PRIVATE sheets.
 * Never changes active source IDs, DUYET_WEBSITE or any public website file.
 * This function can be run manually; see cdstuhueInstallIntakeWatch().
 */
function cdstuhueBatchSignature_(files) {
  const text=files.map(f=>[f.getId(),f.getSize(),f.getLastUpdated().getTime(),'SCHEMA_HEADER_V4'].join(':'))
    .sort().join('|');
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text)
    .map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
}
function cdstuhueInputFiles_() {
  const id=PropertiesService.getScriptProperties().getProperty('CDSTUHUE_EXCEL_INBOX_FOLDER_ID');
  if(!id)throw Error('Cần cấu hình thư mục Excel trong Script Properties');
  const dir=DriveApp.getFolderById(id),iterator=dir.getFiles(),files=[];
  while(iterator.hasNext()){
    const file=iterator.next();
    if(!/\.xlsx?$/i.test(file.getName())||
      !['application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].includes(file.getMimeType()))
      throw Error('Thư mục đầu vào có tệp không đúng định dạng Excel');
    files.push(file);
  }
  if(files.length!==4)throw Error('Cần đúng bốn Excel, hiện có '+files.length);
  return {dir,files,signature:cdstuhueBatchSignature_(files)};
}
function cdstuhueStageExcel4_() {
  if(typeof Drive==='undefined'||!Drive.Files||!Drive.Files.create)
    throw Error('Bật Advanced Drive API v3 trước khi chạy');
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(30000))throw Error('Đang có phiên xử lý Excel khác');
  let created=null,completed=false;
  try{
    const input=cdstuhueInputFiles_();
    const props=PropertiesService.getScriptProperties();
    if(props.getProperty('CDSTUHUE_LAST_STAGED_SIGNATURE')===input.signature)
      return {mode:'UNCHANGED',imported:false,message:'Bốn Excel giống đợt đã kiểm tra gần nhất'};
    const label=Utilities.formatDate(new Date(),'Asia/Bangkok','yyyyMMdd_HHmmss');
    created=input.dir.createFolder('STAGED_PRIVATE_'+label);
    const output={schema:1,mode:'STAGED_AWAITING_REVIEW',imported:false,
      reconciled:false,signature:input.signature,
      stagedFolderId:created.getId(),sources:{}};
    for(const f of input.files){
      const c=Drive.Files.create({name:'_CDSTUHUE_PRIVATE_STAGED_',
        mimeType:'application/vnd.google-apps.spreadsheet',parents:[created.getId()]},
        f.getBlob(),{fields:'id'});
      if(!c||!c.id)throw Error('Không chuyển đổi được Excel');
      const ss=SpreadsheetApp.openById(c.id);
      const matched=ss.getSheets().map(sh=>({sh,type:cdstuhueExcelIdentify_(sh)}))
        .filter(x=>!!x.type);
      if(matched.length!==1){
        const filename=String(f.getName()||'Excel').slice(0,160);
        if(matched.length===0)throw Error(
          'Sai mẫu Excel: '+filename+
          '. Bốn nguồn yêu cầu: 46 Đảng bộ, tổng thành phố, ngân hàng và TTHC (bộ mới) hoặc chưa khai báo (bộ cũ). '+
          'Không dùng danh sách chi tiết từng đảng viên thay cho báo cáo tổng hợp.');
        throw Error('Excel có nhiều sheet khớp mẫu: '+filename+
          '. Kiểm tra và giữ một sheet đúng loại báo cáo.');
      }
      const obj=matched[0];
      if(output.sources[obj.type])throw Error('Hai file trùng loại '+obj.type);
      const summary=cdstuhueExcelValidate_(obj.type,obj.sh);
      const targetTab=cdstuhueNormalizeStagedSheet_(obj.type,obj.sh);
      DriveApp.getFileById(c.id).setName('CDSTUHUE STAGING '+obj.type+' '+label);
      output.sources[obj.type]={id:c.id,tab:targetTab,summary,sourceName:f.getName()};
    }
    const tthcBatch=!!output.sources.TTHC;
    const keys=tthcBatch?['THU_NOP','THU_NOP_CITY','TTHC','NGAN_HANG']:
      ['THU_NOP','THU_NOP_CITY','CHUA_KHAI','NGAN_HANG'];
    if(keys.some(k=>!output.sources[k]))throw Error('Bốn Excel thiếu loại báo cáo bắt buộc');
    const unit=output.sources.THU_NOP.summary,city=output.sources.THU_NOP_CITY.summary;
    if(city.members<unit.members||city.required<unit.required||
      (tthcBatch?city.received<unit.received:
        city.received!==unit.received||city.notFiled<unit.notFiled))
      throw Error('Tổng thành phố thấp hơn 46 đơn vị hoặc số liệu cũ không khớp');
    if(tthcBatch){
      const diff=city.received-unit.received;
      output.warnings=diff?['CẢNH BÁO: tổng thành phố chênh '+
        diff+' đồng so với 46 đơn vị; cần rà soát khi duyệt.']:[];
      if(city.paidCases!==unit.paidCases)output.warnings.push(
        'CẢNH BÁO: số hồ sơ đã nộp cấp thành phố chênh '+
        (city.paidCases-unit.paidCases)+' so với 46 đơn vị.');
      if(unit.overHundredCount>0)output.warnings.push(
        unit.overHundredCount+' đơn vị có tỷ lệ trên 100%; cần đối chiếu nhưng không sửa số gốc.');
      output.sourceSchema='TTHC_V4';
    }else{
      const warning=cdstuhueMissingCountReconcile_(city.notFiled,output.sources.CHUA_KHAI.summary.rows);
      output.warnings=warning?[warning]:[];
      output.sourceSchema='LEGACY_V3';
    }
    output.reconciled=true;
    // Write a manifest ONLY to the private STATS HUB's staging tab.
    const hubId=props.getProperty('CDSTUHUE_STATS_HUB_ID');
    if(!hubId)throw Error('Chưa cấu hình CDSTUHUE_STATS_HUB_ID để ghi sổ nháp');
    const hub=SpreadsheetApp.openById(hubId);
    const tab=hub.getSheetByName('DU_LIEU_CHO_DUYET');
    if(!tab)throw Error('Không thấy tab DU_LIEU_CHO_DUYET trong STATS HUB');
    const names={THU_NOP:'Thu nộp 46 Đảng bộ',THU_NOP_CITY:'Tổng toàn thành phố',
      CHUA_KHAI:'Chưa khai báo',TTHC:'Tình trạng xử lý TTHC',NGAN_HANG:'Ngân hàng'};
    const items=keys.map(k=>[k,names[k],output.sources[k].id,output.sources[k].tab,
      output.sources[k].summary.rows,'CHỜ XÁC NHẬN KỲ',output.sources[k].sourceName,
      'ĐẠT - CHỜ DUYỆT','Nháp riêng tư; chưa cập nhật NGUON_4_FILE']);
    tab.getRange(1,1,5,9).setValues([[
      'MÃ NGUỒN','LOẠI BÁO CÁO','ID SHEET NHÁP RIÊNG TƯ','TAB ĐÃ CHUẨN HÓA',
      'SỐ DÒNG','KỲ NGUỒN','EXCEL GỐC','TRẠNG THÁI','GHI CHÚ'],...items]);
    // Store metadata only; leave approval states and active source tables intact.
    props.setProperty('CDSTUHUE_PENDING_STAGE_JSON',JSON.stringify(output));
    props.setProperty('CDSTUHUE_LAST_STAGED_SIGNATURE',input.signature);
    completed=true;
    console.log('Staged four validated Excel sources for owner review (no public writes).');
    return {mode:output.mode,imported:false,reconciled:true,
      stagedFolderId:output.stagedFolderId,warnings:output.warnings||[],
      sources:Object.fromEntries(keys.map(k=>[k,output.sources[k].summary]))};
  }finally{
    if(created&&!completed){
      try{
        const itr=created.getFiles();
        while(itr.hasNext())itr.next().setTrashed(true);
        created.setTrashed(true);
      }catch(e){console.warn('Manual cleanup of failed private staging may be required');}
    }
    lock.releaseLock();
  }
}



/** New TTHC fourth source (not the retired personal CHUA_KHAI list).
 * Accept header rows moved within first 9 rows, and validate the total row.
 * Expose aggregate procedure counts only, never account/person records.
 */
function cdstuhueTthcSchema_(sh){
 const n=Math.min(sh.getLastRow(),9),cols=Math.min(sh.getLastColumn(),10);
 if(n<5||cols<9)return null;
 const grid=sh.getRange(1,1,n,cols).getDisplayValues();
 const wanted={code:'ma tthc',name:'ten tthc',progress:'ho so dang xu ly',
  rejected:'ho so da tu choi',completed:'ho so xu ly xong',
  onTime:'xu ly dung han',late:'xu ly tre han'};
 for(let i=0;i<grid.length;i++){
  const labels=grid[i].map(cdstuhueExcelNormalize_);
  if(Object.values(wanted).every(k=>labels.includes(k)))
   return {header:i+1,cols:Object.fromEntries(
    Object.entries(wanted).map(([key,alias])=>[key,labels.indexOf(alias)]))};
 }
 return null;
}
function cdstuhueTthcValidate_(sh){
 const spec=cdstuhueTthcSchema_(sh);
 if(!spec)throw Error('TTHC: không nhận diện được tiêu đề các trạng thái xử lý');
 const data=sh.getRange(spec.header+1,1,
  sh.getLastRow()-spec.header,Math.min(sh.getLastColumn(),10)).getValues();
 const totals={progress:0,rejected:0,completed:0,onTime:0,late:0};
 const procedures=[],codes=new Set(),cols=spec.cols;
 let totalRow=null;
 for(let i=0;i<data.length;i++){
  const r=data[i],code=String(r[cols.code]||'').trim();
  if(cdstuhueExcelNormalize_(r[0])==='tong cong'){
   if(totalRow)throw Error('TTHC: nhiều dòng tổng cộng');
   totalRow=Object.fromEntries(Object.keys(totals).map(k=>
    [k,cdstuhueExcelInt_(r[cols[k]],'TTHC tổng '+k)]));
   continue;
  }
  if(!/^\d+\.\d{6}$/.test(code))continue; // secondary header
  if(codes.has(code))throw Error('TTHC: trùng mã thủ tục '+code);
  codes.add(code);
  const name=String(r[cols.name]||'').trim();
  if(!name)throw Error('TTHC: thiếu tên thủ tục dòng '+(spec.header+i+1));
  const item={code,name};
  for(const key of Object.keys(totals)){
   item[key]=cdstuhueExcelInt_(r[cols[key]],'TTHC '+key+' dòng '+(spec.header+i+1));
   totals[key]+=item[key];
  }
  procedures.push(item);
 }
 if(!totalRow||procedures.length<1||procedures.length>30)
  throw Error('TTHC: thiếu dữ liệu thủ tục hoặc dòng tổng cộng');
 for(const key of Object.keys(totals))
  if(totals[key]!==totalRow[key])throw Error('TTHC: tổng '+key+' không khớp');
 return {rows:procedures.length,inProgress:totals.progress,rejected:totals.rejected,
  completed:totals.completed,onTimeReported:totals.onTime,
  lateReported:totals.late,procedures};
}
function cdstuhueNormalizeTthcStagedSheet_(sh){
 const values=cdstuhueTthcValidate_(sh),book=sh.getParent(),tab='CDSTUHUE_CHUAN';
 if(book.getSheetByName(tab))throw Error('TTHC: tên tab chuẩn hóa đã tồn tại');
 const sheet=book.insertSheet(tab);
 const heads=['STT','Mã TTHC','Tên TTHC','Hồ sơ đang xử lý','Hồ sơ đã từ chối',
  'Hồ sơ xử lý xong','Xử lý đúng hạn','Tỷ lệ đúng hạn','Xử lý trễ hạn','Tỷ lệ trễ hạn'];
 const lines=values.procedures.map((r,i)=>[i+1,r.code,r.name,r.progress,r.rejected,
  r.completed,r.onTime,'',r.late,'']);
 const total=['Tổng cộng','','',values.inProgress,values.rejected,values.completed,
  values.onTimeReported,'',values.lateReported,''];
 sheet.getRange(1,1,lines.length+2,10).setValues([heads,...lines,total]);
 sheet.setFrozenRows(1);
 return tab;
}


/* PAYMENT_STATUS_V4 (11–12/2026): the report has number-of-cases and PAID
 * amount, but no amount DUE. Never set due=paid or mislabel the new statuses. */
function cdstuhueExcelIsPaymentV4_(desc){
 const c=desc.cols;
 return !!(c.official||c.awaitingPayment||c.paidCases||c.noRecord);
}
function cdstuhuePaymentV4Validate_(type,sh,desc){
 const n=desc.rows,expected=type==='THU_NOP'?46:1;
 if(n!==expected)throw Error(type+': cần đúng '+expected+' dòng tổng hợp');
 cdstuhueExcelRequired_('paymentV4',desc.cols);
 const fields=['name','members','official','temporary','transferred','exempt',
  'adjustment','awaitingPayment','paidCases','noRecord','paid'];
 const data=Object.fromEntries(fields.map(k=>[k,cdstuhueExcelRead_(sh,desc,k)]));
 const sums={members:0,official:0,temporary:0,transferred:0,exempt:0,
  adjustment:0,awaitingPayment:0,paidCases:0,noRecord:0,paid:0};
 const seen=new Set();let overHundredCount=0;
 for(let i=0;i<n;i++){
  const name=cdstuhueExcelNormalize_(data.name[i]);
  if(!name||seen.has(name))throw Error(type+': thiếu/trùng tên đơn vị dòng '+(desc.first+i));
  seen.add(name);const vals={};
  for(const key of Object.keys(sums)){
   vals[key]=cdstuhueExcelInt_(data[key][i],type+' / '+key+' dòng '+(desc.first+i));
   sums[key]+=vals[key];
  }
  if(vals.official>vals.members||vals.exempt>vals.official+vals.temporary||
     vals.noRecord>vals.members||vals.paidCases>vals.members+vals.temporary)
   throw Error(type+': số lượng hồ sơ/đảng viên không hợp lệ dòng '+(desc.first+i));
  const eligible=vals.official+vals.temporary-vals.exempt;
  if(eligible>0&&vals.paidCases>eligible)overHundredCount++;
 }
 if(type==='THU_NOP_CITY'&&cdstuhueExcelNormalize_(data.name[0])!=='dang bo thanh pho hue')
   throw Error('Thiếu dòng Đảng bộ Thành phố Huế');
 if(sums.paid<=0)throw Error(type+': tổng tiền đã nộp phải lớn hơn 0');
 return {schema:'PAYMENT_STATUS_V4',rows:n,members:sums.members,
  official:sums.official,temporary:sums.temporary,transferred:sums.transferred,
  exempt:sums.exempt,adjustment:sums.adjustment,awaitingPayment:sums.awaitingPayment,
  paidCases:sums.paidCases,noRecord:sums.noRecord,paidAmount:sums.paid,
  received:sums.paid,required:0,requiredKnown:false,
  notFiled:0,notFiledApplicable:true,overHundredCount,optionalColumnsAllowed:true};
}
function cdstuhueNormalizePaymentV4_(type,sh){
 const desc=cdstuhueExcelDescribe_(sh,'payment'),
   confirmed=cdstuhuePaymentV4Validate_(type,sh,desc),
   book=sh.getParent(),tab='CDSTUHUE_CHUAN';
 if(book.getSheetByName(tab))throw Error('Tên tab chuẩn hóa đã tồn tại');
 const sheet=book.insertSheet(tab),n=confirmed.rows;
 const heads=[
  ['STT','Tên đơn vị','Đảng viên','','','','','Hồ sơ đảng phí','','','','Số tiền','Tỷ lệ (8/(2+3-5))'],
  ['','','Tổng sl đảng viên (1)','Số lượng ĐV sinh hoạt chính thức (2)',
   'Số lượng ĐV sinh hoạt tạm thời (3)',
   'Số lượng ĐV đã chuyển sinh hoạt đảng tạm thời (4)',
   'Số lượng được miễn giảm ĐP (5)','Chờ điều chỉnh (6)',
   'Chờ nộp đảng phí (7)','Đã nộp đảng phí (8)',
   'Chưa phát sinh hồ sơ (9)','Tổng tiền đã nộp','']];
 const fields=['name','members','official','temporary','transferred','exempt',
  'adjustment','awaitingPayment','paidCases','noRecord','paid'];
 const data=Object.fromEntries(fields.map(k=>[k,cdstuhueExcelRead_(sh,desc,k)]));
 const rows=Array.from({length:n},(_,i)=>{
  const row=Array(13).fill('');row[0]=i+1;
  fields.forEach((field,index)=>{row[index+1]=data[field][i];});
  const eligible=Number(row[3])+Number(row[4])-Number(row[6]);
  row[12]=eligible>0?Number(row[9])/eligible:'';
  return row;
 });
 if(sheet.getMaxRows()<n+2)
   sheet.insertRowsAfter(sheet.getMaxRows(),n+2-sheet.getMaxRows());
 sheet.getRange(1,1,2,13).setValues(heads);
 sheet.getRange(3,1,n,13).setValues(rows);
 sheet.setFrozenRows(2);
 return tab;
}


/* V4: public aggregate contract. No private identifiers, organization
 * rankings, bank account numbers, or arbitrary source properties. */
function cdsReportV4Hash_(value){
 return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(value))
  .map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
}
function cdsReportV4RegistryHash_(rows){
 return cdsReportV4Hash_(JSON.stringify(rows.map(r=>[0,2,3,4,5].map(i=>String(r[i]||'')).slice()).sort((a,b)=>a[0].localeCompare(b[0]))));
}
function cdsReportV4Public_(raw){
 const whole=v=>{if(!Number.isSafeInteger(v)||v<0)throw Error('V4 invalid count');return v;};
 const fields=(o,keys)=>Object.fromEntries(keys.map(k=>[k,whole(o[k])]));
 const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('V4 invalid date');return v;};
 const names={'1.014534':'Chuyển sinh hoạt Đảng chính thức','2.002816':'Lấy ý kiến nhận xét của chi ủy, chi bộ đối với đảng viên thực hiện nhiệm vụ nơi cư trú','2.002815':'Chuyển sinh hoạt Đảng tạm thời'};
 if(raw.schema!==1||raw.public!==true||raw.reviewed!==true||raw.reportType!=='owner-approved-v4'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(raw.reportingPeriod))throw Error('V4 invalid approval');
 const asOf=date(raw.asOf),period=raw.reportingPeriod;
 if(period>asOf.slice(0,7))throw Error('V4 future period');
 const tf=['inProgress','rejected','completed','onTimeReported','lateReported'];
 const t=fields(raw.tthc,tf),seen=new Set();
 if(!Array.isArray(raw.tthc.procedures)||raw.tthc.procedures.length<1||raw.tthc.procedures.length>Object.keys(names).length)throw Error('V4 procedure scope');
 t.procedures=raw.tthc.procedures.map(x=>{
  if(!Object.prototype.hasOwnProperty.call(names,x.code)||seen.has(x.code))throw Error('V4 unknown/duplicate procedure; review public scope');
  seen.add(x.code);return {code:x.code,name:names[x.code],...fields(x,tf)};
 });
 for(const key of tf)if(t.procedures.reduce((n,r)=>n+r[key],0)!==t[key])throw Error('V4 TTHC totals mismatch');
 t.period='Kỳ xác nhận '+period;
 t.caution='Chỉ tiêu đúng hạn lấy theo báo cáo nguồn; không đồng nhất với số hồ sơ đã hoàn thành đúng hạn.';
 const b=fields(raw.bank,['totalOrganizations','configured','notConfigured']);
 if(!b.totalOrganizations||b.configured+b.notConfigured!==b.totalOrganizations)throw Error('V4 bank mismatch');
 b.configuredPercent=100*b.configured/b.totalOrganizations;
 b.scope='Cơ quan/tổ chức (không phải tài khoản cá nhân)';
 b.caution='Không công khai số tài khoản hoặc dữ liệu cá nhân.';
 const c=fields(raw.payment.city,['totalMembers','officialMembers','temporaryMembers','exemptMembers','awaitingCorrection','awaitingPayment','paidCases','noRecord']);
 c.rateDenominator=c.officialMembers+c.temporaryMembers-c.exemptMembers;
 if(c.rateDenominator<=0||c.officialMembers>c.totalMembers||c.noRecord>c.totalMembers||c.paidCases>c.totalMembers+c.temporaryMembers)throw Error('V4 payment counts invalid');
 c.reportedRatePercent=100*c.paidCases/c.rateDenominator;
 const u=fields(raw.payment.subunits,['count','totalMembers','paidCases','overHundredPercentRows']);
 if(u.count!==46||u.overHundredPercentRows>46||c.totalMembers<u.totalMembers)throw Error('V4 city/unit mismatch');
 return {schema:1,public:true,reviewed:true,reportType:'owner-approved-v4',asOf,reportingPeriod:period,
  note:'Báo cáo tổng hợp đã được chủ sở hữu xác nhận chuyển nguồn. Giữ riêng số liệu thành phố và 46 đơn vị.',
  tthc:t,bank:b,payment:{sourceDate:asOf,periodLabel:'Kỳ '+period+' · Xuất '+asOf.split('-').reverse().join('/'),city:c,subunits:u,
   caution:'Chỉ công khai số hồ sơ và tỷ lệ. Không công khai số tiền hoặc xếp hạng đơn vị.'}};
}


/* A live capability check prevents deploying Admin first and switching
 * sources while the old public publisher still requires CHUA_KHAI. */
function cdsAdminV4PublisherStatus_(){
 try{
  const endpoint='https://script.google.com/macros/s/AKfycbzJuBo878if57IWHj1asmGqh4Kq-uVYidPlVYsbjiDZRsS34NhoSZ_1bhiOmS3Ub164/exec';
  const r=UrlFetchApp.fetch(endpoint+'?kind=report-v4-capability',{muteHttpExceptions:true,followRedirects:true});
  if(r.getResponseCode()!==200)return {ready:false,reason:'Đã duyệt đủ 4 nguồn. Publisher không phản hồi HTTP 200; kiểm tra Web App công khai.'};
  let cap;try{cap=JSON.parse(r.getContentText());}catch(e){return {ready:false,reason:'Đã duyệt đủ 4 nguồn. Web App công khai không trả JSON; kiểm tra quyền truy cập.'};}
  if(cap.error==='Unknown public feed type')return {ready:false,reason:'Đã duyệt đủ 4 nguồn. Web App công khai đang chạy mã cũ; triển khai phiên bản V4 trên URL cũ. Không cần duyệt lại.'};
  if(cap.schema!==1||cap.reportV4!==true)return {ready:false,reason:'Đã duyệt đủ 4 nguồn. Publisher V4 chưa sẵn sàng; kiểm tra mã và quyền STATS HUB.'};
  if(cap.hubFingerprint!==cdsReportV4Hash_(cdsAdminProps_().getProperty('CDSTUHUE_STATS_HUB_ID')))return {ready:false,reason:'Đã duyệt đủ 4 nguồn. Hai Web App không trỏ cùng STATS HUB; chưa chuyển.'};
  return {ready:true,reason:''};
 }catch(e){return {ready:false,reason:'Đã duyệt đủ 4 nguồn. Admin chưa gọi được Publisher; kiểm tra quyền UrlFetchApp và kết nối.'};}
}
function cdsAdminV4PublisherReady_(){return cdsAdminV4PublisherStatus_().ready;}
function cdsAdminV4Promote_(hub,props,stage,registry,active,byKey,snapshots,summaries,sources,input,period){
 const s=summaries,city=s.THU_NOP_CITY,u=s.THU_NOP,t=s.TTHC,b=s.NGAN_HANG;
 if(city.schema!=='PAYMENT_STATUS_V4'||u.schema!=='PAYMENT_STATUS_V4'||city.requiredKnown!==false||u.requiredKnown!==false)
  throw Error('Bộ TTHC yêu cầu đúng hai mẫu thu nộp V4');
 if(!Number.isSafeInteger(city.paidAmount)||!Number.isSafeInteger(u.paidAmount)||city.paidAmount<u.paidAmount)throw Error('V4: tiền đã nộp cấp thành phố và đơn vị không hợp lệ');
 if(!cdsAdminV4PublisherReady_())throw Error('Publisher V4 chưa được triển khai hoặc không cùng STATS HUB; chưa chuyển nguồn');
 const report=cdsReportV4Public_({schema:1,public:true,reviewed:true,reportType:'owner-approved-v4',
  asOf:cdsAdminValidateReportDate_(snapshots.THU_NOP),reportingPeriod:period,
  tthc:{inProgress:t.inProgress,rejected:t.rejected,completed:t.completed,onTimeReported:t.onTimeReported,lateReported:t.lateReported,
   procedures:t.procedures.map(r=>({code:r.code,inProgress:r.progress,rejected:r.rejected,completed:r.completed,onTimeReported:r.onTime,lateReported:r.late}))},
  bank:{totalOrganizations:b.rows,configured:b.registered,notConfigured:b.notRegistered},
  payment:{city:{totalMembers:city.members,officialMembers:city.official,temporaryMembers:city.temporary,exemptMembers:city.exempt,
   awaitingCorrection:city.adjustment,awaitingPayment:city.awaitingPayment,paidCases:city.paidCases,noRecord:city.noRecord},
   subunits:{count:u.rows,totalMembers:u.members,paidCases:u.paidCases,overHundredPercentRows:u.overHundredCount}}});
 const tabName='BAO_CAO_V4_DUYET';
 let reportTab=hub.getSheetByName(tabName);
 const existed=!!reportTab;
 const oldReport=existed?reportTab.getRange(1,1,20,4).getValues():null;
 const oldStatus=stage.getRange(2,8,4,1).getValues();
 const registryNew=CDS_ADMIN_SOURCE_KEYS_V4_.map(k=>[k,byKey[k][1],sources[k].id,sources[k].tab,s[k].rows,period,'V4 - Ngày xuất '+snapshots[k],'RIÊNG TƯ']);
 const backup=JSON.stringify({changedAt:new Date().toISOString(),registry:active,report:oldReport,stageStatus:oldStatus});
 if(backup.length>9000)throw Error('Bản sao cấu hình V4 vượt giới hạn an toàn');
 props.setProperty('CDSTUHUE_PREVIOUS_CONFIG_JSON',backup);
 const display=[
  ['CHỈ TIÊU','GIÁ TRỊ','NGUỒN','KỲ'],
  ['TTHC đang xử lý',t.inProgress,'TTHC',period],['TTHC từ chối',t.rejected,'TTHC',period],['TTHC xử lý xong',t.completed,'TTHC',period],
  ['TTHC đúng hạn theo nguồn',t.onTimeReported,'TTHC',period],['TTHC trễ hạn',t.lateReported,'TTHC',period],
  ['Cơ quan có tài khoản',b.registered,'NGAN_HANG',period],['Cơ quan chưa có tài khoản',b.notRegistered,'NGAN_HANG',period],
  ['Thành phố - đã nộp',city.paidCases,'THU_NOP_CITY',period],['Thành phố - tiền đã nộp',city.paidAmount,'THU_NOP_CITY',period],
  ['46 đơn vị - đã nộp',u.paidCases,'THU_NOP',period],['46 đơn vị - tiền đã nộp',u.paidAmount,'THU_NOP',period],
  ['Tổng tiền phải nộp','Không có trong mẫu V4','THU_NOP_CITY',period]];
 try{
  if(!reportTab)reportTab=hub.insertSheet(tabName);
  reportTab.getRange(1,1,20,4).clearContent();
  reportTab.getRange(1,1,1,4).setValues([['CDSTUHUE_REPORT_V4','PENDING','','']]);
  reportTab.getRange(4,1,display.length,4).setValues(display);
  registry.getRange(2,1,4,8).setValues(registryNew);
  stage.getRange(2,8,4,1).setValues(CDS_ADMIN_SOURCE_KEYS_V4_.map(()=>['ĐÃ CHUYỂN NGUỒN']));
  SpreadsheetApp.flush();
  const fingerprint=cdsReportV4RegistryHash_(registry.getRange(2,1,4,8).getDisplayValues());
  reportTab.getRange(1,1,2,4).setValues([['CDSTUHUE_REPORT_V4','APPROVED_AGGREGATES_ONLY',fingerprint,period],[JSON.stringify(report),cdsReportV4Hash_(JSON.stringify(report)),'','']]);
  SpreadsheetApp.flush();
 }catch(error){
  try{
   registry.getRange(2,1,4,8).setValues(active);
   stage.getRange(2,8,4,1).setValues(oldStatus);
   if(reportTab){if(existed)reportTab.getRange(1,1,20,4).setValues(oldReport);else hub.deleteSheet(reportTab);}
   SpreadsheetApp.flush();
  }catch(rollback){console.error('V4 rollback needs owner inspection');}
  throw error;
 }
 try{
  props.setProperty('CDSTUHUE_ACTIVE_STAGE_SIGNATURE',input.signature);
  props.deleteProperty('CDSTUHUE_PENDING_STAGE_JSON');
  cdsAdminAudit_(hub,'CHUYỂN NGUỒN V4 - TỔNG HỢP CÔNG KHAI',period,'Đã duyệt nháp','ĐÃ CHUYỂN NGUỒN');
 }catch(e){console.error('V4 promoted; metadata/audit needs inspection');}
 return {ok:true,promoted:true,period,sourceCount:4,info:'Đã chuyển 4 nguồn V4 kỳ '+period+'. Website tự đọc số liệu tổng hợp đã duyệt. Giữ riêng tổng thành phố và 46 đơn vị; không sửa Excel gốc.'};
}
