import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { CreationWizard } from './components/CreationWizard';
import { ClientApprovalView } from './components/ClientApprovalView';
import { ChangeOrder, ChangeOrderStatus } from './types';
import { v4 as uuidv4 } from 'uuid';

function App() {
  const [view, setView] = useState<'DASHBOARD' | 'CREATE' | 'APPROVE'>('DASHBOARD');
  const [orders, setOrders] = useState<ChangeOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<ChangeOrder | null>(null);

  const handleCreateNew = () => {
    setView('CREATE');
  };

  const handleOrderComplete = (data: any) => {
    const newOrder: ChangeOrder = {
      id: uuidv4(),
      title: data.title,
      description: data.description,
      priceEstimate: data.priceEstimate,
      clientEmail: data.clientEmail,
      imageUrl: data.image,
      annotatedImageUrl: data.annotatedImageUrl,
      audioUrl: data.audioUrl,
      transcription: "", // In a real app, we'd store the full transcription
      status: ChangeOrderStatus.PENDING_APPROVAL,
      createdAt: Date.now()
    };

    setOrders([newOrder, ...orders]);
    // Automatically open the approval view for demo purposes
    setSelectedOrder(newOrder);
    setView('APPROVE');
  };

  const handleCancelCreate = () => {
    setView('DASHBOARD');
  };

  const handleViewOrder = (order: ChangeOrder) => {
    setSelectedOrder(order);
    setView('APPROVE');
  };

  const handleSignOrder = (signature: string) => {
    if (selectedOrder) {
      const updatedOrder = {
        ...selectedOrder,
        status: ChangeOrderStatus.APPROVED,
        clientSignature: signature
      };
      
      setOrders(orders.map(o => o.id === selectedOrder.id ? updatedOrder : o));
      setSelectedOrder(updatedOrder);
      
      // Simulate email sending
      console.log(`Sending email to ${updatedOrder.clientEmail} and manager...`);
    }
  };

  const handleCloseApproval = () => {
    setSelectedOrder(null);
    setView('DASHBOARD');
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {view === 'DASHBOARD' && (
        <>
          <Header onHome={() => setView('DASHBOARD')} />
          <Dashboard 
            orders={orders} 
            onCreateNew={handleCreateNew} 
            onViewOrder={handleViewOrder}
          />
        </>
      )}

      {view === 'CREATE' && (
        <CreationWizard 
          onComplete={handleOrderComplete} 
          onCancel={handleCancelCreate} 
        />
      )}

      {view === 'APPROVE' && selectedOrder && (
        <ClientApprovalView 
          order={selectedOrder} 
          onSign={handleSignOrder}
          onClose={handleCloseApproval}
        />
      )}
    </div>
  );
}

export default App;