const rentPropertyTypeField = CATEGORIES.rent.fields.find(field => field.key === "type");
if (rentPropertyTypeField){
  rentPropertyTypeField.options = Array.from(new Set([...rentPropertyTypeField.options, ...Object.keys(COMMERCIAL_RENT_TYPES)]));
}
