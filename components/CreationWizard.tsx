import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, PenTool, Mic, Check, ChevronRight, ArrowLeft, RefreshCw } from 'lucide-react';
import { GeminiAnalysisResult } from '../types';
import { analyzeChangeOrderScope } from '../services/geminiService';
import ReactSignatureCanvas from 'react-signature-canvas';

// Define steps
enum WizardStep {
  CAPTURE,
  ANNOTATE,
  DETAILS,
  PREVIEW
}

interface CreationWizardProps {
  onComplete: (data: any) => void;
  onCancel: () => void;
}

export const CreationWizard: React.FC<CreationWizardProps> = ({ onComplete, onCancel }) => {
  const [step, setStep] = useState<WizardStep>(WizardStep.CAPTURE);
  const [image, setImage] = useState<string | null>(null);
  const [annotatedImage, setAnnotatedImage] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<GeminiAnalysisResult | null>(null);
  const [manualPrice, setManualPrice] = useState<string>('');
  const [manualTitle, setManualTitle] = useState<string>('');
  const [manualDesc, setManualDesc] = useState<string>('');
  const [clientEmail, setClientEmail] = useState<string>('');
  
  // Capture the actual mime type the browser uses
  const [recordingMimeType, setRecordingMimeType] = useState<string>('');

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const annotationCanvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // -- STEP 1: CAPTURE --
  useEffect(() => {
    let stream: MediaStream | null = null;
    const startCamera = async () => {
      if (step === WizardStep.CAPTURE) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (err) {
          console.error("Camera access denied:", err);
        }
      }
    };
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [step]);

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setImage(dataUrl);
        setStep(WizardStep.ANNOTATE);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
     const file = e.target.files?.[0];
     if (file) {
         const reader = new FileReader();
         reader.onloadend = () => {
             setImage(reader.result as string);
             setStep(WizardStep.ANNOTATE);
         };
         reader.readAsDataURL(file);
     }
  };

  // -- STEP 2: ANNOTATE --
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    if (step === WizardStep.ANNOTATE && image && annotationCanvasRef.current) {
      const canvas = annotationCanvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.src = image;
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.lineWidth = 8; // Thick for visibility
          ctx.strokeStyle = '#ef4444'; // Red
        }
      };
    }
  }, [step, image]);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = annotationCanvasRef.current;
    if (canvas) {
        // Begin a new path so lines are disconnected
        const ctx = canvas.getContext('2d');
        ctx?.beginPath();
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !annotationCanvasRef.current) return;
    const canvas = annotationCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let x, y;

    if ('touches' in e) {
      x = (e.touches[0].clientX - rect.left) * (canvas.width / rect.width);
      y = (e.touches[0].clientY - rect.top) * (canvas.height / rect.height);
    } else {
      x = (e.nativeEvent.offsetX) * (canvas.width / rect.width);
      y = (e.nativeEvent.offsetY) * (canvas.height / rect.height);
    }

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const saveAnnotation = () => {
    if (annotationCanvasRef.current) {
      setAnnotatedImage(annotationCanvasRef.current.toDataURL('image/jpeg', 0.8));
      setStep(WizardStep.DETAILS);
    }
  };

  // -- STEP 3: DETAILS (VOICE + GEMINI) --
  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // Let the browser decide the best mimeType
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        // Store the actual mimeType the browser decided to use (e.g. audio/webm;codecs=opus)
        // fallback to audio/webm if not set immediately
        setRecordingMimeType(mediaRecorder.mimeType || 'audio/webm');

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          // Use the recorded mime type to create the Blob
          const type = mediaRecorder.mimeType || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type });
          setAudioBlob(audioBlob);
          
          // Create URL for preview
          const url = URL.createObjectURL(audioBlob);
          setAudioUrl(url);

          // Auto-trigger analysis with the correct type
          analyzeContent(audioBlob, type);
        };

        mediaRecorder.start();
        setIsRecording(true);
      } catch (err) {
        console.error("Mic access denied:", err);
        alert("Microphone access denied. Please enable permissions.");
      }
    }
  };

  const analyzeContent = async (audioBlob: Blob, mimeType: string) => {
    if (!annotatedImage) {
        console.error("Missing annotated image for analysis");
        return;
    }
    setIsAnalyzing(true);

    const reader = new FileReader();
    reader.readAsDataURL(audioBlob);
    reader.onloadend = async () => {
        const audioBase64 = reader.result as string;
        try {
            // Pass the correct mimeType to the service
            const result = await analyzeChangeOrderScope(annotatedImage, audioBase64, mimeType);
            
            setAnalysis(result);
            setManualTitle(result.title);
            setManualDesc(result.description);
            
            // Try to extract a number from the price range for the manual input
            const extractedPrice = result.suggestedPriceRange.match(/\d+/);
            if (extractedPrice) setManualPrice(extractedPrice[0]);

            // If we got the fallback error message, let user know
            if (result.title.includes("Error") || result.description.includes("Could not generate")) {
                alert("AI Analysis Note: " + result.description);
            }

        } catch (e) {
            console.error("Analysis failed", e);
            alert("Failed to analyze audio. Please fill details manually.");
        } finally {
            setIsAnalyzing(false);
        }
    }
  };

  // -- FINISH --
  const handleFinish = () => {
    onComplete({
      title: manualTitle,
      description: manualDesc,
      priceEstimate: parseFloat(manualPrice) || 0,
      clientEmail,
      annotatedImageUrl: annotatedImage,
      image: image,
      audioUrl: audioUrl
    });
  };

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col">
      <div className="bg-secondary text-white p-4 flex items-center justify-between">
        <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full"><ArrowLeft /></button>
        <h2 className="font-bold">
            {step === WizardStep.CAPTURE && "Step 1: Capture"}
            {step === WizardStep.ANNOTATE && "Step 2: Mark Area"}
            {step === WizardStep.DETAILS && "Step 3: Details"}
            {step === WizardStep.PREVIEW && "Step 4: Review"}
        </h2>
        <div className="w-10"></div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 relative">
        {/* Capture Step */}
        {step === WizardStep.CAPTURE && (
          <div className="h-full flex flex-col">
            <div className="flex-1 bg-black relative flex items-center justify-center overflow-hidden">
                <video ref={videoRef} autoPlay playsInline muted className="absolute w-full h-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
            </div>
            <div className="p-6 bg-secondary flex justify-center gap-8">
               <label className="flex flex-col items-center gap-2 text-white cursor-pointer">
                   <div className="w-12 h-12 rounded-full bg-slate-600 flex items-center justify-center">
                       <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                       <span className="text-xs">Upload</span>
                   </div>
               </label>
               <button onClick={captureImage} className="w-20 h-20 rounded-full border-4 border-white bg-primary-500 flex items-center justify-center shadow-lg hover:bg-primary-600 transition-colors">
                  <Camera size={32} className="text-white" />
               </button>
            </div>
          </div>
        )}

        {/* Annotate Step */}
        {step === WizardStep.ANNOTATE && (
          <div className="h-full flex flex-col bg-black items-center justify-center touch-none">
            <div className="relative max-w-full max-h-full">
                <canvas 
                    ref={annotationCanvasRef} 
                    className="max-w-full max-h-[80vh] touch-none"
                    onMouseDown={startDrawing}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onMouseMove={draw}
                    onTouchStart={startDrawing}
                    onTouchEnd={stopDrawing}
                    onTouchMove={draw}
                />
                <div className="absolute top-4 right-4 bg-black/50 p-2 rounded-lg text-white text-sm pointer-events-none">
                    Use your finger to circle the area
                </div>
            </div>
            <div className="absolute bottom-0 w-full p-4 bg-secondary flex justify-between items-center">
                <button onClick={() => setStep(WizardStep.CAPTURE)} className="text-white underline">Retake</button>
                <button onClick={saveAnnotation} className="bg-primary-500 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2">
                    Next <ChevronRight />
                </button>
            </div>
          </div>
        )}

        {/* Details Step */}
        {step === WizardStep.DETAILS && (
            <div className="p-6 space-y-6 max-w-lg mx-auto">
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                    <h3 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
                        <Mic size={18} /> Voice Assistant
                    </h3>
                    <p className="text-sm text-blue-700 mb-4">Record a voice note explaining the work. AI will transcribe it and fill in the details.</p>
                    
                    <div className="flex items-center gap-4">
                        <button 
                            onClick={toggleRecording}
                            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${isRecording ? 'bg-red-500 animate-pulse shadow-red-500/50' : 'bg-blue-500'}`}
                        >
                            <Mic className="text-white" size={24} />
                        </button>
                        <div className="flex-1">
                            {isRecording ? (
                                <span className="text-red-500 font-bold">Recording... Tap to stop</span>
                            ) : isAnalyzing ? (
                                <span className="text-blue-500 font-bold flex items-center gap-2">
                                    <RefreshCw className="animate-spin" size={16}/> AI Analyzing...
                                </span>
                            ) : analysis ? (
                                <span className="text-green-600 font-bold flex items-center gap-1"><Check size={16}/> Analysis Complete</span>
                            ) : (
                                <span className="text-gray-500">Tap mic to start</span>
                            )}
                        </div>
                    </div>
                    {audioUrl && <audio src={audioUrl} controls className="mt-4 w-full h-8" />}
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                        <input 
                            type="text" 
                            value={manualTitle} 
                            onChange={e => setManualTitle(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                            placeholder="e.g., Move Kitchen Outlet"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea 
                            rows={4}
                            value={manualDesc} 
                            onChange={e => setManualDesc(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                            placeholder="Describe the work to be done..."
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Price Estimate ($)</label>
                        <input 
                            type="number" 
                            value={manualPrice} 
                            onChange={e => setManualPrice(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                            placeholder="0.00"
                        />
                        {analysis && <p className="text-xs text-gray-500 mt-1">AI Suggested Range: {analysis.suggestedPriceRange}</p>}
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Client Email</label>
                        <input 
                            type="email" 
                            value={clientEmail} 
                            onChange={e => setClientEmail(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                            placeholder="client@example.com"
                        />
                    </div>
                </div>

                <button 
                    onClick={() => setStep(WizardStep.PREVIEW)} 
                    disabled={!manualTitle || !manualPrice}
                    className="w-full bg-primary-500 disabled:bg-gray-300 text-white py-4 rounded-lg font-bold text-lg shadow-md mt-8"
                >
                    Review Ticket
                </button>
            </div>
        )}

        {/* Preview Step */}
        {step === WizardStep.PREVIEW && (
            <div className="p-6 max-w-lg mx-auto space-y-6">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                    <h3 className="font-bold text-lg text-slate-800 mb-2">{manualTitle}</h3>
                    {annotatedImage && <img src={annotatedImage} className="w-full rounded-lg mb-4 bg-gray-100" />}
                    <div className="space-y-2 text-sm">
                        <p><span className="font-semibold">Description:</span> {manualDesc}</p>
                        <p><span className="font-semibold">Estimate:</span> ${manualPrice}</p>
                        <p><span className="font-semibold">Client:</span> {clientEmail}</p>
                    </div>
                </div>
                
                <div className="flex gap-4">
                    <button onClick={() => setStep(WizardStep.DETAILS)} className="flex-1 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700">
                        Edit
                    </button>
                    <button onClick={handleFinish} className="flex-1 py-3 bg-primary-500 text-white rounded-lg font-bold shadow-md">
                        Generate Ticket
                    </button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};