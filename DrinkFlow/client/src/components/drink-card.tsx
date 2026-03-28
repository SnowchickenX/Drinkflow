import { Minus, Plus, Flame, Snowflake } from "lucide-react";
import type { DrinkPrice } from "../lib/api";

interface DrinkCardProps {
  drink: DrinkPrice;
  quantity: number;
  onQuantityChange: (drinkName: string, quantity: number) => void;
}

export default function DrinkCard({ drink, quantity, onQuantityChange }: DrinkCardProps) {
  const handleDecrease = () => {
    if (quantity > 0) {
      onQuantityChange(drink.drinkName, quantity - 1);
    }
  };

  const handleIncrease = () => {
    onQuantityChange(drink.drinkName, quantity + 1);
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition-colors">
      <div className="flex justify-between items-center">
        <div>
          <h5 className="font-medium text-gray-900 flex items-center">
            {drink.category === 'hot' ? (
              <Flame className="w-4 h-4 text-red-500 mr-1" />
            ) : (
              <Snowflake className="w-4 h-4 text-blue-500 mr-1" />
            )}
            {drink.drinkName}
          </h5>
          <p className="text-sm text-gray-500">RM {drink.price}</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleDecrease}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="w-8 text-center font-medium">{quantity}</span>
          <button
            type="button"
            onClick={handleIncrease}
            className="w-8 h-8 rounded-full bg-indigo-500 hover:bg-indigo-600 text-white flex items-center justify-center transition-colors"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
