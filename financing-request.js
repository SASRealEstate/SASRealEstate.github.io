const FINANCING_BASE_REQUIRED_IDS = [
  "f_idNumber", "f_dobHijriDay", "f_dobHijriMonth", "f_dobHijriYear",
  "f_employerType", "f_appointmentHijriDay", "f_appointmentHijriMonth", "f_appointmentHijriYear",
  "f_employmentStatus", "f_netSalary", "f_serviceYears", "f_hasObligations",
  "f_salaryBank", "f_housingSupport"
];

function showFinancingQuestionnaire(){
  document.getElementById("r_paymentMethod").value = "بنك";
  document.getElementById("financingQuestionnaire").style.display = "block";
  FINANCING_BASE_REQUIRED_IDS.forEach(id => { document.getElementById(id).required = true; });
}
showFinancingQuestionnaire();


/* ============ استبيان التمويل - هجري/ميلادي ============ */

const HIJRI_MONTHS = ["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];

function hijriToGregorian(hy, hm, hd){
  const jdn = Math.floor((11 * hy + 3) / 30) + 354 * hy + 30 * hm - Math.floor((hm - 1) / 2) + hd + 1948440 - 385;
  let l = jdn + 68569;
  const n = Math.floor((4 * l) / 146097);
  l = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l + 1)) / 1461001);
  l = l - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l) / 2447);
  const day = l - Math.floor((2447 * j) / 80);
  l = Math.floor(j / 11);
  const month = j + 2 - 12 * l;
  const year = 100 * (n - 49) + i + l;
  return new Date(year, month - 1, day, 12);
}

function calculateAge(dobDate){
  const today = new Date();
  let age = today.getFullYear() - dobDate.getFullYear();
  const m = today.getMonth() - dobDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) age--;
  return age;
}

function getComputedDob(){
  const d = parseInt(document.getElementById("f_dobHijriDay").value);
  const m = parseInt(document.getElementById("f_dobHijriMonth").value);
  const y = parseInt(document.getElementById("f_dobHijriYear").value);
  if (d && m && y){
    const dobDate = hijriToGregorian(y, m, d);
    return !isNaN(dobDate.getTime()) ? dobDate : null;
  }
  return null;
}

function getDobHijriString(){
  const d = document.getElementById("f_dobHijriDay").value;
  const m = document.getElementById("f_dobHijriMonth").value;
  const y = document.getElementById("f_dobHijriYear").value;
  return (d && m && y) ? `${d}-${m}-${y}هـ` : "";
}

function updateAgeDisplay(){
  const display = document.getElementById("f_ageDisplay");
  const dobDate = getComputedDob();
  if (dobDate){
    const age = calculateAge(dobDate);
    const gregorianStr = dobDate.toISOString().slice(0,10);
    display.textContent = `العمر: ${age} سنة (بالميلادي: ${gregorianStr})`;
  } else {
    display.textContent = "";
  }
}

function populateHijriDaySelect(daySelect){
  for (let d = 1; d <= 30; d++){
    const opt = document.createElement("option");
    opt.value = d; opt.textContent = d;
    daySelect.appendChild(opt);
  }
}
function populateHijriMonthSelect(monthSelect){
  HIJRI_MONTHS.forEach((name, idx) => {
    const opt = document.createElement("option");
    opt.value = idx + 1; opt.textContent = (idx + 1) + " - " + name;
    monthSelect.appendChild(opt);
  });
}
function populateHijriYearSelect(yearSelect){
  const currentHijriYear = 1447;
  for (let y = currentHijriYear; y >= currentHijriYear - 90; y--){
    const opt = document.createElement("option");
    opt.value = y; opt.textContent = y;
    yearSelect.appendChild(opt);
  }
}

function populateHijriSelects(){
  populateHijriDaySelect(document.getElementById("f_dobHijriDay"));
  populateHijriMonthSelect(document.getElementById("f_dobHijriMonth"));
  populateHijriYearSelect(document.getElementById("f_dobHijriYear"));

  populateHijriDaySelect(document.getElementById("f_appointmentHijriDay"));
  populateHijriMonthSelect(document.getElementById("f_appointmentHijriMonth"));
  populateHijriYearSelect(document.getElementById("f_appointmentHijriYear"));
}
populateHijriSelects();

