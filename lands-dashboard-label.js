if (typeof CATEGORIES !== "undefined") {
  CATEGORIES.lands.label = "الأراضي";
  CATEGORIES.buildings.label = "العقارات";
  for (const category of [CATEGORIES.buildings, CATEGORIES.lands]) {
    const fields = category.fields;
    const offer = fields.find(f => f.key === "offerType");
    if (offer) offer.options = ["بيع","إيجار","بيع وإيجار"];
    else fields.splice(fields.findIndex(f => f.key === "type") + 1, 0, {key:"offerType", label:"نوع العرض", type:"select", options:["بيع","إيجار","بيع وإيجار"]});
    const index = fields.findIndex(f => f.key === "asking");
    for (let i = fields.length - 1; i >= 0; i--){
      if (["asking","price","rentAsking","rentPrice"].includes(fields[i].key)) fields.splice(i, 1);
    }
    fields.splice(index, 0,
      {key:"asking",label:"سوم البيع",type:"text"},
      {key:"price",label:"سعر البيع",type:"number"},
      {key:"rentAsking",label:"سوم الإيجار",type:"text"},
      {key:"rentPrice",label:"سعر الإيجار",type:"number"});
    const originalCopy = category.copyText;
    category.copyText = (id, d) => [originalCopy(id, {...d, asking:"", price:"", rentPrice:""}), propertyPriceText(d)].filter(Boolean).join("\n");
  }
  const originalEditListing = editListing;
  editListing = function(docId, data){
    if (["buildings","lands"].includes(currentCategory)) data = {...data, ...propertyPrices(data)};
    return originalEditListing(docId, data);
  };
}
