
import React from 'react';
import { ChangeOrder, ChangeOrderStatus } from '../types';
import { Plus, DollarSign, FileCheck, Clock, Mail } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { generateEmailLink } from '../services/externalServices';

interface DashboardProps {
  orders: ChangeOrder[];
  onCreateNew: () => void;
  onViewOrder: (order: ChangeOrder) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ orders, onCreateNew, onViewOrder }) => {
  const totalRecovered = orders
    .filter(o => o.status === ChangeOrderStatus.APPROVED)
    .reduce((acc, curr) => acc + curr.priceEstimate, 0);

  const pendingCount = orders.filter(o => o.status === ChangeOrderStatus.PENDING_APPROVAL).length;

  const chartData = [
    { name: 'Pending', value: orders.filter(o => o.status === ChangeOrderStatus.PENDING_APPROVAL).reduce((a,c) => a + c.priceEstimate, 0) },
    { name: 'Approved', value: totalRecovered },
    { name: 'Rejected', value: orders.filter(o => o.status === ChangeOrderStatus.REJECTED).reduce((a,c) => a + c.priceEstimate, 0) },
  ];

  const COLORS = ['#f59e0b', '#22c55e', '#ef4444'];

  const handleEmailClick = (e: React.MouseEvent, order: ChangeOrder) => {
      e.stopPropagation();
      // Open in new tab to avoid navigating app away, most browsers handle mailto fine this way
      window.open(generateEmailLink(order, 'CLIENT'), '_blank');
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <span className="text-gray-500 text-sm font-medium mb-2 flex items-center gap-2"><DollarSign size={16}/> Recovered Revenue</span>
          <span className="text-3xl font-bold text-slate-800">${totalRecovered.toLocaleString()}</span>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <span className="text-gray-500 text-sm font-medium mb-2 flex items-center gap-2"><Clock size={16}/> Pending Approval</span>
          <span className="text-3xl font-bold text-slate-800">{pendingCount}</span>
        </div>
        <div className="bg-gradient-to-br from-primary-500 to-primary-600 p-6 rounded-xl shadow-md flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity" onClick={onCreateNew}>
            <div className="flex flex-col items-center text-white">
                <Plus size={32} className="mb-2" />
                <span className="font-bold">New Change Order</span>
            </div>
        </div>
      </div>

      {/* Chart */}
      {orders.length > 0 && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-64">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Revenue Impact</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical">
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={80} tick={{fontSize: 12}} />
                <Tooltip formatter={(value: number) => `$${value}`} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={32}>
                    {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent Orders List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-800">Recent Tickets</h3>
        {orders.length === 0 ? (
            <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                No change orders yet. Create one to start tracking scope creep!
            </div>
        ) : (
            <div className="grid gap-3">
                {orders.map(order => (
                    <div key={order.id} onClick={() => onViewOrder(order)} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer flex items-center justify-between group">
                        <div className="flex items-center gap-4">
                            {order.annotatedImageUrl ? (
                                <img src={order.annotatedImageUrl} alt="Thumbnail" className="w-16 h-16 object-cover rounded-md bg-gray-100" />
                            ) : (
                                <div className="w-16 h-16 bg-gray-100 rounded-md flex items-center justify-center text-gray-400">
                                    <FileCheck size={24} />
                                </div>
                            )}
                            <div>
                                <h4 className="font-bold text-slate-800">{order.title}</h4>
                                <p className="text-sm text-gray-500 truncate max-w-[200px]">{order.description}</p>
                                <span className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <span className="font-bold text-slate-700">${order.priceEstimate}</span>
                            <div className="flex items-center gap-2">
                                {order.status === ChangeOrderStatus.APPROVED && (
                                    <button onClick={(e) => handleEmailClick(e, order)} className="p-1 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-colors" title="Send Email">
                                        <Mail size={16} />
                                    </button>
                                )}
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                    order.status === ChangeOrderStatus.APPROVED ? 'bg-green-100 text-green-700' :
                                    order.status === ChangeOrderStatus.REJECTED ? 'bg-red-100 text-red-700' :
                                    'bg-yellow-100 text-yellow-700'
                                }`}>
                                    {order.status.replace('_', ' ')}
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};
