import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QRCodeSVG } from "qrcode.react";
import { Download } from "lucide-react";

export function QRCodeGenerator() {
  const { data: tables = [] } = useQuery({
    queryKey: ["tables-qr"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("*, branches(*)")
        .order("table_number");
      if (error) throw error;
      return data;
    },
  });

  const downloadQR = (tableId: string, tableNumber: number) => {
    const svg = document.getElementById(`qr-${tableId}`);
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL("image/png");

      const downloadLink = document.createElement("a");
      downloadLink.download = `table-${tableNumber}-qr.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">QR Codes for Tables</h2>
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
        {tables.map((table) => {
          const qrUrl = `${window.location.origin}/qr-order?table=${table.id}&branch=${table.branch_id}`;
          
          return (
            <Card key={table.id}>
              <CardHeader>
                <CardTitle className="text-lg">
                  Table {table.table_number}
                </CardTitle>
                <p className="text-sm text-muted-foreground">{table.branches?.branch_name}</p>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4">
                <QRCodeSVG
                  id={`qr-${table.id}`}
                  value={qrUrl}
                  size={200}
                  level="H"
                  includeMargin
                />
                <Button
                  onClick={() => downloadQR(table.id, table.table_number)}
                  variant="outline"
                  className="w-full"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download QR
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
