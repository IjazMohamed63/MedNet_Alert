import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShoppingCart, Store, CheckCircle, Clock, XCircle, AlertTriangle } from 'lucide-react';

interface Medicine {
  _id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  manufacturer: string;
}

interface Pharmacy {
  _id: string;
  name: string;
  email: string;
  phone: string;
  location: { address: string };
  medicines: Medicine[];
}

interface CartItem extends Medicine {
  quantity: number;
}

interface Order {
  _id: string;
  pharmacyName: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: { name: string; quantity: number; price: number }[];
}

const PatientOrdering: React.FC = () => {
  const { userToken } = useAuth();
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPharmacies();
    fetchOrders();
  }, []);

  const fetchPharmacies = async () => {
    try {
      const res = await fetch('http://localhost:5035/api/pharmacies', {
        headers: { Authorization: `Bearer ${userToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPharmacies(data);
      }
    } catch (err) {
      console.error('Error fetching pharmacies:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await fetch('http://localhost:5035/api/user/orders', {
        headers: { Authorization: `Bearer ${userToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    }
  };

  const addToCart = (medicine: Medicine) => {
    setCart(prev => {
      const existing = prev.find(item => item._id === medicine._id);
      if (existing) {
        if (existing.quantity < medicine.stock) {
          return prev.map(item => item._id === medicine._id ? { ...item, quantity: item.quantity + 1 } : item);
        }
        return prev;
      }
      return [...prev, { ...medicine, quantity: 1 }];
    });
  };

  const removeFromCart = (medicineId: string) => {
    setCart(prev => prev.filter(item => item._id !== medicineId));
  };

  const placeOrder = async () => {
    if (!selectedPharmacy || cart.length === 0) return;
    try {
      const orderItems = cart.map(item => ({
        medicineId: item._id,
        name: item.name,
        quantity: item.quantity,
        price: item.price
      }));

      const res = await fetch('http://localhost:5035/api/user/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`
        },
        body: JSON.stringify({
          pharmacyId: selectedPharmacy._id,
          items: orderItems
        })
      });

      if (res.ok) {
        alert('Order placed successfully!');
        setCart([]);
        setSelectedPharmacy(null);
        fetchOrders();
        fetchPharmacies(); // refresh stock
      } else {
        const errData = await res.json();
        setError(errData.message || 'Failed to place order');
      }
    } catch (err) {
      setError('An error occurred while placing the order.');
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (loading) return <div className="p-8 text-center">Loading pharmacies...</div>;

  return (
    <div className="space-y-8">
      {/* Pharmacies List & Ordering */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
          <Store className="w-5 h-5 mr-2 text-indigo-600" />
          Order Medicines
        </h2>
        
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">{error}</div>}

        {!selectedPharmacy ? (
          <div>
            <h3 className="text-lg font-medium mb-3">Select a Pharmacy</h3>
            {pharmacies.length === 0 ? (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-lg flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2" />
                <p>No pharmacies are currently registered or available in the system.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pharmacies.map(p => (
                  <div key={p._id} className="border rounded-lg p-4 cursor-pointer hover:border-indigo-500 hover:shadow-md transition-all" onClick={() => setSelectedPharmacy(p)}>
                    <h4 className="font-semibold text-gray-800">{p.name}</h4>
                    <p className="text-sm text-gray-500">{p.location?.address || 'Address not available'}</p>
                    <p className="text-sm text-gray-500">{p.medicines?.length || 0} medicines available</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1">
              <button onClick={() => { setSelectedPharmacy(null); setCart([]); setError(''); }} className="text-indigo-600 hover:underline mb-4 text-sm font-medium">
                &larr; Back to Pharmacies
              </button>
              <h3 className="text-lg font-medium mb-3">Medicines at {selectedPharmacy.name}</h3>
              {!selectedPharmacy.medicines || selectedPharmacy.medicines.length === 0 ? (
                <p className="text-gray-500">This pharmacy has no medicines listed yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedPharmacy.medicines.map(med => (
                    <div key={med._id} className={`border rounded-lg p-4 ${med.stock === 0 ? 'bg-gray-50 opacity-70' : ''}`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-gray-800">{med.name}</h4>
                        <p className="text-sm text-gray-500">{med.category} • {med.manufacturer}</p>
                        <p className="text-lg font-bold text-indigo-600 mt-1">${med.price}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-medium ${med.stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {med.stock > 0 ? `In Stock: ${med.stock}` : 'Out of Stock'}
                        </p>
                        {med.stock > 0 && (
                          <button
                            onClick={() => addToCart(med)}
                            className="mt-2 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-md hover:bg-indigo-100 text-sm font-medium"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>

            {/* Cart Side */}
            <div className="w-full lg:w-80">
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 sticky top-4">
                <h3 className="text-lg font-semibold flex items-center mb-4">
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  Your Cart
                </h3>
                {cart.length === 0 ? (
                  <p className="text-gray-500 text-sm">Cart is empty.</p>
                ) : (
                  <>
                    <ul className="space-y-3 mb-4">
                      {cart.map(item => (
                        <li key={item._id} className="flex justify-between text-sm">
                          <div>
                            <span className="font-medium text-gray-800">{item.name}</span>
                            <div className="text-gray-500">Qty: {item.quantity} x ${item.price}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">${item.quantity * item.price}</span>
                            <button onClick={() => removeFromCart(item._id)} className="text-red-500 hover:text-red-700">&times;</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="border-t pt-3 flex justify-between font-bold text-gray-800 mb-4">
                      <span>Total:</span>
                      <span>${cartTotal.toFixed(2)}</span>
                    </div>
                    <button
                      onClick={placeOrder}
                      className="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
                    >
                      Place Order
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Order History */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
          <Clock className="w-5 h-5 mr-2 text-indigo-600" />
          Order History
        </h2>
        {orders.length === 0 ? (
          <p className="text-gray-500">No previous orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b text-gray-600 text-sm">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Pharmacy</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order._id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-sm font-medium">{order.pharmacyName}</td>
                    <td className="py-3 px-4 text-sm">${order.totalAmount.toFixed(2)}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        order.status === 'Completed' ? 'bg-green-100 text-green-800' :
                        order.status === 'Accepted' ? 'bg-blue-100 text-blue-800' :
                        order.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {order.status === 'Completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {order.status === 'Pending' && <Clock className="w-3 h-3 mr-1" />}
                        {order.status === 'Rejected' && <XCircle className="w-3 h-3 mr-1" />}
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientOrdering;
