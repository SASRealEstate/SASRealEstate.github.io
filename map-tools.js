/* Shared Leaflet controls. Location is requested only after a deliberate button press. */
window.SASMapTools = (function(){
  const words = {
    office:{ar:"موقع المكتب",en:"Office location"},
    locate:{ar:"موقعي",en:"My location"},
    locating:{ar:"جارٍ تحديد موقعك…",en:"Finding your location…"},
    found:{ar:"تم تحديد موقعك التقريبي.",en:"Your approximate location is shown."},
    denied:{ar:"لم يُسمح بالموقع. يمكنك تفعيله من إعدادات الموقع في المتصفح.",en:"Location permission denied. Enable it in your browser site settings."},
    unavailable:{ar:"تعذر تحديد موقعك. حاول مرة أخرى.",en:"Your location is unavailable. Please try again."},
    timeout:{ar:"انتهت مهلة تحديد الموقع. حاول مرة أخرى.",en:"Location timed out. Please try again."},
    unsupported:{ar:"تحديد الموقع غير متاح في هذا المتصفح.",en:"Location is unavailable in this browser."}
  };
  const text = key => words[key][document.documentElement.lang === "en" ? "en" : "ar"];
  function addOfficeMarker(map){
    const icon = L.divIcon({
      className:"sas-office-marker", iconSize:[44,56], iconAnchor:[22,55], popupAnchor:[0,-48],
      html:'<svg width="44" height="56" viewBox="0 0 44 56" aria-hidden="true"><path d="M22 54S2 34 2 22a20 20 0 1 1 40 0c0 12-20 32-20 32Z" fill="#c62828" stroke="white" stroke-width="2"/><path d="M13 12h18v24H13z" fill="white"/><path d="M17 16h3v3h-3zm7 0h3v3h-3zm-7 6h3v3h-3zm7 0h3v3h-3zm-7 6h3v3h-3zm7 0h3v3h-3zm-5 4h6v4h-6z" fill="#c62828"/></svg>'
    });
    return L.marker([18.275406366370408,42.59176906998552], {
      icon, title:text("office"), alt:text("office"), zIndexOffset:1000
    }).addTo(map);
  }
  function addMyLocation(map){
    let pending = false, point = null, accuracy = null, state = "";
    const control = L.control({position:"topleft"});
    let button, status;
    function refresh(){
      if (!button) return;
      button.textContent = text(pending ? "locating" : "locate");
      button.setAttribute("aria-label", text("locate"));
      button.setAttribute("aria-busy", String(pending));
      status.textContent = state ? text(state) : "";
      if (point) point.setPopupContent(text("found"));
    }
    function finish(key){ pending = false; button.disabled = false; state = key; refresh(); }
    control.onAdd = function(){
      const wrap = L.DomUtil.create("div","sas-location-control");
      button = document.createElement("button"); button.type = "button";
      button.className = "sas-location-button";
      status = document.createElement("div"); status.className = "sas-location-status";
      status.setAttribute("role","status"); status.setAttribute("aria-live","polite");
      wrap.append(button,status);
      L.DomEvent.disableClickPropagation(wrap);
      L.DomEvent.disableScrollPropagation(wrap);
      button.addEventListener("click", () => {
        if (pending) return;
        if (!navigator.geolocation || !window.isSecureContext) return finish("unsupported");
        pending = true; button.disabled = true; state = "locating"; refresh();
        try {
          navigator.geolocation.getCurrentPosition(position => {
            const {latitude:lat, longitude:lng, accuracy:radius} = position.coords;
            if (![lat,lng,radius].every(Number.isFinite) || Math.abs(lat)>90 || Math.abs(lng)>180 || radius<0) return finish("unavailable");
            const coords = [lat,lng];
            if (point){ point.setLatLng(coords); accuracy.setLatLng(coords).setRadius(radius); }
            else {
              accuracy = L.circle(coords,{radius,color:"#1976d2",weight:1,fillOpacity:.1,interactive:false}).addTo(map);
              point = L.circleMarker(coords,{radius:8,color:"#fff",weight:3,fillColor:"#1976d2",fillOpacity:1})
                .addTo(map).bindPopup(text("found"));
            }
            map.setView(coords,Math.max(map.getZoom(),14));
            finish("found");
          }, error => finish(error.code === 1 ? "denied" : error.code === 3 ? "timeout" : "unavailable"),
          {enableHighAccuracy:false,timeout:12000,maximumAge:30000});
        } catch (error) { finish("unavailable"); }
      });
      refresh(); return wrap;
    };
    control.addTo(map);
    control.refresh = refresh;
    return control;
  }
  return {addOfficeMarker,addMyLocation};
})();
