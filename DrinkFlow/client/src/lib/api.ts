import { apiRequest } from "./queryClient";

export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

export interface OrderRequest {
  customerName: string;
  phoneNumber?: string;
  items: string[];
  quantities: number[];
  oatMilkItems: string[];
  isNewcomer: boolean;
  total: string;
}

export interface Order {
  id: string;
  customerName: string;
  items: OrderItem[];
  hasOatMilk: boolean;
  isNewcomer: boolean;
  total: string;
  status: 'pending' | 'preparing' | 'completed';
  createdAt: string | null;
}

export interface DrinkPrice {
  id: string;
  drinkName: string;
  price: string;
  category: 'hot' | 'cold';
  imageUrl?: string;
}

export interface Setting {
  id: string;
  key: string;
  value: string;
}

export interface Stats {
  pending: number;
  preparing: number;
  completed: number;
  newcomers: number;
}

export const api = {
  // Orders
  getOrders: (): Promise<Order[]> =>
    fetch('/api/orders').then(res => res.json()),
  
  createOrder: (order: OrderRequest): Promise<Order> =>
    apiRequest('POST', '/api/orders', order).then(res => res.json()),
  
  updateOrderStatus: (id: string, status: 'pending' | 'preparing' | 'completed'): Promise<Order> =>
    apiRequest('PATCH', `/api/orders/${id}/status`, { status }).then(res => res.json()),
  
  // Drink Prices
  getDrinkPrices: (): Promise<DrinkPrice[]> =>
    fetch('/api/drink-prices').then(res => res.json()),
  
  updateDrinkPrice: (drinkName: string, price: number): Promise<DrinkPrice> =>
    apiRequest('PUT', `/api/drink-prices/${drinkName}`, { price }).then(res => res.json()),
  
  updateDrinkImage: (drinkName: string, imageUrl: string | null): Promise<DrinkPrice> =>
    apiRequest('PUT', `/api/drink-prices/${drinkName}/image`, { imageUrl }).then(res => res.json()),
  
  // Settings
  getSetting: (key: string): Promise<Setting> =>
    fetch(`/api/settings/${key}`).then(res => res.json()),
  
  updateSetting: (key: string, value: string): Promise<Setting> =>
    apiRequest('PUT', `/api/settings/${key}`, { value }).then(res => res.json()),
  
  // Upload
  uploadQRCode: (file: File): Promise<{ message: string; path: string }> => {
    const formData = new FormData();
    formData.append('qrImage', file);
    return fetch('/api/upload-qr', {
      method: 'POST',
      body: formData,
    }).then(res => res.json());
  },
  
  // Stats
  getStats: (): Promise<Stats> =>
    fetch('/api/stats').then(res => res.json()),
  
  // Export
  exportCompletedOrders: (): Promise<Blob> =>
    fetch('/api/export/completed-orders').then(res => {
      if (!res.ok) {
        throw new Error('Failed to export orders');
      }
      return res.blob();
    }),
  // Reset
  resetOrders: (): Promise<{ message: string }> =>
    apiRequest('POST', '/api/orders/reset').then(res => res.json()),
};
