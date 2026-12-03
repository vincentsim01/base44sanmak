// Generates a multi-sheet Excel 2003 XML (.xls) file that opens natively in Excel/Google Sheets.
// No external dependencies required.

function escapeXml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cellType(value) {
  if (typeof value === "number" && isFinite(value)) return "Number";
  if (typeof value === "boolean") return "Boolean";
  return "String";
}

function buildSheet(name, rows) {
  if (!rows || rows.length === 0) {
    return `  <Worksheet ss:Name="${escapeXml(name)}">\r\n   <Table/>\r\n  </Worksheet>`;
  }
  const headers = Object.keys(rows[0]);
  const headerRow =
    "   <Row>\r\n" +
    headers
      .map(
        (h) =>
          `    <Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`
      )
      .join("\r\n") +
    "\r\n   </Row>";

  const dataRows = rows
    .map(
      (row) =>
        "   <Row>\r\n" +
        headers
          .map((h) => {
            const v = row[h];
            if (v === null || v === undefined || v === "") {
              return "    <Cell><Data ss:Type=\"String\"></Data></Cell>";
            }
            return `    <Cell><Data ss:Type="${cellType(v)}">${escapeXml(v)}</Data></Cell>`;
          })
          .join("\r\n") +
        "\r\n   </Row>"
    )
    .join("\r\n");

  return `  <Worksheet ss:Name="${escapeXml(name)}">\r\n   <Table>\r\n${headerRow}\r\n${dataRows}\r\n   </Table>\r\n  </Worksheet>`;
}

export function exportToExcel(sheets, fileName = "inventory-export.xls") {
  const header =
    '<?xml version="1.0"?>\r\n' +
    '<?mso-application progid="Excel.Sheet"?>\r\n' +
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\r\n' +
    ' xmlns:o="urn:schemas-microsoft-com:office:office"\r\n' +
    ' xmlns:x="urn:schemas-microsoft-com:office:excel"\r\n' +
    ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"\r\n' +
    ' xmlns:html="http://www.w3.org/TR/REC-html40">\r\n';

  const body = sheets
    .map((s) => buildSheet(s.name, s.rows))
    .join("\r\n");

  const xml = header + body + "\r\n</Workbook>";

  const blob = new Blob([xml], { type: "application/vnd.ms-excel" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}