import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, Loader2 } from "lucide-react";
import { db } from "@/api/neonClient";
import { useToast } from "@/components/ui/use-toast";
import { queryClientInstance } from "@/lib/query-client";

export default function ImportButton({ label, entityName, schema, mapRow, queryKey }) {
  const [importing, setImporting] = useState(false);
  const inputRef = useRef(null);
  const { toast } = useToast();

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      let rows;
      const content = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(content);
        rows = Array.isArray(parsed) ? parsed : [parsed];
      } else if (file.name.toLowerCase().endsWith('.csv')) {
        const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
        const parseLine = (line) => { const cells=[]; let cell='', quoted=false; for(let i=0;i<line.length;i++){const ch=line[i]; if(ch==='"' && line[i+1]==='"' && quoted){cell+='"';i++;} else if(ch==='"'){quoted=!quoted;} else if(ch===','&&!quoted){cells.push(cell.trim());cell='';} else cell+=ch;} cells.push(cell.trim()); return cells; };
        const headers = parseLine(lines.shift() || '');
        rows = lines.map(line => Object.fromEntries(parseLine(line).map((value,index)=>[headers[index],value])));
      } else {
        throw new Error('Please export this file as CSV or JSON. Automatic AI extraction and Excel imports were Base44 services and are not enabled in the independent version yet.');
      }
      const records = rows.map(mapRow).filter((r) => r && Object.keys(r).length > 0);

      if (records.length === 0) {
        toast({
          title: "Nothing to import",
          description: "No valid rows were found in the file.",
          variant: "destructive",
        });
        return;
      }

      await db.entities[entityName].bulkCreate(records);
      toast({
        title: "Import complete",
        description: `${records.length} ${entityName.toLowerCase()}(s) imported successfully.`,
      });
      if (queryKey) queryClientInstance.invalidateQueries({ queryKey });
    } catch (err) {
      toast({
        title: "Import failed",
        description: err?.message || String(err),
        variant: "destructive",
      });
    } finally {
      setImporting(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        type="file"
        ref={inputRef}
        onChange={handleFile}
        accept=".csv,.json"
        className="hidden"
      />
      <Button
        onClick={() => inputRef.current?.click()}
        disabled={importing}
        variant="outline"
        className="bg-white"
      >
        {importing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Importing...
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" />
            {label}
          </>
        )}
      </Button>
    </>
  );
}