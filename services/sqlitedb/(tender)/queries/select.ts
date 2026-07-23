export const selectQueries = {

    /* ---------- TENDER TABLES ---------- */

  select_dashboard_tender_track_count: `
    select sum(active) as active,sum(meetingtoday) as meetingtoday,
    sum(totalsubmitted) as totalsubmitted from (
    select count(*) as active,0 as meetingtoday,0 as totalsubmitted
    from tenderbasic t
    where t.is_cancelled = 'F'
    and DATE(t.tendduedate) >= DATE('now')
    union 
    select 0 TOTALTENDER,count(*) as meetingtoday,0 as totalsubmitted
    from tenmtbasic t    
    join tenmttypmaster tm on tm.tenmttypmasterid=t.mtstg
    join tenmttypdetail td on td.tenmttypdetailid=t.meettyp
    join tenderbasic tc on tc.tenderbasicid = t.tenderid
    where  t.is_cancelled='F'
    and DATE(t.mtdate) = DATE('now')
    union
    SELECT 0 TOTALTENDER,0 as meetingtoday,COUNT(*) as totalsubmitted
    from tendersubmission t
    join tenderbasic tc on tc.tenderbasicid = t.tenderid
    where t.is_cancelled = 'F'
    ) a
  `,

  select_dashboard_tender_meetingtoday: `
    select t.tenmtbasicid as id,t.docid as tenderRef,t.mtdate as meetingdate,t.mttime as minutesUntil,t.mtdurtime as time,
    t.mttype as meetingtype,t.locname as location,
    tm.stage as title,td.mttype,t.firstrem,t.secondrem,t.remarks,tc.docid tenderid,tc.tenderbasicid
    from tenmtbasic t
    join tenmttypmaster tm on tm.tenmttypmasterid=t.mtstg
    join tenmttypdetail td on td.tenmttypdetailid=t.meettyp
    join tenderbasic tc on tc.tenderbasicid = t.tenderid
    where  t.is_cancelled='F'
    and DATE(t.mtdate) = DATE('now')
    order by t.mtdate desc
  `,

  select_dashboard_tender_md_analytics: `
   SELECT count(competitor_name) as competitor,
    ROUND(IFNULL((((IFNULL(SUM(won_tenders), 0) / IFNULL(SUM(encountered_tenders), 0))) * 100),0), 1) AS winrate,
    IFNULL((sum(lost_tenders)), 0) as missed
    FROM (
        SELECT
            cd.company AS competitor_name,
            IFNULL(COUNT(DISTINCT tb.tenderbasicid), 0) AS encountered_tenders,
            IFNULL(COUNT(
                DISTINCT CASE 
                    WHEN ts.status = 'AWARDED' THEN tb.tenderbasicid 
                END
            ), 0) AS won_tenders,
            IFNULL(COUNT(
                DISTINCT CASE 
                    WHEN ts.status = 'NOT AWARDED' THEN tb.tenderbasicid 
                END
            ), 0) AS lost_tenders
        FROM tenderstsupdate ts
    JOIN tenderbasic tb ON tb.tenderbasicid = ts.tenderid
    JOIN tenmtbasic mt on tb.tenderbasicid=mt.tenderid
    join tenmtupbasic ub on mt.tenmtbasicid = ub.tdocid
    join tenmtupcdetail cd ON ub.tenmtupbasicid = cd.tenmtupbasicid
        GROUP BY cd.company
    )a
  `,

  select_tender_track_count_active: `
    SELECT
            cd.company AS competitor_name,
            IFNULL(COUNT(DISTINCT tb.tenderbasicid), 0) AS encountered_tenders,
            IFNULL(COUNT(
                DISTINCT CASE 
                    WHEN ts.status = 'AWARDED' THEN tb.tenderbasicid 
                END
            ), 0) AS won_tenders,
            IFNULL(COUNT(
                DISTINCT CASE 
                    WHEN ts.status = 'NOT AWARDED' THEN tb.tenderbasicid 
                END
            ), 0) AS lost_tenders
        FROM tenderstsupdate ts
    JOIN tenderbasic tb ON tb.tenderbasicid = ts.tenderid
    JOIN tenmtbasic mt on tb.tenderbasicid=mt.tenderid
    join tenmtupbasic ub on mt.tenmtbasicid = ub.tdocid
    join tenmtupcdetail cd ON ub.tenmtupbasicid = cd.tenmtupbasicid
        GROUP BY cd.company
  `,

  select_dashboard_tender_pending_approvals: `
    select count(t.docid) as total
    from tenderenquiry t
    join tendercategory tc on tc.tendercategoryid = t.tencategory
    join projecttype p on p.projecttypeid = t.sector
    join refdetails r on r.refdetailsid = t.reffrom
    join refersubdetails rd on rd.refersubdetailsid = t.refdetail
    join euser e on lower(e.username)=lower(t.created_by)
    where t.is_cancelled = 'F'
    and t.appsts IN ('NO', 'HOLD')
    and DATE(t.tenderdate) >= date('now')
  `,

  select_dashboard_tender_references: `
    select sum(active) as active,sum(meetingtoday) as meetingtoday,
    sum(totalsubmitted) as totalsubmitted from (
    select count(*) as active,0 as meetingtoday,0 as totalsubmitted
    from tenderbasic t
    where t.is_cancelled = 'F'
    and DATE(t.tendduedate) >= DATE('now')
    union 
    select 0 TOTALTENDER,count(*) as meetingtoday,0 as totalsubmitted
    from tenmtbasic t
    where  t.is_cancelled='F'
    and DATE(t.mtdate) = DATE('now')
    union
    SELECT 0 TOTALTENDER,0 as meetingtoday,COUNT(*) as totalsubmitted
    from tendersubmission t
    join tenderbasic tc on tc.tenderbasicid = t.tenderid
    where t.is_cancelled = 'F'
    ) a
  `,

  select_dashboard_tender_gm_analytics: `
    SELECT SUM(approved+rejected+pending) as total,SUM(approved) as approved,SUM(rejected) as rejected,SUM(pending) as pending 
      FROM (
      SELECT COUNT(*) as approved,0 as rejected,0 as pending 
      FROM tenderenquiry t 
      where appsts='YES'
      and is_cancelled ='F'
      UNION 
      SELECT 0 as approved,COUNT(*) as rejected,0 as pending 
      FROM tenderenquiry t 
      where appsts='REJECTED'
      and is_cancelled ='F'
      UNION 
      SELECT 0 as approved,0 as rejected,COUNT(*) as pending 
      FROM tenderenquiry t 
      where appsts='NO'
      and is_cancelled ='F'
      )a
  `,
  
  select_tender_create_source: `
    SELECT rsd.refersubdetailsid as id,rsd.referencesubdetail as reference
    FROM refersubdetails rsd,refdetails rd
    WHERE rsd.refdetailsid=rd.refdetailsid
    AND rd.reffrom=?
    ORDER BY rsd.referencesubdetail ASC
  `,

  select_tender_category: `
    SELECT tendercategoryid as id,tencategory as category 
    FROM tendercategory
    ORDER BY tencategory ASC
  `,

  select_tender_department: `
  select p.projecttypeid as id,p.projectstype as department from projecttype p
  order by p.projectstype asc
  `,

  select_tender_track_stats: `
    SELECT SUM(active) as active,SUM(meetingtoday) as meetingtoday,SUM(totalsubmitted) as totalsubmitted
    FROM (
    SELECT COUNT(*) as active,0 as meetingtoday,0 as totalsubmitted
    FROM tenderbasic t
    WHERE t.is_cancelled = 'F'
    AND DATE(t.tendduedate) >= DATE('now')
    UNION
    SELECT 0 as active,COUNT(*) as meetingtoday,0 as totalsubmitted
    FROM tenmtbasic t
  `,

  select_tender_track_list: `
  SELECT ROW_NUMBER() OVER() as id,tencategory as title,noticeno as referenceNo,sector as department,
  estimatevalue as estimatedValue,earnmoney as earnestMoney,closingdate as submissionDeadline,status as status,
  days as daysLeft,reffrom as source FROM (
    select t.tendervalue estimatevalue,tb.emdamt earnmoney,closingdate,t.noticeno,tc.tencategory,tb.sector,
    ABS(CAST(julianday(date(closingdate)) - julianday(date('now')) AS INTEGER)) as days,'Active' status,
    case when r.reffrom='PORTAL' then 'Portal' 
    when r.reffrom='INTERNET' then 'Internet'
    when r.reffrom='DEPARTMENT' then 'Department' else 'Newspaper' end as reffrom
    from tenderbasic tb 
    join tenderenquiry t on tb.enquiryid=t.tenderenquiryid
    join tendercategory tc on t.tencategory =tc.tendercategoryid
    join refdetails r on r.refdetailsid = t.reffrom
    where DATE(tb.tendduedate) >= DATE('now')
    and tb.is_cancelled ='F'
    union 
    select t.tendervalue estimatevalue,tb.emdamt earnmoney,closingdate,t.noticeno,tc.tencategory,tb.sector,
    ABS(CAST(julianday(date(closingdate)) - julianday(date('now')) AS INTEGER)) as days,'Submitted' status,
    case when r.reffrom='ONLINE' then 'Portal' 
    when r.reffrom='WhatsApp' then 'Internet'
    when r.reffrom='DEPARTMENT' then 'Department' else 'Newspaper' end as reffrom
    from tendersubmission ts
    join tenderbasic tb on  tb.tenderbasicid = ts.tenderid
    join tenderenquiry t on tb.enquiryid=t.tenderenquiryid
    join tendercategory tc on t.tencategory =tc.tendercategoryid 
    join refdetails r on r.refdetailsid = t.reffrom
    where ts.is_cancelled ='F'
    and t.appsts='YES'
    union 
    select t.tendervalue estimatevalue,tb.emdamt earnmoney,closingdate,t.noticeno,tc.tencategory,tb.sector,
    ABS(CAST(julianday(date(closingdate)) - julianday(date('now')) AS INTEGER)) as days,'Won' status,
    case when r.reffrom='ONLINE' then 'Portal' 
    when r.reffrom='WhatsApp' then 'Internet'
    when r.reffrom='DEPARTMENT' then 'Department' else 'Newspaper' end as reffrom
    from tenderstsupdate ts
    join tenderbasic tb on  tb.tenderbasicid = ts.tenderid
    join tenderenquiry t on tb.enquiryid=t.tenderenquiryid
    join tendercategory tc on t.tencategory =tc.tendercategoryid
    join refdetails r on r.refdetailsid = t.reffrom
    where ts.is_cancelled ='F'
    and status='AWARDED'
    union 
    select t.tendervalue estimatevalue,tb.emdamt earnmoney,closingdate,t.noticeno,tc.tencategory,tb.sector,
    CAST(julianday(date(closingdate)) - julianday(date('now')) AS INTEGER) || ' Days' days,'Lost' status,
    case when r.reffrom='PORTAL' then 'Portal' 
    when r.reffrom='INTERNET' then 'Internet'
    when r.reffrom='DEPARTMENT' then 'Department' else 'Newspaper' end as reffrom
    from tenderstsupdate ts
    join tenderbasic tb on  tb.tenderbasicid = ts.tenderid
    join tenderenquiry t on tb.enquiryid=t.tenderenquiryid
    join tendercategory tc on t.tencategory =tc.tendercategoryid
    join refdetails r on r.refdetailsid = t.reffrom
    where ts.is_cancelled ='F'
    and status='NOT AWARDED'
  ) a
  ORDER BY title ASC
`,

select_tender_pending_approvals: `
SELECT tenderenquiryid as id,tencategory as category,tendertitle as tenderTitle,noticeno as referenceNo,department as department,
estimatevalue as estimatedValue,tenderduedate as submissionDeadline,
tenderpriority as urgency,dayscount as daysLeft,fullname as submittedBy,reffrom source,
submittedDate as submittedDate,notes as notes,portalurl as portalUrl,emd as earnestMoney,
docupload as docupload,docuploadfilename as docuploadfilename,docupload2 as docupload2,
docupload2filename as docupload2filename,docupload3 as docupload3,docupload3filename as docupload3filename,
appsts as approvalStatus
FROM (
  select t.tenderenquiryid,t.docid,t.tendertitle,tc.tencategory,t.loc projectlocation,
  t.noticeno,t.tenderdate tenderduedate,t.enquirydate submittedDate,
    t.tendervalue as estimatevalue,p.projectstype as department,t.leadby submittedto,
    t.deptperson as departmentperson,e.firstname as fullname,t.created_on createdon,
    ABS(CAST(julianday(t.tenderdate) - julianday(date('now')) AS INTEGER)) dayscount,
    CASE 
            WHEN date(t.tenderdate) >= date('now', '+11 days')
                THEN 'LOW Priority'
            WHEN date(t.tenderdate) BETWEEN date('now') AND date('now', '+5 days') 
                THEN 'HIGH Priority'
            WHEN date(t.tenderdate) BETWEEN date('now', '+6 days') AND date('now', '+10 days')   
                THEN 'MEDIUM Priority'
        END AS tenderpriority,case when r.reffrom='PORTAL' then 'Portal' 
        when r.reffrom='INTERNET' then 'Internet'
        when r.reffrom='DEPARTMENT' then 'Department' else 'Newspaper' end as reffrom,
        t.tenderinfo as notes,portalurl,emd,t.docupload,t.docuploadfilename,t.docupload2,
        t.docupload2filename,t.docupload3,t.docupload3filename,t.appsts
    from tenderenquiry t
    join tendercategory tc on tc.tendercategoryid = t.tencategory
    join projecttype p on p.projecttypeid = t.sector
    join refdetails r on r.refdetailsid = t.reffrom
    join refersubdetails rd on rd.refersubdetailsid = t.refdetail
    join euser e on lower(e.username)=lower(t.created_by)
    where t.is_cancelled = 'F'
    and t.appsts IN ('NO', 'HOLD')
    and DATE(t.tenderdate) >= date('now')
    ) a
    WHERE (? = 'all' OR tenderpriority = ?)
  `,  

select_tender_pending_approvals_detail: `
  SELECT tenderenquiryid as id,tencategory as category,tencategory as tenderTitle,noticeno as referenceNo,department as department,
  estimatevalue as estimatedValue,tenderduedate as submissionDeadline,
  tenderpriority as urgency,dayscount as daysLeft,fullname as submittedBy,reffrom source,
  submittedDate as submittedDate,tenderinfo as notes FROM (
  select t.tenderenquiryid,t.docid,t.tendertitle,tc.tencategory,t.loc projectlocation,
  t.noticeno,t.tenderdate tenderduedate,t.enquirydate submittedDate,
    t.tendervalue as estimatevalue,p.projectstype as department,t.leadby submittedto,
    t.deptperson as departmentperson,e.firstname as fullname,t.created_on createdon,
    ABS(CAST(julianday(t.tenderdate) - julianday(date('now')) AS INTEGER)) dayscount,
    CASE 
            WHEN date(t.tenderdate) < date('now') 
                THEN 'LOW Priority'
            WHEN date(t.tenderdate) BETWEEN date('now') AND date('now', '+15 days') 
                THEN 'HIGH Priority'
            WHEN date(t.tenderdate) > date('now', '+15 days') 
                AND date(t.tenderdate) <= date('now', '+40 days') 
                THEN 'MEDIUM Priority'
        END AS tenderpriority,case when r.reffrom='PORTAL' then 'Portal' 
        when r.reffrom='INTERNET' then 'Internet'
        when r.reffrom='DEPARTMENT' then 'Department' else 'Newspaper' end as reffrom,
        t.tenderinfo as tenderinfo
    from tenderenquiry t
    join tendercategory tc on tc.tendercategoryid = t.tencategory
    join projecttype p on p.projecttypeid = t.sector
    join refdetails r on r.refdetailsid = t.reffrom
    join refersubdetails rd on rd.refersubdetailsid = t.refdetail
    join euser e on lower(e.username)=lower(t.created_by)
    where t.is_cancelled = 'F'
    and t.appsts IN ('NO', 'HOLD')
    and t.tenderenquiryid = ?
    ) a
  `,  

  select_tender_list_active: `
  select tb.tenderbasicid as id,t.tendervalue as estimatedValue,tb.emdamt as earnestMoney,
  t.noticeno as referenceNo,tc.tencategory as title,tb.sector as department,
  closingdate as submissionDeadline,ABS(CAST(julianday(date(closingdate)) - julianday(date('now')) AS INTEGER)) as daysLeft,
  CASE 
    WHEN DATE(tb.tendduedate) <= DATE('now', '-5 days')
        THEN 'Critical'
    WHEN DATE(tb.tendduedate) <= DATE('now', '-10 days')
        THEN 'Urgent'
    ELSE 'Normal'
  END AS priority
  from tenderbasic tb 
  join tenderenquiry t on tb.enquiryid=t.tenderenquiryid and t.tendercreateryn='YES'
  join tendercategory tc on t.tencategory =tc.tendercategoryid
  where date(tb.tendduedate) >= DATE('now')
  and tb.is_cancelled ='F'
  and appsts='YES'  
  `,

  select_tender_list_submitted: `
  select ts.tendersubmissionid as id,tc.tencategory as title,t.tendervalue estimatedValue,emdamt ourBidAmount,t.noticeno as referenceNo,
  tb.sector as department,submitteddate as submittedDate,
  ABS(CAST(julianday(closingdate) - julianday(date('now')) AS INTEGER)) daysToResult,
  closingdate resultDate
  from tendersubmission ts
  join tenderbasic tb on  tb.tenderbasicid = ts.tenderid
  join tenderenquiry t on tb.enquiryid=t.tenderenquiryid
  join tendercategory tc on t.tencategory =tc.tendercategoryid 
  where ts.is_cancelled ='F'
  and appsts='YES' 
  `,

  select_tender_list_won: `
  select tb.tenderbasicid as id,t.tendervalue as contractValue,
    t.noticeno as refNo,tc.tencategory as title,tb.sector as dept,
    ts.startdate as startDate,ts.awarddate as awardDate,ts.compledate as completionDate
    from tenderstsupdate ts
    join tenderbasic tb on  tb.tenderbasicid = ts.tenderid
    join tenderenquiry t on tb.enquiryid=t.tenderenquiryid
    join tendercategory tc on t.tencategory =tc.tendercategoryid
    join refdetails r on r.refdetailsid = t.reffrom
    where ts.is_cancelled ='F'
    and status='AWARDED'
    and appsts='YES'
  `,

  select_tender_list_lost: `
  select tb.tenderbasicid as id,t.tendervalue as contractValue,
    t.noticeno as refNo,tc.tencategory as title,tb.sector as dept,
    tb.docdate startDate,ts.docdate awardDate,'' completiondate
    from tenderstsupdate ts
    join tenderbasic tb on  tb.tenderbasicid = ts.tenderid
    join tenderenquiry t on tb.enquiryid=t.tenderenquiryid
    join tendercategory tc on t.tencategory =tc.tendercategoryid
    join refdetails r on r.refdetailsid = t.reffrom
    where ts.is_cancelled ='F'
    and status='AWARDED'
    and appsts='YES'
  `,

  select_my_meetings_details: `
    select t.tenmtbasicid as id,tc.workdesc as tenderTitle,t.docid as tenderId,t.mtdate as date,
    t.mttime as time,t.mtdurtime as duration,t.mttype as meetingType,t.locname as location,tm.stage as stage,
    td.mttype,t.firstrem,t.secondrem,t.remarks,tc.sector as department
    from tenmtbasic t
    join tenmttypmaster tm on tm.tenmttypmasterid=t.mtstg
    join tenmttypdetail td on td.tenmttypdetailid=t.meettyp
    join tenderbasic tc on tc.tenderbasicid = t.tenderid
    where t.tenmtbasicid=?
    and t.is_cancelled='F'
  `,

  select_my_meetings_attendees: `
    select tenmtattdetailid as id,ta.attendess name
    from tenmtattdetail ta
    where ta.tenmtbasicid=?
  `,

  select_my_meetings_agenda: `
    select tenmtadetailid as id,mtagenda as title
    from tenmtadetail tc
    where tc.tenmtbasicid=?
  `,

  select_my_meetings_competitors: `
  select co.tenmtupcdetailid as id,co.company as companyName,co.spersonname as responsiblePerson,
    co.cdesign as designation,co.phno as contactNumber,co.notes as notes,co.cwebsite as website
    from tenmtbasic t
    join tenmtupbasic tu on t.tenmtbasicid=tu.tdocid
    join tenmtupcdetail co on co.tenmtupbasicid=tu.tenmtupbasicid
    where t.tenmtbasicid=?
    and t.is_cancelled='F'
  `,

  select_my_meetings_competitors_tips: `
  select mp.tenmtpdetailid as id,mp.mtpoints meetingpoints
    from tenmtbasic t
    join tenmtupbasic tu on t.tenmtbasicid=tu.tdocid
    join tenmtpdetail mp on mp.tenmtupbasicid=tu.tenmtupbasicid
    where t.tenmtbasicid=?
    and t.is_cancelled='F'
  `,
   
  force_sync_tender_department: `
    SELECT TENDER_DEPARTMENTID, ENQUIRYDATE, ENTRYDT, TENDERTITLE, CNOTICENUM, NOTICENO, LOC, 
    TENDERDATE, TENDERVALUE, EMD, HOWRECEIVE, RECEIVEDATE, TENDERINFO, REFFROM, 
    REFDETAIL, TENCATEGORY, SECTOR, DEPTPERSON, CREATED_ON, CREATED_BY, CONTACTNO, 
    LATITUDE, LONGITUDE, SYNCSTATUS, LASTSYNCED FROM TENDER_DEPARTMENT
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

  force_sync_tender_department_document: `
    SELECT TENDER_DEPARTMENT_DOCUMENTID, TENDER_DEPARTMENTID, DOCUPLOAD, DOCUPLOADFILENAME, 
    DOCUPLOAD2, DOCUPLOAD2FILENAME, DOCUPLOAD3, DOCUPLOAD3FILENAME, SYNCSTATUS, LASTSYNCED 
    FROM TENDER_DEPARTMENT_DOCUMENT 
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

  force_sync_tender_internet: `
    SELECT TENDER_INTERNETID, ENQUIRYDATE, ENTRYDT, TENDERTITLE, NOTICENO, LOC, TENDERDATE, TENDERVALUE, EMD, 
    PORTALURL, RECEIVETHROUGH, TENDERINFO, REFFROM, REFDETAIL, TENCATEGORY, SECTOR, DEPTPERSON, CREATED_BY, 
    CREATED_ON, CONTACTNO, LATITUDE, LONGITUDE, WEBSITENAME, SYNCSTATUS, LASTSYNCED FROM TENDER_INTERNET
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

  force_sync_tender_internet_document: `
    SELECT TENDER_INTERNET_DOCUMENTID, TENDER_INTERNETID, DOCUPLOAD, DOCUPLOADFILENAME, DOCUPLOAD2, DOCUPLOAD2FILENAME, 
    DOCUPLOAD3, DOCUPLOAD3FILENAME, SYNCSTATUS, LASTSYNCED FROM TENDER_INTERNET_DOCUMENT
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

  force_sync_tender_newspaper: `
    SELECT TENDER_NEWSPAPERID, ENQUIRYDATE, ENTRYDT, TENDERTITLE, NOTICENO, LOC, TENDERDATE, TENDERVALUE, EMDAMT, PREBIDMEETINGDATE, TENDERINFO, REFFROM, 
    REFDETAIL, TENCATEGORY, SECTOR, DEPTPERSON, CREATED_BY, CREATED_ON, CONTACTNO, PAGENUMBER, PAGESIZE, ADSZIE, EMD, PREBIDDATE, LATITUDE, LONGITUDE, SYNCSTATUS, LASTSYNCED FROM TENDER_NEWSPAPER
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

  force_sync_tender_newspaper_document: `
    SELECT TENDER_NEWSPAPER_DOCUMENTID, TENDER_NEWSPAPERID, DOCUPLOAD, DOCUPLOADFILENAME, DOCUPLOAD2, DOCUPLOAD2FILENAME, DOCUPLOAD3, DOCUPLOAD3FILENAME, SYNCSTATUS, LASTSYNCED FROM TENDER_NEWSPAPER_DOCUMENT
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

  force_sync_tender_portal: `
    SELECT TENDER_PORTALID, ENQUIRYDATE, ENTRYDT, TENDERTITLE, NOTICENO, LOC, TENDERDATE, TENDERVALUE, EMD, PREBIDDATE, TENDERFEES, TENDERQUALIFY, PUBLISHONPORTAL, 
    TENDERINFO, REFFROM, REFDETAIL, TENCATEGORY, SECTOR, DEPTPERSON, CREATED_BY, CREATED_ON, CONTACTNO, LATITUDE, LONGITUDE, PORTALURL, TENDERIDORNUM, SYNCSTATUS, LASTSYNCED FROM TENDER_PORTAL
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

  force_sync_tender_portal_document: `
    SELECT TENDER_PORTAL_DOCUMENTID, TENDER_PORTALID, DOCUPLOAD, DOCUPLOADFILENAME, DOCUPLOAD2, DOCUPLOAD2FILENAME, DOCUPLOAD3, DOCUPLOAD3FILENAME, SYNCSTATUS, LASTSYNCED FROM TENDER_PORTAL_DOCUMENT
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

  force_sync_tender_approval: `
    SELECT TENDER_APPROVALID, TENDERENQUIRYID, APPSTS, APPON, USERNAME, REMARKS, SYNCSTATUS, LASTSYNCED FROM TENDER_APPROVAL
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
  `,

} as const;
