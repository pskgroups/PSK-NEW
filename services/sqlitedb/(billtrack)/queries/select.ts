export const selectQueries = {
    select_changelog: `
    SELECT
      id,
      TABLENAME,
      RECTYPE,
      RECORDID
    FROM CHANGELOG    
  `,

    select_changelog_fetch_records: `
    SELECT
      TABLENAME,
      RECORDID,
      RECTYPE
    FROM CHANGELOG
    WHERE SYNCSTATUS=0
  `,

    select_syncmode: `
    SELECT CASE WHEN COUNT(*)>0 THEN 'increment' ELSE 'full' END AS SYNCMODE,
    MAX(AUTOID) AS LASTID
    FROM CHANGELOG
  `,

    select_last_sync_time: `
    SELECT MAX(LASTSYNCED) as created_on
    FROM CHANGELOG
  `,

    save_user_details: `
    select e.userid as id,e.username as mailid,e.firstname,e.lastname,mb.mobuserrole as rolename,
    e.mobilenumber,e.enabled
    from mobapprolebasic mb,mobroleuserdetail md,euser e
    where mb.mobapprolebasicid=md.mobapprolebasicid
    and md.mobusername=e.username and (mb.is_cancelled='F' or coalesce(mb.is_cancelled,'')='')
    and e.enabled='T' and e.username=?
  `,

    select_screen_permissions: `
    select DISTINCT md.mobappuserdetailid,mb.modulename,mb.userrole,mb.tab,ma.mobaction,md.visibleyn
    from mobappuserbasic mb,mobappuserdetail md,mobappuseraction ma
    where mb.mobappuserbasicid=md.mobappuserbasicid
    and (mb.is_cancelled='F' or coalesce(mb.is_cancelled,'')='') 
    and md.mobaction=ma.mobappuseractionid 
    and mb.userrole=?
    and md.visibleyn='T'
  `,

    select_check: `
    select td.tallbasicid,
    case when max(case when td.taskgrp='BILL SUBMISSION & PASSING' and td.status='COMPLETED'
    and CAST(td.talltodetailrow AS INTEGER)=(select max(CAST(td2.talltodetailrow AS INTEGER)) from talltodetail td2 where td2.tallbasicid=td.tallbasicid and td2.taskgrp='BILL SUBMISSION & PASSING')
    then 1  else 0 end)=1 then 'BILL REALISATION' when max(case when td.taskgrp = 'BILL REALISATION' and td.status = 'COMPLETED' then 1 else 0 end) = 1 then 'BILL REALISATION'
    when max(case when td.taskgrp='BILL PREPARATION' and td.status='COMPLETED' and CAST(td.talltodetailrow AS INTEGER)=( select max(CAST(td2.talltodetailrow AS INTEGER)) from talltodetail td2
    where td2.tallbasicid=td.tallbasicid and td2.taskgrp='BILL PREPARATION') then 1 else 0 end)=1 then 'BILL SUBMISSION & PASSING'
    when max(case when td.taskgrp = 'BILL SUBMISSION & PASSING' and td.status = 'COMPLETED' then 1 else 0 end) = 1 then 'BILL REALISATION' else 'BILL PREPARATION' end as taskgrp
    from talltodetail td
    group by td.tallbasicid
  `,

    select_user: `
    SELECT username as mailid,FIRSTNAME as firstname,MOBILENUMBER as mobilenumber,rolename as rolename
    FROM EUSER
    WHERE ENABLED='T' AND (USERID)=(?)
  `,

    select_billtargetcore: `
    SELECT COUNT(*) as count
    FROM BILLTARGETCORE WHERE UPPER(FOLLOWUPTYPE)='BILL FOLLOWUP'
    AND IS_CANCELLED='F'
  `,


    force_sync_tfubasic_post: `
    SELECT TFUBASIC_POSTID, id, created_on, status, taskcomment, docdate, created_by, latitude, longitude,
    uploaddoc2, uploaddoc2filename
    FROM TFUBASIC_POST
    WHERE syncstatus=0
    ORDER BY created_on DESC
  `,

    force_sync_tallbasic_post: `
    SELECT TALLBASIC_POSTID, docdate, created_by, created_on, jobdetails, latitude, longitude, projid, billno, taskdelcat, taskdelspcat, taskdescription, remarks, duedate, cusname, tallbasicid, docupload1uri, docupload1filename
    FROM TALLBASIC_POST
    WHERE syncstatus=0
    ORDER BY created_on DESC
  `,

    force_sync_talltodetail_post: `
    SELECT TALLTODETAILID, docdate, taskdelcat, taskdelspcat, taskdescription, remarks, duedate, cusname, tallbasicid
    FROM TALLTODETAIL_POST
    WHERE syncstatus=0
  `,

    force_sync_escalatemd_post: `
    SELECT ESCALATEMD_POSTID, project_id, bill_id, created_by, created_on, remarks, reason, type, latitude, longitude, taskid
    FROM ESCALATEMD_POST
    WHERE syncstatus=0
    ORDER BY created_on DESC
  `,

    force_sync_adhtcbasic_post: `
    SELECT ADHTCBASIC_POSTID, projid, taskid, billno, allocatedto, duedate, remarks, created_by, created_on, tpiority, allocatedby, status, docdate, allcatto, latitude, longitude
    FROM ADHTCBASIC_POST
    WHERE syncstatus=0
    ORDER BY created_on DESC
  `,

    force_sync_qcEntry_post: `SELECT QCENTRY_POSTID, projid,branchid,templateid,templatedesc,grnqty,lotyn,unitid,itemid,itemdesc,grnno,grndate,qc_stage,ipadd,projectid,userid,created_by,created_on,is_cancelled,locationid,srcdocid,cgrnno,remarks,testedby,testresult,accqty,grndetailid,docdate,syncstatus,lastsynced
        FROM QCENTRY_POST
        WHERE syncstatus=0
        ORDER BY created_on DESC
    `,

    force_sync_qcEntryDetails_post: `SELECT QCENTRY_DETAILS_POSTID, grndetailid, testdesc, valueormanual, startvalue, endvalue, qctestresult, remarks, syncstatus
        FROM QCENTRY_DETAILS_POST
        WHERE 
        syncstatus=0 AND grndetailid=?
        ORDER BY QCENTRY_DETAILS_POSTID DESC
    `,
    force_sync_qcEntryDocuments_post: `SELECT QCENTRY_DOCUMENTS_POSTID, grndetailid, objectid, filename, docdesc, screendesc, syncstatus
        FROM QCENTRY_DOCUMENTS_POST
        WHERE syncstatus=0 AND grndetailid=?
        ORDER BY QCENTRY_DOCUMENTS_POSTID DESC
    `,

    force_sync_directPurchaseApprove_post: `SELECT DIRECTPURCHASE_APPROVE_POSTID, userid, rolename, dpbasicid, vstatus, approvedon, approvedby, appuserid, syncstatus
        FROM DIRECTPURCHASE_APPROVE_POST
        WHERE syncstatus=0
        ORDER BY DIRECTPURCHASE_APPROVE_POSTID DESC
    `,

    force_sync_grnApprovalDetail_post: `SELECT GRNAPPROVALDETAILID, userid, grnbasicid, approvedon, rolename, firstname, syncstatus
        FROM GRNAPPROVALDETAIL
        WHERE syncstatus=0
        ORDER BY GRNAPPROVALDETAILID DESC
    `,

    force_sync_grnApprovalDetail_documents_post: `SELECT GRNAPPROVALDETAIL_DOCUMENTSID, grnapprovaldetailid, objectid, filename, docdesc, screendesc, syncstatus
        FROM GRNAPPROVALDETAIL_DOCUMENTS
        WHERE syncstatus=0 AND grnapprovaldetailid=?
        ORDER BY GRNAPPROVALDETAIL_DOCUMENTSID DESC
    `,

    force_sync_directpurchase_post: `SELECT DIRECTPURCHASE_POSTID, localtransid, transid, projid, partyid, recfromstate,
        docdate, refdt, refno, locid, sergroup, servicetype, subsubcat, typeofbill, gross, net,
        budgetreqs, created_by, created_on, remarks, capitalpuryn, syncstatus, lastsynced
        FROM DIRECTPURCHASE_POST
        WHERE syncstatus=0
        ORDER BY DIRECTPURCHASE_POSTID DESC
    `,

    force_sync_directpurchase_details_post: `SELECT DIRECTPURCHASE_DETAILS_POSTID, directpurchasedetailid, localtransid, itemid, unit,
        hsncode, itceligibleyn, itceligibletype, qty, rate, amount, gstassvalue, totalamount,
        disctype, discper, discamount, sgstper, sgstamt, cgstper, cgstamt, igstper, igstamt,
        taxper, taxamt, totper, syncstatus, lastsynced
        FROM DIRECTPURCHASE_DETAILS_POST
        WHERE syncstatus=0
        ORDER BY DIRECTPURCHASE_DETAILS_POSTID DESC
    `,

    force_sync_directpurchase_documents_post: `SELECT DIRECTPURCHASE_DOCUMENTS_POSTID, directpurchasedocumentid, localtransid, docupload,
        docuploadfilename, docdesc, syncstatus, lastsynced
        FROM DIRECTPURCHASE_DOCUMENTS_POST
        WHERE syncstatus=0
        ORDER BY DIRECTPURCHASE_DOCUMENTS_POSTID DESC
    `,

    force_sync_stockissuerequest_post: `SELECT STOCKISSUEREQUEST_POSTID, localtransid, projid, branchid, tlocid, flocid, empid,
        docdate, prodorddate, remarks, narration, ipadd, created_by, created_on, latitude, longitude,
        boqun, boqalias, syncstatus, lastsynced
        FROM STOCKISSUEREQUEST_POST
        WHERE syncstatus=0
        ORDER BY STOCKISSUEREQUEST_POSTID DESC
    `,

    force_sync_stockissuerequest_details_post: `SELECT STOCKISSUEREQUEST_DETAILS_POSTID, stockissuerequestdetailid, localtransid, itemid,
        qty, unit, issuedqty, receiptqty, syncstatus, lastsynced
        FROM STOCKISSUEREQUEST_DETAILS_POST
        WHERE syncstatus=0
        ORDER BY STOCKISSUEREQUEST_DETAILS_POSTID DESC
    `,

    force_sync_grn_post: `SELECT GRNBASICID, projid, branchid, po, partyid, refno, refdate, locid,
        modeoftransports, vchno, drivername, registration_date, owner_name, vehicle_category,
        permanent_address, grossvalidation, remarks, docdate, created_by, created_on, drivermobile,
        weighgross, weightare, weighnet, ewaybillno, ewayvalidupto, ewaydocupload, ewaydocuploadfilename,
        cordelpname, cordelpmobno, corsendby, corsenloc, correcpdt, correctime, correcvby, corsername,
        cortrackno, corawbno, corconsno, idprftype, idprfno, gstno, ewaybilldate,
        grnstatus, holdreason, holdstep, holditemindex, heldby, heldon,
        assignedto, assignedtoname, assignedby, assignedon,
        syncstatus, lastsynced
        FROM GRN_POST
        WHERE syncstatus=0
        ORDER BY GRNBASICID DESC
    `,

    /* Held GRNs list (for the "Held GRNs" screen). Newest first. */
    select_held_grns: `SELECT GRNBASICID, projid, po, partyid, vchno, drivername,
        remarks, created_by, created_on, grnstatus, holdreason, holdstep, holditemindex,
        heldby, heldon, syncstatus
        FROM GRN_POST
        WHERE grnstatus='HOLD'
        ORDER BY heldon DESC
    `,

    /* Full held GRN basic row for resume. */
    select_held_grn_by_id: `SELECT * FROM GRN_POST WHERE GRNBASICID = ? AND grnstatus='HOLD'`,

    /* Held GRN detail rows for resume. */
    select_held_grn_details: `SELECT * FROM GRN_DETAILS_POST WHERE grnbasicid = ?`,

    force_sync_grn_details_post: `SELECT GRNDETAILID, grnbasicid, refdno, podate, itemid,
        itembrand, itemcolor, itemsize, unit, pcf, pendqty, dcqty, rejqty, refdetailid, qclocid,
        reclocdetailid, qc, syncstatus, lastsynced
        FROM GRN_DETAILS_POST
        WHERE syncstatus=0
        ORDER BY GRNDETAILID DESC
    `,

    force_sync_grn_mesmdt_post: `SELECT GRNMESMDETAILID, grnbasicid, mesaccqty, mesrejqty,
        mesqty, mesdepth, mesbrdth, meslen, mesnos, mesunit, mesitem, syncstatus, lastsynced
        FROM GRN_MESMDT_POST
        WHERE syncstatus=0
        ORDER BY GRNMESMDETAILID DESC
    `,

    force_sync_grn_mesmqc_post: `SELECT GRNMESMQCID, grnbasicid, msqcstatus, msvisqcparam,
        syncstatus, lastsynced
        FROM GRN_MESMQC_POST
        WHERE syncstatus=0
        ORDER BY GRNMESMQCID DESC
    `,

    force_sync_grn_unloaddets_post: `SELECT GRNUNLOADDETSID, grnbasicid, fromtime, totime,
        syncstatus, lastsynced
        FROM GRN_UNLOADDETS_POST
        WHERE syncstatus=0
        ORDER BY GRNUNLOADDETSID DESC
    `,

    /* Vehicle arrival log (Known / Ignored / GRN vehicles) — searchable report.
       Params: searchPattern, searchPattern, category, category */
    select_vehicle_arrival_log: `SELECT VEHICLEARRIVALLOGID, vchno, category, arrivedon, photouri,
        ownername, makermodel, fueltype, vehicleclass, drivername, drivermobile, created_by, remarks
        FROM VEHICLE_ARRIVAL_LOG
        WHERE (? = '%%' OR upper(vchno) LIKE upper(?))
        AND (? = 'ALL' OR category = ?)
        ORDER BY arrivedon DESC
    `,

    /* Count of vehicles that arrived today (dashboard card). */
    select_vehicle_arrivals_today_count: `SELECT COUNT(*) AS cnt
        FROM VEHICLE_ARRIVAL_LOG
        WHERE date(arrivedon) = date('now', 'localtime')
        AND created_by <> 'sample-data'
    `,

    /* Latest marking for a plate — used BEFORE the Vahan check: a vehicle already
       marked KNOWN/IGNORED goes straight to the arrival report, not into GRN.
       Params: vchno */
    select_vehicle_last_category: `SELECT vchno, category, ownername, makermodel, fueltype, vehicleclass
        FROM VEHICLE_ARRIVAL_LOG
        WHERE upper(trim(vchno)) = upper(trim(?)) AND created_by <> 'sample-data'
        ORDER BY arrivedon DESC
        LIMIT 1
    `,

    /* GST lookup used by the CreateGRN documents step (party card).
       Returns both upper/lower-case aliases used by the UI. Params: gstno */
    Select_gst_details: `
    select partymastid as PARTYMASTID, partyid as PARTYID, partyname as PARTYNAME,
           partyname as partyname, gstno as gstno
        from partymast pm
        where upper(trim(pm.GSTNO)) = upper(trim(?))
        and (pm.ACTIVEYN='YES' or pm.activeyn='NO' AND INACTIVEDATE >= date('now'))
        and IS_CANCELLED='F'
        limit 1
    `,

    /* Vendor lookup by GST number (from the e-way bill QR code). Params: gstno */
    select_party_by_gstno: `
    select partymastid as partymastid, partyid as partyid, gstno as gstno
        from partymast pm
        where upper(trim(pm.GSTNO)) = upper(trim(?))
        and (pm.ACTIVEYN='YES' or pm.activeyn='NO' AND INACTIVEDATE >= date('now'))
        and partycat in('SUPPLIER','TRANSPORTER')
        and IS_CANCELLED='F'
        limit 1
    `,

    /* Site staff mapped to a project (with app login id) — held-GRN assignment list.
       Params: projectmastid, projectmastid */
    select_grn_assignable_users: `
    select distinct el.loginid as loginid, e.empname as empname
        from empmast e, emplogindetails el, prjuserdetail p
        where e.empmastid = el.empmastid
        and el.loginid = p.usercreid
        and e.eactive='YES'
        and (? = '' or p.projectmastid = ?)
    `,

    force_sync_grn_documents_post: `SELECT GRNDOCDETAILID, grnbasicid, docupload,
        docuploadfilename, docdesc, syncstatus, lastsynced
        FROM GRN_DOCUMENTS_POST
        WHERE syncstatus=0
        ORDER BY GRNDOCDETAILID DESC
    `,

    select_projectmast: `
    SELECT DISTINCT PM.PROJECTMASTID as id,PM.PROJID as projectName
    FROM PROJECTMAST PM
    JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID
    JOIN billtargetcore bt on bt.projid = pm.projectmastid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
    left join prjuserdetail pud on pud.projectmastid = pm.projectmastid and LOWER(pud.usercreid) = LOWER(?)
    WHERE PM.IS_CANCELLED='F'
    AND PM.ACCCENTER=1704681445524
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(PUD.USERCREID) = lower(?)
            )
    )
    UNION
    SELECT DISTINCT PM.PROJECTMASTID as id,PM.PROJID as projectName
    FROM PROJECTMAST PM 
    left join prjuserdetail pud on pud.projectmastid = pm.projectmastid and LOWER(pud.usercreid) = LOWER(?)
    JOIN REFUNDCORE PB ON PM.PROJECTMASTID=PB.PROJID
    AND PM.IS_CANCELLED='F' AND PB.IS_CANCELLED='F'
    AND PM.ACCCENTER=1704681445524
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(PUD.USERCREID) = lower(?)
            )
    )
  `,

    select_adhoc_projectmast: `
    SELECT PM.PROJECTMASTID as id,PM.PROJID as projectName
    from projectmast pm
    left join prjuserdetail pud on 
    pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
    and pm.is_cancelled='F' and pm.acccenter=1704681445524
    JOIN projbillmast pb ON pm.projectmastid=pb.projectmastid 
    join billtargetcore b on b.projid=pm.projectmastid and pb.projectmastid=b.projid and b.billno=pb.projbillmastid and b.is_cancelled='F' and b.receiveyn<>'Received'
    where (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(PUD.USERCREID) = LOWER(?)
            )
    )
  `,

    select_adhoc_projectmast_billno: `
    SELECT PB.BILLNO as billno,PB.PROJBILLMASTID as projbillmastid
    from projectmast pm
    left join prjuserdetail pud on 
    pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
    and pm.is_cancelled='F' and pm.acccenter=1704681445524
    JOIN projbillmast pb ON pm.projectmastid=pb.projectmastid 
    join billtargetcore b on b.projid=pm.projectmastid and pb.projectmastid=b.projid and b.billno=pb.projbillmastid and b.is_cancelled='F' and b.receiveyn<>'Received'
    where (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(PUD.USERCREID) = LOWER(?)
            )
    )
    and pm.projid=?
  `,

    select_user_details: `
    SELECT USERID as id,FIRSTNAME as firstName,LASTNAME as lastName,MOBILENUMBER as mobileNumber,
    CONCAT(FIRSTNAME, ' - ', MOBILENUMBER) as fullName,ROLENAME as roleName
    FROM EUSER
    WHERE ENABLED='T'
    ORDER BY 1 ASC
  `,

    select_task_creation_list: `
   SELECT TASKCREBASICID as id,DOCID as taskId,TASKDESC as taskDescription
   FROM TASKCREBASIC
   WHERE IS_CANCELLED='F'
   ORDER BY 1 ASC
  `,

    select_mobile_notification: `
        SELECT NOTIFICATIONID as id,IF(IS_READ='1','true','false') as isRead,READ_TIME as readTime,IF(IS_DELETE='T','true','false') as isDelete,tablename,
            DELETE_TIME as deleteTime,TKDESCRIPTION as message,
            DUEDATE as dueDate,TASKTYPE as title,ALLOCATIONTO as allocationTo,
            PROJID as projectId,BILLNO as billNo,BILLAMOUNT as billAmount,
            CREATED_BY as createdBy,IFNULL(CREATED_ON,CURRENT_TIMESTAMP) as createdOn,
            tasktype as type,IS_CANCELLED as isCancelled,RECORDID as recordId-- ,SYNCSTATUS as syncStatus,LASTSYNCED as lastSynced
            FROM mobile_notification MN
            WHERE (MN.IS_CANCELLED='F' OR MN.IS_CANCELLED IS NULL)
            AND IS_DELETE='0'
            AND (
                    ? IN ('AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                    ? NOT IN ('AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        AND lower(MN.ALLOCATIONTO) = lower(?)
                    )
                )   
        and MN.TABLENAME not in ('site expense budget request','Expense Detail','budget approval','budget request','DPAPPDETAIL','expense')     
        UNION 
            SELECT NOTIFICATIONID as id,IF(IS_READ='1','true','false') as isRead,READ_TIME as readTime,IF(IS_DELETE='T','true','false') as isDelete,tablename,
            DELETE_TIME as deleteTime,TKDESCRIPTION as message,
            DUEDATE as dueDate,TASKTYPE as title,ALLOCATIONTO as allocationTo,
            PROJID as projectId,BILLNO as billNo,BILLAMOUNT as billAmount,
            CREATED_BY as createdBy,IFNULL(CREATED_ON,CURRENT_TIMESTAMP) as createdOn,
            tasktype as type,IS_CANCELLED as isCancelled,RECORDID as recordId-- ,SYNCSTATUS as syncStatus,LASTSYNCED as lastSynced
            FROM mobile_notification MN
            WHERE (MN.IS_CANCELLED='F' OR MN.IS_CANCELLED IS NULL)
            AND IS_DELETE='0'
            and MN.TABLENAME in ('site expense budget request','Expense Detail','budget approval','budget request','DPAPPDETAIL','expense')  
            and lower(MN.ALLOCATIONTO) = lower(?)
  `,
    check_notification_exists: `
  SELECT notificationid 
  FROM MOBILE_NOTIFICATION 
  WHERE notificationid = ?
`,
    select_task_delay_basic: `
    SELECT TD.TASKDELDETAILID as id,TB.DELAYCAT as delayCat,TD.TASKDELREASON as taskDelReason
    FROM TASKDELBASIC TB,TASKDELDETAIL TD
    WHERE TB.TASKDELBASICID=TD.TASKDELBASICID
    AND TB.IS_CANCELLED='F'
    ORDER BY 1 ASC
  `,

    /*Bills Documents Query*/
    select_bills_documents: `
  SELECT TALLBASICID,DOCUPLOAD1,DOCUPLOAD1FILENAME
   FROM tallbasic t,projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
   WHERE COALESCE(DOCUPLOAD1,'')<>''
   AND (t.IS_CANCELLED='F' OR COALESCE(t.IS_CANCELLED,'')='')
   AND p.PROJECTMASTID=t.PROJID
   AND p.PROJECTMASTID=? AND t.BILLNO=?
   AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
   AND p.acccenter=1704681445524
   UNION ALL
   SELECT TALLBASICID,DOCUPLOAD2,DOCUPLOAD2FILENAME
   FROM tallbasic t,projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
   WHERE COALESCE(DOCUPLOAD2,'')<>''
   AND (t.IS_CANCELLED='F' OR COALESCE(t.IS_CANCELLED,'')='')
   AND p.PROJECTMASTID=t.PROJID
   AND p.PROJECTMASTID=? AND t.BILLNO=?
   AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
   AND p.acccenter=1704681445524
   UNION ALL
   SELECT TALLBASICID,DOCUPLOAD3,DOCUPLOAD3FILENAME
   FROM tallbasic t,projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
   WHERE COALESCE(DOCUPLOAD3,'')<>''
   AND (t.IS_CANCELLED='F' OR COALESCE(t.IS_CANCELLED,'')='')
   AND p.PROJECTMASTID=t.PROJID
   AND p.PROJECTMASTID=? AND t.BILLNO=?
   AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
   AND p.acccenter=1704681445524
   UNION ALL
   SELECT TFUBASICID,UPLOADDOC,UPLOADDOCFILENAME
   FROM tfubasic t,tallbasic tb,projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
   WHERE COALESCE(UPLOADDOC,'')<>''
   AND (t.IS_CANCELLED='F' OR COALESCE(t.IS_CANCELLED,'')='')
   AND p.PROJECTMASTID=tb.PROJID AND t.tallid=tb.docid
   AND p.PROJECTMASTID=? AND tb.BILLNO=?
   AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
   AND p.acccenter=1704681445524
   UNION ALL
   SELECT TFUBASICID,UPLOADDOC1,UPLOADDOC1FILENAME
   FROM tfubasic t,tallbasic tb,projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
   WHERE COALESCE(UPLOADDOC1,'')<>''
   AND (t.IS_CANCELLED='F' OR COALESCE(t.IS_CANCELLED,'')='')
   AND p.PROJECTMASTID=tb.PROJID AND t.tallid=tb.docid
   AND p.PROJECTMASTID=? AND tb.BILLNO=?
   AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
   AND p.acccenter=1704681445524
   UNION ALL
   SELECT TFUBASICID,UPLOADDOC2,UPLOADDOC2FILENAME
   FROM tfubasic t,tallbasic tb,projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
   WHERE COALESCE(UPLOADDOC2,'')<>''
   AND (t.IS_CANCELLED='F' OR COALESCE(t.IS_CANCELLED,'')='')
   AND p.PROJECTMASTID=tb.PROJID AND t.tallid=tb.docid
   AND p.PROJECTMASTID=? AND tb.BILLNO=?
   AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
  AND p.acccenter=1704681445524
  `,

    /*Escalation List Query*/
    select_escalation_list: `
    select m.escalatemdid as id,p.projid as projid,ifnull(m.taskid,m.billno) as title,m.remarks as remarks,m.reason as reason,m.type as type,m.created_on as createdDate,m.created_by as createdBy
    from escalatemd m
    join projectmast p on p.projectmastid=m.projid and p.acccenter=1704681445524
    join billtargetcore bt on p.projectmastid = bt.projid and bt.is_cancelled='F' and bt.receiveyn<>'Received'
    join projbillmast pb on pb.projbillmastid=bt.billno and pb.projectmastid=p.projectmastid and pb.billno=m.billno
    WHERE (
            ? in ('MD ROLE')
            or (
                ? not in ('MD ROLE')
                and lower(created_by) = lower(?)
            )
        )
    ORDER BY 1 ASC
  `,

    /*Task List Query*/
    select_tasklist: `
    SELECT td.talltodetailid as id,tf.taskid as title,tb.billno as billId, tf.allocatedby as assignedBy, tf.allocatedto as assignedTo, 
    tb.priorityp as priority, tf.taskstatus as status, td.duedate as dueDate,
    td.tkdesc as description,pm.projid as projectId,tb.docdate as createdDate,pm.projectmastid as projectmastid,
    tb.billno as billno,tb.jobtype as jobtype
    from tallbasic tb 
    JOIN talltodetail td on tb.tallbasicid = td.tallbasicid
    JOIN taskflowcore tf on tf.upstream_txview_ref_id = td.talltodetailid
    JOIN projectmast pm on tb.projid = pm.projectmastid AND pm.acccenter=1704681445524
    LEFT JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID and tb.BILLNO=p.BILLNO
    JOIN billtargetcore bt on tb.projid = bt.projid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
    LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
    -- WHERE tb.jobtype='Bill Followup' 
    WHERE COALESCE(tf.taskstatus,'') <> ''
    AND tb.is_cancelled='F'
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND td.mobilenumber = ? AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    UNION ALL
    SELECT tb.adhtcbasicid as id,tf.taskid as title,p.billno as billId, tf.allocatedby as assignedBy, tf.allocatedto as assignedTo,
    tb.tpriority as priority, tf.taskstatus as status, tb.duedate as dueDate,
    tb.remarks as description,pm.projid as projectId,tb.docdate as createdDate,pm.projectmastid as projectmastid,
    p.billno as billno,'ADHOC' as jobtype
    from adhtcbasic tb
    JOIN taskflowcore tf on tf.upstream_txview_ref_id = tb.adhtcbasicid
    JOIN projectmast pm on tb.projid = pm.projectmastid AND pm.acccenter=1704681445524
    LEFT JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID and tb.BILLNO=p.PROJBILLMASTID
    LEFT JOIN billtargetcore bt on tb.projid = bt.projid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
    LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
    WHERE COALESCE(tf.taskstatus,'') <> ''
    AND tb.is_cancelled='F'
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND tb.mobileno = ? AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    ORDER BY 1 ASC
    `,
    /*Task List Query*/
    select_tasklist_reports: `
    SELECT td.talltodetailid as id,tf.taskid as title,tb.billno as billId, tf.allocatedby as assignedBy, tf.allocatedto as assignedTo, 
    tb.priorityp as priority, tf.taskstatus as status, td.duedate as dueDate,
    td.tkdesc as description,pm.projid as projectId,tb.docdate as createdDate,pm.projectmastid as projectmastid,
    tb.billno as billno,tb.jobtype as jobtype
    from tallbasic tb 
    JOIN talltodetail td on tb.tallbasicid = td.tallbasicid
    JOIN taskflowcore tf on tf.upstream_txview_ref_id = td.talltodetailid
    JOIN projectmast pm on tb.projid = pm.projectmastid AND pm.acccenter=1704681445524
    JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID and tb.BILLNO=p.BILLNO
    JOIN billtargetcore bt on tb.projid = bt.projid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
    LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
    -- WHERE tb.jobtype='Bill Followup' 
    WHERE COALESCE(tf.taskstatus,'') <> ''
    AND tb.is_cancelled='F'
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND td.mobilenumber = ? AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    AND (pm.projid=? OR ?='All Projects')
    AND tf.taskid=?
    UNION ALL
    SELECT tb.adhtcbasicid as id,tf.taskid as title,p.billno as billId, tf.allocatedby as assignedBy, tf.allocatedto as assignedTo,
    tb.tpriority as priority, tf.taskstatus as status, tb.duedate as dueDate,
    tb.remarks as description,pm.projid as projectId,tb.docdate as createdDate,pm.projectmastid as projectmastid,
    p.billno as billno,'ADHOC' as jobtype
    from adhtcbasic tb
    JOIN taskflowcore tf on tf.upstream_txview_ref_id = tb.adhtcbasicid
    JOIN projectmast pm on tb.projid = pm.projectmastid AND pm.acccenter=1704681445524
    JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID and tb.BILLNO=p.PROJBILLMASTID
    JOIN billtargetcore bt on tb.projid = bt.projid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
    LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
    WHERE COALESCE(tf.taskstatus,'') <> ''
    AND tb.is_cancelled='F'
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND tb.mobileno = ? AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    AND (pm.projid=? OR ?='All Projects')
    AND tf.taskid=?
    ORDER BY 1 ASC
    `,

    select_hindrances_list: `
      SELECT td.talltodetailid as id,tf.taskid as title,tb.billno as billId, tf.allocatedby as assignedBy, tf.allocatedto as assignedTo, 
      tb.priorityp as priority, tf.taskstatus as status, td.duedate as dueDate,
      td.tkdesc as description,pm.projid as projectId,tb.docdate as createdDate,pm.projectmastid as projectmastid,
    tb.billno as billno,tb.jobtype as jobtype
      from tallbasic tb 
      JOIN talltodetail td on tb.tallbasicid = td.tallbasicid
      JOIN taskflowcore tf on tf.upstream_txview_ref_id = td.talltodetailid
      JOIN projectmast pm on tb.projid = pm.projectmastid AND pm.acccenter=1704681445524
      JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID and tb.BILLNO=p.BILLNO
      JOIN billtargetcore bt on tb.projid = bt.projid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
      LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
      WHERE UPPER(tb.jobtype)='BILL REQUISITES' AND COALESCE(tf.taskstatus,'') <> ''
      AND pm.projid=? AND tb.billno=? 
      AND tb.is_cancelled='F'
      AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND td.mobilenumber = ? AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
      ORDER BY 1 ASC
    `,

    select_all_hindrances_list: `
      SELECT td.talltodetailid as id,tf.taskid as title,tb.billno as billId, tf.allocatedby as assignedBy, tf.allocatedto as assignedTo, 
      tb.priorityp as priority, tf.taskstatus as status, td.duedate as dueDate,
      td.tkdesc as description,pm.projid as projectId,tb.docdate as createdDate,tb.jobtype
      from tallbasic tb 
      JOIN talltodetail td on tb.tallbasicid = td.tallbasicid
      LEFT JOIN taskflowcore tf on tf.upstream_txview_ref_id = td.talltodetailid
      JOIN projectmast pm on tb.projid = pm.projectmastid AND pm.acccenter=1704681445524
      JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID and tb.BILLNO=p.BILLNO
      JOIN billtargetcore bt on tb.projid = bt.projid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
      LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
      WHERE UPPER(tb.jobtype)='BILL REQUISITES' AND COALESCE(tf.taskstatus,'') <> ''
      AND tb.is_cancelled='F'
      AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND td.mobilenumber = ? AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
     AND (pm.projid=? OR ?='All Projects')
      ORDER BY 1 ASC
    `,

    select_adhoc_tasklist: `
    SELECT a.adhtcbasicid as id,a.taskid as title,a.remarks as description,a.allocatedby as assignedBy,a.allcatto as assignedTo,
    a.status as status,a.duedate as dueDate,a.mobileno as mobileNumber,p.projid as projectId,a.created_on as createdDate
    from adhtcbasic a,projectmast p
    LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
    WHERE a.projid=p.projectmastid
    and a.is_cancelled='F'
    AND p.acccenter=1704681445524
    AND (
            ? IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?) AND a.mobileno = ?
            )
        )
    ORDER BY 1 ASC
  `,


    /*Task Detail Comments Query*/
    select_taskdetailcomments: `
    SELECT t.tfubasicid as id,e.firstname as assignedTo,t.created_on as createdDate,t.taskcomment as taskComment
    FROM tfubasic t JOIN taskflowcore tf ON tf.taskflowcoreid=t.taskid AND tf.is_cancelled='F'  
    JOIN talltodetail td ON tf.upstream_txview_ref_id=td.talltodetailid
    JOIN tallbasic tb ON tb.tallbasicid=td.tallbasicid AND tb.is_cancelled='F'
    join euser e on lower(e.username)=lower(t.created_by)
    WHERE tf.upstream_txview_ref_id=? and t.is_cancelled='F' and UPPER(tb.jobtype) in ('BILL FOLLOWUP', 'BILL REQUISITES','PREAMBLE')
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND TD.MOBILENUMBER = ?
            )
        )
    union all
    select tf.tfubasicid,e.firstname as allocatedto ,tf.created_on as createddate,tf.taskcomment  as taskcomment  
    from adhtcbasic a
    join taskflowcore t on t.upstream_txview_ref_id = a.adhtcbasicid and t.is_cancelled = 'F'
    join tfubasic tf on tf.taskflowcoreid=t.taskflowcoreid and tf.is_cancelled = 'F' 
    join euser e on lower(e.username)=lower(tf.created_by)
    where a.is_cancelled = 'F' and a.adhtcbasicid=? 
        and  (
            ? in ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            or (
                ? not in ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                 and a.mobileno = ?
            )
        )
    ORDER BY createddate DESC,tfubasicid DESC  `,

    /*Bill List Query*/
    select_bills: `
    SELECT PB.PROJBILLMASTID AS id,p.projid as projectName,pb.billno as billNumber,pt.DEPTAPP as department,bt.realisationamt as amount,
    (SELECT COUNT(DISTINCT ALLOCATIONTO) cnt FROM talltodetail t WHERE t.TALLBASICid=tb.tallbasicid) as assignedTocnt,
    (SELECT GROUP_CONCAT(DISTINCT ALLOCATIONTO)
    FROM talltodetail t
    WHERE t.TALLBASICid = tb.tallbasicid
    ) as assignedTo,
    CASE WHEN BT.RECEIVEYN='Received' THEN 'PAYMENT' ELSE IFNULL(S.TASKGRP,'INITIATED') END as status,BT.plansubmdate AS submittedDate,bt.PLANREALISEDATE as realisationDate,
    CASE 
      WHEN TB.JDUEDATE IS NOT NULL AND TB.JDUEDATE <> '' THEN
        CASE 
          WHEN JULIANDAY('now', 'localtime') > JULIANDAY(SUBSTR(TB.JDUEDATE, 1, 10))
          THEN 'TRUE'
          ELSE 'FALSE'
        END
      ELSE 'FALSE'
    END as isOverdue,
    CASE 
      WHEN TB.JDUEDATE IS NOT NULL AND TB.JDUEDATE <> '' AND
           JULIANDAY('now', 'localtime') > JULIANDAY(SUBSTR(TB.JDUEDATE, 1, 10))
      THEN CAST(JULIANDAY('now', 'localtime') - JULIANDAY(SUBSTR(TB.JDUEDATE, 1, 10)) AS INTEGER)
      ELSE 0 
    END as overdueDays,
    (SELECT MAX(LASTACTIONON) lastFollowUpDate FROM TASKFLOWCORE t 
    WHERE t.billno=tb.billno and t.projid=p.projectmastid and t.is_cancelled='F' and upper(t.jobtype)='BILL FOLLOWUP') AS lastFollowUpDate,
    (SELECT COUNT(td.talltodetailid) FROM TALLBASIC t,TALLTODETAIL td 
    WHERE t.tallbasicid=td.tallbasicid and t.billno=tb.billno and UPPER(t.jobtype)='BILL REQUISITES' and t.projid=p.projectmastid and t.is_cancelled='F') AS hindrances,
    (SELECT IFNULL(SUM(IF(td.status='COMPLETED',1,0)),0) FROM TALLBASIC t,TALLTODETAIL td WHERE t.tallbasicid=td.tallbasicid and t.billno=tb.billno and UPPER(t.jobtype)='BILL REQUISITES' and t.projid=p.projectmastid and t.is_cancelled='F') AS hindrancesCompleted,
    IFNULL((SELECT IFNULL(DISTINCT T.TALLBASICID,0) FROM TALLBASIC t,TALLTODETAIL td WHERE t.tallbasicid=td.tallbasicid and t.billno=tb.billno and UPPER(t.jobtype)='BILL REQUISITES' and t.projid=p.projectmastid and t.is_cancelled='F'),0) AS hindrancebasicid,
    IFNULL((select COALESCE(CAST(MAX(td.TSEQUENCE) AS INTEGER),0)+1 from tallbasic t,talltodetail td where t.tallbasicid=td.tallbasicid and t.billno=tb.billno and upper(t.jobtype)='BILL REQUISITES' and t.projid=p.projectmastid and t.is_cancelled='F'),0) as hindrancesequence,
    IFNULL((select COALESCE(CAST(MAX(td.TALLTODETAILROW) AS INTEGER),0)+1 from tallbasic t,talltodetail td where t.tallbasicid=td.tallbasicid and t.billno=tb.billno and upper(t.jobtype)='BILL REQUISITES' and t.projid=p.projectmastid and t.is_cancelled='F'),0) as hindrancedetailrow,
    TB.JDUEDATE as dueDate,p.projectmastid as projectmastid
    FROM 
    PROJECTMAST P JOIN PROJBILLMAST PB ON P.PROJECTMASTID=PB.PROJECTMASTID AND P.IS_CANCELLED='F' AND P.ACCCENTER=1704681445524
    LEFT JOIN PRJUSERDETAIL PUD ON PUD.PROJECTMASTID = P.PROJECTMASTID AND LOWER(PUD.USERCREID) = LOWER(?)
    JOIN PROJECTTYPE PT ON P.PROJECTTYPE=PT.PROJECTTYPEID
    LEFT JOIN TALLBASIC TB ON TB.BILLNO=PB.BILLNO AND TB.PROJID=P.PROJECTMASTID AND TB.JOBTYPE='Bill Followup' AND TB.IS_CANCELLED='F'
    JOIN BILLTARGETCORE BT ON BT.BILLNO=PB.PROJBILLMASTID AND BT.PROJID=P.PROJECTMASTID AND BT.IS_CANCELLED='F' AND BT.RECEIVEYN<>'Received' -- AND UPPER(FOLLOWUPTYPE)='BILL FOLLOWUP'
    LEFT JOIN (select td.tallbasicid,
    case when max(case when td.taskgrp='BILL SUBMISSION & PASSING' and td.status='COMPLETED'
    and CAST(td.talltodetailrow AS INTEGER)=(select max(CAST(td2.talltodetailrow AS INTEGER)) from talltodetail td2 where td2.tallbasicid=td.tallbasicid and td2.taskgrp='BILL SUBMISSION & PASSING')
    then 1  else 0 end)=1 then 'BILL REALISATION' when max(case when td.taskgrp = 'BILL REALISATION' and td.status = 'COMPLETED' then 1 else 0 end) = 1 then 'BILL REALISATION'
    when max(case when td.taskgrp='BILL PREPARATION' and td.status='COMPLETED' and CAST(td.talltodetailrow AS INTEGER)=( select max(CAST(td2.talltodetailrow AS INTEGER)) from talltodetail td2
    where td2.tallbasicid=td.tallbasicid and td2.taskgrp='BILL PREPARATION') then 1 else 0 end)=1 then 'BILL SUBMISSION & PASSING'
    when max(case when td.taskgrp = 'BILL SUBMISSION & PASSING' and td.status = 'COMPLETED' then 1 else 0 end) = 1 then 'BILL REALISATION' else 'BILL PREPARATION' end as taskgrp
    from talltodetail td
    group by td.tallbasicid) S ON S.TALLBASICID = TB.TALLBASICID
    WHERE (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    ORDER BY overdueDays,p.projid ASC
  `,

    /*Bill List Query*/
    select_bills_reports: `
    SELECT PB.PROJBILLMASTID AS id,p.projid as projectName,pb.billno as billNumber,pt.DEPTAPP as department,bt.realisationamt as amount,
    (SELECT COUNT(DISTINCT ALLOCATIONTO) cnt FROM talltodetail t WHERE t.TALLBASICid=tb.tallbasicid) as assignedTocnt,
    (SELECT GROUP_CONCAT(DISTINCT ALLOCATIONTO)
    FROM talltodetail t
    WHERE t.TALLBASICid = tb.tallbasicid
    ) as assignedTo,
    CASE WHEN BT.RECEIVEYN='Received' THEN 'PAYMENT' ELSE IFNULL(S.TASKGRP,'INITIATED') END as status,BT.plansubmdate AS submittedDate,bt.PLANREALISEDATE as realisationDate,
    CASE 
      WHEN TB.JDUEDATE IS NOT NULL AND TB.JDUEDATE <> '' THEN
        CASE 
          WHEN JULIANDAY('now', 'localtime') > JULIANDAY(SUBSTR(TB.JDUEDATE, 1, 10))
          THEN 'TRUE'
          ELSE 'FALSE'
        END
      ELSE 'FALSE'
    END as isOverdue,
    CASE 
      WHEN TB.JDUEDATE IS NOT NULL AND TB.JDUEDATE <> '' AND
           JULIANDAY('now', 'localtime') > JULIANDAY(SUBSTR(TB.JDUEDATE, 1, 10))
      THEN CAST(JULIANDAY('now', 'localtime') - JULIANDAY(SUBSTR(TB.JDUEDATE, 1, 10)) AS INTEGER)
      ELSE 0 
    END as overdueDays,
    (SELECT MAX(LASTACTIONON) lastFollowUpDate FROM TASKFLOWCORE t 
    WHERE t.billno=tb.billno and t.projid=p.projectmastid and t.is_cancelled='F') AS lastFollowUpDate,
    (SELECT COUNT(td.talltodetailid) FROM TALLBASIC t,TALLTODETAIL td 
    WHERE t.tallbasicid=td.tallbasicid and t.billno=tb.billno and UPPER(t.jobtype)='BILL REQUISITES' and t.projid=p.projectmastid and t.is_cancelled='F') AS hindrances,
    (SELECT IFNULL(SUM(IF(td.status='COMPLETED',1,0)),0) FROM TALLBASIC t,TALLTODETAIL td WHERE t.tallbasicid=td.tallbasicid and t.billno=tb.billno and UPPER(t.jobtype)='BILL REQUISITES' and t.projid=p.projectmastid and t.is_cancelled='F') AS hindrancesCompleted,
    IFNULL((SELECT IFNULL(DISTINCT T.TALLBASICID,0) FROM TALLBASIC t,TALLTODETAIL td WHERE t.tallbasicid=td.tallbasicid and t.billno=tb.billno and UPPER(t.jobtype)='BILL REQUISITES' and t.projid=p.projectmastid and t.is_cancelled='F'),0) AS hindrancebasicid,
    TB.JDUEDATE as dueDate,p.projectmastid as projectmastid
    FROM 
    PROJECTMAST P JOIN PROJBILLMAST PB ON P.PROJECTMASTID=PB.PROJECTMASTID AND P.IS_CANCELLED='F' AND P.ACCCENTER=1704681445524
    LEFT JOIN PRJUSERDETAIL PUD ON PUD.PROJECTMASTID = P.PROJECTMASTID AND LOWER(PUD.USERCREID) = LOWER(?)
    JOIN PROJECTTYPE PT ON P.PROJECTTYPE=PT.PROJECTTYPEID
    LEFT JOIN TALLBASIC TB ON TB.BILLNO=PB.BILLNO AND TB.PROJID=P.PROJECTMASTID AND TB.JOBTYPE='Bill Followup' AND TB.IS_CANCELLED='F'
    JOIN BILLTARGETCORE BT ON BT.BILLNO=PB.PROJBILLMASTID AND BT.PROJID=P.PROJECTMASTID AND BT.IS_CANCELLED='F' AND BT.RECEIVEYN<>'Received' -- AND UPPER(FOLLOWUPTYPE)='BILL FOLLOWUP'
    LEFT JOIN (SELECT TD.TALLBASICID,
    CASE WHEN MAX(CASE WHEN TD.TASKGRP='BILL SUBMISSION & PASSING' AND TD.STATUS='COMPLETED'
    AND CAST(TD.TALLTODETAILROW AS INTEGER)=(SELECT MAX(CAST(TD2.TALLTODETAILROW AS INTEGER)) FROM TALLTODETAIL TD2 WHERE TD2.TALLBASICID=TD.TALLBASICID AND TD2.TASKGRP='BILL SUBMISSION & PASSING')
    THEN 1  ELSE 0 END)=1 THEN 'BILL REALISATION' WHEN MAX(CASE WHEN TD.TASKGRP = 'BILL REALISATION' AND TD.STATUS = 'COMPLETED' THEN 1 ELSE 0 END) = 1 THEN 'BILL REALISATION'
    WHEN MAX(CASE WHEN TD.TASKGRP='BILL PREPARATION' AND TD.STATUS='COMPLETED' AND CAST(TD.TALLTODETAILROW AS INTEGER)=( SELECT MAX(CAST(TD2.TALLTODETAILROW AS INTEGER)) FROM TALLTODETAIL TD2
    WHERE TD2.TALLBASICID=TD.TALLBASICID AND TD2.TASKGRP='BILL PREPARATION') THEN 1 ELSE 0 END)=1 THEN 'BILL SUBMISSION & PASSING'
    WHEN MAX(CASE WHEN TD.TASKGRP = 'BILL SUBMISSION & PASSING' AND TD.STATUS = 'COMPLETED' THEN 1 ELSE 0 END) = 1 THEN 'BILL REALISATION' ELSE 'BILL PREPARATION' END AS TASKGRP
    FROM TALLTODETAIL TD
    GROUP BY TD.TALLBASICID) S ON S.TALLBASICID = TB.TALLBASICID
    WHERE (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    AND (pt.deptapp=? OR p.projid=?)
    ORDER BY overdueDays,p.projid ASC
  `,

    select_bill_tasklist: `
    SELECT TD.TALLTODETAILID AS id,TF.TASKID AS taskId,TD.STATUS AS taskStatus,TD.TSEQUENCE AS taskSequence,TD.FULLNAME AS taskFullName,TD.MOBILENUMBER AS taskMobileNumber,TD.DUEDATE AS dueDate,
    TF.ALLOCATEDTO AS taskAllocatedTo,TF.ALLOCATEDBY AS taskAllocatedBy
    FROM TALLBASIC TB,TALLTODETAIL TD,TASKFLOWCORE TF,PROJBILLMAST PB
    LEFT JOIN PRJUSERDETAIL PUD ON PUD.PROJECTMASTID = PB.PROJECTMASTID AND LOWER(PUD.USERCREID) = LOWER(?)
    WHERE TB.TALLBASICID=TD.TALLBASICID AND TF.UPSTREAM_TXVIEW_REF_ID=TD.TALLTODETAILID
    AND UPPER(TB.JOBTYPE)='BILL FOLLOWUP' AND TB.PROJID=PB.PROJECTMASTID AND PB.BILLNO=TB.BILLNO
    AND PB.PROJBILLMASTID=?
    AND TB.IS_CANCELLED='F'
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?) AND TD.MOBILENUMBER = ?
            )
        )
    ORDER BY TB.TALLBASICID,TD.TSEQUENCE
  `,

    /*Bill Stage Query*/
    select_billstage: `
  select taskflowcoreid as id,tf.taskstatus as status,tf.taskdesc as taskdescription,
      tf.allocatedto as assignedto,tf.allocatedby as assignedby,td.duedate,tf.lastactionon,
      td.mobilenumber as mobilenumber
      from taskflowcore tf,projectmast pb left join prjuserdetail pud on pud.projectmastid = pb.projectmastid and lower(pud.usercreid) = lower(?),
      talltodetail td,tallbasic tb
      where tb.projid=pb.projectmastid and tf.upstream_txview_ref_id=td.talltodetailid
      and tb.jobtype='Bill Followup' and pb.acccenter=1704681445524
      and tb.tallbasicid=td.tallbasicid and tb.billno=? and pb.projid=? and td.taskgrp=?
      AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?) AND td.mobilenumber = ?
            )
        )
      and tb.is_cancelled='F'
  `,
    /*Bill Contact Info Query*/
    select_bill_contactinfo: `
    select td.talltodetailid as id,tf.taskid as taskId,td.cusname as name,td.cusdesignation as designation,td.cusdept as department,td.cusno as phone,td.status as status
      from tallbasic tb,talltodetail td,projectmast pm left join prjuserdetail pud on pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?),taskflowcore tf
      where tb.tallbasicid=td.tallbasicid and tb.projid=pm.projectmastid
      and tf.upstream_txview_ref_id=td.talltodetailid
      and tb.jobtype='Bill Followup' and pm.acccenter=1704681445524
      and tb.billno=? and pm.projid=? and td.taskgrp=?
      and tb.is_cancelled='F'
      AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?) AND td.mobilenumber = ?
            )
        )
      `,

    /*Bill Assigned To Query*/
    select_billassignedto: `
    SELECT DISTINCT TD.ALLOCATIONTO as name,TD.MOBILENUMBER as mobileNumber
    FROM TALLBASIC TB,TALLTODETAIL TD,PROJECTMAST PB
    -- left join prjuserdetail pud on pud.projectmastid = pb.projectmastid and lower(pud.usercreid) = lower(?)
    WHERE TB.TALLBASICID=TD.TALLBASICID AND PB.PROJECTMASTID=TB.PROJID
    AND TB.BILLNO=? AND PB.PROJID=?
    and tb.jobtype='Bill Followup' and pb.acccenter=1704681445524
    and tb.is_cancelled='F'
    -- AND (
    --        ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    --        OR (
    --            ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    --            AND LOWER(pud.usercreid) = LOWER(?) AND TD.MOBILENUMBER = ?
    --        )
    --    )
  `,

    select_billfollowupupdates: `
    SELECT TFUBASICID AS id,TFU.TASKID AS taskId,tf.TASKCOMMENT AS taskComment,tf.CREATED_BY AS createdBy,tf.CREATED_ON AS createdOn,TF.TASKSTATUS AS taskStatus
    FROM TFUBASIC TF,TASKFLOWCORE TFU,PROJECTMAST P,PROJBILLMAST PB left join prjuserdetail pud on pud.projectmastid = pb.projectmastid and lower(pud.usercreid) = lower(?)
    WHERE TF.JOBTYPE='Bill Followup' AND P.PROJECTMASTID=PB.PROJECTMASTID AND P.ACCCENTER=1704681445524
    AND TF.PROJID=P.PROJECTMASTID AND PB.PROJBILLMASTID=?
    AND TF.IS_CANCELLED='F' AND P.IS_CANCELLED='F'
    AND TFU.TASKFLOWCOREID=TF.TASKFLOWCOREID
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    ORDER BY TF.CREATED_ON DESC
  `,

    /*Dashboard Stats Query*/
    select_dashboardstats: `
        SELECT IFNULL(SUM(IF(RECEIVEYN='In Follow Up',1,0)),0) AS pendingBills,IFNULL(SUM(IF(RECEIVEYN='Received',1,0)),0) as clearedBills,
        IFNULL(SUM(IF(RECEIVEYN='In Follow Up',REALISATIONAMT,0)),0) as pendingAmount,
        IFNULL(SUM(IF(RECEIVEYN='Received',REALISATIONAMT,0)),0) as clearedAmount,
        (SELECT COUNT(ESCALATEMDID)
        FROM ESCALATEMD m
        join projectmast p on p.projectmastid=m.projid and p.acccenter=1704681445524
        join billtargetcore bt on p.projectmastid = bt.projid and bt.is_cancelled='F' and bt.receiveyn<>'Received'
        join projbillmast pb on pb.projbillmastid=bt.billno and pb.projectmastid=p.projectmastid and pb.billno=m.billno
        WHERE (
                ? IN ('MD ROLE')
                OR (
                    ? NOT IN ('MD ROLE')
                    AND LOWER(CREATED_BY) = LOWER(?)
                )
            )) as escalatedCases,
        (SELECT COUNT(DISTINCT TALLTODETAILID) from tallbasic tb
        JOIN talltodetail td on tb.tallbasicid = td.tallbasicid
        JOIN taskflowcore tf on tf.upstream_txview_ref_id = td.talltodetailid
        JOIN projectmast pm on tb.projid = pm.projectmastid AND pm.acccenter=1704681445524
        JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID and tb.BILLNO=p.BILLNO
        JOIN billtargetcore bt on tb.projid = bt.projid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
        LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
        WHERE UPPER(tb.jobtype)='BILL REQUISITES' AND COALESCE(tf.taskstatus,'') <> ''
        AND tb.is_cancelled='F'
        AND (PM.PROJID=? OR ?='All Projects')
        AND (
                ? IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?) AND TD.MOBILENUMBER = ?
                )
            )) as hindrances,
        IFNULL(
        (SELECT COUNT(*) as officersinfield FROM (
        SELECT ROW_NUMBER() OVER() as id,a.latitude,a.longitute as longitude,a.created_on,a.created_by,SUBSTR(e.empid, 1, INSTR(e.empid, ' - ') - 1) as empid,e.empname as empname FROM (
        SELECT DISTINCT CAST(latitude AS DOUBLE) AS latitude, CAST(longitute AS DOUBLE) AS longitute, created_on AS created_on,
        created_by,ROW_NUMBER() OVER(PARTITION BY created_by ORDER BY created_on ASC) rn
        FROM (
        SELECT ad.latitude, ad.longitute, ad.created_on, ad.created_by
        FROM adhtcbasic ad WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitute,'')<>''
        UNION
        SELECT tf.latitude, tf.longitude AS longitute, tf.created_on, tf.created_by
        FROM tfubasic tf WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitude,'')<>''
        UNION
        SELECT ta.latitude, ta.longitude AS longitute, ta.created_on, ta.created_by
        FROM tallbasic ta WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitude,'')<>'') t
        WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitute,'')<>''
        AND COALESCE(CREATED_BY,'')<>''
        AND DATE(created_on) = DATE('now')
        ORDER BY created_by,rn) a,empmast e,emplogindetails ed
        WHERE a.rn=1 and e.empmastid=ed.empmastid and ed.loginid=lower(a.created_by)
        AND COALESCE(e.empid,'')<>'') a),0) as officersinfield,
        (SELECT IFNULL(SUM(IF(STATUS<>'COMPLETED',1,0)),0) 
        FROM adhtcbasic ab ,projectmast p 
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
        where ab.is_cancelled='F' and p.projectmastid=ab.projid and p.acccenter=1704681445524
        AND (
                ? IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?) AND ab.mobileno = ?
                )
            )

        AND (P.PROJID=? OR ?='All Projects')) as pendingAdhoc,
        (SELECT COUNT(*) FROM adhtcbasic ab ,projectmast p 
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
        where ab.is_cancelled='F' and p.projectmastid=ab.projid and p.acccenter=1704681445524
        AND (
                ? IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?) AND ab.mobileno = ?
                )
            )
        AND (P.PROJID=? OR ?='All Projects')) as completedAdhoc,
        IFNULL((select IFNULL(COUNT(*),0) as absentOfficersCount
        from empmast em
        join emplogindetails el on em.empmastid = el.empmastid
        join euser e on e.username = el.loginid
        join leavecore lc on em.empmastid = lc.empid and lc.is_cancelled = 'F'
        join taskflowcore td  on td.mobileno = e.mobilenumber
        where lc.docdate = td.duedate
        and td.taskstatus <> 'COMPLETED'
        and date(lc.docdate) = date('now')
        group by em.empmastid,em.empid,em.empname,lc.docdate,e.firstname,td.tadetailrow,td.duedate,td.allocatedby
        order by empname, tadetailrow asc),0) as absentOfficers
        from projectmast p join projbillmast pb on p.projectmastid=pb.projectmastid 
        and (p.projid=? or ?='All Projects') and p.acccenter=1704681445524
        and p.is_cancelled='F'
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
        join billtargetcore bt on bt.projid=p.projectmastid 
        and bt.billno=pb.projbillmastid and bt.is_cancelled='F' -- and upper(followuptype)='BILL FOLLOWUP'
        where (
                ? in ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                or (
                    ? not in ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    and lower(pud.usercreid) = lower(?)
                )
            )
    `,

    /*Project-wise Pending Amount Query*/
    select_projectwise_pending_amount: `
   SELECT DISTINCT pm.projectmastid AS id, pm.projid AS projectName,
    (IFNULL(tl.totalvalue, 0)) AS pending,
    IFNULL(pm.agreementvalue, 0) AS total,
    IFNULL(bt.realisationamt, 0) AS followupamount
    FROM projectmast pm
    JOIN (SELECT bt.projid,SUM(bt.realisationamt) as realisationamt
    FROM billtargetcore bt WHERE bt.is_cancelled='F' GROUP BY bt.projid) bt on bt.projid=pm.projectmastid
    LEFT JOIN prjuserdetail pud
          ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
    LEFT JOIN (
        SELECT m.projid, SUM(m.workdonevalue) AS totalvalue
        FROM mopbasic m
        WHERE m.is_cancelled = 'F'
        GROUP BY m.projid
    ) tl ON tl.projid = pm.projectmastid
    LEFT JOIN (
        SELECT r.projid, SUM(r.recamt) AS receivedamt
        FROM billrecbasic r
        WHERE r.is_cancelled = 'F'
        GROUP BY r.projid
    ) pe ON pe.projid = pm.projectmastid
    WHERE
        pm.is_cancelled = 'F'
        AND (tl.projid IS NOT NULL OR pe.projid IS NOT NULL)
        AND (IFNULL(tl.totalvalue, 0) - IFNULL(pe.receivedamt, 0)) > 0
        AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
        AND pm.acccenter=1704681445524
    ORDER BY pending DESC
  `,

    /*Bill Stage Distribution Query*/
    select_billstagedistribution: `
    SELECT COUNT(*) count,status as name,CASE 
      WHEN status='BILL PREPARATION' THEN '#F5A623'
      WHEN status='BILL SUBMISSION & PASSING' THEN '#003366'
      WHEN status='BILL REALISATION' THEN '#0066CC' 
      WHEN status='INITIATED' THEN '#12BFD6'
      WHEN status='PAYMENT' THEN '#00A86B'
      ELSE '#00A86B' 
    END fill FROM 
    (SELECT 
    CASE WHEN BT.RECEIVEYN='Received' THEN 'PAYMENT' ELSE IFNULL(S.TASKGRP,'INITIATED') END as status,P.PROJECTMASTID
    FROM PROJECTMAST P JOIN PROJBILLMAST PB ON P.PROJECTMASTID=PB.PROJECTMASTID AND P.IS_CANCELLED='F' AND P.ACCCENTER=1704681445524
    LEFT JOIN PRJUSERDETAIL PUD ON PUD.PROJECTMASTID = P.PROJECTMASTID AND LOWER(PUD.USERCREID) = LOWER(?)
    JOIN PROJECTTYPE PT ON P.PROJECTTYPE=PT.PROJECTTYPEID
    LEFT JOIN TALLBASIC TB ON TB.BILLNO=PB.BILLNO AND TB.PROJID=P.PROJECTMASTID AND TB.JOBTYPE='Bill Followup' AND TB.IS_CANCELLED='F'
    JOIN BILLTARGETCORE BT ON BT.BILLNO=PB.PROJBILLMASTID AND BT.PROJID=P.PROJECTMASTID AND BT.IS_CANCELLED='F' AND BT.RECEIVEYN<>'Received' --  AND UPPER(FOLLOWUPTYPE)='BILL FOLLOWUP'
    LEFT JOIN (SELECT TD.TALLBASICID,
    CASE WHEN MAX(CASE WHEN TD.TASKGRP='BILL SUBMISSION & PASSING' AND TD.STATUS='COMPLETED'
    AND CAST(TD.TALLTODETAILROW AS INTEGER)=(SELECT MAX(CAST(TD2.TALLTODETAILROW AS INTEGER)) FROM TALLTODETAIL TD2 WHERE TD2.TALLBASICID=TD.TALLBASICID AND TD2.TASKGRP='BILL SUBMISSION & PASSING')
    THEN 1  ELSE 0 END)=1 THEN 'BILL REALISATION'     WHEN MAX(CASE WHEN TD.TASKGRP = 'BILL REALISATION' AND TD.STATUS = 'COMPLETED' THEN 1 ELSE 0 END) = 1 THEN 'BILL REALISATION'
    WHEN MAX(CASE WHEN TD.TASKGRP='BILL PREPARATION' AND TD.STATUS='COMPLETED' AND CAST(TD.TALLTODETAILROW AS INTEGER)=( SELECT MAX(CAST(TD2.TALLTODETAILROW AS INTEGER)) FROM TALLTODETAIL TD2
    WHERE TD2.TALLBASICID=TD.TALLBASICID AND TD2.TASKGRP='BILL PREPARATION') THEN 1 ELSE 0 END)=1 THEN 'BILL SUBMISSION & PASSING'
    WHEN MAX(CASE WHEN TD.TASKGRP = 'BILL SUBMISSION & PASSING' AND TD.STATUS = 'COMPLETED' THEN 1 ELSE 0 END) = 1 THEN 'BILL REALISATION' ELSE 'BILL PREPARATION' END AS TASKGRP
    FROM TALLTODETAIL TD
    GROUP BY TD.TALLBASICID) S ON S.TALLBASICID = TB.TALLBASICID
    WHERE (P.PROJID=? OR ?='All Projects')
    AND P.ACCCENTER=1704681445524
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    ORDER BY 1 ASC) 
    GROUP BY status
  `,

    /*Department-wise Performance Query*/
    select_departmentwiseperformance: `
    select pt.deptapp as department,sum(case when receiveyn='In Follow Up' then 1 else 0 end) as pending,
    sum(case when receiveyn='Received' then 1 else 0 end) as cleared
    from projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?),
    projbillmast pb,billtargetcore bt,projecttype pt
    where p.projectmastid=pb.projectmastid  and pb.projbillmastid=bt.billno 
    and pt.projecttypeid=p.projecttype and bt.is_cancelled='F'
    and p.acccenter=1704681445524
    and (p.projid=? OR ?='All Projects')
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    group by pt.deptapp
    order by 1
      `,

    /*Project-wise Performance Query*/
    select_projectwise_bill_status: `
  select p.projid as project,sum(case when receiveyn='In Follow Up' then 1 else 0 end) as pending,
    sum(case when receiveyn='Received' then 1 else 0 end) as cleared
    from projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?),
    billtargetcore bt
    where p.projectmastid=bt.projid
    and p.acccenter=1704681445524
    and (p.projid=? OR ?='All Projects')
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    group by p.projid
    order by 1
      `,

    /*Top Delay Reasons Query*/
    select_top5_delay_reasons: `
    SELECT BT.TASKID AS reason,COUNT(BT.TASKID) AS count
    FROM TALLBASIC TB,TALLTODETAIL TD,TASKFLOWCORE BT,
    PROJECTMAST P left join prjuserdetail pud on pud.projectmastid = p.projectmastid 
    and lower(pud.usercreid) = lower(?)    
    JOIN projbillmast pb on p.projectmastid=pb.projectmastid and tb.BILLNO=pb.BILLNO
    JOIN billtargetcore b on tb.projid = b.projid and pb.PROJBILLMASTID=b.BILLNO and b.is_cancelled='F' and b.receiveyn<>'Received'
    WHERE TB.JOBTYPE='Bill Followup' AND TD.STATUS<>'COMPLETED'
    AND TB.TALLBASICID=TD.TALLBASICID AND TD.TALLTODETAILID=BT.UPSTREAM_TXVIEW_REF_ID
    and p.acccenter=1704681445524
    and (p.projid=? OR ?='All Projects')
    and P.PROJECTMASTID=TB.PROJID
    and P.IS_CANCELLED='F' AND TB.IS_CANCELLED='F' AND BT.IS_CANCELLED='F'
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?) AND td.mobilenumber = ?
            )
        )
    GROUP BY TASKID ORDER BY 2 DESC,1 ASC
    LIMIT 5
  `,

    /*Top Critical Bills Query*/
    // select_top5_critical_bills: `
    //   SELECT P.PROJID AS project,PB.BILLNO AS billno,TB.JDUEDATE AS duedate,
    //     (SELECT COUNT(DISTINCT ALLOCATIONTO) FROM TALLTODETAIL WHERE TALLBASICID=TB.TALLBASICID) AS assignedto  
    //     FROM PROJECTMAST P,PROJBILLMAST PB,TALLBASIC TB
    //     WHERE P.PROJECTMASTID=PB.PROJECTMASTID AND PB.BILLNO=TB.BILLNO
    //     AND TB.JOBTYPE='Bill Followup' AND SYSDATE>TB.JDUEDATE
    // `, 

    /*Direct Bills Work Done Query*/
    select_direct_bills: `
    select pm.projectmastid as id,pm.projid as projectname,
    CASE WHEN IFNULL(CAST(pm.REVAGREEVALUE AS INTEGER),0)>0 THEN IFNULL(CAST(pm.REVAGREEVALUE AS INTEGER),0) ELSE IFNULL(CAST(pm.agreementvalue AS INTEGER),0) END as agreementvalue,
    IFNULL(bc.realisationamt,0) realisationamt,IFNULL(mp.workdonevalue,0) workdonevalue,
    (CASE WHEN IFNULL(CAST(pm.REVAGREEVALUE AS INTEGER),0)>0 THEN IFNULL(CAST(pm.REVAGREEVALUE AS INTEGER),0) ELSE IFNULL(CAST(pm.agreementvalue AS INTEGER),0) END)-IFNULL(mp.workdonevalue,0) balaceworkdone
    from projectmast pm left join prjuserdetail pud on pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
     JOIN (select sum(realisationamt) realisationamt,projid from  billtargetcore where is_cancelled='F'  and RECEIVEYN<>'Received' group by projid) bc on pm.projectmastid=bc.projid
     LEFT JOIN(select sum(workdonevalue) workdonevalue, projid from  mopbasic  where is_cancelled='F' group by projid) mp ON mp.projid=pm.projectmastid
    where pm.is_cancelled='F' and pm.acccenter=1704681445524
    and (pm.projid=? OR ?='All Projects')
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    order by pm.projid
  `,

    select_followup: ` 
    SELECT
    SUM(
        CASE 
            WHEN UPPER(bc.followuptype) = 'BILL FOLLOWUP'
            THEN bc.realisationamt 
            ELSE 0 
        END
    ) AS billfollowup,
    SUM(
        CASE 
            WHEN UPPER(bc.followuptype) = 'LEGAL FOLLOWUP'
            THEN bc.realisationamt 
            ELSE 0 
        END
    ) AS legalfollowupamount,
    SUM(
        CASE 
            WHEN UPPER(bc.followuptype) = 'OLD BILLS'
            THEN bc.realisationamt 
            ELSE 0 
        END
    ) AS oldbillsfollowupamount,
    SUM(
        CASE 
            WHEN UPPER(bc.followuptype) = 'RAS'
            THEN bc.realisationamt 
            ELSE 0 
        END
    ) AS rasfollowupamount
  FROM billtargetcore bc,projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid 
  and lower(pud.usercreid) = lower(?)
  WHERE p.projectmastid=bc.PROJID 
  AND p.acccenter=1704681445524
  AND bc.is_cancelled = 'F' and bc.RECEIVEYN<>'Received'
  and (p.projid=? OR ?='All Projects')
  AND (
              ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
              OR (
                  ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                  AND LOWER(pud.usercreid) = LOWER(?)
              )
  )
  `,
    select_projectwise_followup: `
  select p.projectmastid as id,p.projid as projectname,upper(bc.followuptype) as followuptype,
  SUM(bc.realisationamt) as followupamount
  from billtargetcore bc,projectmast p left join prjuserdetail pud on pud.projectmastid = p.projectmastid 
  and lower(pud.usercreid) = lower(?) 
  where p.projectmastid=bc.projid
  and bc.is_cancelled = 'F' and bc.RECEIVEYN<>'Received' and p.acccenter=1704681445524
  and (p.projid=? or ?='All Projects')
  and (
              ? in ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
              or (
                  ? not in ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                  and lower(pud.usercreid) = lower(?)
              )
  )
  group by p.projectmastid,p.projid,upper(bc.followuptype)
  `,


    select_refunds_row1: `
  select sum(refamt) as totalrefamt,sum(actcreamt) as acccreditamt
    from(
    select rc.refamt,rc.actcreamt,case when rc.refdt < DATE('now') then (rc.refamt - rc.actcreamt) else 0
    end as overdueamt
    from refundcore rc
    join projectmast p on p.projectmastid = rc.projid
    left join prjuserdetail pud on pud.projectmastid = p.projectmastid
    and lower(pud.usercreid) = lower(?)
    where rc.is_cancelled = 'F' and p.acccenter=1704681445524
    and coalesce(rc.purposectrl,'')=''
    and concat(rc.shape,'-',rc.reftype) not in
    ('CASH-WHA','CASH-EOT FINE','CASH-Recovery.','CASH-WHA EOT','CASH-FSD@1%','CASH-ASD@1%','CASH-LD ','CASH-RETENTION','CASH-RMD')
    and (?='All Projects' or p.projid=?)
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    union all
    select sum(rc.refamt),sum(rc.actcreamt),0 overdueamt
    from refundcore rc
    join projectmast p on p.projectmastid=rc.projid
    left join prjuserdetail pud on pud.projectmastid = p.projectmastid
    and lower(pud.usercreid) = lower(?)
    where rc.is_cancelled='F' and rc.shape='CASH' and p.acccenter=1704681445524
    and rc.reftype in ('WHA','EOT FINE','Recovery.','WHA EOT','FSD@1%','ASD@1%','LD ','RETENTION','RMD')
    and coalesce(rc.purposectrl,'')=''
    and (?='All Projects' or p.projid=?)
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    group by p.projid,rc.reftype,rc.shape,rc.refstage
    ) x
  `,

    select_refunds_row2: `
    SELECT SUM(tobereceivedamt) tobereceivedamt,SUM(overdueamt) overdueamt FROM (
        select sum(refamt-actcreamt) as tobereceivedamt,0 overdueamt
        from(
        select rc.refamt,rc.actcreamt,0 as overdueamt
        from refundcore rc
        join projectmast p on p.projectmastid = rc.projid
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid
        and lower(pud.usercreid) = lower(?)
        where rc.is_cancelled = 'F' and (rc.refamt - rc.actcreamt) > 0 and p.acccenter=1704681445524
        and coalesce(rc.purposectrl,'')=''
        and concat(rc.shape,'-',rc.reftype) not in
        ('CASH-WHA','CASH-EOT FINE','CASH-Recovery.','CASH-WHA EOT','CASH-FSD@1%','CASH-ASD@1%','CASH-LD ','CASH-RETENTION','CASH-RMD')
        and (?='All Projects' or p.projid=?)
        AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?)
                )
            )
        union all
        select sum(rc.refamt),sum(rc.actcreamt),0 overdueamt
        from refundcore rc
        join projectmast p on p.projectmastid=rc.projid
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid
        and lower(pud.usercreid) = lower(?)
        where rc.is_cancelled='F' and rc.shape='CASH' and p.acccenter=1704681445524
        and rc.reftype in ('WHA','EOT FINE','Recovery.','WHA EOT','FSD@1%','ASD@1%','LD ','RETENTION','RMD')
        and coalesce(rc.purposectrl,'')=''
        and (?='All Projects' or p.projid=?)
        AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?)
                )
            )
        ) x
    UNION ALL
    select 0 as tobereceivedamt,sum(rc.refamt - rc.actcreamt) as overdueamt
    from refundcore rc
    join projectmast p on p.projectmastid = rc.projid
    left join prjuserdetail pud on pud.projectmastid = p.projectmastid
    and lower(pud.usercreid) = lower(?)
    where rc.is_cancelled = 'F' and p.acccenter=1704681445524
    and (rc.refdt) < DATE('now')
    and (rc.refamt - rc.actcreamt) > 0
    and rc.sslug <> 'memo_of_payment'
    and rc.sslug <> 'bank_gurantee'
    and rc.purposectrl is null
    and (p.projid = ? or ? = 'All Projects')
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?)
                )
            ))a
  `,

    select_refunds_by_project_row1: `
  select projid,sum(refamt) as totalrefamt,sum(actcreamt) as acccreditamt,sum(refamt) - sum(actcreamt) as tobereceivedamt,sum(overdueamt) as overdueamt
    from(
    select p.projid,rc.refamt,rc.actcreamt,case when rc.refdt < DATE('now') then (rc.refamt - rc.actcreamt) else 0
    end as overdueamt
    from refundcore rc
    join projectmast p on p.projectmastid = rc.projid
    left join prjuserdetail pud on pud.projectmastid = p.projectmastid
    and lower(pud.usercreid) = lower(?)
    where rc.is_cancelled = 'F' and p.acccenter=1704681445524
    and coalesce(rc.purposectrl,'')=''
    and concat(rc.shape,'-',rc.reftype) not in
    ('CASH-WHA','CASH-EOT FINE','CASH-Recovery.','CASH-WHA EOT','CASH-FSD@1%','CASH-ASD@1%','CASH-LD ','CASH-RETENTION','CASH-RMD')
    and (?='All Projects' or p.projid=?)
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    union all
    select p.projid,sum(rc.refamt),sum(rc.actcreamt),0 overdueamt
    from refundcore rc
    join projectmast p on p.projectmastid=rc.projid
    left join prjuserdetail pud on pud.projectmastid = p.projectmastid
    and lower(pud.usercreid) = lower(?)
    where rc.is_cancelled='F' and rc.shape='CASH' and p.acccenter=1704681445524
    and rc.reftype in ('WHA','EOT FINE','Recovery.','WHA EOT','FSD@1%','ASD@1%','LD ','RETENTION','RMD')
    and coalesce(rc.purposectrl,'')=''
    and (?='All Projects' or p.projid=?)
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pud.usercreid) = LOWER(?)
            )
        )
    group by p.projid,rc.reftype,rc.shape,rc.refstage
    ) x GROUP BY projid
  `,

    select_refunds_by_project_row2: `
    SELECT projid,SUM(tobereceivedamt) tobereceivedamt,SUM(overdueamt) overdueamt FROM (
        select projid,sum(refamt-actcreamt) as tobereceivedamt,0 overdueamt
        from(
        select p.projid,rc.refamt,rc.actcreamt,0 as overdueamt
        from refundcore rc
        join projectmast p on p.projectmastid = rc.projid
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid
        and lower(pud.usercreid) = lower(?)
        where rc.is_cancelled = 'F' and (rc.refamt - rc.actcreamt) > 0 and p.acccenter=1704681445524
        and coalesce(rc.purposectrl,'')=''
        and concat(rc.shape,'-',rc.reftype) not in
        ('CASH-WHA','CASH-EOT FINE','CASH-Recovery.','CASH-WHA EOT','CASH-FSD@1%','CASH-ASD@1%','CASH-LD ','CASH-RETENTION','CASH-RMD')
        and (?='All Projects' or p.projid=?)
        AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?)
                )
            )
        union all
        select p.projid,sum(rc.refamt),sum(rc.actcreamt),0 overdueamt
        from refundcore rc
        join projectmast p on p.projectmastid=rc.projid
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid
        and lower(pud.usercreid) = lower(?)
        where rc.is_cancelled='F' and rc.shape='CASH' and p.acccenter=1704681445524
        and rc.reftype in ('WHA','EOT FINE','Recovery.','WHA EOT','FSD@1%','ASD@1%','LD ','RETENTION','RMD')
        and coalesce(rc.purposectrl,'')=''
        and (?='All Projects' or p.projid=?)
        AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?)
                )
            )
        GROUP BY p.projid
        ) x GROUP BY projid
    UNION ALL
    select p.projid,0 as tobereceivedamt,sum(rc.refamt - rc.actcreamt) as overdueamt
    from refundcore rc
    join projectmast p on p.projectmastid = rc.projid
    left join prjuserdetail pud on pud.projectmastid = p.projectmastid
    and lower(pud.usercreid) = lower(?)
    where rc.is_cancelled = 'F' and p.acccenter=1704681445524
    and (rc.refdt) < DATE('now')
    and (rc.refamt - rc.actcreamt) > 0
    and rc.sslug <> 'memo_of_payment'
    and rc.sslug <> 'bank_gurantee'
    and rc.purposectrl is null
    and (p.projid = ? or ? = 'All Projects')
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?)
                )
            )
     GROUP BY p.projid)a GROUP BY projid
  `,

    select_absent_officers: `
    SELECT em.empmastid AS empmastid,em.empid AS empid,em.empname AS empname,lc.docdate AS docdate,e.firstname AS firstname,
    GROUP_CONCAT(NULLIF(td.TASKDESC, ''), ',') AS taskdetails,td.duedate AS duedate,td.allocatedby AS allocatedby
    FROM empmast em
    JOIN emplogindetails el ON em.empmastid = el.empmastid
    JOIN euser e ON e.username = el.loginid
    JOIN leavecore lc ON em.empmastid = lc.empid AND lc.is_cancelled = 'F'
    JOIN taskflowcore td  ON td.mobileno = e.mobilenumber
    WHERE lc.docdate = td.duedate
    AND td.taskstatus <> 'COMPLETED'
    AND DATE(lc.docdate) = DATE('now')
    GROUP BY em.empmastid,em.empid,em.empname,lc.docdate,e.firstname,td.tadetailrow,td.DUEDATE,td.ALLOCATEDBY
    ORDER BY empname, tadetailrow ASC
  `,

    select_absent_officers_count: `
    SELECT count(em.empmastid)absentOfficersCount
    FROM empmast em
    JOIN emplogindetails el ON em.empmastid = el.empmastid
    JOIN euser e ON e.username = el.loginid
    JOIN leavecore lc ON em.empmastid = lc.empid AND lc.is_cancelled = 'F'
    JOIN taskflowcore td  ON td.mobileno = e.mobilenumber
    WHERE lc.docdate = td.duedate
    AND td.taskstatus <> 'COMPLETED'
    AND DATE(lc.docdate) = DATE('now')
    ORDER BY empname, tadetailrow ASC
  `,

    select_leave_users: `
    SELECT DISTINCT el.loginid
    FROM empmast em
    JOIN emplogindetails el ON em.empmastid = el.empmastid
    JOIN euser e ON e.username = el.loginid
    JOIN leavecore lc ON em.empmastid = lc.empid AND lc.is_cancelled = 'F'
    WHERE  date(lc.docdate)=?
    AND e.userid=?
  `,

    select_officers_in_field: `
   SELECT ROW_NUMBER() OVER() as id,a.latitude,a.longitute as longitude,a.created_on,a.created_by,SUBSTR(e.empid, 1, INSTR(e.empid, ' - ') - 1) as empid,e.empname as empname FROM (
    SELECT DISTINCT CAST(latitude AS DOUBLE) AS latitude, CAST(longitute AS DOUBLE) AS longitute, created_on AS created_on,
    created_by,ROW_NUMBER() OVER(PARTITION BY created_by ORDER BY created_on ASC) rn
    FROM (
    SELECT ad.latitude, ad.longitute, ad.created_on, ad.created_by
    FROM adhtcbasic ad WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitute,'')<>''
    UNION
    SELECT tf.latitude, tf.longitude AS longitute, tf.created_on, tf.created_by
    FROM tfubasic tf WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitude,'')<>''
    UNION
    SELECT ta.latitude, ta.longitude AS longitute, ta.created_on, ta.created_by
    FROM tallbasic ta WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitude,'')<>'') t
    WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitute,'')<>''
    AND COALESCE(CREATED_BY,'')<>''
    -- AND DATE(created_on) = DATE('now')
    ORDER BY created_by,rn) a,empmast e,emplogindetails ed
    WHERE a.rn=1 and e.empmastid=ed.empmastid and ed.loginid=lower(a.created_by)
    AND COALESCE(e.empid,'')<>''
  `,

    /* INVENTORY MODULES*/
    select_inventory_dashboard_stats: `
        SELECT IFNULL(SUM(approved),0) AS approved,IFNULL(SUM(pending),0) AS appending,
        IFNULL(SUM(tpo),0) AS tpo,IFNULL(SUM(pegrn),0) AS pegrn
        FROM (
            SELECT IFNULL(SUM(approved),0) AS approved,IFNULL(SUM(pending),0)  AS pending,
            IFNULL(SUM(tpo),0) AS tpo,0 AS pegrn
            FROM (
            SELECT COUNT(gp.grnappdetailid) AS approved, 0 AS pending, 0 AS tpo
            FROM grnappdetail gp
            JOIN grnbasic g ON gp.grnbasicid = g.grnbasicid
            JOIN projectmast p ON p.projectmastid = g.projid
            JOIN workstatus w ON p.workstatus = w.workstatusid
            LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
            WHERE w.pworkstatusid = 'OG' AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
            and gp.vstatus = 'YES'
            AND DATE(substr(gp.approvedon,7,4) || '-' || substr(gp.approvedon,4,2) || '-' ||
            substr(gp.approvedon,1,2)) = DATE('now')
            and p.acccenter=1704681445524
            AND (
                        ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        OR (
                            ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            AND LOWER(pu.usercreid) = LOWER(?)
                        )
                    )
            UNION
            SELECT 0 AS approved, COUNT(gp.grnappdetailid) AS pending, 0 AS tpo
            FROM grnappdetail gp
            JOIN grnbasic g ON gp.grnbasicid = g.grnbasicid
            JOIN projectmast p ON p.projectmastid = g.projid
            JOIN workstatus w ON p.workstatus = w.workstatusid
            LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
            WHERE w.pworkstatusid = 'OG'
            AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
            and gp.vstatus = 'NO'
        and p.acccenter=1704681445524

            AND (
                        ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        OR (
                            ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            AND LOWER(pu.usercreid) = LOWER(?)
                        )
                    )
            UNION
            SELECT 0 AS approved, 0 AS pending, COUNT(po.pobasicid) AS tpo
            FROM pobasic po
            JOIN projectmast p ON p.projectmastid = po.projid
            JOIN workstatus w  ON p.workstatus = w.workstatusid
            LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
            WHERE w.pworkstatusid = 'OG'
            AND (po.is_cancelled = 'F' OR po.is_cancelled IS NULL)
            and p.acccenter=1704681445524
            AND (
                        ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        OR (
                            ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            AND LOWER(pu.usercreid) = LOWER(?)
                        )
                    )
            AND DATE(po.poduedate) = DATE('now')) x
            UNION
            SELECT 0 AS approved, 0 AS pending, 0 AS tpo, COUNT(*) AS pegrn
            FROM (
            SELECT b.pobasicid, b.docid
            FROM pobasic b JOIN podetail d ON b.pobasicid = d.pobasicid
            JOIN projectmast p ON p.projectmastid = b.projid
            JOIN workstatus w ON p.workstatus = w.workstatusid
            LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
            WHERE b.transid = 'purchase_order_entry_txview'
            AND w.pworkstatusid = 'OG'
            AND d.schedules = 'NO'
            AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
            AND CAST(d.amount AS INTEGER) > 0
            AND CAST(b.amendment AS INTEGER) = 0
            AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
            AND (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
            and p.acccenter=1704681445524
            AND (
                        ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        OR (
                            ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            AND LOWER(pu.usercreid) = LOWER(?)
                        )
                    )
            UNION
            SELECT b.pobasicid, b.docid
            FROM pobasic b JOIN poschedule d ON b.pobasicid = d.pobasicid
            JOIN projectmast p ON p.projectmastid = b.projid
            JOIN workstatus w ON p.workstatus = w.workstatusid
            LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
            WHERE w.pworkstatusid = 'OG'
            AND b.transid = 'purchase_order_entry_txview'
            AND CAST(b.amendment AS INTEGER) = 0
            AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
            AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
            AND (IFNULL(CAST(d.sqty AS REAL),0) > (IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)))
            and p.acccenter=1704681445524
            AND (
                        ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        OR (
                            ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            AND LOWER(pu.usercreid) = LOWER(?)
                        )
                    )
            UNION
            SELECT b.pobasicid, b.docid
            FROM pobasic b
            JOIN podetail d ON b.pobasicid = d.pobasicid
            JOIN projectmast p ON p.projectmastid = b.projid
            JOIN workstatus w ON p.workstatus = w.workstatusid
            LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
            WHERE w.pworkstatusid = 'OG'
            AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
            AND b.transid = 'purchase_order_amendment_entry'
            AND d.schedules = 'NO'
            AND CAST(d.amount AS INTEGER) > 0
            AND CAST(b.amendment AS INTEGER) = 0
            AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
            AND (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
            and p.acccenter=1704681445524
            AND (
                        ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        OR (
                            ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            AND LOWER(pu.usercreid) = LOWER(?)
                        )
                    )
            UNION
            SELECT b.pobasicid, b.docid
            FROM pobasic b
            JOIN poschedule d   ON b.pobasicid = d.pobasicid
            JOIN projectmast p  ON p.projectmastid = b.projid
            JOIN workstatus w   ON p.workstatus = w.workstatusid
            LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
            WHERE w.pworkstatusid = 'OG'
            AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
            AND b.transid = 'purchase_order_amendment_entry'
            AND CAST(b.amendment AS INTEGER) = 0
            AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
            AND (IFNULL(CAST(d.sqty AS REAL),0) > ROUND((IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)),8))
            and p.acccenter=1704681445524
            AND (
                        ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        OR (
                            ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            AND LOWER(pu.usercreid) = LOWER(?)
                        )
                    )
            ) a
        ) pe
    `,
    /*Approval Queue*/

    select_approval_queue_count: `
    SELECT SUM(CASE WHEN approvalstatus = 'APPROVED' THEN 1 ELSE 0 END) as approved,
    SUM(CASE WHEN approvalstatus = 'PENDING' THEN 1 ELSE 0 END) as pending,
    SUM(CASE WHEN approvalstatus = 'REJECTED' THEN 1 ELSE 0 END) as rejected
    from grnbasic g
    join projectmast p on p.projectmastid = g.projid
    left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    where (g.is_cancelled = 'F' or g.is_cancelled is null)
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
    )
    AND p.projid=?
    `,

    select_approval_queue_count_search: `
    SELECT SUM(CASE WHEN UPPER(COALESCE(g.approvalstatus, 'PENDING')) = 'APPROVED' THEN 1 ELSE 0 END) as approved,
    SUM(CASE WHEN UPPER(COALESCE(g.approvalstatus, 'PENDING')) = 'PENDING' THEN 1 ELSE 0 END) as pending,
    SUM(CASE WHEN UPPER(COALESCE(g.approvalstatus, 'PENDING')) = 'REJECTED' THEN 1 ELSE 0 END) as rejected
    from grnbasic g
    join projectmast p on p.projectmastid = g.projid
    left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    join partymast pm on g.partyid = pm.partymastid
    join euser e on lower(g.created_by) = lower(e.username)
    where (g.is_cancelled = 'F' or g.is_cancelled is null)
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
    )
    AND (
        LOWER(g.docid) LIKE LOWER(?) OR
        LOWER(pm.partyid) LIKE LOWER(?) OR
        LOWER(e.firstname) LIKE LOWER(?)
    )
    AND p.projid=?
    `,

    select_approval_queue: `
    SELECT g.grnbasicid as id, g.docid as grnNumber, g.docdate as grndate, pm.partyid as vendor,
    CONCAT(pm.add1,pm.add2,pm.add3) vendadd,e.firstname as submittedBy,g.created_on as date,
    (SELECT COUNT(DISTINCT REFDNO) FROM grndetail WHERE GRNBASICID=g.GRNBASICID) pos,
    (SELECT COUNT(ITEMID) FROM grndetail WHERE GRNBASICID=g.GRNBASICID) items
    from grnbasic g
    join projectmast p on p.projectmastid = g.projid
    left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    join partymast pm  on g.partyid = pm.partymastid
    join euser e on lower(g.created_by) = lower(e.username)
    where (g.is_cancelled = 'F' or g.is_cancelled is null)
    AND UPPER(COALESCE(g.approvalstatus, 'PENDING')) = UPPER(?)
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
    ) 
    AND p.projid=?
    order by g.docdate desc,g.docid desc
    limit ? offset ?
  `,

    select_approval_queue_search: `
   SELECT DISTINCT g.grnbasicid as id, g.docid as grnNumber, g.docdate as grndate, pm.partyid as vendor,
    CONCAT(pm.add1,pm.add2,pm.add3) vendadd,e.firstname as submittedBy,g.created_on as date,
    (SELECT COUNT(DISTINCT REFDNO) FROM grndetail WHERE GRNBASICID=g.GRNBASICID) pos,
    (SELECT COUNT(ITEMID) FROM grndetail WHERE GRNBASICID=g.GRNBASICID) items
    from grnbasic g
    join projectmast p on p.projectmastid = g.projid
    left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    join partymast pm  on g.partyid = pm.partymastid
    join euser e on lower(g.created_by) = lower(e.username)
    left join grndetail gd on g.grnbasicid = gd.grnbasicid
    where (g.is_cancelled = 'F' or g.is_cancelled is null)
    AND UPPER(COALESCE(g.approvalstatus, 'PENDING')) = UPPER(?)
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
    )
    AND (
        LOWER(g.docid) LIKE LOWER(?) OR
        LOWER(pm.partyid) LIKE LOWER(?) OR
        LOWER(e.firstname) LIKE LOWER(?)
    ) 
    AND p.projid=?
    order by g.docdate desc,g.docid desc
  `,

    select_approval_queue_details: `
    SELECT g.grnbasicid as id, g.docid as grnNumber, g.docdate as date, pm.partyid as vendor,
    UPPER(COALESCE(g.approvalstatus, 'PENDING')) as approvalStatus,
    CONCAT(pm.add1,pm.add2,pm.add3) vendadd,g.gross,g.refno as deliveryBill,g.refdate,g.vchno vehicleNumber,
    g.modeoftransports,drivername as driverName,drivermobile as driverMobile,owner_name as ownerName,
    registration_date as registrationDate, e.firstname as submittedBy,g.created_on as submittedDate,
    g.ewaybillno as ewayBill,g.weighgross as loadedWeight,g.weightare as emptyWeight,g.weighnet as netWeight
    from grnbasic g
    join projectmast p on p.projectmastid = g.projid
    left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    join partymast pm  on g.partyid = pm.partymastid
    join euser e on lower(g.created_by) = lower(e.username)
    where (g.is_cancelled = 'F' or g.is_cancelled is null)
    AND (
          ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
          OR (
              ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
              AND LOWER(pu.usercreid) = LOWER(?)
          )
      )
    AND g.grnbasicid = ?
`,

    select_approval_queue_item_details: `
    SELECT gd.grndetailid as id,i.itemid as material,gd.ordqty as orderedQty,gd.pendqty as pendingQty,gd.accqty as receivedQty,
    gd.rate,gd.amount, g.gross,CASE WHEN gd.qc = 'YES' THEN 'Approved' ELSE 'Pending' END as qualityStatus,
    ROUND(IFNULL(CAST(gd.pendqty AS REAL),0) - IFNULL(CAST(gd.accqty AS REAL),0),8) as variance
    from grnbasic g
    join grndetail gd on g.grnbasicid = gd.grnbasicid
    join itemmaster i  on gd.itemid = i.itemmasterid
    join podetail pd on pd.podetailid=gd.refdetailid
    where g.grnbasicid = ?
`,

    //     select_approval_queue_photo_details: `
    //     SELECT grndocdetailid as id,objectid as documentId,filename as fileName,docdesc as docDescription
    //     from grndocdetail gd
    //     where gd.grnbasicid = ?
    // `,


    //     select_approval_queue_photo_details: `
    //       SELECT gd.grndocdetailid as id,gd.objectid as documentId,gd.filename as fileName,
    //       gd.docdesc as docDescription,gb.EWAYDOCUPLOAD as ebDocumentId,gb.EWAYDOCUPLOADFILENAME as ebFileName
    //       from grnbasic gb
    //       left join grndocdetail gd on gb.grnbasicid=gd.grnbasicid
    //       where gb.grnbasicid = ?
    //   `,

    select_approval_queue_photo_details: `
        SELECT gb.grnbasicid as id,gb.ewaydocupload as documentId,gb.ewaydocuploadfilename as fileName,'' docDescription
        from grnbasic gb
        where gb.grnbasicid = ?
        and gb.EWAYDOCUPLOAD is Not Null
        and gb.EWAYDOCUPLOADFILENAME is Not Null
        UNION ALL
        SELECT gd.grnbasicid as id,gd.objectid as documentId,gd.filename as fileName,gd.docdesc as docDescription
        from grndocdetail gd
        where gd.grnbasicid = ?
        and gd.objectid is not null
        and gd.filename is not null
    `,


    select_approval_queue_po_details: `
    SELECT DISTINCT gd.refdno as poNumber,gd.podate
    from grndetail gd
    where gd.grnbasicid = ?
`,

    select_Approval_Queue_inventory_allsite: `
    SELECT p.projectmastid as projectmastid,p.projid as projid,p.projectdesc as projectdesc,
    SUM(CASE WHEN approvalstatus = 'PENDING' THEN 1 ELSE 0 END) as pending
    from  projectmast p
    join grnbasic g on p.projectmastid = g.projid
    left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    where (g.is_cancelled = 'F' or g.is_cancelled is null)
    and p.workstatus=1669617783395
    and p.acccenter=1704681445524
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.USERCREID) = lower(?)
            )
    )
    group by p.projid,p.projectmastid 
    order by p.projid        
    `,

    select_Direct_Purchase_inventory_allsite: `
  select p.projectmastid,p.projid,p.projectdesc,b.BRANCHID ,b.BCS_STATE 
        from projectmast p,prjuserdetail d,branchmast b 
        where p.projectmastid=d.projectmastid
        and p.BRANCHID =b.BRANCHMASTID 
        and upper(d.usercreid)=upper(?)
        and p.projectactiveyn='YES'
        and p.acccenter=1704681445524
        and p.workstatus=1669617783395
    `,
    select_Direct_Purchase_formula_GST: `
     select case when (? = 'INTRASTATE' ) then it.tsgstper else 0 end sgstper,
         case when (? = 'INTRASTATE') then it.tcgstper else 0 end cgstper,
         case when (? = 'INTERSTATE') then it.tigstper else 0 end igstper
         from(
 select itemmasterid,tsgstper,tcgstper,tigstper,tcessper,thsncode from
(select itemmasterid,tsgstper,tcgstper,tigstper,tcessper,thsncode,row_number() over (partition by itemmasterid order by effectfrom desc) rw
from taxperdetail it
where effectfrom<=?) 
where rw=1
and itemmasterid=?) it
    `,

    select_Direct_Purchase_inventory_goodsList: `
 SELECT 
    statedetailid,
    UPPER(statesname) AS statesname
FROM statedetail s
WHERE s.countrydetailid = 1473917605099
ORDER BY statesname;
`,
    select_Material_Inward_inventory_allsite: `
    select p.projectmastid,p.projid,p.projectdesc
        from projectmast p,prjuserdetail d
        where p.projectmastid=d.projectmastid
        and upper(d.usercreid)=upper(?)
        and p.projectactiveyn='YES'
        and p.acccenter=1704681445524
        and p.workstatus=1669617783395       
    `,

    select_inventory_allsite: `
    select p.projectmastid,p.projid,p.projectdesc
        from projectmast p,prjuserdetail d
        where p.projectmastid=d.projectmastid
        and upper(d.usercreid)=upper(?)
        and p.projectactiveyn='YES'
        and p.acccenter=1704681445524
        and p.workstatus=1669617783395       
    `,


    select_create_grn_po_projid_filter: `
SELECT DISTINCT PM.PROJECTMASTID as id,PM.PROJID as projectName
    FROM PROJECTMAST PM
    JOIN pobasic po on po.projid = pm.projectmastid
    left join prjuserdetail pud on pud.projectmastid = pm.projectmastid and LOWER(pud.usercreid) = LOWER(?)
    WHERE PM.IS_CANCELLED='F'
    AND PM.ACCCENTER=1704681445524 AND pm.workstatus IN (1669617783395)
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(PUD.USERCREID) = lower(?)
            )
    )
    order by pm.projid asc
`,


    select_create_grn_po_projid_filter_count: `
SELECT projid,COUNT(pobasicid) AS pegrn,projectmastid
FROM (
    SELECT 
       DISTINCT b.pobasicid,
        p.projid,
        b.docid AS pono,
        p.projectmastid
    FROM pobasic b
    JOIN podetail d ON b.pobasicid = d.pobasicid
    JOIN projectmast p ON p.projectmastid = b.projid
    JOIN workstatus w ON p.workstatus = w.workstatusid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = p.projectmastid
        AND LOWER(pu.usercreid) = LOWER(?)
    JOIN partymast pm ON b.partyid = pm.partymastid
    LEFT JOIN euser e ON e.username = b.created_by
    WHERE 
        b.transid IN ('purchase_order_entry_txview','purchase_order_amendment_entry')
        AND w.pworkstatusid = 'OG'
        AND p.workstatus = 1669617783395
        AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
        AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
        AND CAST(b.amendment AS SIGNED) = 0
        AND d.QTY-(d.grnqty + d.shclqty)>0
        AND CAST(d.amount AS SIGNED) > 0
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
        )
) a
group by projid,projectmastid
`,


    select_grn_vendor_list: `
    select partymastid as partymastid,partyid as partyid
        from partymast pm
        where (pm.ACTIVEYN='YES' or pm.activeyn='NO' AND INACTIVEDATE >= date('now'))
        and partycat in('SUPPLIER','TRANSPORTER')
        and IS_CANCELLED='F'
`,

    select_create_grn_po_details: `
    SELECT DISTINCT podetailid as id,pobasicid as poId, projid, pono as poNumber, podate as poDate, partyid as vendor, itemid as materialName, unitid as unit,
    qty as orderedQty, pendingqty as balanceQty, rate as unitPrice, net, projectmastid as projId,
    partymastid as partyId, itemmasterid, itemsize, itemcolor, itembrand,
    itemucf, unitmastid, branchid as branchId FROM (
    select d.podetailid,b.pobasicid,p.projid,b.docid pono,b.docdate podate,po.partyid,im.itemid,u.unitid, d.qty,ROUND((IFNULL(CAST(d.qty AS REAL),0) - (IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0))),8) pendingqty,d.rate,b.net,p.projectmastid,
    po.partymastid,im.itemmasterid,d.itemsize,d.itemcolor,d.itembrand,d.itemucf,u.unitmastid,b.branchid
    from pobasic b,podetail d,projectmast p LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid  and lower(pud.usercreid) = lower(?),workstatus w,itemmaster im ,partymast po,unitmast u
    where b.pobasicid = d.pobasicid
    and p.projectmastid=b.projid
    and b.transid = 'purchase_order_entry_txview'
    and p.workstatus=w.workstatusid
    and w.pworkstatusid='OG'
    and d.schedules = 'NO'
    and d.itemid=im.itemmasterid
    and b.partyid=po.partymastid
    and d.tounit=u.unitmastid
    and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
    and d.amount > 0
    and b.amendment = 0
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
    AND (
          ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pud.usercreid) = lower(?)
          )
    )
    and p.projectmastid=? AND b.partyid=?
    union
    select d.poscheduleid,b.pobasicid,p.projid,b.docid pono,b.docdate podate,po.partyid,im.itemid,u.unitid,d.sqty,ROUND((IFNULL(CAST(d.sqty AS REAL),0) - (IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0))),8) bqty,pd.rate,b.net,p.projectmastid,
    po.partymastid,im.itemmasterid,0,0,0,0,u.unitmastid,b.branchid
    from pobasic b,poschedule d,projectmast p LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid  and lower(pud.usercreid) = lower(?),workstatus w,itemmaster im ,partymast po,podetail pd,unitmast u
    where b.pobasicid = d.pobasicid
    and p.projectmastid=b.projid
    and w.pworkstatusid='OG'
    and b.transid = 'purchase_order_entry_txview'
    and b.amendment = 0
    and d.sitemid=im.itemmasterid
    and pd.pobasicid=b.pobasicid
    and b.partyid=po.partymastid
    and p.workstatus=w.workstatusid
    and pd.tounit=u.unitmastid
    and (b.appstatus = 'APPROVED' or upper (b.approvalstatus) = 'APPROVED')
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (IFNULL(CAST(d.sqty AS REAL),0) > ROUND((IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)),8))
    AND (
          ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pud.usercreid) = lower(?)
          )
    )
    and p.projectmastid=? AND b.partyid=?
    union
    select d.podetailid,b.pobasicid,p.projid,b.docid pono,b.docdate podate,po.partyid,im.itemid,u.unitid,d.qty,ROUND((IFNULL(CAST(d.qty AS REAL),0) - (IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0))),8) bqty,d.rate,b.net,p.projectmastid,
    po.partymastid,im.itemmasterid,d.itemsize,d.itemcolor,d.itembrand,d.itemucf,u.unitmastid,b.branchid
    from pobasic b,podetail d,projectmast p LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid  and lower(pud.usercreid) = lower(?),workstatus w,itemmaster im ,partymast po,unitmast u
    where b.pobasicid = d.pobasicid
    and p.projectmastid=b.projid
    and w.pworkstatusid='OG'
    and d.itemid=im.itemmasterid
    and b.partyid=po.partymastid
    and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
    and b.transid = 'purchase_order_amendment_entry'
    and d.schedules = 'NO'
    and d.tounit=u.unitmastid
    and d.amount > 0
    and b.amendment = 0
    and p.workstatus=w.workstatusid
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
    AND (
          ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pud.usercreid) = lower(?)
          )
    )
    and p.projectmastid=? AND b.partyid=?
    union
    select d.poscheduleid,b.pobasicid,p.projid,b.docid pono,b.docdate podate,po.partyid,im.itemid,u.unitid,d.sqty,ROUND((IFNULL(CAST(d.sqty AS REAL),0) - (IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0))),8) bqty,pd.rate,b.net,p.projectmastid,
    po.partymastid,im.itemmasterid,0,0,0,0,u.unitmastid,b.branchid
    from pobasic b,poschedule d,projectmast p LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid  and lower(pud.usercreid) = lower(?),workstatus w,itemmaster im ,partymast po,podetail pd,unitmast u
    where b.pobasicid = d.pobasicid
    and p.projectmastid=b.projid
    and w.pworkstatusid='OG'
    and d.sitemid=im.itemmasterid
    and b.partyid=po.partymastid
    and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
    and b.transid = 'purchase_order_amendment_entry'
    and b.amendment = 0
    and p.workstatus=w.workstatusid
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (IFNULL(CAST(d.sqty AS REAL),0) > ROUND((IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)),8))
    and pd.pobasicid=b.pobasicid
    and pd.tounit=u.unitmastid
    AND (
          ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pud.usercreid) = lower(?)
          )
    ) 
    and p.projectmastid=? AND b.partyid=?
    ) a
    -- where a.pobasicid = 1770085376331
    order by podate desc,pono desc,partyid asc,itemid asc
    limit ? offset ?
`,

    select_create_grn_po_details_for_filter: `
SELECT DISTINCT podetailid as id,pobasicid as poId, projid, pono as poNumber, podate as poDate, partyid as vendor, itemid as materialName, unitid as unit,
    qty as orderedQty, pendingqty as balanceQty, rate as unitPrice, net, projectmastid as projId,
    partymastid as partyId, itemmasterid, itemsize, itemcolor, itembrand,
    itemucf, unitmastid, branchid as branchId,category,weighmntyn,unitmastid FROM (
    select d.podetailid,b.pobasicid,p.projid,b.docid pono,b.docdate podate,po.partyid,im.itemid,u.unitid, d.qty,
    ROUND((IFNULL(CAST(d.qty AS REAL),0) - (IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0))),8) pendingqty,d.rate,b.net,p.projectmastid,
    po.partymastid,im.itemmasterid,d.itemsize,d.itemcolor,d.itembrand,d.itemucf,u.unitmastid,b.branchid,id.subgroup category,b.weighmntyn,u.unitmastid 
    from pobasic b,podetail d,projectmast p LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid  and lower(pud.usercreid) = lower(?),workstatus w,
    itemmaster im ,partymast po,unitmast u,igdetail id
    where b.pobasicid = d.pobasicid
    and p.projectmastid=b.projid
    and b.transid = 'purchase_order_entry_txview'
    and p.workstatus=w.workstatusid
    and w.pworkstatusid='OG'
    and d.schedules = 'NO'
    and d.itemid=im.itemmasterid
    and b.partyid=po.partymastid
    and d.tounit=u.unitmastid
    and im.subgroup=id.igdetailid
    and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
    and d.amount > 0
    and b.amendment = 0
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
    AND (
          ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pud.usercreid) = lower(?)
          )
    )
     and p.projectmastid=? AND b.partyid=?
    union
    select d.poscheduleid,b.pobasicid,p.projid,b.docid pono,b.docdate podate,po.partyid,im.itemid,u.unitid,d.sqty,ROUND((IFNULL(CAST(d.sqty AS REAL),0) - (IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0))),8) bqty,pd.rate,b.net,p.projectmastid,
    po.partymastid,im.itemmasterid,0,0,0,0,u.unitmastid,b.branchid,id.subgroup,b.weighmntyn, u.unitmastid
    from pobasic b,poschedule d,projectmast p LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid  and lower(pud.usercreid) = lower(?),workstatus w,
    itemmaster im ,partymast po,podetail pd,unitmast u,igdetail id
    where b.pobasicid = d.pobasicid
    and p.projectmastid=b.projid
    and w.pworkstatusid='OG'
    and b.transid = 'purchase_order_entry_txview'
    and b.amendment = 0
    and d.sitemid=im.itemmasterid
    and pd.pobasicid=b.pobasicid
    and b.partyid=po.partymastid
    and p.workstatus=w.workstatusid
    and pd.tounit=u.unitmastid
    and im.subgroup=id.igdetailid
    and (b.appstatus = 'APPROVED' or upper (b.approvalstatus) = 'APPROVED')
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (IFNULL(CAST(d.sqty AS REAL),0) > ROUND((IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)),8))
    AND (
          ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pud.usercreid) = lower(?)
          )
    )
    and p.projectmastid=? AND b.partyid=?
    union
    select d.podetailid,b.pobasicid,p.projid,b.docid pono,b.docdate podate,po.partyid,im.itemid,u.unitid,d.qty,ROUND((IFNULL(CAST(d.qty AS REAL),0) - (IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0))),8) bqty,d.rate,b.net,p.projectmastid,
    po.partymastid,im.itemmasterid,d.itemsize,d.itemcolor,d.itembrand,d.itemucf,u.unitmastid,b.branchid,id.subgroup,b.weighmntyn,u.unitmastid
    from pobasic b,podetail d,projectmast p LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid  and lower(pud.usercreid) = lower(?),workstatus w,
    itemmaster im ,partymast po,unitmast u,igdetail id
    where b.pobasicid = d.pobasicid
    and p.projectmastid=b.projid
    and w.pworkstatusid='OG'
    and d.itemid=im.itemmasterid
    and b.partyid=po.partymastid
    and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
    and b.transid = 'purchase_order_amendment_entry'
    and d.schedules = 'NO'
    and d.tounit=u.unitmastid
    and d.amount > 0
    and b.amendment = 0
    and p.workstatus=w.workstatusid
    and im.subgroup=id.igdetailid
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
    AND (
          ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pud.usercreid) = lower(?)
          )
    )
    and p.projectmastid=? AND b.partyid=?
    union
    select d.poscheduleid,b.pobasicid,p.projid,b.docid pono,b.docdate podate,po.partyid,im.itemid,u.unitid,d.sqty,ROUND((IFNULL(CAST(d.sqty AS REAL),0) - (IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0))),8) bqty,pd.rate,b.net,p.projectmastid,
    po.partymastid,im.itemmasterid,0,0,0,0,u.unitmastid,b.branchid,id.subgroup,b.weighmntyn,u.unitmastid
    from pobasic b,poschedule d,projectmast p LEFT JOIN prjuserdetail pud ON pud.projectmastid = p.projectmastid  and lower(pud.usercreid) = lower(?),workstatus w,
    itemmaster im ,partymast po,podetail pd,unitmast u,igdetail id
    where b.pobasicid = d.pobasicid
    and p.projectmastid=b.projid
    and w.pworkstatusid='OG'
    and d.sitemid=im.itemmasterid
    and b.partyid=po.partymastid
    and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
    and b.transid = 'purchase_order_amendment_entry'
    and b.amendment = 0
    and p.workstatus=w.workstatusid
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (IFNULL(CAST(d.sqty AS REAL),0) > ROUND((IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)),8))
    and pd.pobasicid=b.pobasicid
    and pd.tounit=u.unitmastid
    and im.subgroup=id.igdetailid
    AND (
          ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pud.usercreid) = lower(?)
          )
    ) 
    and p.projectmastid=? AND b.partyid=?
    ) a
    WHERE (LOWER(itemid) LIKE LOWER(?) OR LOWER(pono) LIKE LOWER(?) OR LOWER(partyid) LIKE LOWER(?))
    -- AND (? = 'all' OR LOWER(pono) = LOWER(?))
    ORDER BY podate desc,pono desc,partyid asc,itemid
    LIMIT ? OFFSET ?
`,

    select_receiving_location_list: `
  SELECT locdetailsid as id,locid as locationId FROM locdetails
  WHERE UPPER(LOCID) LIKE '%STORES%'
  AND PROJID=?
  ORDER BY locid ASC
`,


    select_qc_location_list: `
  SELECT locdetailsid as id,locid as locationId FROM locdetails
  WHERE LOCATIONTYPE = 'QUALITY'
  AND PROJID=?
  ORDER BY locid ASC
`,

    select_grn_brand_name_list: `
    select b.brandmasterid,b.brandid as brandname
    from brandmaster b,podetail p
    where b.brandmasterid=p.itembrand
    and p.podetailid=?
    `,

    select_store_management_projid_filter: `
SELECT DISTINCT pm.projectmastid as projectmastid,pm.projid as projid,pm.branchid as branchid
  FROM projectmast pm LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?)
  WHERE (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
      ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      AND lower(pud.usercreid) = lower(?)
    )
  )
  and pm.acccenter=1704681445524 and pm.workstatus=1669617783395
  ORDER BY pm.projid ASC
`,

    select_store_management_locid_filter: `
  SELECT DISTINCT l.locdetailsid as locdetailsid,l.locid as locid
  FROM locdetails l
  WHERE l.projid=?
`,

    select_store_management_list: `
  SELECT im.itemmasterid as id,im.itemid as item,SUM(CASE WHEN s.plusorminus='p' THEN s.qty ELSE 0 END) received,SUM(CASE WHEN s.plusorminus='m' THEN s.qty ELSE 0 END) lastStock,
  SUM(CASE WHEN s.plusorminus='p' THEN s.qty ELSE -s.qty END) as closing
  FROM stockvalue s,projectmast pm LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?),
  itemmaster im,stockvalue2 s2,locdetails l
  WHERE s.projid=pm.projectmastid and im.itemmasterid=s.itemid
  AND s.stockvalueid=s2.stockvalueid 
  and (s.is_cancelled='F' OR s.is_cancelled IS NULL)
  AND l.locdetailsid=s.locid1 and (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
      ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      AND lower(pud.usercreid) = lower(?)
    )
  )
  AND pm.projectmastid=? AND l.locdetailsid=?
  GROUP BY pm.projid,l.locid,im.itemid,im.itemmasterid
  HAVING SUM(CASE WHEN s.plusorminus='p' THEN s.qty ELSE -s.qty END)>0
  ORDER BY pm.projid,l.locid,im.itemid
  limit ? offset ?
`,

    select_store_management_list_search: `
  SELECT im.itemmasterid as id,im.itemid as item,SUM(CASE WHEN s.plusorminus='p' THEN s.qty ELSE 0 END) received,SUM(CASE WHEN s.plusorminus='m' THEN s.qty ELSE 0 END) lastStock,
  SUM(CASE WHEN s.plusorminus='p' THEN s.qty ELSE -s.qty END) as closing
  FROM stockvalue s,projectmast pm LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?),
  itemmaster im,stockvalue2 s2,locdetails l
  WHERE s.projid=pm.projectmastid and im.itemmasterid=s.itemid
  AND s.stockvalueid=s2.stockvalueid 
  and (s.is_cancelled='F' OR s.is_cancelled IS NULL)
  AND l.locdetailsid=s.locid1 and (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
      ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      AND lower(pud.usercreid) = lower(?)
    )
  )
  AND pm.projectmastid=? AND l.locdetailsid=?
  AND lower(im.itemid) LIKE lower(?)
  GROUP BY pm.projid,l.locid,im.itemid,im.itemmasterid
  HAVING SUM(CASE WHEN s.plusorminus='p' THEN s.qty ELSE -s.qty END)>0
  ORDER BY pm.projid,l.locid,im.itemid
  limit ? offset ?
`,

    // select_store_management_issues_count: `
    // SELECT im.itemmasterid as id,im.itemid as item,SUM(CASE WHEN s.plusorminus='m' THEN s.qty ELSE 0 END) lastStock
    //   FROM stockvalue s,projectmast pm 
    //   LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?),
    //   itemmaster im,stockvalue2 s2,locdetails l
    //   WHERE s.projid=pm.projectmastid and im.itemmasterid=s.itemid
    //   AND s.stockvalueid=s2.stockvalueid 
    //   and (s.is_cancelled='F' OR s.is_cancelled IS NULL)
    //   AND l.locdetailsid=s.locid1 
    //   and (
    //     ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //     OR (
    //       ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       AND lower(pud.usercreid) = lower(?)
    //     )
    //   )
    //   AND pm.projectmastid=? 
    //   GROUP BY pm.projid,im.itemid,im.itemmasterid
    //   HAVING SUM(CASE WHEN s.plusorminus='p' THEN s.qty ELSE -s.qty END)>0
    //   ORDER BY pm.projid,im.itemid
    // `,


    select_store_management_detail_list: `
  select s.stockvalueid as id,pm.projid,l.locid,im.itemid,s.docdate as docdate,s.doctime,
  s.qty as quantity,s2.rate as rate,s.stockvalue as stockvalue,s.stocktype as stocktype,
  CASE
    WHEN s.stocktype = 'RECON'  THEN 'Physical Stock Re-Conciliation'
    WHEN s.stocktype = 'DFC'    THEN 'Daily Fuel Consumption'
    WHEN s.stocktype = 'PTPURCH' THEN 'Petty Bill Entry'
    WHEN s.stocktype = 'IBISS'  THEN 'Inter Project Issue'
    WHEN s.stocktype = 'PCONS'  THEN 'Production Entry'
    WHEN s.stocktype = 'OPSTK'  THEN 'Opening Stock'
    WHEN s.stocktype = 'CMRSTK' THEN 'Customer Material Stock'
    WHEN s.stocktype = 'DMSO'   THEN 'Daily Measurement Outturn - Other Material'
    WHEN s.stocktype = 'RECTI'  THEN 'Stock Rectification'
    WHEN s.stocktype = 'PRODU'  THEN 'Production Entry'
    WHEN s.stocktype = 'APURCH' THEN 'Agency Bill'
    WHEN s.stocktype = 'DMR'    THEN 'Direct Material Receipt'
    WHEN s.stocktype = 'DMS'    THEN 'Daily Measurement Outturn'
    WHEN s.stocktype = 'IBREC'  THEN 'Inter Project Receipt'
    WHEN s.stocktype = 'PURCH'  THEN 'Goods Received Note (GRN)'
    WHEN s.stocktype = 'DPURCH' THEN 'Direct Purchase'
    WHEN s.stocktype = 'TRNSF'  THEN 'Stock Transfer'
    ELSE ''
    END AS stocktype,s.plusorminus,s2.narration as narration,
  s2.docid as docid,s.created_by as createdby,s.created_on as createdon
  from stockvalue s,projectmast pm LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?),
  itemmaster im,stockvalue2 s2,locdetails l
  where s.projid=pm.projectmastid and im.itemmasterid=s.itemid
  and s.stockvalueid=s2.stockvalueid and (s.is_cancelled='F' or s.is_cancelled is null)
  and l.locdetailsid=s.locid1 and (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
      ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      AND lower(pud.usercreid) = lower(?)
    )
  )
  AND pm.projectmastid=? AND l.locdetailsid=? AND im.itemmasterid=?
  ORDER BY pm.projid,l.locid,im.itemid,s.docdate,s.doctime
 -- limit ? offset ?
`,

    select_store_management_detail_list_search: `
  select s.stockvalueid as id,pm.projid,l.locid,im.itemid,s.docdate as docdate,s.doctime,
  s.qty as quantity,s2.rate as rate,s.stockvalue as stockvalue,s.stocktype as stocktype,
  CASE
    WHEN s.stocktype = 'RECON'  THEN 'Physical Stock Re-Conciliation'
    WHEN s.stocktype = 'DFC'    THEN 'Daily Fuel Consumption'
    WHEN s.stocktype = 'PTPURCH' THEN 'Petty Bill Entry'
    WHEN s.stocktype = 'IBISS'  THEN 'Inter Project Issue'
    WHEN s.stocktype = 'PCONS'  THEN 'Production Entry'
    WHEN s.stocktype = 'OPSTK'  THEN 'Opening Stock'
    WHEN s.stocktype = 'CMRSTK' THEN 'Customer Material Stock'
    WHEN s.stocktype = 'DMSO'   THEN 'Daily Measurement Outturn - Other Material'
    WHEN s.stocktype = 'RECTI'  THEN 'Stock Rectification'
    WHEN s.stocktype = 'PRODU'  THEN 'Production Entry'
    WHEN s.stocktype = 'APURCH' THEN 'Agency Bill'
    WHEN s.stocktype = 'DMR'    THEN 'Direct Material Receipt'
    WHEN s.stocktype = 'DMS'    THEN 'Daily Measurement Outturn'
    WHEN s.stocktype = 'IBREC'  THEN 'Inter Project Receipt'
    WHEN s.stocktype = 'PURCH'  THEN 'Goods Received Note (GRN)'
    WHEN s.stocktype = 'DPURCH' THEN 'Direct Purchase'
    WHEN s.stocktype = 'TRNSF'  THEN 'Stock Transfer'
    ELSE ''
    END AS stocktype,s.plusorminus,s2.narration as narration,
  s2.docid as docid,s.created_by as createdby,s.created_on as createdon
  from stockvalue s,projectmast pm LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?),
  itemmaster im,stockvalue2 s2,locdetails l
  where s.projid=pm.projectmastid and im.itemmasterid=s.itemid
  and s.stockvalueid=s2.stockvalueid and (s.is_cancelled='F' or s.is_cancelled is null)
  and l.locdetailsid=s.locid1 and (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
      ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      AND lower(pud.usercreid) = lower(?)
    )
  )
  AND pm.projectmastid=? AND l.locdetailsid=? AND im.itemmasterid=?
  AND (
    lower(s2.docid) LIKE lower(?)
    OR lower(s2.narration) LIKE lower(?)
    OR lower(s.stocktype) LIKE lower(?)
  )
  ORDER BY pm.projid,l.locid,im.itemid,s.docdate,s.doctime
  -- limit ? offset ?
`,

    select_rental_projid_filter: `
  SELECT DISTINCT pm.projectmastid as projectmastid,pm.projid as projid
  FROM projectmast pm LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?)
  WHERE (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
      ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      AND lower(pud.usercreid) = lower(?)
    )
  )
  and pm.acccenter=1704681445524 and pm.workstatus=1669617783395
  ORDER BY pm.projid ASC
`,

    //     select_rental_items_work_type: `
    // SELECT COUNT(DISTINCT b.serpobasicid) worktypecount, pm.projid, b.wotype
    // FROM serpobasic b
    // JOIN projectmast pm ON pm.projectmastid = b.projid
    // JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid AND LOWER(pd.usercreid) = LOWER(?)
    // WHERE b.amendment = 0
    // AND b.is_cancelled = 'F'
    // AND pm.projid = ?
    // AND b.transid = 'service_po'
    // AND pm.workstatus = 1669617783395
    // AND pm.acccenter = 1704681445524
    // and b.approvalstatus='APPROVED'
    // AND (
    // ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    // OR (
    // ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    // AND LOWER(pd.usercreid) = LOWER(?)
    // )
    // )
    // GROUP BY pm.projid, b.wotype
    // UNION
    // SELECT COUNT(DISTINCT b.serpobasicid) worktypecount, pm.projid, b.wotype
    // FROM serpobasic b
    // JOIN projectmast pm ON pm.projectmastid = b.projid
    // JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid AND LOWER(pd.usercreid) = LOWER(?)
    // WHERE b.amendment = 0
    // AND b.is_cancelled = 'F'
    // AND pm.projid = ?
    // AND b.transid = 'work_order_amendment_entry'
    // AND pm.workstatus = 1669617783395
    // AND pm.acccenter = 1704681445524
    // and b.approvalstatus='APPROVED'
    // AND (
    // ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    // OR (
    // ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    // AND LOWER(pd.usercreid) = LOWER(?)
    // )
    // )
    // GROUP BY pm.projid, b.wotype
    // `,



    select_rental_items_work_type: `
SELECT COUNT(DISTINCT d.serpodetailsid) worktypecount, pm.projid, b.wotype
FROM serpobasic b
join serpodetails d on b.serpobasicid=d.serpobasicid
JOIN projectmast pm ON pm.projectmastid = b.projid
LEFT JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid AND LOWER(pd.usercreid) = LOWER(?)
WHERE b.amendment = 0
AND b.is_cancelled = 'F'
AND pm.PROJECTMASTID = ?
AND b.transid = 'service_po'
AND pm.workstatus = 1669617783395
AND pm.acccenter = 1704681445524
and b.approvalstatus='APPROVED'
AND (
? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
OR (
 ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
AND LOWER(pd.usercreid) = LOWER(?)
)
)
GROUP BY pm.projid, b.wotype
UNION
SELECT COUNT(DISTINCT d.serpodetailsid) worktypecount, pm.projid, b.wotype
FROM serpobasic b
join serpodetails d on b.serpobasicid=d.serpobasicid
JOIN projectmast pm ON pm.projectmastid = b.projid
LEFT JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid AND LOWER(pd.usercreid) = LOWER(?)
WHERE b.amendment = 0
AND b.is_cancelled = 'F'
AND pm.PROJECTMASTID = ?
AND b.transid = 'work_order_amendment_entry'
AND pm.workstatus = 1669617783395
AND pm.acccenter = 1704681445524
and b.approvalstatus='APPROVED'
AND (
? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
OR (
? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
AND LOWER(pd.usercreid) = LOWER(?)
)
)
GROUP BY pm.projid, b.wotype
`,


    select_rental_idle_itemcount: `
    SELECT 
  pm.projid as projectid,
  COUNT(DISTINCT i.itemid) AS itemcount
FROM stockvalue s
JOIN itemmaster i 
  ON s.itemid = i.itemmasterid
LEFT JOIN igsdetail ig 
  ON ig.igsdetailid = i.subgroup2
JOIN locdetails l 
  ON l.locdetailsid = s.locid1
JOIN branchmast b 
  ON b.branchmastid = l.branchid
JOIN partymast p 
  ON p.partymastid = s.locid
JOIN projectmast pm 
  ON pm.projectmastid = l.projid
LEFT JOIN prjuserdetail pud 
  ON pud.projectmastid = pm.projectmastid 
 AND LOWER(pud.usercreid) = LOWER(?)
JOIN associatemast a 
  ON a.associatemastid = pm.associator
JOIN companymast c 
  ON b.companyid = c.companymastid
WHERE l.locid LIKE '%IDLE%'
  AND (p.partycat = 'CUSTOMER' OR p.partycat = 'BRANCH' OR p.partycat = 'SUPPLIER')
  AND (s.is_cancelled = 'F' OR s.is_cancelled IS NULL)
  AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pud.usercreid) = LOWER(?)
        )
      )
  AND pm.PROJECTMASTID = ?
GROUP BY pm.projid
HAVING SUM(CASE WHEN s.plusorminus = 'p' THEN qty ELSE -qty END) > 0
`,


    select_rental_idle_item: `
SELECT 
  ROW_NUMBER() OVER (ORDER BY p.partyid, c.contractor, a.associatename, i.itemid) AS id,
  i.itemid AS itemid,
  p.partyid AS partyid,
  pm.sitecode AS sitecode,
  l.locid AS locid1,
  SUM(CASE WHEN s.plusorminus = 'p' THEN qty ELSE -qty END) AS clqty,
  pm.projid AS projid
FROM stockvalue s
JOIN itemmaster i 
  ON s.itemid = i.itemmasterid
LEFT JOIN igsdetail ig 
  ON ig.igsdetailid = i.subgroup2
JOIN locdetails l 
  ON l.locdetailsid = s.locid1
JOIN branchmast b 
  ON b.branchmastid = l.branchid
JOIN partymast p 
  ON p.partymastid = s.locid
JOIN projectmast pm 
  ON pm.projectmastid = l.projid
LEFT JOIN prjuserdetail pud 
  ON pud.projectmastid = pm.projectmastid 
 AND LOWER(pud.usercreid) = LOWER(?)
JOIN associatemast a 
  ON a.associatemastid = pm.associator
JOIN companymast c 
  ON b.companyid = c.companymastid
WHERE l.locid LIKE '%IDLE%'
  AND (p.partycat = 'CUSTOMER' OR p.partycat = 'BRANCH' OR p.partycat = 'SUPPLIER')
  AND (s.is_cancelled = 'F' OR s.is_cancelled IS NULL)
  AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pud.usercreid) = LOWER(?)
        )
      )
  AND pm.PROJECTMASTID = ?
GROUP BY 
  b.branchid, p.partyid, l.locid, i.itemid, i.itemdesc,
  pm.projid, pm.sitecode, c.contractor, a.associatename,
  p.mobile, ig.subgroup2
HAVING SUM(CASE WHEN s.plusorminus = 'p' THEN qty ELSE -qty END) > 0
ORDER BY p.partyid, c.contractor, a.associatename, i.itemid
`,


    select_rental_items_list: `
 select b.serpobasicid as serpobasicid,b.docid as docid,pm.projid as projid,p.partyid as supplier,e.empname preby,i.activityid as activityid,u.unitid as unitid,d.serdesc servicedesc,d.discamount as discamount,
 serassvalue as serassvalue,d.rate as rate,d.qty as qty,d.amount as amount,
  d.totalamount as totalamount,d.ssgstamt as ssgstamt,d.scgstamt as scgstamt,d.sigstamt as sigstamt,b.gross as gross,b.net as net,d.taxamt as taxamt,
  d.cessamount as cessamount,d.totper as totper,b.is_cancelled as is_cancelled,b.dconsumption as dconsumption,
  d.wofrom as fromdate,d.woto as todate,pm.sitecode as sitecode,b.wotype as wotype,m.mnameno,
  d.billedamt,(ifnull(d.amount, 0) - ifnull(d.billedamt, 0)) as balamount
from serpobasic b
join serpodetails d on b.serpobasicid = d.serpobasicid
join activitymaster i on i.activitymasterid = d.serviceid
join partymast p on p.partymastid = b.partyid
left join empmast e on e.empmastid = b.empname
join projectmast pm on pm.projectmastid = b.projid
left join prjuserdetail pd on pm.projectmastid = pd.projectmastid  and upper(pd.usercreid) = upper(?)
join branchmast bm on bm.branchmastid = pm.branchid
left join (
    select machineinfobasicid, mnameno from machineinfobasic
    union
    select vehiclebasicid, vehicleno from vehiclebasic
) m on m.machineinfobasicid = b.machineid
join unitmast u on d.unit = u.unitmastid
where b.amendment = 0
  and b.is_cancelled = 'F'
  and pm.projectmastid = ?
  and b.wotype = ?
  and b.transid = 'service_po'
AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pd.usercreid) = LOWER(?)
        )
      )
  union 
  select b.serpobasicid,b.docid,pm.projid,p.partyid supplier,e.empname preby,i.activityid,u.unitid,d.serdesc servicedesc,d.discamount,serassvalue,d.rate,d.qty,d.amount,
  d.totalamount,d.ssgstamt,d.scgstamt,d.sigstamt,b.gross,b.net,d.taxamt,d.cessamount,d.totper,b.is_cancelled,b.dconsumption,d.wofrom,d.woto,pm.sitecode,b.wotype,m.mnameno,
  d.billedamt,(ifnull(d.amount, 0) - ifnull(d.billedamt, 0)) as balamount
from serpobasic b
join serpodetails d on b.serpobasicid = d.serpobasicid
join activitymaster i on i.activitymasterid = d.serviceid
join partymast p on p.partymastid = b.partyid
left join empmast e on e.empmastid = b.empname
join projectmast pm on pm.projectmastid = b.projid
left join prjuserdetail pd on pm.projectmastid = pd.projectmastid  and upper(pd.usercreid) = upper(?)
join branchmast bm on bm.branchmastid = pm.branchid
left join (
    select machineinfobasicid, mnameno from machineinfobasic
    union
    select vehiclebasicid, vehicleno from vehiclebasic
) m on m.machineinfobasicid = b.machineid
join unitmast u on d.unit = u.unitmastid
where b.amendment = 0
  and b.is_cancelled = 'F'
  and pm.projectmastid = ?
  and b.transid = 'work_order_amendment_entry'
  and b.wotype = ?
AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pd.usercreid) = LOWER(?)
        )
      )
  limit ? offset ?
`,




    //     select_rental_items_list: `
    //  select ROW_NUMBER() OVER() as id,i.itemid as itemid,p.partyid as partyid,pm.sitecode as sitecode,c.contractor as contractor,
    //   a.associatename as associatename,l.locid as locid1,
    //   sum(case when s.plusorminus='p' then qty else 0 end) recqty,sum(case when s.plusorminus='p' then stockvalue else 0 end) recval,
    //   sum(case when s.plusorminus='m' then qty else 0 end) issqty,sum(case when s.plusorminus='m' then stockvalue else 0 end) issval,
    //   sum(case when s.plusorminus='p' then qty else -qty end) clqty,sum(case when s.plusorminus='p' then stockvalue else -stockvalue end) clval,
    //   pm.projid as projid,p.mobile as mobile ,ig.subgroup2 as rentaltype 
    //   from stockvalue s,itemmaster i left join igsdetail ig on ig.igsdetailid=i.subgroup2,
    //   locdetails l,branchmast b,partymast p,projectmast pm
    //   left join prjuserdetail pud on pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?),
    //   associatemast a,companymast c
    //   where s.itemid = i.itemmasterid
    //   and l.locdetailsid = s.locid1
    //   and (p.partycat = 'CUSTOMER' or p.partycat = 'BRANCH' or p.partycat = 'SUPPLIER')
    //   and b.companyid=c.companymastid
    //   and a.associatemastid=pm.associator
    //   and pm.projectmastid=l.projid
    //   and (s.is_cancelled='F' or s.is_cancelled is null)
    //   and p.partymastid = s.locid
    //   and b.branchmastid = l.branchid
    //   and (
    //       ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       or (
    //         ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         and lower(pud.usercreid) = lower(?)
    //       )
    //     )
    //   and pm.projectmastid=?
    //   group by b.branchid,p.partyid,l.locid,i.itemid,i.itemdesc,pm.projid,pm.sitecode,c.contractor,
    //   a.associatename,p.mobile,ig.subgroup2
    // --  having sum(case when s.plusorminus='p' then qty else -qty end)>0
    //   order by p.partyid,c.contractor,a.associatename,i.itemid
    //   limit ? offset ?
    //  `,

    //   select_inventory_pending_grns: `
    // SELECT pobasicid,projid,pono,podate,supplier,COUNT(item) AS totnomitem
    // FROM (
    //   SELECT b.pobasicid,p.projid,b.docid AS pono,b.docdate AS podate,pm.partyid AS supplier,i.itemid AS item
    //   FROM pobasic b
    //   JOIN podetail d      ON b.pobasicid = d.pobasicid
    //   JOIN projectmast p   ON p.projectmastid = b.projid
    //   JOIN workstatus w    ON p.workstatus = w.workstatusid
    //   LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid
    //     AND lower(pu.usercreid) = lower(?)
    //   JOIN partymast pm    ON b.partyid = pm.partymastid
    //   JOIN itemmaster i   ON d.itemid = i.itemmasterid
    //   WHERE b.transid = 'purchase_order_entry_txview'
    //     AND w.pworkstatusid = 'OG'
    //     AND d.schedules = 'NO'
    //     AND (b.appstatus = 'APPROVED' OR upper(b.approvalstatus) = 'APPROVED')
    //     AND d.amount > 0
    //     AND b.amendment = 0
    //     AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    //     AND d.qty > (d.grnqty + d.shclqty)
    //     AND p.projectmastid = ?
    //     AND (
    //       ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       OR (
    //         ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         AND lower(pu.usercreid) = lower(?)
    //       )
    //     )

    //   UNION

    //   SELECT
    //     b.pobasicid, p.projid,b.docid,b.docdate,pm.partyid,i.itemid
    //   FROM pobasic b
    //   JOIN poschedule d    ON b.pobasicid = d.pobasicid
    //   JOIN projectmast p  ON p.projectmastid = b.projid
    //   JOIN workstatus w   ON p.workstatus = w.workstatusid
    //   LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid
    //     AND lower(pu.usercreid) = lower(?)
    //   JOIN partymast pm   ON b.partyid = pm.partymastid
    //   JOIN itemmaster i  ON d.sitemid = i.itemmasterid
    //   WHERE b.transid = 'purchase_order_entry_txview'
    //     AND w.pworkstatusid = 'OG'
    //     AND b.amendment = 0
    //     AND (b.appstatus = 'APPROVED' OR upper(b.approvalstatus) = 'APPROVED')
    //     AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    //     AND d.sqty > (d.sgrnqty + d.sshclqty)
    //     AND p.projectmastid = ?
    //     AND (
    //       ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       OR (
    //         ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         AND lower(pu.usercreid) = lower(?)
    //       )
    //     )

    //   UNION
    //   SELECT
    //     b.pobasicid, p.projid,b.docid,b.docdate,pm.partyid,i.itemid FROM pobasic b
    //   JOIN podetail d     ON b.pobasicid = d.pobasicid
    //   JOIN projectmast p ON p.projectmastid = b.projid
    //   JOIN workstatus w  ON p.workstatus = w.workstatusid
    //   LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid
    //     AND lower(pu.usercreid) = lower(?)
    //   JOIN partymast pm  ON b.partyid = pm.partymastid
    //   JOIN itemmaster i ON d.itemid = i.itemmasterid
    //   WHERE b.transid = 'purchase_order_amendment_entry'
    //     AND w.pworkstatusid = 'OG'
    //     AND d.schedules = 'NO'
    //     AND (b.appstatus = 'APPROVED' OR upper(b.approvalstatus) = 'APPROVED')
    //     AND d.amount > 0
    //     AND b.amendment = 0
    //     AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    //     AND d.qty > (d.grnqty + d.shclqty)
    //     AND p.projectmastid = ?
    //     AND (
    //       ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       OR (
    //         ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         AND lower(pu.usercreid) = lower(?)
    //       )
    //     )

    //   UNION
    //   SELECT
    //     b.pobasicid, p.projid,b.docid,b.docdate,pm.partyid,i.itemid
    //   FROM pobasic b
    //   JOIN poschedule d   ON b.pobasicid = d.pobasicid
    //   JOIN projectmast p ON p.projectmastid = b.projid
    //   JOIN workstatus w  ON p.workstatus = w.workstatusid
    //   LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid
    //     AND lower(pu.usercreid) = lower(?)
    //   JOIN partymast pm  ON b.partyid = pm.partymastid
    //   JOIN itemmaster i ON d.sitemid = i.itemmasterid
    //   WHERE b.transid = 'purchase_order_amendment_entry'
    //     AND w.pworkstatusid = 'OG'
    //     AND b.amendment = 0
    //     AND (b.appstatus = 'APPROVED' OR upper(b.approvalstatus) = 'APPROVED')
    //     AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    //     AND d.sqty > (d.sgrnqty + d.sshclqty)
    //     AND p.projectmastid = ?
    //     AND (
    //       ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       OR (
    //         ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         AND lower(pu.usercreid) = lower(?)
    //       )
    //     )
    // )
    // GROUP BY  pobasicid,projid,pono,podate,supplier

    // `,




    //   select_inventory_pending_grns: `
    // SELECT pobasicid,projid,pono,podate,supplier,COUNT(item) AS totnomitem,createdby,created_on
    // FROM (
    //   SELECT b.pobasicid,p.projid,b.docid AS pono,b.docdate AS podate,pm.partyid AS supplier,i.itemid AS item,e.firstname createdby,b.created_on
    //   FROM pobasic b
    //   JOIN podetail d      ON b.pobasicid = d.pobasicid
    //   JOIN projectmast p   ON p.projectmastid = b.projid
    //   JOIN workstatus w    ON p.workstatus = w.workstatusid
    //   LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid
    //     AND lower(pu.usercreid) = lower(?)
    //   JOIN partymast pm    ON b.partyid = pm.partymastid
    //   JOIN itemmaster i   ON d.itemid = i.itemmasterid
    //   left join euser e on e.username =b.created_by 
    //   WHERE b.transid = 'purchase_order_entry_txview'
    //     AND w.pworkstatusid = 'OG'
    //     AND d.schedules = 'NO'
    //     AND (b.appstatus = 'APPROVED' OR upper(b.approvalstatus) = 'APPROVED')
    //     AND d.amount > 0
    //     AND b.amendment = 0
    //     AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    //     AND d.qty > (d.grnqty + d.shclqty)
    //     AND p.projectmastid = ?
    //     AND (
    //       ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       OR (
    //          ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         AND lower(pu.usercreid) = lower(?)
    //       )
    //     )
    //    UNION
    //   SELECT
    //     b.pobasicid, p.projid,b.docid,b.docdate,pm.partyid,i.itemid,e.firstname,b.created_on 
    //   FROM pobasic b
    //   JOIN poschedule d    ON b.pobasicid = d.pobasicid
    //   JOIN projectmast p  ON p.projectmastid = b.projid
    //   JOIN workstatus w   ON p.workstatus = w.workstatusid
    //   LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid
    //     AND lower(pu.usercreid) = lower(?)
    //   JOIN partymast pm   ON b.partyid = pm.partymastid
    //   JOIN itemmaster i  ON d.sitemid = i.itemmasterid
    //   left join euser e on e.username =b.created_by 
    //   WHERE b.transid = 'purchase_order_entry_txview'
    //     AND w.pworkstatusid = 'OG'
    //     AND b.amendment = 0
    //     AND (b.appstatus = 'APPROVED' OR upper(b.approvalstatus) = 'APPROVED')
    //     AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    //     AND d.sqty > (d.sgrnqty + d.sshclqty)
    //     AND p.projectmastid = ?
    //     AND (
    //        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       OR (
    //         ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         AND lower(pu.usercreid) = lower(?)
    //       )
    //     )

    //   UNION
    //   SELECT
    //     b.pobasicid, p.projid,b.docid,b.docdate,pm.partyid,i.itemid,e.firstname,b.created_on 
    //     FROM pobasic b
    //   JOIN podetail d     ON b.pobasicid = d.pobasicid
    //   JOIN projectmast p ON p.projectmastid = b.projid
    //   JOIN workstatus w  ON p.workstatus = w.workstatusid
    //   LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid
    //     AND lower(pu.usercreid) = lower(?)
    //   JOIN partymast pm  ON b.partyid = pm.partymastid
    //   JOIN itemmaster i ON d.itemid = i.itemmasterid
    //   left join euser e on e.username =b.created_by 
    //   WHERE b.transid = 'purchase_order_amendment_entry'
    //     AND w.pworkstatusid = 'OG'
    //     AND d.schedules = 'NO'
    //     AND (b.appstatus = 'APPROVED' OR upper(b.approvalstatus) = 'APPROVED')
    //     AND d.amount > 0
    //     AND b.amendment = 0
    //     AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    //     AND d.qty > (d.grnqty + d.shclqty)
    //     AND p.projectmastid = ?
    //     AND (
    //       ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       OR (
    //          ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         AND lower(pu.usercreid) = lower(?)
    //       )
    //     )

    //   UNION
    //   SELECT
    //     b.pobasicid, p.projid,b.docid,b.docdate,pm.partyid,i.itemid,e.firstname,b.created_on   
    //   FROM pobasic b
    //   JOIN poschedule d   ON b.pobasicid = d.pobasicid
    //   JOIN projectmast p ON p.projectmastid = b.projid
    //   JOIN workstatus w  ON p.workstatus = w.workstatusid
    //   LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid
    //     AND lower(pu.usercreid) = lower(?)
    //   JOIN partymast pm  ON b.partyid = pm.partymastid
    //   JOIN itemmaster i ON d.sitemid = i.itemmasterid
    //   left join euser e on e.username =b.created_by 
    //   WHERE b.transid = 'purchase_order_amendment_entry'
    //     AND w.pworkstatusid = 'OG'
    //     AND b.amendment = 0
    //     AND (b.appstatus = 'APPROVED' OR upper(b.approvalstatus) = 'APPROVED')
    //     AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    //     AND d.sqty > (d.sgrnqty + d.sshclqty)
    //     AND p.projectmastid = ? 
    //     AND (
    //        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //       OR (
    //          ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    //         AND lower(pu.usercreid) = lower(?)
    //       )
    //     )
    // )a
    // GROUP BY  pobasicid,projid,pono,podate,supplier,createdby,created_on

    // `,
    select_inventory_pending_grns: `
        SELECT 
            pobasicid,
            poduedate,
            projid,
            pono,
            podate,
            supplier,
            COUNT(item) AS totnomitem,
            createdby,
            created_on,
            vendormobile
        FROM (
            SELECT 
                b.pobasicid,
                b.poduedate,
                p.projid,
                b.docid AS pono,
                b.docdate AS podate,
                pm.partyid AS supplier,
                i.itemid AS item,
                e.firstname AS createdby,
                b.created_on,
                pm.mobile as vendormobile        
            FROM pobasic b
            JOIN podetail d ON b.pobasicid = d.pobasicid
            JOIN projectmast p ON p.projectmastid = b.projid
            JOIN workstatus w ON p.workstatus = w.workstatusid
            LEFT JOIN prjuserdetail pu 
                ON pu.projectmastid = p.projectmastid
                AND LOWER(pu.usercreid) = LOWER(?)
            JOIN partymast pm ON b.partyid = pm.partymastid
            JOIN itemmaster i ON d.itemid = i.itemmasterid
            LEFT JOIN euser e ON e.username = b.created_by
            WHERE 
                b.transid IN ('purchase_order_entry_txview','purchase_order_amendment_entry')
                AND w.pworkstatusid = 'OG'
                AND p.workstatus = 1669617783395
                AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
                AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
                AND d.QTY-(d.grnqty + d.shclqty)>0 
                AND CAST(b.amendment AS INTEGER) = 0
                AND p.projectmastid = ?
                AND (? IS NULL OR d.itemid = ?)
                AND (
                    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                        AND LOWER(pu.usercreid) = LOWER(?)
                    )
                )
        ) a
        GROUP BY pobasicid, projid, pono, podate, supplier, createdby, created_on, vendormobile, poduedate
        ORDER BY poduedate DESC
    `,





    select_inventory_po_arrived_tdy: `
        select po.pobasicid,p.projid, po.docid pono,po.docdate podate,pm.partyid supplier,i.itemid item,D.QTY,D.RATE,d.AMOUNT,
        (d.grnqty + d.shclqty) grnqty,D.QTY-(d.grnqty + d.shclqty) pendingqty,pm.mobile as ownermobile
        FROM pobasic po
        JOIN podetail d     ON po.pobasicid = d.pobasicid
        JOIN projectmast p  ON p.projectmastid = po.projid
        JOIN workstatus w   ON p.workstatus = w.workstatusid
        LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
        JOIN partymast pm on po.partyid=pm.partymastid
        JOIN itemmaster i on D.ITEMID=I.ITEMMASTERID
        WHERE w.pworkstatusid = 'OG'
        AND (po.is_cancelled = 'F' OR po.is_cancelled IS NULL)
        AND DATE(po.poduedate) = DATE('now','localtime')
        AND p.projectmastid = ?
            AND (
                            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            OR (
                                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                AND LOWER(pu.usercreid) = LOWER(?)
                            )
                        )
    `,



    select_invoice_projid_filter: `
SELECT pj.projid,pj.projectmastid,
    COUNT(DISTINCT CASE
        WHEN pb.approvalstatus = 'PENDING'
        THEN pb.docid
    END) AS pending_count
FROM pbillbasic pb
JOIN pbilldetail pd ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj ON pb.projid = pj.projectmastid
JOIN podetail od ON pd.poupdateid = od.podetailid
JOIN prjuserdetail pu ON pu.projectmastid = pj.projectmastid AND LOWER(pu.usercreid) = LOWER(?)
WHERE pb.transid = 'purchase_bill_entry_txview'
  AND pb.is_cancelled = 'F'
  AND pj.acccenter = 1704681445524
    AND pj.workstatus = 1669617783395
  AND (
        ? IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
           ? not in ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pu.usercreid) = LOWER(?)
        )
      )  group by pj.projid,pj.projectmastid having pending_count>0
`,



    select_inventory_invoice_matching: `
SELECT pd.pbilldetailid as id,pj.projid AS PROJID,pb.docid AS invoiceno,pb.docdate AS invoicedate,pd.pono AS poNumber, 
pd.grnno AS grnNumber,pm.partyid AS supplier,im.itemid AS ITEMID,um.unitid AS UNITID,pd.grnqty AS GRNQTY,pd.qty AS billqty,
pd.rate AS billrate,(pd.qty * pd.rate) AS billamount,od.qty AS poqty,od.rate AS porate,(od.qty * od.rate) AS poamount,
pb.pbillbasicid as pbillbasicid,

   CASE
        WHEN IFNULL(CAST(pd.grnqty AS REAL), 0) = IFNULL(CAST(pd.qty AS REAL), 0)
          AND IFNULL(CAST(od.rate AS REAL), 0) = IFNULL(CAST(pd.rate AS REAL), 0)
        THEN 'matched'
        WHEN pd.grndetailid IS NULL OR pd.grndetailid = '' THEN 'pending'
        ELSE 'mismatch'
    END AS status
FROM pbillbasic pb
JOIN pbilldetail pd
    ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj
    ON pb.projid = pj.projectmastid
JOIN partymast pm
    ON pb.partyid = pm.partymastid
JOIN podetail od
    ON pd.poupdateid = od.podetailid
JOIN pobasic po
    ON po.pobasicid = od.pobasicid
JOIN itemmaster im
    ON pd.itemid = im.itemmasterid
LEFT JOIN unitmast um
    ON pd.pounit = um.unitmastid
JOIN prjuserdetail pu
    ON pu.projectmastid = pj.projectmastid
and lower(pu.usercreid) = lower(?)
WHERE pb.transid = 'purchase_bill_entry_txview'
  AND pb.is_cancelled = 'F'
  AND pj.projectmastid = ?
   AND (
      IFNULL(CAST(pd.grnqty AS REAL), 0) = IFNULL(CAST(pd.qty AS REAL), 0)
      AND IFNULL(CAST(od.rate AS REAL), 0) = IFNULL(CAST(pd.rate AS REAL), 0)
)
   AND (
                    ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        AND LOWER(pu.usercreid) = LOWER(?)
                    )
                )

ORDER BY pb.docid
LIMIT ? OFFSET ?
`,



    select_inventory_invoice_matching_mismatch: `
SELECT pd.pbilldetailid as id,pj.projid AS PROJID,pb.docid AS invoiceno,pb.docdate AS invoicedate,pd.pono AS poNumber, 
pd.grnno AS grnNumber,pm.partyid AS supplier,im.itemid AS ITEMID,um.unitid AS UNITID,pd.grnqty AS GRNQTY,pd.qty AS billqty,
pd.rate AS billrate,(pd.qty * pd.rate) AS billamount,od.qty AS poqty,od.rate AS porate,(od.qty * od.rate) AS poamount,
pb.pbillbasicid as pbillbasicid,

   CASE
        WHEN IFNULL(CAST(pd.grnqty AS REAL), 0) = IFNULL(CAST(pd.qty AS REAL), 0)
          AND IFNULL(CAST(od.rate AS REAL), 0) = IFNULL(CAST(pd.rate AS REAL), 0)
        THEN 'matched'
        WHEN pd.grndetailid IS NULL OR pd.grndetailid = '' THEN 'pending'
        ELSE 'mismatch'
    END AS status
FROM pbillbasic pb
JOIN pbilldetail pd
    ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj
    ON pb.projid = pj.projectmastid
JOIN partymast pm
    ON pb.partyid = pm.partymastid
JOIN podetail od
    ON pd.poupdateid = od.podetailid
JOIN pobasic po
    ON po.pobasicid = od.pobasicid
JOIN itemmaster im
    ON pd.itemid = im.itemmasterid
LEFT JOIN unitmast um
    ON pd.pounit = um.unitmastid
JOIN prjuserdetail pu
    ON pu.projectmastid = pj.projectmastid
and lower(pu.usercreid) = lower(?)
WHERE pb.transid = 'purchase_bill_entry_txview'
  AND pb.is_cancelled = 'F'
  AND pj.projectmastid = ?
   AND (
        IFNULL(CAST(pd.grnqty AS REAL), 0) <> IFNULL(CAST(pd.qty AS REAL), 0)
      OR IFNULL(CAST(od.rate AS REAL), 0) <> IFNULL(CAST(pd.rate AS REAL), 0)
)
   AND (
                    ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        AND LOWER(pu.usercreid) = LOWER(?)
                    )
                )

ORDER BY pb.docid
LIMIT ? OFFSET ?
`,

    select_inventory_invoice_matching_pending: `
SELECT pd.pbilldetailid as id,pj.projid AS PROJID,pb.docid AS invoiceno,pb.docdate AS invoicedate,pd.pono AS poNumber, 
pd.grnno AS grnNumber,pm.partyid AS supplier,im.itemid AS ITEMID,um.unitid AS UNITID,pd.grnqty AS GRNQTY,pd.qty AS billqty,
pd.rate AS billrate,(pd.qty * pd.rate) AS billamount,od.qty AS poqty,od.rate AS porate,(od.qty * od.rate) AS poamount,
pb.pbillbasicid as pbillbasicid,
'pending' AS status
FROM pbillbasic pb
JOIN pbilldetail pd
    ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj
    ON pb.projid = pj.projectmastid
JOIN partymast pm
    ON pb.partyid = pm.partymastid
JOIN podetail od
    ON pd.poupdateid = od.podetailid
JOIN pobasic po
    ON po.pobasicid = od.pobasicid
JOIN itemmaster im
    ON pd.itemid = im.itemmasterid
LEFT JOIN unitmast um
    ON pd.pounit = um.unitmastid
JOIN prjuserdetail pu
    ON pu.projectmastid = pj.projectmastid
and lower(pu.usercreid) = lower(?)
WHERE pb.transid = 'purchase_bill_entry_txview'
  AND pb.is_cancelled = 'F'
  AND pj.projectmastid = ?
    AND pb.APPROVALSTATUS = 'PENDING'
   AND (
                    ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        AND LOWER(pu.usercreid) = LOWER(?)
                    )
                )

ORDER BY pb.docid
LIMIT ? OFFSET ?
`,

    select_inventory_invoice_matching_search: `
SELECT pd.pbilldetailid as id,pj.projid AS PROJID,pb.docid AS invoiceno,pb.docdate AS invoicedate,pd.pono AS poNumber, 
pd.grnno AS grnNumber,pm.partyid AS supplier,im.itemid AS ITEMID,um.unitid AS UNITID,pd.grnqty AS GRNQTY,pd.qty AS billqty,
pd.rate AS billrate,(pd.qty * pd.rate) AS billamount,od.qty AS poqty,od.rate AS porate,(od.qty * od.rate) AS poamount,
pb.pbillbasicid as pbillbasicid,

  CASE
    WHEN CAST(pd.grnqty AS REAL) = CAST(pd.qty AS REAL)
     AND CAST(od.rate AS REAL) = CAST(pd.rate AS REAL)
    THEN 'matched'
    ELSE 'mismatch'
END AS status
FROM pbillbasic pb
JOIN pbilldetail pd
    ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj
    ON pb.projid = pj.projectmastid
JOIN partymast pm
    ON pb.partyid = pm.partymastid
JOIN podetail od
    ON pd.poupdateid = od.podetailid
JOIN pobasic po
    ON po.pobasicid = od.pobasicid
JOIN itemmaster im
    ON pd.itemid = im.itemmasterid
LEFT JOIN unitmast um
    ON pd.pounit = um.unitmastid
JOIN prjuserdetail pu
    ON pu.projectmastid = pj.projectmastid
and lower(pu.usercreid) = lower(?)
WHERE pb.transid = 'purchase_bill_entry_txview'
  AND pb.is_cancelled = 'F'
  AND pj.projectmastid = ?
  AND (pb.docid LIKE '%' || ? || '%' OR pd.pono LIKE '%' || ? || '%')
   AND (
                    ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        AND LOWER(pu.usercreid) = LOWER(?)
                    )
                )

ORDER BY pb.docid
LIMIT ? OFFSET ?
`,


    select_inventory_invoice_matching_by_invoiceno: `
SELECT pd.pbilldetailid as id,pj.projid AS PROJID,pb.docid AS invoiceno,pb.docdate AS invoicedate,pd.pono AS poNumber, 
pd.grnno AS grnNumber,pm.partyid AS supplier,im.itemid AS ITEMID,um.unitid AS UNITID,pd.grnqty AS GRNQTY,pd.qty AS billqty,
pd.rate AS billrate,(pd.qty * pd.rate) AS billamount,od.qty AS poqty,od.rate AS porate,(od.qty * od.rate) AS poamount,
pd.pbillbasicid as pbillbasicid,
  CASE
    WHEN CAST(pd.grnqty AS REAL) = CAST(pd.qty AS REAL)
     AND CAST(od.rate AS REAL) = CAST(pd.rate AS REAL)
    THEN 'matched'
    ELSE 'mismatch'
  END AS status
FROM pbillbasic pb
JOIN pbilldetail pd
    ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj
    ON pb.projid = pj.projectmastid
JOIN partymast pm
    ON pb.partyid = pm.partymastid
JOIN podetail od
    ON pd.poupdateid = od.podetailid
JOIN pobasic po
    ON po.pobasicid = od.pobasicid
JOIN itemmaster im
    ON pd.itemid = im.itemmasterid
LEFT JOIN unitmast um
    ON pd.pounit = um.unitmastid
JOIN prjuserdetail pu
    ON pu.projectmastid = pj.projectmastid
and lower(pu.usercreid) = lower(?)
WHERE pb.transid = 'purchase_bill_entry_txview'
  AND pb.is_cancelled = 'F'
  AND pd.pbillbasicid = ?
    AND (
                    ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        AND LOWER(pu.usercreid) = LOWER(?)
                    )
                )
 
ORDER BY pd.pbilldetailid
`,


    select_inventory_invoice_match_related_documents: `
   select distinct pj.projid,pb.docid invoiceno,po.docupload1 podoc,po.docupload1filename podocname,gc.objectid grndoc,gc.filename grndocname,gc.docdesc 
,pb.docupload1 billdoc,pb.docupload1filename
 from pbillbasic pb
 join pbilldetail pd on pb.pbillbasicid=pd.pbillbasicid
 join projectmast pj on pb.projid=pj.projectmastid
 join podetail od on pd.poupdateid=od.podetailid
 join pobasic po on po.pobasicid=od.pobasicid
 join grndetail gd on pd.grndetailid=gd.grndetailid
 join grnbasic gb on gd.grnbasicid=gb.grnbasicid
 join grndocdetail gc on gc.grnbasicid=gb.grnbasicid and (
     upper(gc.docdesc) like '%DC%'
  or upper(gc.docdesc) like '%CHELLAN%'
  or upper(gc.docdesc) like '%INV%'
  or upper(gc.docdesc) like '%BILL%'
)
 join prjuserdetail pu on pu.projectmastid=pj.projectmastid and lower(pu.usercreid) = lower(?)
where pb.transid='purchase_bill_entry_txview'
and pb.is_cancelled='F'
and pb.pbillbasicid=?
order by pb.docid
`,


    select_inventory_vendorlist: `
select partymastid,partyid,partyname
from partymast pm
where pm.activeyn='YES' 
and pm.partycat in('SUPPLIER','TRANSPORTER')
and pm.is_cancelled='F'
union
select 1,'ALL SUPPLIER','ALL SUPPLIER'
order by 1
`,

    select_inventory_sitelist: `
select p.projectmastid,p.projid,p.projectdesc
from projectmast p,prjuserdetail d
where p.projectmastid=d.projectmastid
and upper(d.usercreid)=upper(?)
and p.projectactiveyn='YES'
and p.acccenter=1704681445524
UNION
select 1,'ALL PROJECTS','ALL PROJECTS'
order by 1
`,


    select_inventory_filter_invoice: ` 
select pd.pbilldetailid as id,pj.projid AS PROJID,pb.docid invoiceno,pb.docdate invoicedate,pd.pono AS poNumber,pd.grnno AS grnNumber,pm.partyid AS supplier,
im.itemid AS ITEMID,um.unitid AS UNITID,pd.grnqty AS GRNQTY,pd.qty billqty,pd.rate billrate,(pd.qty*pd.rate) billamount,
od.qty poqty,od.rate porate,(od.qty*od.rate) poamount,
   CASE
        WHEN IFNULL(CAST(pd.grnqty AS REAL), 0) = IFNULL(CAST(pd.qty AS REAL), 0)
          AND IFNULL(CAST(od.rate AS REAL), 0) = IFNULL(CAST(pd.rate AS REAL), 0)
        THEN 'matched'
        WHEN pd.grndetailid IS NULL OR pd.grndetailid = '' THEN 'pending'
        ELSE 'mismatch'
    END AS status
 from pbillbasic pb
 join pbilldetail pd on pb.pbillbasicid=pd.pbillbasicid
 join projectmast pj on pb.projid=pj.projectmastid
 join partymast pm on pb.partyid=pm.partymastid
 join podetail od on pd.poupdateid=od.podetailid
 join pobasic po on po.pobasicid=od.pobasicid
 join itemmaster im on pd.itemid=im.itemmasterid
 left join unitmast um on pd.pounit=um.unitmastid
 join prjuserdetail pu on pu.projectmastid=pj.projectmastid and lower(pu.usercreid) = lower(?)
where pb.transid='purchase_bill_entry_txview'
and pb.is_cancelled='F'
 and (pj.projid=? or 'ALL PROJECTS'=?)
 and (pm.partyid=? or 'ALL SUPPLIER'=?)
  AND   strftime('%d-%m-%Y',substr(pb.docdate, 1, 19))  BETWEEN ? AND ?
  
and (? in ('GMT ROLE','GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                or (
                    ?  not in ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    and lower(pu.usercreid) = lower(?)
                )
            )
order by pb.docid
LIMIT ? OFFSET ?
`,

    select_inventory_invoice_summary_counts: `
SELECT 
    COUNT(DISTINCT CASE 
        WHEN (pd.grndetailid IS NOT NULL AND pd.grndetailid <> '')
        AND IFNULL(CAST(pd.grnqty AS REAL), 0) = IFNULL(CAST(pd.qty AS REAL), 0)
        AND IFNULL(CAST(od.rate AS REAL), 0) = IFNULL(CAST(pd.rate AS REAL), 0)
        THEN pb.docid 
    END) AS match_count,
    COUNT(DISTINCT CASE 
        WHEN (pd.grndetailid IS NOT NULL AND pd.grndetailid <> '')
        AND (IFNULL(CAST(pd.grnqty AS REAL), 0) <> IFNULL(CAST(pd.qty AS REAL), 0)
             OR IFNULL(CAST(od.rate AS REAL), 0) <> IFNULL(CAST(pd.rate AS REAL), 0))
        THEN pb.docid 
    END) AS mismatch_count,
    COUNT(DISTINCT CASE 
        WHEN pb.approvalstatus = 'PENDING'
        THEN pb.docid 
    END) AS pending_count
FROM pbillbasic pb
JOIN pbilldetail pd ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj ON pb.projid = pj.projectmastid
JOIN podetail od ON pd.poupdateid = od.podetailid
JOIN prjuserdetail pu ON pu.projectmastid = pj.projectmastid AND LOWER(pu.usercreid) = LOWER(?)
WHERE pb.transid = 'purchase_bill_entry_txview'
  AND pb.is_cancelled = 'F'
  AND pj.projectmastid = ?
  AND (
        ? IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
           ? not in ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pu.usercreid) = LOWER(?)
        )
      ) 
`,

    select_inventory_invoice_mismatch_cardcount: `
SELECT COUNT(distinct pb.docid) AS mismatch_count
FROM pbillbasic pb
JOIN pbilldetail pd ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj ON pb.projid = pj.projectmastid
JOIN partymast pm ON pb.partyid = pm.partymastid
JOIN podetail od ON pd.poupdateid = od.podetailid
JOIN pobasic po ON po.pobasicid = od.pobasicid
JOIN itemmaster im ON pd.itemid = im.itemmasterid
LEFT JOIN unitmast um ON pd.pounit = um.unitmastid
JOIN prjuserdetail pu
    ON pu.projectmastid = pj.projectmastid
   AND LOWER(pu.usercreid) = LOWER(?)
WHERE pb.transid = 'purchase_bill_entry_txview'
  AND pb.is_cancelled = 'F'
  AND pj.projectmastid =?
  AND (pd.grndetailid IS NOT NULL AND pd.grndetailid <> '')
  AND (
       IFNULL(CAST(pd.grnqty AS REAL), 0) <> IFNULL(CAST(pd.qty AS REAL), 0)
      OR IFNULL(CAST(od.rate AS REAL), 0) <> IFNULL(CAST(pd.rate AS REAL), 0)
      )
  AND (
        ? IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
           ? not in ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pu.usercreid) = LOWER(?)
        )
      ) 
`,


    select_inventory_invoice_match_cardcount: `
SELECT COUNT(distinct pb.docid) AS match_count
FROM pbillbasic pb
JOIN pbilldetail pd ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj ON pb.projid = pj.projectmastid
JOIN partymast pm ON pb.partyid = pm.partymastid
JOIN podetail od ON pd.poupdateid = od.podetailid
LEFT JOIN prjuserdetail pu
    ON pu.projectmastid = pj.projectmastid
   AND LOWER(pu.usercreid) = LOWER(?)
JOIN pobasic po ON po.pobasicid = od.pobasicid
JOIN itemmaster im ON pd.itemid = im.itemmasterid
LEFT JOIN unitmast um ON pd.pounit = um.unitmastid
WHERE pb.transid = 'purchase_bill_entry_txview'
AND pj.projectmastid=?
  AND pb.is_cancelled = 'F'
  AND (pd.grndetailid IS NOT NULL AND pd.grndetailid <> '')
AND (
      IFNULL(CAST(pd.grnqty AS REAL), 0) = IFNULL(CAST(pd.qty AS REAL), 0)
      AND IFNULL(CAST(od.rate AS REAL), 0) = IFNULL(CAST(pd.rate AS REAL), 0)
    )
   AND (
      ? IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
         ? not in ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pu.usercreid) = LOWER(?)
        )
      )
      `,




    select_inventory_invoice_pending_cardcount: `
SELECT COUNT(distinct pb.docid) AS pending_count
FROM pbillbasic pb
JOIN pbilldetail pd ON pb.pbillbasicid = pd.pbillbasicid
JOIN projectmast pj ON pb.projid = pj.projectmastid
JOIN partymast pm ON pb.partyid = pm.partymastid
JOIN podetail od ON pd.poupdateid = od.podetailid
LEFT JOIN prjuserdetail pu
    ON pu.projectmastid = pj.projectmastid
   AND LOWER(pu.usercreid) = LOWER(?)
JOIN pobasic po ON po.pobasicid = od.pobasicid
JOIN itemmaster im ON pd.itemid = im.itemmasterid
LEFT JOIN unitmast um ON pd.pounit = um.unitmastid
WHERE pb.transid = 'purchase_bill_entry_txview'
AND pj.projectmastid=?
  AND pb.is_cancelled = 'F'
  AND pb.approvalstatus='PENDING'
  AND (
       ? IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
         ? not in ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pu.usercreid) = LOWER(?)
        )
      )
`,




    select_inventory_check: `
    SELECT COUNT(*) count
    FROM pobasic po
    -- WHERE DATE(po.poduedate) = DATE('now')
`,


    select_inventory_filter_projects: `
  select g.grnbasicid,p.projid, g.docid grnno, g.docdate grndate, 
      pm.partyid supplier,count(i.itemid) item,sum(gd.amount) amount,g.gross, g.approvalstatus
          from grnappdetail gp
          join grnbasic g   on gp.grnbasicid = g.grnbasicid
          join grndetail gd  on g.grnbasicid = gd.grnbasicid
          join projectmast p  on p.projectmastid = g.projid 
          join workstatus w  on p.workstatus = w.workstatusid
          left join prjuserdetail pu on pu.projectmastid = p.projectmastid and lower(pu.usercreid) = lower(?)
          join partymast pm  on g.partyid = pm.partymastid
          join itemmaster i  on gd.itemid = i.itemmasterid
          where w.pworkstatusid = 'OG'
          and (g.is_cancelled = 'F' or g.is_cancelled is null)
          and (p.projid = ?  OR 'ALL PROJECTS' = ?)        
          and (pm.partyid=? or 'ALL SUPPLIER'=?)
          AND (
          ? IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          OR (
              ? not in ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
              AND LOWER(pu.usercreid) = LOWER(?)
          )
        )
          and date(g.docdate) between ? and ?
  group by g.grnbasicid,p.projid, g.docid , g.docdate ,pm.partyid ,g.gross, g.approvalstatus`,

    select_Direct_Purchase_count: `
        select sum(a.total)total,sum(a.totalamt)amount,sum(a.approved)approved,sum(a.pending)pending
      from (
      select count(distinct pb.docid)approved,0 pending,0 total,0 totalamt 
      from dpbasic pb
      join projectmast     pt on pt.projectmastid = pb.projid
      join branchmast      bm on bm.branchmastid  = pb.branchid
      join companymast     cm on cm.companymastid = bm.companyid and cm.companymastid = pt.contractor
      join associatemast   am on am.associatemastid = pt.associator
      join partymast       pm on pm.partymastid     = pb.partyid
      left join prjuserdetail   pu on pu.projectmastid   = pt.projectmastid and lower(pu.usercreid) = lower(?)
      join workstatus ws on pt.workstatus=ws.workstatusid
      where pb.approvalstatus = 'APPROVED'
      and pb.transid = 'direct_purchase_entry_txview'
      and pb.is_cancelled = 'F'
      and ws.pworkstatusid='OG'      
      and (pt.projid = ? or ? = 'ALL PROJECTS')
      and (pm.partyid = ? or ? = 'ALL SUPPLIER')
      and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower (pu.usercreid) = lower(?)
                        )
                    )
      and date(pb.docdate) between ? and ?
      union all
      select 0 approved,count(distinct pb.docid)pending,0 total,0 totalamt
      from dpbasic pb
      join projectmast     pt on pt.projectmastid = pb.projid
      join branchmast      bm on bm.branchmastid  = pb.branchid
      join companymast     cm on cm.companymastid = bm.companyid and cm.companymastid = pt.contractor
      join associatemast   am on am.associatemastid = pt.associator
      join partymast       pm on pm.partymastid     = pb.partyid
      left join prjuserdetail   pu on pu.projectmastid   = pt.projectmastid and lower(pu.usercreid) = lower(?)
      join workstatus ws on pt.workstatus=ws.workstatusid
      where pb.approvalstatus = 'PENDING'
      and pb.transid = 'direct_purchase_entry_txview'
      and ws.pworkstatusid='OG'
      and pb.is_cancelled = 'F'      
      and (pt.projid = ? or ? = 'ALL PROJECTS')
      and (pm.partyid = ? or ? = 'ALL SUPPLIER')
      and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower (pu.usercreid) = lower(?)
                        )
                    )
      and date(pb.docdate) between ? and ?
      union all
      select 0 approved,0 pending,count(distinct pb.docid)total,sum(pd.totalamount) totalamt 
      from dpbasic pb
      join projectmast     pt on pt.projectmastid = pb.projid
      join branchmast      bm on bm.branchmastid  = pb.branchid
      join companymast     cm on cm.companymastid = bm.companyid and cm.companymastid = pt.contractor
      join associatemast   am on am.associatemastid = pt.associator
      join partymast       pm on pm.partymastid     = pb.partyid
      left join prjuserdetail   pu on pu.projectmastid   = pt.projectmastid and lower(pu.usercreid) = lower(?)
      join workstatus ws on pt.workstatus=ws.workstatusid
      join dpdetail pd on pd.dpbasicid = pb.dpbasicid
      where pb.transid  = 'direct_purchase_entry_txview'
      and pb.is_cancelled = 'F'
      and ws.pworkstatusid='OG'      
      and (pt.projid = ? or ? = 'ALL PROJECTS')
      and (pm.partyid = ? or ? = 'ALL SUPPLIER')
      and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower (pu.usercreid) = lower(?)
                        )
                    )
      and date(pb.docdate) between ? and ? )a
  `,

    select_Direct_purchase_list: `
      select pb.dpbasicid,pt.projid,bm.branchid,pb.docid as billno,pb.docdate as billdate,pb.refno refno,pb.refdt refdt, sum(pd.totalamount) totalamount,pb.created_by,pm.partyid,sum(pd.amount) amount,count(pd.itemid) itemid,pb.approvalstatus,pt.mobileno, e.firstname AS fname
    from dpbasic pb
    join dpdetail pd on pb.dpbasicid = pd.dpbasicid
    join projectmast pt on pt.projectmastid = pb.projid
    left join prjuserdetail pu on pu.projectmastid = pt.projectmastid and upper(pu.usercreid) = upper(?)
    join branchmast bm on bm.branchmastid = pb.branchid
    join companymast cm on cm.companymastid = bm.companyid
    and cm.companymastid = pt.contractor
    join partymast pm on pm.partymastid = pb.partyid
    join associatemast am on am.associatemastid = pt.associator
    join workstatus ws on ws.workstatusid = pt.workstatus
    join euser e on LOWER(e.username) = LOWER(pb.created_by)
    where pb.is_cancelled <> 'T'
    and ws.pworkstatusid = 'OG'
    and pb.transid = 'direct_purchase_entry_txview'    
    and date(pb.docdate) between ? and ?
    and (pt.projid = ? or ? = 'ALL PROJECTS')
    and (pm.partyid = ? or ? = 'ALL SUPPLIER')
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower (pu.usercreid) = lower(?)
                        )
                    )
    group by pb.dpbasicid ,pt.projid,bm.branchid,pb.docid,pb.docdate,pb.refno ,pb.refdt ,pb.created_by,pm.partyid,pb.approvalstatus,pt.mobileno,e.firstname ORDER BY pb.dpbasicid DESC`,

    select_filter_count: ` 
    select sum(totalgrn) as totalgrn,sum(completed) as completed,sum(pending)  pending
    from (
    SELECT COUNT(gp.GRNBASICID) AS totalgrn, 0 AS completed, 0 AS pending
        FROM grnappdetail gp
        JOIN grnbasic g     ON gp.grnbasicid = g.grnbasicid
        JOIN projectmast p  ON p.projectmastid = g.projid
        JOIN workstatus w   ON p.workstatus = w.workstatusid
        JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid
        JOIN partymast pm on g.partyid=pm.partymastid
        WHERE w.pworkstatusid = 'OG'
          AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
          AND (p.projid = ? OR 'ALL PROJECTS' = ?)
          and pu.usercreid=?  
          and (pm.partyid=? or 'ALL SUPPLIER'=?)
          and date(g.docdate) between ? and ?
          union
          SELECT 0 totalgrn, count(distinct gd.grnbasicid) AS complete,0 AS tpo
        FROM grnappdetail gp
        JOIN grnbasic g     ON gp.grnbasicid = g.grnbasicid
        JOIN grndetail gd  on g.grnbasicid=gd.grnbasicid
        JOIN projectmast p  ON p.projectmastid = g.projid
        JOIN workstatus w   ON p.workstatus = w.workstatusid
        JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid
        JOIN partymast pm on g.partyid=pm.partymastid
        WHERE w.pworkstatusid = 'OG'
          AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
          AND (p.projid = ? OR 'ALL PROJECTS' = ?)
          and pu.usercreid=?  
          and (pm.partyid=? or 'ALL SUPPLIER'=?)
          and g.approvalstatus = 'APPROVED'
          and date(g.docdate) between ? and ?
          union
          SELECT 0 totalgrn, 0 AS complete,count(distinct gd.grnbasicid) AS pending
        FROM grnappdetail gp
        JOIN grnbasic g     ON gp.grnbasicid = g.grnbasicid
        JOIN grndetail gd  on g.grnbasicid=gd.grnbasicid
        JOIN projectmast p  ON p.projectmastid = g.projid
        JOIN workstatus w   ON p.workstatus = w.workstatusid
        JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid
        JOIN partymast pm on g.partyid=pm.partymastid
        WHERE w.pworkstatusid = 'OG'
          AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
          AND (p.projid = ? OR 'ALL PROJECTS' = ?)
          and pu.usercreid=?  
          and (pm.partyid=? or 'ALL SUPPLIER'=?)
          and g.approvalstatus = 'PENDING'
          and date(g.docdate) between ? and ?) a 
`,

    select_inventory_project_items: `
    select i.itemid item,gd.amount amount, gd.qty, gd.accqty,gd.rate
        from grnappdetail gp
        join grnbasic g   on gp.grnbasicid = g.grnbasicid
        join grndetail gd  on g.grnbasicid = gd.grnbasicid
        join projectmast p  on p.projectmastid = g.projid 
        join workstatus w  on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid = p.projectmastid and lower(pu.usercreid) = lower(?)
        join partymast pm  on g.partyid = pm.partymastid
        join itemmaster i  on gd.itemid = i.itemmasterid
        where w.pworkstatusid = 'OG'
        and (g.is_cancelled = 'F' or g.is_cancelled is null)
        and g.grnbasicid=?
         AND (
        ? IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
            ? not in ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pu.usercreid) = LOWER(?)
        )
      )
`,

    select_pending_Pos: `
    select b.pobasicid AS pobasicid,p.projid as projid, b.docid as pono,b.docdate as podate,pm.partyid as supplier,
    count(i.itemid) as item,sum(d.amount) as amount
        from pobasic b
        join podetail d     on b.pobasicid = d.pobasicid
        join projectmast p  on p.projectmastid = b.projid
        join workstatus w   on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid=p.projectmastid
        join partymast pm on b.partyid=pm.partymastid
        join itemmaster i on d.itemid=i.itemmasterid
        where lower(pu.usercreid) = lower(?)
        and (p.projid = ? or 'ALL PROJECTS'=?)
        and b.transid = 'purchase_order_entry_txview'
        and w.pworkstatusid = 'OG'
        and d.schedules = 'NO'
        and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
        AND CAST(d.amount AS SIGNED) > 0
        AND CAST(b.amendment AS SIGNED) = 0
        and (b.is_cancelled = 'F' or b.is_cancelled is null)
    AND (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8)) 
        and (pm.partyid=? or 'ALL SUPPLIER'=?)
        and date(b.docdate) between ? and ?
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    ) group by b.pobasicid,p.projid, b.docid ,b.docdate ,pm.partyid 
        union 
        select b.pobasicid,p.projid, b.docid,b.docdate podate,pm.partyid,count(i.itemid) item,sum(d.sqty*d.srate) amount
        from pobasic b
        join poschedule d   on b.pobasicid = d.pobasicid
        join projectmast p  on p.projectmastid = b.projid
        join workstatus w   on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid=p.projectmastid
        join partymast pm on b.partyid=pm.partymastid
        join itemmaster i on d.sitemid=i.itemmasterid
        where w.pworkstatusid = 'OG'
        and lower(pu.usercreid) = lower(?)
        AND (p.projid = ? or 'ALL PROJECTS'=?)
        and b.transid = 'purchase_order_entry_txview'
        AND CAST(b.amendment AS INTEGER) = 0
        and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
        and (b.is_cancelled = 'F' or b.is_cancelled is null)
        AND (IFNULL(CAST(d.sqty AS REAL),0) > (IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)))
        and (pm.partyid=? or 'ALL SUPPLIER'=?)
        and date(b.docdate) between ? and ?
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    ) group by b.pobasicid,p.projid, b.docid ,b.docdate ,pm.partyid 
        union 
        select b.pobasicid,p.projid, b.docid,b.docdate podate,pm.partyid,count(i.itemid) item,sum(d.amount) amount
        from pobasic b
        join podetail d     on b.pobasicid = d.pobasicid
        join projectmast p  on p.projectmastid = b.projid
        join workstatus w   on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid=p.projectmastid
        join partymast pm on b.partyid=pm.partymastid
        join itemmaster i on d.itemid=i.itemmasterid
        where w.pworkstatusid = 'OG'
        and lower(pu.usercreid) = lower(?)
        and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
        AND (p.projid = ? or 'ALL PROJECTS'=?)
        and b.transid = 'purchase_order_amendment_entry'
        and d.schedules = 'NO'
        AND CAST(d.amount AS INTEGER) > 0
        AND CAST(b.amendment AS INTEGER) = 0
        and (b.is_cancelled = 'F' or b.is_cancelled is null)
        AND (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
        and (pm.partyid=? or 'ALL SUPPLIER'=?)
        and date(b.docdate) between ? and ?
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    ) group by b.pobasicid,p.projid, b.docid ,b.docdate ,pm.partyid 
        union 
        select b.pobasicid,p.projid, b.docid,b.docdate podate,pm.partyid,count(i.itemid) item,sum(d.sqty*d.srate) amount
        from pobasic b
        join poschedule d   on b.pobasicid = d.pobasicid
        join projectmast p  on p.projectmastid = b.projid
        join workstatus w   on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid=p.projectmastid
        join partymast pm on b.partyid=pm.partymastid
        join itemmaster i on d.sitemid=i.itemmasterid
        where w.pworkstatusid = 'OG'
        and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
        and lower(pu.usercreid) = lower(?)
        AND (p.projid = ? or 'ALL PROJECTS'=?)
        and b.transid = 'purchase_order_amendment_entry'
        AND CAST(b.amendment AS INTEGER) = 0
        and (b.is_cancelled = 'F' or b.is_cancelled is null)
        AND (IFNULL(CAST(d.sqty AS REAL),0) > ROUND((IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)),8))
        and (pm.partyid=? or 'ALL SUPPLIER'=?)
        and date(b.docdate) between ? and ?
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    ) group by b.pobasicid,p.projid, b.docid ,b.docdate ,pm.partyid
    `,

    select_pending_Pos_items_list: `
    select i.itemid item,d.qty as qty,d.rate as rate,d.amount as amount,
    (d.grnqty + d.shclqty) as grnqty,d.qty-(d.grnqty + d.shclqty) as pendingqty,b.net as net
        from pobasic b
        join podetail d     on b.pobasicid = d.pobasicid
        join projectmast p  on p.projectmastid = b.projid
        join workstatus w   on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid=p.projectmastid
        join partymast pm on b.partyid=pm.partymastid
        join itemmaster i on d.itemid=i.itemmasterid
        where b.transid = 'purchase_order_entry_txview'
        and w.pworkstatusid = 'OG'
        and d.schedules = 'NO'
        and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
        AND CAST(d.amount AS INTEGER) > 0
        AND CAST(b.amendment AS INTEGER) = 0
        and (b.is_cancelled = 'F' or b.is_cancelled is null)
        and b.pobasicid=:pobasicid
    AND (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8)) 
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    )
        union 
        select i.itemid,d.sqty,d.srate,(d.sqty*d.srate) amount,(d.sgrnqty + d.sshclqty) grnqty,d.sqty-(d.sgrnqty + d.sshclqty) pendingqty,b.net
        from pobasic b
        join poschedule d   on b.pobasicid = d.pobasicid
        join projectmast p  on p.projectmastid = b.projid
        join workstatus w   on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid=p.projectmastid
        join partymast pm on b.partyid=pm.partymastid
        join itemmaster i on d.sitemid=i.itemmasterid
        where w.pworkstatusid = 'OG'
        and b.transid = 'purchase_order_entry_txview'
        AND CAST(b.amendment AS INTEGER) = 0
        and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
        and (b.is_cancelled = 'F' or b.is_cancelled is null)
        and b.pobasicid=:pobasicid
        AND (IFNULL(CAST(d.sqty AS REAL),0) > (IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)))
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    )
        union 
        select i.itemid,d.qty,d.rate,d.amount,(d.grnqty + d.shclqty) grnqty,d.qty-(d.grnqty + d.shclqty) pendingqty,b.net
        from pobasic b
        join podetail d     on b.pobasicid = d.pobasicid
        join projectmast p  on p.projectmastid = b.projid
        join workstatus w   on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid=p.projectmastid
        join partymast pm on b.partyid=pm.partymastid
        join itemmaster i on d.itemid=i.itemmasterid
        where w.pworkstatusid = 'OG'
        and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
        and b.pobasicid=:pobasicid
        and b.transid = 'purchase_order_amendment_entry'
        and d.schedules = 'NO'
        AND CAST(d.amount AS INTEGER) > 0
        AND CAST(b.amendment AS INTEGER) = 0
        and (b.is_cancelled = 'F' or b.is_cancelled is null)
        AND (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    )
        union 
        select i.itemid,d.sqty,d.srate,(d.sqty*d.srate) amount,(d.sgrnqty + d.sshclqty) grnqty,d.sqty-(d.sgrnqty + d.sshclqty) pendingqty,b.net
        from pobasic b
        join poschedule d   on b.pobasicid = d.pobasicid
        join projectmast p  on p.projectmastid = b.projid
        join workstatus w   on p.workstatus = w.workstatusid
        left join prjuserdetail pu on pu.projectmastid=p.projectmastid
        join partymast pm on b.partyid=pm.partymastid
        join itemmaster i on d.sitemid=i.itemmasterid
        where w.pworkstatusid = 'OG'
        and (b.appstatus = 'APPROVED' or upper(b.approvalstatus) = 'APPROVED')
        and b.transid = 'purchase_order_amendment_entry'
        AND CAST(b.amendment AS INTEGER) = 0
        and (b.is_cancelled = 'F' or b.is_cancelled is null)
        and b.pobasicid=:pobasicid
        AND (IFNULL(CAST(d.sqty AS REAL),0) > ROUND((IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)),8))
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    )
  `,

    select_vendor_list_reports:
        `select pm.PARTYMASTID d,pm.partyid,pm.partyname
    from partymast pm,grnbasic dp,projectmast p,prjuserdetail pu
    where (pm.ACTIVEYN='YES' or pm.activeyn='NO' AND pm.INACTIVEDATE >= date('now'))
    and pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    and pm.partycat in('SUPPLIER','TRANSPORTER')
    and pm.IS_CANCELLED='F'
    and dp.projid=p.PROJECTMASTID 
    and dp.PARTYID =pm.PARTYMASTID
    and p.projid=?
    union
    select 1,'ALL SUPPLIER','ALL SUPPLIER'
    order by 1,2
  `,

    select_vendor_list:
        `select pm.PARTYMASTID d,pm.partyid,pm.partyname
        from partymast pm,dpbasic dp,projectmast p
        where (pm.ACTIVEYN='YES' or pm.activeyn='NO' AND pm.INACTIVEDATE >= date('now'))
        and pm.partycat in('SUPPLIER','TRANSPORTER')
        and pm.IS_CANCELLED='F'
        and dp.projid=p.PROJECTMASTID 
        and dp.PARTYID =pm.PARTYMASTID 
        and dp.transid='direct_purchase_entry_txview'
        and p.projectmastid=?
        union
        select 1,'ALL SUPPLIER','ALL SUPPLIER'
        order by 2,1
`,
    select_vendor_list_new_entry: `
select 
    pm.PARTYMASTID as PARTYMASTID,
    pm.partyid as PARTYID,
    pm.partyname as PARTYNAME,
    b.bcs_state as BCS_STATE,
    s.statedetailid as STATEDETAILID
from partymast pm
join statedetail s 
    on pm.BCS_STATE = s.statedetailid
join projectmast p 
    on p.projectmastid = ?
join branchmast b 
    on p.BRANCHID = b.BRANCHMASTID
where 
    (
        pm.ACTIVEYN='YES' 
        or (
            pm.activeyn='NO' 
            AND pm.INACTIVEDATE >= date('now')
        )
    )
    and pm.partycat in ('SUPPLIER','TRANSPORTER')
    and pm.IS_CANCELLED='F'
    and b.BCS_STATE = UPPER(s.statesname)
`,
    select_Material_Inward_List: `
  select g.grnbasicid,  gd.grndetailid, p.projid, g.docid grnno, g.docdate grndate, pm.partyid vendornmae,pm.add1||pm.add2|| pm.add3 vendadd, i.itemid item, gd.qty, gd.accqty,gd.rate,gd.amount,
      g.gross,gd.refdno pono,gd.podate,g.refno,g.refdate,g.vchno vehicleno,g.modeoftransports,g.drivername,g.drivermobile,g.owner_name,g.registration_date,eu.firstname as UPLOADEDBY, um.unitid, gp.vstatus, strftime('%H:%M:%S', g.created_on) AS entrytime,
      gd.refdetailid as refdetailid from grnappdetail gp
      join grnbasic g   on gp.grnbasicid = g.grnbasicid
      join grndetail gd  on g.grnbasicid = gd.grnbasicid
      join projectmast p  on p.projectmastid = g.projid
      join workstatus w  on p.workstatus = w.workstatusid
      left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
      join partymast pm  on g.partyid = pm.partymastid
      join itemmaster i  on gd.itemid = i.itemmasterid
      join euser eu on lower(eu.username)=lower(g.created_by)
      join unitmast um on gd.unit=um.unitmastid
      where w.pworkstatusid = 'OG'
      and (g.is_cancelled = 'F' or g.is_cancelled is null)
      and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
              or (
                  ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                  and lower(pu.usercreid) = lower(?)
              )
          )
              and p.projectmastid = ?
              Order by g.grnbasicid Desc
  `,

    select_Material_Inward_TotalCount: `
    select gp.vstatus 
    from grnappdetail gp
    join grnbasic g     on gp.grnbasicid = g.grnbasicid
    join projectmast p  on p.projectmastid = g.projid
    join workstatus w   on p.workstatus = w.workstatusid
    left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    where w.pworkstatusid = 'OG'
        and (g.is_cancelled = 'F' or g.is_cancelled is null)          
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            or (
                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                and lower(pu.usercreid) = lower(?)
            )
        )
        and p.projectmastid = ? `,

    Select_DP_Photos_list: `
    select dd.documentdetailid,dd.filename as fileName,dd.objectid as documentId,dd.docdesc as docDescription
    from documentdetail dd
    where dd.dpbasicid=?
    `,

    Select_GRN_View_Details: `
    select g.grnbasicid,p.projid, g.docid grnno, g.docdate grndate, pm.partyid vendornmae,CONCAT(pm.add1, pm.add2, pm.add3) vendadd,
      pm.gstno, i.itemid item, gd.qty, gd.rate,gd.amount,g.gross,gd.refdno pono,gd.podate,g.refno,g.refdate,g.vchno vehicleno,
      g.modeoftransports,g.drivername,g.drivermobile,g.owner_name,g.registration_date,g.weighgross loadedweight,g.weightare emptyweight,
      g.weighnet netweight,eu.firstname as UPLOADEDBY,eu.rolename,strftime('%H:%M:%S', g.created_on) AS entrytime,
      gd.accqty AS receivedqty, gd.ordqty, 
      ROUND(IFNULL(CAST(gd.pendqty AS REAL),0) - IFNULL(CAST(gd.accqty AS REAL),0),8) AS varienceqty, 
      um.unitid, gp.vstatus,g.ewayvalidupto,g.ewaybillno,eu.mobilenumber
      from grnappdetail gp
      join grnbasic g   on gp.grnbasicid = g.grnbasicid
      join grndetail gd  on g.grnbasicid = gd.grnbasicid
      join projectmast p  on p.projectmastid = g.projid
      join workstatus w  on p.workstatus = w.workstatusid
      join podetail pd on pd.podetailid = gd.refdetailid and pd.podetailid = ?
      left join prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
      join partymast pm  on g.partyid = pm.partymastid
      join itemmaster i  on gd.itemid = i.itemmasterid
      join unitmast um on gd.unit=um.unitmastid
      join euser eu on lower(eu.username)=lower(g.created_by)
      where w.pworkstatusid = 'OG'
      and (g.is_cancelled = 'F' or g.is_cancelled is null)
      and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                      or (
                          ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                          and lower(pu.usercreid) = lower(?)
                      )
                  )
                      and g.grnbasicid = ?
                      and i.itemid = ?
      `,


    select_Direct_Purchase_Item: `
      select pb.dpbasicid,im.itemid,pd.qty,pd.rate,pd.amount amount,pd.unit,pd.disctype,pd.discper,pd.discamount,pd.totalamount
      from branchmast bm,companymast cm,partymast pm,
      dpbasic pb ,dpdetail pd ,projectmast pt,prjuserdetail pu,associatemast am,itemmaster im
      where  bm.branchmastid =pt.branchid
      and pt.projectmastid=pb.projid
      and pt.projectmastid=pu.projectmastid
      and upper(pu.usercreid)=upper(?)
      and pb.is_cancelled <> 'T'
      and bm.companyid=cm.companymastid
      and pb.partyid=pm.partymastid
      and cm.companymastid=pt.contractor
      and am.associatemastid=pt.associator
      and pb.dpbasicid=pd.dpbasicid
      and pd.itemid=im.itemmasterid
      and pd.dpbasicid=?`,

    select_Direct_Purchase_Details: `
select pb.dpbasicid,pb.approvalstatus,pm.partyid,pm.mobile partyno,pb.refno,pb.refdt,e.firstname as fname, 
    e.rolename,pb.created_on, pb.docid, pb.docdate, e.mobilenumber mobileno,sum(pd.totalamount)totalamount,pb.narr,pd.disctype ,
     case when pd.disctype='Percentage' then pd.discper when pd.disctype='Amount' then pd.discamount else 0 end discamount,
    pd.sgstamt ,pd.cgstamt ,pd.igstamt 
    from dpbasic pb
    join dpdetail pd on pb.dpbasicid = pd.dpbasicid
    join projectmast pt on pt.projectmastid = pb.projid 
    left join prjuserdetail pu on pu.projectmastid = pt.projectmastid and lower(pu.usercreid) = lower(?)
    join branchmast bm on bm.branchmastid = pt.branchid
    join companymast cm on cm.companymastid = bm.companyid and cm.companymastid = pt.contractor
    join partymast pm on pm.partymastid = pb.partyid
    join associatemast am on am.associatemastid = pt.associator
    join euser e on lower(e.username) = lower(pb.created_by) 
    where ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    or (
                        ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        and lower(pu.usercreid) = lower(?)
                    )
                )
    and pb.is_cancelled <> 'T'
    and pb.dpbasicid =?
    group by pb.dpbasicid,pb.approvalstatus,pm.partyid,pm.mobile,pb.refno,pb.refdt,e.firstname, e.rolename,pb.created_on, pb.docid, pb.docdate,
    e.mobilenumber,pb.narr,e.firstname,pd.disctype,pd.discper,pd.discamount,pd.sgstamt ,pd.cgstamt ,pd.igstamt
  `,
    select_Direct_purchase_full_list: `
select 
    pb.dpbasicid,
    pb.approvalstatus,

    pm.partyid,
    pm.mobile as partyno,

    pb.refno,
    pb.refdt,
    pb.created_on,
    pb.docid,
    pb.docdate,
    pb.narr,

    e.firstname as fname,
    e.rolename,
    e.mobilenumber as mobileno,

    im.itemid,

    pd.qty,
    pd.rate,
    pd.amount,

    pd.unit,
    pd.disctype,
    pd.discper,
    pd.discamount,

    pd.sgstamt,
    pd.cgstamt,
    pd.igstamt,

    pd.totalamount

from dpbasic pb

join dpdetail pd 
    on pb.dpbasicid = pd.dpbasicid

join itemmaster im 
    on pd.itemid = im.itemmasterid

join projectmast pt 
    on pt.projectmastid = pb.projid

left join prjuserdetail pu 
    on pu.projectmastid = pt.projectmastid
    and lower(pu.usercreid) = lower(?)

join branchmast bm 
    on bm.branchmastid = pt.branchid

join companymast cm 
    on cm.companymastid = bm.companyid
    and cm.companymastid = pt.contractor

join partymast pm 
    on pm.partymastid = pb.partyid

join associatemast am 
    on am.associatemastid = pt.associator

join euser e 
    on lower(e.username) = lower(pb.created_by)

where
(
    ? in (
        'GMT ROLE',
        'MANAGEMENT ROLE',
        'MD ROLE',
        'TESTING ROLE',
        'DEVELOPMENT ROLE'
    )

    or
    (
        ? not in (
            'GMT ROLE',
            'MANAGEMENT ROLE',
            'MD ROLE',
            'TESTING ROLE',
            'DEVELOPMENT ROLE'
        )
        and lower(pu.usercreid) = lower(?)
    )
)

and pb.is_cancelled <> 'T'

and pb.dpbasicid = ?
  `,



    select_Quality_project_filter: `
SELECT projid, COUNT(DISTINCT GRNDETAILID) pcount, projectmastid FROM
(SELECT
    CASE WHEN UPPER(qc.testresult) = UPPER('QC Passed') THEN 'PASSED' WHEN UPPER(qc.testresult) = UPPER('QC Failed') THEN 'FAILED' ELSE 'PENDING' END AS qcstatus,
    G.DOCID grnno, g.docdate grndate, pm.partyid vendornmae, i.itemid item, gd.qty, gd.accqty,eu.firstname inspector,
    eu.rolename,u.unitid,qc.docdate qcdate,qc.docid qcid,gd.GRNDETAILID,i.itemmasterid,p.projid,p.projectmastid 
FROM grnbasic g
JOIN grndetail gd
    ON g.grnbasicid = gd.grnbasicid
JOIN projectmast p
    ON p.projectmastid = g.projid
JOIN workstatus w
    ON p.workstatus = w.workstatusid
JOIN prjuserdetail pu
    ON pu.projectmastid = p.projectmastid and lower(pu.usercreid) = lower(?)
JOIN partymast pm
    ON g.partyid = pm.partymastid
JOIN itemmaster i
    ON gd.itemid = i.itemmasterid
LEFT JOIN unitmast u on gd.unit = u.unitmastid
LEFT JOIN qcvaluebasic qc
    ON qc.grnno = g.grnbasicid
   AND qc.itemid = gd.itemid
left join euser eu on lower(QC.CREATED_BY)=lower(eu.username)
where w.pworkstatusid = 'OG'
and (g.is_cancelled = 'F' or g.is_cancelled is null)
and gd.qc='YES'
    AND ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                or (
                    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    and lower(pu.usercreid) = lower(?)
                )
            )) WHERE qcstatus = 'PENDING'
            GROUP BY projid, projectmastid	  
`,

    select_Quality_inspection_reports: `
SELECT qcstatus as status,grnno as grnNumber, grndate, vendornmae as vendor, item as materialName, accqty as quantity, 
qty,inspector,rolename,unitid as unit,qcdate as inspectionDate,qcid,GRNDETAILID as id,itemmasterid  from
(SELECT 
    CASE WHEN UPPER(qc.testresult) = UPPER('QC Passed') THEN 'PASSED' WHEN UPPER(qc.testresult) = UPPER('QC Failed') THEN 'FAILED' ELSE 'PENDING' END AS qcstatus,
    G.DOCID grnno, g.docdate grndate, pm.partyid vendornmae, i.itemid item, gd.qty, gd.accqty,eu.firstname inspector,
    eu.rolename,u.unitid,qc.docdate qcdate,qc.docid qcid,gd.GRNDETAILID,i.itemmasterid
FROM grnbasic g 
JOIN grndetail gd 
    ON g.grnbasicid = gd.grnbasicid
JOIN projectmast p 
    ON p.projectmastid = g.projid
JOIN workstatus w 
    ON p.workstatus = w.workstatusid
JOIN prjuserdetail pu 
    ON pu.projectmastid = p.projectmastid and lower(pu.usercreid) = lower(?)
JOIN partymast pm 
    ON g.partyid = pm.partymastid
JOIN itemmaster i 
    ON gd.itemid = i.itemmasterid
LEFT JOIN unitmast u on gd.unit = u.unitmastid
LEFT JOIN qcvaluebasic qc 
    ON qc.grnno = g.grnbasicid
   AND qc.itemid = gd.itemid
left join euser eu on lower(QC.CREATED_BY)=lower(eu.username)
where w.pworkstatusid = 'OG'
and (g.is_cancelled = 'F' or g.is_cancelled is null)
and gd.qc='YES'
    AND p.projectmastid = ?
    AND ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                or (
                    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    and lower(pu.usercreid) = lower(?)
                )
            ))WHERE qcstatus IN ('PASSED','PENDING','FAILED')
ORDER BY inspectionDate DESC     
 `,




    select_QualInspEntry_GRN: `
select grnno, grnno_str, grndate, vendornmae, item, qty, accqty,unitid,grndetailid,projid,branchid,itemid,projectid,templateid,templatedesc,grnqty,lotyn,itemdesc,qc_stage,
locationid,srcdocid,cgrnno,valueormanual
from (
    select g.grnbasicid grnno, g.docid grnno_str, g.docdate grndate, pm.partyid vendornmae, i.itemid item, gd.qty, gd.accqty,u.unitid unitid,gd.grndetailid,
    p.projectmastid projid, p.branchid branchid, i.itemmasterid itemid, p.projectmastid projectid,
    0 templateid, '' templatedesc, gd.qty grnqty, 'BULK' lotyn, i.itemid itemdesc, '' qc_stage, g.locid locationid, g.grnbasicid srcdocid, g.grnbasicid cgrnno,'MANUAL' valueormanual 
    from grnbasic g
      
    join grndetail gd 
        on g.grnbasicid = gd.grnbasicid
    join projectmast p 
        on p.projectmastid = g.projid
    join workstatus w 
        on p.workstatus = w.workstatusid
   LEFT join prjuserdetail pu 
        on pu.projectmastid = p.projectmastid
       and lower(pu.usercreid) = lower(?)
    join partymast pm
        on g.partyid = pm.partymastid
    join itemmaster i
        on gd.itemid = i.itemmasterid
    left join unitmast u
        on gd.unit = u.unitmastid
    left join euser eu
        on lower(?)= lower(eu.username)
    where w.pworkstatusid = 'OG'
      and (g.is_cancelled = 'F' or g.is_cancelled is null)
      and gd.qc = 'YES'
      and not exists (
            select 1
            from qcvaluebasic qc
            where qc.grnno = g.grnbasicid
              and qc.itemid = gd.itemid
      )
     AND p.projectmastid = ?
      and (
            ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE',
                          'TESTING ROLE','DEVELOPMENT ROLE')
            or (
                ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE',
                                  'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                and lower(pu.usercreid) = lower(?)
            )
          )
)
 `,
    select_QulInsp_CheckList: `
SELECT D.TESTDETAILID as id, T.TESTDESC as name,D.STARTVALUE,D.ENDVALUE
FROM TESTDETAIL D
LEFT JOIN UNITMAST U
    ON D.UNIT = U.UNITMASTID
JOIN TESTTBASIC A
    ON A.TESTTBASICID = D.TESTTBASICID
JOIN TESTDESCMASTER T
    ON T.TESTDESCMASTERID = D.TDESC
`,



    select_Quality_inspection_failed:
        `SELECT qcstatus as status,grnno as grnNumber, grndate, vendornmae as vendor, item as materialName, qty as quantity,
     accqty,inspector,rolename,unitid as unit,qcdate as inspectionDate,qcid,GRNDETAILID as id  from
(SELECT 
    CASE WHEN qc.testresult = 'QC Passed' THEN 'PASSED' WHEN qc.testresult = 'QC Failed' THEN 'FAILED' ELSE 'PENDING' END AS qcstatus,
    G.DOCID grnno, g.docdate grndate, pm.partyid vendornmae, i.itemid item, gd.qty, gd.accqty,eu.firstname inspector,
    eu.rolename,u.unitid,qc.docdate qcdate,qc.docid qcid,gd.GRNDETAILID
FROM grnappdetail gp
JOIN grnbasic g 
    ON gp.grnbasicid = g.grnbasicid
JOIN grndetail gd 
    ON g.grnbasicid = gd.grnbasicid
JOIN projectmast p 
    ON p.projectmastid = g.projid
JOIN workstatus w 
    ON p.workstatus = w.workstatusid
JOIN prjuserdetail pu 
    ON pu.projectmastid = p.projectmastid and lower(pu.usercreid) = lower(?)
JOIN partymast pm 
    ON g.partyid = pm.partymastid
JOIN itemmaster i 
    ON gd.itemid = i.itemmasterid
LEFT JOIN unitmast u on gd.unit = u.unitmastid
LEFT JOIN qcvaluebasic qc 
    ON qc.grnno = g.grnbasicid
   AND qc.itemid = gd.itemid
left join euser eu on lower(QC.CREATED_BY)=lower(eu.username)
where w.pworkstatusid = 'OG'
and (g.is_cancelled = 'F' or g.is_cancelled is null)
and gd.qc='YES'
and ( ?in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                or (
                    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    and lower(pu.usercreid) = lower(?)
                )
            )) where qcstatus='PASSED'
             `,


    select_QualInsp_Detail: `
select qt.docid as qcid,im.itemid  as material, u.unitid,gb.docid as grnNo,qt.grnqty as quantity,gd.accqty, gb.docdate as receivedDate, qt.created_on  as inspectionDate,pm.partyid as vendor,t.testdesc,
 case when qd.qctestresult like '%PASS%' then 'PASSED' when qd.qctestresult like '%FAIL%' then 'FAILED' else 'PENDING' end status,
 eu.firstname as inspectedBy,eu.rolename as rolename,qd.qcvaluebasicid as qcBasicId,
 gb.refno invoiceno,gd.refdno pono,qt.remarks as remarks,im.itemmasterid,qt.testresult as result,EU.MOBILENUMBER inspeno
FROM qcvaluebasic qt
JOIN qcvaluedetail qd 
    ON qt.qcvaluebasicid = qd.qcvaluebasicid
JOIN testdetail d 
    ON qd.testdesc = d.testdetailid
LEFT JOIN unitmast u 
    ON d.unit = u.unitmastid
JOIN testtbasic a 
    ON a.testtbasicid = d.testtbasicid
JOIN testdescmaster t 
    ON t.testdescmasterid = d.tdesc
JOIN grnbasic gb 
    ON qt.grnno = gb.grnbasicid
JOIN grndetail gd 
    ON gb.grnbasicid = gd.grnbasicid
   AND gd.itemid = qt.itemid
JOIN itemmaster im 
    ON im.itemmasterid = qt.itemid
JOIN partymast pm 
    ON gb.partyid = pm.partymastid
JOIN projectmast p 
    ON gb.projid=p.projectmastid
JOIN prjuserdetail pu 
    ON pu.projectmastid = p.projectmastid and lower(pu.usercreid) = lower(?)
JOIN euser eu 
    ON LOWER(qt.created_by) = LOWER(eu.username)
WHERE qt.is_cancelled = 'F'
 AND im.itemmasterid = ?
 AND gb.docid = ?
  and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                or (
                    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    and lower(pu.usercreid) = lower(?)
                )
            )
`,


    select_QCInsp_Detail_image: `
select qd.qctestdocsid as id, qd.objectid as documentId, qd.filename as fileName, qd.docdesc as docDescription
from qctestdocs qd
where qd.qcvaluebasicid=?
`,

    select_Stock_Managemant_List_Count: `
  SELECT SUM(TOTALCOUNT) TOTALCOUNT,SUM(APPROVEDCOUNT) APPROVEDCOUNT,SUM(PENDINGCOUNT) PENDINGCOUNT,SUM(REJECTEDGCOUNT)REJECTEDGCOUNT
  FROM (
  SELECT COUNT(DISTINCT A.OMISSUEBASICID)TOTALCOUNT,0 APPROVEDCOUNT,0 PENDINGCOUNT,0 REJECTEDGCOUNT
  FROM OMISSUEBASIC A 
  JOIN OMISSUEDETAIL B ON B.OMISSUEBASICID = A.OMISSUEBASICID 
  JOIN PROJECTMAST P ON P.PROJECTMASTID = A.PROJID 
  JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = P.PROJECTMASTID AND 
  UPPER(PU.USERCREID) = UPPER(?) 
  JOIN LOCDETAILS L ON L.LOCDETAILSID = A.FLOCID 
  JOIN LOCDETAILS LL ON LL.LOCDETAILSID = A.TLOCID 
  JOIN ITEMMASTER I ON I.ITEMMASTERID = B.ITEMID 
  LEFT JOIN EMPMAST E ON E.EMPMASTID = A.EMPID 
  LEFT JOIN DDBASIC D ON D.DDBASICID=E.EMPDEPT
  LEFT JOIN DDDETAIL DD ON DD.DDDETAILID=E.EMPDESIGN
  WHERE A.IS_CANCELLED = 'F'
  AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') 
  OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') AND LOWER(PU.USERCREID) = LOWER(?)) )
  union all           
  SELECT 0 TOTALCOUNT,COUNT(DISTINCT A.OMISSUEBASICID)APPROVEDCOUNT,0 PENDINGCOUNT,0 REJECTEDGCOUNT
  FROM OMISSUEBASIC A 
  JOIN OMISSUEDETAIL B ON B.OMISSUEBASICID = A.OMISSUEBASICID 
  JOIN PROJECTMAST P ON P.PROJECTMASTID = A.PROJID 
  JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = P.PROJECTMASTID AND 
  UPPER(PU.USERCREID) = UPPER(?) 
  JOIN LOCDETAILS L ON L.LOCDETAILSID = A.FLOCID 
  JOIN LOCDETAILS LL ON LL.LOCDETAILSID = A.TLOCID 
  JOIN ITEMMASTER I ON I.ITEMMASTERID = B.ITEMID 
  LEFT JOIN EMPMAST E ON E.EMPMASTID = A.EMPID 
  LEFT JOIN DDBASIC D ON D.DDBASICID=E.EMPDEPT
  LEFT JOIN DDDETAIL DD ON DD.DDDETAILID=E.EMPDESIGN
  WHERE A.IS_CANCELLED = 'F'
  AND A.APPSTATUS='APPROVED'
  AND NOT EXISTS (
    SELECT 1 FROM OMISSUEDETAIL BD
    WHERE BD.OMISSUEBASICID = A.OMISSUEBASICID
    AND IFNULL(BD.QTY,0) - IFNULL(BD.APPQTY,0) > 0
  )
  AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') 
  OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') AND LOWER(PU.USERCREID) = LOWER(?)) )
  UNION ALL                              
  SELECT 0 TOTALCOUNT,0 APPROVEDCOUNT,COUNT(DISTINCT A.OMISSUEBASICID)PENDINGCOUNT,0 REJECTEDGCOUNT
  FROM OMISSUEBASIC A 
  JOIN OMISSUEDETAIL B ON B.OMISSUEBASICID = A.OMISSUEBASICID 
  JOIN PROJECTMAST P ON P.PROJECTMASTID = A.PROJID 
  JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = P.PROJECTMASTID AND 
  UPPER(PU.USERCREID) = UPPER(?) 
  JOIN LOCDETAILS L ON L.LOCDETAILSID = A.FLOCID 
  JOIN LOCDETAILS LL ON LL.LOCDETAILSID = A.TLOCID 
  JOIN ITEMMASTER I ON I.ITEMMASTERID = B.ITEMID 
  LEFT JOIN EMPMAST E ON E.EMPMASTID = A.EMPID 
  LEFT JOIN DDBASIC D ON D.DDBASICID=E.EMPDEPT
  LEFT JOIN DDDETAIL DD ON DD.DDDETAILID=E.EMPDESIGN
  WHERE A.IS_CANCELLED = 'F'
  AND (
    A.APPSTATUS='PENDING'
    OR (
      A.APPSTATUS='APPROVED'
      AND EXISTS (
        SELECT 1 FROM OMISSUEDETAIL BD
        WHERE BD.OMISSUEBASICID = A.OMISSUEBASICID
        AND IFNULL(BD.QTY,0) - IFNULL(BD.APPQTY,0) > 0
      )
    )
  )
  AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') 
  OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') AND LOWER(PU.USERCREID) = LOWER(?)) )
  UNION ALL                                        
  SELECT 0 TOTALCOUNT,0 APPROVEDCOUNT,0 PENDINGCOUNT,COUNT(DISTINCT A.OMISSUEBASICID)REJECTEDGCOUNT
  FROM OMISSUEBASIC A 
  JOIN OMISSUEDETAIL B ON B.OMISSUEBASICID = A.OMISSUEBASICID 
  JOIN PROJECTMAST P ON P.PROJECTMASTID = A.PROJID 
  JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = P.PROJECTMASTID AND 
  UPPER(PU.USERCREID) = UPPER(?) 
  JOIN LOCDETAILS L ON L.LOCDETAILSID = A.FLOCID 
  JOIN LOCDETAILS LL ON LL.LOCDETAILSID = A.TLOCID 
  JOIN ITEMMASTER I ON I.ITEMMASTERID = B.ITEMID 
  LEFT JOIN EMPMAST E ON E.EMPMASTID = A.EMPID 
  LEFT JOIN DDBASIC D ON D.DDBASICID=E.EMPDEPT
  LEFT JOIN DDDETAIL DD ON DD.DDDETAILID=E.EMPDESIGN
  WHERE A.IS_CANCELLED = 'F'
  AND A.APPSTATUS='REJECTED'
  AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') 
  OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') AND LOWER(PU.USERCREID) = LOWER(?)) )
  )
  `,


    select_Stock_Managemant_List: `
  SELECT A.OMISSUEBASICID,P.PROJID,A.DOCID,A.DOCDATE,L.LOCID AS RECEIVINGFROM, LL.LOCID AS ISSUINGTO,A.APPSTATUS,
    COUNT(I.ITEMID) AS ITEMCOUNT,SUM(B.ISSUEDQTY) AS REQUESTQTY,
    SUM(IFNULL(B.QTY,0) - IFNULL(B.APPQTY,0)) AS PENDINGQTY,
    A.CREATED_ON,A.CREATED_BY,
    E.EMPNAME AS REQUESTEDBY ,D.DEPTNAME DEPARTMENT,DD.DESIGNATION DESIGNATION,A.PRODORDDATE AS REQUIREDDATE
    FROM OMISSUEBASIC A 
    JOIN OMISSUEDETAIL B ON B.OMISSUEBASICID = A.OMISSUEBASICID 
    JOIN PROJECTMAST P ON P.PROJECTMASTID = A.PROJID 
    JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = P.PROJECTMASTID AND 
    UPPER(PU.USERCREID) = UPPER(?) 
    JOIN LOCDETAILS L ON L.LOCDETAILSID = A.FLOCID 
    JOIN LOCDETAILS LL ON LL.LOCDETAILSID = A.TLOCID 
    JOIN ITEMMASTER I ON I.ITEMMASTERID = B.ITEMID 
    LEFT JOIN EMPMAST E ON E.EMPMASTID = A.EMPID 
    LEFT JOIN DDBASIC D ON D.DDBASICID=E.EMPDEPT
    LEFT JOIN DDDETAIL DD ON DD.DDDETAILID=E.EMPDESIGN
    WHERE A.IS_CANCELLED = 'F'
    AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') 
    OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') AND LOWER(PU.USERCREID) = LOWER(?)) )
    GROUP BY A.OMISSUEBASICID,P.PROJID,A.DOCID,A.DOCDATE,L.LOCID,LL.LOCID,A.APPSTATUS,A.CREATED_ON,
    A.CREATED_BY,E.EMPNAME,D.DEPTNAME ,DD.DESIGNATION,A.PRODORDDATE
  `,

    select_Stock_Issue_Approval_Detail: `
      SELECT A.OMISSUEBASICID,P.PROJID,A.DOCID,A.DOCDATE,L.LOCID AS RECEIVINGFROM, LL.LOCID AS ISSUINGTO,A.APPSTATUS,A.CREATED_ON,A.CREATED_BY,E.EMPNAME AS REQUESTEDBY ,
    D.DEPTNAME DEPARTMENT,DD.DESIGNATION DESIGNATION,E.ecmobilno,A.NARRATION PURPOSE,A.PRODORDDATE AS REQUIREDDATE,
    TD.BOQUN AS BOQNO,TD.BOQALIAS AS BOQALIAS,TD.TENDERBOQDETAILID AS TENDERBOQDETAILID
    FROM OMISSUEBASIC A 
    JOIN PROJECTMAST P ON P.PROJECTMASTID = A.PROJID 
    JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = P.PROJECTMASTID AND 
    UPPER(PU.USERCREID) = UPPER(?) 
    JOIN LOCDETAILS L ON L.LOCDETAILSID = A.FLOCID 
    JOIN LOCDETAILS LL ON LL.LOCDETAILSID = A.TLOCID 
    LEFT JOIN EMPMAST E ON E.EMPMASTID = A.EMPID 
    LEFT JOIN DDBASIC D ON D.DDBASICID=E.EMPDEPT
    LEFT JOIN DDDETAIL DD ON DD.DDDETAILID=E.EMPDESIGN
    LEFT JOIN TENDERBOQDETAIL TD ON TD.TENDERBOQDETAILID=A.BOQUN
    WHERE A.IS_CANCELLED = 'F'
    AND A.OMISSUEBASICID=?`,

    select_Stock_Issue_Approval_Detail_BOQNO_Lists: `
      SELECT TENDERBOQDETAILID AS TENDERBOQDETAILID,BOQQTY AS BOQQTY,WORKDQTY AS WORKQTY,BOQUN AS BOQNO,BOQALIAS AS BOQALIAS 
      FROM (
        SELECT TB.TENDERBOQDETAILID,TB.BOQQTY,TB.BOQUN,TB.BOQALIAS,SUM(D.BOQWDQTY) WORKDQTY
        FROM TENDERBOQDETAIL TB,DMSBASIC D
        WHERE TB.TENDERBOQDETAILID=D.TENDERBOQDETAILID
        AND TB.TENDERBOQDETAILID=?
        GROUP BY TB.TENDERBOQDETAILID,TB.BOQQTY,TB.BOQUN,TB.BOQALIAS
        ) A
        WHERE (IFNULL(BOQQTY,0)-IFNULL(WORKDQTY,0))>0
        ORDER BY BOQUN ASC`,

    select_Stock_Issue_Approval_Item_List: `
  SELECT A.OMISSUEBASICID,
    I.ITEMID AS ITEM,B.ITEMID AS ITEMID,IFNULL(B.QTY,0) AS REQUESTQTY,IFNULL(B.STKQTY,0) AS STOCKVALUE,U.UNITID AS UNIT,
    P.PROJECTMASTID AS PROJECTMASTID,L.LOCDETAILSID AS LOCDETAILSID,I.ITEMMASTERID AS ITEMMASTERID,IFNULL(b.qty,0)-IFNULL(b.appqty,0) pendingqty
    FROM OMISSUEBASIC A 
    JOIN OMISSUEDETAIL B ON B.OMISSUEBASICID = A.OMISSUEBASICID 
    JOIN PROJECTMAST P ON P.PROJECTMASTID = A.PROJID 
    JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = P.PROJECTMASTID AND 
    UPPER(PU.USERCREID) = UPPER(?) 
    JOIN LOCDETAILS L ON L.LOCDETAILSID = A.FLOCID 
    JOIN LOCDETAILS LL ON LL.LOCDETAILSID = A.TLOCID 
    JOIN ITEMMASTER I ON I.ITEMMASTERID = B.ITEMID 
    JOIN UNITMAST U ON U.UNITMASTID = I.PURCHASEUNIT
    LEFT JOIN EMPMAST E ON E.EMPMASTID = A.EMPID 
    WHERE A.IS_CANCELLED = 'F'
    AND A.OMISSUEBASICID=?`,

    select_stock_issue_approval_stock: `
    select im.itemmasterid as id,im.itemid as item,
    sum(case when s.plusorminus='p' then s.qty else 0 end) received,
    sum(case when s.plusorminus='m' then s.qty else 0 end) laststock,
    sum(case when s.plusorminus='p' then s.qty else -s.qty end) as availablestock,u.unitid as unit
    from stockvalue s,projectmast pm ,
    itemmaster im,stockvalue2 s2,locdetails l,unitmast u
    where s.projid=pm.projectmastid and im.itemmasterid=s.itemid
    and s.stockvalueid=s2.stockvalueid 
    and u.unitmastid=im.purchaseunit
    and (s.is_cancelled='F' or s.is_cancelled is null)
    and l.locdetailsid=s.locid 
    and pm.projectmastid=? 
    and l.locdetailsid=?
    and im.itemmasterid=?
    group by pm.projid,l.locid,im.itemid,im.itemmasterid,u.unitid
    having sum(case when s.plusorminus='p' then s.qty else -s.qty end)>0
    order by pm.projid,l.locid,im.itemid
    `,

    select_inventory_allsubsubcategory: `
SELECT SC.SUBCATDETAILSID,SC.ADDSUBCAT AS SUBSUBCATEGORY ,BS.BUDGETSUBCATID FROM SUBCATDETAILS SC
JOIN BUDGETSUBCAT BS ON SC.BUDGETSUBCATID=BS.BUDGETSUBCATID
`,

    select_inventory_allsubcategory: `SELECT BS.BUDGETSUBCATID,BS.SUBCATEGORY SUBCATEGORY,BS.BUDGETCATID
  FROM BUDGETSUBCAT BS WHERE BS.BUDGETSUBCATID=?
`,

    select_inventory_allexpensecategory: `SELECT DISTINCT B.BUDGETCATID,B.BCATEGORY AS EXPENSECATEGORY FROM BUDGETCAT B
JOIN BUDGETSUBCAT BS ON B.BUDGETCATID=?
`,
    select_directpurchase_location_list: `
SELECT locdetailsid, locid, locationtype
FROM locdetails
WHERE PROJID =?
AND LOCID LIKE '%STORES%'
`,

    select_directpurchase_item_list: `
  SELECT I.ITEMMASTERID,I.ITEMID,I.ITEMDESC,U.UNITID FROM ITEMMASTER I
  JOIN UNITMAST U ON U.UNITMASTID=I.PURCHASEUNIT 
  WHERE I.ACTIVEYN='YES'
  AND ifnull(I.CAPITALPURYN,'NO')=?
`,

    select_stock_issue_request_projid_filter: `
    SELECT DISTINCT PM.PROJECTMASTID as projectmastid,PM.PROJID as projid, PM.BRANCHID as branchid
    FROM PROJECTMAST PM
    JOIN pobasic po on po.projid = pm.projectmastid
    left join prjuserdetail pud on pud.projectmastid = pm.projectmastid and LOWER(pud.usercreid) = LOWER(?)
    WHERE PM.IS_CANCELLED='F'
    AND PM.ACCCENTER=1704681445524 AND pm.workstatus IN (1669617783395)
    AND (
            ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(PUD.USERCREID) = lower(?)
            )
    )
    order by pm.projid asc
  `,

    select_stock_issue_request_item_list: `
  select im.itemmasterid as id,im.itemid as item,sum(case when s.plusorminus='p' then s.qty else 0 end) received,sum(case when s.plusorminus='m' then s.qty else 0 end) laststock,
  sum(case when s.plusorminus='p' then s.qty else -s.qty end) as availablestock,u.unitid as unit
  from stockvalue s,projectmast pm left join prjuserdetail pud on pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?),
  itemmaster im,stockvalue2 s2,locdetails l,unitmast u
  where s.projid=pm.projectmastid and im.itemmasterid=s.itemid
  and s.stockvalueid=s2.stockvalueid 
  and u.unitmastid=im.purchaseunit
  and (s.is_cancelled='F' or s.is_cancelled is null)
  and l.locdetailsid=s.locid and (
    ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (
      ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      and lower(pud.usercreid) = lower(?)
    )
  )
  and pm.projectmastid=? and l.locdetailsid=?
  group by pm.projid,l.locid,im.itemid,im.itemmasterid,u.unitid
  having sum(case when s.plusorminus='p' then s.qty else -s.qty end)>0
  order by pm.projid,l.locid,im.itemid
  limit ? offset ?
  `,

    select_stock_issue_request_locid_filter: `
  SELECT DISTINCT l.locdetailsid as locdetailsid,l.locid as locid
  FROM locdetails l
  WHERE l.projid=?
  `,

    select_stock_issue_request_to_location_filter: `
  SELECT DISTINCT l.locdetailsid as locdetailsid,l.locid as locid
  FROM locdetails l
  WHERE l.projid=?
  and l.locid not in (?)
  `,

    select_stock_issue_Employee_request_By_filter: `
        select e.empmastid empmastid,e.empname empname,dd.deptname deptname,e.ecmobilno ecmobilno,
        d.designation designation,dd.deptcode deptcode
            FROM empmast e
            JOIN emplogindetails ed ON e.empmastid = ed.empmastid
            JOIN ddbasic dd ON dd.ddbasicid = e.empdept
            JOIN dddetail d ON d.dddetailid = e.empdesign
            JOIN euser eu ON LOWER(eu.username) = LOWER(ed.loginid)
            WHERE e.eactive = 'YES'
            AND e.projid=?
        `,

    //   select e.empmastid empmastid,e.empname empname,dd.deptname deptname,e.ecmobilno ecmobilno,
    //    d.designation designation,dd.deptcode deptcode
    //     FROM empmast e
    //     JOIN emplogindetails ed ON e.empmastid = ed.empmastid
    //     JOIN ddbasic dd ON dd.ddbasicid = e.empdept
    //     JOIN dddetail d ON d.dddetailid = e.empdesign
    //     JOIN euser eu ON LOWER(eu.username) = LOWER(ed.loginid)
    //      WHERE e.eactive = 'YES'
    //      AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE') OR (
    //         ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    //             AND LOWER(eu.username) = LOWER(?)
    //         )
    //     ) 
    //   `,

    select_stock_issue_Unit_list: `
    SELECT IM.ITEMMASTERID AS ID,IM.ITEMID AS ITEM,SUM(CASE WHEN S.PLUSORMINUS='p' THEN S.QTY ELSE 0 END) RECEIVED,SUM(CASE WHEN S.PLUSORMINUS='m' THEN S.QTY ELSE 0 END) LASTSTOCK,
    SUM(CASE WHEN S.PLUSORMINUS='p' THEN S.QTY ELSE -S.QTY END) AS CLOSING,U.UNITID AS UNIT
    FROM STOCKVALUE S,PROJECTMAST PM LEFT JOIN PRJUSERDETAIL PUD ON PUD.PROJECTMASTID = PM.PROJECTMASTID 
     AND LOWER(PUD.USERCREID) = LOWER(?),
    ITEMMASTER IM,STOCKVALUE2 S2,LOCDETAILS L,UNITMAST U
    WHERE S.PROJID=PM.PROJECTMASTID AND IM.ITEMMASTERID=S.ITEMID
    AND S.STOCKVALUEID=S2.STOCKVALUEID 
    AND (S.IS_CANCELLED='F' OR S.IS_CANCELLED IS NULL)
    AND IM.PURCHASEUNIT=U.UNITMASTID
    AND L.LOCDETAILSID=S.LOCID1 
    AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PUD.USERCREID) = LOWER(?) ))
    AND PM.PROJECTMASTID=? AND L.LOCDETAILSID=?
    GROUP BY PM.PROJID,L.LOCID,IM.ITEMID,IM.ITEMMASTERID,U.UNITID
    HAVING SUM(CASE WHEN S.PLUSORMINUS='p' THEN S.QTY ELSE -S.QTY END)>0
    ORDER BY PM.PROJID,L.LOCID,IM.ITEMID
  `,

    select_stock_issue_tolocation: `
    SELECT DISTINCT L.LOCDETAILSID, L.LOCID, L.LOCATIONTYPE, L.LOCDETAILSID as FLOCID
    FROM LOCDETAILS L 
    WHERE L.PROJID = ?
  `,

    select_stock_issue_refno: `
    SELECT DISTINCT b.omissuebasicid as OMISSUEBASICID, b.docid as DOCID, b.docdate as DOCUMENTDATE, IFNULL(d.appqty,0)-IFNULL(d.issuedqty,0) as REQUESTQTY,b.empid as EMPID,
    d.omissuedetailid as OMISSUEDETAILID
    FROM omissuebasic b
    JOIN omissuedetail d ON b.omissuebasicid = d.omissuebasicid
    WHERE b.branchid = ?
    AND b.flocid = ?
    AND b.tlocid = ?
    and d.itemid=?
    and b.appstatus = 'APPROVED'
    AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    AND (IFNULL(d.appqty, 0)-IFNULL(d.issuedqty, 0))>0
    ORDER BY b.docid
  `,

    select_stock_issue_boq_no: `
    SELECT tenderboqdetailid AS tenderboqdetailid, boqqty AS boqqty, workdqty AS workdqty, boqun AS boqun, boqalias AS boqalias FROM (
    SELECT tb.tenderboqdetailid AS tenderboqdetailid, tb.boqqty AS boqqty, tb.boqun AS boqun, tb.boqalias AS boqalias, SUM(d.boqwdqty) AS workdqty
    FROM tenderboqdetail tb, dmsbasic d
    WHERE tb.tenderboqdetailid = d.tenderboqdetailid
    AND d.projid = ?
    GROUP BY tb.tenderboqdetailid, tb.boqqty, tb.boqun, tb.boqalias
    ) a
    WHERE (IFNULL(boqqty, 0) - IFNULL(workdqty, 0)) > 0
    `,

    // ***********Approved today count fetch ****************
    select_inventory_approved_today_count: `
SELECT p.projectmastid AS PROJECTMASTID,p.projid AS PROJID,COUNT(DISTINCT g.grnbasicid) AS approved
FROM grnappdetail gp
JOIN grnbasic g ON gp.grnbasicid = g.grnbasicid
JOIN projectmast p ON p.projectmastid = g.projid
JOIN workstatus w ON p.workstatus = w.workstatusid
LEFT JOIN prjuserdetail pu 
       ON pu.projectmastid = p.projectmastid
       AND LOWER(pu.usercreid) = LOWER(?)
WHERE w.pworkstatusid = 'OG'
  AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
  AND gp.vstatus = 'YES'
  AND DATE(substr(gp.approvedon,7,4) || '-' ||
           substr(gp.approvedon,4,2) || '-' ||
           substr(gp.approvedon,1,2)) = DATE('now')
  AND (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
      ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      AND LOWER(pu.usercreid) = LOWER(?)
    )
  )
GROUP BY p.projectmastid, p.projid
`,

    select_inventort_approved_today: `
SELECT
  grnbasicid,projid,grnno,grndate,supplier,vehicleno,pono,approvedby,COUNT(item) AS totnomitem,SUM(amount) AS totamount
FROM (
  SELECT g.grnbasicid,p.projid,g.docid AS grnno,g.docdate AS grndate,pm.partyid AS supplier,i.itemid AS item,gd.qty,gd.accqty,gd.rate,gd.amount,
    g.vchno AS vehicleno,g.modeoftransports,g.drivername,g.drivermobile,g.owner_name,g.registration_date, gd.refdno AS pono,gp.approvedby
  FROM grnappdetail gp
  JOIN grnbasic g ON gp.grnbasicid = g.grnbasicid
  JOIN grndetail gd ON g.grnbasicid = gd.grnbasicid
  JOIN projectmast p ON p.projectmastid = g.projid
  JOIN workstatus w ON p.workstatus = w.workstatusid
  LEFT JOIN prjuserdetail pu 
         ON pu.projectmastid = p.projectmastid
         AND LOWER(pu.usercreid) = LOWER(?)
  JOIN partymast pm ON g.partyid = pm.partymastid
  JOIN itemmaster i ON gd.itemid = i.itemmasterid
  WHERE w.pworkstatusid = 'OG'
    AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
    AND gp.vstatus = 'YES'
    AND DATE(substr(gp.approvedon,7,4) || '-' || substr(gp.approvedon,4,2) || '-' || substr(gp.approvedon,1,2)) = DATE('now')
    AND p.projectmastid = ?
    AND (
      ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      OR (
        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)
      )
    )
)
GROUP BY grnbasicid,projid,grnno,grndate,supplier,vehicleno,pono,approvedby
`,

    select_inventory_await_approval: `
select
  grnbasicid,projid,grnno,grndate,supplier,vehicleno,count(*) as itemCount,
  sum(amount) as totalAmount,GROUP_CONCAT(pono, ', ') AS pono
from (
select g.grnbasicid, p.projid,g.docid as grnno,g.docdate as grndate,pm.partyid as supplier,i.itemid as item,
    gd.amount,g.vchno as vehicleno,gd.refdno as pono
 FROM grnbasic g 
    join grndetail gd on g.grnbasicid = gd.grnbasicid
    JOIN projectmast p ON p.projectmastid = g.projid
    JOIN workstatus w ON p.workstatus = w.workstatusid
    join grnappdetail gp ON gp.grnbasicid = g.grnbasicid
AND gp.vstatus = 'NO'
   LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    join itemmaster i on gd.itemid = i.itemmasterid
    join partymast pm on g.partyid = pm.partymastid
    WHERE w.pworkstatusid = 'OG'
    AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
    and G.APPROVALSTATUS='PENDING'
    and p.projectmastid=?
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pu.usercreid) = LOWER(?)
                )
            )) group by
  grnbasicid, projid, grndate,supplier,grnno, vehicleno
`,
    /********************  awaiting approval count filter**********************/
    select_awaiting_approval_filter: `
 SELECT COUNT(gp.grnappdetailid) AS pending,p.projid,p.projectmastid 
    FROM grnappdetail gp
    JOIN grnbasic g ON gp.grnbasicid = g.grnbasicid
    JOIN projectmast p ON p.projectmastid = g.projid
    JOIN workstatus w ON p.workstatus = w.workstatusid
    LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    WHERE w.pworkstatusid = 'OG'
    and p.workstatus=1669617783395
    AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
    and gp.vstatus = 'NO'
    AND (
                ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pu.usercreid) = LOWER(?)
                )
            )           
    group by p.projid,p.projectmastid          
        `,
    /********************  po arrival today project filter **********************/
    select_po_arrival_today: `
SELECT 
    COUNT(DISTINCT po.pobasicid) AS tpo,
    p.projid,
    p.projectmastid 
FROM pobasic po
JOIN projectmast p ON p.projectmastid = po.projid
JOIN workstatus w ON p.workstatus = w.workstatusid
LEFT JOIN prjuserdetail pu 
    ON pu.projectmastid = p.projectmastid 
    AND LOWER(pu.usercreid) = LOWER(?)

WHERE w.pworkstatusid = 'OG'
AND (po.is_cancelled = 'F' OR po.is_cancelled IS NULL)
AND DATE(po.poduedate) = DATE('now','localtime')   -- 🔥 ADD THIS

AND (
    ? IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
        ? NOT IN ('GMT ROLE','AGM ROLE','GMO ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)
    )
)

GROUP BY p.projid, p.projectmastid
`,

    // **********************Site Expenses*********************

    /********************  pending count *******************/


//     select_exec_pending_count: `
// SELECT COUNT(DPBASICID) PENDING FROM (
// SELECT DISTINCT DB.DPBASICID,DB.DOCID,DB.DOCDATE,DA.VSTATUS,DA.APPTYPE FROM DPBASIC DB
// JOIN DPDETAIL DD ON DB.DPBASICID=DD.DPBASICID
// JOIN DPAPPDETAIL DA ON DA.DPBASICID=DB.DPBASICID
// JOIN PROJECTMAST PM ON DB.PROJID=PM.PROJECTMASTID
// left join prjuserdetail pu on pu.projectmastid=PM.projectmastid and lower(pu.usercreid) = lower(:usercreid)
// WHERE DB.TRANSID='petty_bill_entry'
// AND DA.APPTYPE='APPROVED'
// AND DA.VSTATUS='NO'
// and pm.acccenter=1704681445524
// and pm.workstatus=1669617783395 
//  and ( :ROLENAME in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                         or (
//                             :ROLENAME not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                             and lower(pu.usercreid) = lower(:usercreid)
//                         )
//                     ))
// `,

    /********************  approved count *******************/
//     select_exec_approved_count: `
// SELECT COUNT(DPBASICID) APPROVED FROM (
// SELECT DISTINCT DB.DPBASICID,DB.DOCID,DB.DOCDATE,DA.VSTATUS,DA.APPTYPE FROM DPBASIC DB
// JOIN DPDETAIL DD ON DB.DPBASICID=DD.DPBASICID
// JOIN DPAPPDETAIL DA ON DA.DPBASICID=DB.DPBASICID
// JOIN PROJECTMAST PM ON DB.PROJID=PM.PROJECTMASTID
// left join prjuserdetail pu on pu.projectmastid=PM.projectmastid and lower(pu.usercreid) = lower(:usercreid)
// WHERE DB.TRANSID='petty_bill_entry'
// AND DA.APPTYPE='APPROVED'
// AND DA.VSTATUS='YES'
// and pm.acccenter=1704681445524
// and pm.workstatus=1669617783395 
//  and ( :ROLENAME in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                         or (
//                             :ROLENAME not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                             and lower(pu.usercreid) = lower(:usercreid)
//                         )
//                     ))
// `,
    /********************  rejected count *******************/
//     select_exec_rejected_count: `
// SELECT COUNT(DPBASICID) REJECTED FROM (
// SELECT DISTINCT DB.DPBASICID,DB.DOCID,DB.DOCDATE,DA.VSTATUS,DA.APPTYPE FROM DPBASIC DB
// JOIN DPDETAIL DD ON DB.DPBASICID=DD.DPBASICID
// JOIN DPAPPDETAIL DA ON DA.DPBASICID=DB.DPBASICID
// JOIN PROJECTMAST PM ON DB.PROJID=PM.PROJECTMASTID
// left join prjuserdetail pu on pu.projectmastid=PM.projectmastid and lower(pu.usercreid) = lower(:usercreid)
// WHERE DB.TRANSID='petty_bill_entry'
// AND DA.APPTYPE='APPROVED'
// AND DA.VSTATUS='REJECTED'
// and pm.acccenter=1704681445524
// and pm.workstatus=1669617783395 
//  and ( :ROLENAME in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                         or (
//                             :ROLENAME not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                             and lower(pu.usercreid) = lower(:usercreid)
//                         )
//                     ))
// `,
    /**********************  BUDGET PENDING **********************/
//     select_exec_budget_pending: `
// select count(distinct ue.unplanexpbasicid) pending from unplanexpbasic ue
// join unplanexpdetail ed on ue.unplanexpbasicid=ed.unplanexpbasicid
// join unexpappdetail ea on ue.unplanexpbasicid=ea.unplanexpbasicid
// join projectmast pm on ue.projid=pm.projectmastid
// left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(:usercreid)
// join (select max(appsequence) appsequence,unplanexpbasicid from unexpappdetail 
// group by unplanexpbasicid) a on a.unplanexpbasicid=ea.unplanexpbasicid and a.appsequence=ea.appsequence
// where ue.is_cancelled='F'
// and pm.acccenter=1704681445524
// and pm.workstatus=1669617783395
// and ea.apptype='APPROVED'
// and ea.vstatus='NO'
// and ( :rolename in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                         or (
//                             :rolename not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                             and lower(pu.usercreid) = lower(:usercreid)
//                         )
//                     )      
// `,
    /**********************  BUDGET APPROVED **********************/
//     select_exec_budget_approved: `
// select count(distinct ue.unplanexpbasicid) approved from unplanexpbasic ue
// join unplanexpdetail ed on ue.unplanexpbasicid=ed.unplanexpbasicid
// join unexpappdetail ea on ue.unplanexpbasicid=ea.unplanexpbasicid
// join projectmast pm on ue.projid=pm.projectmastid
// left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(:usercreid)
// join (select max(appsequence) appsequence,unplanexpbasicid from unexpappdetail 
// group by unplanexpbasicid) a on a.unplanexpbasicid=ea.unplanexpbasicid and a.appsequence=ea.appsequence
// where ue.is_cancelled='F'
// and pm.acccenter=1704681445524
// and pm.workstatus=1669617783395
// and ea.apptype='APPROVED'
// and ea.vstatus='YES'
// and ( :rolename in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                         or (
//                             :rolename not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                             and lower(pu.usercreid) = lower(:usercreid)
//                         )
//                     )
                    
// `,
    /**********************  BUDGET REJECTED  **********************/

//     select_exec_budget_rejected: `
// select count(distinct ue.unplanexpbasicid) rejected from unplanexpbasic ue
// join unplanexpdetail ed on ue.unplanexpbasicid=ed.unplanexpbasicid
// join unexpappdetail ea on ue.unplanexpbasicid=ea.unplanexpbasicid
// join projectmast pm on ue.projid=pm.projectmastid
// left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(:usercreid)
// join (select max(appsequence) appsequence,unplanexpbasicid from unexpappdetail 
// group by unplanexpbasicid) a on a.unplanexpbasicid=ea.unplanexpbasicid and a.appsequence=ea.appsequence
// where ue.is_cancelled='F'
// and pm.acccenter=1704681445524
// and pm.workstatus=1669617783395
// and ea.apptype='APPROVED'
// and ea.vstatus='REJECTED'
// and ( :rolename in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                         or (
//                             :rolename not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                             and lower(pu.usercreid) = lower(:usercreid)
//                         )
//                     ) 			
						
// 	`,

//     select_exec_total_amount: `
// select COUNT(BR.SEBRBASICID) TOTAL,SUM(totamt) TOTALAMOUNT from sebrbasic br
// JOIN PROJECTMAST PM ON br.PROJID=PM.PROJECTMASTID
// left join prjuserdetail pu on pu.projectmastid=PM.projectmastid and lower(pu.usercreid) = lower(:usercreid)
// where br.is_cancelled='F'
// and pm.acccenter=1704681445524
// and pm.workstatus=1669617783395
// and ( :ROLENAME in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                         or (
//                             :ROLENAME not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
//                             and lower(pu.usercreid) = lower(:usercreid)
//                         )
//                     )					
					
// 	`	,

    Select_Daybook_ReportCard_Data: `
    select count(distinct db.dpbasicid) as totalentry,sum(db.NETAMT) as totalamt
    from dpbasic db
    join dpdetail dd on db.dpbasicid=dd.dpbasicid
    join dpappdetail da on da.dpbasicid=db.dpbasicid
    join projectmast pm on db.projid=pm.projectmastid
    join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
    group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join BUDGETSUBCAT BS on db.EXPCAT=BS.BUDGETSUBCATID
    join euser eu on lower(db.created_by)=lower(eu.username)
    where db.transid='petty_bill_entry'
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and db.is_cancelled='F' 
    and date(db.docdate)=?
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            or (
                                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                and lower(pu.usercreid) = lower(?)
                            )
                        )
  `,

    Select_Daybook_ReportList: `
    select db.dpbasicid,db.docid,db.docdate,pm.projid,db.netamt amount,bs.subcategory,GROUP_CONCAT(dd.eitemid, ',') AS eitemids,
    eu.firstname,db.created_on,bc.bcategory,GROUP_CONCAT(dd.itemremark, ',') AS itemremark
    from dpbasic db
    join dpdetail dd on db.dpbasicid=dd.dpbasicid
    join dpappdetail da on da.dpbasicid=db.dpbasicid
    join projectmast pm on db.projid=pm.projectmastid
    join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
    group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat=bs.budgetsubcatid
    join budgetcat bc on db.budgetcat=bc.budgetcatid
    join euser eu on lower(db.created_by)=lower(eu.username)
    where db.transid='petty_bill_entry'
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and db.is_cancelled='F' 
    and date(db.docdate)=?
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            or (
                                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                and lower(pu.usercreid) = lower(?)
                            )
                        ) GROUP BY db.dpbasicid,db.docid,db.docdate,pm.projid,db.netamt,bs.subcategory,eu.firstname,db.created_on,bc.bcategory
  `,

    Select_ExpenseRegister_ReportList: `
    SELECT db.dpbasicid, db.docid, db.docdate, pm.projid, db.netamt AS amount, bs.subcategory, dd.eitemids, dd.itemremarks,eu.firstname, db.created_on, bc.bcategory,
    da.apptype, da.approvedby, da.approvedon, da.arolename, db.typesofpay
    FROM dpbasic db
    JOIN projectmast pm  ON db.projid = pm.projectmastid
    JOIN budgetsubcat bs  ON db.expcat = bs.budgetsubcatid
    JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
    JOIN euser eu  ON db.created_by = eu.username
    JOIN (SELECT dpbasicid, GROUP_CONCAT(eitemid, ',') AS eitemids, GROUP_CONCAT(itemremark, ',') AS itemremarks
            FROM dpdetail GROUP BY dpbasicid) dd ON db.dpbasicid = dd.dpbasicid
    JOIN (SELECT d.dpbasicid, MAX(d.appsequence) AS appsequence FROM dpappdetail d
          JOIN (SELECT dpbasicid, MAX(appsequence) AS maxseq FROM dpappdetail GROUP BY dpbasicid ) x ON x.dpbasicid = d.dpbasicid
            WHERE d.vstatus = 'YES'
            AND d.appsequence < x.maxseq
            GROUP BY d.dpbasicid
    ) a ON a.dpbasicid = db.dpbasicid
    JOIN dpappdetail da ON da.dpbasicid = a.dpbasicid AND da.appsequence = a.appsequence
    LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND lower(pu.usercreid) = lower(?)
    WHERE db.transid = 'petty_bill_entry'
    AND pm.acccenter = 1704681445524
    AND pm.workstatus = 1669617783395
    AND db.is_cancelled = 'F'
    AND pm.projectmastid = ?
    and date(db.docdate) between ? and ?
    AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
              ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
              and lower(pu.usercreid) = lower(?)
            )
    
           )
            `,

    //     select_vehicle_entry_grn: `
    //   SELECT 
    //     UNIQUE_ID,
    //     NUMBER_PLATE,
    //     VTYPE,
    //     CREATED_AT,
    //     vehicletype,
    //     grntype,
    //     flag,
    //     COUNT(NUMBER_PLATE) OVER (PARTITION BY NUMBER_PLATE) AS totalvisit
    // FROM (
    //     SELECT 
    //         UNIQUE_ID,
    //         NUMBER_PLATE,
    //         VTYPE,
    //         CREATED_AT,
    //         CASE 
    //             WHEN VTYPE = 0 THEN 'Four Wheeler' 
    //             ELSE 'Two Wheeler' 
    //         END AS vehicletype,
    //         CASE 
    //             WHEN VTYPE = 0 THEN 'GRN' 
    //             ELSE 'Non-GRN' 
    //         END AS grntype,
    //         flag
    //     FROM VEHICLEHISTORY
    // ) sub
    // WHERE (flag = 0 OR flag IS NULL)
    // AND (grntype = ? OR ? = 'All Status')
    // AND (vehicletype = ? OR ? = 'All Types')
    //     `,

    select_vehicle_entry_grn: `
  select
        unique_id,
        number_plate,
        vtype,
        created_at,
        vehicletype,
        grntype,
        flag,
        count(number_plate) over (partition by number_plate) as totalvisit,registration_date,owner_name,vehicle_category,permanent_address,
        verified_status
        from (
            select distinct
                unique_id,
                number_plate,
                vtype,
                created_at,
                case
                    when vtype = 0 then 'Four Wheeler'
                    else 'Two Wheeler'
                end as vehicletype,
                vhcls_status grntype,
                flag,b.registration_date,b.owner_name,b.vehicle_category,b.permanent_address,
                case when upper(a.vehicle_status)=upper('YES') then 'This Vehicle Not Verified With Vahan' else '' end verified_status
            from vehiclehistory a
           left join vehicle_rc_details b  on a.number_plate=b.rc_number
        ) sub
        where (flag = 0 or flag is null)
        and (grntype = ? or ? = 'All Status')
        and (vehicletype = ? or ? = 'All Types')
    `,


    select_vehicle_entry_dash_status: `
 select
count(unique_id) total,sum(case when grntype='NON-GRN'  then 1 else 0 end) nongrn,
sum(case when grntype='GRN'  then 1 else 0 end) grn, sum(case WHEN DATE(created_at) = DATE('now')  then 1 else 0 end) todayvisit
from (
select DISTINCT
            unique_id,
                created_at,
                vhcls_status grntype
from vehiclehistory a
left join vehicle_rc_details b  on a.number_plate=b.rc_number
        ) sub
    `,

    
    select_vehicle_entry_grn_detail: `
SELECT DISTINCT 
    NUMBER_PLATE,
    vehicletype,
    grntype,
    COUNT(NUMBER_PLATE) OVER (
        PARTITION BY NUMBER_PLATE, vehicletype, grntype
    ) AS totalvisit,
    DATE(
        MAX(CREATED_AT) OVER (
            PARTITION BY NUMBER_PLATE, vehicletype, grntype
        )
    ) AS lastdate
FROM (
    SELECT 
        UNIQUE_ID,
        NUMBER_PLATE,
        VTYPE,
        CREATED_AT,
        CASE 
            WHEN VTYPE = 0 THEN 'Four Wheeler' 
            ELSE 'Two Wheeler' 
        END AS vehicletype,
        CASE 
            WHEN VTYPE = 0 THEN 'GRN' 
            ELSE 'Non-GRN' 
        END AS grntype,
        flag
    FROM VEHICLEHISTORY
) sub
WHERE (flag = 0 OR flag IS NULL)
AND number_plate = ?
AND grntype = ?
AND vehicletype = ?
    `,

    Select_Rental_Item_Wise_List: `
    SELECT supplier, activityid, fromdate, todate, sitecode, wotype, supplierMobile, projid
    FROM (
        SELECT p.partyid AS supplier,
            i.activityid AS activityid,
            d.wofrom AS fromdate,
            d.woto AS todate,
            pm.sitecode AS sitecode,
            b.wotype AS wotype,
            p.mobile AS supplierMobile,
            pm.projid AS projid
        FROM serpobasic b
        JOIN serpodetails d ON b.serpobasicid = d.serpobasicid
        JOIN activitymaster i ON i.activitymasterid = d.serviceid
        JOIN partymast p ON p.partymastid = b.partyid
        JOIN projectmast pm ON pm.projectmastid = b.projid
        LEFT JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid
            AND UPPER(pd.usercreid) = UPPER(?)
        WHERE b.amendment = 0
            AND b.is_cancelled = 'F'
            AND (p.partyid = ? OR ? = 'ALL VENDORS')
            AND b.transid = 'service_po'
            AND (
                ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
                    AND LOWER(pd.usercreid) = LOWER(?)
                )
            )
            AND LOWER(i.activityid) LIKE '%' || LOWER(?) || '%'
            AND d.woto IS NOT NULL
        UNION
        SELECT p.partyid AS supplier,
            i.activityid AS activityid,
            d.wofrom AS fromdate,
            d.woto AS todate,
            pm.sitecode AS sitecode,
            b.wotype AS wotype,
            p.mobile AS supplierMobile,
            pm.projid AS projid
        FROM serpobasic b
        JOIN serpodetails d ON b.serpobasicid = d.serpobasicid
        JOIN activitymaster i ON i.activitymasterid = d.serviceid
        JOIN partymast p ON p.partymastid = b.partyid
        JOIN projectmast pm ON pm.projectmastid = b.projid
        LEFT JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid
            AND UPPER(pd.usercreid) = UPPER(?)
        WHERE b.amendment = 0
            AND b.is_cancelled = 'F'
            AND (p.partyid = ? OR ? = 'ALL VENDORS')
            AND b.transid = 'work_order_amendment_entry'
            AND (
                ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
                    AND LOWER(pd.usercreid) = LOWER(?)
                )
            )
            AND LOWER(i.activityid) LIKE '%' || LOWER(?) || '%'
            AND d.woto IS NOT NULL
    ) a
    ORDER BY todate DESC
        `,

    Select_Rental_Item_Wise_Details: `
        SELECT supplier, activityid, fromdate, todate, sitecode, wotype, supplierMobile, projid
        FROM (
            SELECT p.partyid AS supplier,
                i.activityid AS activityid,
                d.wofrom AS fromdate,
                d.woto AS todate,
                pm.sitecode AS sitecode,
                b.wotype AS wotype,
                p.mobile AS supplierMobile,
                pm.projid AS projid
            FROM serpobasic b
            JOIN serpodetails d ON b.serpobasicid = d.serpobasicid
            JOIN activitymaster i ON i.activitymasterid = d.serviceid
            JOIN partymast p ON p.partymastid = b.partyid
            JOIN projectmast pm ON pm.projectmastid = b.projid
            LEFT JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid
                AND UPPER(pd.usercreid) = UPPER(?)
            WHERE b.amendment = 0
                AND b.is_cancelled = 'F'
                AND (p.partyid = ? OR ? = 'ALL VENDORS')
                AND b.transid = 'service_po'
                AND (
                    ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
                        AND LOWER(pd.usercreid) = LOWER(?)
                    )
                )
                and lower (i.activityid)=lower(?) 
                AND d.woto IS NOT NULL
            UNION
            SELECT p.partyid AS supplier,
                i.activityid AS activityid,
                d.wofrom AS fromdate,
                d.woto AS todate,
                pm.sitecode AS sitecode,
                b.wotype AS wotype,
                p.mobile AS supplierMobile,
                pm.projid AS projid
            FROM serpobasic b
            JOIN serpodetails d ON b.serpobasicid = d.serpobasicid
            JOIN activitymaster i ON i.activitymasterid = d.serviceid
            JOIN partymast p ON p.partymastid = b.partyid
            JOIN projectmast pm ON pm.projectmastid = b.projid
            LEFT JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid
                AND UPPER(pd.usercreid) = UPPER(?)
            WHERE b.amendment = 0
                AND b.is_cancelled = 'F'
                AND (p.partyid = ? OR ? = 'ALL VENDORS')
                AND b.transid = 'work_order_amendment_entry'
                AND (
                    ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
                        AND LOWER(pd.usercreid) = LOWER(?)
                    )
                )
                and lower (i.activityid)=lower(?) 
                AND d.woto IS NOT NULL
        ) a
        ORDER BY todate DESC
            `,

    select_itemwise_vendor_list: `
            select pm.partymastid as partymastid,pm.partyid as partyid
            from partymast pm
            where (pm.ACTIVEYN='YES' or pm.activeyn='NO' AND INACTIVEDATE >= date('now'))
            and pm.partycat in('SUPPLIER','TRANSPORTER')
            and pm.IS_CANCELLED='F'
            union
            select 1,'ALL VENDORS'
            order by 1
            `,


    select_inventory_pending_grns_item_list: `
        select po.pobasicid,p.projid, po.docid pono,po.docdate podate,pm.partyid supplier,i.itemid item,D.QTY,D.RATE,d.AMOUNT,
        (ifnull(d.grnqty,0) + ifnull(d.shclqty,0)) grnqty,D.QTY-(ifnull(d.grnqty,0) + ifnull(d.shclqty,0)) pendingqty,pm.mobile as ownermobile
        FROM pobasic po
        JOIN podetail d     ON po.pobasicid = d.pobasicid
        JOIN projectmast p  ON p.projectmastid = po.projid
        JOIN workstatus w   ON p.workstatus = w.workstatusid
        LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
        JOIN partymast pm on po.partyid=pm.partymastid
        JOIN itemmaster i on D.ITEMID=I.ITEMMASTERID
        WHERE w.pworkstatusid = 'OG'
        AND (po.is_cancelled = 'F' OR po.is_cancelled IS NULL)
        AND d.QTY-(d.grnqty + d.shclqty)>0
        AND po.pobasicid=?
            AND (
                    ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        AND LOWER(pu.usercreid) = LOWER(?)
                    )
                )
    `,


    Select_GRN_Employee_Dropdown: `
        select e.empmastid,e.empid,e.empname
        from empmast e,dddetail d,prjuserdetail p,emplogindetails el
        where d.dddetailid=e.empdesign
        and e.empmastid=el.empmastid
        and el.loginid=p.usercreid
        and e.eactive='YES'
        and p.projectmastid=?
        union
        select e.empmastid,e.empid,e.empname
        from empmast e,dddetail d
        where d.dddetailid=e.empdesign
        and e.eactive='YES'
        and e.projid=?
    `,

    select_inventory_po_arrived_tdy_item_List: `
        SELECT pobasicid,projid, pono, podate,supplier, COUNT(item) AS totnomitem,createdby,created_on, PODUEDATE
    FROM (
    SELECT b.pobasicid,p.projid, b.docid pono, b.docdate podate,pm.partyid supplier, i.itemid AS item, e.firstname AS createdby,b.created_on,d.QTY poqty,d.RATE,d.AMOUNT,
        (d.grnqty + d.shclqty) agrnqty,d.QTY-(d.grnqty + d.shclqty) pendingqty,pm.mobile as ownermobile,b.PODUEDATE ,d.grnqty , d.shclqty
        FROM pobasic b
        JOIN podetail d ON b.pobasicid = d.pobasicid
        JOIN projectmast p ON p.projectmastid = b.projid
        JOIN workstatus w ON p.workstatus = w.workstatusid
        LEFT JOIN prjuserdetail pu 
            ON pu.projectmastid = p.projectmastid
            AND LOWER(pu.usercreid) = LOWER(?)
        JOIN partymast pm ON b.partyid = pm.partymastid
        JOIN itemmaster i ON d.itemid = i.itemmasterid
        LEFT JOIN euser e ON e.username = b.created_by
        WHERE 
            b.transid IN ('purchase_order_entry_txview','purchase_order_amendment_entry')
            AND w.pworkstatusid = 'OG'
            AND p.workstatus = 1669617783395
            AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
            AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
            AND CAST(b.amendment AS signed) = 0
            and d.QTY-(d.grnqty + d.shclqty)>0
            AND p.projectmastid = ?
            AND (
                ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pu.usercreid) = LOWER(?)
                )
            ) ) a
    GROUP BY pobasicid, projid, pono, podate, supplier, createdby, created_on,PODUEDATE,grnqty ,shclqty
    order by a.PODUEDATE desc
    `,

    select_inventory_itemviewsreport_allsite: `
    select p.projectmastid,p.projid,p.projectdesc
        from projectmast p,prjuserdetail d
        where p.projectmastid=d.projectmastid
        and upper(d.usercreid)=upper(?)
        and p.projectactiveyn='YES'
        and p.is_cancelled='F'
        and p.acccenter=1704681445524
        and p.workstatus=1669617783395       
    `,

    select_inventory_itemviewsreport_itemgroup: `
    SELECT 1 AS IGDETAILID, 'ALL' AS SUBGROUP
    UNION
    SELECT IGDETAILID, SUBGROUP FROM IGDETAIL
    ORDER BY 1      
    `,

    select_inventory_itemviewsreport_items: `
    SELECT IM.ITEMMASTERID,IM.ITEMID FROM ITEMMASTER IM,IGDETAIL GM
    WHERE GM.IGDETAILID = IM.SUBGROUP
    AND (GM.SUBGROUP=? OR 'ALL'=?)
    AND (IM.ITEMMASTERID=? OR 'ALL'=?)
    AND IM.ACTIVEYN='YES'
    AND IM.IS_CANCELLED='F'
    UNION
    SELECT 1 AS ITEMMASTERID, 'ALL' AS ITEMID
    ORDER BY 1
    `,

    select_inventory_itemviewsreport_list_query: `
    SELECT SUM(STOCK) STOCK,SUM(EXPSTOCK) EXPSTOCK,ITEMID,(SUM(STOCK)+SUM(EXPSTOCK)) TOTAL
    FROM (
    SELECT SUM(CASE WHEN S.PLUSORMINUS = 'p' THEN S.QTY ELSE -S.QTY END) AS STOCK,0 EXPSTOCK,
    IM.ITEMID
    FROM STOCKVALUE S
    JOIN ITEMMASTER IM ON S.ITEMID = IM.ITEMMASTERID
    JOIN IGDETAIL GM ON GM.IGBASICID = IM.MAINGROUP AND GM.IGDETAILID = IM.SUBGROUP
    JOIN IGBASIC IB ON IB.IGBASICID = GM.IGBASICID AND IB.IGBASICID = IM.MAINGROUP
    JOIN PROJECTMAST PM ON PM.PROJECTMASTID=S.PROJID
    LEFT JOIN PRJUSERDETAIL PD ON PM.PROJECTMASTID = PD.PROJECTMASTID AND UPPER(PD.USERCREID) = UPPER(:USERCREID)
    WHERE (PM.PROJID = ? OR 'ALL PROJECTS' = ?)
    AND (GM.SUBGROUP = ? OR 'ALL' = ?)
    AND (IM.ITEMID = ? OR 'ALL'=?)
    AND DATE(S.DOCDATE)<=DATE(?)
    AND PM.ACCCENTER=1704681445524
    AND PM.WORKSTATUS=1669617783395
    GROUP BY IM.ITEMID
    UNION ALL
    SELECT  0 STOCK,SUM(PD.QTY-(PD.GRNQTY+PD.SHCLQTY) ),IM.ITEMID
    FROM PODETAIL PD
    JOIN POBASIC PO ON PO.POBASICID=PD.POBASICID
    JOIN ITEMMASTER IM ON PD.ITEMID=IM.ITEMMASTERID
    JOIN PROJECTMAST PM ON PM.PROJECTMASTID=PO.PROJID
    JOIN IGDETAIL GM ON GM.IGBASICID = IM.MAINGROUP AND GM.IGDETAILID = IM.SUBGROUP
    JOIN IGBASIC IB ON IB.IGBASICID = GM.IGBASICID AND IB.IGBASICID = IM.MAINGROUP
    LEFT JOIN PRJUSERDETAIL P ON PM.PROJECTMASTID = P.PROJECTMASTID AND  UPPER(P.USERCREID) = UPPER(:USERCREID)
    WHERE PD.QTY-(PD.GRNQTY+PD.SHCLQTY)>0
    AND PM.ACCCENTER=1704681445524
    AND PM.WORKSTATUS=1669617783395
    AND ( :ROLENAME IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (:ROLENAME NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')AND LOWER(P.USERCREID) = LOWER(:USERCREID)))
    AND PO.IS_CANCELLED='F'
    AND (PM.PROJID = ? OR 'ALL PROJECTS' = ?)
    AND (GM.SUBGROUP = ? OR 'ALL' = ?)
    AND (IM.ITEMID = ? OR 'ALL'=?)
    AND DATE(PO.DOCDATE)<=DATE(?)
    GROUP BY IM.ITEMID)A
    GROUP BY ITEMID
    ORDER BY 3
    `,

    select_inventory_dashboard_today_grn: `
    select ifnull(count(grnbasicid),0) todaygrn
    from (
    select b.grnbasicid,p.projid, b.docid pono, b.docdate podate, e.firstname as createdby,b.created_on,d.qty poqty,d.rate,d.amount
    from grnbasic b
    join grndetail  d on b.grnbasicid = d.grnbasicid
    join projectmast p on p.projectmastid = b.projid
    join workstatus w on p.workstatus = w.workstatusid
    left join prjuserdetail pu on pu.projectmastid = p.projectmastid and lower(pu.usercreid) = lower(?)
    join partymast pm on b.partyid = pm.partymastid
    left join euser e on e.username = b.created_by
    where  w.pworkstatusid = 'OG'
    and p.workstatus = 1669617783395
    and date(b.docdate)=date('now')
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))) a    
    `,

    select_inventory_dashboard_today_pos: `
    select ifnull(count(pobasicid),0) todaypo
    from (
    select b.pobasicid,p.projid, b.docid pono, b.docdate podate,pm.partyid supplier, i.itemid as item, e.firstname as createdby,b.created_on,d.qty poqty,d.rate,d.amount,
    (d.grnqty + d.shclqty) agrnqty,d.qty-(d.grnqty + d.shclqty) pendingqty,pm.mobile as ownermobile,b.poduedate ,d.grnqty , d.shclqty
    from pobasic b
    join podetail d on b.pobasicid = d.pobasicid
    join projectmast p on p.projectmastid = b.projid
    join workstatus w on p.workstatus = w.workstatusid
    left join prjuserdetail pu 
    on pu.projectmastid = p.projectmastid
    and lower(pu.usercreid) = lower(?)
    join partymast pm on b.partyid = pm.partymastid
    join itemmaster i on d.itemid = i.itemmasterid
    left join euser e on e.username = b.created_by
    where b.transid in ('purchase_order_entry_txview','purchase_order_amendment_entry')
    and w.pworkstatusid = 'OG'
    and p.workstatus = 1669617783395
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and cast(b.amendment as signed) = 0
    and date(b.poduedate)=date('now')
    and d.qty-(d.grnqty + d.shclqty)>0
    and (? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?))) ) a    
    `,

    select_inventory_dashboard_total_grn: `
    select ifnull(count(grnbasicid),0) totalgrn
    from (
    select b.grnbasicid
    from grnbasic b
    join projectmast p on p.projectmastid = b.projid
    join workstatus w on p.workstatus = w.workstatusid
    left join prjuserdetail pu 
    on pu.projectmastid = p.projectmastid
    and lower(pu.usercreid) = lower(?)
    join partymast pm on b.partyid = pm.partymastid
    left join euser e on e.username = b.created_by
    where  w.pworkstatusid = 'OG'
    and p.workstatus = 1669617783395
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))) a   
    `,

    select_inventory_dashboard_total_pos: `
    select ifnull(count(pobasicid),0) totalpo
    from (
    select b.pobasicid
    from pobasic b
    join projectmast p on p.projectmastid = b.projid
    join workstatus w on p.workstatus = w.workstatusid
    left join prjuserdetail pu 
    on pu.projectmastid = p.projectmastid
    and lower(pu.usercreid) = lower(?)
    join partymast pm on b.partyid = pm.partymastid
    left join euser e on e.username = b.created_by
    where b.transid in ('purchase_order_entry_txview')
    and w.pworkstatusid = 'OG'
    and p.workstatus = 1669617783395
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?))) ) a   
    `,

    select_inventory_dashboard_today_grn_project_count: `
    SELECT p.projectmastid AS PROJECTMASTID, p.projid AS PROJID, COUNT(DISTINCT b.grnbasicid) AS approved
    FROM grnbasic b
    JOIN grndetail d ON b.grnbasicid = d.grnbasicid
    JOIN projectmast p ON p.projectmastid = b.projid
    JOIN workstatus w ON p.workstatus = w.workstatusid
    LEFT JOIN prjuserdetail pu ON pu.projectmastid = p.projectmastid AND LOWER(pu.usercreid) = LOWER(?)
    JOIN partymast pm ON b.partyid = pm.partymastid
    WHERE w.pworkstatusid = 'OG'
    AND p.workstatus = 1669617783395
    AND DATE(b.docdate) = DATE('now')
    AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    AND (
      ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      OR (
        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)
      )
    )
    GROUP BY p.projectmastid, p.projid
    `,

    select_inventory_dashboard_today_grn_list: `
    SELECT
      grnbasicid, projid, grnno, grndate, supplier, vehicleno, pono, createdby,
      COUNT(item) AS totnomitem, SUM(amount) AS totamount
    FROM (
      SELECT
        g.grnbasicid, p.projid, g.docid AS grnno, g.docdate AS grndate,
        pm.partyid AS supplier, i.itemid AS item, gd.qty, gd.rate, gd.amount,
        g.vchno AS vehicleno, gd.refdno AS pono, e.firstname AS createdby
      FROM grnbasic g
      JOIN grndetail gd ON g.grnbasicid = gd.grnbasicid
      JOIN projectmast p ON p.projectmastid = g.projid
      JOIN workstatus w ON p.workstatus = w.workstatusid
      LEFT JOIN prjuserdetail pu
        ON pu.projectmastid = p.projectmastid
        AND LOWER(pu.usercreid) = LOWER(?)
      JOIN partymast pm ON g.partyid = pm.partymastid
      JOIN itemmaster i ON gd.itemid = i.itemmasterid
      LEFT JOIN euser e ON LOWER(e.username) = LOWER(g.created_by)
      WHERE w.pworkstatusid = 'OG'
      AND p.workstatus = 1669617783395
      AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
      AND DATE(g.docdate) = DATE('now')
      AND p.projectmastid = ?
      AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
          ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          AND LOWER(pu.usercreid) = LOWER(?)
        )
      )
    )
    GROUP BY grnbasicid, projid, grnno, grndate, supplier, vehicleno, pono, createdby
    `,

    select_inventory_dashboard_total_po_list: `
    select b.pobasicid,p.projid, b.docid pono, b.docdate podate,pm.partyid supplier, 
    count(i.itemid) as item, e.firstname as createdby,b.created_on
    from pobasic b
    join podetail d on b.pobasicid = d.pobasicid
    join projectmast p on p.projectmastid = b.projid
    join workstatus w on p.workstatus = w.workstatusid
    left join prjuserdetail pu on pu.projectmastid = p.projectmastid
    and lower(pu.usercreid) = lower(?)
    join partymast pm on b.partyid = pm.partymastid
    join itemmaster i on d.itemid = i.itemmasterid
    left join euser e on e.username = b.created_by
    where b.transid in ('purchase_order_entry_txview','purchase_order_amendment_entry')
    and w.pworkstatusid = 'OG'
    and p.workstatus = 1669617783395
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and p.projid=?
    and (? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))
    group by b.pobasicid,p.projid, b.docid , b.docdate,pm.partyid , e.firstname ,b.created_on
    `,

    select_inventory_dashboard_total_po_project_count: `
    select count(b.pobasicid) count,p.projid
    from pobasic b
    join projectmast p on p.projectmastid = b.projid
    join workstatus w on p.workstatus = w.workstatusid
    left join prjuserdetail pu on pu.projectmastid = p.projectmastid
    and lower(pu.usercreid) = lower(?)
    join partymast pm on b.partyid = pm.partymastid
    left join euser e on e.username = b.created_by
    where b.transid in ('purchase_order_entry_txview')
    and w.pworkstatusid = 'OG'
    and p.workstatus = 1669617783395
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))
    group by p.projid
    `,

    select_inventory_total_po_item_list: `
        select po.pobasicid,p.projid, po.docid pono,po.docdate podate,pm.partyid supplier,i.itemid item,D.QTY,D.RATE,d.AMOUNT,
        (ifnull(d.grnqty,0) + ifnull(d.shclqty,0)) grnqty,D.QTY-(ifnull(d.grnqty,0) + ifnull(d.shclqty,0)) pendingqty,pm.mobile as ownermobile
        FROM pobasic po
        JOIN podetail d     ON po.pobasicid = d.pobasicid
        JOIN projectmast p  ON p.projectmastid = po.projid
        JOIN workstatus w   ON p.workstatus = w.workstatusid
        LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
        JOIN partymast pm on po.partyid=pm.partymastid
        JOIN itemmaster i on D.ITEMID=I.ITEMMASTERID
        WHERE w.pworkstatusid = 'OG'
        AND (po.is_cancelled = 'F' OR po.is_cancelled IS NULL)
        AND po.pobasicid=?
            AND (
                    ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    OR (
                        ? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        AND LOWER(pu.usercreid) = LOWER(?)
                    )
                )
    `,

    select_inventory_dashboard_total_grn_project_count: `
    SELECT SUM(APPROVED) APPROVED,PROJECTMASTID,PROJID FROM (
    SELECT P.PROJECTMASTID AS PROJECTMASTID, P.PROJID AS PROJID, COUNT(DISTINCT B.GRNBASICID) AS APPROVED,D.REFDNO
    FROM GRNBASIC B
    JOIN GRNDETAIL D ON B.GRNBASICID = D.GRNBASICID
    JOIN PROJECTMAST P ON P.PROJECTMASTID = B.PROJID
    JOIN WORKSTATUS W ON P.WORKSTATUS = W.WORKSTATUSID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = P.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    JOIN PARTYMAST PM ON B.PARTYID = PM.PARTYMASTID
    WHERE W.PWORKSTATUSID = 'OG'
    AND P.WORKSTATUS = 1669617783395
    AND (B.IS_CANCELLED = 'F' OR B.IS_CANCELLED IS NULL)
    AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PU.USERCREID) = LOWER(?)))
    GROUP BY P.PROJECTMASTID, P.PROJID,D.REFDNO)
    GROUP BY PROJECTMASTID,PROJID
    `,

    select_inventory_dashboard_total_grn_list: `
    SELECT
      grnbasicid, projid, grnno, grndate, supplier, vehicleno, pono, createdby,
      COUNT(item) AS totnomitem, SUM(amount) AS totamount
    FROM (
      SELECT
        g.grnbasicid, p.projid, g.docid AS grnno, g.docdate AS grndate,
        pm.partyid AS supplier, i.itemid AS item, gd.qty, gd.rate, gd.amount,
        g.vchno AS vehicleno, gd.refdno AS pono, e.firstname AS createdby
      FROM grnbasic g
      JOIN grndetail gd ON g.grnbasicid = gd.grnbasicid
      JOIN projectmast p ON p.projectmastid = g.projid
      JOIN workstatus w ON p.workstatus = w.workstatusid
      LEFT JOIN prjuserdetail pu
        ON pu.projectmastid = p.projectmastid
        AND LOWER(pu.usercreid) = LOWER(?)
      JOIN partymast pm ON g.partyid = pm.partymastid
      JOIN itemmaster i ON gd.itemid = i.itemmasterid
      LEFT JOIN euser e ON LOWER(e.username) = LOWER(g.created_by)
      WHERE w.pworkstatusid = 'OG'
      AND p.workstatus = 1669617783395
      AND (g.is_cancelled = 'F' OR g.is_cancelled IS NULL)
      AND p.projectmastid = ?
      AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
          ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          AND LOWER(pu.usercreid) = LOWER(?)
        )
      )
    )
    GROUP BY grnbasicid, projid, grnno, grndate, supplier, vehicleno, pono, createdby
    `,

    force_sync_hindrance_task_post: `
    SELECT HINDRANCE_TASK_CREATE_POSTID, localtransid, docdate, created_by, created_on, jobdetails,
      latitude, longitude, projid, billno, taskdelcat, taskdelspcat, taskdescription, remarks, duedate,
      cusname, tsequence, talltodetailrow, fullname, mobilenumber, allocatedto, syncstatus, lastsynced
    FROM HINDRANCE_TASK_CREATE_POST
    WHERE syncstatus = 0
    `,
    force_sync_hindrance_task_document_post: `
    SELECT HINDRANCE_TASK_CREATE_DOCUMENT_POSTID, localtransid, docupload, docuploadfilename, docdesc,
      syncstatus, lastsynced
    FROM HINDRANCE_TASK_CREATE_DOCUMENT_POST
    WHERE syncstatus = 0
    `,
    force_sync_hindrance_task_update_post: `
    SELECT HINDRANCE_TASK_UPDATE_POSTID, localtransid, docdate, taskdelcat, taskdelspcat, taskdescription,
      remarks, duedate, cusname, tallbasicid, tsequence, talltodetailrow, fullname, mobilenumber,
      allocatedto, syncstatus, lastsynced
    FROM HINDRANCE_TASK_UPDATE_POST
    WHERE syncstatus = 0
    `,

    select_MD_dashboardstats: `
        SELECT IFNULL(SUM(IF(RECEIVEYN='In Follow Up',1,0)),0) AS pendingBills,IFNULL(SUM(IF(RECEIVEYN='Received',1,0)),0) as clearedBills,
        IFNULL(SUM(IF(RECEIVEYN='In Follow Up',REALISATIONAMT,0)),0) as pendingAmount,
        IFNULL(SUM(IF(RECEIVEYN='Received',REALISATIONAMT,0)),0) as clearedAmount,
        (SELECT COUNT(ESCALATEMDID)
        FROM ESCALATEMD m
        join projectmast p on p.projectmastid=m.projid and p.acccenter=1704681445524
        join billtargetcore bt on p.projectmastid = bt.projid and bt.is_cancelled='F' and bt.receiveyn<>'Received'
        join projbillmast pb on pb.projbillmastid=bt.billno and pb.projectmastid=p.projectmastid and pb.billno=m.billno
        WHERE (
                ? IN ('MD ROLE')
                OR (
                    ? NOT IN ('MD ROLE')
                    AND LOWER(CREATED_BY) = LOWER(?)
                )
            )) as escalatedCases,
        (SELECT COUNT(DISTINCT TALLTODETAILID) from tallbasic tb
        JOIN talltodetail td on tb.tallbasicid = td.tallbasicid
        JOIN taskflowcore tf on tf.upstream_txview_ref_id = td.talltodetailid
        JOIN projectmast pm on tb.projid = pm.projectmastid AND pm.acccenter=1704681445524
        JOIN projbillmast p on p.PROJECTMASTID=pm.PROJECTMASTID and tb.BILLNO=p.BILLNO
        JOIN billtargetcore bt on tb.projid = bt.projid and p.PROJBILLMASTID=bt.BILLNO and bt.is_cancelled='F' and bt.receiveyn<>'Received'
        LEFT JOIN prjuserdetail pud ON pud.projectmastid = pm.projectmastid and lower(pud.usercreid) = lower(?)
        WHERE UPPER(tb.jobtype)='BILL REQUISITES' AND COALESCE(tf.taskstatus,'') <> ''
        AND tb.is_cancelled='F'
        AND (PM.PROJID=? OR ?='All Projects')
        AND (
                ? IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?) AND TD.MOBILENUMBER = ?
                )
            )) as hindrances,
        IFNULL(
        (SELECT COUNT(*) as officersinfield FROM (
        SELECT ROW_NUMBER() OVER() as id,a.latitude,a.longitute as longitude,a.created_on,a.created_by,SUBSTR(e.empid, 1, INSTR(e.empid, ' - ') - 1) as empid,e.empname as empname FROM (
        SELECT DISTINCT CAST(latitude AS DOUBLE) AS latitude, CAST(longitute AS DOUBLE) AS longitute, created_on AS created_on,
        created_by,ROW_NUMBER() OVER(PARTITION BY created_by ORDER BY created_on ASC) rn
        FROM (
        SELECT ad.latitude, ad.longitute, ad.created_on, ad.created_by
        FROM adhtcbasic ad WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitute,'')<>''
        UNION
        SELECT tf.latitude, tf.longitude AS longitute, tf.created_on, tf.created_by
        FROM tfubasic tf WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitude,'')<>''
        UNION
        SELECT ta.latitude, ta.longitude AS longitute, ta.created_on, ta.created_by
        FROM tallbasic ta WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitude,'')<>'') t
        WHERE COALESCE(latitude,'')<>'' AND COALESCE(longitute,'')<>''
        AND COALESCE(CREATED_BY,'')<>''
        AND DATE(created_on) = DATE('now')
        ORDER BY created_by,rn) a,empmast e,emplogindetails ed
        WHERE a.rn=1 and e.empmastid=ed.empmastid and ed.loginid=lower(a.created_by)
        AND COALESCE(e.empid,'')<>'') a),0) as officersinfield,
        (SELECT IFNULL(SUM(IF(STATUS<>'COMPLETED',1,0)),0) 
        FROM adhtcbasic ab ,projectmast p 
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
        where ab.is_cancelled='F' and p.projectmastid=ab.projid and p.acccenter=1704681445524
        AND (
                ? IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?) AND ab.mobileno = ?
                )
            )

        AND (P.PROJID=? OR ?='All Projects')) as pendingAdhoc,
        (SELECT COUNT(*) FROM adhtcbasic ab ,projectmast p 
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
        where ab.is_cancelled='F' and p.projectmastid=ab.projid and p.acccenter=1704681445524
        AND (
                ? IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pud.usercreid) = LOWER(?) AND ab.mobileno = ?
                )
            )
        AND (P.PROJID=? OR ?='All Projects')) as completedAdhoc,
        IFNULL((select IFNULL(COUNT(*),0) as absentOfficersCount
        from empmast em
        join emplogindetails el on em.empmastid = el.empmastid
        join euser e on e.username = el.loginid
        join leavecore lc on em.empmastid = lc.empid and lc.is_cancelled = 'F'
        join taskflowcore td  on td.mobileno = e.mobilenumber
        where lc.docdate = td.duedate
        and td.taskstatus <> 'COMPLETED'
        and date(lc.docdate) = date('now')
        group by em.empmastid,em.empid,em.empname,lc.docdate,e.firstname,td.tadetailrow,td.duedate,td.allocatedby
        order by empname, tadetailrow asc),0) as absentOfficers
        from projectmast p join projbillmast pb on p.projectmastid=pb.projectmastid 
        and (p.projid=? or ?='All Projects') and p.acccenter=1704681445524
        and p.is_cancelled='F'
        left join prjuserdetail pud on pud.projectmastid = p.projectmastid and lower(pud.usercreid) = lower(?)
        join billtargetcore bt on bt.projid=p.projectmastid 
        and bt.billno=pb.projbillmastid and bt.is_cancelled='F' -- and upper(followuptype)='BILL FOLLOWUP'
        where (
                ? in ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                or (
                    ? not in ('GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                    and lower(pud.usercreid) = lower(?)
                )
            )
    `,

    select_active_projects: `
    SELECT SUM(TOTALPROJECTS) TOTALPROJECTS,SUM(EMPMASTID) TOTALEMPLOYEE
    FROM (
    SELECT COUNT(PROJID) TOTALPROJECTS,0 EMPMASTID FROM PROJECTMAST P
    JOIN WORKSTATUS W ON P.WORKSTATUS = W.WORKSTATUSID
    WHERE W.PWORKSTATUSID = 'OG'
    AND P.WORKSTATUS = 1669617783395
    AND (P.PROJID=? OR 'All Projects'=?)
    UNION
    SELECT 0 TOTALPROJECTS,COUNT(E.EMPMASTID) FROM EMPMAST E
    JOIN PROJECTMAST P ON E.PROJID=P.PROJECTMASTID
    JOIN WORKSTATUS W ON P.WORKSTATUS = W.WORKSTATUSID
    WHERE (P.PROJID=:projid OR 'All Projects'=:projid)
    AND W.PWORKSTATUSID = 'OG'
    AND P.WORKSTATUS = 1669617783395
    AND E.EACTIVE='YES' )A
    `,

    select_labour_dashboard_stats: `
    SELECT COUNT(A.EMPCODE) TODAYLABOUR FROM ESSLATDDETAIL A
    JOIN LABOURMAST L ON A.EMPCODE=L.LABOURCODE
    JOIN LABOURPROJECT LD ON L.LABOURMASTID=LD.LABOURMASTID
    JOIN PROJECTMAST PM ON LD.PROJID=PM.PROJECTMASTID
    WHERE DATE(LOGDATE) = DATE('now')
    AND TRIM(DIRECTION) ='in'
    AND (PM.PROJID=? OR 'All Projects'=?)
    `,

    select_inventory_md_dashboard_today_grn: `
    select ifnull(count(grnbasicid),0) todaygrn
    from (
    select b.grnbasicid,p.projid, b.docid pono, b.docdate podate, e.firstname as createdby,b.created_on,d.qty poqty,d.rate,d.amount
    from grnbasic b
    join grndetail  d on b.grnbasicid = d.grnbasicid
    join projectmast p on p.projectmastid = b.projid
    join workstatus w on p.workstatus = w.workstatusid
    left join prjuserdetail pu on pu.projectmastid = p.projectmastid and lower(pu.usercreid) = lower(?)
    join partymast pm on b.partyid = pm.partymastid
    left join euser e on e.username = b.created_by
    where  w.pworkstatusid = 'OG'
    and p.workstatus = 1669617783395
    and date(b.docdate)=date('now')
    and (b.is_cancelled = 'F' or b.is_cancelled is null)
    and (p.projid=? OR 'All Projects'=?)
    and (? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))) a
    `,

    select_rental_items_md_dashboard_stats: `
    SELECT  count(activityid) rentalitems
    FROM (
    SELECT p.partyid AS supplier,i.activityid AS activityid,d.wofrom AS fromdate,d.woto AS todate,
    pm.sitecode AS sitecode,b.wotype AS wotype,p.mobile AS supplierMobile,pm.projid AS projid
    FROM serpobasic b
    JOIN serpodetails d ON b.serpobasicid = d.serpobasicid
    JOIN activitymaster i ON i.activitymasterid = d.serviceid
    JOIN partymast p ON p.partymastid = b.partyid
    JOIN projectmast pm ON pm.projectmastid = b.projid
    LEFT JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid AND UPPER(pd.usercreid) = UPPER(?)
    WHERE b.amendment = 0 AND b.is_cancelled = 'F'
    AND (pm.projid=? or 'All Projects'=?)
    AND b.transid = 'service_po'
    AND d.woto IS NOT NULL
    UNION
    SELECT p.partyid AS supplier,i.activityid AS activityid,d.wofrom AS fromdate,d.woto AS todate,
    pm.sitecode AS sitecode,b.wotype AS wotype,p.mobile AS supplierMobile,pm.projid AS projid
    FROM serpobasic b
    JOIN serpodetails d ON b.serpobasicid = d.serpobasicid
    JOIN activitymaster i ON i.activitymasterid = d.serviceid
    JOIN partymast p ON p.partymastid = b.partyid
    JOIN projectmast pm ON pm.projectmastid = b.projid
    LEFT JOIN prjuserdetail pd ON pm.projectmastid = pd.projectmastid AND UPPER(pd.usercreid) = UPPER(?)
    WHERE b.amendment = 0 AND b.is_cancelled = 'F'
    AND (pm.projid=? or 'All Projects'=?)
    AND b.transid = 'work_order_amendment_entry'
    AND d.woto IS NOT NULL ) a
    `,

    select_damaged_items_md_dashboard_stats: `
    SELECT COUNT(GRNDETAILID) DAMAGEDITEMS FROM GRNDETAIL GD 
    JOIN GRNBASIC G ON G.GRNBASICID=GD.GRNBASICID
    JOIN PROJECTMAST PM ON PM.PROJECTMASTID=G.PROJID
    JOIN WORKSTATUS W ON PM.WORKSTATUS = W.WORKSTATUSID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    WHERE CAST(GD.REJQTY AS INTEGER) >0
    AND (PM.PROJID=? OR 'All Projects'=?)
    AND W.PWORKSTATUSID = 'OG'
    AND PM.ACCCENTER=1704681445524
    AND ( ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PU.USERCREID) = LOWER(?)))
    `,

    select_inventory_md_dashboard_stats: `
    SELECT  COUNT(*) AS pendingpo
    FROM (
    SELECT b.pobasicid, b.docid
    FROM pobasic b JOIN podetail d ON b.pobasicid = d.pobasicid
    JOIN projectmast p ON p.projectmastid = b.projid
    JOIN workstatus w ON p.workstatus = w.workstatusid
    LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    WHERE b.transid = 'purchase_order_entry_txview'
    AND w.pworkstatusid = 'OG'
    AND d.schedules = 'NO'
    AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
    AND CAST(d.amount AS INTEGER) > 0
    AND CAST(b.amendment AS INTEGER) = 0
    and (p.projid=? or 'All Projects'=?)
    AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    AND (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
    and p.acccenter=1704681445524
    AND ( ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?)))
    UNION
    SELECT b.pobasicid, b.docid
    FROM pobasic b JOIN poschedule d ON b.pobasicid = d.pobasicid
    JOIN projectmast p ON p.projectmastid = b.projid
    JOIN workstatus w ON p.workstatus = w.workstatusid
    LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    WHERE w.pworkstatusid = 'OG'
    AND b.transid = 'purchase_order_entry_txview'
    AND CAST(b.amendment AS INTEGER) = 0
    and (p.projid=? or 'All Projects'=?)
    AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
    AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    AND (IFNULL(CAST(d.sqty AS REAL),0) > (IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)))
    and p.acccenter=1704681445524
    AND ( ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER( ?)))
    UNION
    SELECT b.pobasicid, b.docid
    FROM pobasic b
    JOIN podetail d ON b.pobasicid = d.pobasicid
    JOIN projectmast p ON p.projectmastid = b.projid
    JOIN workstatus w ON p.workstatus = w.workstatusid
    LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    WHERE w.pworkstatusid = 'OG'
    AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
    AND b.transid = 'purchase_order_amendment_entry'
    AND d.schedules = 'NO'
    and (p.projid=? or 'All Projects'=?)
    AND CAST(d.amount AS INTEGER) > 0
    AND CAST(b.amendment AS INTEGER) = 0
    AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    AND (IFNULL(CAST(d.qty AS REAL),0) > ROUND((IFNULL(CAST(d.grnqty AS REAL),0) + IFNULL(CAST(d.shclqty AS REAL),0)),8))
    and p.acccenter=1704681445524
    AND (? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?)))
    UNION
    SELECT b.pobasicid, b.docid
    FROM pobasic b
    JOIN poschedule d   ON b.pobasicid = d.pobasicid
    JOIN projectmast p  ON p.projectmastid = b.projid
    JOIN workstatus w   ON p.workstatus = w.workstatusid
    LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)
    WHERE w.pworkstatusid = 'OG'
    AND (b.appstatus = 'APPROVED' OR UPPER(b.approvalstatus) = 'APPROVED')
    AND b.transid = 'purchase_order_amendment_entry'
    AND CAST(b.amendment AS INTEGER) = 0
    and (p.projid=? or 'All Projects'=?)
    AND (b.is_cancelled = 'F' OR b.is_cancelled IS NULL)
    AND (IFNULL(CAST(d.sqty AS REAL),0) > ROUND((IFNULL(CAST(d.sgrnqty AS REAL),0) + IFNULL(CAST(d.sshclqty AS REAL),0)),8))
    and p.acccenter=1704681445524
    AND ( ? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?)))) a
    `,

    select_total_project_list: `
    SELECT P.PROJID AS PROJECT,P.SITECODE AS SITECODE,P.COMMENCEMENTDATE STARTDATE,PL.PROJLOC AS LOCATION,
    PS.PROJSUBLOCATION AS SUBLOCATION 
    FROM PROJECTMAST P
    LEFT JOIN PROJLOCMAST PL ON PL.PROJLOCMASTID=P.PROJLOC
    LEFT JOIN PROJSUBLOCMAST  PS ON  P.PROJSUBLOC=PS.PROJSUBLOCMASTID 
    JOIN WORKSTATUS W ON P.WORKSTATUS = W.WORKSTATUSID
    WHERE W.PWORKSTATUSID = 'OG'
    AND P.WORKSTATUS = 1669617783395
    AND (P.PROJID=? OR 'All Projects'=?)
    `,

    select_md_dashboard_project_list: `
    select p.projectmastid,p.projid,p.projectdesc
    from projectmast p,prjuserdetail d
    where p.projectmastid=d.projectmastid
    and upper(d.usercreid)=upper(?)
    and p.projectactiveyn='YES'
    and p.acccenter=1704681445524
    and p.workstatus=1669617783395
    UNION
    select 1,'All Projects','All Projects'
    order by 1 asc
    `,

    select_md_dashboard_inventory: `
    select SUM(CASE WHEN i.subgroup = 'TIMBER & PLYWOOD' THEN CASE WHEN s.plusorminus = 'p' THEN s.qty ELSE -s.qty END ELSE 0 END) AS TIMBER,
    SUM(CASE WHEN i.subgroup IN ('STEEL -TMT', 'STRUCTURAL STEEL') THEN CASE WHEN s.plusorminus = 'p' THEN s.qty ELSE -s.qty END ELSE 0 END) AS STEEL,
    SUM(CASE WHEN i.subgroup = 'CEMENT' THEN CASE WHEN s.plusorminus = 'p' THEN s.qty ELSE -s.qty END ELSE 0 END) AS CEMENTBAGS,
    SUM(CASE WHEN i.subgroup = 'PLANT & MACHINERIES' THEN CASE WHEN s.plusorminus = 'p' THEN s.qty ELSE -s.qty END ELSE 0 END) AS PLANTMACHINERIES
    from itemmaster im
    join stockvalue s on im.itemmasterid = s.itemid
    join igdetail i on im.subgroup = i.igdetailid
    join projectmast p on s.projid = p.projectmastid
    JOIN workstatus w ON p.workstatus = w.workstatusid
    LEFT JOIN prjuserdetail pu on pu.projectmastid=p.projectmastid and lower(pu.usercreid) = lower(?)    
    where (p.projid = ? or 'All Projects' = ?)
    and i.subgroup in ('TIMBER & PLYWOOD','STRUCTURAL STEEL','STEEL -TMT','CEMENT','PLANT & MACHINERIES')
    and w.pworkstatusid = 'OG'
    and  p.acccenter=1704681445524
    AND (? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?)))
    `,

    select_md_dashboard_budget_pending: `
    SELECT SUM(REQAMOUNT) PENDINGAMOUNT ,COUNT(DOCID) PENDING
    FROM UNPLANEXPBASIC A
    JOIN UNPLANEXPDETAIL B ON A.UNPLANEXPBASICID=B.UNPLANEXPBASICID
    JOIN PROJECTMAST PM ON  A.PROJID=PM.PROJECTMASTID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    JOIN WORKSTATUS W  ON PM.WORKSTATUS = W.WORKSTATUSID
    WHERE APPSTATUS='PENDING'
    AND (PM.PROJID=? OR 'All Projects'=?)
    AND W.PWORKSTATUSID = 'OG'
    AND PM.ACCCENTER=1704681445524
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PU.USERCREID) = LOWER(?)))
    `,

    select_md_dashboard_budget_approved: `
    SELECT SUM(REQAMOUNT) APPROVEDAMOUNT ,COUNT(DOCID) APPROVED
    FROM UNPLANEXPBASIC A
    JOIN UNPLANEXPDETAIL B ON A.UNPLANEXPBASICID=B.UNPLANEXPBASICID
    JOIN PROJECTMAST PM ON  A.PROJID=PM.PROJECTMASTID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    JOIN WORKSTATUS W  ON PM.WORKSTATUS = W.WORKSTATUSID
    WHERE APPSTATUS='APPROVED'
    AND (PM.PROJID=? OR 'All Projects'=?)
    AND W.PWORKSTATUSID = 'OG'
    AND PM.ACCCENTER=1704681445524
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PU.USERCREID) = LOWER(?)))
    `,

    select_staff_on_project_list: `
    SELECT P.PROJID AS PROJECT,
    IFNULL(DD.DESIGNATION, 'Not Assigned') AS ROLENAME,
    COUNT(E.EMPMASTID) AS TOTALSTAFF,
    COUNT(DISTINCT CASE WHEN A.MATRIXATDDETAILID IS NOT NULL THEN E.EMPMASTID ELSE NULL END) AS PRESENTSTAFF
    FROM EMPMAST E
    JOIN PROJECTMAST P ON E.PROJID = P.PROJECTMASTID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=P.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    JOIN WORKSTATUS W ON P.WORKSTATUS = W.WORKSTATUSID
    LEFT JOIN DDDETAIL DD ON DD.DDDETAILID = E.EMPDESIGN
    LEFT JOIN MATRIXATDDETAIL A ON A.EMPID1 = E.EMPID1 
    AND DATE(A.IDATETIME)=DATE('now')
    WHERE E.EACTIVE = 'YES'
    AND W.PWORKSTATUSID = 'OG'
    AND P.WORKSTATUS = 1669617783395
    AND  (P.PROJID=? OR 'All Projects'=?)
    AND (? IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'AGM ROLE', 'GMO ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?)))
    GROUP BY P.PROJID, DD.DESIGNATION
    ORDER BY P.PROJID ASC, DD.DESIGNATION ASC
    `,

    select_md_dashboard_expense_pending: `
    SELECT SUM(A.NETAMT) PENDINGAMOUNT,COUNT(A.DOCID) PENDING
    FROM DPBASIC A
    JOIN DPDETAIL B ON A.DPBASICID=B.DPBASICID
    JOIN PROJECTMAST PM ON  A.PROJID=PM.PROJECTMASTID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    JOIN WORKSTATUS W  ON PM.WORKSTATUS = W.WORKSTATUSID
    WHERE A.APPROVALSTATUS='PENDING'
    AND (PM.PROJID=? OR 'All Projects'=?)
    AND A.TRANSID='petty_bill_entry'
    AND W.PWORKSTATUSID = 'OG'
    AND PM.ACCCENTER=1704681445524
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PU.USERCREID) = LOWER(?)))
    `,

    select_md_dashboard_expense_approved: `
    SELECT SUM(A.NETAMT) APPROVEDAMOUNT,COUNT(A.DOCID) APPROVED
    FROM DPBASIC A
    JOIN DPDETAIL B ON A.DPBASICID=B.DPBASICID
    JOIN PROJECTMAST PM ON  A.PROJID=PM.PROJECTMASTID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    JOIN WORKSTATUS W  ON PM.WORKSTATUS = W.WORKSTATUSID
    WHERE A.APPROVALSTATUS='APPROVED'
    AND (PM.PROJID=? OR 'All Projects'=?)
    AND A.TRANSID='petty_bill_entry'
    AND W.PWORKSTATUSID = 'OG'
    AND PM.ACCCENTER=1704681445524
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PU.USERCREID) = LOWER(?)))
    `,

    select_md_dashboard_released_expense: `
    select sum(pamt) transferamt from pettybillcore s
    join projectmast pm on s.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join workstatus w  on pm.workstatus = w.workstatusid
    where pettytransid='happay_card_transfer_entry_unplanned'
    and w.pworkstatusid = 'OG'
    and pm.acccenter=1704681445524
    and (pm.projid=? or 'All Projects'=?)
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?)))
    `,

    select_md_dashboard_tender_notice: `
    select sum(tendervalue) tendervalue,count(tenderenquiryid) tendercount from tenderenquiry
    where is_cancelled='F'
    `,

    select_md_dashboard_tender_notice_approved: `
    select sum(tendervalue) tendervalue,count(tenderenquiryid) tendercount from tenderenquiry
    where appsts='YES'
    and is_cancelled='F'
    `,

    Select_inventory_item_list: `
        SELECT DISTINCT I.ITEMMASTERID,I.ITEMID,I.ITEMDESC,U.UNITID FROM ITEMMASTER I
        JOIN UNITMAST U ON U.UNITMASTID=I.PURCHASEUNIT
        JOIN PODETAIL PD ON PD.ITEMID=I.ITEMMASTERID
        WHERE I.ACTIVEYN='YES'
    `,

    /* ---------- SITE TO SITE TRANSFER (Inter Project Request / Issues / Receipt) ---------- */

    /* User's own sites (request FROM / receiving site). Same filter as Direct Purchase. */
    select_ist_my_sites: `
    select p.projectmastid as projectmastid, p.projid as projid,
           b.BRANCHMASTID as branchmastid, b.BRANCHID as branchid, b.BRANCHMASTID
        from projectmast p
        join prjuserdetail d on p.projectmastid = d.projectmastid
        left join branchmast b on p.BRANCHID = b.BRANCHMASTID
        where upper(d.usercreid) = upper(?)
        and p.projectactiveyn = 'YES'
        and p.acccenter = 1704681445524
        and p.workstatus = 1669617783395
        order by p.projid
    `,

    /* Every active site — the "Request To project" list (the other site). */
    select_ist_all_sites: `
    select p.projectmastid as projectmastid, p.projid as projid,
           b.BRANCHMASTID as branchmastid, b.BRANCHID as branchid, b.BRANCHMASTID
        from projectmast p        
        left join branchmast b on p.BRANCHID = b.BRANCHMASTID
        where p.projectactiveyn = 'YES'        
        and p.acccenter = 1704681445524
        and p.workstatus = 1669617783395
        and p.projectmastid NOT IN (?)
        order by p.projid
    `,

    /* Item picker for the request line items. */
    select_ist_item_list: `
    SELECT I.ITEMMASTERID, I.ITEMID, I.ITEMDESC, U.UNITID
    FROM ITEMMASTER I
    JOIN UNITMAST U ON U.UNITMASTID = I.PURCHASEUNIT
    WHERE I.ACTIVEYN = 'YES'
    ORDER BY I.ITEMID
    `,

    /* Requests raised BY a project (outgoing requests list). */
    select_ist_requests_by_project: `
    SELECT r.IBREQBASICID as ibreqbasicid, r.DOCID as docid, r.DOCDATE as docdate,
           r.REFNO as refno, r.REFDATE as refdate, r.DCTYPE as dctype,
           r.NARRATION as narration, r.ISSUEFLAG as issueflag, r.APPROVALSTATUS as approvalstatus,
           r.PROJID as projid, r.TOPROJID as toprojid,
           p1.projid as fromprojname, p2.projid as toprojname,
           (SELECT COUNT(*) FROM IBREQDETAIL d WHERE d.IBREQBASICID = r.IBREQBASICID) as itemcount
    FROM IBREQBASIC r
    LEFT JOIN projectmast p1 ON p1.projectmastid = r.PROJID
    LEFT JOIN projectmast p2 ON p2.projectmastid = r.TOPROJID
    WHERE r.PROJID = ? AND r.IS_CANCELLED = 'F'
    ORDER BY r.CREATED_ON DESC
    `,

    /* Requests addressed TO a project that are not yet issued (pending issue queue). */
    select_ist_pending_requests_for_issue: `
    SELECT r.IBREQBASICID as ibreqbasicid, r.DOCID as docid, r.DOCDATE as docdate,
           r.REFNO as refno, r.REFDATE as refdate, r.DCTYPE as dctype,
           r.NARRATION as narration, r.PROJID as projid, r.TOPROJID as toprojid,
           p1.projid as fromprojname, p2.projid as toprojname,
           (SELECT COUNT(*) FROM IBREQDETAIL d WHERE d.IBREQBASICID = r.IBREQBASICID) as itemcount
    FROM IBREQBASIC r
    LEFT JOIN projectmast p1 ON p1.projectmastid = r.PROJID
    LEFT JOIN projectmast p2 ON p2.projectmastid = r.TOPROJID
    WHERE r.TOPROJID = ? AND ifnull(r.ISSUEFLAG,'0') = '0' AND r.IS_CANCELLED = 'F'
    ORDER BY r.CREATED_ON DESC
    `,

    /* Line items of one request (issue screen pulls qty/unit/item from here). */
    select_ist_request_details: `
    SELECT d.IBREQDETAILID as ibreqdetailid, d.IBREQBASICID as ibreqbasicid,
           d.DUEDATE as duedate, d.QTY as qty, d.ITEMMASTERID as itemmasterid,
           d.UNIT as unit, d.ITEMDESC as itemdesc, d.ITEMID as itemid,
           ifnull((SELECT SUM(CASE WHEN s.PLUSORMINUS='MINUS' THEN -CAST(s.QTY AS REAL) ELSE CAST(s.QTY AS REAL) END)
              FROM STOCKVALUE s WHERE s.ITEMID = d.ITEMMASTERID AND s.PROJID = ? AND s.IS_CANCELLED='F'), 0) as stock
    FROM IBREQDETAIL d
    WHERE d.IBREQBASICID = ?
    ORDER BY d.IBREQDETAILID
    `,

    /* Issues raised BY a project (outgoing material list). */
    select_ist_issues_by_project: `
    SELECT i.IBISSUEBASICID as ibissuebasicid, i.DOCID as docid, i.DOCDATE as docdate,
           i.REQUESTNO as requestno, i.REFNO as refno, i.GROSS as gross, i.NET as net,
           i.RECEIPTFLAG as receiptflag, i.APPROVALSTATUS as approvalstatus,
           i.MATERIALTYPE as materialtype, i.EWAYBILLNO as ewaybillno, i.EWAYBILLYN as ewaybillyn,
           i.PROJID as projid, i.TOPROJID as toprojid,
           p1.projid as fromprojname, p2.projid as toprojname,
           (SELECT COUNT(*) FROM IBISSUEDETAIL d WHERE d.IBISSUEBASICID = i.IBISSUEBASICID) as itemcount
    FROM IBISSUEBASIC i
    LEFT JOIN projectmast p1 ON p1.projectmastid = i.PROJID
    LEFT JOIN projectmast p2 ON p2.projectmastid = i.TOPROJID
    WHERE i.PROJID = ? AND i.IS_CANCELLED = 'F'
    ORDER BY i.CREATED_ON DESC
    `,

    /* Issues addressed TO a project not yet received — the receipt (GRN) picks from these
       instead of a PO list. */
    select_ist_pending_issues_for_receipt: `
    SELECT i.IBISSUEBASICID as ibissuebasicid, i.DOCID as docid, i.DOCDATE as docdate,
           i.REQUESTNO as requestno, i.REFNO as refno, i.GROSS as gross, i.NET as net,
           i.AMTWRDS as amtwrds, i.NARRATION as narration,
           i.MATERIALTYPE as materialtype, i.EWAYBILLNO as ewaybillno, i.EWAYBILLYN as ewaybillyn,
           i.TRANSPORTERNAME as transportername, i.DRIVERNAME as drivername, i.DRIVERMOBILE as drivermobile,
           i.VEHICLETYPE as vehicletype, i.MODEOFTRANSPORT as modeoftransport, i.APPROVALTYPE as approvaltype,
           i.PROJID as projid, i.TOPROJID as toprojid,
           p1.projid as fromprojname, p2.projid as toprojname,
           (SELECT COUNT(*) FROM IBISSUEDETAIL d WHERE d.IBISSUEBASICID = i.IBISSUEBASICID) as itemcount
    FROM IBISSUEBASIC i
    LEFT JOIN projectmast p1 ON p1.projectmastid = i.PROJID
    LEFT JOIN projectmast p2 ON p2.projectmastid = i.TOPROJID
    WHERE i.TOPROJID = ? AND ifnull(i.RECEIPTFLAG,'0') = '0' AND i.IS_CANCELLED = 'F'
    ORDER BY i.CREATED_ON DESC
    `,

    /* Line items of one issue — item data for the receipt comes from here (not a PO). */
    select_ist_issue_details: `
    SELECT d.IBISSUEDETAILID as ibissuedetailid, d.IBISSUEBASICID as ibissuebasicid,
           d.IBREQDETAILID as ibreqdetailid, d.QTY as qty, d.REQUESTEDQTY as requestedqty,
           d.PENDINGQTY as pendingqty, d.RATE as rate, d.COSTRATE as costrate, d.AMOUNT as amount,
           d.ITEMMASTERID as itemmasterid, d.UNIT as unit, d.ITEMDESC as itemdesc, d.ITEMID as itemid,
           d.HSNCODE as hsncode, d.ITCELIGIBLEYN as itceligibleyn, d.ITCELIGIBLETYPE as itceligibletype,
           d.TOTALAMT as totalamt, d.GSTASSVALUE as gstassvalue, d.TAXAMT as taxamt,
           d.SGSTPER as sgstper, d.SGSTAMT as sgstamt, d.CGSTPER as cgstper, d.CGSTAMT as cgstamt,
           d.IGSTPER as igstper, d.IGSTAMT as igstamt
    FROM IBISSUEDETAIL d
    WHERE d.IBISSUEBASICID = ?
    ORDER BY CAST(ifnull(d.SNO,'0') AS INTEGER)
    `,

    /* Receipts recorded BY a project (stock inward history). */
    select_ist_receipts_by_project: `
    SELECT rc.IBRECBASICID as ibrecbasicid, rc.DOCID as docid, rc.DOCDATE as docdate,
           rc.ISSUENO as issueno, rc.ISSUEDT as issuedt, rc.GROSS as gross, rc.NET as net,
           rc.APPROVALSTATUS as approvalstatus, rc.MATERIALTYPE as materialtype,
           rc.EWAYBILLNO as ewaybillno, rc.DCNO as dcno,
           rc.PROJID as projid, rc.TOPROJID as toprojid,
           p1.projid as fromprojname, p2.projid as toprojname,
           (SELECT COUNT(*) FROM IBRECDETAIL d WHERE d.IBRECBASICID = rc.IBRECBASICID) as itemcount
    FROM IBRECBASIC rc
    LEFT JOIN projectmast p1 ON p1.projectmastid = rc.PROJID
    LEFT JOIN projectmast p2 ON p2.projectmastid = rc.TOPROJID
    WHERE rc.TOPROJID = ? AND rc.IS_CANCELLED = 'F'
    ORDER BY rc.CREATED_ON DESC
    `,

    /* Current computed stock of one item at one project (from STOCKVALUE ledger). */
    select_ist_item_stock: `
    SELECT ifnull(SUM(CASE WHEN s.PLUSORMINUS='MINUS' THEN -CAST(s.QTY AS REAL) ELSE CAST(s.QTY AS REAL) END), 0) as stock
    FROM STOCKVALUE s
    WHERE s.ITEMID = ? AND s.PROJID = ? AND s.IS_CANCELLED = 'F'
    `,

} as const;
