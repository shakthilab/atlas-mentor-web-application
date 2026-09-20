export interface PayoutStatusConfig {
  label: string;
  badgeClass: string;
  description: string;
}

/**
 * Centralized ClientPayoutStatus mapping.
 * Handles the backend naming quirk: `ACCEPTED` backend status actually means the dispute was
 * accepted by the partner -> payout resolved with no payout (displays as "Rejected" / "Dispute Accepted").
 */
export const PAYOUT_STATUS_MAP: Record<string, PayoutStatusConfig> = {
  PENDING: {
    label: 'Pending',
    badgeClass: 'pending',
    description: 'Awaiting initial assignment or review'
  },
  AMOUNT_ASSIGNED: {
    label: 'Amount Assigned',
    badgeClass: 'active',
    description: 'An initial referral commission was assigned'
  },
  PARTIAL_PAID: {
    label: 'Partially Paid',
    badgeClass: 'active',
    description: 'Partial payout recorded'
  },
  PAID: {
    label: 'Paid',
    badgeClass: 'paid',
    description: 'Payout fully disbursed'
  },
  DISPUTE: {
    label: 'Under dispute',
    badgeClass: 'overdue',
    description: 'Payout amount flagged for review'
  },
  COUNTERED: {
    label: 'Counter-offer Pending',
    badgeClass: 'countered',
    description: 'Partner proposed a counter-amount'
  },
  ACCEPTED: {
    label: 'Dispute Accepted',
    badgeClass: 'rejected',
    description: 'Dispute accepted; no payout disbursed'
  },
  REJECTED: {
    label: 'Dispute Rejected',
    badgeClass: 'rejected',
    description: 'Dispute rejected'
  }
};

export function getPayoutStatusConfig(status?: string, payment?: { acceptedAt?: string | null; acceptedBy?: any; rawStatus?: string; payoutStatus?: string } | null): PayoutStatusConfig {
  const normalized = (status || (payment?.rawStatus || payment?.payoutStatus) || '').trim().toUpperCase();
  if (payment?.acceptedAt || payment?.acceptedBy) {
    if (normalized !== 'PAID' && normalized !== 'REJECTED') {
      return {
        label: 'Amount Accepted',
        badgeClass: 'paid',
        description: 'Partner accepted the assigned amount'
      };
    }
  }
  if (!normalized) return PAYOUT_STATUS_MAP['PENDING'];
  return PAYOUT_STATUS_MAP[normalized] || {
    label: normalized.replace(/_/g, ' '),
    badgeClass: 'pending',
    description: ''
  };
}

export function getPayoutDisplayStatus(status?: string, payment?: { acceptedAt?: string | null; acceptedBy?: any; rawStatus?: string; payoutStatus?: string } | null): string {
  return getPayoutStatusConfig(status, payment).label;
}

export function getPayoutBadgeClass(status?: string, payment?: { acceptedAt?: string | null; acceptedBy?: any; rawStatus?: string; payoutStatus?: string } | null): string {
  return getPayoutStatusConfig(status, payment).badgeClass;
}

/**
 * Shared helper function to determine if a payout is a Lead Validity Dispute (no amount assigned)
 * or an Amount Dispute (amount assigned).
 *
 * Bases decision strictly on whether an amount has ever actually been assigned (assignedAmount > 0),
 * NOT on current status label (e.g. PENDING vs DISPUTE vs REJECTED).
 */
export function isLeadValidityPayout(payment?: { assignedAmount?: number | null } | null): boolean {
  if (!payment) return true;
  const amt = payment.assignedAmount;
  return amt == null || amt <= 0;
}

/**
 * Shared helper function to check if a payout has an active dispute or counter offer.
 * Active dispute status takes precedence over assignedAmount in state determination.
 */
export function hasActiveDispute(payment?: { rawStatus?: string; payoutStatus?: string } | null): boolean {
  if (!payment) return false;
  const st = (payment.rawStatus || payment.payoutStatus || '').toUpperCase();
  return st === 'DISPUTE' || st === 'COUNTERED';
}

/**
 * Shared helper function to determine if a payout is genuinely pending assignment (no active dispute and no assigned amount).
 */
