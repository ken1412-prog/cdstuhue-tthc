'use strict';
/* Mock-only acceptance test: authorized promotion, wrong phrase, no replay.
 * No external Drive or Sheets; no personal data used.
 */
const assert=require('assert');
const fs=require('fs');
const vm=require('vm');
const gs=fs.readFileSync('apps-script/admin-portal/AdminPortal.gs','utf8');
const keys=['THU_NOP','THU_NOP_CITY','CHUA_KHAI','NGAN_HANG'];
const ids=keys.map((_,i)=>'private_stage_sheet_id_00000'+i);
const tabs=['Sheet1','Sheet1','CHUA_KHAI_CHUAN','TKNH_LISTro'];
const filenames=keys.map((_,i)=>'new_report_'+i+'.xlsx');
const counts=[46,1,100,40];
const sheets={};
function make(name,n=60,w=14){
 const cells=Array.from({length:n},()=>Array(w).fill(''));
 const col=c=>c.split('').reduce((v,x)=>v*26+x.charCodeAt(0)-64,0);
 const parse=(r,c,h,width)=>{
  if(typeof r==='string'){
   const m=/^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(r);
   assert(m,'Bad range '+r);
   return [Number(m[2]),col(m[1]),m[4]?Number(m[4])-Number(m[2])+1:1,
    m[3]?col(m[3])-col(m[1])+1:1];
  }
  return[r,c,h||1,width||1];
 };
 const sh={
  cells,
  getRange(r,c,h,w){
   const [row,column,rows,cols]=parse(r,c,h,w);
   const values=()=>Array.from({length:rows},(_,i)=>Array.from({length:cols},(_,j)=>cells[row+i-1][column+j-1]));
   return{
    getValues:values,getValue:()=>values()[0][0],
    getDisplayValues:()=>values().map(x=>x.map(String)),
    getDisplayValue:()=>String(values()[0][0]),
    setValue:v=>{cells[row-1][column-1]=v},
    setValues:arr=>arr.forEach((r,i)=>r.forEach((v,j)=>{cells[row+i-1][column+j-1]=v})),
    clearContent:()=>{for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)cells[row+i-1][column+j-1]=''}
   };
  },
  appendRow:r=>cells.push(r),
  setFrozenRows:()=>{}
 };
 sheets[name]=sh;
 return sh;
}
const stage=make('DU_LIEU_CHO_DUYET',10,9);
keys.forEach((key,i)=>{
 stage.cells[i+1]=[key,key,ids[i],tabs[i],counts[i],'2026-10-26',
  filenames[i],'ĐÃ DUYỆT',''];
});
const registry=make('NGUON_4_FILE',12,8);
['THU_NOP','CHUA_KHAI','PHAN_BO','NGAN_HANG'].forEach((k,i)=>{
 registry.cells[i+1]=[k,'old', 'old_id_'+i,'Sheet1',3,'2026-10-25','','RIÊNG TƯ'];
});
const policy=make('DUYET_WEBSITE',12,5);
['TỔNG HỢP THU NỘP','XẾP HẠNG 46 ĐƠN VỊ','CHƯA KHAI BÁO THEO ĐƠN VỊ CHA',
 'XÁC NHẬN PHÂN BỔ','TÀI KHOẢN NGÂN HÀNG'].forEach((k,i)=>{
 policy.cells[i+1]=[k,'ĐÃ DUYỆT','','2026-10-25','allowed-scope'];
});
const overview=make('TONG_QUAN',40,14);
overview.cells[0][1]='SỐ LIỆU 25/10/2026';
const ranking=make('XEP_HANG_SNAPSHOT',50,10);
const hub={getSheetByName:k=>sheets[k]||null,insertSheet:name=>make(name,5,6)};
const payments=Array.from({length:46},(_,i)=>{
 const row=Array(14).fill(0);row[1]='Đảng bộ '+i;row[2]=100;
 row[10]=1;row[11]=100;row[12]=50;return row;
});
const city=[Array(14).fill(0)];
city[0][2]=4600;city[0][10]=100;city[0][11]=4600;city[0][12]=2300;
const sources=Object.fromEntries(ids.map((id,i)=>[id,{
 getSheetByName:tab=>tab===tabs[i]?{
  getRange:()=>({getValues:()=>i===0?payments:city})
 }:null
}]));
const values=new Map([['CDSTUHUE_STATS_HUB_ID','hub_id'],
 ['CDSTUHUE_EXCEL_INBOX_FOLDER_ID','inbox_id']]);
const props={getProperty:k=>values.get(k)||null,
 setProperty:(k,v)=>values.set(k,v),deleteProperty:k=>values.delete(k)};
const context={
 PropertiesService:{getScriptProperties:()=>props},
 SpreadsheetApp:{openById:id=>id==='hub_id'?hub:sources[id]},
 Utilities:{formatDate:()=> '2026-10-26'},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
 console
};
vm.createContext(context);vm.runInContext(gs,context);
context.cdsAdminSession_=token=>{if(token!=='VALID')throw Error('Phiên đăng nhập không hợp lệ')};
context.cdstuhueInputFiles_=()=>({signature:'batch-a',
 files:filenames.map(name=>({getName:()=>name}))});
