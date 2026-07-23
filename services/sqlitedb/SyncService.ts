import { ENDPOINTS } from "@/services/api/endpoints";
import { db, selectByKey } from "./db";
import { getUser } from "@/utils/storage";
import { TENDER_TABLE_PRIMARY_KEYS } from "./(tender)/SyncService";
import { SITE_EXPENSE_TABLE_PRIMARY_KEYS } from "./(site-expense)/SyncServices";
import { EMPLOYEE_TABLE_PRIMARY_KEYS } from "./(employee)/SyncServices";


/* ===========================
   CONSTANTS
=========================== */
const DEFAULT_DEVICE_ID = "123";

const CHANGELOG_API_URL = `${process.env.EXPO_PUBLIC_API_BASE_URL}${ENDPOINTS.CHANGELOG}`;
const FETCH_RECORD_API_URL = `${process.env.EXPO_PUBLIC_API_BASE_URL}${ENDPOINTS.FETCH_RECORDS}`;
const ACKNOWLEDGE_API_URL = `${process.env.EXPO_PUBLIC_API_BASE_URL}${ENDPOINTS.ACKNOWLEDGE}`;

/* ===========================
   PRIMARY KEY MAP
=========================== */
const TABLE_PRIMARY_KEYS: Record<string, string> = {
  PROJECTTYPE: "PROJECTTYPEID",
  PROJECTMAST: "PROJECTMASTID",
  PROJBILLMAST: "PROJBILLMASTID",
  TASKFLOWCORE: "TASKFLOWCOREID",
  TFUBASIC: "TFUBASICID",
  TALLBASIC: "TALLBASICID",
  TALLTODETAIL: "TALLTODETAILID",
  BILLTARGETCORE: "BILLTARGETCOREID",
  MOPBASIC: "MOPBASICID",
  BILLRECBASIC: "BILLRECBASICID",
  ADHTCBASIC: "ADHTCBASICID",
  EUSER: "USERID",
  PRJUSERDETAIL: "PRJUSERDETAILID",
  MOBILE_NOTIFICATION: "NOTIFICATIONID",
  TASKDELBASIC: "TASKDELBASICID",
  TASKDELDETAIL: "TASKDELDETAILID",
  ESCALATEMD: "ESCALATEMDID",
  REFUNDCORE: "REFUNDCOREID",
  MOBAPPUSERBASIC: "MOBAPPUSERBASICID",
  MOBAPPUSERDETAIL: "MOBAPPUSERDETAILID",
  WORKSTATUS: "WORKSTATUSID",
  WORKTYPE: "WORKTYPEID",
  TENDERAGBASIC: "TENDERAGBASICID",
  COMPANYMAST: "COMPANYMASTID",
  CONTRACTORMAST: "CONTRACTORMASTID",
  REFBASIC: "REFBASICID",
  REFAPPDETAIL: "REFAPPDETAILID",
  ASSOCIATEMAST: "ASSOCIATEMASTID",
  MOBAPPUSERACTION: "MOBAPPUSERACTIONID",
  MOBAPPROLEBASIC: "MOBAPPROLEBASICID",
  MOBROLEUSERDETAIL: "MOBROLEUSERDETAILID",
  EMPMAST: "EMPMASTID",
  EMPLOGINDETAILS: "EMPLOGINDETAILSID",
  LEAVECORE: "LEAVECOREID",
  MOBAPPUSERTAB: "MOBAPPUSERTABID",
  UNITMAST: "UNITMASTID",
  UCFMAST: "UCFMASTID",
  BRANDMASTER: "BRANDMASTERID",
  LOCDETAILS: "LOCDETAILSID",
  PARTYMAST: "PARTYMASTID",
  ITEMATTBASIC: "ITEMATTBASICID",
  ITEMATTDETAIL: "ITEMATTDETAILID",
  ITEMMASTER: "ITEMMASTERID",
  ITEMTAX: "ITEMTAXID",
  POBASIC: "POBASICID",
  PODETAIL: "PODETAILID",
  POSCHEDULE: "POSCHEDULEID",
  GRNBASIC: "GRNBASICID",
  GRNDETAIL: "GRNDETAILID",
  GRNAPPDETAIL: "GRNAPPDETAILID",
  GRNDOCDETAIL: "GRNDOCDETAILID",
  UNLOADDETAILS: "UNLOADDETAILSID",
  PBILLBASIC: "PBILLBASICID",
  PBILLDETAIL: "PBILLDETAILID",
  BRANCHMAST: "BRANCHMASTID",
  DOCUMENTDETAIL: "DOCUMENTDETAILID",
  DPBASIC: "DPBASICID",
  DPDETAIL: "DPDETAILID",
  QCVALUEBASIC: "QCVALUEBASICID",
  QCVALUEDETAIL: "QCVALUEDETAILID",
  TESTDETAIL: "TESTDETAILID",
  TESTTBASIC: "TESTTBASICID",
  TESTDESCMASTER: "TESTDESCMASTERID",
  OMISSUEBASIC: "OMISSUEBASICID",
  OMISSUEDETAIL: "OMISSUEDETAILID",
  STOCKVALUE: "STOCKVALUEID",
  STOCKVALUE2: "STOCKVALUE2ID",
  BUDGETCAT: "BUDGETCATID",
  BUDGETSUBCAT: "BUDGETSUBCATID",
  SUBCATDETAILS: "SUBCATDETAILSID",
  IGSDETAIL: "IGSDETAILID",
  QCTESTDOCS: "QCTESTDOCSID",
  VEHICLEHISTORY: "VEHICLEHISTORYID",
  DDBASIC: "DDBASICID",
  DDDETAIL: "DDDETAILID",
  JWORKBASIC: "JWORKBASICID",
  SERPOBASIC: "SERPOBASICID",
  ACTIVITYMASTER: "ACTIVITYMASTERID",
  VEHICLEBASIC: "VEHICLEBASICID",
  MACHINEINFOBASIC: "MACHINEINFOBASICID",
  SERPODETAILS: "SERPODETAILSID",
  STATEDETAIL:"STATEDETAILID",
  IGDETAIL: "IGDETAILID",
  IGBASIC: "IGBASICID",
  VEHICLE_RC_DETAILS: "VEHICLERCDETAILSID",
  DMSBASIC:"DMSBASICID",
  ESSLATDDETAIL: "ESSLATDDETAILID",
  LABOURMAST: "LABOURMASTID",
  LABOURPROJECT: "LABOURPROJECTID",
  SFOLLOWUP: "SFOLLOWUPID",

  /* EMPLOYEE */
  // SHIFTDETAILS: "SHIFTDETAILSID",
  // MATRIXATDDETAIL: "MATRIXATDDETAILID",
  // EMPWEEK: "EMPWEEKID",

  // /* SITE EXPENSE */
  // DPAPPDETAIL: "DPAPPDETAILID",
  // PETTYBILLCORE: "PETTYBILLCOREID",
  // UNEXPAPPDETAIL: "UNEXPAPPDETAILID",
  // UNPLANEXPBASIC: "UNPLANEXPBASICID",
  // UNPLANHAPTRANSBASIC: "UNPLANHAPTRANSBASICID",
  // UNPLANHAPTRANSDETAIL: "UNPLANHAPTRANSDETAILID",
  // UNPLANEXPDETAIL: "UNPLANEXPDETAILID",
  // LABALLOCBASIC: "LABALLOCBASICID",
  // LABALLOCDETAIL: "LABALLOCDETAILID",



  ...TENDER_TABLE_PRIMARY_KEYS,
  ...SITE_EXPENSE_TABLE_PRIMARY_KEYS,
  ...EMPLOYEE_TABLE_PRIMARY_KEYS,
};


