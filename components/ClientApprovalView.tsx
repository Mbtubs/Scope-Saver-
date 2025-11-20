
import React, { useRef, useMemo, useState, useEffect } from 'react';
import { ChangeOrder, ChangeOrderStatus } from '../types';
import ReactSignatureCanvas from 'react-signature-canvas';
import { CheckCircle, PenTool, Mail, ArrowLeft, Share2, Link as LinkIcon, Settings } from 'lucide-react';
import { generateEmailLink } from '../services/externalServices';
import QRCode from 'react-qr-code';

interface ClientApprovalViewProps {
  order: ChangeOrder;
  onSign: (signature: string) => void;
  onClose: () => void;
}

export const ClientApprovalView: React.FC<ClientApprovalViewProps> = ({ order, onSign, onClose }) => {
  const sigPad = useRef<ReactSignatureCanvas>(null);
  const [showSettings, setShowSettings] = useState(false);

  // State for the Base URL so the user can edit it if the auto-detection is wrong (common in dev)
  const [baseUrl, setBaseUrl] = useState<string>(() => {
    const current = window.location.href.split('?')[0];
    // If we are in a preview/iframe environment (blob, srcdoc), use a safe placeholder
    if (!current.startsWith('http') || current.includes('about') || current.includes('blob')) {
        return 'https://example.com';
    }
    return current;
  });

  // Calculate QR value based on the editable base URL
  const qrValue = useMemo(() => {
    // Ensure no trailing slash
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;

    const params = new URLSearchParams({
      orderId: order.id,
      action: 'approve',
      title: order.title,
      price: order.priceEstimate.toString(),
      // Truncate description to keep QR code scan fast
      desc: (order.description || "").substring(0, 50) + "..." 
    });
    
    return `${cleanBase}?${params.toString()}`;
  }, [order.id, order.title, order.priceEstimate, order.description, baseUrl]);

  const clearSig = () => {
    sigPad.current?.clear();
  };

  const submitSig = () => {
    if (sigPad.current && !sigPad.current.isEmpty()) {
      onSign(sigPad.current.getTrimmedCanvas().toDataURL('image/png'));
      
      // UX: Small delay then try to open email automatically
      setTimeout(() => {
        const shouldEmail = window.confirm("Change Order Signed! Open email app to send receipt to client?");
        if (shouldEmail) {
             sendEmail('CLIENT');
        }
      }, 500);
    }
  };

  const sendEmail = (type: 'CLIENT' | 'MANAGER') => {
      const link = generateEmailLink(order, type);
      window.open(link, '_blank');
  };

  // APPROVED STATE VIEW
  if (order.status === ChangeOrderStatus.APPROVED) {
      return (
          <div className="fixed inset-0 bg-white z-50 flex flex-col items-center justify-center p-8 text-center space-y-6 animate-in fade-in duration-300 overflow-y-auto">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle size={64} className="text-green-500" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-slate-800 mb-2">Approved!</h2>
                <p className="text-gray-600">Change Order #{order.id.slice(0,6)} is authorized.</p>
              </div>
              
              <div className="p-4 bg-gray-50 rounded-xl w-full max-w-sm mx-auto border border-gray-200 shadow-inner">
                  <p className="text-xs text-gray-400 uppercase font-bold mb-2 tracking-wider">Client Signature</p>
                  {order.clientSignature && (
                      <img src={order.clientSignature} alt="Signature" className="h-16 mx-auto mix-blend-multiply" />
                  )}
                  <p className="text-xs text-gray-400 mt-2 border-t border-gray-200 pt-2">Signed: {new Date().toLocaleString()}</p>
              </div>

              <div className="w-full max-w-sm pt-4 space-y-3">
                  <div className="bg-blue-50 p-4 rounded-lg text-left text-sm text-blue-800 mb-4">
                      <strong>Note:</strong> Clicking the buttons below will open your email app (Outlook, Mail, Gmail) with the receipt pre-filled. You just need to hit Send.
                  </div>
                  <button onClick={() => sendEmail('CLIENT')} className="flex items-center justify-center gap-3 w-full py-4 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:bg-blue-700 transition-colors">
                      <Mail size={20} /> Email Client Receipt
                  </button>
                  <button onClick={() => sendEmail('MANAGER')} className="flex items-center justify-center gap-3 w-full py-4 bg-white border-2 border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors">
                      <Share2 size={20} /> Forward to Manager
                  </button>
              </div>

              <button onClick={onClose} className="mt-8 text-gray-400 font-medium hover:text-gray-600 underline decoration-dotted pb-8">Return to Dashboard</button>
          </div>
      );
  }

  // PENDING STATE VIEW
  return (
    <div className="fixed inset-0 bg-slate-50 z-50 overflow-y-auto pb-safe animate-in slide-in-from-bottom-4 duration-300">
      <div className="bg-white shadow-sm p-4 sticky top-0 z-10 flex items-center border-b border-gray-100">
        <button onClick={onClose} className="p-2 -ml-2 text-gray-500 hover:bg-gray-100 rounded-full">
             <ArrowLeft size={20} />
        </button>
        <h2 className="font-bold text-lg ml-2">Approval Request</h2>
      </div>

      <div className="p-6 max-w-md mx-auto space-y-6">
        {/* QR Code Section */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 flex flex-col items-center text-center transition-all">
            <div className="flex items-center gap-2 mb-4 text-primary-600">
                <Share2 size={16} />
                <span className="text-xs uppercase tracking-wide font-bold">Client Scan</span>
            </div>
            
            {/* QR Code Container */}
            <div className="bg-white p-4 rounded-xl border-2 border-slate-100 shadow-sm flex flex-col items-center justify-center">
                <div style={{ height: "auto", margin: "0 auto", maxWidth: 200, width: "100%" }}>
                    <QRCode
                        size={256}
                        style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                        value={qrValue}
                        viewBox={`0 0 256 256`}
                        bgColor="#FFFFFF"
                        fgColor="#000000"
                        level="L"
                    />
                </div>
            </div>
            
            <p className="text-sm text-gray-500 mt-4 max-w-[250px]">
                Scan with client's phone to view and sign.
            </p>

            {/* Settings Toggle */}
            <button 
                onClick={() => setShowSettings(!showSettings)}
                className="mt-4 text-xs text-gray-400 flex items-center gap-1 hover:text-gray-600"
            >
                <Settings size={12} />
                {showSettings ? "Hide Settings" : "Link Settings (Fix Broken QR)"}
            </button>

            {/* Config Panel for QR Link */}
            {showSettings && (
                <div className="mt-4 w-full bg-slate-50 p-4 rounded-lg text-left border border-slate-200">
                    <label className="block text-xs font-bold text-gray-600 mb-1">App Link (Where QR points to):</label>
                    <input 
                        type="text" 
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        className="w-full text-xs p-2 border border-gray-300 rounded mb-2 font-mono text-gray-700"
                        placeholder="https://..."
                    />
                    <p className="text-[10px] text-gray-500 leading-tight">
                        <strong>Why is my link broken?</strong> If you are testing locally or in a preview, the default link might not work on a phone. 
                        <br/><br/>
                        1. <strong>Deployed?</strong> Enter your website URL (e.g., https://myapp.vercel.app).
                        <br/>
                        2. <strong>Localhost?</strong> Enter your computer's IP (e.g., http://192.168.1.5:3000).
                    </p>
                </div>
            )}
            
            {!showSettings && (
                 <div className="mt-2 w-full overflow-hidden">
                    <p className="text-[10px] text-gray-300 truncate">{qrValue}</p>
                 </div>
            )}
        </div>

        {/* Order Details */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <div className="flex justify-between items-start mb-4 pb-4 border-b border-gray-100">
                <div>
                    <h3 className="font-bold text-xl text-slate-800">{order.title}</h3>
                    <span className="text-xs text-gray-400 font-mono">#{order.id.slice(0,8)}</span>
                </div>
                <div className="text-right">
                    <span className="block text-2xl font-bold text-slate-800">${order.priceEstimate}</span>
                    <span className="text-xs text-gray-500">Estimate</span>
                </div>
            </div>
            
            {order.annotatedImageUrl && (
                <div className="mb-4 rounded-xl overflow-hidden border border-gray-100 relative">
                    <div className="absolute top-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded backdrop-blur-sm">Scope Area</div>
                    <img src={order.annotatedImageUrl} alt="Scope" className="w-full" />
                </div>
            )}

            <div className="bg-slate-50 p-4 rounded-lg">
                <p className="text-slate-700 text-sm leading-relaxed font-medium">
                    "{order.description}"
                </p>
            </div>
        </div>

        {/* Signature Pad */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <h4 className="font-bold text-sm text-gray-700 mb-3 flex items-center gap-2">
                <PenTool size={16} className="text-primary-500" /> Client Signature
            </h4>
            <div className="border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 touch-none relative overflow-hidden">
                <ReactSignatureCanvas 
                    ref={sigPad} 
                    penColor="black"
                    canvasProps={{className: 'w-full h-48'}} 
                />
                <div className="absolute top-2 right-2 pointer-events-none opacity-20">
                    <PenTool size={24} />
                </div>
                <div className="absolute bottom-2 right-2">
                     <button onClick={clearSig} className="text-xs text-red-500 font-bold bg-white px-3 py-1.5 rounded-lg border border-red-100 shadow-sm hover:bg-red-50">Clear Signature</button>
                </div>
            </div>
            <p className="text-xs text-gray-400 mt-3 text-center">
                By signing, I authorize the work described above at the estimated cost.
            </p>
        </div>

        {/* Actions */}
        <div className="flex gap-4 pt-2 pb-12">
             <button onClick={onClose} className="flex-1 py-4 rounded-xl border-2 border-gray-200 font-bold text-gray-500 hover:bg-gray-50 transition-colors">
                Cancel
             </button>
             <button onClick={submitSig} className="flex-1 py-4 rounded-xl bg-primary-600 text-white font-bold shadow-xl hover:bg-primary-700 transition-all transform active:scale-95 flex items-center justify-center gap-2">
                <CheckCircle size={20} />
                Approve & Sign
             </button>
        </div>
      </div>
    </div>
  );
};
