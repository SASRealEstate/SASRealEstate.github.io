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

function syncPropertyPriceFields(){
  if (!["buildings", "lands"].includes(currentCategory)) return;
  const type = document.getElementById("f_offerType")?.value || "بيع";
  const sale = type !== "إيجار";
  const rent = type !== "بيع";
  for (const [key, visible] of [["asking",sale],["price",sale],["rentAsking",rent],["rentPrice",rent]]){
    const field = document.getElementById("field_" + key);
    if (field) field.style.display = visible ? "" : "none";
  }
}
const renderPropertyPriceForm = renderFormFields;
renderFormFields = function(){
  const result = renderPropertyPriceForm.apply(this, arguments);
  syncPropertyPriceFields();
  return result;
};
const editPropertyPriceForm = editListing;
editListing = function(){
  const result = editPropertyPriceForm.apply(this, arguments);
  syncPropertyPriceFields();
  return result;
};
const resetPropertyPriceForm = resetForm;
resetForm = function(){
  const result = resetPropertyPriceForm.apply(this, arguments);
  syncPropertyPriceFields();
  return result;
};
document.addEventListener("change", event => {
  if (event.target.id === "f_offerType") syncPropertyPriceFields();
});

for (const category of [CATEGORIES.buildings, CATEGORIES.lands]){
  const columns = category.listColumns;
  const salePrice = columns.findIndex(col => col.key === "price");
  if (salePrice >= 0){
    columns[salePrice].label = "سعر البيع";
    if (!columns.some(col => col.key === "rentPrice")){
      columns.splice(salePrice + 1, 0, {key:"rentPrice", label:"سعر الإيجار", suffix:" ريال", defaultValue:"-"});
    }
    columns[salePrice].defaultValue = "-";
  }
}
const renderPropertyPriceTable = renderListingsTable;
renderListingsTable = function(docs){
  if (!["buildings", "lands"].includes(currentCategory)) return renderPropertyPriceTable(docs);
  const displayDocs = docs.map(doc => ({
    id: doc.id,
    data: () => ({...doc.data(), ...propertyPrices(doc.data())})
  }));
  return renderPropertyPriceTable(displayDocs);
};

const editListingWithPriceFields = editListing;
editListing = function(){
  const details = document.getElementById("listingFormDetails");
  if (details) details.open = true;
  return editListingWithPriceFields.apply(this, arguments);
};

const editOwnerWithDetails = editOwner;
editOwner = function(){
  document.getElementById("ownerFormDetails").open = true;
  return editOwnerWithDetails.apply(this, arguments);
};
const editBrokerWithDetails = editBroker;
editBroker = function(){
  document.getElementById("brokerFormDetails").open = true;
  return editBrokerWithDetails.apply(this, arguments);
};

const resetBrokerWithHiddenUid = resetBrokerForm;
resetBrokerForm = function(){
  const result = resetBrokerWithHiddenUid.apply(this, arguments);
  document.getElementById("b_authUid").value = "";
  return result;
};

const editBankRepWithDetails = editBankRep;
editBankRep = function(){
  document.getElementById("bankRepFormDetails").open = true;
  return editBankRepWithDetails.apply(this, arguments);
};