/* ===========================
   TYPES
=========================== */
export type Rectype = "I" | "U" | "D";

export interface ChangeLogRecord {
  AUTOID: number;
  TABLENAME: string;
  RECTYPE: Rectype;
  RECORDID: number;
  pendingcount: number;
}

export interface ChangeLogApiResponse {
  success: boolean;
  data: ChangeLogRecord[];
  pendingcount: number;
}

export interface FetchRecordsApiResponse<T> {
  success: boolean;
  records: T[];
}

export type SqlRecord = Record<string, string | number | null>;

/* ===========================
   SYNC SERVICE
=========================== */
class SyncService {
  /* ---------- PRIVATE CACHE ---------- */
  private _syncMode: string | null = null;
  private _lastAckedId: number = 0;

  /* ---------- CONSTANTS ---------- */
  private readonly BATCH_SIZE = 500; // SQLite limit is often 999, use 500 to be safe
  private readonly FETCH_RECORD_BATCH_SIZE = 40000;

  /* ---------- PRIVATE HELPERS ---------- */
  private getSyncMode(): { syncMode: string; lastAckedId: number } {
    if (this._syncMode === null) {
      const syncModeRows = selectByKey("select_syncmode", []) as Array<{
        SYNCMODE?: string;
        LASTID?: number | null;
      }>;
      const row = syncModeRows?.[0] ?? {};
      this._syncMode = row.SYNCMODE ?? "full";
      // Keep the cursor monotonic during this app session:
      // never allow in-memory cursor to go backwards if local DB is behind.
      const dbLastId = Number(row.LASTID ?? 0) || 0;
      this._lastAckedId = Math.max(this._lastAckedId, dbLastId);
    }
    return {
      syncMode: this._syncMode ?? "full",
      lastAckedId: this._lastAckedId,
    };
  }

