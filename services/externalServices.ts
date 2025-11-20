
import { ChangeOrder } from '../types';

// --- CONFIGURATION ---
const QR_TIGER_API_KEY = '73115db0-162e-11f0-bf5b-7d951d34b638';

// --- QR CODE INTEGRATION ---

/**
 * Generates a QR code URL.
 * Attempts to use QR Tiger API first. If that fails (due to CORS/Network),
 * falls back to a standard reliable generator.
 */
export const generateQRCode = async (data: string): Promise<string> => {
  // 1. Try QR Tiger API
  try {
    const response = await fetch('https://api.qrtiger.com/api/campaign/', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${QR_TIGER_API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        qr: {
          size: 500,
          colorDark: "#0ea5e9", // Primary Blue
          logo: "scan_me",
          qrData: "pattern0",
          backgroundColor: "rgb(255,255,255)",
          transparentBkg: false,
          qrCategory: "url",
          text: data
        }
      })
    });

    if (response.ok) {
      const result = await response.json();
      // QR Tiger returns the URL in the 'url' field of the response
      if (result.url) {
        return result.url;
      }
      if (result.qrImage) {
          return result.qrImage; 
      }
    }
    console.warn("QR Tiger API didn't return a URL, switching to fallback.");
  } catch (error) {
    console.warn("QR Tiger API access failed (likely CORS), switching to fallback:", error);
  }

  // 2. Fallback: Reliable Public Generator
  // This ensures the user ALWAYS sees a QR code even if the API key fails
  return `https://api.qrserver.com/v1/create-qr-code/?size=400x400&color=0f172a&bgcolor=FFFFFF&data=${encodeURIComponent(data)}`;
};

// --- EMAIL INTEGRATION ---

/**
 * Generates a mailto link to open the default email client.
 * This allows sending emails without a backend server.
 */
export const generateEmailLink = (order: ChangeOrder, type: 'CLIENT' | 'MANAGER'): string => {
  const managerEmail = "mobilitybathworks@gmail.com"; 
  
  // Logic: If emailing client, To=Client, CC=Manager. If emailing manager, To=Manager.
  const to = type === 'CLIENT' ? order.clientEmail : managerEmail;
  const cc = type === 'CLIENT' ? managerEmail : '';
  
  const subject = `[ACTION REQ] Change Order #${order.id.slice(0, 6)} Approved`;
  
  const statusIcon = order.status === 'APPROVED' ? '✅' : '⚠️';

  const emailBody = `
${statusIcon} CHANGE ORDER TICKET #${order.id.slice(0, 6)}
=========================================

Project: ${order.title}
Date: ${new Date(order.createdAt).toLocaleDateString()}
Status: ${order.status}

SCOPE OF WORK
-------------
${order.description}

COST ESTIMATE
-------------
$${order.priceEstimate.toFixed(2)}

VIEW TICKET & PHOTOS:
https://scopesaver.app/approve/${order.id}

-----------------------------------------
Powered by ScopeSaver
  `.trim();

  // Construct the full mailto link
  let link = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;
  if (cc) link += `&cc=${cc}`;
  
  return link;
};
