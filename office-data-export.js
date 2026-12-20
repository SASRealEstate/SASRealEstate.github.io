(() => {
  const sections = {
    listings: 'عروض الإيجار', buildings: 'عروض العقارات', lands: 'عروض الأراضي',
    owners: 'الملاك', brokers: 'الوسطاء', propertyRequests: 'طلبات العقار',
    customers: 'العملاء', bankReps: 'ممثلو البنوك', counters: 'عدادات الترقيم', admins: 'صلاحيات المديرين'
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function normalize(value) {
    if (value == null) return value;
    if (typeof value.toDate === 'function') return {__type: 'timestamp', iso: value.toDate().toISOString(), seconds: value.seconds, nanoseconds: value.nanoseconds};
    if (Array.isArray(value)) return value.map(normalize);
    if (typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v]) => [k, normalize(v)]));
    return value;
  }
  function details(data, labels = {}) {
    return '<dl>' + Object.entries(data).map(([key, value]) => '<dt>' + escape(labels[key] || key) + '</dt><dd><pre>' + escape(typeof value === 'object' ? JSON.stringify(value, null, 2) : value) + '</pre></dd>').join('') + '</dl>';
  }
  function report(backup) {
    const collections = backup.collections;
    const owners = new Map(collections.owners.map(r => [r.documentId, r.data]));
    const brokers = new Map(collections.brokers.map(r => [r.documentId, r.data]));
    const body = Object.entries(sections).map(([name, title]) => {
      const category = Object.values(CATEGORIES).find(c => c.collection === name);
      const labels = Object.fromEntries((category?.fields || []).map(f => [f.key, f.label]));
      const rows = collections[name].map(record => {
        const data = record.data;
        let linked = '';
        if (category) {
          for (const [key, title, index] of [['ownerNumber','بيانات المالك',owners],['brokerNumber','بيانات الوسيط',brokers]]) {
            if (data[key] == null || data[key] === '') continue;
            const linkedData = index.get(String(data[key]));
            linked += '<aside><h4>' + title + ' #' + escape(data[key]) + '</h4>' + (linkedData ? details(linkedData, {name:'الاسم',phone:'رقم الجوال',notes:'الملاحظات',brokerName:'اسم الوسيط',brokerPhone:'جوال الوسيط'}) : '<p>السجل المرتبط غير موجود في قاعدة البيانات.</p>') + '</aside>';
          }
        }
        return '<article><h3>#' + escape(record.documentId) + '</h3>' + details(data, labels) + linked + '</article>';
      }).join('');
      return '<section><h2>' + title + ' (' + collections[name].length + ')</h2>' + (rows || '<p>لا توجد سجلات.</p>') + '</section>';
    }).join('');
    const json = JSON.stringify(backup).replace(/</g, '\\u003c');
    return '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>نسخة بيانات المكتب</title><style>body{font:16px Arial;max-width:1100px;margin:24px auto;padding:16px;background:#f5f5f1;color:#222}article{background:white;border:1px solid #ddd;padding:18px;margin:14px 0;break-inside:avoid}h2{border-bottom:2px solid #686d47;padding-bottom:10px}dl{display:grid;grid-template-columns:minmax(100px,180px) minmax(0,1fr);gap:8px}dt{font-weight:bold}dd{margin:0;overflow-wrap:anywhere}pre{font:inherit;white-space:pre-wrap;margin:0;unicode-bidi:plaintext}aside{background:#f0f2e9;padding:12px;margin-top:12px}button{padding:12px;cursor:pointer}@media print{button{display:none}}</style><h1>نسخة بيانات المكتب</h1><p>تاريخ التصدير: ' + escape(backup.exportedAt) + '</p><p>يشمل جميع السجلات، بما فيها العروض المؤرشفة. الصور مرفقة كروابط فقط. هذه النسخة تحتوي بيانات خاصة؛ تُحفظ لدى المكتب.</p><p>التصدير للقراءة والحفظ، وليس استعادة تلقائية للموقع. لا يتضمن حسابات Firebase Authentication أو ملفات Drive.</p><button id="downloadJson">تنزيل البيانات الأصلية JSON</button>' + body + '<script type="application/json" id="backup">' + json + '</script><script>document.getElementById("downloadJson").onclick=function(){var blob=new Blob([document.getElementById("backup").textContent],{type:"application/json;charset=utf-8"});var url=URL.createObjectURL(blob);var a=document.createElement("a");a.href=url;a.download="office-data.json";a.click();setTimeout(function(){URL.revokeObjectURL(url)},10000)};</script></html>';
  }
  window.exportOfficeData = async function() {
    if (userRole !== 'admin' || !window.db) return;
    const button = document.getElementById('exportOfficeDataButton');
    button.disabled = true;
    button.textContent = 'جارٍ تجهيز نسخة البيانات…';
    try {
      const entries = await Promise.all(Object.keys(sections).map(async name => {
        const snapshot = await db.collection(name).get();
        return [name, snapshot.docs.map(doc => ({documentId:doc.id, data:normalize(doc.data())})).sort((a,b) => a.documentId.localeCompare(b.documentId, 'en', {numeric:true}))];
      }));
      if (userRole !== 'admin') throw new Error('انتهت جلسة المدير. سجل الدخول مجددًا.');
      const backup = {schemaVersion:1, exportedAt:new Date().toISOString(), collections:Object.fromEntries(entries)};
      const url = URL.createObjectURL(new Blob([report(backup)], {type:'text/html;charset=utf-8'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'office-data-' + backup.exportedAt.replace(/[:.]/g,'-') + '.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (error) {
      alert('لم يتم تصدير نسخة مكتملة. تعذر قراءة البيانات: ' + error.message);
    } finally {
      button.disabled = false;
      button.textContent = 'تصدير جميع البيانات';
    }
  };
})();
