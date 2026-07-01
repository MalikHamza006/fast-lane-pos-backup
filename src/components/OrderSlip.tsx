import { useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Share2, Printer, X } from "lucide-react";
import { toast } from "sonner";
import html2canvas from "html2canvas";

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

interface OrderSlipProps {
  isOpen: boolean;
  onClose: () => void;
  orderNumber: number;
  orderType: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  customerName?: string;
  tableNumber?: string;
  orderDate: string;
  paymentMethod: string;
}

export function OrderSlip({
  isOpen,
  onClose,
  orderNumber,
  orderType,
  items,
  subtotal,
  tax,
  total,
  customerName,
  tableNumber,
  orderDate,
  paymentMethod,
}: OrderSlipProps) {
  const slipRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  // Save to gallery (download as image)
  const saveToGallery = async () => {
    if (!slipRef.current) return;
    
    try {
      const canvas = await html2canvas(slipRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
      });
      
      const link = document.createElement('a');
      link.download = `Order-${orderNumber}-receipt.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      toast.success('Order slip saved to gallery! 📸');
    } catch (error) {
      console.error('Error saving slip:', error);
      toast.error('Failed to save slip. Please try again.');
    }
  };

  // Share the slip
  const shareSlip = async () => {
    if (!slipRef.current) return;
    
    try {
      const canvas = await html2canvas(slipRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
      });
      
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => resolve(blob!), 'image/png');
      });
      
      const file = new File([blob], `Order-${orderNumber}-receipt.png`, { type: 'image/png' });
      
      if (navigator.share) {
        await navigator.share({
          title: `Order #${orderNumber} Receipt`,
          files: [file],
        });
      } else {
        // Fallback: download
        const link = document.createElement('a');
        link.download = `Order-${orderNumber}-receipt.png`;
        link.href = URL.createObjectURL(blob);
        link.click();
        URL.revokeObjectURL(link.href);
        toast.success('Order slip downloaded!');
      }
    } catch (error) {
      console.error('Error sharing slip:', error);
      // Fallback to download
      const canvas = await html2canvas(slipRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
      });
      const link = document.createElement('a');
      link.download = `Order-${orderNumber}-receipt.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }
  };

  // Print the slip
  const printSlip = () => {
    if (!slipRef.current) return;
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Please allow popups to print');
      return;
    }
    
    const printContent = slipRef.current.innerHTML;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Order #${orderNumber} Receipt</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              max-width: 400px;
              margin: 0 auto;
            }
            .receipt {
              border: 1px solid #ddd;
              padding: 20px;
              border-radius: 8px;
            }
            .header {
              text-align: center;
              border-bottom: 2px dashed #333;
              padding-bottom: 15px;
              margin-bottom: 15px;
            }
            .header h1 {
              margin: 0;
              font-size: 24px;
            }
            .header p {
              margin: 5px 0;
              color: #666;
            }
            .order-details {
              margin-bottom: 15px;
            }
            .order-details p {
              margin: 3px 0;
            }
            .items {
              border-top: 1px solid #ddd;
              border-bottom: 1px solid #ddd;
              padding: 10px 0;
            }
            .item {
              display: flex;
              justify-content: space-between;
              padding: 3px 0;
            }
            .totals {
              margin-top: 15px;
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              font-weight: bold;
            }
            .footer {
              text-align: center;
              border-top: 2px dashed #333;
              padding-top: 15px;
              margin-top: 15px;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="receipt">
            ${printContent}
          </div>
          <script>
            window.onload = function() { window.print(); }
          <\/script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="relative max-w-md w-full">
        {/* Close button */}
        <Button
          onClick={onClose}
          variant="ghost"
          size="icon"
          className="absolute -top-3 -right-3 z-10 bg-white rounded-full shadow-lg hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </Button>

        {/* Slip content */}
        <Card className="overflow-hidden shadow-2xl">
          <div ref={slipRef} className="p-6 bg-white">
            {/* Header */}
            <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-4">
              <h1 className="text-2xl font-bold text-primary">🍽️ Fast Lane POS</h1>
              <p className="text-sm text-gray-500">Order Confirmation Slip</p>
              <p className="text-xs text-gray-400 mt-1">{orderDate}</p>
            </div>

            {/* Order Details */}
            <div className="space-y-1 mb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Order #</span>
                <span className="font-bold">{orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Order Type</span>
                <span className="capitalize">{orderType.replace('_', ' ')}</span>
              </div>
              {customerName && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Customer</span>
                  <span>{customerName}</span>
                </div>
              )}
              {tableNumber && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Table</span>
                  <span>#{tableNumber}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600">Payment</span>
                <span className="capitalize">{paymentMethod}</span>
              </div>
            </div>

            {/* Items */}
            <div className="border-t border-b border-gray-200 py-3 mb-3">
              <div className="space-y-2">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span>Rs. {(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal</span>
                <span>Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Tax (16%)</span>
                <span>Rs. {tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200">
                <span>Total</span>
                <span className="text-primary">Rs. {total.toFixed(2)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center border-t-2 border-dashed border-gray-300 pt-4 mt-4">
              <p className="text-xs text-gray-400">Thank you for your order!</p>
              <p className="text-xs text-gray-400">Please show this slip at the counter</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-4 bg-gray-50 border-t border-gray-200 flex gap-2">
            <Button
              onClick={saveToGallery}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white"
            >
              <Download className="w-4 h-4 mr-2" />
              Save to Gallery
            </Button>
            <Button
              onClick={shareSlip}
              variant="outline"
              className="flex-1"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
            <Button
              onClick={printSlip}
              variant="outline"
              className="flex-1"
            >
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}