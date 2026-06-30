import { forwardRef } from "react";
import { format } from "date-fns";

interface ReceiptItem {
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface ReceiptProps {
  orderNumber: number;
  orderType: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  cashierName?: string;
  customerName?: string;
}

export const ReceiptPrint = forwardRef<HTMLDivElement, ReceiptProps>(
  (
    {
      orderNumber,
      orderType,
      items,
      subtotal,
      tax,
      total,
      paymentMethod,
      cashierName,
      customerName,
    },
    ref
  ) => {
    return (
      <div ref={ref} className="hidden print:block p-8 max-w-md mx-auto">
        <style>
          {`
            @media print {
              @page {
                size: 80mm auto;
                margin: 0;
              }
              body {
                margin: 0;
                padding: 0;
              }
            }
          `}
        </style>
        
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold mb-2">McDonald's Style POS</h1>
          <p className="text-sm">Thank you for your order!</p>
          <div className="border-t-2 border-dashed border-gray-400 my-4"></div>
        </div>

        <div className="mb-4 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="font-semibold">Order #:</span>
            <span className="text-2xl font-bold">{orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span>Type:</span>
            <span className="uppercase">{orderType.replace("_", " ")}</span>
          </div>
          <div className="flex justify-between">
            <span>Date:</span>
            <span>{format(new Date(), "PPp")}</span>
          </div>
          {cashierName && (
            <div className="flex justify-between">
              <span>Cashier:</span>
              <span>{cashierName}</span>
            </div>
          )}
          {customerName && (
            <div className="flex justify-between">
              <span>Customer:</span>
              <span>{customerName}</span>
            </div>
          )}
        </div>

        <div className="border-t-2 border-dashed border-gray-400 my-4"></div>

        <div className="mb-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="text-left py-2">Item</th>
                <th className="text-center">Qty</th>
                <th className="text-right">Price</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={index} className="border-b border-gray-200">
                  <td className="py-2">{item.name}</td>
                  <td className="text-center">{item.quantity}</td>
                  <td className="text-right">Rs. {item.subtotal.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t-2 border-dashed border-gray-400 my-4"></div>

        <div className="space-y-2 text-sm mb-4">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span>Rs. {subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Tax (16%):</span>
            <span>Rs. {tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-xl font-bold border-t-2 border-gray-400 pt-2">
            <span>TOTAL:</span>
            <span>Rs. {total.toFixed(2)}</span>
          </div>
        </div>

        <div className="border-t-2 border-dashed border-gray-400 my-4"></div>

        <div className="text-center text-sm mb-4">
          <div className="flex justify-between mb-2">
            <span>Payment Method:</span>
            <span className="uppercase font-semibold">{paymentMethod}</span>
          </div>
        </div>

        <div className="border-t-2 border-dashed border-gray-400 my-4"></div>

        <div className="text-center text-xs space-y-1">
          <p>Visit us again soon!</p>
          <p className="font-semibold">www.yourrestaurant.com</p>
          <p>Follow us on social media @yourrestaurant</p>
        </div>
      </div>
    );
  }
);

ReceiptPrint.displayName = "ReceiptPrint";
