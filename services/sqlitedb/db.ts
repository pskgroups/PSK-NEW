import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';

// Billtrack
import { createIndexesSQL } from './(billtrack)/createIndexes';
import { createTablesSQL } from './(billtrack)/createTables';
import { deleteQueries } from './(billtrack)/queries/delete';
import { insertQueries } from './(billtrack)/queries/insert';
import { selectQueries } from './(billtrack)/queries/select';
import { updateQueries } from './(billtrack)/queries/update';

// Tender
import { createIndexesSQL as createTenderIndexesSQL } from './(tender)/createIndexes';
import { createTablesSQL as createTenderTablesSQL } from './(tender)/createTables';
import { deleteQueries as deleteTenderQueries } from './(tender)/queries/delete';
import { insertQueries as insertTenderQueries } from './(tender)/queries/insert';
import { selectQueries as selectTenderQueries } from './(tender)/queries/select';
import { updateQueries as updateTenderQueries } from './(tender)/queries/update';
import { dropTenderTablesSQL } from './(tender)/dropTables';

// Site Expense
import { createIndexesSQL as createSiteExpenseIndexesSQL } from './(site-expense)/createIndexes';
import { createTablesSQL as createSiteExpenseTablesSQL } from './(site-expense)/createTables';
import { deleteQueries as deleteSiteExpenseQueries } from './(site-expense)/queries/delete';
import { insertQueries as insertSiteExpenseQueries } from './(site-expense)/queries/insert';
import { selectQueries as selectSiteExpenseQueries } from './(site-expense)/queries/select';
import { updateQueries as updateSiteExpenseQueries } from './(site-expense)/queries/update';
import { dropSiteExpenseTablesSQL } from './(site-expense)/dropTables';
import { dropIndexesSQL as dropSiteExpenseIndexesSQL } from './(site-expense)/dropIndexes';


// import * as Sharing from 'expo-sharing'; // use for exportDatabaseForSeed()

/* ------------------------------------------------------------------ */
/* OPEN DB (set in initDB so bundled seed can be copied first)         */
/* ------------------------------------------------------------------ */

export let db!: SQLite.SQLiteDatabase;

let dbInitialized = false;
let initializationPromise: Promise<void> | null = null;

/** Path where expo-sqlite stores the database (same as defaultDatabaseDirectory) */
const SQLITE_DIR = `${FileSystem.documentDirectory ?? ""}SQLite/`;
const SQLITE_DB_PATH = `${SQLITE_DIR}app.db`;

/** Bundled seed DB asset - replace assets/databases/app.db with a pre-synced DB to ship data with the build */
const BUNDLED_DB_ASSET = require("../../assets/databases/app.db");

export const initDB = async () => {
  if (dbInitialized) return;
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    try {
      console.log("🚀 Initializing SQLite DB...");
      const existingDb = await FileSystem.getInfoAsync(SQLITE_DB_PATH);
      if (!existingDb.exists) {
        try {
          const sqliteDirInfo = await FileSystem.getInfoAsync(SQLITE_DIR);
          if (!sqliteDirInfo.exists) {
            await FileSystem.makeDirectoryAsync(SQLITE_DIR, { intermediates: true });
          }
          const asset = Asset.fromModule(BUNDLED_DB_ASSET);
          await asset.downloadAsync();
          if (asset.localUri) {
            await FileSystem.copyAsync({ from: asset.localUri, to: SQLITE_DB_PATH });
            const copied = await FileSystem.getInfoAsync(SQLITE_DB_PATH);
            if (copied.exists) {
              console.log("✅ Copied bundled seed DB to app storage");
            }
          }
        } catch (e) {
          console.warn("⚠️ Could not copy bundled DB (using empty DB):", (e as Error).message);
        }
      }

      db = SQLite.openDatabaseSync("app.db");

      console.log("📝 Running PRAGMA and creating tables...");
      db.execSync("PRAGMA foreign_keys = ON;");

      try {
        db.execSync(createTablesSQL);
        console.log("✅ Billtrack tables checked/created");
      } catch (e) {
        console.error("❌ Failed to create Billtrack tables:", e);
        throw e;
      }

      try {
        db.execSync(createTenderTablesSQL);
        console.log("✅ Tender tables checked/created");
      } catch (e) {
        console.error("❌ Failed to create Tender tables:", e);
        throw e;
      }

      try {
        db.execSync(createSiteExpenseTablesSQL);
        db.execSync(createSiteExpenseIndexesSQL);
        console.log("✅ Site Expense tables checked/created");
      } catch (e) {
        console.error("❌ Failed to create Site Expense tables:", e);
        throw e;
      }

      try {
        runMigrations();
      } catch (e) {
        // Non-fatal: keep the app usable even if a migration can't apply.
        console.error("❌ Migrations failed:", e);
      }

      console.log("✅ SQLite DB initialized");
      dbInitialized = true;


    } catch (error) {
      console.error("❌ DB init failed:", error);
      initializationPromise = null;
      throw error;
    }
  })();

  return initializationPromise;
};

