import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Coffee, Flame, Snowflake, Plus, Minus, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import PaymentModal from "../components/payment-modal";
import { api, type OrderRequest } from "../lib/api";
import defaultQR from "@/assets/default_qr.png";

interface CartItem {
  name: string;
  quantity: number;
  price: number;
  category: string;
  hasOatMilk?: boolean;
  remarks?: string;
  imageUrl?: string;
}

export default function OrderPage() {
  const { toast } = useToast();
  const [customerName, setCustomerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [finalOrder, setFinalOrder] = useState<CartItem[]>([]);
  const [isNewcomer, setIsNewcomer] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [lastOrder, setLastOrder] = useState<{ customerName: string; total: string; id: string } | null>(null);

  const { data: drinkPrices = [], isLoading: pricesLoading } = useQuery<any[]>({
    queryKey: ['/api/drink-prices'],
    queryFn: () => api.getDrinkPrices(),
  });

  const { data: oatMilkSetting } = useQuery<any>({
    queryKey: ['/api/settings/oat_milk_price'],
    queryFn: () => api.getSetting('oat_milk_price'),
  });

  const { data: paymentQRSetting } = useQuery<any>({
    queryKey: ['/api/settings/payment_qr_image'],
    queryFn: async () => {
      try {
        return await api.getSetting('payment_qr_image');
      } catch (error) {
        return null;
      }
    },
  });

  const oatMilkPrice = oatMilkSetting ? parseFloat(oatMilkSetting.value) : 1.0;

  const hotDrinks = drinkPrices.filter(drink => drink.category === 'hot');
  const coldDrinks = drinkPrices.filter(drink => drink.category === 'cold');

  const createOrderMutation = useMutation({
    mutationFn: (orderData: OrderRequest) => api.createOrder(orderData),
    onSuccess: (order) => {
      setLastOrder({
        customerName: order.customerName,
        total: order.total,
        id: order.id
      });
      setShowPaymentModal(true);
      
      // Reset form
      setCustomerName("");
      setPhoneNumber("");
      setCart([]);
      setFinalOrder([]);
      setIsNewcomer(false);
      
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      
      toast({
        title: "Order placed successfully!",
        description: `Order for ${order.customerName} has been created.`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to place order. Please try again.",
        variant: "destructive",
      });
    },
  });

  const addToCart = (drinkName: string, price: number, category: string, imageUrl?: string) => {
    const uniqueId = `${drinkName}-${Date.now()}`;
    const newItem: CartItem = {
      name: drinkName,
      quantity: 1,
      price,
      category,
      hasOatMilk: false,
      remarks: "",
      imageUrl
    };
    
    setCart(prev => [...prev, newItem]);
    
    toast({
      title: "Added to cart",
      description: `${drinkName} added to your cart`,
    });
  };

  const updateCartQuantity = (index: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(index);
    } else {
      setCart(prev => prev.map((item, i) => 
        i === index ? { ...item, quantity: newQuantity } : item
      ));
    }
  };

  const toggleOatMilk = (index: number) => {
    setCart(prev => prev.map((item, i) => 
      i === index ? { ...item, hasOatMilk: !item.hasOatMilk } : item
    ));
  };

  const updateRemarks = (index: number, remarks: string) => {
    setCart(prev => prev.map((item, i) => 
      i === index ? { ...item, remarks } : item
    ));
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setCart([]);
  };

  const confirmCartToOrder = () => {
    if (cart.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Add some drinks to your cart first",
        variant: "destructive",
      });
      return;
    }
    
    setFinalOrder([...cart]);
    setCart([]);
    
    toast({
      title: "Items confirmed",
      description: `${cart.length} items moved to your final order`,
    });
  };

  const calculateCartTotal = () => {
    return cart.reduce((sum, item) => {
      let itemTotal = item.price * item.quantity;
      if (item.hasOatMilk) {
        itemTotal += oatMilkPrice * item.quantity;
      }
      return sum + itemTotal;
    }, 0).toFixed(2);
  };

  const calculateFinalTotal = () => {
    return finalOrder.reduce((sum, item) => {
      let itemTotal = item.price * item.quantity;
      if (item.hasOatMilk) {
        itemTotal += oatMilkPrice * item.quantity;
      }
      return sum + itemTotal;
    }, 0).toFixed(2);
  };

  const getTotalItems = () => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!customerName.trim()) {
      toast({
        title: "Error",
        description: "Please enter your name.",
        variant: "destructive",
      });
      return;
    }
    
    if (finalOrder.length === 0) {
      toast({
        title: "Error",
        description: "Please confirm items to your final order first.",
        variant: "destructive",
      });
      return;
    }

    if (isNewcomer && !phoneNumber.trim()) {
      toast({
        title: "Error",
        description: "Please enter your phone number for the complimentary coffee.",
        variant: "destructive",
      });
      return;
    }

    const items = finalOrder.map(item => item.name);
    const quantities = finalOrder.map(item => item.quantity);
    const oatMilkItems = finalOrder.filter(item => item.hasOatMilk).map(item => item.name);
    const remarks = finalOrder.map(item => item.remarks || "");

    const orderData: OrderRequest = {
      customerName: customerName.trim(),
      phoneNumber: isNewcomer ? phoneNumber.trim() : undefined,
      items,
      quantities,
      oatMilkItems,
      remarks,
      isNewcomer,
      total: calculateFinalTotal(),
    };

    createOrderMutation.mutate(orderData);
  };

  if (pricesLoading) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-300 rounded w-1/2 mx-auto"></div>
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-20 bg-gray-300 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex justify-center items-center mb-4">
          <div className="bg-coffee-500 p-3 rounded-full">
            <Coffee className="text-white text-2xl" size={32} />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Coffee Order</h1>
        <p className="text-gray-600 mt-2">Select your favorite drinks and place your order</p>
      </div>

      {/* Order Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Name */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <Label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-2">
            Your Name
          </Label>
          <Input
            id="customerName"
            type="text"
            placeholder="Enter your name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>

        {/* Drink Selection */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Drinks</h3>
          
          {/* Hot Drinks */}
          <div className="mb-6">
            <h4 className="text-md font-medium text-gray-700 mb-3 flex items-center">
              <Flame className="text-red-500 mr-2" size={20} />
              Hot Drinks
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {hotDrinks.map(drink => (
                <div key={drink.drinkName} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-medium text-gray-900">{drink.drinkName}</h5>
                      <p className="text-sm text-gray-500">RM {parseFloat(drink.price).toFixed(2)}</p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => addToCart(drink.drinkName, parseFloat(drink.price), drink.category, drink.imageUrl)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white"
                      size="sm"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add
                    </Button>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {coldDrinks.map(drink => (
                <div key={drink.drinkName} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-medium text-gray-900">{drink.drinkName}</h5>
                      <p className="text-sm text-gray-500">RM {parseFloat(drink.price).toFixed(2)}</p>
                    </div>
                    <Button
                      type="button"
                      onClick={() => addToCart(drink.drinkName, parseFloat(drink.price), drink.category, drink.imageUrl)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white"
                      size="sm"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Shopping Cart */}
        {cart.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <ShoppingCart className="text-indigo-600 mr-2" size={20} />
                <h3 className="text-lg font-semibold text-gray-900">Your Cart</h3>
                <Badge variant="secondary" className="ml-2">
                  {getTotalItems()} items
                </Badge>
              </div>
              <Button
                type="button"
                onClick={clearCart}
                variant="outline"
                size="sm"
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Clear
              </Button>
            </div>
            
            <div className="space-y-3 mb-4">
              {cart.map((item, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-medium text-gray-900">{item.name}</span>
                      <p className="text-sm text-gray-500">RM {item.price.toFixed(2)} each</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        type="button"
                        onClick={() => updateCartQuantity(index, item.quantity - 1)}
                        variant="outline"
                        size="sm"
                        className="w-8 h-8 p-0"
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <Button
                        type="button"
                        onClick={() => updateCartQuantity(index, item.quantity + 1)}
                        variant="outline"
                        size="sm"
                        className="w-8 h-8 p-0"
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                      <Button
                        type="button"
                        onClick={() => removeFromCart(index)}
                        variant="outline"
                        size="sm"
                        className="w-8 h-8 p-0 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  
                  {/* Individual Oat Milk Option */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`oat-milk-${index}`}
                        checked={item.hasOatMilk || false}
                        onCheckedChange={() => toggleOatMilk(index)}
                      />
                      <Label htmlFor={`oat-milk-${index}`} className="text-sm text-gray-600">
                        Add Oat Milk (+RM {oatMilkPrice.toFixed(2)})
                      </Label>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Input
                      placeholder="Add remarks (e.g., less sugar, extra hot)"
                      value={item.remarks || ""}
                      onChange={(e) => updateRemarks(index, e.target.value)}
                      className="text-sm h-8"
                    />
                  </div>
                </div>
              ))}
            </div>
            
            <div className="border-t pt-3 mb-4">
              <div className="flex justify-between items-center text-lg font-semibold">
                <span>Cart Total:</span>
                <span>RM {calculateCartTotal()}</span>
              </div>
            </div>
            
            <Button
              type="button"
              onClick={confirmCartToOrder}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3"
            >
              Confirm Cart Items to Order
            </Button>
          </div>
        )}

        {/* Final Order Summary */}
        {finalOrder.length > 0 && (
          <div className="bg-green-50 rounded-xl shadow-sm p-6 border-2 border-green-200">
            <h3 className="text-lg font-semibold text-green-800 mb-4">Final Order Summary</h3>
            <div className="space-y-2">
              {finalOrder.map((item, index) => (
                <div key={index} className="flex flex-col">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">
                      {item.quantity}x {item.name} {item.hasOatMilk ? '(+Oat Milk)' : ''}
                    </span>
                    <span className="font-medium">
                      RM {((item.price + (item.hasOatMilk ? oatMilkPrice : 0)) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                  {item.remarks && (
                    <span className="text-xs text-gray-500 italic ml-4">
                      Remark: {item.remarks}
                    </span>
                  )}
                </div>
              ))}
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between items-center font-bold text-lg text-green-800">
                  <span>Total</span>
                  <span>RM {calculateFinalTotal()}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Newcomer Option */}
        <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
          <div className="flex items-center space-x-3">
            <Checkbox
              id="newcomer"
              checked={isNewcomer}
              onCheckedChange={(checked) => setIsNewcomer(checked as boolean)}
            />
            <Label htmlFor="newcomer" className="text-gray-700">
              <span className="font-medium">Complimentary Coffee For new comers</span>
              <p className="text-sm text-gray-500 mt-1">Check this if you're visiting us for the first time</p>
            </Label>
          </div>

          {isNewcomer && (
            <div className="pt-2 animate-in fade-in slide-in-from-top-2 duration-300">
              <Label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number
              </Label>
              <Input
                id="phoneNumber"
                type="tel"
                placeholder="Enter your phone number (e.g. 012-3456789)"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          )}
        </div>



        {/* Submit Button */}
        <Button
          type="submit"
          disabled={createOrderMutation.isPending || finalOrder.length === 0}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-4 px-6 rounded-xl transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {createOrderMutation.isPending 
            ? "Placing Order..." 
            : finalOrder.length === 0 
              ? "Confirm cart items first" 
              : `Place Order - RM ${calculateFinalTotal()}`
          }
        </Button>
      </form>

      {/* Payment Modal */}
      {lastOrder && (
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          orderDetails={lastOrder}
          qrImageUrl={paymentQRSetting?.value || defaultQR}
        />
      )}
    </div>
  );
}