  /* ---------- PUBLIC ---------- */

  // public async sync(deviceId?: string): Promise<void> {
  //   const device = deviceId ?? DEFAULT_DEVICE_ID;
  //   const start = Date.now();
  //   let totalInserted = 0;

  //   let syncMode: "full" | "increment" = String(this.getSyncMode()) as any;
  //   let pendingcount = Number.MAX_SAFE_INTEGER;


  //   console.log("🚀 Sync started");

  //   while (pendingcount > 0) {
  //      const { data: changelog, pendingcount: pc } = await this.fetchChangeLog(device, syncMode);

  //     pendingcount = pc;
  //     syncMode = "increment"; 

  //     if (changelog.length === 0) {
  //       console.log("ℹ️ No changelog data");
  //       break;
  //     }
  //      /* 2️⃣ Persist changelog */
  //     this.saveChangeLog(changelog); 

  //      /* 3️⃣ Process directly from API response */
  //     const grouped = this.groupByTable(changelog);

  //     for (const tableName of Object.keys(grouped)) {
  //       if (!TABLE_PRIMARY_KEYS[tableName]) continue;

  //       const tableChanges = grouped[tableName];

  //       /* DELETE */
  //       const deletes = tableChanges.filter(c => c.RECTYPE === "D");
  //       if (deletes.length) {
  //         console.log(`🗑️  Table ${tableName}: ${deletes.length} deletes to process`);
  //         const delStart = Date.now();
  //         this.handleDeletes(tableName, deletes);
  //         this.markChangelogProcessed(deletes.map(d => d.RECORDID));
  //         console.log(
  //           `🗑️  Table ${tableName}: completed deletes in ${Date.now() - delStart}ms`
  //         );
  //       }

  //       /* INSERT / UPDATE */
  //       const upserts = tableChanges.filter(c => c.RECTYPE !== "D");
  //       if (!upserts.length) continue;

  //       const recordIds = [...new Set(
  //         upserts
  //           .map(r => r.RECORDID)
  //           .filter(id => id > 0)
  //           .map(String)
  //       )];

  //       if (!recordIds.length) continue;

  //       const recFetchStart = Date.now();
  //       console.log(
  //         `🔁 Table ${tableName}: fetching ${recordIds.length} records from API`
  //       );
  //       const records = await this.fetchRecords<SqlRecord>(tableName, recordIds);
  //       console.log(
  //         `🔁 Table ${tableName}: fetched ${records.length} records in ${Date.now() - recFetchStart}ms`
  //       );
  //       if (!records.length) continue;

  //       const tableStart = Date.now();
  //       console.log(`➕ Table ${tableName}: inserting/updating ${records.length} records`);
  //       this.insertDynamic(tableName, records);
  //       this.markChangelogProcessed(recordIds.map(Number));
  //       console.log(
  //         `➕ Table ${tableName}: inserted/updated ${records.length} records in ${Date.now() - tableStart}ms`
  //       );

  //       totalInserted += records.length;

  //       // ✅ free memory
  //       records.length = 0;
  //     }
  //   }

