import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, ScanLine, AlertCircle } from "lucide-react";

export default function BarcodeScannerModal({ open, onOpenChange, onScanned }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const detectorRef = useRef(null);
  const animFrameRef = useRef(null);
  const [status, setStatus] = useState("idle"); // idle | loading | scanning | error
  const [errorMsg, setErrorMsg] = useState("");

  const stopCamera = () => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setStatus("idle");
      return;
    }

    const start = async () => {
      setStatus("loading");
      setErrorMsg("");

      if (!("BarcodeDetector" in window)) {
        setStatus("error");
        setErrorMsg("Barcode scanning is not supported in this browser. Try Chrome on Android/Desktop.");
        return;
      }

      try {
        detectorRef.current = new window.BarcodeDetector({ formats: ["code_128", "ean_13", "ean_8", "qr_code", "upc_a", "upc_e", "code_39"] });
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus("scanning");
        scan();
      } catch (e) {
        setStatus("error");
        setErrorMsg("Could not access camera. Please allow camera permissions.");
      }
    };

    const scan = () => {
      if (!videoRef.current || videoRef.current.readyState < 2) {
        animFrameRef.current = requestAnimationFrame(scan);
        return;
      }
      detectorRef.current.detect(videoRef.current).then(barcodes => {
        if (barcodes.length > 0) {
          const code = barcodes[0].rawValue;
          stopCamera();
          onScanned(code);
          onOpenChange(false);
        } else {
          animFrameRef.current = requestAnimationFrame(scan);
        }
      }).catch(() => {
        animFrameRef.current = requestAnimationFrame(scan);
      });
    };

    start();
    return () => stopCamera();
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-slate-700" />
            Scan Barcode
          </DialogTitle>
        </DialogHeader>

        <div className="relative bg-black aspect-video w-full">
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />

          {/* Scanner overlay */}
          {status === "scanning" && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-56 h-36">
                {/* Corner borders */}
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-sm" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-sm" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-sm" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-sm" />
                {/* Scan line animation */}
                <div className="absolute left-2 right-2 h-0.5 bg-red-400 opacity-80 animate-scan-line" />
              </div>
            </div>
          )}

          {/* Loading state */}
          {status === "loading" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-3">
              <Loader2 className="w-8 h-8 text-white animate-spin" />
              <p className="text-white text-sm">Starting camera…</p>
            </div>
          )}

          {/* Error state */}
          {status === "error" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 gap-3 px-6 text-center">
              <AlertCircle className="w-8 h-8 text-red-400" />
              <p className="text-white text-sm">{errorMsg}</p>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-500 py-3">
          Point your camera at a product barcode or QR code
        </p>
      </DialogContent>
    </Dialog>
  );
}