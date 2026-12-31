const buildingPropertyTypeField = CATEGORIES.buildings.fields.find(field => field.key === "type");
if (buildingPropertyTypeField){
  buildingPropertyTypeField.options = Array.from(new Set([...buildingPropertyTypeField.options, ...Object.keys(COMMERCIAL_RENT_TYPES)]));
}
