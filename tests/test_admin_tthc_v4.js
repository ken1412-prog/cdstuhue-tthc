const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('apps-script/admin-portal/AdminPortal.gs','utf8');
const intake=fs.readFileSync('apps-script/ExcelIntake.gs','utf8');
const ctx=vm.createContext({console});
vm.runInContext(code,ctx,{timeout:3000});
const raw=[
 ['BÁO CÁO THỐNG KÊ TÌNH TRẠNG XỬ LÝ CÁC TTHC'],
 ['Đơn vị: Đảng bộ Thành phố Huế - Từ tháng 11/2026 đến tháng 12/2026'],
 [],
 ['STT','Mã TTHC','Tên TTHC','Hồ sơ đang xử lý','Hồ sơ đã từ chối','Hồ sơ xử lý xong','Xử lý đúng hạn','','Xử lý trễ hạn',''],
 ['','','','','','','Số lượng','Tỷ lệ (%)','Số lượng','Tỷ lệ (%)'],
 ['1','1.014534','Chuyển sinh hoạt Đảng chính thức',69,16,0,69,100,0,0],
 ['2','2.002816','Lấy ý kiến nhận xét nơi cư trú',898,1563,34386,35284,100,0,0],
 ['3','2.002815','Chuyển sinh hoạt Đảng tạm thời',18,4,0,18,100,0,0],
 ['Tổng cộng','','',985,1583,34386,35371,100,0,0]
];
function makeSheet(rows,owner){
 return {
  getLastRow:()=>rows.length,getLastColumn:()=>10,getParent:()=>owner,
  setFrozenRows:()=>{},
  getRange(r,c,h,w){
   const grid=()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>rows[r+i-1]?.[c+j-1]??''));
   return {getValues:grid,getDisplayValues:()=>grid().map(row=>row.map(String)),
    setValues(data){data.forEach((line,i)=>{rows[r+i-1]??=[];line.forEach((v,j)=>{rows[r+i-1][c+j-1]=v;});});}};
  }
 };
}
const books={};const owner={getSheetByName:name=>books[name]||null,
 insertSheet:name=>(books[name]=makeSheet([],owner))};
const sh=makeSheet(raw,owner);
assert.equal(ctx.cdstuhueExcelIdentify_(sh),'TTHC');
const result=ctx.cdstuhueExcelValidate_('TTHC',sh);
assert.equal(result.rows,3);
assert.equal(result.inProgress,985);
assert.equal(result.rejected,1583);
assert.equal(result.completed,34386);
assert.equal(result.onTimeReported,35371);
assert.equal(result.lateReported,0);
const tab=ctx.cdstuhueNormalizeStagedSheet_('TTHC',sh);
assert.equal(tab,'CDSTUHUE_CHUAN');
assert.equal(ctx.cdstuhueExcelValidate_('TTHC',books[tab]).inProgress,985);
const bad=raw.map(r=>r.slice());bad[8][3]=984;
assert.throws(()=>ctx.cdstuhueExcelValidate_('TTHC',makeSheet(bad,owner)),/tổng progress/);
assert(code.includes("CDS_ADMIN_SOURCE_KEYS_V4_=['THU_NOP','THU_NOP_CITY','TTHC','NGAN_HANG']"));
assert(code.includes('if(v4)return cdsAdminV4Promote_'));
assert.equal(ctx.cdsAdminV4PublisherReady_(),false,'fail closed until deployed publisher responds');
assert(intake.includes('function cdstuhueTthcValidate_'));
console.log('TTHC 2026-11/12: recognize, validate, normalize, protect promotion PASS');
const fixture=require('../site/data/current-report.json');
const rawReport={...fixture,reviewed:true,reportType:'owner-approved-v4',reportingPeriod:'2026-11'};
const safe=ctx.cdsReportV4Public_(rawReport);
assert.equal(safe.bank.totalOrganizations,2878);
assert.equal(safe.payment.city.paidAmountVnd,undefined);
assert.equal(safe.payment.subunits.paidAmountVnd,undefined);
const monetaryInput=JSON.parse(JSON.stringify(rawReport));monetaryInput.payment.city.paidAmountVnd=123456;monetaryInput.payment.subunits.paidAmountVnd=123000;
assert(!JSON.stringify(ctx.cdsReportV4Public_(monetaryInput)).includes('paidAmountVnd'));
assert.equal(safe.payment.city.rateDenominator,54671);
assert.equal(safe.tthc.completed,34386);
assert.equal(safe.payment.city.required,undefined);
assert.throws(()=>ctx.cdsReportV4Public_({...rawReport,bank:{...rawReport.bank,configured:0}}),/bank mismatch/);
assert.throws(()=>ctx.cdsReportV4Public_({...rawReport,tthc:{...rawReport.tthc,completed:1}}),/TTHC totals mismatch/);
const injected=JSON.parse(JSON.stringify(rawReport));injected.bank.accountNumbers=['SECRET'];injected.tthc.procedures[0].name='SECRET';
assert(!JSON.stringify(ctx.cdsReportV4Public_(injected)).includes('SECRET'));
for(const file of ['apps-script/Code.gs','apps-script/CDSTUHUE_DEPLOY_SINGLE.gs']){
 const src=fs.readFileSync(file,'utf8'),pub=vm.createContext({console,PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})},Utilities:{DigestAlgorithm:{SHA_256:'sha'},computeDigest:(_,s)=>Array.from(require('node:crypto').createHash('sha256').update(s).digest())}});
 vm.runInContext(src,pub);
 const registry=['THU_NOP','THU_NOP_CITY','TTHC','NGAN_HANG'].map(k=>[k,'','private-id','tab','1','2026-11']);
 const json=JSON.stringify(safe),meta=[['CDSTUHUE_REPORT_V4','APPROVED_AGGREGATES_ONLY',pub.cdsReportV4RegistryHash_(registry),'2026-11'],[json,pub.cdsReportV4Hash_(json),'','']];
 const hub={getSheetByName:()=>({getRange:()=>({getValues:()=>meta})})};
 const result=pub.cdsReportV4Feed_(hub,registry);
 assert.equal(result.currentReport.tthc.completed,34386);
 assert(!JSON.stringify(result).includes('private-id'));
 meta[0][1]='PENDING';assert.throws(()=>pub.cdsReportV4Feed_(hub,registry),/not approved/);
 meta[0][1]='APPROVED_AGGREGATES_ONLY';meta[1][0]+=' ';assert.throws(()=>pub.cdsReportV4Feed_(hub,registry),/not approved/);
}
console.log('V4 public aggregate contract and fail-closed publisher PASS');

assert.equal(ctx.cdsAdminV4DefaultPeriod_('2026-12-01'),'2026-11');
assert.equal(ctx.cdsAdminV4DefaultPeriod_('2027-01-01'),'2026-12');
assert.equal(ctx.cdsAdminV4DefaultPeriod_('2026-12-15'),'2026-12');
