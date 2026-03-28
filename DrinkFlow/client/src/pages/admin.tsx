import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Upload, Download, Printer, Flame, Snowflake, Image as ImageIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { api } from "../lib/api";

export default function AdminPage() {
  const { toast } = useToast();
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [qrFile, setQrFile] = useState<File | null>(null);

  const { data: drinkPrices = [], isLoading: pricesLoading } = useQuery<api.DrinkPrice[]>({
    queryKey: ['/api/drink-prices'],
    queryFn: () => api.getDrinkPrices(),
  });

  const { data: oatMilkSetting } = useQuery<api.Setting>({
    queryKey: ['/api/settings/oat_milk_price'],
    queryFn: () => api.getSetting('oat_milk_price'),
  });

  const { data: paymentQRSetting } = useQuery<api.Setting | null>({
    queryKey: ['/api/settings/payment_qr_image'],
    queryFn: async () => {
      try {
        return await api.getSetting('payment_qr_image');
      } catch (error) {
        return null;
      }
    },
  });

  // Initialize prices when drinkPrices data is loaded
  useEffect(() => {
    if (drinkPrices.length > 0) {
      const priceMap = Object.fromEntries(
        drinkPrices.map(drink => [drink.drinkName, parseFloat(drink.price)])
      );
      setPrices(priceMap);
    }
  }, [drinkPrices]);

  const updatePriceMutation = useMutation({
    mutationFn: ({ drinkName, price }: { drinkName: string; price: number }) =>
      api.updateDrinkPrice(drinkName, price),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drink-prices'] });
      toast({
        title: "Price updated",
        description: "Drink price has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update price. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateDrinkImageMutation = useMutation({
    mutationFn: ({ drinkName, imageUrl }: { drinkName: string; imageUrl: string | null }) =>
      api.updateDrinkImage(drinkName, imageUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drink-prices'] });
      toast({
        title: "Image updated",
        description: "Drink image has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update image. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, drinkName: string) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);
    formData.append('drinkName', drinkName);

    try {
      const response = await fetch('/api/upload-drink-image', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const { imageUrl } = await response.json();
        updateDrinkImageMutation.mutate({ drinkName, imageUrl });
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    }
  };

  const updateDrinkImage = (drinkName: string, imageUrl: string | null) => {
    updateDrinkImageMutation.mutate({ drinkName, imageUrl });
  };

  const updateSettingMutation = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      api.updateSetting(key, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings'] });
      toast({
        title: "Setting updated",
        description: "Setting has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update setting. Please try again.",
        variant: "destructive",
      });
    },
  });

  const uploadQRMutation = useMutation({
    mutationFn: (file: File) => api.uploadQRCode(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/settings/payment_qr_image'] });
      setQrFile(null);
      toast({
        title: "QR Code uploaded",
        description: "Payment QR code has been uploaded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to upload QR code. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePriceChange = (drinkName: string, value: string) => {
    const price = parseFloat(value) || 0;
    setPrices(prev => ({ ...prev, [drinkName]: price }));
  };

  const handleUpdatePrices = () => {
    Object.entries(prices).forEach(([drinkName, price]) => {
      updatePriceMutation.mutate({ drinkName, price });
    });
  };

  const handleUpdateOatMilkPrice = () => {
    const oatMilkPrice = prices['oat_milk'] || 1.0;
    updateSettingMutation.mutate({ key: 'oat_milk_price', value: oatMilkPrice.toString() });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setQrFile(file);
    }
  };

  const handleUploadQR = () => {
    if (qrFile) {
      uploadQRMutation.mutate(qrFile);
    }
  };

  if (pricesLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="animate-pulse space-y-8">
          <div className="h-8 bg-gray-300 rounded w-1/3"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-96 bg-gray-300 rounded"></div>
            <div className="h-96 bg-gray-300 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  const hotDrinks = drinkPrices.filter(drink => drink.category === 'hot');
  const coldDrinks = drinkPrices.filter(drink => drink.category === 'cold');
  const oatMilkPrice = oatMilkSetting ? parseFloat(oatMilkSetting.value) : 1.0;

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
        <p className="text-gray-600 mt-2">Manage drink prices and payment settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Drink Pricing Management */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Drink Pricing</h3>
          
          <div className="space-y-4">
            {/* Hot Drinks */}
            <div>
              <h4 className="text-md font-medium text-gray-700 mb-3 flex items-center">
                <Flame className="text-red-500 mr-2" size={20} />
                Hot Drinks
              </h4>
              <div className="space-y-3">
                {hotDrinks.map(drink => (
                  <div key={drink.drinkName} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <span className="font-medium text-gray-900">{drink.drinkName}</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-600">RM</span>
                      <Input
                        type="number"
                        step="0.50"
                        value={prices[drink.drinkName] || parseFloat(drink.price)}
                        onChange={(e) => handlePriceChange(drink.drinkName, e.target.value)}
                        className="w-20 text-right"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Cold Drinks */}
            <div>
              <h4 className="text-md font-medium text-gray-700 mb-3 flex items-center">
                <Snowflake className="text-blue-500 mr-2" size={20} />
                Cold Drinks
              </h4>
              <div className="space-y-3">
                {coldDrinks.map(drink => (
                  <div key={drink.drinkName} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <span className="font-medium text-gray-900">{drink.drinkName}</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-600">RM</span>
                      <Input
                        type="number"
                        step="0.50"
                        value={prices[drink.drinkName] || parseFloat(drink.price)}
                        onChange={(e) => handlePriceChange(drink.drinkName, e.target.value)}
                        className="w-20 text-right"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Add-ons */}
            <div>
              <h4 className="text-md font-medium text-gray-700 mb-3">Add-ons</h4>
              <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <span className="font-medium text-gray-900">Oat Milk</span>
                <div className="flex items-center space-x-2">
                  <span className="text-gray-600">RM</span>
                  <Input
                    type="number"
                    step="0.50"
                    value={prices['oat_milk'] || oatMilkPrice}
                    onChange={(e) => handlePriceChange('oat_milk', e.target.value)}
                    className="w-20 text-right"
                  />
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 space-y-3">
            <Button
              onClick={handleUpdatePrices}
              disabled={updatePriceMutation.isPending}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
            >
              {updatePriceMutation.isPending ? "Updating..." : "Update Drink Prices"}
            </Button>
            <Button
              onClick={handleUpdateOatMilkPrice}
              disabled={updateSettingMutation.isPending}
              variant="outline"
              className="w-full"
            >
              {updateSettingMutation.isPending ? "Updating..." : "Update Oat Milk Price"}
            </Button>
          </div>
        </div>

        {/* Payment QR Code Management */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Payment QR Code</h3>
          
          {/* Current QR Code Display */}
          <div className="mb-6">
            <Label className="block text-sm font-medium text-gray-700 mb-3">Current QR Code</Label>
            <div className="bg-gray-100 w-48 h-48 mx-auto rounded-lg flex items-center justify-center">
              {paymentQRSetting && paymentQRSetting.value ? (
                <img 
                  src={paymentQRSetting.value} 
                  alt="Payment QR Code" 
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <div className="text-center">
                  <div className="text-4xl mb-2">📱</div>
                  <p className="text-sm text-gray-500">No QR Code</p>
                </div>
              )}
            </div>
          </div>
          
          {/* QR Code Upload */}
          <div className="mb-6">
            <Label htmlFor="qr-upload" className="block text-sm font-medium text-gray-700 mb-2">
              Upload New QR Code
            </Label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-gray-400 transition-colors">
              <div className="space-y-1 text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600">
                  <Label
                    htmlFor="qr-upload"
                    className="relative cursor-pointer bg-white rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none"
                  >
                    <span>Upload a file</span>
                    <Input
                      id="qr-upload"
                      name="qr-upload"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={handleFileUpload}
                    />
                  </Label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500">PNG, JPG, JPEG up to 10MB</p>
                {qrFile && (
                  <p className="text-sm text-indigo-600 font-medium">{qrFile.name}</p>
                )}
              </div>
            </div>
          </div>
          
          <Button
            onClick={handleUploadQR}
            disabled={!qrFile || uploadQRMutation.isPending}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
          >
            {uploadQRMutation.isPending ? "Uploading..." : "Update QR Code"}
          </Button>
        </div>
      </div>
      
      {/* QR Code for Ordering */}
      <div className="mt-8 bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Customer Order QR Code</h3>
        <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6">
          <div className="bg-gray-100 w-32 h-32 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl mb-1">📱</div>
              <p className="text-xs text-gray-500">Order Form</p>
            </div>
          </div>
          <div className="flex-1 text-center md:text-left">
            <h4 className="font-semibold text-gray-900 mb-2">Share this QR Code with Customers</h4>
            <p className="text-gray-600 text-sm mb-4">Customers can scan this code to access the order form on their mobile devices</p>
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
              <Button variant="outline" className="bg-gray-100 hover:bg-gray-200 text-gray-700">
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Button variant="outline" className="bg-gray-100 hover:bg-gray-200 text-gray-700">
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