function getAppointmentHijriString(){
  const d = document.getElementById("f_appointmentHijriDay").value;
  const m = document.getElementById("f_appointmentHijriMonth").value;
  const y = document.getElementById("f_appointmentHijriYear").value;
  return (d && m && y) ? `${d}-${m}-${y}هـ` : "";
}

document.getElementById("f_dobHijriDay").addEventListener("change", updateAgeDisplay);
document.getElementById("f_dobHijriMonth").addEventListener("change", updateAgeDisplay);
document.getElementById("f_dobHijriYear").addEventListener("change", updateAgeDisplay);

document.getElementById("f_employerType").addEventListener("change", function(){
  const isGov = this.value === "حكومي";
  document.getElementById("f_govTypeField").style.display = isGov ? "flex" : "none";
  document.getElementById("f_govType").required = isGov;
  if (!isGov){
    document.getElementById("f_govType").value = "";
    document.getElementById("f_govType").dispatchEvent(new Event("change"));
  }
});

document.getElementById("f_govType").addEventListener("change", function(){
  const isMilitary = this.value === "عسكري";
  document.getElementById("f_rankField").style.display = isMilitary ? "flex" : "none";
  document.getElementById("f_defenseEzazField").style.display = isMilitary ? "flex" : "none";
  document.getElementById("f_rank").required = isMilitary;
  document.getElementById("f_defenseEzaz").required = isMilitary;
  if (!isMilitary){
    document.getElementById("f_rank").value = "";
    document.getElementById("f_defenseEzaz").value = "";
  }
});

document.getElementById("f_employmentStatus").addEventListener("change", function(){
  const isActive = this.value === "على رأس العمل";
  const isRetired = this.value === "متقاعد";
  document.getElementById("f_activeSalaryFields").style.display = isActive ? "grid" : "none";
  document.getElementById("f_pensionSalaryField").style.display = isRetired ? "flex" : "none";
  document.getElementById("f_basicSalary").required = isActive;
  document.getElementById("f_allowances").required = isActive;
  document.getElementById("f_pensionSalary").required = isRetired;
  if (!isActive){ document.getElementById("f_basicSalary").value = ""; document.getElementById("f_allowances").value = ""; }
  if (!isRetired) document.getElementById("f_pensionSalary").value = "";
  updateSalarySum();
});

function updateSalarySum(){
  const sumDisplay = document.getElementById("f_salarySumDisplay");
  const basic = parseFloat(document.getElementById("f_basicSalary").value);
  const allowances = parseFloat(document.getElementById("f_allowances").value);
  if (!isNaN(basic) || !isNaN(allowances)){
    const total = (isNaN(basic) ? 0 : basic) + (isNaN(allowances) ? 0 : allowances);
    sumDisplay.textContent = `إجمالي الراتب: ${total.toLocaleString("ar")} ريال`;
    sumDisplay.style.display = "block";
  } else {
    sumDisplay.textContent = "";
    sumDisplay.style.display = "none";
  }
}
document.getElementById("f_basicSalary").addEventListener("input", updateSalarySum);
document.getElementById("f_allowances").addEventListener("input", updateSalarySum);

function labeledCell(text, el){
  const cell = document.createElement("div");
  cell.className = "row-cell";
  const label = document.createElement("label");
  label.textContent = text;
  cell.appendChild(label);
  cell.appendChild(el);
  return cell;
}

function createObligationRow(){
  const row = document.createElement("div");
  row.className = "location-row obligation-row";

  const descInput = document.createElement("input");
  descInput.type = "text";
  descInput.className = "obligation-desc";
  descInput.placeholder = "مثال: قرض شخصي";
  descInput.required = true;
  descInput.maxLength = 200;

  const installmentInput = document.createElement("input");
  installmentInput.type = "number";
  installmentInput.min = "0";
  installmentInput.className = "obligation-installment";
  installmentInput.placeholder = "بالريال";
  installmentInput.required = true;

  const monthsInput = document.createElement("input");
  monthsInput.type = "number";
  monthsInput.min = "0";
  monthsInput.className = "obligation-months";
  monthsInput.placeholder = "بالأشهر";
  monthsInput.required = true;

  const earlyRepaymentInput = document.createElement("input");
  earlyRepaymentInput.type = "number";
  earlyRepaymentInput.min = "0";
  earlyRepaymentInput.className = "obligation-earlyRepayment";
  earlyRepaymentInput.placeholder = "بالريال";
  earlyRepaymentInput.required = true;

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "btn-remove-location";
  removeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
  removeBtn.addEventListener("click", () => row.remove());

  row.appendChild(labeledCell("نوع الالتزام", descInput));
  row.appendChild(labeledCell("القسط الشهري", installmentInput));
  row.appendChild(labeledCell("المدة المتبقية", monthsInput));
  row.appendChild(labeledCell("قيمة السداد المبكر", earlyRepaymentInput));
  row.appendChild(removeBtn);
  return row;
}

