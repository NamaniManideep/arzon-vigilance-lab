export const APPROVAL_WHATSAPP_NUMBER = '919121283638';
export const APPROVAL_WHATSAPP_DISPLAY = '+91 91212 83638';

export interface ApprovalWhatsAppDetails {
  fullName: string;
  email: string;
  mobileNumber?: string;
  degree?: string;
  collegeName?: string;
  graduationYear?: string;
  city?: string;
  cohort?: string;
  targetRole?: string;
  isDemoUpgrade?: boolean;
}

export function buildApprovalWhatsAppMessage(details: ApprovalWhatsAppDetails): string {
  const lines = [
    details.isDemoUpgrade
      ? 'Hello Admin, I have requested a Student upgrade from Free Demo on Arzon Vigilance Lab. Please approve my account.'
      : 'Hello Admin, I have completed my Student registration on Arzon Vigilance Lab. Please approve my account.',
    '',
    `Name: ${details.fullName.trim() || 'Student'}`,
    `Email: ${details.email.trim()}`,
  ];

  if (details.mobileNumber?.trim()) {
    lines.push(`Mobile: ${details.mobileNumber.trim()}`);
  }
  if (details.degree?.trim()) {
    lines.push(
      `Qualification: ${details.degree.trim()}${
        details.graduationYear?.trim() ? ` (${details.graduationYear.trim()})` : ''
      }`
    );
  }
  if (details.collegeName?.trim()) {
    lines.push(`College: ${details.collegeName.trim()}`);
  }
  if (details.city?.trim()) {
    lines.push(`City: ${details.city.trim()}`);
  }
  if (details.cohort?.trim()) {
    lines.push(`Batch / Cohort: ${details.cohort.trim()}`);
  }
  if (details.targetRole?.trim()) {
    lines.push(`Target Role: ${details.targetRole.trim()}`);
  }

  lines.push('', 'Thank you!');
  return lines.join('\n');
}

export function buildApprovalWhatsAppUrl(details: ApprovalWhatsAppDetails): string {
  const message = buildApprovalWhatsAppMessage(details);
  return `https://wa.me/${APPROVAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function openApprovalWhatsAppLink(details: ApprovalWhatsAppDetails): string {
  const url = buildApprovalWhatsAppUrl(details);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch {
    // Fallback button on the pending approval screen remains available
  }
  return url;
}