  //   /* 1️⃣ Fetch changelog */
  //   const changelog = await this.fetchChangeLog(device, syncMode);
  //   debugger;
  //   // console.log("changelog", changelog);
  //   if (changelog.length === 0) {
  //     console.log("ℹ️ No changelog data");
  //     // Clear sync mode cache when no changelog data so next sync uses increment mode
  //     this._syncMode = null;
  //     return;
  //   }

  //   /* 2️⃣ Persist changelog */
  //   this.saveChangeLog(changelog);

  //   /* 3️⃣ Process directly from API response */
  //   const grouped = this.groupByTable(changelog);

  //   for (const tableName of Object.keys(grouped)) {
  //     if (!TABLE_PRIMARY_KEYS[tableName]) continue;

  //     const tableChanges = grouped[tableName];

  //     /* DELETE */
  //     const deletes = tableChanges.filter(c => c.RECTYPE === "D");
  //     if (deletes.length) {
  //       console.log(`🗑️  Table ${tableName}: ${deletes.length} deletes to process`);
  //       const delStart = Date.now();
  //       this.handleDeletes(tableName, deletes);
  //       this.markChangelogProcessed(deletes.map(d => d.RECORDID));
  //       console.log(
  //         `🗑️  Table ${tableName}: completed deletes in ${Date.now() - delStart}ms`
  //       );
  //     }

  //     /* INSERT / UPDATE */
  //     const upserts = tableChanges.filter(c => c.RECTYPE !== "D");
  //     if (!upserts.length) continue;

  //     const recordIds = [...new Set(
  //       upserts
  //         .map(r => r.RECORDID)
  //         .filter(id => id > 0)
  //         .map(String)
  //     )];

  //     if (!recordIds.length) continue;

  //     const recFetchStart = Date.now();
  //     console.log(
  //       `🔁 Table ${tableName}: fetching ${recordIds.length} records from API`
  //     );
  //     const records = await this.fetchRecords<SqlRecord>(tableName, recordIds);
  //     console.log(
  //       `🔁 Table ${tableName}: fetched ${records.length} records in ${Date.now() - recFetchStart}ms`
  //     );
  //     if (!records.length) continue;

  //     const tableStart = Date.now();
  //     console.log(`➕ Table ${tableName}: inserting/updating ${records.length} records`);
  //     this.insertDynamic(tableName, records);
  //     this.markChangelogProcessed(recordIds.map(Number));
  //     console.log(
  //       `➕ Table ${tableName}: inserted/updated ${records.length} records in ${Date.now() - tableStart}ms`
  //     );

  //     totalInserted += records.length;
  //   }

  //   /* 4️⃣ Acknowledge */
  //   // Avoid using spread with Math.max for large arrays (can hit argument limits).
  //   // Compute max iteratively which is O(n) and safe for large changelog sizes.
  //   let lastId = 0;
  //   for (let i = 0; i < changelog.length; i++) {
  //     const v = changelog[i]?.id ?? 0;
  //     if (v > lastId) lastId = v;
  //   }

  //   await this.acknowledge(device, lastId);
  //   console.log("🔄 Acknowledged", lastId);
  //   // Clear sync mode cache after acknowledging so next sync uses increment mode
  //   this._syncMode = null;

  //   const duration = ((Date.now() - start) / 1000).toFixed(2);
  //   console.log(`✅ Sync completed in ${duration}s | ${totalInserted} records`);
  // }