function addObligationRow(){
  document.getElementById("obligationsContainer").appendChild(createObligationRow());
}

document.getElementById("addObligationBtn").addEventListener("click", addObligationRow);

function resetObligationsContainer(){
  const container = document.getElementById("obligationsContainer");
  container.innerHTML = "";
  container.appendChild(createObligationRow());
}

document.getElementById("f_hasObligations").addEventListener("change", function(){
  const yes = this.value === "نعم";
  document.getElementById("f_obligationsBlock").style.display = yes ? "block" : "none";
  if (yes) resetObligationsContainer();
  else document.getElementById("obligationsContainer").innerHTML = "";
});

const REGIONS_CITIES = {
  "منطقة الرياض": ["الرياض","الدرعية","الخرج","الدوادمي","المجمعة","الزلفي","وادي الدواسر","الأفلاج","القويعية","حوطة بني تميم","عفيف","ضرما","المزاحمية","رماح","ثادق","حريملاء","شقراء","السليل","الحريق","مرات"],
  "منطقة مكة المكرمة": ["مكة المكرمة","جدة","الطائف","رابغ","خليص","الكامل","الجموم","الليث","القنفذة","تربة","رنية","ميسان","أضم","العرضية","بحرة"],
  "منطقة المدينة المنورة": ["المدينة المنورة","ينبع","العلا","بدر","خيبر","المهد","الحناكية","العيص"],
  "المنطقة الشرقية": ["الدمام","الخبر","الظهران","الأحساء","الجبيل","القطيف","الخفجي","حفر الباطن","النعيرية","بقيق","رأس تنورة","العديد"],
  "منطقة عسير": ["أبها","خميس مشيط","بيشة","النماص","محايل عسير","سراة عبيدة","رجال ألمع","تنومة","ظهران الجنوب","أحد رفيدة","بلقرن","تثليث","البرك","المجاردة"],
  "منطقة تبوك": ["تبوك","الوجه","ضباء","تيماء","أملج","حقل"],
  "منطقة القصيم": ["بريدة","عنيزة","الرس","البكيرية","البدائع","رياض الخبراء","عيون الجواء","الأسياح","النبهانية","ضرية","الشماسية","المذنب","عقلة الصقور"],
  "منطقة حائل": ["حائل","بقعاء","الغزالة","الشنان","الشملي","موقق","الحائط"],
  "منطقة الحدود الشمالية": ["عرعر","رفحاء","طريف"],
  "منطقة جازان": ["جازان","صبيا","أبو عريش","صامطة","بيش","الدرب","أحد المسارحة","العارضة","فيفا","الريث","هروب","ضمد","العيدابي","الطوال","الحرث"],
  "منطقة نجران": ["نجران","شرورة","حبونا","بدر الجنوب","يدمة","ثار","خباش"],
  "منطقة الباحة": ["الباحة","بلجرشي","المندق","المخواة","قلوة","العقيق","القرى","غامد الزناد"],
  "منطقة الجوف": ["سكاكا","القريات","دومة الجندل","طبرجل"]
};

function createLocationRow(){
  const row = document.createElement("div");
  row.className = "location-row";

  const regionSelect = document.createElement("select");
  regionSelect.className = "location-region";
  regionSelect.innerHTML = '<option value="">المنطقة</option>' +
    Object.keys(REGIONS_CITIES).map(r => `<option value="${r}">${r}</option>`).join("");

  const citySelect = document.createElement("select");
  citySelect.className = "location-city";
  citySelect.innerHTML = '<option value="">المدينة</option>';

  const neighborhoodInput = document.createElement("input");
  neighborhoodInput.type = "text";
  neighborhoodInput.className = "location-neighborhood";
  neighborhoodInput.maxLength = 200;
  neighborhoodInput.placeholder = "اختياري";

  regionSelect.addEventListener("change", function(){
    const cities = REGIONS_CITIES[this.value] || [];
    citySelect.innerHTML = '<option value="">المدينة</option>' +
      cities.map(c => `<option value="${c}">${c}</option>`).join("");
  });

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "btn-remove-location";
  removeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
  removeBtn.addEventListener("click", () => row.remove());

  row.appendChild(labeledCell("المنطقة", regionSelect));
  row.appendChild(labeledCell("المدينة", citySelect));
  row.appendChild(labeledCell("الحي", neighborhoodInput));
  row.appendChild(removeBtn);
  return row;
}

