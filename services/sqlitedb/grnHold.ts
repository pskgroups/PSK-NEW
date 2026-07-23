/**
 * Held-GRN persistence helper.
 *
 * A "held" (paused) GRN is stored as a partial row in the existing GRN_POST
 * tables with grnstatus='HOLD'. Only the fields collected up to the current
 * wizard step are populated; every not-yet-reached field is stored as NULL.
 *
 * Because syncstatus=0, the row is picked up by runForceSync and pushed to the
 * ERP via create-grn with a hold flag (see forceSyncFunc.ts). On a successful
 * push the row is marked syncstatus=1 but KEPT locally so the engineer can
 * resume it offline. Resuming clears syncstatus back to 0 (dirty) so the next
 * hold/submit re-pushes it. Final submit removes the held rows entirely.
 */
import { db } from './db';

/** GRN_POST business columns (excludes hold meta + syncstatus/lastsynced). */
export const GRN_POST_BUSINESS_COLUMNS = [
  'grnbasicid', 'projid', 'branchid', 'po', 'partyid', 'refno', 'refdate', 'locid',
  'modeoftransports', 'vchno', 'drivername', 'registration_date', 'owner_name',
  'vehicle_category', 'permanent_address', 'grossvalidation', 'remarks', 'docdate',
  'created_by', 'created_on', 'drivermobile', 'weighgross', 'weightare', 'weighnet',
  'ewaybillno', 'ewayvalidupto', 'ewaydocupload', 'ewaydocuploadfilename',
  'cordelpname', 'cordelpmobno', 'corsendby', 'corsenloc', 'correcpdt', 'correctime',
  'correcvby', 'corsername', 'cortrackno', 'corawbno', 'corconsno', 'idprftype', 'idprfno',
  'gstno', 'ewaybilldate',
] as const;

const GRN_POST_HOLD_META = ['grnstatus', 'holdreason', 'holdstep', 'holditemindex', 'heldby', 'heldon', 'holdsnapshot'] as const;

export const GRN_DETAILS_COLUMNS = [
  'grnbasicid', 'refdno', 'podate', 'itemid', 'itembrand', 'itemcolor', 'itemsize',
  'unit', 'pcf', 'pendqty', 'dcqty', 'rejqty', 'refdetailid', 'qclocid', 'reclocdetailid', 'qc',
] as const;

export const GRN_DOCUMENT_COLUMNS = [
  'grndocdetailid', 'grnbasicid', 'docupload', 'docuploadfilename', 'docdesc',
] as const;

type Row = Record<string, string | number | null | undefined>;

export interface SaveHeldGrnInput {
  grnbasicid: string;
  holdreason: string;
  holdstep: string;
  holditemindex: number;
  heldby: string;
  heldon: string; // ISO string
  /** GRN_POST business fields collected so far; unreached fields omitted -> stored NULL. */
  basic: Row;
  /** Partial detail rows (one per selected item so far). */
  details?: Row[];
  /** Partial document rows collected so far. */
  documents?: Row[];
  /**
   * FULL wizard snapshot (JSON string): route params + every screen field +
   * the complete selected-items list. Restored verbatim on resume so nothing
   * captured before the hold is lost.
   */
  holdsnapshot?: string;
}

/** Coerce undefined -> null so partial (unreached) fields persist as SQL NULL. */
const nz = (v: Row[string]): string | number | null => (v === undefined ? null : v);

/**
 * Insert or replace a held GRN (basic + details + documents) as a single
 * transaction. Existing detail/document rows for this grnbasicid are cleared
 * first so a re-hold after resume reflects the latest wizard state.
 */