  public async sync(deviceId?: string): Promise<void> {
    const device = deviceId ?? DEFAULT_DEVICE_ID;
    const start = Date.now();
    let totalInserted = 0;

    const syncState = this.getSyncMode();
    let syncMode = syncState.syncMode;
    let ackid = syncState.lastAckedId;
    let lastAckedId = syncState.lastAckedId;
    let pendingcount = 1; // 👈 just to enter loop

    console.log("🚀 Sync started");
    console.log(`syncMode: ${syncMode}, lastAckedId: ${lastAckedId}, ackid: ${ackid}`);

    // If DB is already seeded/synced, tell server current cursor before starting fresh loop.
    if (lastAckedId !== ackid) {
      await this.acknowledge(device, lastAckedId);
      console.log(`🔔 Startup acknowledge completed with lastAckedId=${lastAckedId}`);
    }

    while (pendingcount > 0) {

      /* 1️⃣ Fetch changelog */
      const result = await this.fetchChangeLog(device, syncMode);
      // debugger;
      const changelog = result.data;
      pendingcount = result.pendingcount;

      console.log('result Pendingcount : ', result.pendingcount);


      syncMode = "increment"; // 👈 ONLY new line

      if (changelog.length === 0) {
        console.log("ℹ️ No changelog data");
        break;
      }

      /* 2️⃣ Persist changelog */
      this.saveChangeLog(changelog);

      /* 3️⃣ EXISTING PROCESSING — UNCHANGED */
      // const grouped = this.groupByTable(changelog);

      // for (const tableName of Object.keys(grouped)) {
      //   if (!TABLE_PRIMARY_KEYS[tableName]) continue;

      //   const tableChanges = grouped[tableName];

      //   const deletes = tableChanges.filter(c => c.RECTYPE === "D");
      //   if (deletes.length) {
      //     this.handleDeletes(tableName, deletes);
      //     this.markChangelogProcessed(deletes.map(d => d.RECORDID));
      //   }

      //   const upserts = tableChanges.filter(c => c.RECTYPE !== "D");
      //   if (!upserts.length) continue;

      //   const recordIds = Array.from(
      //     new Set(upserts.map(r => r.RECORDID).filter(id => id > 0).map(String))
      //   );

      //   if (!recordIds.length) continue;

      //   const totalFetchBatches = Math.ceil(recordIds.length / this.FETCH_RECORD_BATCH_SIZE);
      //   for (let i = 0; i < recordIds.length; i += this.FETCH_RECORD_BATCH_SIZE) {
      //     const batchIndex = Math.floor(i / this.FETCH_RECORD_BATCH_SIZE) + 1;
      //     const recordIdBatch = recordIds.slice(i, i + this.FETCH_RECORD_BATCH_SIZE);

      //     console.log(
      //       `📦 Table ${tableName}: fetch batch ${batchIndex}/${totalFetchBatches} (${recordIdBatch.length} ids)`
      //     );

      //     const records = await this.fetchRecords<SqlRecord>(tableName, recordIdBatch);
      //     if (!records.length) continue;

      //     this.insertDynamic(tableName, records);
      //     this.markChangelogProcessed(recordIdBatch.map(Number));

      //     totalInserted += records.length;
      //   }
      // }

      // In your sync() loop, replace the for..of with this:
      const grouped = this.groupByTable(changelog);
      const tableNames = Object.keys(grouped).filter(t => TABLE_PRIMARY_KEYS[t]);

      // // Fire all table fetches in parallel
      await Promise.all(tableNames.map(async (tableName) => {
        const tableChanges = grouped[tableName];

        const deletes = tableChanges.filter(c => c.RECTYPE === "D");
        if (deletes.length) {
          this.handleDeletes(tableName, deletes);
          this.markChangelogProcessed(deletes.map(d => d.RECORDID));
        }

        const upserts = tableChanges.filter(c => c.RECTYPE !== "D");
        if (!upserts.length) return;

        const recordIds = Array.from(new Set(
          upserts.map(r => r.RECORDID).filter(id => id > 0).map(String)
        ));
        if (!recordIds.length) return;

        for (let i = 0; i < recordIds.length; i += this.FETCH_RECORD_BATCH_SIZE) {
          const batch = recordIds.slice(i, i + this.FETCH_RECORD_BATCH_SIZE);
          const records = await this.fetchRecords<SqlRecord>(tableName, batch);
          if (records.length) this.insertDynamic(tableName, records);
          this.markChangelogProcessed(batch.map(Number));
        }
      }));

      /* 4️⃣ Acknowledge — UNCHANGED */
      let lastId = 0;
      for (let i = 0; i < changelog.length; i++) {
        const v = changelog[i]?.AUTOID ?? 0;
        if (v > lastId) lastId = v;
      }

      console.log('lastId : ', lastId);

      await this.acknowledge(device, lastId);
      // Ensure next sync startup acknowledge doesn't roll cursor backwards.
      this._lastAckedId = Math.max(this._lastAckedId, lastId);
      console.log("🔁 Pending remaining:", pendingcount);
    }

    // Allow sync mode/cursor to be refreshed from DB next scheduler tick.
    this._syncMode = null;
  }