function addLocationRow(){
  document.getElementById("locationsContainer").appendChild(createLocationRow());
}

document.getElementById("addLocationBtn").addEventListener("click", addLocationRow);

function resetLocationsContainer(){
  const container = document.getElementById("locationsContainer");
  container.innerHTML = "";
  container.appendChild(createLocationRow());
}
resetLocationsContainer();

async function submitPropertyRequest(data){
  const counterRef = db.collection("counters").doc("propertyRequests");
  return db.runTransaction(async tx => {
    const snap = await tx.get(counterRef);
    const next = (snap.exists ? (snap.data().count || 0) : 0) + 1;
    tx.set(counterRef, { count: next }, { merge: true });
    tx.set(db.collection("propertyRequests").doc(String(next)), { ...data, requestNumber: next });
    tx.set(db.collection("customers").doc(data.phoneKey), {
      phone: data.phone,
      lastRequestAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastRequestNumber: next,
      requestCount: firebase.firestore.FieldValue.increment(1)
    }, { merge: true });
    return next;
  });
}

// Bound form input sizes before data is sent. Server rules must enforce their own limits.
document.querySelectorAll('#requestForm input[type="text"], #requestForm input[type="tel"]')
  .forEach(input => { input.maxLength = 200; });
document.getElementById("r_notes").maxLength = 4000;
document.getElementById("r_phone").maxLength = 20;
document.getElementById("f_idNumber").maxLength = 10;

