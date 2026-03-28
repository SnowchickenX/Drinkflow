import type { DrinkPrice } from "../lib/api";

interface OrderSummaryProps {
  items: Record<string, number>;
  drinkPrices: DrinkPrice[];
  hasOatMilk: boolean;
  oatMilkPrice: number;
}

export default function OrderSummary({ items, drinkPrices, hasOatMilk, oatMilkPrice }: OrderSummaryProps) {
  const priceMap = Object.fromEntries(drinkPrices.map(dp => [dp.drinkName, parseFloat(dp.price)]));
  
  const orderItems = Object.entries(items).filter(([_, quantity]) => quantity > 0);
  
  const subtotal = orderItems.reduce((sum, [drinkName, quantity]) => {
    return sum + (priceMap[drinkName] || 0) * quantity;
  }, 0);
  
  const oatMilkCost = hasOatMilk ? oatMilkPrice : 0;
  const total = subtotal + oatMilkCost;

  if (orderItems.length === 0 && !hasOatMilk) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h3>
        <p className="text-gray-500 text-center py-8">No items selected</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h3>
      <div className="space-y-2">
        {orderItems.map(([drinkName, quantity]) => (
          <div key={drinkName} className="flex justify-between text-gray-600">
            <span>{quantity}x {drinkName}</span>
            <span>RM {((priceMap[drinkName] || 0) * quantity).toFixed(2)}</span>
          </div>
        ))}
        {hasOatMilk && (
          <div className="flex justify-between text-gray-600">
            <span>Oat Milk</span>
            <span>RM {oatMilkPrice.toFixed(2)}</span>
          </div>
        )}
        <hr className="my-3" />
        <div className="flex justify-between text-lg font-semibold text-gray-900">
          <span>Total</span>
          <span>RM {total.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