const summary={
 THU_NOP:{rows:46,members:4600,required:4600,received:2300,notFiled:46},
 THU_NOP_CITY:{rows:1,members:4600,required:4600,received:2300,notFiled:100},
 CHUA_KHAI:{rows:100},
 NGAN_HANG:{rows:40,registered:30,notRegistered:10}
};
context.cdstuhueExcelValidate_=key=>summary[key];
context.cdsAdminAudit_=()=>{};
const initial=JSON.stringify(registry.cells.slice(1,5));
assert.throws(()=>context.cdsAdminPromoteStaged('INVALID','DUYET 2026-10'),/Phiên/);
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','INCORRECT'),/Xác nhận sai/);
assert.equal(JSON.stringify(registry.cells.slice(1,5)),initial,'No mutation on rejected action');
stage.cells[2][7]='CHỜ DUYỆT';
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','DUYET 2026-10'),/chưa được chủ sở hữu duyệt/);
stage.cells[2][7]='ĐÃ DUYỆT';
// Synthetic 1-record drift: still requires a separate owner acknowledgement.
assert.match(context.cdstuhueMissingCountReconcile_(8760,8761),/CẢNH BÁO/);
assert.throws(()=>context.cdstuhueMissingCountReconcile_(8760,8762),/lệch quá 1 hồ sơ/);
stage.cells[3][4]=101;
summary.CHUA_KHAI.rows=101;
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','DUYET 2026-10'),/Cần đọc và xác nhận riêng/);
assert.equal(JSON.stringify(registry.cells.slice(1,5)),initial,'Warning must not publish without acknowledgement');
const result=context.cdsAdminPromoteStaged('VALID','DUYET 2026-10',true);
assert.match(result.info,/CẢNH BÁO/);
assert.equal(overview.cells[7][1],101,'Unfiled list count remains sourced from the original list');
assert.equal(overview.cells[16][1],100,'City count remains sourced from the original city report');
assert.equal(result.promoted,true);
assert.equal(result.period,'2026-10');
assert.deepEqual(registry.cells.slice(1,5).map(r=>r[0]),keys);
assert.equal(overview.cells[0][1],'SỐ LIỆU 26/10/2026');
assert.equal(overview.cells[2][1],4600);
assert.equal(ranking.cells[1][1],'Đảng bộ 0');
assert(stage.cells.slice(1,5).every(r=>r[7]==='ĐÃ CHUYỂN NGUỒN'));
assert(values.has('CDSTUHUE_PREVIOUS_CONFIG_JSON'));
assert(policy.cells.slice(1,6).every(r=>r[4]==='allowed-scope'));
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','DUYET 2026-10'),/đã được chuyển/);
// Start-of-month batch: 35 organizations have no amount due and 11 have
// a positive amount due but none paid. No 0/0 must be published as 0%.
for(let i=0;i<46;i++){payments[i][11]=i<35?0:100;payments[i][12]=0;}
city[0][11]=1100;city[0][12]=0;
summary.THU_NOP.required=1100;summary.THU_NOP.received=0;
summary.THU_NOP_CITY.required=1100;summary.THU_NOP_CITY.received=0;
JSON.parse(initial).forEach((row,i)=>{registry.cells[i+1]=row;});
stage.cells.slice(1,5).forEach(r=>{r[7]='ĐÃ DUYỆT';});
const novemberLike=context.cdsAdminPromoteStaged('VALID','DUYET 2026-10',true);
assert.equal(novemberLike.promoted,true);
const rankRates=ranking.cells.slice(1,47).map(row=>row[5]);
assert.equal(rankRates.filter(rate=>rate===null).length,35);
assert.equal(rankRates.filter(rate=>rate===0).length,11);
assert(rankRates.slice(0,11).every(rate=>rate===0));
assert(rankRates.slice(11).every(rate=>rate===null));
assert.equal(overview.cells[5][1],0,'0 paid divided by positive due = 0%');
console.log('Owner promotion PASS: 35 zero-due entries remain null, 11 valid rates 0%.');