document.getElementById("requestForm").addEventListener("submit", async function(event){
  event.preventDefault();
  if (this.dataset.submitting === "true") return;

  const submitBtn = document.getElementById("submitBtn");
  const statusMsg = document.getElementById("requestStatusMsg");
  statusMsg.className = "request-status-msg";
  statusMsg.textContent = "";

  const phone = document.getElementById("r_phone").value.trim().replace(/[\s()-]/g, "");
  const locations = Array.from(document.querySelectorAll("#locationsContainer .location-row"))
    .map(row => {
      const region = row.querySelector(".location-region").value;
      const city = row.querySelector(".location-city").value;
      const neighborhood = row.querySelector(".location-neighborhood").value.trim();
      const parts = [region, city, neighborhood].filter(Boolean);
      return parts.join(" - ");
    })
    .filter(Boolean);

  const data = {
    name: document.getElementById("r_name").value.trim(),
    phone: phone,
    capacity: document.getElementById("r_capacity").value,
    type: document.getElementById("r_type").value,
    locations: locations,
    area: document.getElementById("r_area").value.trim(),
    budget: document.getElementById("r_budget").value.trim(),
    requestCategory: "تمويل",
    paymentMethod: document.getElementById("r_paymentMethod").value,
    notes: document.getElementById("r_notes").value.trim(),
    status: "جديد",
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  if (data.paymentMethod === "بنك"){
    const dobDate = getComputedDob();
    const employmentStatus = document.getElementById("f_employmentStatus").value;
    const employerType = document.getElementById("f_employerType").value;
    const govType = employerType === "حكومي" ? document.getElementById("f_govType").value : "";
    const isMilitary = govType === "عسكري";
    const hasObligations = document.getElementById("f_hasObligations").value;

    const obligations = Array.from(document.querySelectorAll("#obligationsContainer .location-row"))
      .map(row => ({
        description: row.querySelector(".obligation-desc").value.trim(),
        monthlyInstallment: row.querySelector(".obligation-installment").value.trim(),
        remainingMonths: row.querySelector(".obligation-months").value.trim(),
        earlyRepayment: row.querySelector(".obligation-earlyRepayment").value.trim()
      }))
      .filter(o => o.description || o.monthlyInstallment || o.remainingMonths || o.earlyRepayment);

    data.financing = {
      idNumber: document.getElementById("f_idNumber").value.trim(),
      dobHijri: getDobHijriString(),
      dobGregorian: dobDate ? dobDate.toISOString().slice(0,10) : "",
      age: dobDate ? calculateAge(dobDate) : null,
      employerType: employerType,
      govType: govType,
      rank: isMilitary ? document.getElementById("f_rank").value.trim() : "",
      defenseEzaz: isMilitary ? document.getElementById("f_defenseEzaz").value : "",
      appointmentDateHijri: getAppointmentHijriString(),
      employmentStatus: employmentStatus,
      basicSalary: employmentStatus === "على رأس العمل" ? document.getElementById("f_basicSalary").value.trim() : "",
      allowances: employmentStatus === "على رأس العمل" ? document.getElementById("f_allowances").value.trim() : "",
      pensionSalary: employmentStatus === "متقاعد" ? document.getElementById("f_pensionSalary").value.trim() : "",
      netSalary: document.getElementById("f_netSalary").value.trim(),
      serviceYears: document.getElementById("f_serviceYears").value.trim(),
      hasObligations: hasObligations,
      obligations: hasObligations === "نعم" ? obligations : [],
      salaryBank: document.getElementById("f_salaryBank").value,
      housingSupport: document.getElementById("f_housingSupport").value
    };
  }

  if (!/^(?:\+?966|0)?5[0-9]{8}$/.test(data.phone)){
    statusMsg.textContent = "يرجى إدخال رقم جوال سعودي صحيح.";
    statusMsg.className = "request-status-msg err";
    return;
  }

  const invalidNumber = Array.from(this.querySelectorAll('input[type="number"]'))
    .some(input => !input.disabled && input.getClientRects().length > 0 && input.value !== "" && (!Number.isFinite(Number(input.value)) || Number(input.value) < 0));
  const invalidIdentity = data.financing && !/^[12][0-9]{9}$/.test(data.financing.idNumber);
  if (invalidIdentity || invalidNumber || locations.length > 10 || (data.financing?.obligations?.length || 0) > 20){
    statusMsg.textContent = "يرجى التحقق من الأرقام وعدد المواقع والالتزامات.";
    statusMsg.className = "request-status-msg err";
    return;
  }

  if (!window.db){
    statusMsg.textContent = "تعذر الاتصال بالخادم، يرجى التواصل معنا مباشرة عبر واتساب.";
    statusMsg.className = "request-status-msg err";
    return;
  }

  const phoneKey = data.phone.replace(/\D/g, "");
  data.phoneKey = phoneKey;

  this.dataset.submitting = "true";
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جارٍ الإرسال...';

  try{
    const requestNumber = await submitPropertyRequest(data);

    document.getElementById("requestForm").reset();
    showFinancingQuestionnaire();
    document.getElementById("f_ageDisplay").textContent = "";
    document.getElementById("f_govTypeField").style.display = "none";
    document.getElementById("f_rankField").style.display = "none";
    document.getElementById("f_defenseEzazField").style.display = "none";
    document.getElementById("f_activeSalaryFields").style.display = "none";
    document.getElementById("f_pensionSalaryField").style.display = "none";
    document.getElementById("f_salarySumDisplay").style.display = "none";
    document.getElementById("f_obligationsBlock").style.display = "none";
    document.getElementById("f_govType").required = false;
    document.getElementById("f_rank").required = false;
    document.getElementById("f_defenseEzaz").required = false;
    document.getElementById("f_basicSalary").required = false;
    document.getElementById("f_allowances").required = false;
    document.getElementById("f_pensionSalary").required = false;
    resetLocationsContainer();
    resetObligationsContainer();
    statusMsg.textContent = `✔ تم استلام طلبك بنجاح - رقم الطلب: #${requestNumber}. سنتواصل معك في أقرب وقت ممكن.`;
    statusMsg.className = "request-status-msg ok";
  }catch(e){
    statusMsg.textContent = "حدث خطأ أثناء إرسال الطلب. يرجى المحاولة مرة أخرى أو التواصل معنا مباشرة عبر واتساب.";
    statusMsg.className = "request-status-msg err";
    console.error(e);
  }finally{
    this.dataset.submitting = "false";
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> إرسال الطلب';
  }
});
