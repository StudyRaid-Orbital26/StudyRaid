import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const inputPath = "C:/Users/ASUS/Downloads/6877.xlsx";
const outputDir = "C:/Users/ASUS/Documents/Orbital/outputs/6877_spreadsheet_edit/final";
const outputPath = path.join(outputDir, "6877_updated_project_log.xlsx");

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const sheet = workbook.worksheets.getItem("Project Log");

const missingRows = [
  [
    "Analytics Dashboard",
    "Built productivity analytics showing study time, module effort, task completion, weekly trend, focus consistency and interruption insights.",
    5,
    7,
  ],
  [
    "Milestone 2 Video and Demo Preparation",
    "Planned the 5-minute demo flow, prepared demo account/data, recorded app walkthrough and edited the final video.",
    4,
    4,
  ],
  [
    "Milestone 2 Poster / Project Log Update",
    "Updated poster and project log with Milestone 2 features, technical progress, screenshots and clearer contribution breakdown.",
    3,
    3,
  ],
];

// Preserve the original simple four-column project-log structure.
// Row 24 was blank and row 25 was the old total, so we replace that area with
// the three missing tasks, a blank spacer, and a refreshed formula-driven total.
sheet.getRange("A24:D28").clear({ applyTo: "contents" });

sheet.getRange("A18:D23").format.wrapText = true;
sheet.getRange("A24:D26").copyFrom(sheet.getRange("A18:D20"), "formats");
sheet.getRange("A24:D26").values = missingRows;

sheet.getRange("A27:D27").copyFrom(sheet.getRange("A24:D24"), "formats");
sheet.getRange("A27:D27").clear({ applyTo: "contents" });

sheet.getRange("A28:D28").copyFrom(sheet.getRange("A25:D25"), "formats");
sheet.getRange("A28:B28").values = [["Total", null]];
sheet.getRange("C28:D28").formulas = [["=SUM(C3:C26)", "=SUM(D3:D26)"]];

sheet.getRange("C3:D28").format.numberFormat = "#,##0";
sheet.getRange("A1:D28").format.wrapText = true;
sheet.getRange("A1:D1").format.font = { bold: true };
sheet.getRange("A2:D2").format.font = { bold: true };
sheet.getRange("A15:D15").format.font = { bold: true };
sheet.getRange("A16:D26").format.font = { bold: false };
sheet.getRange("A28:D28").format.font = { bold: true };
sheet.getRange("B17").values = [[
  "Added the focus timer with the ability to store completed sessions and basic AppState distraction detection.",
]];

// Match the established visible widths, then repair the lower rows that were
// previously clipped after Milestone 2 rows were added.
sheet.getRange("A:A").format.columnWidthPx = 190;
sheet.getRange("B:B").format.columnWidthPx = 545;
sheet.getRange("C:D").format.columnWidthPx = 112;
sheet.getRange("A16:D26").format.rowHeightPx = 62;
sheet.getRange("A28:D28").format.rowHeightPx = 30;

const tableCheck = await workbook.inspect({
  kind: "table",
  range: "Project Log!A1:D28",
  include: "values,formulas",
  tableMaxRows: 32,
  tableMaxCols: 6,
  maxChars: 12000,
});
console.log(tableCheck.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 300 },
  summary: "final formula error scan",
});
console.log(errors.ndjson);

await fs.mkdir(outputDir, { recursive: true });

const preview = await workbook.render({
  sheetName: "Project Log",
  autoCrop: "all",
  scale: 1,
  format: "png",
});
await fs.writeFile(path.join(outputDir, "Project Log final.png"), new Uint8Array(await preview.arrayBuffer()));

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);

console.log(JSON.stringify({ outputPath }, null, 2));
