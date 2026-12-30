function propertyPrices(item){
  const rentOnly = item.offerType === "إيجار";
  return {
    asking: rentOnly ? "" : (item.asking || ""),
    price: rentOnly ? "" : (item.price || ""),
    rentAsking: item.rentAsking || (rentOnly ? item.asking : "") || "",
    rentPrice: item.rentPrice || (rentOnly ? item.price : "") || ""
  };
}
function propertyPriceLines(item){
  const p = propertyPrices(item);
  return [["سوم البيع",p.asking],["سعر البيع",p.price],["سوم الإيجار",p.rentAsking],["سعر الإيجار",p.rentPrice]];
}
function propertyPriceText(item){
  return propertyPriceLines(item).filter(([,value]) => value !== "").map(([label,value]) => `${label}: ${value} ريال`).join("\n");
}
function propertyPriceHTML(item){
  const lines = propertyPriceLines(item).filter(([,value]) => value !== "");
  return lines.length ? lines.map(([label,value]) => `<div class="asking-line">${label}: <strong>${escapeHtml(value)} ريال</strong></div>`).join("") : "";
}
