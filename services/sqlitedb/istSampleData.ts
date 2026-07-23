import { db, insertByKey } from './db';

/**
 * Sample data for testing the Site-to-Site Transfer flow (Inter Project
 * Request → Issues → Receipt GRN) without waiting for a server sync.
 *
 * Seeds two sample projects (SAMPLE SITE A / SAMPLE SITE B), links them to the
 * logged-in user, and creates one document at every stage:
 *   - IPRO/26/SAMPLE01 — request A→B, PENDING ISSUE  (test the Issues screen at SITE B)
 *   - IPRO/26/SAMPLE02 — request A→B, already issued
 *   - IPI/26/PT/SAMPLE01 — issue B→A, IN TRANSIT      (test the Receipt GRN at SITE A)
 *   - IPR/26/PX/SAMPLE01 — completed receipt at A     (shows in history; stock inward)
 * Plus opening stock at SITE B so the Stock column has values.
 *
 * Everything uses fixed IST_SAMPLE_* primary keys with INSERT OR IGNORE, so
 * calling it repeatedly (every visit to the Site Transfer home) is harmless.
 */
export const seedIstSampleData = (usermail: string | null | undefined): void => {
  if (!usermail || !db) return;

  try {
    /* ---------- masters: branch, projects, units, items ---------- */
    db.runSync(
      `INSERT OR IGNORE INTO BRANCHMAST (BRANCHMASTID, COMPANYID, BRANCHID, BCS_STATE, SYNCSTATUS, LASTSYNCED)
       VALUES ('IST_SAMPLE_BR', 'PSK', 'PSK - TN', 'TAMIL NADU', 1, CURRENT_TIMESTAMP)`
    );

    const projects: Array<[string, string, string]> = [
      ['IST_SAMPLE_P1', 'SAMPLE SITE A - CHENNAI', 'Sample project for site to site transfer testing (receiving site)'],
      ['IST_SAMPLE_P2', 'SAMPLE SITE B - RANIPET', 'Sample project for site to site transfer testing (issuing site)'],
    ];
    for (const [id, projid, desc] of projects) {
      db.runSync(
        `INSERT OR IGNORE INTO PROJECTMAST
           (PROJECTMASTID, PROJID, PROJECTDESC, PROJECTACTIVEYN, WORKSTATUS, ACCCENTER, BRANCHID, IS_CANCELLED, SYNCSTATUS, LASTSYNCED)
         VALUES (?, ?, ?, 'YES', '1669617783395', '1704681445524', 'IST_SAMPLE_BR', 'F', 1, CURRENT_TIMESTAMP)`,
        [id, projid, desc]
      );
    }

    // Link both sample projects to the logged-in user so they appear in "my sites".
    const userKey = usermail.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    for (const pid of ['IST_SAMPLE_P1', 'IST_SAMPLE_P2']) {
      const linked = db.getAllSync(
        `SELECT 1 FROM PRJUSERDETAIL WHERE PROJECTMASTID = ? AND upper(USERCREID) = upper(?) LIMIT 1`,
        [pid, usermail]
      );
      if (linked.length === 0) {
        db.runSync(
          `INSERT OR IGNORE INTO PRJUSERDETAIL (PRJUSERDETAILID, PRJUSERBASICID, USERCREID, USNAME, PROJECTMASTID, SYNCSTATUS, LASTSYNCED)
           VALUES (?, 'IST_SAMPLE', ?, 'Sample Tester', ?, 1, CURRENT_TIMESTAMP)`,
          [`IST_SAMPLE_LINK_${pid}_${userKey}`, usermail, pid]
        );
      }
    }

    const units: Array<[string, string]> = [
      ['IST_SAMPLE_U1', 'CFT'],
      ['IST_SAMPLE_U2', 'CUM'],
      ['IST_SAMPLE_U3', 'COIL'],
    ];
    for (const [id, unit] of units) {
      db.runSync(
        `INSERT OR IGNORE INTO UNITMAST (UNITMASTID, UNITID, IS_CANCELLED, SYNCSTATUS, LASTSYNCED)
         VALUES (?, ?, 'F', 1, CURRENT_TIMESTAMP)`,
        [id, unit]
      );
    }

    const items: Array<[string, string, string, string]> = [
      ['IST_SAMPLE_I1', 'P SAND-CFT', 'P Sand (sample item)', 'IST_SAMPLE_U1'],
      ['IST_SAMPLE_I2', 'RMC M15 GRADE', 'Ready mix concrete M15 (sample item)', 'IST_SAMPLE_U2'],
      ['IST_SAMPLE_I3', '1.5 SQ MM WIRE-COIL', '1.5 sq mm copper wire coil (sample item)', 'IST_SAMPLE_U3'],
    ];
    for (const [id, itemid, desc, unit] of items) {
      db.runSync(
        `INSERT OR IGNORE INTO ITEMMASTER (ITEMMASTERID, ITEMID, ITEMDESC, ACTIVEYN, PURCHASEUNIT, IS_CANCELLED, SYNCSTATUS, LASTSYNCED)
         VALUES (?, ?, ?, 'YES', ?, 'F', 1, CURRENT_TIMESTAMP)`,
        [id, itemid, desc, unit]
      );
    }

    /* ---------- opening stock at SAMPLE SITE B (issuing site) ---------- */
    const openingStock: Array<[string, string, string]> = [
      ['IST_SAMPLE_STK1', 'IST_SAMPLE_I1', '1500'],
      ['IST_SAMPLE_STK2', 'IST_SAMPLE_I2', '50'],
      ['IST_SAMPLE_STK3', 'IST_SAMPLE_I3', '25'],
    ];
    for (const [id, item, qty] of openingStock) {
      insertByKey('insert_ist_stockvalue', [
        id, '01-07-2026', '01-07-2026 09:00:00', qty, 'OPENING', 'PLUS',
        'IST_SAMPLE_P2', item, 'sample-seed', '01-07-2026 09:00:00',
      ]);
    }

    /* ---------- 1. request A→B, PENDING ISSUE ---------- */
    insertByKey('insert_ist_request', [
      'IST_SAMPLE_REQ1', 'IST_SAMPLE_BR',
      'Requested To SAMPLE SITE B - RANIPET For Ref.No. 14072026 On 18-07-2026 - GENERAL',
      '18-07-2026', '14072026', 'IST_SAMPLE_BR', 'PSK - TN',
      'IPRO/26/SAMPLE01', 'GENERAL', '18-07-2026', 'SAMPLE SITE A - CHENNAI',
      'sample-seed', 'sample-seed', '18-07-2026 10:00:00',
      'IST_SAMPLE_P2', 'IST_SAMPLE_P1', 'PENDING',
    ]);
    insertByKey('insert_ist_request_detail', [
      'IST_SAMPLE_REQ1_d0', 'IST_SAMPLE_REQ1', '25-07-2026', '600',
      'IST_SAMPLE_I1', 'CFT', 'P Sand (sample item)', 'P SAND-CFT',
    ]);
    insertByKey('insert_ist_request_detail', [
      'IST_SAMPLE_REQ1_d1', 'IST_SAMPLE_REQ1', '25-07-2026', '10',
      'IST_SAMPLE_I2', 'CUM', 'Ready mix concrete M15 (sample item)', 'RMC M15 GRADE',
    ]);

    /* ---------- 2. request A→B already issued + its issue IN TRANSIT ---------- */
    insertByKey('insert_ist_request', [
      'IST_SAMPLE_REQ2', 'IST_SAMPLE_BR',
      'Requested To SAMPLE SITE B - RANIPET For Ref.No. 15072026 On 15-07-2026 - GENERAL',
      '15-07-2026', '15072026', 'IST_SAMPLE_BR', 'PSK - TN',
      'IPRO/26/SAMPLE02', 'GENERAL', '15-07-2026', 'SAMPLE SITE A - CHENNAI',
      'sample-seed', 'sample-seed', '15-07-2026 09:30:00',
      'IST_SAMPLE_P2', 'IST_SAMPLE_P1', 'PENDING',
    ]);
    insertByKey('insert_ist_request_detail', [
      'IST_SAMPLE_REQ2_d0', 'IST_SAMPLE_REQ2', '22-07-2026', '5',
      'IST_SAMPLE_I3', 'COIL', '1.5 sq mm copper wire coil (sample item)', '1.5 SQ MM WIRE-COIL',
    ]);
    db.runSync(`UPDATE IBREQBASIC SET ISSUEFLAG = '1' WHERE IBREQBASICID = 'IST_SAMPLE_REQ2'`);

    insertByKey('insert_ist_issue', [
      'IST_SAMPLE_ISS1', 'IPRO/26/SAMPLE02', 'IST_SAMPLE_REQ2',
      'Material Transfer To SAMPLE SITE A - CHENNAI For Ref.No. IPRO/26/SAMPLE02 On 19-07-2026 - OTHERS',
      'Rs. Eleven Thousand Five Hundred Sixty Five Only', '11565',
      '19-07-2026', '17072026', 'PSK - TN',
      'IPI/26/PT/SAMPLE01', 'IST_SAMPLE_BR', '19-07-2026',
      'sample-seed', 'sample-seed', '19-07-2026 11:15:00',
      'IST_SAMPLE_P1', 'IST_SAMPLE_P2',
      '741230981234', 'YES', '11565', 'PENDING',
      '220', 'KPN PARCEL SERVICE', '9876543210', 'MURUGAN S',
      'VAN', 'COURIER', '7:55 PM', '4:45 PM', 'TN 20 BX 4455',
      'CONSUME MATERIAL', 'OTHERS',
    ]);
    insertByKey('insert_ist_issue_detail', [
      'IST_SAMPLE_ISS1_d0', 'IST_SAMPLE_ISS1', 'IST_SAMPLE_REQ2_d0', '1', '22-07-2026',
      '11565', '2313', '2313', '5', '5', '5', '25',
      'IST_SAMPLE_I3', 'COIL', '1.5 sq mm copper wire coil (sample item)', '1', '1.5 SQ MM WIRE-COIL',
      '8544', 'Inputs', 'NO',
      '11565', '11565', '0', '0', '0', '0', '0', '0', '0',
    ]);
    insertByKey('insert_ist_stockvalue', [
      'IST_SAMPLE_ISS1_stk0', '19-07-2026', '19-07-2026 11:15:00', '5', 'IST-ISSUE', 'MINUS',
      'IST_SAMPLE_P2', 'IST_SAMPLE_I3', 'sample-seed', '19-07-2026 11:15:00',
    ]);

    /* ---------- 3. completed cycle: request → issue → receipt ---------- */
    insertByKey('insert_ist_request', [
      'IST_SAMPLE_REQ3', 'IST_SAMPLE_BR',
      'Requested To SAMPLE SITE B - RANIPET For Ref.No. 10072026 On 10-07-2026 - GENERAL',
      '10-07-2026', '10072026', 'IST_SAMPLE_BR', 'PSK - TN',
      'IPRO/26/SAMPLE03', 'GENERAL', '10-07-2026', 'SAMPLE SITE A - CHENNAI',
      'sample-seed', 'sample-seed', '10-07-2026 09:00:00',
      'IST_SAMPLE_P2', 'IST_SAMPLE_P1', 'PENDING',
    ]);
    insertByKey('insert_ist_request_detail', [
      'IST_SAMPLE_REQ3_d0', 'IST_SAMPLE_REQ3', '15-07-2026', '200',
      'IST_SAMPLE_I1', 'CFT', 'P Sand (sample item)', 'P SAND-CFT',
    ]);
    db.runSync(`UPDATE IBREQBASIC SET ISSUEFLAG = '1' WHERE IBREQBASICID = 'IST_SAMPLE_REQ3'`);

    insertByKey('insert_ist_issue', [
      'IST_SAMPLE_ISS2', 'IPRO/26/SAMPLE03', 'IST_SAMPLE_REQ3',
      'Material Transfer To SAMPLE SITE A - CHENNAI For Ref.No. IPRO/26/SAMPLE03 On 12-07-2026 - OTHERS',
      'Rs. Eleven Thousand Six Hundred Eighty Only', '11680',
      '12-07-2026', '12072026', 'PSK - TN',
      'IPI/26/PT/SAMPLE02', 'IST_SAMPLE_BR', '12-07-2026',
      'sample-seed', 'sample-seed', '12-07-2026 10:30:00',
      'IST_SAMPLE_P1', 'IST_SAMPLE_P2',
      'NO', 'NO', '11680', 'PENDING',
      '110', 'OWN TRANSPORT', '9822011223', 'KUMAR R',
      'TIPPER', 'OWN VEHICLE', '6:10 PM', '2:20 PM', 'TN 09 CJ 8821',
      'CONSUME MATERIAL', 'OTHERS',
    ]);
    insertByKey('insert_ist_issue_detail', [
      'IST_SAMPLE_ISS2_d0', 'IST_SAMPLE_ISS2', 'IST_SAMPLE_REQ3_d0', '1', '15-07-2026',
      '11680', '58.4', '58.4', '200', '200', '200', '1500',
      'IST_SAMPLE_I1', 'CFT', 'P Sand (sample item)', '1', 'P SAND-CFT',
      '2517', 'Inputs', 'NO',
      '11680', '11680', '0', '0', '0', '0', '0', '0', '0',
    ]);
    insertByKey('insert_ist_stockvalue', [
      'IST_SAMPLE_ISS2_stk0', '12-07-2026', '12-07-2026 10:30:00', '200', 'IST-ISSUE', 'MINUS',
      'IST_SAMPLE_P2', 'IST_SAMPLE_I1', 'sample-seed', '12-07-2026 10:30:00',
    ]);
    db.runSync(`UPDATE IBISSUEBASIC SET RECEIPTFLAG = '1' WHERE IBISSUEBASICID = 'IST_SAMPLE_ISS2'`);

    insertByKey('insert_ist_receipt', [
      'IST_SAMPLE_REC1', 'IST_SAMPLE_ISS2', '12-07-2026', 'IPI/26/PT/SAMPLE02',
      'Material Received From SAMPLE SITE B - RANIPET For Ref.No. On 14-07-2026 - IPI/26/PT/SAMPLE02',
      'Rs. Eleven Thousand Six Hundred Eighty Only', '11680',
      '14-07-2026', 'DC-4521', 'IPR/26/PX/SAMPLE01', 'IST_SAMPLE_BR', '14-07-2026',
      'SAMPLE SITE A - CHENNAI', 'sample-seed', '14-07-2026 16:40:00',
      'IST_SAMPLE_P1', 'IST_SAMPLE_P2', '11680', 'PENDING',
      '9822011223', 'KUMAR R', 'TIPPER', 'OWN VEHICLE', '6:10 PM', '2:20 PM', 'TN 09 CJ 8821',
      'CONSUME MATERIAL', 'OTHERS', '', '', '', 'DC-4521', '14-07-2026', '', '',
    ]);
    insertByKey('insert_ist_receipt_detail', [
      'IST_SAMPLE_REC1_d0', 'IST_SAMPLE_REC1', 'IST_SAMPLE_ISS2_d0', '', '200',
      '11680', '58.4', '200', '200', '200',
      'IST_SAMPLE_I1', 'CFT', 'P Sand (sample item)', '1', 'P SAND-CFT',
      '0', '2517', 'NO', 'Inputs',
      '0', '11680', '0', '0', '0', '0', '0', '0', '11680',
    ]);
    insertByKey('insert_ist_stockvalue', [
      'IST_SAMPLE_REC1_stk0', '14-07-2026', '14-07-2026 16:40:00', '200', 'IST-RECEIPT', 'PLUS',
      'IST_SAMPLE_P1', 'IST_SAMPLE_I1', 'sample-seed', '14-07-2026 16:40:00',
    ]);

    console.log('✅ IST sample data seeded (Site-to-Site Transfer test data)');
  } catch (e) {
    // Sample data must never break the screen — log and move on.
    console.error('⚠️ IST sample data seed failed:', e);
  }
};
