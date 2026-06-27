import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const input = await FileBlob.load("C:/Users/ASUS/Downloads/6877.xlsx");
const workbook = await SpreadsheetFile.importXlsx(input);
const sheet = workbook.worksheets.getItem("Project Log");

console.log((await workbook.inspect({
  kind: "computedStyle",
  sheetId: "Project Log",
  range: "A1:D25",
  maxChars: 12000,
})).ndjson);

console.log((await workbook.inspect({
  kind: "formula",
  sheetId: "Project Log",
  range: "A1:D30",
  maxChars: 3000,
})).ndjson);

console.log("tables", sheet.tables.items.map((table) => ({
  name: table.name,
  style: table.style,
  showHeaders: table.showHeaders,
  showTotals: table.showTotals,
})));