  /* ---------- API ---------- */

  private async fetchChangeLog(deviceId: string, syncMode: string): Promise<{ data: ChangeLogRecord[]; pendingcount: number }> {
    const user = await getUser();
    // console.log('userCheck : ', user);
    const fd = new FormData();
    fd.append("deviceId", deviceId);
    fd.append("syncmode", syncMode);
    fd.append("module", user?.module ?? "");
    fd.append("userid", user?.mailid ?? "");

    console.log(`📡 Fetching changelog for device=${deviceId}, syncmode=${syncMode}, module=${user?.module}`);

    const start = Date.now();
    const res = await fetch(CHANGELOG_API_URL, { method: "POST", body: fd });
    const json = (await res.json()) as ChangeLogApiResponse;
    const duration = Date.now() - start;

    // console.log('API URL : ', CHANGELOG_API_URL);

    if (!json.success) {
      console.error(`📡 CHANGELOG API FAILED after ${duration}ms`);
      throw new Error("CHANGELOG API FAILED");
    }

    console.log(`📡 CHANGELOG fetched ${json.data?.length ?? 0} rows in ${duration}ms`);
    // return json.data ?? [];
    return {
      data: json.data ?? [],
      pendingcount: json.pendingcount ?? 0,
    };

  }




  private async fetchRecords<T>(
    tableName: string,
    recordIds: string[]
  ): Promise<T[]> {
    try {
      const fd = new FormData();
      fd.append("tablename", tableName);
      fd.append("recordid", recordIds.join(","));

      console.log(`📬 Fetching records for ${tableName}: ${recordIds.length} ids`);
      const start = Date.now();
      const res = await fetch(FETCH_RECORD_API_URL, {
        method: "POST",
        body: fd,
      });

      const json = (await res.json()) as FetchRecordsApiResponse<T>;
      const duration = Date.now() - start;
      console.log(`📬 Fetched ${json.records?.length ?? 0} records for ${tableName} in ${duration}ms`);
      return json.success ? json.records : [];
    } catch {
      console.error(`📬 FETCH_RECORDS failed for ${tableName}`);
      return [];
    }
  }

  private async acknowledge(deviceId: string, lastChangelogId: number): Promise<void> {
    const fd = new FormData();
    fd.append("deviceId", deviceId);
    fd.append("lastChangelogId", String(lastChangelogId));

    console.log(`🔔 Acknowledging changelog up to id=${lastChangelogId} for device=${deviceId}`);
    const start = Date.now();
    const res = await fetch(ACKNOWLEDGE_API_URL, {
      method: "POST",
      body: fd,
    });

    const json = (await res.json()) as { success: boolean };
    const duration = Date.now() - start;
    if (!json.success) {
      console.error(`🔔 ACKNOWLEDGE FAILED after ${duration}ms`);
      throw new Error("ACKNOWLEDGE FAILED");
    }
    console.log(`🔔 Acknowledge succeeded in ${duration}ms`);
  }

  /* ---------- SQLITE (OPTIMIZED) ---------- */

  // private saveChangeLog(rows: ChangeLogRecord[]): void {
  //   console.log(`💾 saveChangeLog: persisting ${rows.length} rows`);
  //   const start = Date.now();
  //   db.execSync("BEGIN IMMEDIATE");
  //   const stmt = db.prepareSync(`
  //     INSERT OR IGNORE INTO CHANGELOG
  //     (AUTOID, TABLENAME, RECTYPE, RECORDID, SYNCSTATUS, LASTSYNCED)
  //     VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  //   `);

  //   for (const r of rows) {
  //     stmt.executeSync([String(r.AUTOID), r.TABLENAME, r.RECTYPE, String(r.RECORDID)]);
  //   }

  //   stmt.finalizeSync();
  //   db.execSync("COMMIT");
  //   console.log(`💾 saveChangeLog: committed ${rows.length} rows in ${Date.now() - start}ms`);
  // }

