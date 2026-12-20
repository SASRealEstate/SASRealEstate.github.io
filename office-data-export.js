(() => {
  const sections={listings:'عروض الإيجار',buildings:'عروض العقارات',lands:'عروض الأراضي',owners:'الملاك',brokers:'الوسطاء',propertyRequests:'طلبات العقار',customers:'العملاء',bankReps:'ممثلو البنوك',counters:'عدادات الترقيم',admins:'صلاحيات المديرين'};
  const labels={documentId:'معرّف السجل',id:'رقم العرض',number:'الرقم',name:'الاسم',phone:'رقم الجوال',notes:'الملاحظات',status:'الحالة',ownerNumber:'رقم المالك',brokerNumber:'رقم الوسيط',brokerName:'اسم الوسيط',brokerPhone:'جوال الوسيط',ownerName:'اسم المالك',ownerPhone:'جوال المالك',ownerLinkStatus:'ربط المالك',brokerLinkStatus:'ربط الوسيط',createdAt:'تاريخ الإنشاء',updatedAt:'تاريخ التحديث',requestNumber:'رقم الطلب',type:'نوع العقار',capacity:'الصفة',locations:'مواقع العقار',area:'المساحة',budgetMin:'الميزانية من',budgetMax:'الميزانية إلى',paymentMethod:'طريقة الدفع',repName:'اسم ممثل البنك',repEmail:'بريد ممثل البنك',repPhone:'جوال ممثل البنك',bankName:'اسم البنك',authUid:'معرّف حساب الدخول',financing:'بيانات التمويل',idNumber:'رقم الهوية',dobHijri:'تاريخ الميلاد هجري',dobGregorian:'تاريخ الميلاد ميلادي',age:'العمر',employerType:'جهة العمل',govType:'القطاع الحكومي',rank:'الرتبة',appointmentDateHijri:'تاريخ التعيين هجري',employmentStatus:'الحالة الوظيفية',basicSalary:'الراتب الأساسي',allowances:'البدلات',netSalary:'الراتب الذي ينزل في البنك',pensionSalary:'راتب التقاعد',serviceYears:'سنوات الخدمة',hasObligations:'هل يوجد التزامات',obligations:'الالتزامات',earlyRepayment:'قيمة السداد المبكر',salaryBank:'بنك الراتب',housingSupport:'الدعم السكني',prices:'الأسعار',paymentMethods:'طرق الدفع',yearly:'سنة كاملة',schoolYear:'سنة دراسية',summer:'صيفية',monthly:'شهري',weekly:'أسبوعي',daily:'يومي'};
  function normalize(value){
    if(value==null)return value;
    if(typeof value.toDate==='function')return {__type:'timestamp',iso:value.toDate().toISOString(),seconds:value.seconds,nanoseconds:value.nanoseconds};
    if(Array.isArray(value))return value.map(normalize);
    if(typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,normalize(v)]));
    return value;
  }
  function flatten(value,prefix='',out={}){
    for(const [key,v] of Object.entries(value)){
      const path=prefix?prefix+'.'+key:key;
      if(v&&typeof v==='object'&&!Array.isArray(v)&&v.__type!=='timestamp'&&Object.keys(v).length){flatten(v,path,out);continue;}
      const text=v?.__type==='timestamp'?v.iso:typeof v==='object'&&v!==null?JSON.stringify(v):typeof v==='boolean'?(v?'نعم':'لا'):v??'';
      if(typeof text==='string'&&text.length>30000){for(let i=0;i<text.length;i+=30000)out[path+' [جزء '+(1+i/30000)+']']=text.slice(i,i+30000);}
      else out[path]=text;
    }
    return out;
  }
  function workbook(backup){
    const collections=backup.collections;
    const owners=new Map(collections.owners.map(r=>[r.documentId,r.data])),brokers=new Map(collections.brokers.map(r=>[r.documentId,r.data]));
    const sheets=[{name:'دليل التصدير',rows:[['البند','التفاصيل'],['تاريخ التصدير',backup.exportedAt],['المحتوى','جميع السجلات بما فيها العروض المؤرشفة، دون التأثر بفلاتر اللوحة.'],['الصور','روابط الصور فقط؛ ملفات الصور محفوظة في Drive الشركة.'],['الخصوصية','يحتوي بيانات خاصة بالمكتب.'],['نطاق النسخة','لا يشمل ملفات Drive أو حسابات Firebase Authentication.'],['البيانات الأصلية','ورقة البيانات الأصلية تحتوي JSON مقسمًا إلى أجزاء بالترتيب؛ اجمع عمود النص لاسترجاعه.'],...Object.entries(sections).map(([key,title])=>[title,collections[key].length])]}];
    for(const [name,title] of Object.entries(sections)){
      const category=Object.values(CATEGORIES).find(c=>c.collection===name);
      const fieldLabels={...labels,...Object.fromEntries((category?.fields||[]).map(f=>[f.key,f.label]))};
      const rows=collections[name].map(record=>{
        const row={documentId:record.documentId,...flatten(record.data)};
        if(category){
          const owner=owners.get(String(record.data.ownerNumber)),broker=brokers.get(String(record.data.brokerNumber));
          row.ownerName=owner?.name||'';row.ownerPhone=owner?.phone||'';
          row.brokerName=broker?.name||'';row.brokerPhone=broker?.phone||record.data.brokerPhone||'';
          row.ownerLinkStatus=record.data.ownerNumber?(owner?'مرتبط':'السجل المرتبط غير موجود'):'بدون مالك مرتبط';
          row.brokerLinkStatus=record.data.brokerNumber?(broker?'مرتبط':'السجل المرتبط غير موجود'):'بدون وسيط مرتبط';
        }
        return row;
      });
      const keys=[...new Set(['documentId',...(category?['id','status','ownerNumber','ownerName','ownerPhone','brokerNumber','brokerName','brokerPhone']:[]),...rows.flatMap(r=>Object.keys(r))])];
      sheets.push({name:title,rows:[keys.map(k=>k.split('.').map(p=>fieldLabels[p]||p).join(' / ')),...rows.map(row=>keys.map(k=>row[k]??''))]});
    }
    const json=JSON.stringify(backup),raw=[['الجزء','نص البيانات الأصلية JSON']];
    for(let i=0;i<json.length;i+=30000)raw.push([1+i/30000,json.slice(i,i+30000)]);
    sheets.push({name:'البيانات الأصلية',rows:raw});
    return OfficeXlsx.create(sheets);
  }
  window.exportOfficeData=async function(){
    if(userRole!=='admin'||!window.db)return;
    const button=document.getElementById('exportOfficeDataButton');button.disabled=true;button.textContent='جارٍ تجهيز ملف Excel…';
    try{
      const entries=await Promise.all(Object.keys(sections).map(async name=>{
        const snapshot=await db.collection(name).get();
        return [name,snapshot.docs.map(doc=>({documentId:doc.id,data:normalize(doc.data())})).sort((a,b)=>a.documentId.localeCompare(b.documentId,'en',{numeric:true}))];
      }));
      if(userRole!=='admin')throw new Error('انتهت جلسة المدير. سجل الدخول مجددًا.');
      const backup={schemaVersion:1,exportedAt:new Date().toISOString(),collections:Object.fromEntries(entries)};
      const url=URL.createObjectURL(workbook(backup)),link=document.createElement('a');
      link.href=url;link.download='office-data-'+backup.exportedAt.replace(/[:.]/g,'-')+'.xlsx';
      document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
    }catch(error){alert('لم يتم تصدير نسخة مكتملة. تعذر التصدير: '+error.message);}
    finally{button.disabled=false;button.textContent='تصدير جميع البيانات Excel';}
  };
})();
