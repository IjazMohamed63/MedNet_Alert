import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ClipboardList, CheckCircle, XCircle, Clock, Check } from 'lucide-react';

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

interface Order {
  _id: string;
  patientName: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

const PharmacyOrders: React.FC = () => {
  const { pharmacyToken } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await fetch('http://localhost:5035/api/pharmacy/orders', {
        headers: { Authorization: `Bearer ${pharmacyToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error('Error fetching pharmacy orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const res = await fetch(`http://localhost:5035/api/pharmacy/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pharmacyToken}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (err) {
      console.error('Error updating order status:', err);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading incoming orders...</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center">
        <ClipboardList className="w-6 h-6 mr-2 text-indigo-600" />
        Incoming Orders
      </h2>

      {orders.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No incoming orders yet.</p>
      ) : (
        <div className="space-y-6">
          {orders.map(order => (
            <div key={order._id} className="border border-gray-200 rounded-lg p-5">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">Order from {order.patientName}</h3>
                  <p className="text-sm text-gray-500">Placed on: {new Date(order.createdAt).toLocaleString()}</p>
                </div>
                <div className="mt-2 md:mt-0 flex items-center gap-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    order.status === 'Completed' ? 'bg-green-100 text-green-800' :
                    order.status === 'Accepted' ? 'bg-blue-100 text-blue-800' :
                    order.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {order.status === 'Completed' && <CheckCircle className="w-4 h-4 mr-1.5" />}
                    {order.status === 'Pending' && <Clock className="w-4 h-4 mr-1.5" />}
                    {order.status === 'Rejected' && <XCircle className="w-4 h-4 mr-1.5" />}
                    {order.status === 'Accepted' && <Check className="w-4 h-4 mr-1.5" />}
                    {order.status}
                  </span>
                  
                  {order.status === 'Pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => updateOrderStatus(order._id, 'Accepted')} className="px-3 py-1.5 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-sm font-medium">Accept</button>
                      <button onClick={() => updateOrderStatus(order._id, 'Rejected')} className="px-3 py-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200 text-sm font-medium">Reject</button>
                    </div>
                  )}
                  {order.status === 'Accepted' && (
                    <button onClick={() => updateOrderStatus(order._id, 'Completed')} className="px-4 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 text-sm font-medium">Mark Completed</button>
                  )}
                </div>
              </div>
              
              <div className="bg-gray-50 rounded p-4 border border-gray-100">
                <h4 className="font-semibold text-gray-700 mb-2">Items Ordered</h4>
                <ul className="space-y-2">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-800">{item.name} <span className="text-gray-500">x {item.quantity}</span></span>
                      <span className="font-medium">${(item.price * item.quantity).toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
                <div className="border-t mt-3 pt-2 flex justify-between font-bold text-gray-900">
                  <span>Total</span>
                  <span>${order.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PharmacyOrders;