  private saveChangeLog(rows: ChangeLogRecord[]): void {
    if (!rows.length) return;
    const CHUNK = 500; // SQLite max params = 999, 4 cols × 500 = 2000 — chunk it
    db.execSync("BEGIN IMMEDIATE");
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK);
      const placeholders = chunk.map(() => "(?,?,?,?,0,CURRENT_TIMESTAMP)").join(",");
      const values = chunk.flatMap(r => [String(r.AUTOID), r.TABLENAME, r.RECTYPE, String(r.RECORDID)]);
      db.runSync(
        `INSERT OR IGNORE INTO CHANGELOG (AUTOID,TABLENAME,RECTYPE,RECORDID,SYNCSTATUS,LASTSYNCED) VALUES ${placeholders}`,
        values
      );
    }
    db.execSync("COMMIT");
  }

  // private insertDynamic(table: string, records: SqlRecord[]): void {
  //   console.log(`💽 insertDynamic: ${records.length} records into ${table}`);
  //   const start = Date.now();
  //   db.execSync("BEGIN IMMEDIATE");

  //   const columns = Object.keys(records[0]).filter(
  //     c => c !== "SYNCSTATUS" && c !== "LASTSYNCED"
  //   );

  //   const sql = `
  //     INSERT OR REPLACE INTO ${table}
  //     (${columns.join(",")}, SYNCSTATUS, LASTSYNCED)
  //     VALUES (${columns.map(() => "?").join(",")}, 0, CURRENT_TIMESTAMP)
  //   `;

  //   const stmt = db.prepareSync(sql);

  //   for (const row of records) {
  //     stmt.executeSync(columns.map(c => row[c] ?? null));
  //   }

  //   stmt.finalizeSync();
  //   db.execSync("COMMIT");
  //   console.log(`💽 insertDynamic: committed ${records.length} records into ${table} in ${Date.now() - start}ms`);
  // }

  // private insertDynamic(table: string, records: SqlRecord[]): void {
  //   console.log(`💽 insertDynamic: ${records.length} records into ${table}`);
  //   const start = Date.now();

  //   db.execSync("BEGIN IMMEDIATE");

  //   // 1️⃣ Get actual table columns
  //   // ✅ Get actual table columns (FIXED)
  //   const tableColumns = new Set(
  //     db.getAllSync(`PRAGMA table_info(${table})`)
  //       .map((col: any) => col.name)
  //   );

  //   const stmtCache = new Map<string, any>();

  //   for (const row of records) {
  //     // 2️⃣ Keep only columns that exist in TABLE
  //     const columns = Object.keys(row).filter(
  //       c =>
  //         tableColumns.has(c) &&
  //         c !== "SYNCSTATUS" &&
  //         c !== "LASTSYNCED"
  //     );

  //     // Nothing valid to insert → skip
  //     if (columns.length === 0) continue;

  //     const key = columns.join("|");

  //     // 3️⃣ Prepare statement per column-set
  //     if (!stmtCache.has(key)) {
  //       const sql = `
  //         INSERT OR REPLACE INTO ${table}
  //         (${columns.join(",")}, SYNCSTATUS, LASTSYNCED)
  //         VALUES (${columns.map(() => "?").join(",")}, 0, CURRENT_TIMESTAMP)
  //       `;
  //       stmtCache.set(key, db.prepareSync(sql));
  //     }

  //     // 4️⃣ Execute with matched values only
  //     const stmt = stmtCache.get(key);
  //     stmt.executeSync(columns.map(c => row[c] ?? null));
  //   }

  //   // 5️⃣ Cleanup
  //   for (const stmt of Array.from(stmtCache.values())) {
  //     stmt.finalizeSync();
  //   }

  //   db.execSync("COMMIT");

  //   console.log(
  //     `💽 insertDynamic: committed ${records.length} records into ${table} in ${Date.now() - start}ms`
  //   );
  // }

  private readonly _tableColumnCache = new Map<string, Set<string>>();

  private getTableColumns(table: string): Set<string> {
    if (!this._tableColumnCache.has(table)) {
      const cols = new Set(
        db.getAllSync(`PRAGMA table_info(${table})`).map((c: any) => c.name)
      );
      this._tableColumnCache.set(table, cols);
    }
    return this._tableColumnCache.get(table)!;
  }

  private insertDynamic(table: string, records: SqlRecord[]): void {
    if (!records.length) return;
    const tableColumns = this.getTableColumns(table); // ← called ONCE per table

    // Pre-compute columns from first record (all records share same shape)
    const columns = Object.keys(records[0]).filter(
      c => tableColumns.has(c) && c !== "SYNCSTATUS" && c !== "LASTSYNCED"
    );
    if (!columns.length) return;

    const placeholders = `(${columns.map(() => "?").join(",")}, 0, CURRENT_TIMESTAMP)`;
    const sql = `INSERT OR REPLACE INTO ${table} (${columns.join(",")}, SYNCSTATUS, LASTSYNCED) VALUES ${placeholders}`;

    // Bulk insert in chunks
    const CHUNK = 200;
    db.execSync("BEGIN IMMEDIATE");
    for (let i = 0; i < records.length; i += CHUNK) {
      const chunk = records.slice(i, i + CHUNK);
      const bulkPlaceholders = chunk.map(() => placeholders).join(",");
      const values = chunk.flatMap(row => columns.map(c => row[c] ?? null));
      db.runSync(
        `INSERT OR REPLACE INTO ${table} (${columns.join(",")}, SYNCSTATUS, LASTSYNCED) VALUES ${bulkPlaceholders}`,
        values
      );
    }
    db.execSync("COMMIT");
  }

  private handleDeletes(table: string, rows: ChangeLogRecord[]): void {
    const pk = TABLE_PRIMARY_KEYS[table];
    if (!pk) return;

    const ids = rows.map(r => String(r.RECORDID));

    // Batch process deletes to avoid stack overflow
    const totalBatches = Math.ceil(ids.length / this.BATCH_SIZE);
    for (let i = 0; i < ids.length; i += this.BATCH_SIZE) {
      const batchIndex = Math.floor(i / this.BATCH_SIZE) + 1;
      const batch = ids.slice(i, i + this.BATCH_SIZE);
      console.log(`🗑️  Deleting batch ${batchIndex}/${totalBatches} (${batch.length}) from ${table}`);

      db.execSync("BEGIN IMMEDIATE");

      const stmt = db.prepareSync(`
        DELETE FROM ${table}
        WHERE ${pk} IN (${batch.map(() => "?").join(",")})
      `);

      stmt.executeSync(batch);
      stmt.finalizeSync();
      db.execSync("COMMIT");
    }
  }

  // private markChangelogProcessed(recordIds: number[]): void {
  //   if (!recordIds.length) return;

  //   // Batch process updates to avoid stack overflow
  //   for (let i = 0; i < recordIds.length; i += this.BATCH_SIZE) {
  //     const batch = recordIds.slice(i, i + this.BATCH_SIZE);

  //     const stmt = db.prepareSync(`
  //       UPDATE CHANGELOG
  //       SET SYNCSTATUS = 1, LASTSYNCED = CURRENT_TIMESTAMP
  //       WHERE RECORDID IN (${batch.map(() => "?").join(",")})
  //     `);

  //     stmt.executeSync(batch.map(String));
  //     stmt.finalizeSync();
  //   }
  // }

  private markChangelogProcessed(recordIds: number[]): void {
    if (!recordIds.length) return;
    db.execSync("BEGIN IMMEDIATE");
    for (let i = 0; i < recordIds.length; i += this.BATCH_SIZE) {
      const batch = recordIds.slice(i, i + this.BATCH_SIZE);
      db.runSync(
        `UPDATE CHANGELOG SET SYNCSTATUS=1, LASTSYNCED=CURRENT_TIMESTAMP WHERE RECORDID IN (${batch.map(() => "?").join(",")})`,
        batch.map(String)
      );
    }
    db.execSync("COMMIT");
  }

  /* ---------- HELPERS ---------- */

  private groupByTable(data: ChangeLogRecord[]): Record<string, ChangeLogRecord[]> {
    return data.reduce<Record<string, ChangeLogRecord[]>>((acc, row) => {
      const table = row.TABLENAME.toUpperCase();
      acc[table] ??= [];
      acc[table].push(row);
      return acc;
    }, {});
  }
}

/* ===========================
   EXPORT
=========================== */
export const syncService = new SyncService();