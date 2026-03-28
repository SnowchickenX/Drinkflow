import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Clock, Flame, CheckCircle, Star, Trash2, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { api, type Order } from "../lib/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function BaristaPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: orders = [], isLoading: ordersLoading, refetch } = useQuery<api.Order[]>({
    queryKey: ['/api/orders'],
    queryFn: () => api.getOrders(),
    refetchInterval: 5000,
  });

  const { data: stats, isLoading: statsLoading } = useQuery<api.Stats>({
    queryKey: ['/api/stats'],
    queryFn: () => api.getStats(),
    refetchInterval: 5000,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'pending' | 'preparing' | 'completed' }) =>
      api.updateOrderStatus(id, status),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Status updated",
        description: `Order ${order.id.slice(-5)} marked as ${order.status}`,
      });
    },
  });

  const resetOrdersMutation = useMutation({
    mutationFn: () => api.resetOrders(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Success",
        description: "All orders have been reset",
      });
    },
  });

  const exportOrdersMutation = useMutation({
    mutationFn: () => api.exportCompletedOrders(),
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `completed-orders-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Export successful",
        description: "Completed orders have been exported to Excel",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case 'preparing':
        return (
          <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-300">
            <Flame className="w-3 h-3 mr-1" />
            Preparing
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTimeAgo = (dateString: string | null) => {
    if (!dateString) return 'Unknown';
    const now = new Date();
    const orderTime = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - orderTime.getTime()) / (1000 * 60));
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes === 1) return '1 min ago';
    if (diffInMinutes < 60) return `${diffInMinutes} min ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours === 1) return '1 hour ago';
    return `${diffInHours} hours ago`;
  };

  if (ordersLoading || statsLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6 animate-pulse space-y-8">
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-gray-200 rounded"></div>)}
        </div>
        <div className="h-96 bg-gray-200 rounded"></div>
      </div>
    );
  }

  const filteredOrders = orders.filter(order => 
    order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pendingOrders = filteredOrders.filter(o => o.status === 'pending');
  const preparingOrders = filteredOrders.filter(o => o.status === 'preparing');
  const activeOrders = [...pendingOrders, ...preparingOrders];
  const historyOrders = filteredOrders.filter(o => o.status === 'completed');
  const newcomers = filteredOrders.filter(o => o.isNewcomer);

  const OrderTable = ({ ordersList }: { ordersList: api.Order[] }) => (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time (MYT)</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {ordersList.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-6 py-12 text-center text-gray-500 italic">No orders found in this category</td>
            </tr>
          ) : (
            ordersList.map((order) => {
              // Format time in MYT (GMT+8)
              const date = order.createdAt ? new Date(order.createdAt) : new Date();
              const mytDate = new Date(date.getTime() + (8 * 60 * 60 * 1000));
              const timeStr = mytDate.toISOString().split('T')[1].split('.')[0];
              const dateStr = mytDate.toISOString().split('T')[0];

              return (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    #{order.id.slice(-5)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-900">{order.customerName}</span>
                        {order.isNewcomer && (
                          <Badge variant="outline" className="ml-2 bg-amber-100 text-amber-800 border-amber-300">
                            <Star className="w-3 h-3 mr-1" />
                            Newcomer
                          </Badge>
                        )}
                      </div>
                      {order.phoneNumber && <span className="text-xs text-gray-500">{order.phoneNumber}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <div className="space-y-1">
                      {order.items.map((item, index) => (
                        <div key={index} className="flex flex-col">
                          <div className="flex items-center space-x-2">
                            <span>{order.quantities[index]}x {item}</span>
                            {order.oatMilkItems?.includes(item) && (
                              <Badge variant="secondary" className="text-[10px] h-4">Oat Milk</Badge>
                            )}
                          </div>
                          {order.remarks && order.remarks[index] && (
                            <span className="text-xs text-gray-500 italic ml-4">
                              Remark: {order.remarks[index]}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-bold">
                    RM {order.total}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex flex-col">
                      <span>{timeStr}</span>
                      <span className="text-[10px]">{dateStr}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(order.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    {order.status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'preparing' })}
                        disabled={updateStatusMutation.isPending}
                        className="text-blue-600 hover:text-blue-700 border-blue-200"
                      >
                        Prepare
                      </Button>
                    )}
                    {order.status === 'preparing' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateStatusMutation.mutate({ id: order.id, status: 'completed' })}
                        disabled={updateStatusMutation.isPending}
                        className="text-green-600 hover:text-green-700 border-green-200"
                      >
                        Complete
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Barista Dashboard</h1>
          <p className="text-gray-600">Track and manage coffee orders in real-time</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => exportOrdersMutation.mutate()}
            disabled={exportOrdersMutation.isPending}
            variant="outline"
            className="bg-green-600 hover:bg-green-700 text-white border-none"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Excel
          </Button>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="w-4 h-4 mr-2" />
                Reset All Orders
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently clear all orders from the system, including order history. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => resetOrdersMutation.mutate()} className="bg-red-600 hover:bg-red-700">
                  Reset Now
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label: 'Active', val: activeOrders.length, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-100' },
          { label: 'Order History', val: historyOrders.length, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
          { label: 'Newcomers', val: newcomers.length, icon: Star, color: 'text-amber-600', bg: 'bg-amber-100' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center space-x-4">
            <div className={`${stat.bg} p-3 rounded-lg`}>
              <stat.icon className={stat.color} size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stat.val}</p>
              <p className="text-sm text-gray-500">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col sm:flex-row justify-between items-center gap-4">
          <Tabs defaultValue="active" className="w-full">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-4">
              <TabsList className="grid grid-cols-1 sm:grid-cols-3 w-full sm:w-auto h-auto p-1 bg-gray-100">
                <TabsTrigger value="active" className="py-2">Active ({activeOrders.length})</TabsTrigger>
                <TabsTrigger value="history" className="py-2">History ({historyOrders.length})</TabsTrigger>
                <TabsTrigger value="newcomers" className="py-2">Newcomers ({newcomers.length})</TabsTrigger>
              </TabsList>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <Input
                  placeholder="Search orders..."
                  className="pl-9 bg-white"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <TabsContent value="active" className="mt-0 border-none p-0 focus-visible:ring-0">
              <OrderTable ordersList={activeOrders} />
            </TabsContent>
            <TabsContent value="history" className="mt-0 border-none p-0 focus-visible:ring-0">
              <OrderTable ordersList={historyOrders} />
            </TabsContent>
            <TabsContent value="newcomers" className="mt-0 border-none p-0 focus-visible:ring-0">
              <OrderTable ordersList={newcomers} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
