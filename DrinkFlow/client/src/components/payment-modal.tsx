import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Download, X } from "lucide-react";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderDetails: {
    customerName: string;
    total: string;
    id: string;
  } | null;
  qrImageUrl?: string;
}

export default function PaymentModal({ isOpen, onClose, orderDetails, qrImageUrl }: PaymentModalProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadQR = async () => {
    if (!qrImageUrl) return;
    
    setDownloading(true);
    try {
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'payment-qr-code.png';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading QR code:', error);
    } finally {
      setDownloading(false);
    }
  };

  if (!orderDetails) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold text-green-800">
              Order Confirmed!
            </DialogTitle>
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <h3 className="text-2xl font-bold text-gray-900">Thanks for your order!</h3>
            <p className="text-lg text-gray-600 font-medium">Please pay at the counter.</p>
          </div>

          {/* Order Details */}
          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <div className="text-center">
              <h4 className="font-semibold text-green-800 mb-2">Order Summary</h4>
              <p className="text-gray-700 font-medium">
                Customer: {orderDetails.customerName}
              </p>
              <p className="text-xl font-bold text-green-800 mt-2">
                Total: RM {orderDetails.total}
              </p>
            </div>
          </div>

          {/* QR Code Section */}
          {qrImageUrl ? (
            <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
              <div className="flex flex-col items-center space-y-3">
                <img 
                  src={qrImageUrl} 
                  alt="Payment QR Code" 
                  className="w-48 h-48 object-contain border rounded"
                />
                <Button
                  onClick={handleDownloadQR}
                  disabled={downloading}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2 w-full"
                >
                  <Download className="w-4 h-4" />
                  <span>{downloading ? 'Downloading...' : 'Save QR Code'}</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 p-6 rounded-lg border-2 border-dashed border-gray-200 text-center">
              <p className="text-gray-500">QR Code will be available at the counter</p>
            </div>
          )}

          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <p className="text-blue-800 text-sm font-medium text-center">
              Customers are able to make payment at the Coffee station in front.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center pt-2">
            <Button
              onClick={onClose}
              className="bg-green-600 hover:bg-green-700 text-white px-10 py-6 text-lg font-bold shadow-lg"
            >
              Got it!
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}