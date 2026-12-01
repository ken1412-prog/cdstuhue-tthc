const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const files=['apps-script/admin-portal/AdminPortal.gs','apps-script/ExcelIntake.gs'];
const header1=['STT','Tên đơn vị','Đảng viên','','','','','Hồ sơ đảng phí','','','','Số tiền','Tỷ lệ (8/(2+3-5))'];
const header2=['','','Tổng sl đảng viên (1)','Số lượng ĐV sinh hoạt chính thức (2)','Số lượng ĐV sinh hoạt tạm thời (3)','Số lượng ĐV đã chuyển sinh hoạt đảng tạm thời (4)','Số lượng được miễn giảm ĐP (5)','Chờ điều chỉnh (6)','Chờ nộp đảng phí (7)','Đã nộp đảng phí (8)','Chưa phát sinh hồ sơ (9)','Tổng tiền đã nộp',''];
const city=[1,'Đảng bộ Thành phố Huế',57260,57102,85,1,2516,93,1405,51520,1820,3945194000,.9424];
const unit=[1,'Đảng bộ Các cơ quan Đảng thành phố Huế',576,575,0,0,0,0,17,558,3,67373000,.9704];
function fake(values,book){
 return{getLastRow:()=>values.length,getLastColumn:()=>Math.max(13,...values.map(x=>x.length)),
  getParent:()=>book,getMaxRows:()=>1000,insertRowsAfter(){},setFrozenRows(){},
  getRange(r,c,n,m){const get=()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>values[r+i-1]?.[c+j-1]??''));
   return{getValues:get,getDisplayValues:()=>get().map(x=>x.map(String)),
    setValues(data){data.forEach((line,i)=>{values[r+i-1]??=[];line.forEach((v,j)=>values[r+i-1][c+j-1]=v);});}};}}
}
function sheet(values){const tabs={},book={getSheetByName:k=>tabs[k]||null,insertSheet:k=>(tabs[k]=fake([],book))};return{raw:fake(values,book),tabs};}
for(const path of files){
 const text=fs.readFileSync(path,'utf8'),scope=vm.createContext({});
 vm.runInContext(text,scope,{timeout:5000});
 const cityBook=sheet([header1,header2,city]);
 assert.equal(scope.cdstuhueExcelIdentify_(cityBook.raw),'THU_NOP_CITY');
 const a=scope.cdstuhueExcelValidate_('THU_NOP_CITY',cityBook.raw);
 assert.equal(a.schema,'PAYMENT_STATUS_V4');
 assert.equal(a.members,57260);assert.equal(a.paidCases,51520);
 assert.equal(a.received,3945194000);assert.equal(a.requiredKnown,false);
 assert.equal(a.noRecord,1820);
 const tab=scope.cdstuhueNormalizeStagedSheet_('THU_NOP_CITY',cityBook.raw);
 assert.equal(scope.cdstuhueExcelValidate_('THU_NOP_CITY',cityBook.tabs[tab]).paidCases,51520);
 const many=[header1,header2,...Array.from({length:46},(_,i)=>[i+1,
  i===0?unit[1]:'Đảng bộ mẫu số '+i,
  ...unit.slice(2)])];
 const unitBook=sheet(many);
 assert.equal(scope.cdstuhueExcelIdentify_(unitBook.raw),'THU_NOP');
 assert.equal(scope.cdstuhueExcelValidate_('THU_NOP',unitBook.raw).rows,46);
 const damaged=[header1,header2,city.slice()];damaged[2][11]=-1;
 assert.throws(()=>scope.cdstuhueExcelValidate_('THU_NOP_CITY',sheet(damaged).raw),/Số không hợp lệ/);
 assert(text.includes("type==='payment'"),'old payment schema must still be active');
}
console.log('New payment Excel headers, 46 units, city, canonical staging and strict validation PASS');