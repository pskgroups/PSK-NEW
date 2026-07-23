/** Line-level pending qty from OMISSUEDETAIL (qty - appqty). */
export type StockIssuePendingQtySource = {
  PENDINGQTY?: string | number | null;
  pendingqty?: string | number | null;
};

export function getStockIssuePendingQty(
  item: StockIssuePendingQtySource | null | undefined
): number {
  if (!item) return 0;
  const raw = item.PENDINGQTY ?? item.pendingqty;
  if (raw === null || raw === undefined || raw === '') return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

export function hasStockIssueRemainingPendingQty(
  items: StockIssuePendingQtySource[]
): boolean {
  return items.some(item => getStockIssuePendingQty(item) > 0);
}

/**
 * Partial approvals set header APPSTATUS to APPROVED while line pending qty remains.
 * Show PENDING until every line's pending qty is 0.
 */
export function getStockIssueDisplayStatus(
  appStatus: string | undefined,
  items: StockIssuePendingQtySource[] = []
): string {
  const status = (appStatus ?? 'PENDING').toUpperCase();
  if (status === 'APPROVED' && hasStockIssueRemainingPendingQty(items)) {
    return 'PENDING';
  }
  return status;
}
