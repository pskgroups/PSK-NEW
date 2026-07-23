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
      INSERT OR IGNORE INTO QCENTRY_POST (
        projid,
        branchid,
        templateid,
        templatedesc,
        grnqty,
        lotyn,
        unitid,
        itemid,
        itemdesc,
        grnno,
        grndate,
        qc_stage,
        ipadd,
        projectid,
        userid,
        created_by,
        created_on,
        is_cancelled,
        locationid,
        srcdocid,
        cgrnno,
        remarks,
        testedby,
        testresult,
        accqty,
        grndetailid,
        docdate,
        syncstatus,
        lastsynced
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
        syncstatus
      )
      VALUES (?, ?, ?, ?, ?, ?, 0)
      `,

      insert_expensesubmission_post: `
      INSERT OR IGNORE INTO EXPENSESUBMISSION_POST (expensesubmissionid, transid, projid, branchid, docdate, ogstnom, partyid, 
      psuppliername, refdt, refno, budgetcat, expcat, gross, net, netamt, created_by, created_on, partycat, 
      typesofpay, latitude, longitude, budgetreqs,syncstatus, lastsynced)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,

    insert_expensesubmission_details_post: `
      INSERT OR IGNORE INTO EXPENSESUBMISSION_DETAILS_POST 
      (expensesubmissiondetailsid, expensesubmissionid, itemid, eitemid, itemremark, unit, qty, rate, amount, totalamount, syncstatus, lastsynced)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
      `,

    insert_expensesubmission_documents_post: `
      INSERT OR IGNORE INTO EXPENSESUBMISSION_DOCUMENTS_POST (expensesubmissiondocumentsid, expensesubmissionid, docupload, docuploadfilename, syncstatus, lastsynced)
      VALUES (?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,

    insert_unplanexpbasic_post: `
     INSERT OR IGNORE INTO UNPLANEXPBASIC_POST ( unplanexpbasicid, projid, branchid, requestby, expdate, created_by, created_on, userid, expcategory, totreqamt, latitude, longitude, syncstatus, lastsynced)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
   `,

    insert_unplanexpbasic_details_post: `
      INSERT OR IGNORE INTO UNPLANEXPBASIC_DETAILS_POST ( unplanexpbasicdetailsid, unplanexpbasicid, expcategory, expsubcat, exppurpose, cash, hapcard, reqrtgs, reqamount, appcash, 
      appcard, apprtgs, appamt, remarks, objectid1, filename1, syncstatus, lastsynced)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,

    insert_quotdocdetail_post: `
      INSERT OR IGNORE INTO QUOTDOCDETAIL_POST ( quotdocdetailid, unplanexpbasicid, attachfilename, attach, quotno, vendor, amount, docremarks, syncstatus, lastsynced)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,

    insert_unplanexpbasic_approval_post: `
      INSERT OR IGNORE INTO UNPLANEXPBASIC_APPROVAL_POST ( unplanexpbasicapprovalid, unplanexpbasicid, userid, rolename, approvedon, approvedby, firstname, vstatus, remarks, appamt, appsequence, syncstatus, lastsynced)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,

    insert_quotdocdetail_approval_post: `
      INSERT OR IGNORE INTO QUOTDOCDETAIL_APPROVAL_POST ( quotdocdetailapprovalid, quotdocdetailid, unplanexpbasicid, quotappstatus, quotapprovedon, quotapprovedby, syncstatus, lastsynced)
      VALUES (?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,

    insert_expensesubmission_approval_post: `
      INSERT OR IGNORE INTO EXPENSESUBMISSION_APPROVAL_POST ( expensesubmissionapprovalid, dpbasicid, vstatus, userid, rolename, approvedon, firstname, approvedby, remarks, appamt, appsequence, syncstatus, lastsynced)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `,  
  } as const;