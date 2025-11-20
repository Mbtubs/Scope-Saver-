
import { ChangeOrder } from '../types';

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