export function isPendingAssignment(payment?: { assignedAmount?: number | null; rawStatus?: string; payoutStatus?: string; acceptedAt?: string | null; acceptedBy?: any } | null): boolean {
  if (!payment) return true;
  if (hasActiveDispute(payment)) {
    return false;
  }
  if ((payment as any).acceptedAt || (payment as any).acceptedBy) {
    return false;
  }
  const st = (payment.rawStatus || payment.payoutStatus || '').toUpperCase();
  if (st === 'AMOUNT_ASSIGNED' || st === 'PARTIAL_PAID' || st === 'PAID' || st === 'ACCEPTED' || st === 'REJECTED') {
    return false;
  }
  const amt = payment.assignedAmount;
  return amt == null || amt <= 0;
}

/**
 * Shared helper function to determine whether the decision banner should render for a payout.
 * Returns false if payout has been accepted (acceptedAt/acceptedBy or ACCEPTED/PAID status).
 * Prioritizes payoutStatus (active disputes ALWAYS render decision banner) before inspecting assignedAmount.
 */
export function shouldShowDecisionBanner(payment?: { assignedAmount?: number | null; rawStatus?: string; payoutStatus?: string; acceptedAt?: string | null; acceptedBy?: any } | null, isAdminView?: boolean): boolean {
  if (!payment) return false;
  if ((payment as any).acceptedAt || (payment as any).acceptedBy) {
    return false;
  }
  const st = (payment.rawStatus || payment.payoutStatus || '').toUpperCase();
  if (st === 'PAID' || st === 'ACCEPTED') {
    return false;
  }
  if (st === 'DISPUTE' || st === 'COUNTERED') {
    return true;
  }
  if (isAdminView) {
    return false;
  }
  const amt = payment.assignedAmount;
  const hasAmt = amt != null && amt > 0;
  return hasAmt || st === 'AMOUNT_ASSIGNED' || st === 'PARTIAL_PAID' || st === 'REJECTED';
}

/**
 * Shared helper function to compute live Stage Display text from actual paid/balance/assigned figures.
 * Prevents stale string text (e.g. from obsolete paymentStageDisplay backend fields) from drifting out of sync.
 */
export function getPayoutStageDisplay(payment?: {
  assignedAmount?: number | null;
  paidAmount?: number | null;
  balanceAmount?: number | null;
  rawStatus?: string;
  payoutStatus?: string;
  acceptedAt?: string | null;
  acceptedBy?: any;
  currencySymbol?: string;
  paidCurrencySymbol?: string;
} | null): string {
  if (!payment) return 'Pending Assignment';

  const rawSt = (payment.rawStatus || payment.payoutStatus || '').toUpperCase();
  const symbol = payment.currencySymbol || payment.paidCurrencySymbol || '₹';
  const assigned = payment.assignedAmount ?? 0;
  const paid = payment.paidAmount ?? 0;
  const balance = payment.balanceAmount ?? (assigned > 0 ? Math.max(0, assigned - paid) : 0);

  const fmt = (val: number) => `${symbol}${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  if (rawSt === 'DISPUTE') return 'Under Dispute';
  if (rawSt === 'COUNTERED') return 'Counter-Offer Pending';
  if (rawSt === 'REJECTED') return 'Dispute Rejected';

  if (rawSt === 'PAID' || (assigned > 0 && paid >= assigned && balance <= 0)) {
    const totalVal = assigned > 0 ? assigned : paid;
    return `Fully Paid: ${fmt(paid)} Of ${fmt(totalVal)}`;
  }

  if (paid > 0 && balance > 0) {
    const totalVal = assigned > 0 ? assigned : (paid + balance);
    return `Partial Paid: ${fmt(paid)} Of ${fmt(totalVal)}`;
  }

  if (payment.acceptedAt || payment.acceptedBy || rawSt === 'ACCEPTED') {
    return `Amount Accepted: ${fmt(assigned)}`;
  }

  if (assigned > 0 || rawSt === 'AMOUNT_ASSIGNED') {
    return `Amount Assigned: ${fmt(assigned)}`;
  }

  return 'Pending Assignment';
}
