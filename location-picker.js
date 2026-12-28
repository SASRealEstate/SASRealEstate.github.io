(() => {
  'use strict';
  let selected=null, map=null, marker=null, dialog=null, input=null, pending=null, opener=null;
  let referenceLayer=null, referenceVersion=0;
  const redPin=()=>L.divIcon({className:'listing-new-pin',iconSize:[30,42],iconAnchor:[15,42],
    html:'<svg width="30" height="42" viewBox="0 0 30 42" aria-hidden="true"><path d="M15 1C7 1 1 7 1 15c0 10 14 26 14 26s14-16 14-26C29 7 23 1 15 1Z" fill="#d93025" stroke="#9d211a" stroke-width="1.5"/><circle cx="15" cy="15" r="5.5" fill="white"/></svg>'});
  async function loadReferences(){
    const version=++referenceVersion;
    if(!referenceLayer)referenceLayer=L.layerGroup().addTo(map);
    referenceLayer.clearLayers();
    const collection=typeof currentCategory==='undefined'?'listings':currentCategory==='rent'?'listings':currentCategory;
    const editing=typeof editingDocId==='undefined'?null:editingDocId;
    try{
      if(!window.db)return;
      const snapshot=await window.db.collection(collection).get();
      if(version!==referenceVersion||!dialog?.open)return;
      snapshot.docs.forEach(doc=>{
        const d=doc.data();
        if(doc.id===editing||d.status==='مؤرشف'||(d.status&&d.status!=='نشط'))return;
        if(typeof d.lat!=='number'||typeof d.lng!=='number'||!valid(d.lat,d.lng))return;
        const label=document.createElement('span');label.textContent='عرض '+String(d.id||doc.id);
        L.circleMarker([d.lat,d.lng],{radius:7,color:'#fff',weight:2,fillColor:'#2563eb',fillOpacity:.9,bubblingMouseEvents:false})
          .bindTooltip(label,{permanent:true,direction:'top',offset:[0,-5]}).addTo(referenceLayer);
      });
    }catch(_){ /* Selecting a new point remains available if references cannot load. */ }
  }
  const valid=(lat,lng)=>Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;
  const link=(lat,lng)=>'https://maps.google.com/?q='+lat.toFixed(7)+','+lng.toFixed(7);
  function parse(url){
    try {
      const u=new URL(url);
      if(u.protocol!=='https:'||u.hostname!=='maps.google.com'||u.pathname!=='/')return null;
      const pair=u.searchParams.get('q');
      if(!pair||!/^[-+]?\d+(?:\.\d+)?,[-+]?\d+(?:\.\d+)?$/.test(pair))return null;
      const [lat,lng]=pair.split(',').map(Number);
      return valid(lat,lng)?{lat,lng,url}:null;
    }catch(_){return null;}
  }
  function clear(){selected=null;pending=null;if(dialog?.open)dialog.close();}
  function restore(data){
    clear();
    const parsed=parse(data.location||'');
    if(parsed)selected=parsed;
  }
  function coordinatesFor(url){
    if(selected&&selected.url===url)return {lat:selected.lat,lng:selected.lng};
    const parsed=parse(url);
    return parsed?{lat:parsed.lat,lng:parsed.lng}:null;
  }
  function attach(){
    input=document.getElementById('f_location');
    if(!input||document.getElementById('pickListingLocation'))return;
    opener=document.createElement('button');opener.type='button';opener.id='pickListingLocation';opener.className='location-pick-button';opener.textContent='📍 حدد الموقع على الخريطة';
    input.parentElement.append(opener);
    input.addEventListener('input',()=>{if(selected&&input.value.trim()!==selected.url)selected=null;});
    opener.addEventListener('click',open);
  }
  function create(){
    dialog=document.createElement('dialog');dialog.className='location-picker-dialog';
    dialog.innerHTML='<div class="location-picker-content"><h2>تحديد موقع العقار</h2><p>اضغط على الخريطة لتحديد الموقع أو اسحب الدبوس لتعديله.</p><div class="location-picker-map"></div><p class="location-picker-status" role="status"></p><div class="location-picker-actions"><button type="button" data-action="geo">استخدم موقعي الحالي</button><button type="button" data-action="confirm">تأكيد الموقع</button><button type="button" data-action="cancel">إلغاء</button></div></div>';
    document.body.append(dialog);
    dialog.querySelector('[data-action="cancel"]').onclick=()=>dialog.close();
    dialog.querySelector('[data-action="confirm"]').onclick=()=>{
      if(!pending)return;
      if(!input||!input.isConnected){dialog.close();return;}
      selected={...pending,url:link(pending.lat,pending.lng)};
      input.value=selected.url;
      // Notify existing address controls, while retaining the selected coordinates.
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
      dialog.close();
    };
    dialog.querySelector('[data-action="geo"]').onclick=()=>{
      const status=dialog.querySelector('.location-picker-status');
      if(!navigator.geolocation){status.textContent='تحديد الموقع غير متاح في المتصفح.';return;}
      status.textContent='جارٍ تحديد موقعك…';
      navigator.geolocation.getCurrentPosition(pos=>{
        if(!dialog.open)return;
        const {latitude:lat,longitude:lng}=pos.coords;
        if(valid(lat,lng)){map.setView([lat,lng],16);place(lat,lng);}
      },()=>{status.textContent='تعذر تحديد موقعك. يمكنك اختيار الموقع على الخريطة.';},{timeout:12000});
    };
    dialog.addEventListener('close',()=>{referenceVersion++;pending=null;opener?.focus();});
  }
  function place(lat,lng){
    if(!valid(lat,lng))return;
    pending={lat,lng};
    if(marker)marker.setLatLng([lat,lng]);
    else {
      marker=L.marker([lat,lng],{draggable:true,icon:redPin(),zIndexOffset:1000}).addTo(map);
      marker.on('dragend',()=>{const p=marker.getLatLng();place(p.lat,p.lng);});
    }
    dialog.querySelector('.location-picker-status').textContent='تم تحديد الموقع. اضغط تأكيد الموقع لاعتماد الدبوس.';
    dialog.querySelector('[data-action="confirm"]').disabled=false;
  }
  function open(){
    if(typeof L==='undefined'){alert('تعذر تحميل الخريطة. تحقق من اتصال الإنترنت أو استخدم رابط الموقع.');return;}
    if(!dialog)create();
    pending=null;
    dialog.querySelector('[data-action="confirm"]').disabled=true;
    dialog.querySelector('.location-picker-status').textContent='اختر نقطة على الخريطة.';
    dialog.showModal();
    const existing=coordinatesFor(input.value.trim());
    const settings={mapLat:18.275406366370408,mapLng:42.59176906998552,mapZoom:13};
    const center=existing||{lat:settings.mapLat??24.7136,lng:settings.mapLng??46.6753};
    if(!map){
      map=L.map(dialog.querySelector('.location-picker-map')).setView([center.lat,center.lng],existing?16:(settings.mapZoom||11));
      const street=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
      const satellite=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{
        maxZoom:19, attribution:'Imagery &copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics, and the GIS User Community'
      });
      L.control.layers({'خريطة عادية':street,'صور الأقمار الصناعية':satellite},null,{position:'topright',collapsed:false}).addTo(map);
      map.on('click',e=>place(e.latlng.lat,e.latlng.lng));
    } else {map.setView([center.lat,center.lng],existing?16:(settings.mapZoom||11));}
    if(marker){map.removeLayer(marker);marker=null;}
    if(existing)place(existing.lat,existing.lng);
    loadReferences();
    requestAnimationFrame(()=>map.invalidateSize());
  }
  window.ListingLocationPicker={attach,clear,restore,coordinatesFor};
})();
