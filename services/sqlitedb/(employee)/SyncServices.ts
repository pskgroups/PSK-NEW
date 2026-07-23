/**
 * Employee module — table → primary key map (merged into SyncService).
 *
 * NOTE: Uncomment a table here ONLY after its CREATE TABLE exists locally
 * (otherwise pull-sync deletes would fail on a missing table).
 */
export const EMPLOYEE_TABLE_PRIMARY_KEYS: Record<string, string> = {
  // SHIFTDETAILS: "SHIFTDETAILSID",
  // MATRIXATDDETAIL: "MATRIXATDDETAILID",
  // EMPWEEK: "EMPWEEKID",
};