export function saveHeldGrn(input: SaveHeldGrnInput): void {
  const { grnbasicid } = input;

  const basicValues: Row = {
    ...input.basic,
    grnbasicid,
    grnstatus: 'HOLD',
    holdreason: input.holdreason,
    holdstep: input.holdstep,
    holditemindex: String(input.holditemindex ?? 0),
    heldby: input.heldby,
    heldon: input.heldon,
    holdsnapshot: input.holdsnapshot ?? null,
  };

  const columns = [...GRN_POST_BUSINESS_COLUMNS, ...GRN_POST_HOLD_META];
  const placeholders = columns.map(() => '?').join(', ');
  const values = columns.map((c) => nz(basicValues[c]));

  db.execSync('BEGIN IMMEDIATE');
  try {
    db.runSync(
      `INSERT OR REPLACE INTO GRN_POST (${columns.join(', ')}, syncstatus, lastsynced)
       VALUES (${placeholders}, 0, CURRENT_TIMESTAMP)`,
      values as (string | number | null)[]
    );

    // Rewrite detail rows for this GRN.
    db.runSync('DELETE FROM GRN_DETAILS_POST WHERE grnbasicid = ?', [grnbasicid]);
    for (const d of input.details ?? []) {
      const row: Row = { ...d, grnbasicid };
      const vals = GRN_DETAILS_COLUMNS.map((c) => nz(row[c]));
      db.runSync(
        `INSERT INTO GRN_DETAILS_POST (${GRN_DETAILS_COLUMNS.join(', ')}, syncstatus, lastsynced)
         VALUES (${GRN_DETAILS_COLUMNS.map(() => '?').join(', ')}, 0, CURRENT_TIMESTAMP)`,
        vals as (string | number | null)[]
      );
    }

    // Rewrite document rows for this GRN.
    db.runSync('DELETE FROM GRN_DOCUMENTS_POST WHERE grnbasicid = ?', [grnbasicid]);
    for (const doc of input.documents ?? []) {
      const row: Row = { ...doc, grnbasicid };
      const vals = GRN_DOCUMENT_COLUMNS.map((c) => nz(row[c]));
      db.runSync(
        `INSERT OR REPLACE INTO GRN_DOCUMENTS_POST (${GRN_DOCUMENT_COLUMNS.join(', ')}, syncstatus, lastsynced)
         VALUES (${GRN_DOCUMENT_COLUMNS.map(() => '?').join(', ')}, 0, CURRENT_TIMESTAMP)`,
        vals as (string | number | null)[]
      );
    }

    db.execSync('COMMIT');
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
}

/** Mark a held GRN as pushed to the ERP but KEEP it locally for offline resume. */
export function markHeldGrnSynced(grnbasicid: string): void {
  db.runSync(
    `UPDATE GRN_POST SET syncstatus=1, lastsynced=CURRENT_TIMESTAMP
     WHERE GRNBASICID = ? AND grnstatus='HOLD'`,
    [grnbasicid]
  );
}

/** Mark a held GRN dirty again (e.g. on resume/edit) so it re-pushes on next sync. */
export function markHeldGrnDirty(grnbasicid: string): void {
  db.runSync(`UPDATE GRN_POST SET syncstatus=0 WHERE GRNBASICID = ?`, [grnbasicid]);
}

/** Remove a held GRN and its children (called after a successful FINAL submit). */
export function deleteHeldGrn(grnbasicid: string): void {
  db.execSync('BEGIN IMMEDIATE');
  try {
    db.runSync('DELETE FROM GRN_DOCUMENTS_POST WHERE grnbasicid = ?', [grnbasicid]);
    db.runSync('DELETE FROM GRN_DETAILS_POST WHERE grnbasicid = ?', [grnbasicid]);
    db.runSync('DELETE FROM GRN_POST WHERE GRNBASICID = ?', [grnbasicid]);
    db.execSync('COMMIT');
  } catch (e) {
    db.execSync('ROLLBACK');
    throw e;
  }
}

export interface HeldGrnListItem {
  GRNBASICID: string;
  projid: string | null;
  vchno: string | null;
  drivername: string | null;
  remarks: string | null;
  holdreason: string | null;
  holdstep: string | null;
  holditemindex: string | null;
  heldby: string | null;
  heldon: string | null;
  created_on: string | null;
  syncstatus: string | null;
  assignedto: string | null;
  assignedtoname: string | null;
  assignedby: string | null;
  assignedon: string | null;
}

export function listHeldGrns(): HeldGrnListItem[] {
  return db.getAllSync(
    `SELECT GRNBASICID, projid, po, partyid, vchno, drivername, remarks, created_by,
            created_on, grnstatus, holdreason, holdstep, holditemindex, heldby, heldon,
            assignedto, assignedtoname, assignedby, assignedon, syncstatus
     FROM GRN_POST WHERE grnstatus='HOLD' ORDER BY heldon DESC`
  ) as HeldGrnListItem[];
}

/**
 * Assign a held GRN to a project site-staff member (PM/GM/MD/AGM action).
 * Marks the row dirty (syncstatus=0) so the assignment re-pushes on next sync.
 */
export function assignHeldGrn(
  grnbasicid: string,
  assignedto: string,
  assignedtoname: string,
  assignedby: string
): void {
  db.runSync(
    `UPDATE GRN_POST
     SET assignedto = ?, assignedtoname = ?, assignedby = ?, assignedon = ?, syncstatus = 0
     WHERE GRNBASICID = ? AND grnstatus='HOLD'`,
    [assignedto, assignedtoname, assignedby, new Date().toISOString(), grnbasicid]
  );
}

/** How many held GRNs belong to this login — assigned to them OR held by them.
 *  Used to show the Held GRNs entry to site accountants / engineers. */
export function countHeldGrnsAssignedTo(loginId: string): number {
  const rows = db.getAllSync(
    `SELECT COUNT(*) AS cnt FROM GRN_POST
     WHERE grnstatus='HOLD'
     AND (lower(trim(assignedto)) = lower(trim(?)) OR lower(trim(heldby)) = lower(trim(?)))`,
    [loginId, loginId]
  ) as Array<{ cnt: number }>;
  return Number(rows?.[0]?.cnt ?? 0);
}

export function getHeldGrn(grnbasicid: string): { basic: Row | null; details: Row[]; documents: Row[] } {
  const basicRows = db.getAllSync(
    `SELECT * FROM GRN_POST WHERE GRNBASICID = ? AND grnstatus='HOLD'`,
    [grnbasicid]
  ) as Row[];
  const details = db.getAllSync(
    `SELECT * FROM GRN_DETAILS_POST WHERE grnbasicid = ?`,
    [grnbasicid]
  ) as Row[];
  const documents = db.getAllSync(
    `SELECT * FROM GRN_DOCUMENTS_POST WHERE grnbasicid = ?`,
    [grnbasicid]
  ) as Row[];
  return { basic: basicRows[0] ?? null, details, documents };
}
