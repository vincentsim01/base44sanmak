import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { exportToExcel } from "@/lib/excelExport";

export default function ExportButton({ label, rows, sheetName, fileName, disabled }) {
  const [exporting, setExporting] = useState(false);

  const handleExport = () => {
    if (!rows || rows.length === 0) return;
    setExporting(true);
    try {
      exportToExcel([{ name: sheetName, rows }], fileName);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button
      onClick={handleExport}
      disabled={exporting || disabled || !rows || rows.length === 0}
      variant="outline"
      className="bg-white"
    >
      {exporting ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          Exporting...
        </>
      ) : (
        <>
          <Download className="w-4 h-4" />
          {label}
        </>
      )}
    </Button>
  );
}