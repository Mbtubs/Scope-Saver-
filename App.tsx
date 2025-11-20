
import React, { useState, useCallback, useEffect } from 'react';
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

  // Handle Incoming QR Code Scans (URL Parameters)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const orderId = params.get('orderId');

    if (action === 'approve' && orderId) {
      // Try to find the order in current state
      const existingOrder = orders.find(o => o.id === orderId);

      if (existingOrder) {
        setSelectedOrder(existingOrder);
        setView('APPROVE');
      } else {
        // HYDRATE FROM URL (For cross-device demo)
        // Since we don't have a backend, if opened on a client's phone, 
        // we reconstruct the order from the URL parameters.
        const title = params.get('title') || 'Incoming Change Order';
        const price = parseFloat(params.get('price') || '0');
        const desc = params.get('desc') || 'Details provided on site.';

        const hydratedOrder: ChangeOrder = {
           id: orderId,
           title: title,
           description: desc,
           priceEstimate: price,
           clientEmail: '',
           status: ChangeOrderStatus.PENDING_APPROVAL,
           createdAt: Date.now(),
           imageUrl: '', // Images are too big for URL params, usually loaded from DB
           transcription: ''
        };
        
        setSelectedOrder(hydratedOrder);
        setView('APPROVE');
      }
    }
  }, [orders.length]); // Run once or when orders change slightly, but mainly on mount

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
      
      // Update locally
      const exists = orders.some(o => o.id === selectedOrder.id);
      if (exists) {
          setOrders(orders.map(o => o.id === selectedOrder.id ? updatedOrder : o));
      } else {
          // If it was hydrated from URL, add it to local state
          setOrders([updatedOrder, ...orders]);
      }
      
      setSelectedOrder(updatedOrder);
    }
  };

  const handleCloseApproval = () => {
    // Clear URL params so refresh doesn't re-trigger approval
    if (window.history.pushState) {
        const newurl = window.location.protocol + "//" + window.location.host + window.location.pathname;
        window.history.pushState({path:newurl},'',newurl);
    }
    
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