/* ------------------------------------------------------------------ */
/* MIGRATIONS (idempotent, run on every init)                         */
/* ------------------------------------------------------------------ */

/** Add a column to a table only if it does not already exist. */
const addColumnIfMissing = (table: string, column: string, ddlType: string): void => {
  const cols = db.getAllSync(`PRAGMA table_info(${table})`) as Array<{ name: string }>;
  if (cols.some((c) => c.name === column)) return;
  db.execSync(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddlType};`);
  console.log(`🛠️  Migration: added ${table}.${column}`);
};

/**
 * Schema migrations for installs created before a column existed.
 * CREATE TABLE IF NOT EXISTS won't add columns to an already-existing table,
 * so new columns must be ALTERed in here.
 */
const runMigrations = (): void => {
  // Hold-GRN support: partial/paused GRNs live in GRN_POST with grnstatus='HOLD'.
  addColumnIfMissing("GRN_POST", "grnstatus", "TEXT DEFAULT 'FINAL'");
  addColumnIfMissing("GRN_POST", "holdreason", "TEXT");
  addColumnIfMissing("GRN_POST", "holdstep", "TEXT");
  addColumnIfMissing("GRN_POST", "holditemindex", "TEXT");
  addColumnIfMissing("GRN_POST", "heldby", "TEXT");
  addColumnIfMissing("GRN_POST", "heldon", "TEXT");

  // E-way bill QR scan support: GST number + e-way bill created date & time (one field).
  addColumnIfMissing("GRN_POST", "gstno", "TEXT");
  addColumnIfMissing("GRN_POST", "ewaybilldate", "TEXT");

  // Full wizard snapshot for held GRNs (JSON) — restores every captured field on resume.
  addColumnIfMissing("GRN_POST", "holdsnapshot", "TEXT");

  // Vehicle arrival remarks (e.g. "MD car") shown in the Vehicle Arrival Report.
  addColumnIfMissing("VEHICLE_ARRIVAL_LOG", "remarks", "TEXT");

  // Held-GRN assignment: PM/GM/MD/AGM assign a held GRN to project site staff.
  addColumnIfMissing("GRN_POST", "assignedto", "TEXT");
  addColumnIfMissing("GRN_POST", "assignedtoname", "TEXT");
  addColumnIfMissing("GRN_POST", "assignedby", "TEXT");
  addColumnIfMissing("GRN_POST", "assignedon", "TEXT");

  // Site-to-Site Transfer receipt: e-way bill QR scan fills GST no + e-way bill
  // date (installs created before CLD-2.7 have IBRECBASIC without these columns).
  addColumnIfMissing("IBRECBASIC", "GSTNO", "TEXT");
  addColumnIfMissing("IBRECBASIC", "EWAYBILLDATE", "TEXT");
};

/* ------------------------------------------------------------------ */
/* DEBUG HELPERS (DB PATH / TABLES / EXPORT)                         */
/* ------------------------------------------------------------------ */

export type SQLiteTableCount = {
  tableName: string;
  rowCount: number;
};

export const getSQLiteDbInfo = () => {
  const dbName = 'app.db';
  return { dbName, dbPath: SQLITE_DB_PATH };
};

export const exportDatabase = async () => {
  // Reuse existing helper that exports current DB to a shareable file.
  return exportDatabaseForSeed();
};

export const getSQLiteTableNames = async (): Promise<string[]> => {
  await initDB();
  const rows = execute<{ name: string }>(
    `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`,
    []
  );
  return rows.map((r) => r.name);
};

export const getSQLiteTablesWithCounts = async (): Promise<SQLiteTableCount[]> => {
  await initDB();
  const tableRows = execute<{ name: string }>(
    `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name`,
    []
  );

  const counts: SQLiteTableCount[] = [];
  for (const tr of tableRows) {
    const tableName = tr.name;
    // Basic sanitization to avoid accidental SQL injection via table name.
    if (!/^[A-Za-z0-9_]+$/.test(tableName)) continue;
    const c = execute<{ count: number }>(`SELECT COUNT(*) as count FROM ${tableName}`, []);
    counts.push({ tableName, rowCount: Number(c[0]?.count ?? 0) });
  }
  return counts;
};

export type PendingChangelogRow = {
  TABLENAME: string;
  RECORDID: number;
  RECTYPE: string;
};

export const getPendingChangelog = async (limit = 20): Promise<PendingChangelogRow[]> => {
  await initDB();
  return execute<PendingChangelogRow>(
    `SELECT TABLENAME, RECORDID, RECTYPE
     FROM CHANGELOG
     WHERE SYNCSTATUS=0
     ORDER BY RECORDID DESC
     LIMIT ?`,
    [limit]
  );
};

/**
 * Export the current app database so you can use it as a bundled seed.
 * Call this after a full sync (e.g. from a dev menu). Uses expo-sharing to share the file.
 * Save the shared file as assets/databases/app.db then build to ship data with the app.
 * Requires: import * as Sharing from 'expo-sharing' and call after initDB + sync.
 */
export async function exportDatabaseForSeed(): Promise<string> {
  const exportPath = `${FileSystem.documentDirectory ?? ""}app_export.db`;
  await FileSystem.copyAsync({ from: SQLITE_DB_PATH, to: exportPath });
  const Sharing = await import("expo-sharing");
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(exportPath, { mimeType: "application/x-sqlite3", dialogTitle: "Save as app.db for seed build" });
  }
  return exportPath;
}

/* ------------------------------------------------------------------ */
/* CLEAN DATABASE                                                     */
/* ------------------------------------------------------------------ */

export const cleanDB = () => {
  try {
    console.log('🧹 Cleaning DB...');
    db.execSync(dropTenderTablesSQL);
    db.execSync(dropSiteExpenseTablesSQL);
    db.execSync(dropSiteExpenseIndexesSQL);

    db.execSync(`
      BEGIN IMMEDIATE TRANSACTION;

      PRAGMA foreign_keys = OFF;



      /* ---------- LOWERCASE TABLES ---------- */
      DROP TABLE IF EXISTS changelog;
      DROP TABLE IF EXISTS projecttype;
      DROP TABLE IF EXISTS projectmast;
      DROP TABLE IF EXISTS projbillmast;
      DROP TABLE IF EXISTS taskflowcore;
      DROP TABLE IF EXISTS tfubasic;
      DROP TABLE IF EXISTS tfubasic_post;
      DROP TABLE IF EXISTS tallbasic;
      DROP TABLE IF EXISTS talltodetail;
      DROP TABLE IF EXISTS tallbasic_post;
      DROP TABLE IF EXISTS billtargetcore;
      DROP TABLE IF EXISTS mopbasic;
      DROP TABLE IF EXISTS billrecbasic;
      DROP TABLE IF EXISTS adhtcbasic;
      DROP TABLE IF EXISTS adhtcbasic_post;
      DROP TABLE IF EXISTS euser;
      DROP TABLE IF EXISTS prjuserdetail;
      DROP TABLE IF EXISTS mobile_notification;
      DROP TABLE IF EXISTS taskdelbasic;
      DROP TABLE IF EXISTS taskdeldetail;
      DROP TABLE IF EXISTS escalatemd;
      DROP TABLE IF EXISTS escalatemd_post;
      DROP TABLE IF EXISTS refundcore;
      DROP TABLE IF EXISTS mobappuserbasic;
      DROP TABLE IF EXISTS mobappuserdetail;
      DROP TABLE IF EXISTS associatemast;
      DROP TABLE IF EXISTS workstatus;
      DROP TABLE IF EXISTS worktype;
      DROP TABLE IF EXISTS tenderagbasic;
      DROP TABLE IF EXISTS companymast;
      DROP TABLE IF EXISTS contractormast;
      DROP TABLE IF EXISTS refbasic;
      DROP TABLE IF EXISTS refappdetail;
      DROP TABLE IF EXISTS mobappuseraction;
      DROP TABLE IF EXISTS mobapprolebasic;
      DROP TABLE IF EXISTS mobroleuserdetail;
      DROP TABLE IF EXISTS empmast;
      DROP TABLE IF EXISTS emplogindetails;
      DROP TABLE IF EXISTS leavecore;
      DROP TABLE IF EXISTS mobappusertab;
      DROP TABLE IF EXISTS unitmast;
      DROP TABLE IF EXISTS ucfmast;
      DROP TABLE IF EXISTS brandmaster;
      DROP TABLE IF EXISTS locdetails;
      DROP TABLE IF EXISTS partymast;
      DROP TABLE IF EXISTS itemattbasic;
      DROP TABLE IF EXISTS itemattdetail;
      DROP TABLE IF EXISTS itemmaster;
      DROP TABLE IF EXISTS itemtax;
      DROP TABLE IF EXISTS pobasic;
      DROP TABLE IF EXISTS podetail;
      DROP TABLE IF EXISTS poschedule;
      DROP TABLE IF EXISTS grnbasic;
      DROP TABLE IF EXISTS grndetail;
      DROP TABLE IF EXISTS grnappdetail;
      DROP TABLE IF EXISTS grndocdetail;
      DROP TABLE IF EXISTS unloaddetails;
      DROP TABLE IF EXISTS pbillbasic;
      DROP TABLE IF EXISTS pbilldetail;
      DROP TABLE IF EXISTS branchmast;
      DROP TABLE IF EXISTS documentdetail;
      DROP TABLE IF EXISTS dpbasic;
      DROP TABLE IF EXISTS dpdetail;
      DROP TABLE IF EXISTS qcvaluebasic;
      DROP TABLE IF EXISTS qcvaluedetail;
      DROP TABLE IF EXISTS testdetail;
      DROP TABLE IF EXISTS testtbasic;
      DROP TABLE IF EXISTS testdescmaster;
      DROP TABLE IF EXISTS oissuebasic;
      DROP TABLE IF EXISTS oissuedetail;
      DROP TABLE IF EXISTS ddbasic;
      DROP TABLE IF EXISTS dddetail;
      DROP TABLE IF EXISTS stockvalue;
      DROP TABLE IF EXISTS stockvalue2;
      DROP TABLE IF EXISTS qcentry_details_post;
      DROP TABLE IF EXISTS qcentry_post;
      DROP TABLE IF EXISTS subcatdetails;
      DROP TABLE IF EXISTS budgetcat;
      DROP TABLE IF EXISTS budgetsubcat;
      DROP TABLE IF EXISTS igsdetail;
      DROP TABLE IF EXISTS qctestdocs;
      DROP TABLE IF EXISTS vehiclehistory;
      DROP TABLE IF EXISTS jworkbasic;
      DROP TABLE IF EXISTS serpobasic;
      DROP TABLE IF EXISTS serpodetails;
      DROP TABLE IF EXISTS machineinfobasic;
      DROP TABLE IF EXISTS vehiclebasic;
      DROP TABLE IF EXISTS activitymaster;


      DROP TABLE IF EXISTS refersubdetails;
      DROP TABLE IF EXISTS refdetails;
      DROP TABLE IF EXISTS tenderenquiry;
      DROP TABLE IF EXISTS tendercategory;
      DROP TABLE IF EXISTS tenmtbasic;
      DROP TABLE IF EXISTS tenmttypmaster;
      DROP TABLE IF EXISTS tenmttypdetail;
      DROP TABLE IF EXISTS tenmtupcdetail;
      DROP TABLE IF EXISTS tenmtupbasic;
      DROP TABLE IF EXISTS tenderstsupdate;
      DROP TABLE IF EXISTS tenderprechecklist;
      DROP TABLE IF EXISTS tenderprebasic;
      DROP TABLE IF EXISTS tenstvstdocdetail;
      DROP TABLE IF EXISTS tenstvstbasic;
      DROP TABLE IF EXISTS tenqrybasic;
      DROP TABLE IF EXISTS tenderestbasic;
      DROP TABLE IF EXISTS tenderestdetail;
      DROP TABLE IF EXISTS boqcat;
      DROP TABLE IF EXISTS tenderbasic;
      DROP TABLE IF EXISTS tenstvstlandetail;
      DROP TABLE IF EXISTS  dpappdetail;

      /* ---------- UPPERCASE TABLES ---------- */
      DROP TABLE IF EXISTS CHANGELOG;
      DROP TABLE IF EXISTS PROJECTTYPE;
      DROP TABLE IF EXISTS PROJECTMAST;
      DROP TABLE IF EXISTS PROJBILLMAST;
      DROP TABLE IF EXISTS TASKFLOWCORE;
      DROP TABLE IF EXISTS TFUBASIC;
      DROP TABLE IF EXISTS TFUBASIC_POST;
      DROP TABLE IF EXISTS TALLBASIC;
      DROP TABLE IF EXISTS TALLTODETAIL;
      DROP TABLE IF EXISTS TALLBASIC_POST;
      DROP TABLE IF EXISTS BILLTARGETCORE;
      DROP TABLE IF EXISTS MOPBASIC;
      DROP TABLE IF EXISTS BILLRECBASIC;
      DROP TABLE IF EXISTS ADHTCBASIC;
      DROP TABLE IF EXISTS ADHTCBASIC_POST;
      DROP TABLE IF EXISTS EUSER;
      DROP TABLE IF EXISTS PRJUSERDETAIL;
      DROP TABLE IF EXISTS MOBILE_NOTIFICATION;
      DROP TABLE IF EXISTS TASKDELBASIC;
      DROP TABLE IF EXISTS TASKDELDETAIL;
      DROP TABLE IF EXISTS ESCALATEMD;
      DROP TABLE IF EXISTS ESCALATEMD_POST;
      DROP TABLE IF EXISTS REFUNDCORE;
      DROP TABLE IF EXISTS MOBAPPUSERBASIC;
      DROP TABLE IF EXISTS MOBAPPUSERDETAIL;
      DROP TABLE IF EXISTS ASSOCIATEMAST;
      DROP TABLE IF EXISTS WORKSTATUS;
      DROP TABLE IF EXISTS WORKTYPE;
      DROP TABLE IF EXISTS TENDERAGBASIC;
      DROP TABLE IF EXISTS COMPANYMAST;
      DROP TABLE IF EXISTS CONTRACTORMAST;
      DROP TABLE IF EXISTS REFBASIC;
      DROP TABLE IF EXISTS REFAPPDETAIL;      
      DROP TABLE IF EXISTS MOBAPPUSERTAB;
      DROP TABLE IF EXISTS MOBAPPUSERACTION;
      DROP TABLE IF EXISTS MOBAPPROLEBASIC;
      DROP TABLE IF EXISTS MOBROLEUSERDETAIL;
      DROP TABLE IF EXISTS EMPMAST;
      DROP TABLE IF EXISTS EMPLOGINDETAILS;
      DROP TABLE IF EXISTS LEAVECORE;

      /* ---------- INVENTORY TABLES ---------- */
      DROP TABLE IF EXISTS UNITMAST;
      DROP TABLE IF EXISTS UCFMAST;
      DROP TABLE IF EXISTS BRANDMASTER;
      DROP TABLE IF EXISTS LOCDETAILS;
      DROP TABLE IF EXISTS PARTYMAST;
      DROP TABLE IF EXISTS ITEMATTBASIC;
      DROP TABLE IF EXISTS ITEMATTDETAIL;
      DROP TABLE IF EXISTS ITEMMASTER;
      DROP TABLE IF EXISTS ITEMTAX;
      DROP TABLE IF EXISTS POBASIC;
      DROP TABLE IF EXISTS PODETAIL;
      DROP TABLE IF EXISTS POSCHEDULE;
      DROP TABLE IF EXISTS GRNBASIC;
      DROP TABLE IF EXISTS GRNDETAIL;
      DROP TABLE IF EXISTS GRNAPPDETAIL;
      DROP TABLE IF EXISTS GRNDOCDETAIL;
      DROP TABLE IF EXISTS UNLOADDETAILS;
      DROP TABLE IF EXISTS PBILLBASIC;
      DROP TABLE IF EXISTS PBILLDETAIL;
      DROP TABLE IF EXISTS BRANCHMAST;
      DROP TABLE IF EXISTS DOCUMENTDETAIL;
      DROP TABLE IF EXISTS DPBASIC;
      DROP TABLE IF EXISTS DPDETAIL;
      DROP TABLE IF EXISTS QCVALUEBASIC;
      DROP TABLE IF EXISTS QCVALUEDETAIL;
      DROP TABLE IF EXISTS TESTDETAIL;
      DROP TABLE IF EXISTS TESTTBASIC;
      DROP TABLE IF EXISTS TESTDESCMASTER;
      DROP TABLE IF EXISTS OISSUEBASIC;
      DROP TABLE IF EXISTS OISSUEDETAIL;
      DROP TABLE IF EXISTS DDBASIC;
      DROP TABLE IF EXISTS DDDETAIL;
      DROP TABLE IF EXISTS STOCKVALUE;
      DROP TABLE IF EXISTS STOCKVALUE2;
      DROP TABLE IF EXISTS QCENTRY_DETAILS_POST;
      DROP TABLE IF EXISTS QCENTRY_POST;
      DROP TABLE IF EXISTS SUBCATDETAILS;
      DROP TABLE IF EXISTS BUDGETCAT;
      DROP TABLE IF EXISTS BUDGETSUBCAT;
      DROP TABLE IF EXISTS IGSDETAIL;
      DROP TABLE IF EXISTS QCTESTDOCS;
      DROP TABLE IF EXISTS VEHICLEHISTORY;
      DROP TABLE IF EXISTS JWORKBASIC;
      DROP TABLE IF EXISTS SERPOBASIC;
      DROP TABLE IF EXISTS serpodetails;
      DROP TABLE IF EXISTS MACHINEINFOBASIC;
      DROP TABLE IF EXISTS VEHICLEBASIC;
      DROP TABLE IF EXISTS ACTIVITYMASTER;

      /* ---------- INDEXES ---------- */
      DROP INDEX IF EXISTS idx_projectmast_type;
      DROP INDEX IF EXISTS idx_billtarget_proj;
      DROP INDEX IF EXISTS idx_tfubasic_taskflow;
      DROP INDEX IF EXISTS idx_talltodetail_basic;

      PRAGMA foreign_keys = ON;

      COMMIT;
    `);

    console.log('✅ SQLite DB cleaned successfully');
  } catch (error) {
    console.error('❌ DB clean failed:', error);
    throw error;
  }
};

/* ------------------------------------------------------------------ */
/* INTERNAL EXECUTOR                                                   */
/* ------------------------------------------------------------------ */

const assertDbReady = (): void => {
  if (!dbInitialized || !db) {
    throw new Error('Database not initialized. Call await initDB() before querying.');
  }
};

const prepareStatement = (sql: string) => {
  assertDbReady();
  return db.prepareSync(sql);
};

const execute = <T = any>(sql: string, params: any[] = []): T[] => {
  const stmt = prepareStatement(sql);
  const result = stmt.executeSync(params);
  const rows = result.getAllSync() as T[];
  stmt.finalizeSync();
  return rows;
};

/* ------------------------------------------------------------------ */
/* CRUD BY KEY                                                        */
/* ------------------------------------------------------------------ */

export const selectByKey = <K extends keyof typeof selectQueries, T = any>(
  key: K,
  params: any[] = []
): T[] => {

  return execute<T>(selectQueries[key], params);
};

export const insertByKey = <K extends keyof typeof insertQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(insertQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.lastInsertRowId);
};

export const updateByKey = <K extends keyof typeof updateQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(updateQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.changes);
};

export const deleteByKey = <K extends keyof typeof deleteQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(deleteQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.changes);
};


/* TENDER CRUD BY KEY */

export const selectTenderByKey = <K extends keyof typeof selectTenderQueries, T = any>(
  key: K,
  params: any[] = []
): T[] => {

  return execute<T>(selectTenderQueries[key], params);
};

export const insertTenderByKey = <K extends keyof typeof insertTenderQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(insertTenderQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.lastInsertRowId);
};

export const updateTenderByKey = <K extends keyof typeof updateTenderQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(updateTenderQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.changes);
};

export const deleteTenderByKey = <K extends keyof typeof deleteTenderQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(deleteTenderQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.changes);
};

/* SITE EXPENSE CRUD BY KEY */

export const selectSiteExpenseByKey = <K extends keyof typeof selectSiteExpenseQueries, T = any>(
  key: K,
  params: any[] = []
): T[] => {

  // `key` is strongly typed (`keyof typeof selectSiteExpenseQueries`) so:
  // - callers can only pass a valid query-name key (autocomplete + compile-time safety)
  // - we can safely index into `selectSiteExpenseQueries[key]` to get the SQL string
  const start = performance.now();
  const result = execute<T>(selectSiteExpenseQueries[key], params);
  const elapsed = performance.now() - start;
  console.log(`[selectSiteExpenseByKey] ${String(key)}: ${elapsed.toFixed(2)}ms`);
  return result;
};

export const insertSiteExpenseByKey = <K extends keyof typeof insertSiteExpenseQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(insertSiteExpenseQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.lastInsertRowId);
};

export const updateSiteExpenseByKey = <K extends keyof typeof updateSiteExpenseQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(updateSiteExpenseQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.changes);
};

export const deleteSiteExpenseByKey = <K extends keyof typeof deleteSiteExpenseQueries>(
  key: K,
  params: any[]
): number => {
  const stmt = prepareStatement(deleteSiteExpenseQueries[key]);
  const result = stmt.executeSync(params);
  stmt.finalizeSync();
  return Number(result.changes);
};