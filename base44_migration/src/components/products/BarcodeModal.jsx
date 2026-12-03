import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Printer } from "lucide-react";

export default function BarcodeModal({ open, onOpenChange, product }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (open && product?.sku && svgRef.current) {
      JsBarcode(svgRef.current, product.sku, {
        format: "CODE128",
        lineColor: "#1e293b",
        width: 2,
        height: 80,
        displayValue: true,
        fontSize: 14,
        margin: 10,
        background: "#ffffff"
      });
    }
  }, [open, product]);

  const handleDownload = () => {
    const svg = svgRef.current;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const blob = new Blob([svgStr], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `barcode-${product.sku}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const svg = svgRef.current;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const win = window.open("", "_blank");
    win.document.write(`
      <html><head><title>Barcode - ${product?.sku}</title>
      <style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;gap:12px;}h2{color:#1e293b;margin:0}p{color:#64748b;margin:0}</style>
      </head><body>
      <h2>${product?.name}</h2>
      <p>SKU: ${product?.sku}</p>
      ${svgStr}
      <script>window.onload=()=>{window.print();window.close();}<\/script>
      </body></html>
    `);
    win.document.close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Product Barcode</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="text-center">
            <p className="font-semibold text-slate-900">{product?.name}</p>
            <p className="text-sm text-slate-500">SKU: {product?.sku}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <svg ref={svgRef} />
          </div>
          <div className="flex gap-2 w-full">
            <Button variant="outline" className="flex-1" onClick={handleDownload}>
              <Download className="w-4 h-4 mr-2" />
              Download SVG
            </Button>
            <Button className="flex-1" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}