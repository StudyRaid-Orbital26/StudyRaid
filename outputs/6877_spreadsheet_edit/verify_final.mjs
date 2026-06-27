import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const finalPath = "C:/Users/ASUS/Documents/Orbital/outputs/6877_spreadsheet_edit/final/6877_updated_project_log.xlsx";
const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(finalPath));

console.log((await workbook.inspect({
  kind: "table",
  range: "Project Log!A1:D28",
  include: "values,formulas",
  tableMaxRows: 32,
  tableMaxCols: 6,
  maxChars: 12000,
})).ndjson);

console.log((await workbook.inspect({
  kind: "formula",
  sheetId: "Project Log",
  range: "C28:D28",
  maxChars: 1000,
})).ndjson);

console.log((await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 300 },
  summary: "exported workbook formula error scan",
})).ndjson);