// V4 acceptance: real promotion control path with synthetic aggregates,
// explicit manifest and publisher readiness; legacy tabs remain intact.
const fixture=require('../site/data/current-report.json');
const pc=fixture.payment.city,pu=fixture.payment.subunits,pt=fixture.tthc,pb=fixture.bank;
const v4keys=['THU_NOP','THU_NOP_CITY','TTHC','NGAN_HANG'];
const core={schema:'PAYMENT_STATUS_V4',requiredKnown:false,required:0};
summary.THU_NOP={...core,rows:46,members:pu.totalMembers,paidCases:pu.paidCases,paidAmount:pu.paidAmountVnd,overHundredCount:pu.overHundredPercentRows};
summary.THU_NOP_CITY={...core,rows:1,members:pc.totalMembers,official:pc.officialMembers,temporary:pc.temporaryMembers,exempt:pc.exemptMembers,adjustment:pc.awaitingCorrection,awaitingPayment:pc.awaitingPayment,paidCases:pc.paidCases,noRecord:pc.noRecord,paidAmount:pc.paidAmountVnd};
summary.TTHC={rows:pt.procedures.length,inProgress:pt.inProgress,rejected:pt.rejected,completed:pt.completed,onTimeReported:pt.onTimeReported,lateReported:pt.lateReported,procedures:pt.procedures.map(x=>({code:x.code,name:x.name,progress:x.inProgress,rejected:x.rejected,completed:x.completed,onTime:x.onTimeReported,late:x.lateReported}))};
summary.NGAN_HANG={rows:pb.totalOrganizations,registered:pb.configured,notRegistered:pb.notConfigured};
v4keys.forEach((k,i)=>{stage.cells[i+1]=[k,k,ids[i],tabs[i],summary[k].rows,'2026-12-01',filenames[i],'ĐÃ DUYỆT',''];});
context.Utilities.formatDate=(_,__,format)=>format==='yyyy-MM'?'2026-12':'2026-12-01';
context.Utilities.DigestAlgorithm={SHA_256:'sha'};
context.Utilities.computeDigest=(_,s)=>Array.from(require('node:crypto').createHash('sha256').update(s).digest());
context.SpreadsheetApp.flush=()=>{};
hub.insertSheet=name=>make(name,40,10);
hub.deleteSheet=sh=>{for(const k of Object.keys(sheets))if(sheets[k]===sh)delete sheets[k]};
const pending={mode:'STAGED_AWAITING_REVIEW',reconciled:true,sourceSchema:'TTHC_V4',signature:'batch-a',
 sources:Object.fromEntries(v4keys.map((k,i)=>[k,{id:ids[i],tab:tabs[i],summary:summary[k]}]))};
const oldLegacy=JSON.stringify(overview.cells),oldRank=JSON.stringify(ranking.cells),oldRegistry=JSON.stringify(registry.cells);
context.cdsAdminV4PublisherReady_=()=>false;
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','DUYET 2026-11'),/manifest V4/);
values.set('CDSTUHUE_PENDING_STAGE_JSON',JSON.stringify(pending));
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','DUYET 2026-11'),/Publisher V4/);
assert.equal(JSON.stringify(registry.cells),oldRegistry);
context.cdsAdminV4PublisherReady_=()=>true;
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','DUYET 2027-01'),/sau tháng xuất/);
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','INCORRECT'),/Xác nhận sai/);
// Fault injection: writing the new source registry fails after the marker
// was set PENDING. Existing active sources and stage status are restored.
const originalRange=registry.getRange;let failOnce=true;
registry.getRange=function(...args){const range=originalRange.apply(this,args);if(args[0]===2&&args[1]===1&&args[2]===4&&args[3]===8){const write=range.setValues;range.setValues=v=>{if(failOnce&&v.some(r=>r[0]==='TTHC')){failOnce=false;throw Error('simulated write failure')}return write(v)}}return range};
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','DUYET 2026-11'),/simulated write failure/);
assert.equal(JSON.stringify(registry.cells),oldRegistry);
assert(!sheets.BAO_CAO_V4_DUYET);
registry.getRange=originalRange;
const resultV4=context.cdsAdminPromoteStaged('VALID','DUYET 2026-11');
assert.equal(resultV4.promoted,true);
assert.deepEqual(registry.cells.slice(1,5).map(r=>r[0]),v4keys);
assert(stage.cells.slice(1,5).every(r=>r[7]==='ĐÃ CHUYỂN NGUỒN'));
assert.equal(JSON.stringify(overview.cells),oldLegacy);
assert.equal(JSON.stringify(ranking.cells),oldRank);
const published=JSON.parse(sheets.BAO_CAO_V4_DUYET.cells[1][0]);
assert.equal(published.tthc.completed,34386);
assert.equal(published.reportingPeriod,'2026-11');
assert.equal(published.asOf,'2026-12-01');
assert.equal(published.payment.sourceDate,'2026-12-01');
assert(registry.cells.slice(1,5).every(r=>r[5]==='2026-11'));
assert(stage.cells.slice(1,5).every(r=>r[5]==='2026-12-01'));
assert.equal(published.payment.city.paidAmountVnd,3945194000);
assert.equal(published.payment.subunits.paidAmountVnd,3944939000);
assert.equal(published.payment.city.required,undefined);
assert(!JSON.stringify(published).includes('private_stage_sheet'));
assert.throws(()=>context.cdsAdminPromoteStaged('VALID','DUYET 2026-11'),/đã được chuyển/);
console.log('V4 full promotion, readiness gate, rollback and legacy preservation PASS');
