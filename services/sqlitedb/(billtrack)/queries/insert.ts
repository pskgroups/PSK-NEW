export const insertQueries = {
  insert_changelog: `
    INSERT OR IGNORE INTO CHANGELOG (id, TABLENAME, RECTYPE, RECORDID, SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,
  insert_tfubasic_post: `
    INSERT OR IGNORE INTO TFUBASIC_POST (id, created_on, status, taskcomment, docdate, created_by, latitude, longitude, uploaddoc2, uploaddoc2filename, syncstatus, lastsynced)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,
  insert_tallbasic_post: `
    INSERT OR IGNORE INTO TALLBASIC_POST (docdate, created_by, created_on, jobdetails, latitude, longitude, projid, billno, taskdelcat, taskdelspcat, taskdescription, remarks, duedate, cusname, tallbasicid, docupload1uri, docupload1filename, syncstatus, lastsynced)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,
  insert_escalatemd_post: `
    INSERT OR IGNORE INTO ESCALATEMD_POST (project_id, bill_id, created_by, created_on, remarks, reason, type, latitude, longitude, taskid, syncstatus, lastsynced)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,
  insert_adhtcbasic_post: `
    INSERT OR IGNORE INTO ADHTCBASIC_POST (projid, taskid, billno, allocatedto, duedate, remarks, created_by, created_on, tpiority, allocatedby, status, docdate, allcatto, latitude, longitude, syncstatus, lastsynced)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,
  insert_euser: `
    INSERT OR REPLACE INTO EUSER (USERID, USERNAME, FIRSTNAME, LASTNAME, MOBILENUMBER, ENABLED, ROLENAME, SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_QCEntry_post: `
    INSERT OR IGNORE INTO QCENTRY_POST (projid,branchid,templateid,templatedesc,grnqty,lotyn,unitid,itemid,itemdesc,grnno,grndate,qc_stage,ipadd,projectid,userid,created_by,created_on,is_cancelled,locationid,srcdocid,cgrnno,remarks,testedby,testresult,accqty,grndetailid,docdate,syncstatus,lastsynced
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,

      insert_QCEntry_details_post: `
    INSERT INTO QCENTRY_DETAILS_POST (
      grndetailid,
      testdesc,
      valueormanual,
      startvalue,
      endvalue,
      qctestresult,
      remarks,
      syncstatus
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    `,
    insert_QCEntry_documents_post: `
    INSERT OR IGNORE INTO QCENTRY_DOCUMENTS_POST (grndetailid, objectid, filename, docdesc, screendesc, syncstatus, lastsynced)
    VALUES (?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,
    
insert_mobile_notification: `
INSERT OR IGNORE INTO MOBILE_NOTIFICATION (
  NOTIFICATIONID,
  IS_READ,
  READ_TIME,
  IS_DELETE,
  DELETE_TIME,
  TKDESCRIPTION,
  DUEDATE,
  TASKTYPE,
  ALLOCATIONTO,
  PROJID,
  BILLNO,
  BILLAMOUNT,
  CREATED_BY,
  CREATED_ON,
  IS_CANCELLED,
  SYNCSTATUS,
  LASTSYNCED
)
VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
`,

insert_DirectPurchase_Approve_Post: `
INSERT OR IGNORE INTO DIRECTPURCHASE_APPROVE_POST (userid, rolename, dpbasicid, vstatus, approvedon, approvedby, appuserid, syncstatus, lastsynced)
VALUES (?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_GRNApprovalDetail: `
INSERT OR IGNORE INTO GRNAPPROVALDETAIL (userid, grnbasicid, approvedon, rolename, firstname, syncstatus, lastsynced)
VALUES (?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_GRNApprovalDetail_documents: `
INSERT OR IGNORE INTO GRNAPPROVALDETAIL_DOCUMENTS (grnapprovaldetailid, objectid, filename, docdesc, screendesc, syncstatus, lastsynced)
VALUES (?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_directpurchase_post: `
INSERT OR IGNORE INTO DIRECTPURCHASE_POST (
  localtransid, transid, projid, partyid, recfromstate, docdate, refdt, refno,
  locid, sergroup, servicetype, subsubcat, typeofbill, gross, net, budgetreqs,
  created_by, created_on, remarks, capitalpuryn, syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_directpurchase_details_post: `
INSERT OR IGNORE INTO DIRECTPURCHASE_DETAILS_POST (
  directpurchasedetailid, localtransid, itemid, unit, hsncode, itceligibleyn, itceligibletype,
  qty, rate, amount, gstassvalue, totalamount, disctype, discper, discamount,
  sgstper, sgstamt, cgstper, cgstamt, igstper, igstamt, taxper, taxamt, totper,
  syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_directpurchase_documents_post: `
INSERT OR IGNORE INTO DIRECTPURCHASE_DOCUMENTS_POST (
  directpurchasedocumentid, localtransid, docupload, docuploadfilename, docdesc, syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_stockissuerequest_post: `
INSERT OR IGNORE INTO STOCKISSUEREQUEST_POST (
  localtransid, projid, branchid, tlocid, flocid, empid, docdate, prodorddate,
  remarks, narration, ipadd, created_by, created_on, latitude, longitude, boqun, boqalias,
  syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_stockissuerequest_details_post: `
INSERT OR IGNORE INTO STOCKISSUEREQUEST_DETAILS_POST (
  stockissuerequestdetailid, localtransid, itemid, qty, unit, issuedqty, receiptqty,
  syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_hindrance_task_update_owner_post: `
INSERT OR IGNORE INTO HINDRANCE_TASK_UPDATE_OWNER_POST (
  tallbasicid, tsequence, talltodetailrow, fullname, mobilenumber, allocatedto, syncstatus, lastsynced)
VALUES (?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,


insert_hindrance_task_create_post: `
INSERT OR IGNORE INTO HINDRANCE_TASK_CREATE_POST (
  localtransid, docdate, created_by, created_on, jobdetails, latitude, longitude, projid, billno, taskdelcat, taskdelspcat, taskdescription, remarks, duedate, cusname, tsequence, talltodetailrow, fullname, mobilenumber, allocatedto, syncstatus, lastsynced)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_hindrance_task_create_document_post: `
INSERT OR IGNORE INTO HINDRANCE_TASK_CREATE_DOCUMENT_POST (
  localtransid, docupload, docuploadfilename, docdesc, syncstatus, lastsynced)
VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_hindrance_task_update_post: `
INSERT OR IGNORE INTO HINDRANCE_TASK_UPDATE_POST (
  localtransid, docdate, taskdelcat, taskdelspcat, taskdescription, remarks, duedate, cusname, tallbasicid, tsequence, talltodetailrow, fullname, mobilenumber, allocatedto, syncstatus, lastsynced)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_grn_post: `
INSERT OR IGNORE INTO GRN_POST (
  grnbasicid, projid, branchid, po, partyid, refno, refdate, locid, modeoftransports,
  vchno, drivername, registration_date, owner_name, vehicle_category, permanent_address,
  grossvalidation, remarks, docdate, created_by, created_on, drivermobile, weighgross,
  weightare, weighnet, ewaybillno, ewayvalidupto, ewaydocupload, ewaydocuploadfilename,
  cordelpname, cordelpmobno, corsendby, corsenloc, correcpdt, correctime, correcvby,
  corsername, cortrackno, corawbno, corconsno, idprftype, idprfno, gstno, ewaybilldate,
  syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

// inser_grn_ewaybill_doc_post: `
// INSERT OR IGNORE INTO GRN_EWAYBILL_DOCUMENT_POST (
//   grnwaybilldocid, grnbasicid, ewaydocupload, ewaydocuploadfilename, syncstatus, lastsynced
// )
// VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
// `,

insert_vehicle_arrival_log: `
INSERT OR REPLACE INTO VEHICLE_ARRIVAL_LOG (
  VEHICLEARRIVALLOGID, vchno, category, arrivedon, photouri,
  ownername, makermodel, fueltype, vehicleclass, drivername, drivermobile, created_by,
  remarks, syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_grn_details_post: `
INSERT OR IGNORE INTO GRN_DETAILS_POST (
  grnbasicid, refdno, podate, itemid, itembrand, itemcolor, itemsize,
  unit, pcf, pendqty, dcqty, rejqty, refdetailid, qclocid, reclocdetailid, qc,
  syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_grn_mesmdt_post: `
INSERT OR IGNORE INTO GRN_MESMDT_POST (
  grnmesmdetailid, grnbasicid, mesaccqty, mesrejqty, mesqty, mesdepth, mesbrdth, meslen,
  mesnos, mesunit, mesitem, syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_grn_mesmqc_post: `
INSERT OR IGNORE INTO GRN_MESMQC_POST (
  grnmesmqcid, grnbasicid, msqcstatus, msvisqcparam, syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_grn_documents_post: `
INSERT OR IGNORE INTO GRN_DOCUMENTS_POST (
  grndocdetailid, grnbasicid, docupload, docuploadfilename, docdesc, syncstatus, lastsynced
)
VALUES (?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,
insert_grn_unloaddets_post: `
    INSERT INTO GRN_UNLOADDETS_POST (
        GRNUNLOADID,
        GRNBASICID,
        FROMTIME,
        TOTIME
    )
    VALUES (?, ?, ?, ?)
`,

/* ---------- SITE TO SITE TRANSFER (Inter Project Request / Issues / Receipt) ---------- */

insert_ist_request: `
INSERT OR IGNORE INTO IBREQBASIC (
  IBREQBASICID, BRANCHID, NARRATION, ISSUEFLAG, REFDATE, REFNO,
  TOBRANCHMASTID, TOBRANCHID, DOCID, DCTYPE, DOCDATE, PROJECTID, USERID,
  CREATED_BY, CREATED_ON, IS_CANCELLED, TOPROJID, PROJID, APPROVALSTATUS,
  SYNCSTATUS, LASTSYNCED
)
VALUES (?, ?, ?, '0', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'F', ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_ist_request_detail: `
INSERT OR IGNORE INTO IBREQDETAIL (
  IBREQDETAILID, IBREQBASICID, DUEDATE, QTY, ITEMMASTERID, UNIT, ITEMDESC, ITEMID,
  SYNCSTATUS, LASTSYNCED
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_ist_issue: `
INSERT OR IGNORE INTO IBISSUEBASIC (
  IBISSUEBASICID, REQUESTNO, IBREQBASICID, NARRATION, AMTWRDS, GROSS, RECEIPTFLAG,
  REFDATE, REFNO, TOBRANCHID, DOCID, BRANCHID, DOCDATE, USERID,
  CREATED_BY, CREATED_ON, IS_CANCELLED, TOPROJID, PROJID,
  EWAYBILLNO, EWAYBILLYN, NET, APPROVALSTATUS,
  DISTANCE, TRANSPORTERNAME, DRIVERMOBILE, DRIVERNAME, VEHICLETYPE,
  MODEOFTRANSPORT, VECHICALOUT, VECHICALIN, VECHICAL, MATERIALTYPE, APPROVALTYPE,
  SYNCSTATUS, LASTSYNCED
)
VALUES (?, ?, ?, ?, ?, ?, '0', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'F', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_ist_issue_detail: `
INSERT OR IGNORE INTO IBISSUEDETAIL (
  IBISSUEDETAILID, IBISSUEBASICID, IBREQDETAILID, IBISSUEDETAILROW, DUEDATE,
  AMOUNT, RATE, COSTRATE, QTY, PENDINGQTY, REQUESTEDQTY, ISTOCK,
  ITEMMASTERID, UNIT, ITEMDESC, SNO, ITEMID, HSNCODE, ITCELIGIBLETYPE, ITCELIGIBLEYN,
  TOTALAMT, GSTASSVALUE, TAXAMT, IGSTAMT, IGSTPER, CGSTAMT, CGSTPER, SGSTAMT, SGSTPER,
  SYNCSTATUS, LASTSYNCED
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_ist_receipt: `
INSERT OR IGNORE INTO IBRECBASIC (
  IBRECBASICID, IBISSUEBASICID, ISSUEDT, ISSUENO, NARRATION, AMTWRDS, GROSS,
  REFDATE, REFNO, DOCID, BRANCHID, DOCDATE, PROJECTID,
  CREATED_BY, CREATED_ON, TOPROJID, PROJID, NET, APPROVALSTATUS,
  DRIVERMOBILE, DRIVERNAME, VEHICLETYPE, MODEOFTRANSPORT, VECHICALOUT, VECHICALIN,
  VECHICAL, MATERIALTYPE, APPROVALTYPE, EWAYBILLNO, GSTNO, EWAYBILLDATE, DCNO, DCDATE, DCPHOTOURI, DCPHOTONAME,
  SYNCSTATUS, LASTSYNCED
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_ist_receipt_detail: `
INSERT OR IGNORE INTO IBRECDETAIL (
  IBRECDETAILID, IBRECBASICID, IBISSUEDETAILID, REASON, RECDQTY,
  AMOUNT, RATE, QTY, IQTY, REQUESTEDQTY,
  ITEMMASTERID, UNIT, ITEMDESC, SNO, ITEMID, GSTPER, HSNCODE, ITCELIGIBLEYN, ITCELIGIBLETYPE,
  TAXAMT, TOTALAMT, IGSTAMT, IGSTPER, CGSTAMT, CGSTPER, SGSTAMT, SGSTPER, GSTASSVALUE,
  SYNCSTATUS, LASTSYNCED
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
`,

insert_ist_stockvalue: `
INSERT OR IGNORE INTO STOCKVALUE (
  STOCKVALUEID, DOCDATE, DOCTIME, QTY, STOCKTYPE, PLUSORMINUS, PROJID, ITEMID,
  IS_CANCELLED, CREATED_BY, CREATED_ON, SYNCSTATUS, LASTSYNCED
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'F', ?, ?, 0, CURRENT_TIMESTAMP)
`,
} as const;