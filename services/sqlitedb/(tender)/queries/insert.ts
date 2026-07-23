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

  insert_tender_department: `
    INSERT OR IGNORE INTO TENDER_DEPARTMENT (TENDER_DEPARTMENTID, ENQUIRYDATE, ENTRYDT, TENDERTITLE, 
    CNOTICENUM, NOTICENO, LOC, TENDERDATE, TENDERVALUE, EMD, HOWRECEIVE, RECEIVEDATE, TENDERINFO, 
    REFFROM, REFDETAIL, TENCATEGORY, SECTOR, DEPTPERSON, CREATED_ON, CREATED_BY, 
    CONTACTNO, LATITUDE, LONGITUDE, SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_tender_department_document: `
    INSERT OR IGNORE INTO TENDER_DEPARTMENT_DOCUMENT (TENDER_DEPARTMENT_DOCUMENTID, 
    TENDER_DEPARTMENTID, DOCUPLOAD, DOCUPLOADFILENAME, DOCUPLOAD2, DOCUPLOAD2FILENAME, 
    DOCUPLOAD3, DOCUPLOAD3FILENAME, SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_tender_internet: `
    INSERT OR IGNORE INTO TENDER_INTERNET (TENDER_INTERNETID, ENQUIRYDATE, ENTRYDT, TENDERTITLE, 
    NOTICENO, LOC, TENDERDATE, TENDERVALUE, EMD, PORTALURL, RECEIVETHROUGH, TENDERINFO, REFFROM, 
    REFDETAIL, TENCATEGORY, SECTOR, DEPTPERSON, CREATED_BY, CREATED_ON, CONTACTNO, LATITUDE, LONGITUDE, 
    WEBSITENAME, SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_tender_internet_document: `
    INSERT OR IGNORE INTO TENDER_INTERNET_DOCUMENT (TENDER_INTERNET_DOCUMENTID, TENDER_INTERNETID, 
    DOCUPLOAD, DOCUPLOADFILENAME, DOCUPLOAD2, DOCUPLOAD2FILENAME, DOCUPLOAD3, DOCUPLOAD3FILENAME, 
    SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_tender_newspaper: `
    INSERT OR IGNORE INTO TENDER_NEWSPAPER (TENDER_NEWSPAPERID, ENQUIRYDATE, ENTRYDT, TENDERTITLE, 
    NOTICENO, LOC, TENDERDATE, TENDERVALUE, EMDAMT, PREBIDMEETINGDATE, TENDERINFO, REFFROM, 
    REFDETAIL, TENCATEGORY, SECTOR, DEPTPERSON, CREATED_BY, CREATED_ON, CONTACTNO, PAGENUMBER, PAGESIZE, 
    ADSZIE, EMD, PREBIDDATE, LATITUDE, LONGITUDE, SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_tender_newspaper_document: `
    INSERT OR IGNORE INTO TENDER_NEWSPAPER_DOCUMENT (TENDER_NEWSPAPER_DOCUMENTID, TENDER_NEWSPAPERID, 
    DOCUPLOAD, DOCUPLOADFILENAME, DOCUPLOAD2, DOCUPLOAD2FILENAME, DOCUPLOAD3, DOCUPLOAD3FILENAME, 
    SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_tender_portal: `
    INSERT OR IGNORE INTO TENDER_PORTAL (TENDER_PORTALID, ENQUIRYDATE, ENTRYDT, TENDERTITLE, 
    NOTICENO, LOC, TENDERDATE, TENDERVALUE, EMD, PREBIDDATE, TENDERFEES, TENDERQUALIFY, PUBLISHONPORTAL, 
    TENDERINFO, REFFROM, REFDETAIL, TENCATEGORY, SECTOR, DEPTPERSON, CREATED_BY, CREATED_ON, CONTACTNO, 
    LATITUDE, LONGITUDE, PORTALURL, TENDERIDORNUM, SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_tender_portal_document: `
    INSERT OR IGNORE INTO TENDER_PORTAL_DOCUMENT (TENDER_PORTAL_DOCUMENTID, TENDER_PORTALID, 
    DOCUPLOAD, DOCUPLOADFILENAME, DOCUPLOAD2, DOCUPLOAD2FILENAME, DOCUPLOAD3, DOCUPLOAD3FILENAME, 
    SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

  insert_tender_approval: `
    INSERT OR IGNORE INTO TENDER_APPROVAL (TENDER_APPROVALID, TENDERENQUIRYID, APPSTS, APPON, USERNAME, REMARKS, SYNCSTATUS, LASTSYNCED)
    VALUES (?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `,

} as const;