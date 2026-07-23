export const selectQueries = {

    /* ---------- SITE EXPENSE TABLES ---------- */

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



    select_executive_expense_category: `
        SELECT DISTINCT BC.BUDGETCATID,BCATEGORY FROM BUDGETCAT BC,BUDGETSUBCAT BS
        WHERE BC.BUDGETCATID=BS.BUDGETCATID 
        AND BC.BUDGETTYPE='Site Budget' 
        AND BS.SITEEXPYN='YES'
   `,




    select_executive_expense_subcategory: `
select budgetsubcatid,subcategory,b.weeklimit
from budgetcat a,budgetsubcat b
where a.budgetcatid=b.budgetcatid
and a.budgettype = 'Site Budget'
and b.SITEEXPYN='YES'
and a.budgetcatid=? 
  `,

    select_executive_expense_unit: `
select unitmastid,unitid
from unitmast
  `,

    //     select_executive_expense_requestNo: `
    //    SELECT u.unplanexpbasicid, u.docid
    // FROM unplanexpbasic u
    // JOIN unplanexpdetail ud ON u.unplanexpbasicid = ud.unplanexpbasicid
    // WHERE u.appstatus = 'APPROVED'
    // AND u.projid = ?
    // GROUP BY  u.unplanexpbasicid, u.docid
    // HAVING SUM(IFNULL(ud.transferamt,0)) - SUM(IFNULL(ud.utilizeamt,0)) > 0 AND SUM(IFNULL(ud.transferamt,0)) > 0
    // `,


    select_executive_expense_requestNo: `
SELECT  u.unplanexpbasicid,  u.docid,
    CASE
        WHEN SUM(IFNULL(ud.HAPCARD,0)) > 0 THEN 'CARD'
        WHEN SUM(IFNULL(ud.CASH,0)) > 0 THEN 'CASH'
        WHEN SUM(IFNULL(ud.REQRTGS,0)) > 0 THEN 'RTGS'
        ELSE ''  END AS paymode,
    SUM(IFNULL(ud.transferamt,0))-sum(IFNULL(ud.utilizeamt,0)) AS amount,ud.unplanexpdetailid
FROM unplanexpbasic u
JOIN unplanexpdetail ud
    ON u.unplanexpbasicid = ud.unplanexpbasicid
WHERE u.appstatus = 'APPROVED'
AND u.projid = ?
GROUP BY u.unplanexpbasicid, u.docid
HAVING    SUM(IFNULL(ud.transferamt,0)) - SUM(IFNULL(ud.utilizeamt,0)) > 0
    AND SUM(IFNULL(ud.transferamt,0)) > 0
`,



    select_executive_expense_vendor: `
    select partymastid,partyid,partyname,bcs_state
        from partymast pm
        where pm.ACTIVEYN='YES'
        and partycat in('SUPPLIER','TRANSPORTER')
        and IS_CANCELLED='F'
		and pm.PARTYID IS NOT NULL
		ORDER by PARTYID
  `,

    select_executive_expense_itemId: `
select c.itemmasterid,c.itemid, c.itemdesc description,c.smi smi,c.pcf pcf ,c.stock, c.purchaserate
from itemmaster c
where c.activeyn = 'YES'
order by 2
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
    LEFT JOIN (SELECT d.dpbasicid, MAX(d.appsequence) AS appsequence FROM dpappdetail d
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
     and not exists (
        select 1
        from dpappdetail r
        where r.dpbasicid = db.dpbasicid
        and upper(r.vstatus) = 'REJECTED'
    )
    AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
              ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
              and lower(pu.usercreid) = lower(?)
            )
        ) 
  `,

    Select_CategoryWise_SummaryList: `
     select bcategory,subcategory,sub_transactions,sub_amount,
    sum(sub_transactions) over (partition by bcategory) as category_transactions,
    sum(sub_amount) over (partition by bcategory) as category_amount,
    round( sub_amount * 100 / sum(sub_amount) over (partition by bcategory), 2) as sub_percent,
    ROUND(SUM(sub_amount) OVER (PARTITION BY bcategory) * 100 / SUM(sub_amount) OVER (),2 ) AS category_percent
    from
    ( select bc.bcategory,bs.subcategory, count(distinct db.dpbasicid) as sub_transactions, sum(db.netamt) as sub_amount
        from dpbasic db
        join dpdetail dd on db.dpbasicid = dd.dpbasicid
        join projectmast pm on db.projid = pm.projectmastid
        join budgetsubcat bs on db.expcat = bs.budgetsubcatid
        join budgetcat bc on db.budgetcat = bc.budgetcatid
        left join prjuserdetail pu on pu.projectmastid = pm.projectmastid
            and lower(pu.usercreid) = lower(?)
        where db.transid = 'petty_bill_entry'
        and pm.acccenter = 1704681445524
        and pm.workstatus = 1669617783395
        and db.is_cancelled = 'F'
        and date(db.docdate) between ? and ?
         and not exists (
        select 1
        from dpappdetail r
        where r.dpbasicid = db.dpbasicid
        and upper(r.vstatus) = 'REJECTED'
    )        and (
            ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            or (
                ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                and lower(pu.usercreid) = lower(?)
            )
        )
    group by  bc.bcategory, bs.subcategory)a
    order by  bcategory, sub_amount desc

  `,

    Select_HappayCardBalance: `
SELECT 
    SUM(A.PAMT) AS RECEIVED,
    SUM(A.MAMT) AS SPENDING,
    SUM(A.PAMT) - SUM(A.MAMT) AS PENDING,
    (SELECT FIRSTNAME FROM EUSER WHERE USERNAME = ?) AS ACCNAME,
    MAX(A.CREATED_ON) LASTUPDATE
FROM PETTYBILLCORE A
JOIN PROJECTMAST B ON A.PROJID = B.PROJECTMASTID
JOIN PRJUSERDETAIL PD ON B.PROJECTMASTID = PD.PROJECTMASTID
WHERE A.IS_CANCELLED = 'F'
AND LOWER(PD.USERCREID) = LOWER(?)
AND B.ACCCENTER = 1704681445524
AND B.WORKSTATUS = 1669617783395
AND (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(PD.USERCREID) = LOWER(?)
    )
)
    `,

    Select_Recent_Fund_Transfer: `
        SELECT *
        FROM
        (
            SELECT
                A.PETTYBILLCOREID,
                A.DOCID,
                A.DOCDATE,
                PM.PROJID,
                A.PAMT,
                A.MAMT,
                SUM(IFNULL(A.PAMT,0) - IFNULL(A.MAMT,0)) 
                    OVER (ORDER BY A.DOCDATE, A.PETTYBILLCOREID DESC) AS RUNNING_BALANCE,
                BC.BCATEGORY,
                A.BILLDESC,
                A.CREATED_ON
            FROM PETTYBILLCORE A
            JOIN PROJECTMAST PM 
                ON PM.PROJECTMASTID = A.PROJID
            JOIN PRJUSERDETAIL PD 
                ON PM.PROJECTMASTID = PD.PROJECTMASTID
            LEFT JOIN BUDGETCAT BC 
                ON BC.BUDGETCATID = A.BUDGETCATEGORY
            WHERE A.IS_CANCELLED = 'F'
            AND UPPER(PD.USERCREID) = UPPER(?)
            AND A.DOCDATE >= '2023-09-30'
            AND PM.PROJID = ?
            AND PM.ACCCENTER=1704681445524
            AND PM.WORKSTATUS=1669617783395 
            AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                OR (
                                    ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                    AND LOWER(PD.USERCREID) = LOWER(?)
                                )
                            )
        ) a
        WHERE CAST(PAMT AS REAL) > 0
        ORDER BY DOCDATE DESC, PETTYBILLCOREID 
    `,

    Select_Recent_Spending_List: `
        SELECT *
        FROM
        (
            SELECT
                A.PETTYBILLCOREID,
                A.DOCID,
                A.DOCDATE,
                PM.PROJID,
                A.PAMT,
                A.MAMT,
                SUM(IFNULL(A.PAMT,0) - IFNULL(A.MAMT,0)) 
                    OVER (ORDER BY A.DOCDATE, A.PETTYBILLCOREID DESC) AS RUNNING_BALANCE,
                BC.BCATEGORY,
                A.BILLDESC,
                A.CREATED_ON,
                BD.SUBCATEGORY,A.TYPEOFPAY
            FROM PETTYBILLCORE A
            JOIN PROJECTMAST PM 
                ON PM.PROJECTMASTID = A.PROJID
            JOIN PRJUSERDETAIL PD 
                ON PM.PROJECTMASTID = PD.PROJECTMASTID
            LEFT JOIN BUDGETCAT BC 
                ON BC.BUDGETCATID = A.BUDGETCATEGORY
            LEFT JOIN BUDGETSUBCAT BD
                ON A.SUBCAT=BD.BUDGETCATID 
            WHERE A.IS_CANCELLED = 'F'
            AND UPPER(PD.USERCREID) = UPPER(?)
            AND A.DOCDATE >= '2023-09-30'
            AND PM.PROJID = ?
            AND PM.ACCCENTER=1704681445524
            AND PM.WORKSTATUS=1669617783395 
            AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                OR (
                                    ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                    AND LOWER(PD.USERCREID) = LOWER(?)
                                )
                            )
        ) a
        WHERE CAST(MAMT AS REAL) > 0
        ORDER BY DOCDATE DESC, PETTYBILLCOREID
    `,

    // **********************Site Expenses*********************

    /********************  pending count *******************/


    select_exec_pending_count: `

SELECT COUNT(DPBASICID) PENDING,SUM(NETAMT) TOTALAMOUNT FROM (
SELECT DISTINCT DB.DPBASICID,DB.DOCID,DB.DOCDATE,DA.VSTATUS,DA.APPTYPE,DB.NETAMT FROM DPBASIC DB
JOIN DPDETAIL DD ON DB.DPBASICID=DD.DPBASICID
JOIN DPAPPDETAIL DA ON DA.DPBASICID=DB.DPBASICID
JOIN PROJECTMAST PM ON DB.PROJID=PM.PROJECTMASTID
left join prjuserdetail pu on pu.projectmastid=PM.projectmastid and lower(pu.usercreid) = lower(?)
WHERE DB.TRANSID='petty_bill_entry'
AND DA.APPTYPE='APPROVED'
AND DA.VSTATUS='NO'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395 
 and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    ))
`,
    /********************  approved count *******************/
    select_exec_approved_count: `
SELECT COUNT(DPBASICID) APPROVED,SUM(NETAMT) AMOUNT FROM (
SELECT DISTINCT DB.DPBASICID,DB.DOCID,DB.DOCDATE,DA.VSTATUS,DA.APPTYPE,DB.NETAMT FROM DPBASIC DB
JOIN DPDETAIL DD ON DB.DPBASICID=DD.DPBASICID
JOIN DPAPPDETAIL DA ON DA.DPBASICID=DB.DPBASICID
JOIN PROJECTMAST PM ON DB.PROJID=PM.PROJECTMASTID
left join prjuserdetail pu on pu.projectmastid=PM.projectmastid and lower(pu.usercreid) = lower(?)
WHERE DB.TRANSID='petty_bill_entry'
AND DA.APPTYPE='APPROVED'
AND DA.VSTATUS='YES'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395 
 and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    ))
`,
    /********************  rejected count *******************/
    select_exec_rejected_count: `
SELECT COUNT(DPBASICID) REJECTED ,SUM(NET) AMOUNT FROM (
SELECT DISTINCT DB.DPBASICID,DB.DOCID,DB.DOCDATE,DA.VSTATUS,DA.APPTYPE,DB.NET FROM DPBASIC DB
JOIN DPDETAIL DD ON DB.DPBASICID=DD.DPBASICID
JOIN DPAPPDETAIL DA ON DA.DPBASICID=DB.DPBASICID
JOIN PROJECTMAST PM ON DB.PROJID=PM.PROJECTMASTID
left join prjuserdetail pu on pu.projectmastid=PM.projectmastid and lower(pu.usercreid) = lower(?)
WHERE DB.TRANSID='petty_bill_entry'
AND DA.APPTYPE='APPROVED'
AND DA.VSTATUS='REJECTED'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395 
 and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    ))
`,
    /**********************  BUDGET PENDING **********************/
    select_exec_budget_pending: `
    SELECT SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending,
    SUM(CASE WHEN status = 'PENDING' THEN reqamount ELSE 0 END) AS amount
    FROM ( SELECT  CASE WHEN ? = 'SITE ACCOUNTANT ROLE'  AND maxseq.any_reject = 1  THEN 'REJECTED'
    WHEN ? = 'SITE ACCOUNTANT ROLE'  AND maxseq.max_vstatus = 'YES' THEN 'APPROVED'
    WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'NO' THEN 'PENDING'
    WHEN ap.vstatus = 'YES' THEN 'APPROVED' WHEN ap.vstatus = 'NO' THEN 'PENDING' ELSE 'REJECTED' END status,
    SUM(a.reqamount) reqamount
    FROM unplanexpdetail a
    JOIN unplanexpbasic b  ON a.unplanexpbasicid = b.unplanexpbasicid
    JOIN projectmast pm  ON b.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid  AND LOWER(pu.usercreid) = LOWER(?)
    JOIN budgetsubcat bs  ON a.expsubcat = bs.budgetsubcatid
    JOIN budgetcat bc  ON a.expcategory = bc.budgetcatid
    JOIN ( SELECT  ua.unplanexpbasicid, ua.vstatus, ua.arolename, ua.appsequence FROM unexpappdetail ua 
    WHERE ua.arolename = ?) ap ON b.unplanexpbasicid = ap.unplanexpbasicid
    LEFT JOIN (SELECT  u1.unplanexpbasicid,MAX(appsequence) max_seq,
    MAX(CASE WHEN appsequence = (SELECT MAX(appsequence) FROM unexpappdetail u2 
    WHERE u2.unplanexpbasicid = u1.unplanexpbasicid) THEN vstatus END) max_vstatus,
    MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END) any_reject  FROM unexpappdetail u1  
    GROUP BY u1.unplanexpbasicid) maxseq 
    ON b.unplanexpbasicid = maxseq.unplanexpbasicid
    WHERE b.is_cancelled = 'F'
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?) ))
    GROUP BY b.unplanexpbasicid, ap.vstatus, maxseq.max_vstatus, maxseq.any_reject) x
`,
    /**********************  BUDGET APPROVED **********************/
    select_exec_budget_approved: `
    SELECT SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) AS approved,
    SUM(CASE WHEN status = 'APPROVED' THEN reqamount ELSE 0 END) AS amount
    FROM ( SELECT  CASE WHEN ? = 'SITE ACCOUNTANT ROLE'  AND maxseq.any_reject = 1  THEN 'REJECTED'
    WHEN ? = 'SITE ACCOUNTANT ROLE'  AND maxseq.max_vstatus = 'YES' THEN 'APPROVED'
    WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'NO' THEN 'PENDING'
    WHEN ap.vstatus = 'YES' THEN 'APPROVED' WHEN ap.vstatus = 'NO' THEN 'PENDING' ELSE 'REJECTED' END status,SUM(a.reqamount) reqamount
    FROM unplanexpdetail a
    JOIN unplanexpbasic b  ON a.unplanexpbasicid = b.unplanexpbasicid
    JOIN projectmast pm  ON b.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid  AND LOWER(pu.usercreid) = LOWER(?)
    JOIN budgetsubcat bs  ON a.expsubcat = bs.budgetsubcatid
    JOIN budgetcat bc  ON a.expcategory = bc.budgetcatid
    JOIN ( SELECT  ua.unplanexpbasicid, ua.vstatus, ua.arolename, ua.appsequence FROM unexpappdetail ua 
    WHERE ua.arolename = ?) ap ON b.unplanexpbasicid = ap.unplanexpbasicid
    LEFT JOIN (SELECT  u1.unplanexpbasicid,MAX(appsequence) max_seq,
    MAX(CASE WHEN appsequence = (SELECT MAX(appsequence) FROM unexpappdetail u2 WHERE u2.unplanexpbasicid = u1.unplanexpbasicid) THEN vstatus END) max_vstatus,
    MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END) any_reject  FROM unexpappdetail u1  GROUP BY u1.unplanexpbasicid) maxseq 
    ON b.unplanexpbasicid = maxseq.unplanexpbasicid
    WHERE b.is_cancelled = 'F'
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?) ))
    GROUP BY b.unplanexpbasicid, ap.vstatus, maxseq.max_vstatus, maxseq.any_reject) x
`,
    //     /**********************  BUDGET REJECTED  **********************/

    select_exec_budget_rejected: `
    SELECT SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected,
    SUM(CASE WHEN status = 'REJECTED' THEN reqamount ELSE 0 END) AS amount
    FROM ( SELECT  CASE WHEN ? = 'SITE ACCOUNTANT ROLE'  AND maxseq.any_reject = 1  THEN 'REJECTED'
    WHEN ? = 'SITE ACCOUNTANT ROLE'  AND maxseq.max_vstatus = 'YES' THEN 'APPROVED'
    WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'NO' THEN 'PENDING'
    WHEN ap.vstatus = 'YES' THEN 'APPROVED' WHEN ap.vstatus = 'NO' THEN 'PENDING' ELSE 'REJECTED' END status,SUM(a.reqamount) reqamount
    FROM unplanexpdetail a
    JOIN unplanexpbasic b  ON a.unplanexpbasicid = b.unplanexpbasicid
    JOIN projectmast pm  ON b.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid  AND LOWER(pu.usercreid) = LOWER(?)
    JOIN budgetsubcat bs  ON a.expsubcat = bs.budgetsubcatid
    JOIN budgetcat bc  ON a.expcategory = bc.budgetcatid
    JOIN ( SELECT  ua.unplanexpbasicid, ua.vstatus, ua.arolename, ua.appsequence FROM unexpappdetail ua 
    WHERE ua.arolename = ?) ap ON b.unplanexpbasicid = ap.unplanexpbasicid
    LEFT JOIN (SELECT  u1.unplanexpbasicid,MAX(appsequence) max_seq,
    MAX(CASE WHEN appsequence = (SELECT MAX(appsequence) FROM unexpappdetail u2 WHERE u2.unplanexpbasicid = u1.unplanexpbasicid) THEN vstatus END) max_vstatus,
    MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END) any_reject  FROM unexpappdetail u1  GROUP BY u1.unplanexpbasicid) maxseq 
    ON b.unplanexpbasicid = maxseq.unplanexpbasicid
    WHERE b.is_cancelled = 'F'
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?) ))
    GROUP BY b.unplanexpbasicid, ap.vstatus, maxseq.max_vstatus, maxseq.any_reject) x
	`,

    select_exec_total_amount: `
select COUNT(BR.SEBRBASICID) TOTAL,SUM(totamt) TOTALAMOUNT from sebrbasic br
JOIN PROJECTMAST PM ON br.PROJID=PM.PROJECTMASTID
left join prjuserdetail pu on pu.projectmastid=PM.projectmastid and lower(pu.usercreid) = lower(:usercreid)
where br.is_cancelled='F'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and ( :ROLENAME in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            :ROLENAME not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(:usercreid)
                        )
                    )					
					
	`	,

    // *********** Happay Card Fund Transfer ************
    select_fund_trns_happay_partial: `
SELECT sum(transamt) transmat,sum(dappamt) dappamt,sum(partialamt) partialamt
from (
SELECT SUM(transamt) transamt,(dappamt) dappamt,SUM(partialamt) partialamt
FROM (
SELECT *
FROM
(
SELECT
        b.dtransamt AS transamt,
        (b.dappamt) AS dappamt,
        c.unplanexpbasicid,
        sum(case when b.dappamt=b.dtransamt then 1 else 0 end) fullamt,
       sum(case when b.dappamt<>b.dtransamt then 1 else 0 end) partialamt
    FROM unplanhaptransbasic a
    JOIN unplanhaptransdetail b 
        ON a.unplanhaptransbasicid = b.unplanhaptransbasicid
    JOIN unplanexpdetail c 
        ON b.sebrwdetailid = c.unplanexpdetailid
    JOIN projectmast pm 
        ON a.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid 
        AND LOWER(pu.usercreid) = LOWER(?)
    WHERE pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND a.is_cancelled = 'F'
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
        )
        AND b.DTRANSAMT<>0 
    GROUP BY b.dtransamt, c.unplanexpbasicid,b.DAPPAMT
    )a WHERE PARTIALAMT<>0
    )a
    GROUP BY UNPLANEXPBASICID,dappamt
    )a
    `,

    select_fund_trns_happay_full_amt: `
SELECT sum(transamt) transmat,sum(dappamt) dappamt,sum(fullamt) fullamt
from (
SELECT SUM(transamt) transamt,(dappamt) dappamt,SUM(fullamt) fullamt
FROM (
SELECT *
FROM
(
SELECT
        b.dtransamt AS transamt,
        (b.dappamt) AS dappamt,
        c.unplanexpbasicid,
        sum(case when b.dappamt=b.dtransamt then 1 else 0 end) fullamt,
       sum(case when b.dappamt<>b.dtransamt then 1 else 0 end) partialamt
    FROM unplanhaptransbasic a
    JOIN unplanhaptransdetail b 
        ON a.unplanhaptransbasicid = b.unplanhaptransbasicid
    JOIN unplanexpdetail c 
        ON b.sebrwdetailid = c.unplanexpdetailid
    JOIN projectmast pm 
        ON a.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid 
        AND LOWER(pu.usercreid) = LOWER(?)
    WHERE pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND a.is_cancelled = 'F'
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
        )
        AND b.DTRANSAMT<>0 
    GROUP BY b.dtransamt, c.unplanexpbasicid,b.DAPPAMT
    ) WHERE fullamt<>0
    )
    GROUP BY UNPLANEXPBASICID,dappamt
    )`,

    select_fund_trns_happay_trnsamt: `
        SELECT
        sum(b.dtransamt) AS transamt
    FROM unplanhaptransbasic a
    JOIN unplanhaptransdetail b 
        ON a.unplanhaptransbasicid = b.unplanhaptransbasicid
    JOIN unplanexpdetail c 
        ON b.sebrwdetailid = c.unplanexpdetailid
    JOIN projectmast pm 
        ON a.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid 
        AND LOWER(pu.usercreid) = LOWER(?)
    WHERE pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND a.is_cancelled = 'F'
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
        )
        AND b.DTRANSAMT<>0 
        and date(docdate) BETWEEN date('now','start of month') AND date('now')
            
        `,

    // select_fund_trns_happay: `
    // select count(*) from unplanhaptransdetail a
    // -- join unplanhaptransdetail b on a.unplanhaptransbasicid=b.unplanhaptransbasicid
    // -- join projectmast pm on a.projid=pm.projectmastid
    // -- where pm.acccenter=1704681445524
    // -- and pm.workstatus=1669617783395 
    // -- and a.is_cancelled='F'                
    // -- group by a.docid,a.tottransamt
    // `,

    select_test_transfers: `
SELECT 
a.docid,
a.tottransamt,
sum(b.dappamt)
FROM unplanhaptransbasic a
JOIN unplanhaptransdetail b 
ON a.unplanhaptransbasicid=b.unplanhaptransbasicid
GROUP BY a.docid;
`,
    select_fund_trns_project_details: `
select pm.projectmastid,pm.projid from projectmast pm  
left join prjuserdetail pud on pud.projectmastid=pm.projectmastid 
WHERE (
    :rolename in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (
      :rolename not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      and lower(pud.usercreid) = lower(:usercreid)
    )
  )
    `,

    // **********************MY Site Expenses*********************

    SELECT_MY_EXPENSE_PROJECTS: `
select pm.projectmastid as projectmastid,pm.projid as projid from projectmast pm  
left join prjuserdetail pud on pud.projectmastid=pm.projectmastid  AND LOWER(pud.USERCREID) = LOWER(?)
join workstatus w  on pm.workstatus = w.workstatusid
where w.pworkstatusid = 'OG'
AND PM.ACCCENTER=1704681445524
and (pm.is_cancelled = 'F' or pm.is_cancelled is null)
and (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
      ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      AND LOWER(PUD.USERCREID) = LOWER(?)
    )
  )
    union
select 1,'All Projects'
order by 1
    `,

    SELECT_MY_EXPENSE_COUNT: `
SELECT count(DISTINCT db.dpbasicid) as TOTCOUNT,
COUNT(DISTINCT CASE WHEN da.vstatus = 'YES' THEN db.dpbasicid END) AS APPROVEDCOUNT,
COUNT(DISTINCT CASE WHEN da.vstatus = 'NO' THEN db.dpbasicid END) AS PENDINGCOUNT,
COUNT(DISTINCT CASE WHEN da.vstatus NOT IN ('YES','NO') THEN db.dpbasicid END) AS REJECTEDCOUNT,
SUM(CASE WHEN DA.VSTATUS IN ('YES','NO') THEN DB.NET ELSE 0 END) AS TOTALAMOUNT
FROM DPBASIC DB
JOIN DPDETAIL DD ON DB.DPBASICID=DD.DPBASICID
left JOIN DPAPPDETAIL DA ON DA.DPBASICID=DB.DPBASICID
JOIN PROJECTMAST PM ON DB.PROJID=PM.PROJECTMASTID
JOIN (SELECT MAX(APPSEQUENCE) APPSEQUENCE,DPBASICID FROM DPAPPDETAIL 
GROUP BY DPBASICID) A ON A.DPBASICID=DA.DPBASICID AND A.APPSEQUENCE=DA.APPSEQUENCE
LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
JOIN BUDGETSUBCAT BS ON DB.EXPCAT=BS.BUDGETSUBCATID
WHERE DB.TRANSID='petty_bill_entry'
AND PM.ACCCENTER=1704681445524
AND PM.WORKSTATUS=1669617783395
AND DB.IS_CANCELLED='F'
AND (PM.PROJID=? OR ?='All Projects')
AND DATE(DB.DOCDATE) BETWEEN ? AND ?
AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
AND LOWER(PU.USERCREID) = LOWER(?)))
`,

    SELECT_MY_EXPENSE_ALL_LIST: `
select distinct db.dpbasicid as dpbasicid,db.docid as docid,db.docdate as docdate,
case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end as status,
da.apptype as apptype,pm.projid as projid,db.net as amount,da.approvedby as approvedby,
da.remarks as reason,bs.subcategory as subcategory,group_concat(dd.eitemid, char(10)) as eitemid,da.arolename as arolename,
db.created_on as created_on,eu.firstname as firstname ,db.created_by as creared_by
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join euser eu on lower(eu.username)=lower(db.CREATED_BY)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and (pm.projid=? or ?='All Projects')
AND DATE(db.DOCDATE) BETWEEN ? AND ?
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
and lower(pu.usercreid) = lower(?))) 
group by db.dpbasicid,db.docid,db.docdate,da.vstatus,da.apptype,pm.projid,db.net,da.approvedby,da.remarks,
bs.subcategory,da.arolename,db.created_on,eu.firstname,db.created_by
order by dpbasicid
        `,

    SELECT_MY_EXPENSE_PENDING_LIST: `
select distinct db.dpbasicid as dpbasicid,db.docid as docid,db.docdate as docdate,
case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end as status,
da.apptype as apptype,pm.projid as projid,db.net as amount,da.approvedby as approvedby,
da.remarks as reason,bs.subcategory as subcategory,group_concat(dd.eitemid, char(10)) as eitemid,da.arolename as arolename
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and da.vstatus='NO'
and (pm.projid=? or ?='All Projects')
AND DATE(db.DOCDATE) BETWEEN ? AND ?
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
and lower(pu.usercreid) = lower(?))) 
group by db.dpbasicid,db.docid,db.docdate,da.vstatus,da.apptype,pm.projid,db.net,da.approvedby,da.remarks,bs.subcategory,da.arolename
order by dpbasicid
    `,

    SELECT_MY_EXPENSE_APPROVED_LIST: `
select distinct db.dpbasicid as dpbasicid,db.docid as docid,db.docdate as docdate,
case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end as status,
da.apptype as apptype,pm.projid as projid,db.net as amount,da.approvedby as approvedby,
da.remarks as reason,bs.subcategory as subcategory,group_concat(dd.eitemid, char(10)) as eitemid,da.arolename as arolename
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and da.vstatus='YES'
and (pm.projid=? or ?='All Projects')
AND DATE(db.DOCDATE) BETWEEN ? AND ?
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
and lower(pu.usercreid) = lower(?))) 
group by db.dpbasicid,db.docid,db.docdate,da.vstatus,da.apptype,pm.projid,db.net,da.approvedby,da.remarks,bs.subcategory,da.arolename
order by dpbasicid
    `,

    SELECT_MY_EXPENSE_REJECTED_LIST: `
select distinct db.dpbasicid as dpbasicid,db.docid as docid,db.docdate as docdate,
case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end as status,
da.apptype as apptype,pm.projid as projid,db.net as amount,da.approvedby as approvedby,
da.remarks as reason,bs.subcategory as subcategory,group_concat(dd.eitemid, char(10)) as eitemid,da.arolename as arolename
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and da.vstatus='REJECTED'
and (pm.projid=? or ?='All Projects')
AND DATE(db.DOCDATE) BETWEEN ? AND ?
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
and lower(pu.usercreid) = lower(?))) 
group by db.dpbasicid,db.docid,db.docdate,da.vstatus,da.apptype,pm.projid,db.net,da.approvedby,da.remarks,bs.subcategory,da.arolename
order by dpbasicid
`,

    SELECT_MY_EXPENSE_DETAIL_LIST: `
select distinct db.dpbasicid as dpbasicid,db.docid as docid,db.docdate as docdate,
case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end as status,
da.apptype as apptype,pm.projid as projid,db.net as amount,da.remarks as reason,bs.subcategory as subcategory,
group_concat(dd.eitemid, char(10)) as eitemid,da.approvedby as approvedby,da.approvedon as approvedon,
da.arolename as arolename,db.docupload as objectid,db.docuploadfilename as docuploadfilename,eu.firstname submittedby,
db.created_on submittedon,0 as requestedamount
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join euser eu on lower(db.created_by)=lower(eu.username)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F' 
and db.dpbasicid=?
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
and lower(pu.usercreid) = lower(?))) 
group by db.dpbasicid,db.docid,db.docdate,da.apptype,pm.projid,db.net,da.remarks,bs.subcategory,
da.approvedby,da.approvedon,da.arolename,db.docupload,db.docuploadfilename,eu.firstname,vstatus,db.created_on
order by dpbasicid
`,



    /*****************  expense detail all list ***************************/

    select_executive_all_expenses: `
select distinct db.dpbasicid,db.docid,db.docdate,case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end status,
da.apptype,pm.projid,db.net as amount,
da.approvedby,da.remarks reason,BS.SUBCATEGORY from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join BUDGETSUBCAT BS on DB.EXPCAT=BS.BUDGETSUBCATID
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F' 
-- and (pm.projid=:projectid or 'ALL PROJECTS':projectid)
 and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    ) order by db.docdate desc, db.dpbasicid desc
                         limit ? offset ?
	`,



    select_executive_prjct: `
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

    /***************** AGM Dashboard ***************************/
    select_agm_dashboard: `
select sum(approved) approved,sum(pending) pending,sum(rejected) rejected
from(
select count(distinct db.dpbasicid) approved,0 pending,0 rejected
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(db.created_by)=lower(eu.username)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F' 
and da.arolename='AGM ROLE'
and da.vstatus='YES'
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    )           
union all
select 0, count(distinct db.dpbasicid) pending,0
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(db.created_by)=lower(eu.username)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F' 
and da.arolename='AGM ROLE'
and da.vstatus='NO'
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    )
union all                    
select 0,0, count(distinct db.dpbasicid) rejected
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(db.created_by)=lower(eu.username)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F' 
and da.arolename='AGM ROLE'
and da.vstatus='REJECTED'
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    )) a
                     `,

    select_agm_pending_approval: `
select db.dpbasicid as Dpbasicid ,db.docid as Docid ,db.docdate as Docdate,pm.projid as Projid,db.netamt as Amount,bs.subcategory as Subcategory,  GROUP_CONCAT(dd.eitemid, ',') AS Eitemids,
GROUP_CONCAT(dd.itemremark, ',') AS Itemremarks,eu.firstname as Accountant,eu.rolename as Role,db.created_on as Submittedon,bc.bcategory as Bcategory ,da.apptype as Apptype,
da.approvedby as Approvedby,da.approvedon as Approvedon,da.arolename as Arolename,db.typesofpay as Typesofpay,db.docupload as Docupload,db.docuploadfilename as Docuploadfilename,dn.status as status
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(db.created_by)=lower(eu.username)
join (SELECT CASE WHEN VSTATUS='NO'THEN 'PM Not Approved' ELSE 'PM Approved' end status,dpbasicid FROM dpappdetail  WHERE  AROLENAME='PM ROLE') dn on dn.dpbasicid=db.dpbasicid
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and da.arolename ='AGM ROLE'
and da.vstatus='NO'
AND ( da.appsequence = 1
     OR EXISTS ( SELECT 1 FROM dpappdetail prev WHERE prev.dpbasicid = da.dpbasicid AND prev.appsequence = da.appsequence - 1 AND prev.vstatus = 'YES' )
     OR ( da.arolename = ?
     AND EXISTS ( SELECT 1 FROM dpappdetail pm WHERE pm.dpbasicid = da.dpbasicid AND pm.arolename = ? AND pm.vstatus = 'YES' ))) 
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                        or (
                              ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            and lower(pu.usercreid) = lower(?)
                        )
                    )
group by db.dpbasicid,db.docid,db.docdate,pm.projid,db.netamt,bs.subcategory,eu.firstname,eu.rolename,db.created_on,bc.bcategory
,bc.bcategory,da.apptype,da.approvedby,da.approvedon,da.arolename,db.typesofpay,db.docupload,db.docuploadfilename,dn.status
order by db.dpbasicid desc
LIMIT 12
 
 `,

    select_pgm_pending_recent_activity: `
SELECT db.dpbasicid,db.docid, pm.projid,da.approvedon AS hours_diff
FROM dpbasic db
JOIN dpdetail dd ON db.dpbasicid = dd.dpbasicid
JOIN dpappdetail da ON da.dpbasicid = db.dpbasicid
JOIN projectmast pm ON db.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND LOWER(pu.usercreid) = LOWER(?)
JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
JOIN euser eu ON LOWER(db.created_by) = LOWER(eu.username)
WHERE db.transid = 'petty_bill_entry'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND db.is_cancelled = 'F'
AND da.arolename = 'P & M ROLE'
AND da.vstatus = 'YES'
AND (
        ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
     OR (
            ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)
        )
    )
ORDER BY 
    substr(da.approvedon, 7, 4) DESC,
    substr(da.approvedon, 4, 2) DESC,
    substr(da.approvedon, 1, 2) DESC,
    substr(da.approvedon, 12) DESC;
`,


    select_list_all_expenses_by_role: `
        select db.dpbasicid,db.docid,db.docdate,pm.projid,db.netamt amount,bs.subcategory,GROUP_CONCAT(dd.eitemid, ',') AS eitemids,
        GROUP_CONCAT(dd.itemremark, ',') AS itemremarks,eu.firstname accountant,db.created_on submittedon,bc.bcategory,da.apptype,
        da.approvedby,da.approvedon,da.arolename,db.typesofpay,CASE
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.any_reject = 1
                        THEN 'REJECTED'
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.max_vstatus = 'YES'
                        THEN 'APPROVED'
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.max_vstatus = 'NO'
                        THEN 'PENDING'
                    WHEN da.vstatus = 'YES'
                        THEN 'APPROVED'
                    WHEN da.vstatus = 'NO'
                        THEN 'PENDING'
                    ELSE 'REJECTED'
                END AS status,
        (SELECT GROUP_CONCAT(dp1.arolename || '|' || (case when dp1.vstatus='YES' then 'APPROVED' when dp1.vstatus='NO' then 'PENDING' else 'REJECTED' end), ';') 
         FROM dpappdetail dp1 WHERE dp1.dpbasicid = db.dpbasicid AND dp1.arolename <> 'SITE ACCOUNTANT ROLE' ORDER BY dp1.appsequence) as workflow_str
        from dpbasic db
        join dpdetail dd on db.dpbasicid=dd.dpbasicid
        join dpappdetail da on da.dpbasicid=db.dpbasicid
        join projectmast pm on db.projid=pm.projectmastid
        left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
        join budgetsubcat bs on db.expcat=bs.budgetsubcatid
        join budgetcat bc on db.budgetcat=bc.budgetcatid
        join euser eu on lower(db.created_by)=lower(eu.username)
        LEFT JOIN
            (
                SELECT
                    d1.dpbasicid,
                    MAX(appsequence) AS max_seq,
                    MAX(
                        CASE
                            WHEN appsequence =
                                (SELECT MAX(appsequence)
                                FROM dpappdetail d2
                                WHERE d2.dpbasicid = d1.dpbasicid)
                            THEN vstatus
                        END
                    ) AS max_vstatus,
                    MAX(
                        CASE
                            WHEN vstatus = 'REJECTED'
                            THEN 1
                            ELSE 0
                        END
                    ) AS any_reject
                FROM dpappdetail d1
                GROUP BY d1.dpbasicid
            ) maxseq
                ON db.dpbasicid = maxseq.dpbasicid
        JOIN ( SELECT  ua.dpbasicid, ua.vstatus, ua.arolename, ua.appsequence FROM dpappdetail ua WHERE ua.arolename = ?) ap on ap.dpbasicid=db.dpbasicid         
        where db.transid='petty_bill_entry'
        and pm.acccenter=1704681445524
        and pm.workstatus=1669617783395
        and db.is_cancelled='F' 
        and da.arolename=?
        and (pm.projid=? or 'ALL PROJECTS'=?)
        and (bc.bcategory=? or 'ALL CATEGORY'=?)
        and (eu.firstname || ' - ' || eu.mobilenumber=? or 'ALL EXECUTIVES'=?)
        and date(db.docdate) between ? and ?
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                or (
                                    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                    and lower(pu.usercreid) = lower(?)
                                )
                            ) 
        AND (
    ap.appsequence = 1
    OR EXISTS (
        SELECT 1
        FROM dpappdetail prev
        WHERE prev.dpbasicid = ap.dpbasicid
        AND prev.appsequence = ap.appsequence - 1
        AND prev.vstatus = 'YES'
    )
      OR (
        ap.arolename = ?
AND (
    (
        ? IN ('GMT ROLE','ERP AUDIT ROLE','P & M ROLE')
        AND EXISTS (
            SELECT 1
            FROM dpappdetail pm
            WHERE pm.dpbasicid = ap.dpbasicid
            AND pm.arolename = 'AGM ROLE'
            AND pm.vstatus = 'YES'
        )
    )
    OR
    (        ? = 'ADMINISTRATIVE ROLE'
        AND EXISTS (
            SELECT 1
            FROM dpappdetail pm
            WHERE pm.dpbasicid = ap.dpbasicid
            AND pm.arolename IN (
                'GMT ROLE',
                'ERP AUDIT ROLE',
                'P & M ROLE'
            )
            AND pm.vstatus = 'YES'
        )
    )
)
    )
)
AND NOT EXISTS (
    SELECT 1
    FROM dpappdetail prev_rej
    WHERE prev_rej.dpbasicid = ap.dpbasicid
    AND prev_rej.appsequence < ap.appsequence
    AND prev_rej.vstatus = 'REJECTED'
)                     
group by db.dpbasicid,db.docid,db.docdate,pm.projid,db.netamt,bs.subcategory,eu.firstname,db.created_on,bc.bcategory,
da.apptype,da.approvedby,da.approvedon,da.arolename,db.typesofpay,max_vstatus,any_reject,da.vstatus,workflow_str
    `,

    select_workflow_indicator: `
select arolename rolename, case when vstatus='YES' then 'APPROVED' when vstatus='NO' then 'PENDING' else 'REJECTED' end status from dpappdetail
where dpbasicid=? ORDER  by appsequence
`,

    select_list_only_expenses: `
select 
    db.dpbasicid,
    db.docid,
    db.docdate,
    pm.projid,
    db.netamt as amount,
    bs.subcategory,
    GROUP_CONCAT(dd.eitemid, ',') AS eitemids,
    GROUP_CONCAT(dd.itemremark, ',') AS itemremarks,
    eu.firstname as accountant,
    db.created_on as submittedon,
    bc.bcategory,
    da.apptype,
    da.approvedby,
    da.approvedon,
    da.arolename,
    db.typesofpay,
    dn.approval_status
from dpbasic db
join dpdetail dd on db.dpbasicid = dd.dpbasicid
join dpappdetail da on da.dpbasicid = db.dpbasicid
join projectmast pm on db.projid = pm.projectmastid
left join prjuserdetail pu 
    on pu.projectmastid = pm.projectmastid 
    and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat = bs.budgetsubcatid
join budgetcat bc on db.budgetcat = bc.budgetcatid
join euser eu on lower(db.created_by) = lower(eu.username)

JOIN (
    SELECT dpbasicid,
           GROUP_CONCAT(approval_text, ', ') AS approval_status
    FROM (
        SELECT
            t1.dpbasicid,
            t1.arolename || ' ' ||
            CASE
                WHEN t1.vstatus = 'NO' THEN 'Pending'
                WHEN t1.vstatus = 'YES' THEN 'Approved'
                WHEN t1.vstatus = 'REJECTED' THEN 'Rejected'
            END AS approval_text
        FROM dpappdetail t1
        ORDER BY t1.appsequence
    ) a
    GROUP BY dpbasicid
) dn ON dn.dpbasicid = db.dpbasicid
where db.transid = 'petty_bill_entry'
and pm.acccenter = 1704681445524
and pm.workstatus = 1669617783395
and db.is_cancelled = 'F'
and da.arolename = ?
and db.docdate between ? and ?
and (
    ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (
        ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        and lower(pu.usercreid) = lower(?)
    )
)
group by 
    db.dpbasicid, db.docid, db.docdate, pm.projid, db.netamt,
    bs.subcategory, eu.firstname, db.created_on,
    bc.bcategory, da.apptype, da.approvedby,
    da.approvedon, da.arolename, db.typesofpay, dn.approval_status;
`,


    select_load_all_exp_first: `
SELECT projid 
FROM PROJECTMAST
WHERE acccenter=1704681445524
AND workstatus=1669617783395
ORDER BY projid`,

    /****************** Pending Fund Transfers  *******************************/

    /*PM ROLE*/
    select_pending_fund_transfer_ho: `
SELECT ue.unplanexpbasicid,ue.docid,ue.expdate,GROUP_CONCAT(bs.subcategory, ', ') AS subcategory,pm.projid,
GROUP_CONCAT(ed.exppurpose, ', ') AS exppurpose,eu.firstname,ue.totappamt,ap.arolename,
IFNULL(SUM(ed.transferamt), 0) AS transferamt,
IFNULL(SUM(ed.appamt), 0) - IFNULL(SUM(ed.transferamt), 0) AS pendingtransfer,IFNULL(SUM(ed.transferamt), 0)-ifnull(sum(ed.UTILIZEAMT),0) as balanceamt,ap.approvedon as approvedon,
ue.created_on as createdon,up.created_on wallaetupdateon
FROM unplanexpbasic ue
JOIN unplanexpdetail ed ON ue.unplanexpbasicid = ed.unplanexpbasicid
JOIN unexpappdetail ap ON ap.unplanexpbasicid = ue.unplanexpbasicid
AND ap.arolename = 'ACCOUNTS ROLE'
AND ap.vstatus = 'YES'
JOIN projectmast pm ON ue.projid = pm.projectmastid
JOIN budgetsubcat bs ON ed.expsubcat = bs.budgetsubcatid
LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid 
AND LOWER(pu.usercreid) = LOWER(?)
JOIN euser eu ON LOWER(ue.created_by) = LOWER(eu.username)
LEFT join (SELECT max(ut.CREATED_ON) created_on,u.unplanexpbasicid  FROM unplanhaptransbasic ut  
join unplanhaptransdetail td on ut.UNPLANHAPTRANSBASICID=td.UNPLANHAPTRANSBASICID 
join unplanexpbasic u on td.REQUESTNO=u.unplanexpbasicid  
group by u.unplanexpbasicid) up on ue.unplanexpbasicid =up.unplanexpbasicid 
WHERE ue.is_cancelled = 'F'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND (? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
AND LOWER(pu.usercreid) = LOWER(?)))
GROUP BY  ue.unplanexpbasicid,ue.docid,ue.expdate,eu.firstname,ue.totappamt,ap.arolename,pm.projid,ap.approvedon,ue.created_on,up.created_on
HAVING  ifnull(sum(ed.transferamt),0)=0 and SUM(ed.appamt)>0  
`,

    select_pending_fund_transfer_current_hpy_balance_ho: `
    SELECT 
        SUM(A.PAMT) - SUM(A.MAMT) AS balanceamt
    FROM pettybillcore A
    JOIN projectmast B 
        ON A.PROJID = B.PROJECTMASTID
    JOIN prjuserdetail PD 
        ON B.PROJECTMASTID = PD.PROJECTMASTID
    JOIN euser EU
        ON LOWER(PD.USERCREID) = LOWER(EU.USERNAME)
    WHERE A.IS_CANCELLED = 'F'
    AND EU.FIRSTNAME = ?
    AND B.ACCCENTER = 1704681445524
    AND B.WORKSTATUS = 1669617783395
`,

    select_transfer_statistics_Ho: `
select sum(fullamt) fullcount,sum(partialamt) partialcount,sum(fvalue) fvalue,sum(pvalue) pvalue,sum(transamt) transamt,sum(pendingamt) pendingamount,sum(fullamt)+sum(partialamt) completedcount
    from(
    select count(*) fullamt,0 partialamt,ifnull(sum(dappamt),0) fvalue,0 pvalue,0 transamt, 0 pendingamt
    from
    (
    select a.docid,a.tottransamt transamt,sum(b.dappamt) dappamt
    from unplanhaptransbasic a
    join unplanhaptransdetail b on a.unplanhaptransbasicid=b.unplanhaptransbasicid
    join unplanexpdetail c on b.sebrwdetailid=c.unplanexpdetailid
    join projectmast pm on a.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and a.is_cancelled='F'
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            or (
                                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                and lower(pu.usercreid) = lower(?)
                            )
                        )
AND date(a.docdate) >= date('now','start of month')
AND date(a.docdate) < date('now','start of month','+1 month')
    group by a.docid,a.tottransamt
    )b
    where ifnull(transamt,0)=ifnull(dappamt,0)
    union all
    select 0 fullamt, count(*) partialamt,0 fvalue,ifnull(sum(transamt),0) pvalue,sum(transamt) transamt, 0 pendingamt
    from
    (
    select a.docid,a.tottransamt transamt,sum(b.dappamt) dappamt from unplanhaptransbasic a
    join unplanhaptransdetail b on a.unplanhaptransbasicid=b.unplanhaptransbasicid
    join unplanexpdetail c on b.sebrwdetailid=c.unplanexpdetailid
    join projectmast pm on a.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and a.is_cancelled='F'
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            or (
                                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                and lower(pu.usercreid) = lower(?)
                            )
                        )
AND date(a.docdate) >= date('now','start of month')
AND date(a.docdate) < date('now','start of month','+1 month')                    
    group by a.docid,a.tottransamt
    )a
    where ifnull(transamt,0)<>ifnull(dappamt,0)
   union all
    SELECT 0 fullamt,0 partialamt,0 fvalue,0,SUM(transferamt), sum(appamt)-SUM(transferamt) AS pendingamt
FROM (
    SELECT u.unplanexpbasicid, SUM(IFNULL(ud.appamt,0)) AS appamt, SUM(IFNULL(ud.transferamt,0)) AS transferamt
    FROM unplanexpbasic u
    JOIN unplanexpdetail ud ON u.unplanexpbasicid = ud.unplanexpbasicid
    join unexpappdetail ua on u.unplanexpbasicid = ua.unplanexpbasicid
    join projectmast pm on u.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
AND date(u.expdate) >= date('now','start of month')
AND date(u.expdate) < date('now','start of month','+1 month')
   and ua.AROLENAME ='ACCOUNTS ROLE' and ua.VSTATUS ='YES'
    GROUP BY u.unplanexpbasicid
    HAVING SUM(IFNULL(ud.transferamt,0))=0 )d
    ) c
`,

    /***************  recent transfers ***************************/
    select_HO_Acc_Recent_transfer: `
    select distinct tr.unplanhaptransbasicid,sum(tr.tottransamt) as tottransamt,sum(ed.appamt) as appamt,
    sum(tr.tottransamt) as transferamt,eu.firstname,ue.docid,ue.expdate,ue.created_on,ea.approvedon,
    tr.created_on transferdate,
    case when sum(ed.appamt) > sum(ed.transferamt) and sum(ed.transferamt) <> 0 then 'Partial'
    when sum(ed.appamt) = sum(ed.transferamt) then 'Full'
    else 'Pending' end as status
    from unplanhaptransbasic tr
    join unplanhaptransdetail td on tr.unplanhaptransbasicid = td.unplanhaptransbasicid
    join unplanexpdetail ed on td.sebrwdetailid = ed.unplanexpdetailid
    join unplanexpbasic ue on ue.unplanexpbasicid = ed.unplanexpbasicid
    join (SELECT u.UNPLANEXPBASICID ,u.VSTATUS ,u.APPROVEDON ,u.APPROVEDBY  FROM unexpappdetail u 
    join unplanexpbasic u2 on u.UNPLANEXPBASICID =u2.unplanexpbasicid 
    where u.AROLENAME ='ACCOUNTS ROLE'
    and u.VSTATUS ='YES') ea on ea.UNPLANEXPBASICID=ue.UNPLANEXPBASICID  
    join projectmast pm on tr.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join euser eu 
    on lower(ue.created_by) = lower(eu.username)
    where tr.is_cancelled = 'F'
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))
    group by tr.unplanhaptransbasicid, eu.firstname, ue.docid, ue.expdate, ue.created_on,ea.approvedon,tr.created_on
    ORDER BY TRIM(ue.created_on) DESC
`,


    /*PM ROLE*/

    select_pm_role_expense_counts: `
        SELECT
            COUNT(CASE WHEN status = 'PENDING' THEN dpbasicid END) AS pending,
            COUNT(CASE WHEN status = 'APPROVED' THEN dpbasicid END) AS approved,
            COUNT(CASE WHEN status = 'REJECTED' THEN dpbasicid END) AS rejected
        FROM
        (
            SELECT
                db.dpbasicid,
                CASE
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.any_reject = 1
                        THEN 'REJECTED'
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.max_vstatus = 'YES'
                        THEN 'APPROVED'
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.max_vstatus = 'NO'
                        THEN 'PENDING'
                    WHEN da.vstatus = 'YES'
                        THEN 'APPROVED'
                    WHEN da.vstatus = 'NO'
                        THEN 'PENDING'
                    ELSE 'REJECTED'
                END AS status
            FROM dpbasic db
            JOIN dpappdetail da
                ON da.dpbasicid = db.dpbasicid
                AND da.arolename = ?
            JOIN projectmast pm
                ON db.projid = pm.projectmastid
            LEFT JOIN prjuserdetail pu
                ON pu.projectmastid = pm.projectmastid
                AND LOWER(pu.usercreid) = LOWER(?)
            JOIN budgetsubcat bs
                ON db.expcat = bs.budgetsubcatid
            JOIN budgetcat bc
                ON db.budgetcat = bc.budgetcatid
            JOIN euser eu
                ON LOWER(db.created_by) = LOWER(eu.username)
            LEFT JOIN
            (
                SELECT
                    d1.dpbasicid,
                    MAX(appsequence) AS max_seq,
                    MAX(
                        CASE
                            WHEN appsequence = (
                                SELECT MAX(appsequence)
                                FROM dpappdetail d2
                                WHERE d2.dpbasicid = d1.dpbasicid
                            )
                            THEN vstatus
                        END
                    ) AS max_vstatus,
                    MAX(
                        CASE
                            WHEN vstatus = 'REJECTED'
                            THEN 1
                            ELSE 0
                        END
                    ) AS any_reject
                FROM dpappdetail d1
                GROUP BY d1.dpbasicid
            ) maxseq
                ON db.dpbasicid = maxseq.dpbasicid
            JOIN (
                SELECT ua.dpbasicid, ua.vstatus, ua.arolename, ua.appsequence
                FROM dpappdetail ua
                WHERE ua.arolename = ?
            ) ap
                ON ap.dpbasicid = db.dpbasicid
            WHERE db.transid = 'petty_bill_entry'
            AND pm.acccenter = 1704681445524
            AND pm.workstatus = 1669617783395
            AND db.is_cancelled = 'F'
            AND (
                ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pu.usercreid) = LOWER(?)
                )
            )
            AND (
                ap.appsequence = 1
                OR EXISTS (
                    SELECT 1
                    FROM dpappdetail prev
                    WHERE prev.dpbasicid = ap.dpbasicid
                    AND prev.appsequence = ap.appsequence - 1
                    AND prev.vstatus = 'YES'
                )
                OR (
                    ap.arolename = ?
                    AND EXISTS (
                        SELECT 1
                        FROM dpappdetail pm
                        WHERE pm.dpbasicid = ap.dpbasicid
                        AND pm.arolename = ?
                        AND pm.vstatus = 'YES'
                    )
                )
            )
        ) t
    `,

    select_pm_role_pending_expenses: `
select DISTINCT db.dpbasicid as id,bs.subcategory as category,pm.projid as project,
eu.firstname as submittedBy,db.created_on as date,db.netamt as amount
from dpbasic db
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(db.created_by)=lower(eu.username)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F' 
and da.arolename=?
and da.vstatus='NO'
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
	    or (
	        ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
	        and lower(pu.usercreid) = lower(?)
	    )
) 
ORDER BY db.created_on DESC 
limit 5`,

    select_pm_role_stats_counts: `
    SELECT
    SUM(db.netamt) AS total,
    SUM(CASE WHEN strftime('%Y%m', db.docdate) = strftime('%Y%m', 'now') THEN db.netamt END) AS thismonth
    from dpbasic db
    join dpappdetail da on da.dpbasicid=db.dpbasicid
    join projectmast pm on db.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat=bs.budgetsubcatid
    join budgetcat bc on db.budgetcat=bc.budgetcatid
    join euser eu on lower(db.created_by)=lower(eu.username)
    where db.transid='petty_bill_entry'
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and db.is_cancelled='F' 
    and da.arolename='PM ROLE'
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            or (
                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                and lower(pu.usercreid) = lower(?)
            )
    )
`,

    select_pm_role_stats_thismonth_counts: `
    SELECT
    SUM(db.netamt) AS total,
    SUM(CASE WHEN strftime('%Y%m', db.docdate) = strftime('%Y%m', 'now') THEN db.netamt END) AS thismonth
    from dpbasic db
    join dpappdetail da on da.dpbasicid=db.dpbasicid
    join projectmast pm on db.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat=bs.budgetsubcatid
    join budgetcat bc on db.budgetcat=bc.budgetcatid
    join euser eu on lower(db.created_by)=lower(eu.username)
    where db.transid='petty_bill_entry'
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and db.is_cancelled='F' 
    and da.arolename='PM ROLE'
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            or (
                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                and lower(pu.usercreid) = lower(?)
            )
    )
    `,

    select_pm_role_stats_happay: `
 select ifnull(sum(pamt)-sum(mamt),0) as happaybal
    from pettybillcore br
    join projectmast pm on br.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid)=lower(?)
    where pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and br.is_cancelled='F'
    and (
        ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        or (
            ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid)=lower(?)
            )
        ) 
`,

    select_pm_role_my_projects: `
    select pm.projid as name,sum(db.netamt) as spent,
    count(distinct db.dpbasicid) as expenses,max(db.created_on) as lastExpense
    from dpbasic db 
    join DPAPPDETAIL d on db.DPBASICID =d.DPBASICID 
    join projectmast pm on db.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat=bs.budgetsubcatid
    join budgetcat bc on db.budgetcat=bc.budgetcatid
    join euser eu on lower(db.created_by)=lower(eu.username)
    where db.transid='petty_bill_entry'
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and db.is_cancelled='F' 
    and d.AROLENAME ='PM ROLE'
    and (  ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        or (
            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)
        )
    )
    GROUP BY pm.projid
`,

    select_pm_role_recent_transactions: `
select db.dpbasicid as id,db.docid,db.docdate,pm.projid,db.netamt amount,
bs.subcategory as description,eu.firstname as addedBy,
strftime('%d', db.created_on) || ' ' ||
  CASE strftime('%m', db.created_on)
    WHEN '01' THEN 'Jan' WHEN '02'
     THEN 'Feb' WHEN '03' THEN 'Mar'
    WHEN '04' THEN 'Apr' WHEN '05' THEN 'May' WHEN '06' THEN 'Jun'
    WHEN '07' THEN 'Jul' WHEN '08' THEN 'Aug' WHEN '09' THEN 'Sep'
    WHEN '10' THEN 'Oct' WHEN '11' THEN 'Nov' WHEN '12' THEN 'Dec'
  END || ', ' ||
  strftime('%Y', db.created_on) || ' ' ||
  strftime('%I:%M', db.created_on) || ' ' ||
  CASE 
    WHEN CAST(strftime('%H', db.created_on) AS INTEGER) < 12 THEN 'AM'
    ELSE 'PM'
  END as date,bc.bcategory as category,
'Completed' status
from dpbasic db
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(db.created_by)=lower(eu.username)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F' 
AND da.vstaTus='YES'
AND da.arolename=?
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    or (
        ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        and lower(pu.usercreid) = lower(?)
    )
) 
order by db.created_on desc
`,

    select_pm_role_daybook_projid_filter: `
select distinct pm.projectmastid as projectmastid,pm.projid as projid
  from projectmast pm left join prjuserdetail pud on pud.projectmastid = pm.projectmastid  and lower(pud.usercreid) = lower(?)
  where (
    ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or (
      ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      and lower(pud.usercreid) = lower(?)
    )
  )
  and pm.acccenter=1704681445524 and pm.workstatus=1669617783395
  order by pm.projid asc
`,

    select_pm_role_daybook_category_summary: `
select bc.bcategory as bcategory,sum(db.netamt) as amount
    from dpbasic db
    join projectmast pm on db.projid = pm.projectmastid
    join budgetcat bc on db.budgetcat = bc.budgetcatid
    left join prjuserdetail pu on pu.projectmastid = pm.projectmastid and lower(pu.usercreid) = lower(?)
    where db.transid = 'petty_bill_entry'
    and pm.acccenter = 1704681445524
    and pm.workstatus = 1669617783395
    and db.is_cancelled = 'F'
    and (
        ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        or (
            ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)
        )
    )
    and DATE(db.docdate)=?
    and (pm.projid=? or 'All Projects'=?)
 group by bc.bcategory
 order by bc.bcategory
`,

    select_pm_role_daybook_worker_count: `
select count(labourname) as workerstoday 
from laballocbasic la
join laballocdetail ad on la.laballocbasicid=ad.laballocbasicid
join projectmast pm on la.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
where la.is_cancelled='F' 
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            or (
                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                and lower(pu.usercreid) = lower(?)
            )
)
and DATE(la.docdate)=?
and (pm.projid=? or 'All Projects'=?)
`,

    select_pm_role_daybook_entries_list: `
select ROW_NUMBER() OVER (ORDER BY db.docdate DESC) as id,db.dpbasicid as dpbasicid,db.docid as docid,db.docdate as date,
pm.projid as project,db.netamt as amount,bs.subcategory as subcategory,
dd.eitemid AS eitemid,dd.itemremark as description,
eu.firstname as addedBy,strftime('%I:%M %p', db.created_on) as time,bc.bcategory as category,
case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end as status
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
and (pm.projid=? or ?='All Projects')
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (
? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
and lower(pu.usercreid) = lower(?)
)
)  
and DATE(db.docdate)=?
GROUP BY db.dpbasicid,db.docid,db.docdate,pm.projid,db.netamt,bs.subcategory,eu.firstname,db.created_on,bc.bcategory
ORDER BY db.created_on DESC
`,

    select_pm_role_daybook_category_detail_list: `
select distinct db.dpbasicid as dpbasicid,db.docid as docid,db.docdate as docdate,
case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end as status,
da.apptype as apptype,pm.projid as projid,db.net as amount,da.approvedby as approvedby,
da.remarks as reason,bs.subcategory as subcategory,group_concat(dd.eitemid, char(10)) as eitemid,da.arolename as arolename
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and (pm.projid=? or 'All Projects'=?)
and ( 
? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    or (
    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)
    )
)  
and DATE(db.docdate)=?
and bc.bcategory=?
group by db.dpbasicid,db.docid,db.docdate,da.vstatus,da.apptype,pm.projid,db.net,da.approvedby,da.remarks,bs.subcategory,da.arolename
order by dpbasicid
`,

    select_pm_role_daybook_daily_summary_by_category: `
SELECT bc.bcategory as name, COUNT(DISTINCT db.dpbasicid) AS entries,
SUM(CASE WHEN DATE(db.docdate) = ? THEN db.netamt ELSE 0 END) AS amount,
Round(Sum(db.netamt) * 100 / IFNULL((SELECT Sum(db3.netamt) FROM dpbasic db3
WHERE db3.transid = 'petty_bill_entry' AND db3.is_cancelled = 'F'
AND Date(db3.docdate) = ?),0), 2)  AS percentage,
IFNULL(
    ROUND(
        (
            SUM(db.netamt) -
            IFNULL((
                SELECT SUM(db2.netamt)
                FROM   dpbasic db2
                WHERE  db2.budgetcat     = db.budgetcat
                AND    db2.transid       = 'petty_bill_entry'
                AND    db2.is_cancelled  = 'F'
                AND    DATE(db2.docdate) = DATE(?, '-1 day')
            ), 0)
        ) * 100.0 /
        NULLIF(
            IFNULL((
                SELECT SUM(db2.netamt)
                FROM   dpbasic db2
                WHERE  db2.budgetcat     = db.budgetcat
                AND    db2.transid       = 'petty_bill_entry'
                AND    db2.is_cancelled  = 'F'
                AND    DATE(db2.docdate) = DATE(?, '-1 day')
            ), 0),
        0),
    2),
0) AS trend
FROM dpbasic db
JOIN projectmast pm ON db.projid = pm.projectmastid
JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND LOWER(pu.usercreid) = LOWER(?)
WHERE db.transid = 'petty_bill_entry'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND db.is_cancelled = 'F'
AND DATE(db.docdate)=?
AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pu.usercreid) = LOWER(?)
        )
    )
and (pm.projid=? or 'All Projects'=?)
GROUP BY bc.bcategory
order by bc.bcategory
`,

    select_pm_role_daybook_daily_summary_by_project: `
select pm.projid as project,count(distinct db.dpbasicid) as entries, 
sum(db.netamt) as amount,ROUND(SUM(db.netamt) * 100 / SUM(SUM(db.netamt)) OVER (),2) AS percentage
    from dpbasic db
    join projectmast pm on db.projid = pm.projectmastid
    join budgetsubcat bs on db.expcat = bs.budgetsubcatid
    join budgetcat bc on db.budgetcat = bc.budgetcatid
    left join prjuserdetail pu on pu.projectmastid = pm.projectmastid
        and lower(pu.usercreid) = lower(?)
    where db.transid = 'petty_bill_entry'
    and pm.acccenter = 1704681445524
    and pm.workstatus = 1669617783395
    and db.is_cancelled = 'F'
    and (
        ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        or (
            ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)
        )
    )
    and DATE(db.docdate)=?
    and (pm.projid=? or 'All Projects'=?)
 group by  pm.projid
 order by pm.projid
`,

    select_pm_role_daybook_daily_summary_hourly: `
select CASE 
    WHEN CAST(strftime('%H', db.created_on) AS INTEGER) = 0  THEN '12:00 AM'
    WHEN CAST(strftime('%H', db.created_on) AS INTEGER) = 12 THEN '12:00 PM'
    WHEN CAST(strftime('%H', db.created_on) AS INTEGER) < 12 THEN 
        CAST(strftime('%H', db.created_on) AS INTEGER) || ':00 AM'
    ELSE 
        (CAST(strftime('%H', db.created_on) AS INTEGER) - 12) || ':00 PM'
    END AS time,sum(db.netamt) as amount,COUNT(db.dpbasicid) as entries
    from dpbasic db
    join projectmast pm on db.projid = pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid = pm.projectmastid and lower(pu.usercreid) = lower(?)
    where db.transid = 'petty_bill_entry'
    and pm.acccenter = 1704681445524
    and pm.workstatus = 1669617783395
    and db.is_cancelled = 'F'
    and (
        ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        or (
            ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)
        )
    )
    and DATE(db.docdate)=?
    and (pm.projid=? or 'All Projects'=?) 
    group by time
    order by CAST(strftime('%H', db.created_on) AS INTEGER)
`,

    select_pm_role_daybook_daily_summary_breakdown: `
select ROW_NUMBER() OVER (ORDER BY bcategory,subcategory) as id,bcategory as name,subcategory as subcategory,amount as amount
from
( select bc.bcategory,bs.subcategory,sum(db.netamt) as amount
    from dpbasic db
    join projectmast pm on db.projid = pm.projectmastid
    join budgetsubcat bs on db.expcat = bs.budgetsubcatid
    join budgetcat bc on db.budgetcat = bc.budgetcatid
    left join prjuserdetail pu on pu.projectmastid = pm.projectmastid
        and lower(pu.usercreid) = lower(?)
    where db.transid = 'petty_bill_entry'
    and pm.acccenter = 1704681445524
    and pm.workstatus = 1669617783395
    and db.is_cancelled = 'F'
    and (
        ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        or (
            ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)
        )
    )
    and DATE(db.docdate)=?
    and (pm.projid=? or 'All Projects'=?)
 group by  bc.bcategory, bs.subcategory)a
order by bcategory,subcategory,amount desc 
`,

    select_pm_role_daybook_entry_detail_list: `
select distinct db.dpbasicid as dpbasicid,db.docid as docid,db.docdate as docdate,
case when da.vstatus='YES' then 'APPROVED' when da.vstatus='NO' then 'PENDING' else 'REJECTED' end as status,
da.apptype as apptype,pm.projid as projid,db.net as amount,da.approvedby as approvedby,
da.remarks as reason,bs.subcategory as subcategory,eitemid as eitemid,da.arolename as arolename,eu.firstname as firstname
from dpbasic db
join dpdetail dd on db.dpbasicid=dd.dpbasicid
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
join (select max(appsequence) appsequence,dpbasicid from dpappdetail 
group by dpbasicid) a on a.dpbasicid=da.dpbasicid and a.appsequence=da.appsequence
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(eu.username)=lower(db.created_by)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and db.dpbasicid=?
`,

    /*********************** HO ACCOUNTANT ROLE ***************************/
    select_ho_accountant_drilldown_pending_transfers: `
    select row_number() over (order by ue.unplanexpbasicid) as uniqueid,ue.unplanexpbasicid,
    ue.docid as id,ue.expdate as approvedDate,bs.subcategory as subcategory,
    ed.exppurpose as description,eu.firstname as executive,ue.totappamt as amount,
    ap.arolename as approvedBy,pm.projid as project,bd.bcategory as category
    from unplanexpbasic ue
    join unplanexpdetail ed on ue.unplanexpbasicid=ed.unplanexpbasicid
    join unexpappdetail ap on ap.unplanexpbasicid=ue.unplanexpbasicid
    join (select appsequence,unplanexpbasicid from unexpappdetail where vstatus='YES' and arolename='ACCOUNTS ROLE' 
    ) ua on ua.unplanexpbasicid=ap.unplanexpbasicid and ua.appsequence=ap.appsequence
    join projectmast pm on ue.projid=pm.projectmastid
    join budgetsubcat bs on ed.expsubcat=bs.budgetsubcatid
    join budgetcat  bd on ed.expcategory=bd.budgetcatid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join euser eu on lower(ue.created_by)=lower(eu.username)
    where ue.is_cancelled='F'
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        or (
            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)
        )
    )
    group by  ue.unplanexpbasicid,ue.docid,ue.expdate,bs.subcategory,ed.exppurpose,eu.firstname,ue.totappamt,ap.arolename,bd.bcategory,pm.projid
    having ifnull(sum(ed.transferamt),0)=0 and SUM(ed.appamt)>0
    order by ue.expdate 
    `,



    //     select ROW_NUMBER() OVER (ORDER BY ue.unplanexpbasicid) as uniqueid,ue.unplanexpbasicid,
    //     ue.docid as id,ue.expdate as approvedDate,bs.subcategory as subcategory,
    //     ed.exppurpose as description,eu.firstname as executive,ue.totappamt as amount,
    //     ap.arolename as approvedBy,pm.projid as project
    //     from unplanexpbasic ue
    //     join unplanexpdetail ed on ue.unplanexpbasicid=ed.unplanexpbasicid
    //     join unexpappdetail ap on ap.unplanexpbasicid=ue.unplanexpbasicid
    //     join (select max(appsequence) appsequence,unplanexpbasicid from unexpappdetail where vstatus='YES'
    //     group by unplanexpbasicid) ua on ua.unplanexpbasicid=ap.unplanexpbasicid and ua.appsequence=ap.appsequence
    //     join projectmast pm on ue.projid=pm.projectmastid
    //     join budgetsubcat bs on ed.expsubcat=bs.budgetsubcatid
    //     left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    //     join euser eu on lower(ue.created_by)=lower(eu.username)
    //     where ue.is_cancelled='F'
    //     and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    //         or (
    //             ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    //             and lower(pu.usercreid) = lower(?)
    //         )
    //     ) 
    //     GROUP BY  ue.unplanexpbasicid,ue.docid,ue.expdate,bs.subcategory,ed.exppurpose,EU.FIRSTNAME,ue.totappamt,ap.AROLENAME
    //     having IFNULL(sum(ed.appamt),0) <> IFNULL(sum(ed.transferamt),0)
    //     ORDER BY ue.expdate DESC
    // `,

    select_ho_accountant_drilldown_transfers_history_stats: `
    select sum(fullamt) fullamt,sum(partialamt) partialamt,sum(fvalue) fvalue,sum(pvalue) pvalue,sum(transamt) transamt
    from(
    select count(*) fullamt,0 partialamt,ifnull(sum(dappamt),0) fvalue,0 pvalue,0 transamt
    from
    (
    select b.requestno,sum(a.tottransamt) AS transamt,b.dappamt 
    from unplanhaptransbasic a
    join unplanhaptransdetail b on a.unplanhaptransbasicid=b.unplanhaptransbasicid
    join unplanexpdetail c on b.sebrwdetailid=c.unplanexpdetailid
    join projectmast pm on a.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where pm.acccenter=1704681445524
    and pm.workstatus=1669617783395 
    and a.is_cancelled='F'
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            or (
                                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                and lower(pu.usercreid) = lower(?)
                            )
                        ) 
    and
    (
        (? = 'TODAY' and date(docdate) = date('now'))
    or (? = 'WEEK' AND date(docdate) >= date('now','-' || strftime('%w','now') || ' days')
        AND date(docdate) <= date('now','+' || (6 - strftime('%w','now')) || ' days'))
    or (? = 'MONTH' and date(docdate) >= date('now', 'start of month')
                                and date(docdate) < date('now', 'start of month', '+1 month'))
    or (? = 'ALL')
    )
    and a.tottransamt=b.dappamt
    GROUP BY b.requestno, b.dappamt
    )
    union all
    select 0 fullamt, count(*) partialamt,0 fvalue,ifnull(sum(dappamt),0) pvalue,sum(transamt) transamt
    from
    (
    select b.requestno,sum(a.tottransamt) AS transamt,b.dappamt from unplanhaptransbasic a
    join unplanhaptransdetail b on a.unplanhaptransbasicid=b.unplanhaptransbasicid
    join unplanexpdetail c on b.sebrwdetailid=c.unplanexpdetailid
    join projectmast pm on a.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where pm.acccenter=1704681445524
    and pm.workstatus=1669617783395 
    and a.is_cancelled='F'
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            or (
                                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                and lower(pu.usercreid) = lower(?)
                            )
                        ) 
    and
    (
        (? = 'TODAY' and date(docdate) = date('now'))
    or (? = 'WEEK' AND date(docdate) >= date('now','-' || strftime('%w','now') || ' days')
      AND date(docdate) <= date('now','+' || (6 - strftime('%w','now')) || ' days'))
    or (? = 'MONTH' and date(docdate) >= date('now', 'start of month')
                                and date(docdate) < date('now', 'start of month', '+1 month'))
    or (? = 'ALL')
    ) 
    and a.tottransamt<>b.dappamt
    GROUP BY b.requestno, b.dappamt
    )) 
`,

    select_ho_accountant_drilldown_transfers_history_list: `
select docid as id,transamt as transferredAmount,dappamt as approvedAmount,bcategory as category,projid as project,
transdate as transferDate,strftime('%I:%M', transtime) || ' ' ||
  CASE 
    WHEN CAST(strftime('%H', transtime) AS INTEGER) < 12 THEN 'AM'
    ELSE 'PM'
  END as transferTime,transferby as transferredBy,reqby as executive,'full' as transferType, 'full' as status,
  (exreqamt)-(htransamt) as pendingAmount
from (
select  docid,transamt,SUM(dappamt) AS dappamt,GROUP_CONCAT(bcategory, ', ') AS bcategory,
projid,transdate,transtime,transferby,reqby,sum(htransamt) htransamt,sum(appamt) exreqamt
,sum(appamt) -sum(htransamt)  balamt from (
select a.docid,a.tottransamt AS transamt,sum(b.dappamt) AS dappamt,bg.bcategory,pm.projid,
date(a.created_on) AS transdate,strftime('%H:%M', a.created_on) AS transtime,e.firstname AS transferby,
ed.firstname AS reqby,sum(b.dbalamt) appamt,sum(b.dtransamt) htransamt  from unplanhaptransbasic a
join unplanhaptransdetail b on a.unplanhaptransbasicid=b.unplanhaptransbasicid
join unplanexpdetail c on b.sebrwdetailid=c.unplanexpdetailid
join projectmast pm on a.projid=pm.projectmastid
join budgetcat bg on bg.budgetcatid=b.bcategory
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join (select ub.created_by,ub.unplanexpbasicid,ed.transferamt,ed.reqamount from unplanexpbasic ub join unplanexpdetail ed on ub.unplanexpbasicid=ed.unplanexpbasicid) up on up.unplanexpbasicid=b.requestno
join euser e on lower(e.username)=lower(a.created_by)
join euser ed on lower(ed.username)=lower(up.created_by)
where pm.acccenter=1704681445524
and pm.workstatus=1669617783395 
and a.is_cancelled='F'
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (
    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        and lower(pu.usercreid) = lower(?)
    )
) 
AND (
        (? = 'TODAY' AND date(a.docdate) = date('now'))
 OR (? = 'WEEK' AND date(a.docdate) >= date('now','-' || strftime('%w','now') || ' days')
    AND date(a.docdate) <= date('now','+' || (6 - strftime('%w','now')) || ' days'))
 OR (? = 'MONTH' AND date(a.docdate) >= date('now','start of month')
                      AND date(a.docdate) < date('now','start of month','+1 month'))
 OR (? = 'ALL')
)                    
group by a.docid,a.tottransamt,pm.projid,a.created_on,e.firstname,ed.firstname,bg.bcategory) C
group by docid,transamt,projid,transdate,transtime,transferby,reqby
) B
where ifnull(transamt,0)=ifnull(dappamt,0)
union all
select docid, transamt, dappamt, bcategory, projid,
transdate, transtime, transferby, reqby, 'partial' AS transferType, 'partial' as status,
(exreqamt)-(htransamt) as pendingAmount
from(
select docid,transamt,SUM(dappamt) AS dappamt,GROUP_CONCAT(bcategory, ', ') AS bcategory,
projid,transdate,strftime('%I:%M', transtime) || ' ' ||
  CASE 
    WHEN CAST(strftime('%H', transtime) AS INTEGER) < 12 THEN 'AM'
    ELSE 'PM'
  END as transferTime,transferby,reqby,transtime,sum(extransamt) htransamt,sum(appamt) exreqamt
,sum(appamt) -sum(extransamt)  balamt
from (
SELECT a.docid,a.tottransamt AS transamt,sum(b.dbalamt) appamt,sum(b.dtransamt) extransamt,sum(b.dappamt) AS dappamt,bg.bcategory,
pm.projid,date(a.created_on) AS transdate,strftime('%H:%M', a.created_on) AS transtime,
e.firstname AS transferby,ed.firstname AS reqby from unplanhaptransbasic a
join unplanhaptransdetail b on a.unplanhaptransbasicid=b.unplanhaptransbasicid
join unplanexpdetail c on b.sebrwdetailid=c.unplanexpdetailid
join projectmast pm on a.projid=pm.projectmastid
join budgetcat bg on bg.budgetcatid=b.bcategory
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join (select ub.created_by,ub.unplanexpbasicid,ed.transferamt,ed.reqamount from unplanexpbasic ub join unplanexpdetail ed on ub.unplanexpbasicid=ed.unplanexpbasicid) up on up.unplanexpbasicid=b.requestno
join euser e on lower(e.username)=lower(a.created_by)
join euser ed on lower(ed.username)=lower(up.created_by)
where pm.acccenter=1704681445524
and pm.workstatus=1669617783395 
and a.is_cancelled='F'
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (
    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        and lower(pu.usercreid) = lower(?)
    )
) 
 AND (
(? = 'TODAY' AND date(a.docdate) = date('now'))
 OR (? = 'WEEK' AND date(a.docdate) >= date('now','-' || strftime('%w','now') || ' days')
    AND date(a.docdate) <= date('now','+' || (6 - strftime('%w','now')) || ' days'))
 OR (? = 'MONTH' AND date(a.docdate) >= date('now','start of month')
      AND date(a.docdate) < date('now','start of month','+1 month'))
 OR (? = 'ALL')
        )                     
group by a.docid,a.tottransamt,pm.projid,a.created_on,e.firstname,ed.firstname,bg.bcategory)D
group by docid,transamt,projid,transdate,transtime,transferby,reqby
)A
where ifnull(transamt,0)<>ifnull(dappamt,0)
`,

    /*********************** HO ADMIN ***************************/

    select_ho_admin_dashboard_stats1: `
    select sum(appamt)-sum(transferamt) pendingtransfer,sum(appamt) appamt,sum(transferamt) transferamt from (
    select distinct u.unplanexpbasicid, sum(ud.appamt) as appamt,sum(ud.transferamt) as transferamt
    from unplanexpbasic u
    join unplanexpdetail ud  on u.unplanexpbasicid = ud.unplanexpbasicid
    join unexpappdetail ea on ea.unplanexpbasicid = u.unplanexpbasicid
    join projectmast pm on u.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    JOIN ( SELECT  ua.unplanexpbasicid, ua.vstatus, ua.arolename,  ua.appsequence FROM unexpappdetail ua  WHERE ua.arolename ='ADMINSTRATIVE ROLE') ap 
    ON u.unplanexpbasicid = ap.unplanexpbasicid
    LEFT JOIN ( SELECT  u1.unplanexpbasicid, MAX(appsequence) max_seq,
        MAX( CASE WHEN appsequence = ( SELECT MAX(appsequence)  FROM unexpappdetail u2 WHERE u2.unplanexpbasicid = u1.unplanexpbasicid ) THEN vstatus END) max_vstatus,
        MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END ) any_reject
    FROM unexpappdetail u1 GROUP BY u1.unplanexpbasicid) maxseq ON u.unplanexpbasicid = maxseq.unplanexpbasicid
    where u.is_cancelled='F'
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and ea.arolename='ADMINSTRATIVE ROLE'
    and ea.vstatus='YES'
    AND (ap.appsequence = 1 OR EXISTS ( SELECT 1 FROM unexpappdetail prev WHERE prev.unplanexpbasicid = ap.unplanexpbasicid AND prev.appsequence = ap.appsequence - 1 AND prev.vstatus = 'YES')
    OR (ap.arolename in ('GMT ROLE','ERP AUDIT ROLE','P & M ROLE','ADMINISTRATIVE ROLE') and EXISTS ( SELECT 1 FROM unexpappdetail pm  WHERE pm.unplanexpbasicid = ap.unplanexpbasicid  AND pm.arolename = 'PM ROLE' AND ap.vstatus = 'YES')))
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        or (
            ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)
        )
    )
    group by u.unplanexpbasicid
) a
`,

    select_ho_admin_dashboard_stat2: `
SELECT
            COUNT(DISTINCT CASE WHEN status = 'PENDING' THEN dpbasicid END) AS pendingcount,
            COUNT(DISTINCT CASE WHEN status = 'APPROVED' THEN dpbasicid END) AS approvecount,
            COUNT(DISTINCT CASE WHEN status = 'REJECTED' THEN dpbasicid END) AS rejectedcount
        FROM
        (
            SELECT
                db.dpbasicid,
                CASE
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.any_reject = 1
                        THEN 'REJECTED'
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.max_vstatus = 'YES'
                        THEN 'APPROVED'
                    WHEN ? = 'SITE ACCOUNTANT ROLE'
                        AND maxseq.max_vstatus = 'NO'
                        THEN 'PENDING'
                    WHEN da.vstatus = 'YES'
                        THEN 'APPROVED'
                    WHEN da.vstatus = 'NO'
                        THEN 'PENDING'
                    ELSE 'REJECTED'
                END AS status
            FROM dpbasic db
            JOIN dpdetail dd
                ON db.dpbasicid = dd.dpbasicid
            JOIN dpappdetail da
                ON da.dpbasicid = db.dpbasicid
                AND da.arolename = ?
            JOIN projectmast pm
                ON db.projid = pm.projectmastid
            LEFT JOIN prjuserdetail pu
                ON pu.projectmastid = pm.projectmastid
                AND LOWER(pu.usercreid) = LOWER(?)
            JOIN budgetsubcat bs
                ON db.expcat = bs.budgetsubcatid
            JOIN budgetcat bc
                ON db.budgetcat = bc.budgetcatid
            JOIN euser eu
                ON LOWER(db.created_by) = LOWER(eu.username)
            LEFT JOIN
            (
                SELECT
                    d1.dpbasicid,
                    MAX(appsequence) AS max_seq,
                    MAX(
                        CASE
                            WHEN appsequence = (
                                SELECT MAX(appsequence)
                                FROM dpappdetail d2
                                WHERE d2.dpbasicid = d1.dpbasicid
                            )
                            THEN vstatus
                        END
                    ) AS max_vstatus,
                    MAX(
                        CASE
                            WHEN vstatus = 'REJECTED'
                            THEN 1
                            ELSE 0
                        END
                    ) AS any_reject
                FROM dpappdetail d1
                GROUP BY d1.dpbasicid
            ) maxseq
                ON db.dpbasicid = maxseq.dpbasicid
            JOIN (
                SELECT ua.dpbasicid, ua.vstatus, ua.arolename, ua.appsequence
                FROM dpappdetail ua
                WHERE ua.arolename = ?
            ) ap
                ON ap.dpbasicid = db.dpbasicid
            WHERE db.transid = 'petty_bill_entry'
            AND pm.acccenter = 1704681445524
            AND pm.workstatus = 1669617783395
            AND db.is_cancelled = 'F'
            AND (
                ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pu.usercreid) = LOWER(?)
                )
            )
            AND (
                ap.appsequence = 1
                OR EXISTS (
                    SELECT 1
                    FROM dpappdetail prev
                    WHERE prev.dpbasicid = ap.dpbasicid
                    AND prev.appsequence = ap.appsequence - 1
                    AND prev.vstatus = 'YES'
                )
                OR (
                    ap.arolename = ?
                    AND EXISTS (
                        SELECT 1
                        FROM dpappdetail pm
                        WHERE pm.dpbasicid = ap.dpbasicid
                        AND pm.arolename = ?
                        AND pm.vstatus = 'YES'
                    )
                )
            )
        ) t      
`,

    select_ho_admin_dashboard_category_wise_approved: `
select count(dpbasicid) count,bcategory as category,SUM(amount) amount from (
select db.dpbasicid,db.docid,db.docdate,pm.projid,db.net amount,bs.subcategory,GROUP_CONCAT(dd.eitemid, ',') AS eitemids,
        GROUP_CONCAT(dd.itemremark, ',') AS itemremarks,eu.firstname accountant,db.created_on submittedon,bc.bcategory,da.apptype,
        da.approvedby,da.approvedon,da.arolename,db.typesofpay,CASE   WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.any_reject = 1
       THEN 'REJECTED'  WHEN :rolename = 'SITE ACCOUNTANT ROLE'  AND maxseq.max_vstatus = 'YES' THEN 'APPROVED'
      WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'NO' THEN 'PENDING' WHEN da.vstatus = 'YES' THEN 'APPROVED' WHEN da.vstatus = 'NO'
      THEN 'PENDING' ELSE 'REJECTED' END AS status,
        (SELECT GROUP_CONCAT(dp1.arolename || '|' || (case when dp1.vstatus='YES' then 'APPROVED' when dp1.vstatus='NO' then 'PENDING' else 'REJECTED' end), ';') 
         FROM dpappdetail dp1 WHERE dp1.dpbasicid = db.dpbasicid AND dp1.arolename <> 'SITE ACCOUNTANT ROLE' ORDER BY dp1.appsequence) as workflow_str
        from dpbasic db
        join dpdetail dd on db.dpbasicid=dd.dpbasicid
        join dpappdetail da on da.dpbasicid=db.dpbasicid
        join projectmast pm on db.projid=pm.projectmastid
        left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
        join budgetsubcat bs on db.expcat=bs.budgetsubcatid
        join budgetcat bc on db.budgetcat=bc.budgetcatid
        join euser eu on lower(db.created_by)=lower(eu.username)
        LEFT JOIN
            (
                SELECT
                    d1.dpbasicid,
                    MAX(appsequence) AS max_seq,
                    MAX(
                        CASE
                            WHEN appsequence =
                                (SELECT MAX(appsequence)
                                FROM dpappdetail d2
                                WHERE d2.dpbasicid = d1.dpbasicid)
                            THEN vstatus
                        END
                    ) AS max_vstatus,
                    MAX(
                        CASE
                            WHEN vstatus = 'REJECTED'
                            THEN 1
                            ELSE 0
                        END
                    ) AS any_reject
                FROM dpappdetail d1
                GROUP BY d1.dpbasicid
            ) maxseq
                ON db.dpbasicid = maxseq.dpbasicid
        JOIN ( SELECT  ua.dpbasicid, ua.vstatus, ua.arolename, ua.appsequence FROM dpappdetail ua WHERE ua.arolename = ?) ap on ap.dpbasicid=db.dpbasicid         
        where db.transid='petty_bill_entry'
        and pm.acccenter=1704681445524
        and pm.workstatus=1669617783395
        and db.is_cancelled='F' 
        and da.arolename=?
     and db.docdate >= date('now','start of month')
     AND db.docdate < date('now','start of month','+1 month')
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                or (
                                   ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                    and lower(pu.usercreid) = lower(?)
                                )
                            ) 
        AND (
    ap.appsequence = 1
    OR EXISTS (
        SELECT 1
        FROM dpappdetail prev
        WHERE prev.dpbasicid = ap.dpbasicid
        AND prev.appsequence = ap.appsequence - 1
        AND prev.vstatus = 'YES'
    )
    OR (
        ap.arolename = ?
        AND EXISTS (
            SELECT 1
            FROM dpappdetail pm
            WHERE pm.dpbasicid = ap.dpbasicid
            AND pm.arolename = 'PM ROLE'
            AND pm.vstatus = 'YES'
        )
    )
)
AND NOT EXISTS (
    SELECT 1
    FROM dpappdetail prev_rej
    WHERE prev_rej.dpbasicid = ap.dpbasicid
    AND prev_rej.appsequence < ap.appsequence
    AND prev_rej.vstatus = 'REJECTED'
)                     
group by db.dpbasicid,db.docid,db.docdate,pm.projid,db.net,bs.subcategory,eu.firstname,db.created_on,bc.bcategory,
da.apptype,da.approvedby,da.approvedon,da.arolename,db.typesofpay,max_vstatus,any_reject,da.vstatus,workflow_str)a
where a.status='APPROVED'  
group by bcategory
`,

    select_ho_admin_dashboard_pending_final_approval: `
select DISTINCT db.dpbasicid as id,bs.subcategory as category,pm.projid as project,
eu.firstname as submittedBy,db.created_on as date,db.netamt as amount,eu.rolename
from dpbasic db
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(db.created_by)=lower(eu.username)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and da.arolename=?
and da.vstatus='NO'
AND ( da.appsequence = 1
     OR EXISTS ( SELECT 1 FROM dpappdetail prev WHERE prev.dpbasicid = da.dpbasicid AND prev.appsequence = da.appsequence - 1 AND prev.vstatus = 'YES' )
     OR ( da.arolename = ?
     AND EXISTS ( SELECT 1 FROM dpappdetail pm WHERE pm.dpbasicid = da.dpbasicid AND pm.arolename = ? AND pm.vstatus = 'YES' ))) 
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)  ))
ORDER BY datetime(
    substr(db.created_on, 7, 4) || '-' || 
    substr(db.created_on, 4, 2) || '-' || 
    substr(db.created_on, 1, 2) || ' ' || 
    substr(db.created_on, 12)
) DESC;
`,

    select_ho_admin_dashboard_recent_final_approvals: `
SELECT DISTINCT b.unplanexpbasicid, b.docid AS id,
CASE WHEN IFNULL(SUM(transferamt),0) <> IFNULL(SUM(appamt),0) AND IFNULL(SUM(transferamt),0) > 0 THEN IFNULL(SUM(appamt),0) - IFNULL(SUM(transferamt),0) ELSE 0 
END AS partialReason,IFNULL(SUM(appamt),0) AS amount,IFNULL(SUM(transferamt),0) AS transferredAmount,
'Sent to Accountant' AS status,
CASE  WHEN IFNULL(SUM(appamt),0) - IFNULL(SUM(transferamt),0) > 0 AND IFNULL(SUM(transferamt),0) > 0  THEN 'true'  ELSE 'false' END AS fundTransferred, 
eu.firstname AS executive, ap.approvedon AS date, eu.rolename AS role,
CASE  WHEN IFNULL(SUM(appamt),0) - IFNULL(SUM(transferamt),0) > 0 AND IFNULL(SUM(transferamt),0) > 0 THEN 'partial' WHEN IFNULL(SUM(appamt),0) = IFNULL(SUM(transferamt),0)
THEN 'full'  ELSE 'pending'  END AS transferType
from  unplanexpdetail a
join unplanexpbasic b on a.unplanexpbasicid=b.unplanexpbasicid
join projectmast pm on b.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on a.expsubcat=bs.budgetsubcatid
join budgetcat bc on a.expcategory=bc.budgetcatid
join (select ua.unexpappdetailid,ua.unplanexpbasicid,ua.vstatus,ua.arolename,ua.approvedon from unexpappdetail ua 
where ua.vstatus='YES' and  ua.arolename='ADMINSTRATIVE ROLE') ap 
on b.unplanexpbasicid=ap.unplanexpbasicid
join euser eu on lower(b.created_by)=lower(eu.username)
where b.is_cancelled='F'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
and lower(pu.usercreid) = lower(?)))
group by b.unplanexpbasicid,b.docid,eu.firstname,ap.approvedon,eu.rolename
ORDER BY 
    substr(ap.approvedon, 7, 4) DESC,
    substr(ap.approvedon, 4, 2) DESC,
    substr(ap.approvedon, 1, 2) DESC,
    substr(ap.approvedon, 12) DESC;
`,

    /*********************** TECHNICAL GM DASHBOARD ***************************/

    select_technical_gm_dashboard: `
SELECT COUNT(DISTINCT CASE WHEN status = 'PENDING' THEN dpbasicid END) AS pending,
COUNT(DISTINCT CASE WHEN status = 'APPROVED' THEN dpbasicid END) AS approved,
COUNT(DISTINCT CASE WHEN status = 'REJECTED' THEN dpbasicid END) AS rejected
FROM
(
SELECT
    db.dpbasicid,
    CASE
        WHEN ? = 'SITE ACCOUNTANT ROLE'
            AND maxseq.any_reject = 1
            THEN 'REJECTED'
        WHEN ? = 'SITE ACCOUNTANT ROLE'
            AND maxseq.max_vstatus = 'YES'
            THEN 'APPROVED'
        WHEN ? = 'SITE ACCOUNTANT ROLE'
            AND maxseq.max_vstatus = 'NO'
            THEN 'PENDING'
        WHEN da.vstatus = 'YES'
            THEN 'APPROVED'
        WHEN da.vstatus = 'NO'
            THEN 'PENDING'
        ELSE 'REJECTED'
    END AS status
FROM dpbasic db
JOIN dpdetail dd
    ON db.dpbasicid = dd.dpbasicid
JOIN dpappdetail da
    ON da.dpbasicid = db.dpbasicid
    AND da.arolename = ?
JOIN projectmast pm
    ON db.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu
    ON pu.projectmastid = pm.projectmastid
    AND LOWER(pu.usercreid) = LOWER(?)
JOIN budgetsubcat bs
    ON db.expcat = bs.budgetsubcatid
JOIN budgetcat bc
    ON db.budgetcat = bc.budgetcatid
JOIN euser eu
    ON LOWER(db.created_by) = LOWER(eu.username)
LEFT JOIN
(
    SELECT
        d1.dpbasicid,
        MAX(appsequence) AS max_seq,
        MAX(
            CASE
                WHEN appsequence = (
                    SELECT MAX(appsequence)
                    FROM dpappdetail d2
                    WHERE d2.dpbasicid = d1.dpbasicid
                )
                THEN vstatus
            END
        ) AS max_vstatus,
        MAX(
            CASE
                WHEN vstatus = 'REJECTED'
                THEN 1
                ELSE 0
            END
        ) AS any_reject
    FROM dpappdetail d1
    GROUP BY d1.dpbasicid
) maxseq
    ON db.dpbasicid = maxseq.dpbasicid
JOIN (
    SELECT ua.dpbasicid, ua.vstatus, ua.arolename, ua.appsequence
    FROM dpappdetail ua
    WHERE ua.arolename = ?
) ap
    ON ap.dpbasicid = db.dpbasicid
WHERE db.transid = 'petty_bill_entry'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND db.is_cancelled = 'F'
AND (
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)
    )
)
AND (
    ap.appsequence = 1
    OR EXISTS (
        SELECT 1
        FROM dpappdetail prev
        WHERE prev.dpbasicid = ap.dpbasicid
        AND prev.appsequence = ap.appsequence - 1
        AND prev.vstatus = 'YES'
    )
    OR (
        ap.arolename = ?
        AND EXISTS (
            SELECT 1
            FROM dpappdetail pm
            WHERE pm.dpbasicid = ap.dpbasicid
            AND pm.arolename = ?
            AND pm.vstatus = 'YES'
        )
    )
)
) t 
`,

    select_technical_gm_dashboard_amount: `
      SELECT SUM(x.approvedamount) AS approvedamount, SUM(x.weekamt) AS weekamt
FROM (SELECT SUM(a.appamt) AS approvedamount, 0 AS weekamt
FROM unplanexpdetail a
JOIN unplanexpbasic b 
    ON a.unplanexpbasicid = b.unplanexpbasicid
JOIN projectmast pm 
    ON b.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu 
    ON pu.projectmastid = pm.projectmastid
    AND LOWER(pu.usercreid) = LOWER(?)
JOIN (SELECT  ua.unplanexpbasicid, ua.vstatus, ua.arolename, ua.appsequence
    FROM unexpappdetail ua   WHERE ua.vstatus = 'YES'   and ua.arolename=?) ap
    ON b.unplanexpbasicid = ap.unplanexpbasicid
LEFT JOIN ( SELECT  u1.unplanexpbasicid, MAX(appsequence) max_seq,
 MAX( CASE WHEN appsequence = (SELECT MAX(appsequence) FROM unexpappdetail u2 
 WHERE u2.unplanexpbasicid = u1.unplanexpbasicid ) THEN vstatus END ) max_vstatus,
 MAX( CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0  END) any_reject
    FROM unexpappdetail u1
    GROUP BY u1.unplanexpbasicid) maxseq
    ON b.unplanexpbasicid = maxseq.unplanexpbasicid
WHERE b.is_cancelled = 'F'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND ( ? IN ( 'GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE' )
    OR ( ? NOT IN ( 'GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE',  'TESTING ROLE', 'DEVELOPMENT ROLE' )
        AND LOWER(pu.usercreid) = LOWER(?) ))
AND (ap.appsequence = 1 OR EXISTS (SELECT 1 FROM unexpappdetail prev WHERE prev.unplanexpbasicid = ap.unplanexpbasicid
        AND prev.appsequence = ap.appsequence - 1  AND prev.vstatus = 'YES' )
    OR ( ap.arolename in ('GMT ROLE'))
        and EXISTS ( SELECT 1  FROM unexpappdetail pm2 WHERE pm2.unplanexpbasicid = ap.unplanexpbasicid  AND pm2.arolename = 'PM ROLE'
            AND ap.vstatus = 'YES'  ) )
UNION ALL
SELECT 0 AS approvedamount,SUM(a.appamt) AS weekamt
FROM unplanexpdetail a
JOIN unplanexpbasic b 
    ON a.unplanexpbasicid = b.unplanexpbasicid
JOIN projectmast pm 
    ON b.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu 
    ON pu.projectmastid = pm.projectmastid
    AND LOWER(pu.usercreid) = LOWER(?)
JOIN (
    SELECT  
        ua.unplanexpbasicid,
        ua.vstatus,
        ua.arolename,
        ua.appsequence
    FROM unexpappdetail ua
    WHERE ua.vstatus = 'YES'
    and ua.arolename=?
) ap
    ON b.unplanexpbasicid = ap.unplanexpbasicid
LEFT JOIN (
    SELECT  u1.unplanexpbasicid,
 MAX(appsequence) max_seq,
  MAX( CASE  WHEN appsequence =(  SELECT MAX(appsequence)
                    FROM unexpappdetail u2  WHERE u2.unplanexpbasicid = u1.unplanexpbasicid ) THEN vstatus  END) max_vstatus,
        MAX(CASE  WHEN vstatus = 'REJECTED' THEN 1  ELSE 0 END) any_reject
    FROM unexpappdetail u1
    GROUP BY u1.unplanexpbasicid) maxseq
    ON b.unplanexpbasicid = maxseq.unplanexpbasicid
WHERE b.is_cancelled = 'F'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND date(b.expdate) >= date('now','-' || strftime('%w','now') || ' days')
AND date(b.expdate) <= date('now','+' || (6 - strftime('%w','now')) || ' days')
AND (  ? IN ( 'GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE')
   OR ( ? NOT IN ( 'GMT ROLE', 'MANAGEMENT ROLE',  'MD ROLE', 'TESTING ROLE', 'DEVELOPMENT ROLE' )
        AND LOWER(pu.usercreid) = LOWER(?)  ))
AND ( ap.appsequence = 1 OR EXISTS (   SELECT 1
        FROM unexpappdetail prev
        WHERE prev.unplanexpbasicid = ap.unplanexpbasicid
        AND prev.appsequence = ap.appsequence - 1
        AND prev.vstatus = 'YES' )
    OR ( ap.arolename = 'GMT ROLE' AND EXISTS ( SELECT 1 FROM unexpappdetail pm2
            WHERE pm2.unplanexpbasicid = ap.unplanexpbasicid
            AND pm2.arolename = 'PM ROLE'
            AND ap.vstatus = 'YES' ) ))) x
    `,

    select_technical_gm_pending_review: `
 select DISTINCT db.dpbasicid as id,bs.subcategory as category,pm.projid as project,
eu.firstname as submittedBy,db.created_on as date,db.netamt as amount,eu.rolename
from dpbasic db
join dpappdetail da on da.dpbasicid=db.dpbasicid
join projectmast pm on db.projid=pm.projectmastid
left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat=bs.budgetsubcatid
join budgetcat bc on db.budgetcat=bc.budgetcatid
join euser eu on lower(db.created_by)=lower(eu.username)
where db.transid='petty_bill_entry'
and pm.acccenter=1704681445524
and pm.workstatus=1669617783395
and db.is_cancelled='F'
and da.arolename=?
and da.vstatus='NO'
AND ( da.appsequence = 1
     OR EXISTS ( SELECT 1 FROM dpappdetail prev WHERE prev.dpbasicid = da.dpbasicid AND prev.appsequence = da.appsequence - 1 AND prev.vstatus = 'YES' )
     OR ( da.arolename = ?
     AND EXISTS ( SELECT 1 FROM dpappdetail pm WHERE pm.dpbasicid = da.dpbasicid AND pm.arolename = ? AND pm.vstatus = 'YES' ))) 
and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            and lower(pu.usercreid) = lower(?)  ))
ORDER BY db.created_on DESC
`,
    // select b.unplanexpbasicid as id,b.docid as docid,b.expdate as expdate,pm.projid as projid,
    // bm.bcategory as category,group_concat(c.exppurpose, char(10)) as itemremarks,
    // sum(c.appamt) appamt ,eu.firstname as firstname,eu.rolename as rolename from  unexpappdetail a
    // join unplanexpbasic b on a.unplanexpbasicid=b.unplanexpbasicid
    // join unplanexpdetail c on a.unplanexpbasicid=c.unplanexpbasicid
    // join projectmast pm on b.projid=pm.projectmastid
    // join budgetcat bm on c.expcategory=bm.budgetcatid
    // join euser eu on lower(b.created_by)=lower(eu.username)
    // left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    // where arolename in ('TECHNICAL ROLE', 'GMT ROLE')
    // and vstatus='NO'
    // and b.is_cancelled='F'
    // and (? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    // or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    // and lower(pu.usercreid) = lower(?)))
    // group by b.unplanexpbasicid,bm.bcategory ,b.docid,pm.projid,b.expdate ,eu.firstname 
    // order by docid,expdate desc
    // `,



    select_technical_gm_recent_activity: `
SELECT db.dpbasicid AS id,db.docid AS docid,pm.projid AS projid,da.approvedon AS hours_diff,
GROUP_CONCAT(bc.BCATEGORY, ',') AS category,sum(dd.TOTALAMOUNT) as totappamt,'APPROVED' as status 
FROM dpbasic db
JOIN dpdetail dd ON db.dpbasicid = dd.dpbasicid
JOIN dpappdetail da ON da.dpbasicid = db.dpbasicid
JOIN projectmast pm ON db.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND lower(pu.usercreid) = lower(?)
JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
JOIN euser eu ON lower(db.created_by) = lower(eu.username)
WHERE db.transid = 'petty_bill_entry'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND db.is_cancelled = 'F'
AND da.vstatus='YES'
AND da.arolename = ?
AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
OR ( ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
AND lower(pu.usercreid) = lower(?) ))
group by db.dpbasicid,db.docid,pm.projid,da.approvedon     
ORDER BY db.docid DESC
`,


    /***************** Project GM Dashboard ***************************/

    select_pgm_role_expense_counts: `
    SELECT  COUNT(CASE WHEN status = 'NO' THEN dpbasicid END) AS pending,
    COUNT(CASE WHEN status = 'YES' THEN dpbasicid END) AS approved,
    COUNT(CASE WHEN status = 'REJECTED' THEN dpbasicid END) AS rejected
    FROM(select DISTINCT db.dpbasicid,bs.subcategory as category,pm.projid as project,
    eu.firstname as submittedBy,db.created_on,db.netamt as amount,eu.rolename,ap.vstatus as status
    from dpbasic db
    join dpappdetail da on da.dpbasicid=db.dpbasicid
    join projectmast pm on db.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat=bs.budgetsubcatid
    join budgetcat bc on db.budgetcat=bc.budgetcatid
    join euser eu on lower(db.created_by)=lower(eu.username)
    LEFT JOIN (
    SELECT d1.dpbasicid,MAX(appsequence) AS max_seq,MAX(
    CASE WHEN appsequence = (SELECT MAX(appsequence) FROM dpappdetail d2
    WHERE d2.dpbasicid = d1.dpbasicid) THEN vstatus END ) AS max_vstatus,
    MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END) AS any_reject FROM dpappdetail d1
    GROUP BY d1.dpbasicid ) maxseq
    ON db.dpbasicid = maxseq.dpbasicid
    JOIN (SELECT ua.dpbasicid, ua.vstatus, ua.arolename, ua.appsequence
    FROM dpappdetail ua
    WHERE ua.arolename ='P & M ROLE') ap
    ON ap.dpbasicid = db.dpbasicid
    WHERE db.transid = 'petty_bill_entry'
    AND pm.acccenter = 1704681445524
    AND pm.workstatus = 1669617783395
    AND db.is_cancelled = 'F'
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?) ))
    AND (ap.appsequence = 1
    OR EXISTS (SELECT 1 FROM dpappdetail prev
    WHERE prev.dpbasicid = ap.dpbasicid
    AND prev.appsequence = ap.appsequence - 1
    AND prev.vstatus = 'YES' )
    OR (ap.arolename = ?
    AND EXISTS (SELECT 1 FROM dpappdetail pm
    WHERE pm.dpbasicid = ap.dpbasicid
    AND pm.arolename = 'AGM ROLE'
    AND pm.vstatus = 'YES')))) 
    `,

    select_pgm_dashboard: `
SELECT 
    SUM(approved) approved,
    SUM(pending) pending,
    SUM(rejected) rejected,
    SUM(approvedamount) approvedamount
FROM
(
SELECT  COUNT(b.unplanexpbasicid) approved, 0 pending, 0 rejected, ifnull(SUM(b.totappamt),0) approvedamount
FROM unplanexpbasic b
JOIN projectmast pm 
    ON b.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu 
    ON pu.projectmastid = pm.projectmastid
    AND LOWER(pu.usercreid) = LOWER(?)
JOIN ( SELECT ua.unplanexpbasicid, ua.vstatus, ua.arolename, ua.appsequence FROM unexpappdetail ua WHERE ua.arolename = 'P & M ROLE') ap
    ON b.unplanexpbasicid = ap.unplanexpbasicid
LEFT JOIN (  SELECT u1.unplanexpbasicid, MAX(appsequence) max_seq,
  MAX(CASE  WHEN appsequence = ( SELECT MAX(appsequence) FROM unexpappdetail u2  WHERE u2.unplanexpbasicid = u1.unplanexpbasicid )  THEN vstatus END ) max_vstatus,
  MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END) any_reject  FROM unexpappdetail u1  GROUP BY u1.unplanexpbasicid) maxseq
    ON b.unplanexpbasicid = maxseq.unplanexpbasicid
WHERE ap.vstatus = 'YES'
AND b.is_cancelled = 'F'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
     OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?) ))
AND ( ap.appsequence = 1  OR EXISTS ( SELECT 1 FROM unexpappdetail prev
            WHERE prev.unplanexpbasicid = ap.unplanexpbasicid
            AND prev.appsequence = ap.appsequence - 1
            AND prev.vstatus = 'YES' )
     OR ( ap.arolename = 'P & M ROLE'
        AND EXISTS ( SELECT 1  FROM unexpappdetail pmrole  WHERE pmrole.unplanexpbasicid = ap.unplanexpbasicid
                AND pmrole.arolename = 'PM ROLE' AND pmrole.vstatus = 'YES' ) ))
UNION ALL
SELECT  0 approved, COUNT(b.unplanexpbasicid) pending, 0 rejected, 0 approvedamount
FROM unplanexpbasic b
JOIN projectmast pm 
    ON b.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu 
    ON pu.projectmastid = pm.projectmastid
    AND LOWER(pu.usercreid) = LOWER(?)
JOIN ( SELECT ua.unplanexpbasicid, ua.vstatus, ua.arolename, ua.appsequence  FROM unexpappdetail ua  WHERE ua.arolename = 'P & M ROLE') ap
    ON b.unplanexpbasicid = ap.unplanexpbasicid
LEFT JOIN ( SELECT u1.unplanexpbasicid, MAX(appsequence) max_seq,
  MAX( CASE WHEN appsequence = ( SELECT MAX(appsequence)  FROM unexpappdetail u2  WHERE u2.unplanexpbasicid = u1.unplanexpbasicid ) THEN vstatus END) max_vstatus,
  MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END) any_reject
  FROM unexpappdetail u1   GROUP BY u1.unplanexpbasicid) maxseq
    ON b.unplanexpbasicid = maxseq.unplanexpbasicid
WHERE ap.vstatus = 'NO'
AND b.is_cancelled = 'F'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
     OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?) ) )
     AND ( ap.appsequence = 1 OR EXISTS ( SELECT 1 FROM unexpappdetail prev  WHERE prev.unplanexpbasicid = ap.unplanexpbasicid AND prev.appsequence = ap.appsequence - 1
     AND prev.vstatus = 'YES' )
     OR ( ap.arolename = 'P & M ROLE'
        AND EXISTS ( SELECT 1 FROM unexpappdetail pmrole  WHERE pmrole.unplanexpbasicid = ap.unplanexpbasicid
          AND pmrole.arolename = 'AGM ROLE'  AND pmrole.vstatus = 'YES' )))) a					
                     `,

    select_pgm_totl_prjct: `
select count(pm.projectmastid) totalproject from prjuserdetail pd,projectmast pm where pd.projectmastid=pm.projectmastid and 
lower(usercreid) = lower(?)
`,


    select_pgm_projectwise_summary: `
select projid,sum(approved) approved,sum(pending) pending,sum(totappamt) total from
(
SELECT pm.projid,
CASE WHEN CASE WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.any_reject = 1 THEN 'REJECTED'
WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'YES' THEN 'APPROVED'
WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'NO' THEN 'PENDING'
WHEN ap.vstatus = 'YES' THEN 'APPROVED' WHEN ap.vstatus = 'NO'
THEN 'PENDING' ELSE 'REJECTED' END = 'APPROVED' THEN 1 ELSE 0 
END approved,
CASE 
    WHEN 
        CASE 
            WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.any_reject = 1 THEN 'REJECTED'
WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'YES' THEN 'APPROVED'
WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'NO' THEN 'PENDING'
WHEN ap.vstatus = 'YES' THEN 'APPROVED'
WHEN ap.vstatus = 'NO' THEN 'PENDING'
ELSE 'REJECTED' END = 'PENDING' THEN 1 ELSE 0 END pending, b.totappamt
    FROM unplanexpbasic b
    JOIN projectmast pm 
        ON b.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid
        AND LOWER(pu.usercreid) = LOWER(?)
    JOIN ( SELECT ua.unplanexpbasicid, ua.vstatus, ua.arolename, ua.appsequence
        FROM unexpappdetail ua  WHERE ua.arolename = ? ) ap 
        ON b.unplanexpbasicid = ap.unplanexpbasicid
    LEFT JOIN ( SELECT  u1.unplanexpbasicid, MAX(appsequence) max_seq,
  MAX( CASE  WHEN appsequence = (SELECT MAX(appsequence) FROM unexpappdetail u2   WHERE u2.unplanexpbasicid = u1.unplanexpbasicid) THEN vstatus END ) max_vstatus,
     MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END) any_reject
    FROM unexpappdetail u1
    GROUP BY u1.unplanexpbasicid  ) maxseq
    ON b.unplanexpbasicid = maxseq.unplanexpbasicid
WHERE b.is_cancelled = 'F'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND (  ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
 OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)  )  )
AND ( ap.appsequence = 1 OR EXISTS (
            SELECT 1
            FROM unexpappdetail prev
            WHERE prev.unplanexpbasicid = ap.unplanexpbasicid
            AND prev.appsequence = ap.appsequence - 1
            AND prev.vstatus = 'YES'
)      OR (  ap.arolename = ?
AND EXISTS (
        SELECT 1
        FROM unexpappdetail pmrole
        WHERE pmrole.unplanexpbasicid = ap.unplanexpbasicid
        AND pmrole.arolename = 'PM ROLE'
AND pmrole.vstatus = 'YES'
        )  ) )) 
 GROUP BY projid
`,


    select_pgm_pending_approval: `
SELECT db.dpbasicid as id,bs.subcategory AS category,pm.projid AS project,eu.firstname AS submittedBy,
db.created_on as date,db.netamt AS amount,eu.rolename,ap.vstatus AS status,GROUP_CONCAT(dd.itemremark) AS itemremarks
FROM dpbasic db
JOIN projectmast pm ON db.projid = pm.projectmastid
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
JOIN euser eu ON db.created_by = eu.username
LEFT JOIN dpdetail dd ON dd.dpbasicid = db.dpbasicid
JOIN dpappdetail ap ON ap.dpbasicid = db.dpbasicid
AND ap.arolename = 'P & M ROLE'
AND ap.vstatus = 'NO'
LEFT JOIN dpappdetail prev ON prev.dpbasicid = ap.dpbasicid
AND prev.appsequence = ap.appsequence - 1
AND prev.vstatus = 'YES'
LEFT JOIN dpappdetail agm ON agm.dpbasicid = ap.dpbasicid
AND agm.arolename = 'AGM ROLE'
AND agm.vstatus = 'YES'
LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid 
AND LOWER(pu.usercreid) = LOWER(?)
WHERE db.transid = 'petty_bill_entry'
AND db.is_cancelled = 'F'
AND ('P & M ROLE' IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
OR LOWER(pu.usercreid) = LOWER(?))
AND (ap.appsequence = 1 OR prev.dpbasicid IS NOT NULL
OR agm.dpbasicid IS NOT NULL )
GROUP BY db.dpbasicid,bs.subcategory,pm.projid,eu.firstname,db.created_on,db.netamt,eu.rolename,ap.vstatus
`,

    // select b.docid,b.expdate,pm.projid,bm.bcategory,GROUP_CONCAT(c.exppurpose, ',')  as itemremarks,
    // sum(c.appamt) appamt ,eu.firstname,eu.rolename from  unexpappdetail a
    // join unplanexpbasic b on a.unplanexpbasicid=b.unplanexpbasicid
    // join unplanexpdetail c on a.unplanexpbasicid=c.unplanexpbasicid
    // join projectmast pm on b.projid=pm.projectmastid
    // join budgetcat bm on c.expcategory=bm.budgetcatid
    // join euser eu on lower(b.created_by)=lower(eu.username)
    // left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    // where arolename='P & M ROLE'  
    // and vstatus='NO'
    // and b.is_cancelled='F'
    //  and (  ?  in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    // 							or (
    // 								 ?  not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    // 								and lower(pu.usercreid) = lower(?)
    // 							))
    // 	group by     bm.bcategory ,b.docid,pm.projid,b.expdate ,eu.firstname,eu.rolename
    // `,

    select_pgm_recent_activity: `
SELECT db.dpbasicid,db.docid, pm.projid,da.approvedon AS hours_diff
FROM dpbasic db
JOIN dpdetail dd ON db.dpbasicid = dd.dpbasicid
JOIN dpappdetail da ON da.dpbasicid = db.dpbasicid
JOIN projectmast pm ON db.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND LOWER(pu.usercreid) = LOWER(?)
JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
JOIN euser eu ON LOWER(db.created_by) = LOWER(eu.username)
WHERE db.transid = 'petty_bill_entry'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND db.is_cancelled = 'F'
AND da.arolename = 'P & M ROLE '
AND da.vstatus = 'YES'
AND DATE(da.approvedon) = DATE('now')
AND (
        ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
     OR (
            ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)
        )
    )
ORDER BY db.dpbasicid DESC
`,

    select_category_AGM_Filter: `
SELECT BUDGETCATID,BCATEGORY FROM budgetcat  WHERE BUDGETTYPE = 'Site Budget'
`,
    select_executive_Filter:
        `SELECT  distinct userid, username, uname FROM (
         SELECT e.userid,
           e.username,
           firstname || ' - ' || mobilenumber AS uname
    FROM euser e,dpbasic dp,projectmast pm where lower(e.username)=lower(dp.created_by) and dp.projid=pm.projectmastid
    and (pm.projid=? or 'ALL PROJECTS'=?)
    ) a
 `,
    select_view_all_detail_expenses: `
 select 
db.dpbasicid,
db.docid,
db.docdate,
pm.projid,
db.netamt amount,
bs.subcategory,
GROUP_CONCAT(dd.eitemid, ',') as eitemids,
GROUP_CONCAT(dd.itemremark, ',') as itemremarks,
eu.firstname accountant,
db.created_on submittedon,
bc.bcategory,
da.apptype,
da.approvedby,
da.approvedon,
da.arolename,
db.typesofpay,
db.docupload,
db.docuploadfilename
from dpbasic db
join dpdetail dd on db.dpbasicid = dd.dpbasicid
join dpappdetail da on da.dpbasicid = db.dpbasicid
join projectmast pm on db.projid = pm.projectmastid
left join prjuserdetail pu 
     on pu.projectmastid = pm.projectmastid 
     and lower(pu.usercreid) = lower(?)
join budgetsubcat bs on db.expcat = bs.budgetsubcatid
join budgetcat bc on db.budgetcat = bc.budgetcatid
join euser eu on lower(db.created_by) = lower(eu.username)
where db.transid='petty_bill_entry'
and db.is_cancelled='F'
and db.dpbasicid = ?
and (
      ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
      or (
          ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
          and lower(pu.usercreid) = lower(?)
      )
)
group by da.dpappdetailrow
order by da.appsequence
 `,

    Select_OverviewCard_Data: `
    SELECT  SUM(CASE   WHEN db.docdate BETWEEN ? AND ?  THEN db.netamt  END) AS thismonthspent,
    COUNT(DISTINCT CASE    WHEN db.docdate BETWEEN ? AND ?  THEN db.dpbasicid  END) AS totalexpenses,
    ROUND(
        ( SUM(CASE WHEN db.docdate BETWEEN ? AND ? THEN db.netamt END) - SUM(CASE WHEN db.docdate BETWEEN DATE(?,'-1 month') 
                                     AND DATE(?,'-1 month') THEN db.netamt END) ) * 100 /
        NULLIF( SUM(CASE WHEN db.docdate BETWEEN DATE(?,'-1 month') AND DATE(?,'-1 month') THEN db.netamt END) ,0),2) AS lastmonthper
    FROM dpbasic db
    JOIN projectmast pm ON db.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid
       AND LOWER(pu.usercreid) = LOWER(?)
    WHERE db.transid='petty_bill_entry'
    AND pm.acccenter=1704681445524
    AND pm.workstatus=1669617783395
    AND db.is_cancelled='F'
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid)=LOWER(?)  ) )	
    `,

    Select_OverviewCardList_ThisWeek: `
        SELECT  SUM(CASE 
        WHEN date(db.docdate) >= date('now','-'||strftime('%w','now')||' days')
        AND date(db.docdate) < date('now','-'||strftime('%w','now')||' days','+7 days')
        THEN db.netamt
        END
        ) AS thismonthspent,
        ROUND(
        (
        SUM(CASE 
        WHEN date(db.docdate) >= date('now','-'||strftime('%w','now')||' days')
        AND date(db.docdate) < date('now','-'||strftime('%w','now')||' days','+7 days')
        THEN db.netamt END)-
        SUM(CASE 
        WHEN date(db.docdate) >= date('now','-'||strftime('%w','now')||' days','-7 days')
        AND date(db.docdate) < date('now','-'||strftime('%w','now')||' days')
        THEN db.netamt END))*100/
        NULLIF(
        SUM(CASE 
        WHEN date(db.docdate) >= date('now','-'||strftime('%w','now')||' days','-7 days')
        AND date(db.docdate) < date('now','-'||strftime('%w','now')||' days')
        THEN db.netamt END)
        ,0),2) AS lastmonthper,
        COUNT(CASE 
        WHEN date(db.docdate) >= date('now','-'||strftime('%w','now')||' days')
        AND date(db.docdate) < date('now','-'||strftime('%w','now')||' days','+7 days')
        THEN 1 END) AS totalexpenses
        FROM dpbasic db
        JOIN projectmast pm ON db.projid=pm.projectmastid
        LEFT JOIN prjuserdetail pu ON pu.projectmastid=pm.projectmastid
        AND lower(pu.usercreid)=lower(?)
        WHERE db.transid='petty_bill_entry'
        AND db.is_cancelled='F'
        AND pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND lower(pu.usercreid)=lower(?)
        ))
    `,

    Select_OverviewCardList_ThisMonth: `
        SELECT  SUM(CASE WHEN strftime('%Y-%m',db.docdate)=strftime('%Y-%m','now')
        THEN db.netamt END) AS thismonthspent,
        ROUND((SUM(CASE 
        WHEN strftime('%Y-%m',db.docdate)=strftime('%Y-%m','now')
        THEN db.netamt END)-SUM(CASE 
        WHEN strftime('%Y-%m',db.docdate)=strftime('%Y-%m','now','-1 month')
        THEN db.netamt END))*100/
        NULLIF(SUM(CASE 
        WHEN strftime('%Y-%m',db.docdate)=strftime('%Y-%m','now','-1 month')
        THEN db.netamt END)
        ,0),2) AS lastmonthper,
        COUNT(CASE 
        WHEN strftime('%Y-%m', db.docdate) = strftime('%Y-%m','now')
        THEN 1 
        END) AS totalexpenses
        FROM dpbasic db
        JOIN projectmast pm ON db.projid=pm.projectmastid
        LEFT JOIN prjuserdetail pu ON pu.projectmastid=pm.projectmastid
        AND lower(pu.usercreid)=lower(?)
        WHERE db.transid='petty_bill_entry'
        AND db.is_cancelled='F'
        AND pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        AND (
        ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND lower(pu.usercreid)=lower(?)
        ))
    `,

    Select_OverviewCardList_Quarter: `
        SELECT  SUM(CASE WHEN strftime('%Y',db.docdate)=strftime('%Y','now')
        AND ((cast(strftime('%m',db.docdate) as integer)-1)/3)=((cast(strftime('%m','now') as integer)-1)/3)
        THEN db.netamt END) AS thismonthspent,
        ROUND((SUM(CASE WHEN strftime('%Y',db.docdate)=strftime('%Y','now')
        AND ((cast(strftime('%m',db.docdate) as integer)-1)/3)=((cast(strftime('%m','now') as integer)-1)/3)
        THEN db.netamt END)-SUM(CASE WHEN strftime('%Y',db.docdate)=strftime('%Y','now','-3 months')
        AND ((cast(strftime('%m',db.docdate) as integer)-1)/3)=
        ((cast(strftime('%m','now','-3 months') as integer)-1)/3)
        THEN db.netamt END))*100/NULLIF(SUM(CASE 
        WHEN strftime('%Y',db.docdate)=strftime('%Y','now','-3 months')
        AND ((cast(strftime('%m',db.docdate) as integer)-1)/3)=
        ((cast(strftime('%m','now','-3 months') as integer)-1)/3)
        THEN db.netamt END)
        ,0),2) AS lastmonthper,
        COUNT(CASE 
        WHEN strftime('%Y', db.docdate) = strftime('%Y','now')
        AND ((cast(strftime('%m', db.docdate) as integer)-1)/3)
            = ((cast(strftime('%m','now') as integer)-1)/3)
        THEN 1 
        END) AS totalexpenses
        FROM dpbasic db
        JOIN projectmast pm ON db.projid=pm.projectmastid
        LEFT JOIN prjuserdetail pu ON pu.projectmastid=pm.projectmastid
        AND lower(pu.usercreid)=lower(?)
        WHERE db.transid='petty_bill_entry'
        AND db.is_cancelled='F'
        AND pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND lower(pu.usercreid)=lower(?)
        ))
    `,

    Select_OverviewCardList_Year: `
        SELECT  SUM(CASE WHEN strftime('%Y',db.docdate)=strftime('%Y','now')
        THEN db.netamt END) AS thismonthspent,
        ROUND((SUM(CASE WHEN strftime('%Y',db.docdate)=strftime('%Y','now')
        THEN db.netamt END)-
        SUM(CASE WHEN strftime('%Y',db.docdate)=strftime('%Y','now','-1 year')
        THEN db.netamt END))*100/
        NULLIF(SUM(CASE WHEN strftime('%Y',db.docdate)=strftime('%Y','now','-1 year')
        THEN db.netamt END),0)
        ,2) AS lastmonthper,
        COUNT(CASE 
        WHEN strftime('%Y', db.docdate) = strftime('%Y','now')
        THEN 1 
        END) AS totalexpenses
        FROM dpbasic db
        JOIN projectmast pm ON db.projid=pm.projectmastid
        LEFT JOIN prjuserdetail pu ON pu.projectmastid=pm.projectmastid
        AND lower(pu.usercreid)=lower(?)
        WHERE db.transid='petty_bill_entry'
        AND db.is_cancelled='F'
        AND pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND lower(pu.usercreid)=lower(?)))
    `,

    Select_OverviewCardList_LastMonth: `
        SELECT  SUM(CASE 
        WHEN strftime('%Y-%m', db.docdate) = strftime('%Y-%m','now','-1 month')
        THEN db.netamt 
        END) AS thismonthspent,
        COUNT(DISTINCT CASE 
        WHEN strftime('%Y-%m', db.docdate) = strftime('%Y-%m','now','-1 month')
        THEN db.dpbasicid 
        END) AS totalexpenses,
        ROUND(
        (SUM(CASE WHEN strftime('%Y-%m', db.docdate) = strftime('%Y-%m','now','-1 month')
        THEN db.netamt 
        END) -
        SUM(CASE WHEN strftime('%Y-%m', db.docdate) = strftime('%Y-%m','now','-2 month')
        THEN db.netamt END)) * 100 /
        NULLIF(SUM(CASE WHEN strftime('%Y-%m', db.docdate) = strftime('%Y-%m','now','-2 month')
        THEN db.netamt END),0),2) AS lastmonthper

        FROM dpbasic db
        JOIN projectmast pm
            ON db.projid = pm.projectmastid
        LEFT JOIN prjuserdetail pu
            ON pu.projectmastid = pm.projectmastid
            AND lower(pu.usercreid) = lower(?)
        WHERE db.transid = 'petty_bill_entry'
        AND db.is_cancelled = 'F'
        AND pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND (
            ? IN (
                'GMT ROLE',
                'MANAGEMENT ROLE',
                'MD ROLE',
                'TESTING ROLE',
                'DEVELOPMENT ROLE'
            )
            OR (
                ? NOT IN (
                    'GMT ROLE',
                    'MANAGEMENT ROLE',
                    'MD ROLE',
                    'TESTING ROLE',
                    'DEVELOPMENT ROLE'
                )
                AND lower(pu.usercreid) = lower(?)  ))
    `,

    Select_OverviewCardList_Today: `
        SELECT
            SUM(CASE WHEN DATE(db.docdate) = date('now') THEN db.netamt END) AS thismonthspent,
            ROUND((
                SUM(CASE WHEN DATE(db.docdate) = date('now') THEN db.netamt END)
                - SUM(CASE WHEN DATE(db.docdate) = date('now','-1 day') THEN db.netamt END)
            ) * 100 /
            NULLIF(
                SUM(CASE WHEN DATE(db.docdate) = date('now','-1 day') THEN db.netamt END),
                0
            ), 2) AS lastmonthper,
            COUNT(CASE WHEN DATE(db.docdate) = date('now') THEN 1 END) AS totalexpenses
        FROM dpbasic db
        JOIN projectmast pm
            ON db.projid = pm.projectmastid
        LEFT JOIN prjuserdetail pu
            ON pu.projectmastid = pm.projectmastid
            AND LOWER(pu.usercreid) = LOWER(?)
        WHERE db.transid = 'petty_bill_entry'
        AND db.is_cancelled = 'F'
        AND pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND LOWER(pu.usercreid) = LOWER(?)
            )
        )
    `,

    Select_CategoryChart_Data: `
        SELECT  bcategory, sub_amount, ROUND( sub_amount * 100 / SUM(sub_amount) OVER () ,2) AS percent_in_category
        FROM
        (   SELECT   bc.bcategory, SUM(db.netamt) AS sub_amount
            FROM dpbasic db
            JOIN projectmast pm 
                ON db.projid = pm.projectmastid
            JOIN budgetsubcat bs 
                ON db.expcat = bs.budgetsubcatid
            JOIN budgetcat bc 
                ON db.budgetcat = bc.budgetcatid
            LEFT JOIN prjuserdetail pu 
                ON pu.projectmastid = pm.projectmastid
                AND LOWER(pu.usercreid) = LOWER(?)
            WHERE db.transid = 'petty_bill_entry'
            AND pm.acccenter = 1704681445524
            AND pm.workstatus = 1669617783395
            AND db.is_cancelled = 'F'
            AND date(db.docdate) BETWEEN ? AND ?
            AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pu.usercreid) = LOWER(?)
                )
            )
            GROUP BY bc.bcategory
        ) a
        ORDER BY bcategory, sub_amount DESC
    `,

    Select_ProjectChart_Data: `
        select sum(db.netamt) totexpense,pm.projid,COUNT(DB.DOCID) TOTALEXPENSE,MAX(DB.CREATED_ON) LASTEXPENSE
        from dpbasic db 
        join projectmast pm on db.projid=pm.projectmastid
        left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
        join budgetsubcat bs on db.expcat=bs.budgetsubcatid
        join budgetcat bc on db.budgetcat=bc.budgetcatid
        join euser eu on lower(db.created_by)=lower(eu.username)
        where db.transid='petty_bill_entry'
        and pm.acccenter=1704681445524
        and pm.workstatus=1669617783395
        and db.is_cancelled='F' 
        and db.approvalstatus<>'REJECTED'
        and date(db.docdate) BETWEEN ? AND ?
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                or (
                                    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                    and lower(pu.usercreid) = lower(?)
                                )
                            )
                        GROUP BY pm.projid ORDER BY db.docdate DESC
    `,

    Select_OverviewChart_Data: `
    WITH RECURSIVE week_days(day_date) AS (
        SELECT date(?,'weekday 1','-7 days')
        UNION ALL
        SELECT date(day_date,'+1 day')
        FROM week_days
        WHERE day_date < date(?,'weekday 1','-7 days','+6 days')
    )
    SELECT 
    CASE strftime('%w', w.day_date)
        WHEN '0' THEN 'Sun'
        WHEN '1' THEN 'Mon'
        WHEN '2' THEN 'Tue'
        WHEN '3' THEN 'Wed'
        WHEN '4' THEN 'Thu'
        WHEN '5' THEN 'Fri'
        WHEN '6' THEN 'Sat'
    END AS metric,
    IFNULL(SUM(db.netamt),0) AS value1
    FROM week_days w
    LEFT JOIN dpbasic db
    ON date(db.docdate) = w.day_date
    AND db.transid = 'petty_bill_entry'
    AND db.is_cancelled = 'F'
    LEFT JOIN projectmast pm 
    ON db.projid = pm.projectmastid
    AND pm.acccenter = 1704681445524
    AND pm.workstatus = 1669617783395
    WHERE 
    pm.projectmastid IS NULL
    OR EXISTS (
        SELECT 1
        FROM prjuserdetail pu
        WHERE pu.projectmastid = pm.projectmastid
        AND LOWER(pu.usercreid) = LOWER(?)
    )
    GROUP BY w.day_date
    ORDER BY w.day_date
    `,

    Select_OverviewChart_Today: `
    SELECT strftime('%d',date('now')) metric,
    ifnull(sum(db.netamt),0) value1
    FROM dpbasic db
    LEFT JOIN projectmast pm
    ON db.projid=pm.projectmastid
    AND pm.acccenter=1704681445524
    AND pm.workstatus=1669617783395
    LEFT JOIN prjuserdetail pu
    ON pu.projectmastid=pm.projectmastid
    AND lower(pu.usercreid)=lower(?)
    WHERE date(db.docdate)=date('now')
    AND db.transid='petty_bill_entry'
    AND db.is_cancelled='F'
    AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                OR (
                    ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                    AND LOWER(pu.usercreid) = LOWER(?)
                )
            )
    `,

    Select_OverviewChart_Week: `
    WITH RECURSIVE week_days(dt) AS (
    SELECT DATE(
        DATE('now'),
        '-' || (CAST(strftime('%w', 'now') AS INTEGER)) || ' days'
    )
    UNION ALL
    SELECT DATE(dt, '+1 day')
    FROM week_days
    WHERE dt < DATE(
        DATE('now'),
        '-' || (CAST(strftime('%w', 'now') AS INTEGER)) || ' days',
        '+6 days'
    )
),
week_range AS (
    SELECT 
        DATE(DATE('now'), '-' || (CAST(strftime('%w', 'now') AS INTEGER)) || ' days') AS week_start,
        DATE(DATE('now'), '-' || (CAST(strftime('%w', 'now') AS INTEGER)) || ' days', '+7 days') AS week_end
),
filtered_bills AS (
    SELECT 
        DATE(db.docdate) AS bill_date,
        SUM(db.netamt)   AS total_amt
    FROM dpbasic db
    INNER JOIN projectmast pm
        ON db.projid = pm.projectmastid
       AND pm.acccenter    = 1704681445524
       AND pm.workstatus   = 1669617783395
    INNER JOIN prjuserdetail pu
        ON pu.projectmastid = pm.projectmastid
       AND LOWER(pu.usercreid) = LOWER(?)
    WHERE db.transid      = 'petty_bill_entry'
      AND db.is_cancelled = 'F'
      AND db.docdate >= (SELECT week_start FROM week_range)
      AND db.docdate <  (SELECT week_end   FROM week_range)
    GROUP BY DATE(db.docdate)
)
SELECT
    CASE CAST(strftime('%w', w.dt) AS INTEGER)
        WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue'
        WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu' WHEN 5 THEN 'Fri'
        WHEN 6 THEN 'Sat'
    END AS metric,
    IFNULL(fb.total_amt, 0) AS value1
FROM week_days w
LEFT JOIN filtered_bills fb ON fb.bill_date = w.dt
ORDER BY w.dt;
    `,

    Select_OverviewChart_Month: `
    WITH RECURSIVE dates(dt) AS (
        SELECT date('now','start of month')
        UNION ALL
        SELECT date(dt,'+1 day')
        FROM dates
        WHERE dt < date('now','start of month','+1 month','-1 day')        ),
        month_weeks AS (SELECT dt,( CAST(strftime('%d',dt) AS INTEGER) + 
        CAST(strftime('%w', date(dt,'start of month')) AS INTEGER)- 1 ) / 7 + 1 AS week_no
        FROM dates )
        SELECT 'Week ' || mw.week_no AS metric,IFNULL(SUM(db.netamt),0) AS value1
        FROM month_weeks mw
        LEFT JOIN dpbasic db
        ON date(db.docdate)=mw.dt
        AND db.transid='petty_bill_entry'
        AND db.is_cancelled='F'
        LEFT JOIN projectmast pm
        ON db.projid=pm.projectmastid
        AND pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        LEFT JOIN prjuserdetail pu
        ON pu.projectmastid=pm.projectmastid
        AND LOWER(pu.usercreid)=LOWER(?)
        WHERE ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid)=LOWER(?))
        OR db.dpbasicid IS NULL)
        GROUP BY mw.week_no
        ORDER BY mw.week_no;
    `,

    Select_OverviewChart_LastMonth: `
    WITH RECURSIVE dates(dt) AS (
    SELECT date('now','start of month','-1 month')
    UNION ALL
    SELECT date(dt,'+1 day') FROM dates
    WHERE dt < date('now','start of month','-1 day')),
    month_weeks AS (SELECT dt,((CAST(strftime('%d',dt) AS INTEGER) + 
    CAST(strftime('%w', date(dt,'start of month')) AS INTEGER)- 1) / 7 ) + 1 AS week_no FROM dates )
    SELECT 'Week ' || mw.week_no AS metric,IFNULL(SUM(db.netamt),0) AS value1
    FROM month_weeks mw
    LEFT JOIN dpbasic db ON date(db.docdate)=mw.dt
    AND db.transid='petty_bill_entry'
    AND db.is_cancelled='F'
    LEFT JOIN projectmast pm ON db.projid=pm.projectmastid
    AND pm.acccenter=1704681445524
    AND pm.workstatus=1669617783395
    LEFT JOIN prjuserdetail pu ON pu.projectmastid=pm.projectmastid
    AND LOWER(pu.usercreid)=LOWER(?)
    WHERE ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid)=LOWER(?))
    OR db.dpbasicid IS NULL )
    GROUP BY mw.week_no
    ORDER BY mw.week_no
    `,

    Select_OverviewChart_Quarter: `
    WITH RECURSIVE months(mdate) AS (
    SELECT date('now','start of year',
    '+'||( (cast(strftime('%m','now') as integer)-1)/3*3 )||' months')
    UNION ALL
    SELECT date(mdate,'+1 month')
    FROM months
    WHERE mdate <date('now','start of year', '+'||( (cast(strftime('%m','now') as integer)-1)/3*3 +2 )||' months'))
    SELECT
    CASE strftime('%m',mdate)
    WHEN '01' THEN 'Jan'
    WHEN '02' THEN 'Feb'
    WHEN '03' THEN 'Mar'
    WHEN '04' THEN 'Apr'
    WHEN '05' THEN 'May'
    WHEN '06' THEN 'Jun'
    WHEN '07' THEN 'Jul'
    WHEN '08' THEN 'Aug'
    WHEN '09' THEN 'Sep'
    WHEN '10' THEN 'Oct'
    WHEN '11' THEN 'Nov'
    WHEN '12' THEN 'Dec'
    END metric,
    ifnull(sum(db.netamt),0) value1
    FROM months m
    LEFT JOIN dpbasic db
    ON strftime('%Y-%m',db.docdate)=strftime('%Y-%m',m.mdate)
    AND db.transid='petty_bill_entry'
    AND db.is_cancelled='F'
    LEFT JOIN projectmast pm
    ON db.projid=pm.projectmastid
    AND pm.acccenter=1704681445524
    AND pm.workstatus=1669617783395
    LEFT JOIN prjuserdetail pu
    ON pu.projectmastid=pm.projectmastid
    AND lower(pu.usercreid)=lower(?)
    WHERE(
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')

    OR (
        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)
    )
    OR db.dpbasicid IS NULL)
    GROUP BY m.mdate
    ORDER BY m.mdate
    `,

    Select_OverviewChart_Year: `
    WITH RECURSIVE months(mdate) AS (
    SELECT date('now','start of year')
    UNION ALL
    SELECT date(mdate,'+1 month')
    FROM months
    WHERE mdate < date('now','start of month'))
    SELECT
    CASE strftime('%m',mdate)
    WHEN '01' THEN 'Jan'
    WHEN '02' THEN 'Feb'
    WHEN '03' THEN 'Mar'
    WHEN '04' THEN 'Apr'
    WHEN '05' THEN 'May'
    WHEN '06' THEN 'Jun'
    WHEN '07' THEN 'Jul'
    WHEN '08' THEN 'Aug'
    WHEN '09' THEN 'Sep'
    WHEN '10' THEN 'Oct'
    WHEN '11' THEN 'Nov'
    WHEN '12' THEN 'Dec'
    END metric,ifnull(sum(db.netamt),0) value1
    FROM months m
    LEFT JOIN dpbasic db
    ON strftime('%Y-%m',db.docdate)=strftime('%Y-%m',m.mdate)
    AND db.transid='petty_bill_entry'
    AND db.is_cancelled='F'
    LEFT JOIN projectmast pm
    ON db.projid=pm.projectmastid
    AND pm.acccenter=1704681445524
    AND pm.workstatus=1669617783395
    LEFT JOIN prjuserdetail pu
    ON pu.projectmastid=pm.projectmastid
    AND lower(pu.usercreid)=lower(?)
    WHERE(
    ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (
        ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(pu.usercreid) = LOWER(?)
    )
    OR db.dpbasicid IS NULL)
    GROUP BY m.mdate
    ORDER BY m.mdate
    `,

    /***************** HOC Accountant Dashboard  ***************************/

    Select_Executive_Wallet_Data: `
    SELECT E.FIRSTNAME AS REQUESTBY,SUM(UD.TRANSFERAMT) TRANSFERAMT
        FROM UNPLANEXPBASIC U
        JOIN EUSER E ON LOWER(E.FIRSTNAME)=LOWER(U.REQUESTBY) AND LOWER(E.USERNAME)=LOWER(U.CREATED_BY)
        JOIN UNPLANEXPDETAIL UD ON  U.UNPLANEXPBASICID=UD.UNPLANEXPBASICID 
        JOIN UNEXPAPPDETAIL UA ON  U.UNPLANEXPBASICID=UA.UNPLANEXPBASICID
        JOIN PROJECTMAST PM ON U.PROJID=PM.PROJECTMASTID
        LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
        WHERE UA.AROLENAME='ACCOUNTS ROLE' 
        AND VSTATUS='YES'
        AND U.IS_CANCELLED='F'
        AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        AND LOWER(PU.USERCREID) = LOWER(?)))
        GROUP BY E.FIRSTNAME
        having sum(ud.transferamt)<>0
        ORDER BY 2 DESC,E.FIRSTNAME ASC
        LIMIT 5
    `,

    Select_Executive_Wallet_Total: `
    select count(distinct firstname) TOTAL,sum(totaltransfer) TOTTRANSFERAMT
    from(
    select  e.firstname as firstname,u.created_by as created_by,
    ifnull(sum(ud.transferamt),0) as totaltransfer,
    ifnull(sum(bd.utilizeamount),0) as monthlyutilizedtotal,
    ifnull(sum(ud.transferamt),0)-ifnull(sum(bd.utilizeamount),0) clsbalance,pm.projid
    from unplanexpbasic u
    join euser e on lower(e.firstname)=lower(u.requestby) and lower(e.username)=lower(u.created_by)
    join unplanexpdetail ud on  u.unplanexpbasicid=ud.unplanexpbasicid
    join unexpappdetail ua on  u.unplanexpbasicid=ua.unplanexpbasicid
    join projectmast pm on u.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    left join ( select sum(b.utilizeamount) utilizeamount,requestno unplanexpbasicid from budgetrequest b,dpappdetail d
    where b.dpbasicid=d.dpbasicid
    and d.arolename='ACCOUNTS ROLE'
    and vstatus='YES'
    group by requestno) bd on bd.unplanexpbasicid=u.unplanexpbasicid
    where ua.arolename='ACCOUNTS ROLE'
    and vstatus='YES'
    and u.is_cancelled='F'
    and pm.acccenter = 1704681445524
    and pm.workstatus = 1669617783395
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))
    group by e.firstname,u.created_by,pm.projid
    having sum(transferamt)<>0
    order by 3 desc )a
    `,

    Select_Executive_Wallet_Total_List_Page: `
    SELECT COUNT(DISTINCT U.REQUESTBY)TOTAL,SUM(UD.TRANSFERAMT )TOTTRANSFERAMT
    FROM UNPLANEXPBASIC U
    JOIN EUSER E ON LOWER(E.FIRSTNAME)=LOWER(U.REQUESTBY) AND LOWER(E.USERNAME)=LOWER(U.CREATED_BY)
    JOIN UNPLANEXPDETAIL UD ON  U.UNPLANEXPBASICID=UD.UNPLANEXPBASICID 
    JOIN UNEXPAPPDETAIL UA ON  U.UNPLANEXPBASICID=UA.UNPLANEXPBASICID
    JOIN PROJECTMAST PM ON U.PROJID=PM.PROJECTMASTID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID=PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    WHERE UA.AROLENAME='ACCOUNTS ROLE' 
    AND VSTATUS='YES'
    AND U.IS_CANCELLED='F'
    AND pm.acccenter = 1704681445524
    AND pm.workstatus = 1669617783395
    AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PU.USERCREID) = LOWER(?)))
    `,

    Select_Executive_Wallet_List_Page_Card: `
    select  e.firstname as firstname,u.created_by as created_by,
    ifnull(sum(ud.transferamt),0) as transferamt,
    ifnull(sum(bd.utilizeamount),0) as monthlyutilizedtotal,
    ifnull(sum(ud.transferamt),0)-ifnull(sum(bd.utilizeamount),0) curbalamt,pm.projid
    from unplanexpbasic u
    join euser e on lower(e.firstname)=lower(u.requestby) and lower(e.username)=lower(u.created_by)
    join unplanexpdetail ud on  u.unplanexpbasicid=ud.unplanexpbasicid 
    join unexpappdetail ua on  u.unplanexpbasicid=ua.unplanexpbasicid
    join projectmast pm on u.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    left join ( select sum(b.utilizeamount) utilizeamount,requestno unplanexpbasicid from budgetrequest b,dpappdetail d 
    where b.dpbasicid=d.dpbasicid
    and d.arolename='ACCOUNTS ROLE'
    and vstatus='YES'
    group by requestno) bd on bd.unplanexpbasicid=u.unplanexpbasicid
    where ua.arolename='ACCOUNTS ROLE'
    and vstatus='YES'
    and u.is_cancelled='F'
    and pm.acccenter = 1704681445524
    and pm.workstatus = 1669617783395
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))
    group by e.firstname,u.created_by,pm.projid
    having sum(transferamt)<>0
    order by 3 desc
    `,

    Select_Executive_Wallet_List_Page_Monthly_Total: `
    SELECT sum(monthlytotal) MONTHLYTOTAL,sum(MONTHLYUTILIZEDTOTAL) MONTHLYUTILIZEDTOTAL FROM (
   select sum(transferamt) monthlytotal,0 MONTHLYUTILIZEDTOTAL from (
    select distinct u.unplanhaptransbasicid ,u.docid,u.docdate ,sum(ud.dappamt) approvedamt,
    sum(ud.dtransamt) transferamt
    from unplanhaptransbasic u
    join unplanhaptransdetail ud on u.unplanhaptransbasicid = ud.unplanhaptransbasicid
     join unplanexpbasic ua on  ua.unplanexpbasicid=ud.requestno
    join euser e on lower(ua.created_by)=lower(e.username) and lower(e.firstname)=lower(?) 
    join budgetcat bc on ud.bcategory=bc.budgetcatid 
    join projectmast pm on u.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where u.is_cancelled='F'
    and pm.projid =?
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))
    AND DATE(u.docdate) >= DATE('now', 'start of month')
    AND DATE(u.docdate) < DATE('now', 'start of month', '+1 month')
    group by u.unplanhaptransbasicid ,u.docid,u.docdate,ua.docid
    having sum(u.tottransamt)>0) 
    UNION 
    select 0,sum(db.netamt) as MONTHLYUTILIZEDTOTAL
    from dpbasic db
    join dpappdetail da on da.dpbasicid = db.dpbasicid
    join projectmast pm on db.projid = pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid = pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat = bs.budgetsubcatid
    join budgetcat bc on db.budgetcat = bc.budgetcatid
    join budgetrequest bd on bd.dpbasicid=db.dpbasicid
    join unplanexpbasic ud on ud.unplanexpbasicid=bd.requestno 
    join euser eu on lower(ud.created_by) = lower(eu.username) and lower(eu.firstname) = lower(?)
    where db.transid = 'petty_bill_entry'
    and pm.acccenter = 1704681445524
    and pm.workstatus = 1669617783395
    and pm.projid = ?
    and db.is_cancelled = 'F'
    and da.arolename='ACCOUNTS ROLE'
    and da.vstatus='YES'
    AND DATE(db.docdate) >= DATE('now', 'start of month')
   AND DATE(db.docdate) < DATE('now', 'start of month', '+1 month'))
    `,

    Select_Executive_Wallet_Detail_Page_List: `
    SELECT DB.DPBASICID AS ID,DB.DOCID,DB.DOCDATE,PM.PROJID,DB.NETAMT AS AMOUNT,BS.SUBCATEGORY AS DESCRIPTION,
    EU.FIRSTNAME AS ADDEDBY,DB.CASUPPLIERNAME AS CASUPPLIERNAME,DB.CREATED_ON AS CREATED_ON,
    DB.CREATED_BY AS CREATED_BY,EU.FIRSTNAME
    FROM DPBASIC DB
    JOIN DPAPPDETAIL DA ON DA.DPBASICID = DB.DPBASICID
    JOIN PROJECTMAST PM ON DB.PROJID = PM.PROJECTMASTID
    LEFT JOIN PRJUSERDETAIL PU ON PU.PROJECTMASTID = PM.PROJECTMASTID AND LOWER(PU.USERCREID) = LOWER(?)
    JOIN BUDGETSUBCAT BS ON DB.EXPCAT = BS.BUDGETSUBCATID
    JOIN BUDGETCAT BC ON DB.BUDGETCAT = BC.BUDGETCATID
    JOIN BUDGETREQUEST BD ON BD.DPBASICID=DB.DPBASICID
    JOIN UNPLANEXPBASIC UD ON UD.UNPLANEXPBASICID=BD.REQUESTNO 
    JOIN EUSER EU ON LOWER(UD.CREATED_BY) = LOWER(EU.USERNAME) AND LOWER(EU.FIRSTNAME) = LOWER(?)
    WHERE DB.TRANSID = 'petty_bill_entry'
    AND PM.ACCCENTER = 1704681445524
    AND PM.WORKSTATUS = 1669617783395
    AND PM.PROJID = ?
    AND DB.IS_CANCELLED = 'F'
    AND DA.AROLENAME='ACCOUNTS ROLE'
    AND DA.VSTATUS='YES'
    ORDER BY DB.DOCDATE DESC
    `,

    Select_Executive_Wallet_Detail_Page_Amount_Card: `
    SELECT sum(monthlytotal) MONTHLYTOTAL,sum(MONTHLYUTILIZEDTOTAL) MONTHLYUTILIZEDTOTAL FROM (
   select sum(transferamt) monthlytotal,0 MONTHLYUTILIZEDTOTAL from (
    select distinct u.unplanhaptransbasicid ,u.docid,u.docdate ,sum(ud.dappamt) approvedamt,
    sum(ud.dtransamt) transferamt
    from unplanhaptransbasic u
    join unplanhaptransdetail ud on u.unplanhaptransbasicid = ud.unplanhaptransbasicid
     join unplanexpbasic ua on  ua.unplanexpbasicid=ud.requestno
    join euser e on lower(ua.created_by)=lower(e.username) and lower(e.firstname)=lower(?) 
    join budgetcat bc on ud.bcategory=bc.budgetcatid 
    join projectmast pm on u.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where u.is_cancelled='F'
    and pm.projid =?
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    or (? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    and lower(pu.usercreid) = lower(?)))
    AND DATE(u.docdate) >= DATE('now', 'start of month')
    AND DATE(u.docdate) < DATE('now', 'start of month', '+1 month')
    group by u.unplanhaptransbasicid ,u.docid,u.docdate,ua.docid
    having sum(u.tottransamt)>0) 
    UNION 
    select 0,sum(db.netamt) as MONTHLYUTILIZEDTOTAL
    from dpbasic db
    join dpappdetail da on da.dpbasicid = db.dpbasicid
    join projectmast pm on db.projid = pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid = pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat = bs.budgetsubcatid
    join budgetcat bc on db.budgetcat = bc.budgetcatid
    join budgetrequest bd on bd.dpbasicid=db.dpbasicid
    join unplanexpbasic ud on ud.unplanexpbasicid=bd.requestno 
    join euser eu on lower(ud.created_by) = lower(eu.username) and lower(eu.firstname) = lower(?)
    where db.transid = 'petty_bill_entry'
    and pm.acccenter = 1704681445524
    and pm.workstatus = 1669617783395
    and pm.projid = ?
    and db.is_cancelled = 'F'
    and da.arolename='ACCOUNTS ROLE'
    and da.vstatus='YES'
    AND DATE(db.docdate) >= DATE('now', 'start of month')
   AND DATE(db.docdate) < DATE('now', 'start of month', '+1 month'))
    `,


    Select_Executive_Wallet_Detail_Page_Fund_Card: `
    select distinct u.unplanhaptransbasicid ,u.docid,u.docdate expdate,sum(ud.dappamt) approvedamt,
    sum(ud.dtransamt) transferamt,group_concat(bc.bcategory, ', ') as bcategory,
    case when sum(ud.reqamt)>sum(ud.dtransamt) and sum(ud.dtransamt)<>0 then 'Partial' when sum(ud.reqamt)<=sum(ud.dtransamt) then 'Full' else 'Pending' end status
    from unplanhaptransbasic u
    join unplanhaptransdetail ud on u.unplanhaptransbasicid = ud.unplanhaptransbasicid
     JOIN unplanexpbasic UA ON  Ua.UNPLANEXPBASICID=Ud.requestno
    join euser e on lower(ua.created_by)=lower(e.username) and lower(e.firstname)=lower(?) 
    join budgetcat bc on ud.bcategory=bc.budgetcatid 
    join projectmast pm on u.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where u.is_cancelled='F'
    and pm.projid =?
    AND PM.ACCCENTER=1704681445524
    AND PM.WORKSTATUS=1669617783395
    and ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(PU.USERCREID) = LOWER(?)))
    group by u.unplanhaptransbasicid ,u.docid,u.docdate,ua.docid
    having sum(u.tottransamt)>0
    order by u.docdate desc
    `,

    Select_Executive_Wallet_Current_Balance: `
    SELECT 
        SUM(A.PAMT) - SUM(A.MAMT) AS balanceamt
    FROM pettybillcore A
    JOIN projectmast B 
        ON A.PROJID = B.PROJECTMASTID
    JOIN prjuserdetail PD 
        ON B.PROJECTMASTID = PD.PROJECTMASTID
    JOIN euser EU
        ON LOWER(PD.USERCREID) = LOWER(EU.USERNAME)
    WHERE A.IS_CANCELLED = 'F'
    AND EU.FIRSTNAME = ?
    AND B.PROJID = ?
    AND B.ACCCENTER = 1704681445524
    AND B.WORKSTATUS = 1669617783395
`,

    /***********************************************************/


    Select_TrendChart_Card: `
        WITH RECURSIVE months AS (
    SELECT 
        date('now','start of month','-5 months') AS month,
        1 AS n
    UNION ALL
    SELECT 
        date(month,'+1 month'),
        n + 1
    FROM months
    WHERE n < 6
)
SELECT 
    ROUND(AVG(COALESCE(e.expense_amount,0)),2) AS avg_monthly_expense,
    ROUND(AVG(COALESCE(b.budget_amount,0)),2) AS avg_monthly_budget
FROM months m
LEFT JOIN (
    SELECT 
        date(db.docdate,'start of month') AS month,
        SUM(db.netamt) AS expense_amount
    FROM dpbasic db
    JOIN projectmast pm ON db.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid 
       AND lower(pu.usercreid) = lower(?)
    WHERE db.transid = 'petty_bill_entry'
      AND db.is_cancelled = 'F'
      AND pm.acccenter = 1704681445524
      AND pm.workstatus = 1669617783395 
      AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid) = lower(?)
            )
          )
    GROUP BY date(db.docdate,'start of month')
) e ON e.month = m.month
LEFT JOIN (
    SELECT 
        date(u.expdate,'start of month') AS month,
        SUM(COALESCE(ud.appamt,0)) AS budget_amount
    FROM unplanexpbasic u
    JOIN unplanexpdetail ud 
        ON u.unplanexpbasicid = ud.unplanexpbasicid
    JOIN projectmast pm 
        ON u.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid 
       AND lower(pu.usercreid) = lower(?)
    WHERE pm.acccenter = 1704681445524
      AND pm.workstatus = 1669617783395 
      AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid) = lower(?)
            )
          )
    GROUP BY date(u.expdate,'start of month')
) b ON b.month = m.month;
    `,

    Select_TrendChart_Graph: `
      WITH RECURSIVE months AS (
    SELECT 
        date('now','start of month','-5 months') AS month,
        1 AS n
    UNION ALL
    SELECT 
        date(month,'+1 month'),
        n + 1
    FROM months
    WHERE n < 6
)
SELECT 
    strftime('%m', m.month) AS month_num,
    CASE strftime('%m', m.month)
        WHEN '01' THEN 'Jan'
        WHEN '02' THEN 'Feb'
        WHEN '03' THEN 'Mar'
        WHEN '04' THEN 'Apr'
        WHEN '05' THEN 'May'
        WHEN '06' THEN 'Jun'
        WHEN '07' THEN 'Jul'
        WHEN '08' THEN 'Aug'
        WHEN '09' THEN 'Sep'
        WHEN '10' THEN 'Oct'
        WHEN '11' THEN 'Nov'
        WHEN '12' THEN 'Dec'
    END AS month,
    COALESCE(e.expense_amount,0) AS expenses,
    COALESCE(b.budget_amount,0) AS budget
FROM months m
LEFT JOIN (
    SELECT 
        date(db.docdate,'start of month') AS month,
        SUM(db.netamt) AS expense_amount
    FROM dpbasic db
    JOIN projectmast pm ON db.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid 
       AND lower(pu.usercreid) = lower(?)
    WHERE db.transid = 'petty_bill_entry'
      AND db.is_cancelled = 'F'
      AND pm.acccenter = 1704681445524
      AND pm.workstatus = 1669617783395 
      AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid) = lower(?)
            )
          )
    GROUP BY date(db.docdate,'start of month')
) e ON e.month = m.month
LEFT JOIN (
    SELECT 
        date(u.expdate,'start of month') AS month,
        SUM(COALESCE(ud.appamt,0)) AS budget_amount
    FROM unplanexpbasic u
    JOIN unplanexpdetail ud 
        ON u.unplanexpbasicid = ud.unplanexpbasicid
    JOIN projectmast pm 
        ON u.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid 
       AND lower(pu.usercreid) = lower(?)
    WHERE u.is_cancelled = 'F'
      AND pm.acccenter = 1704681445524
      AND pm.workstatus = 1669617783395 
      AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid) = lower(?)
            )
          )
    GROUP BY date(u.expdate,'start of month')
) b ON b.month = m.month
ORDER BY M.MONTH;
    `,
    /*******************  HOME PAGE pending transfers  *******************************/

    select_HO_Acc_pending_transfers: `
SELECT 
    COUNT(DISTINCT unplanexpbasicid) AS pendingtransfer,
    SUM(IFNULL(sum_appamt,0) - IFNULL(sum_transferamt,0)) AS pendingamount
FROM
(   
SELECT 
        ue.unplanexpbasicid,
        SUM(ed.appamt) AS sum_appamt,
        SUM(ed.transferamt) AS sum_transferamt
    FROM unplanexpbasic ue
    JOIN unplanexpdetail ed 
        ON ue.unplanexpbasicid = ed.unplanexpbasicid
    JOIN projectmast pm 
        ON ue.projid = pm.projectmastid
    JOIN unexpappdetail ap 
        ON ap.unplanexpbasicid = ue.unplanexpbasicid
    JOIN (
            SELECT  appsequence,unplanexpbasicid,arolename 
            FROM unexpappdetail 
            WHERE vstatus = 'YES'
            and arolename='ACCOUNTS ROLE'            
         ) ua 
        ON ua.unplanexpbasicid = ap.unplanexpbasicid
        AND ua.appsequence = ap.appsequence
    LEFT JOIN prjuserdetail pu 
        ON pu.projectmastid = pm.projectmastid
        AND LOWER(pu.usercreid) = LOWER(?)
    WHERE ue.is_cancelled = 'F'
    AND pm.acccenter = 1704681445524
    AND pm.workstatus = 1669617783395
    AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
         OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND LOWER(pu.usercreid) = LOWER(?)))
    GROUP BY ue.unplanexpbasicid
    HAVING IFNULL(SUM(ed.transferamt),0)=0 and SUM(ed.appamt)>0) x
`,
    select_HO_Acc_Today_Trasfers: `
SELECT sum(ut.tottransamt) todaytransfer
FROM unplanhaptransbasic ut
JOIN unplanhaptransdetail b 
            ON ut.unplanhaptransbasicid=b.unplanhaptransbasicid
        JOIN unplanexpdetail c 
            ON b.sebrwdetailid=c.unplanexpdetailid
        JOIN projectmast pm 
            ON ut.projid=pm.projectmastid
        LEFT JOIN prjuserdetail pu 
            ON pu.projectmastid=pm.projectmastid 
            AND LOWER(pu.usercreid)=LOWER(:userid)
        WHERE pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        AND ut.is_cancelled='F'
and DATE(ut.docdate) = DATE('now')`,

    select_HO_Acc_This_Month:
        `SELECT SUM(ut.tottransamt) AS thismonthtransfer
FROM unplanhaptransbasic ut
JOIN unplanhaptransdetail b 
            ON ut.unplanhaptransbasicid=b.unplanhaptransbasicid
        JOIN unplanexpdetail c 
            ON b.sebrwdetailid=c.unplanexpdetailid
        JOIN projectmast pm 
            ON ut.projid=pm.projectmastid
        LEFT JOIN prjuserdetail pu 
            ON pu.projectmastid=pm.projectmastid 
            AND LOWER(pu.usercreid)=LOWER(:userid)
        WHERE pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        AND ut.is_cancelled='F'
AND date(ut.docdate) >= DATE('now','start of month')
AND date(ut.docdate) <= DATE('now')
`,

    select_HO_Acc_full_transfers: `
SELECT COUNT(*) AS fulltransfer,SUM(transferamt) AS transferamt
FROM (   
    SELECT u.unplanexpbasicid, SUM(IFNULL(ud.appamt,0)) AS appamt,SUM(IFNULL(ud.transferamt,0)) AS transferamt
    FROM unplanexpbasic u
    JOIN unplanexpdetail ud ON u.unplanexpbasicid = ud.unplanexpbasicid
    join unexpappdetail ua on u.unplanexpbasicid = ua.unplanexpbasicid
    join projectmast pm on u.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    where pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
AND date(u.expdate) >= date('now','start of month')
AND date(u.expdate) < date('now','start of month','+1 month')
   and ua.AROLENAME ='ACCOUNTS ROLE' and ua.VSTATUS ='YES'
    GROUP BY u.unplanexpbasicid
    HAVING SUM(IFNULL(ud.appamt,0))<>SUM(IFNULL(ud.transferamt,0)) )d
    ) c
`,

    select_HO_Acc_partial_transfers: `
    SELECT COUNT(*) AS partialtransfer,SUM(transferamt) AS transferamt
FROM (SELECT distinct u.unplanexpbasicid, SUM(ud.appamt) AS appamt,SUM(ud.transferamt) AS transferamt
FROM unplanexpbasic u
JOIN unplanexpdetail ud  ON u.unplanexpbasicid = ud.unplanexpbasicid
WHERE u.expdate >= date('now','start of month')
GROUP BY u.unplanexpbasicid
HAVING SUM(ud.transferamt)>0 and SUM(ud.appamt)<>SUM(ud.transferamt)
)
  `,
    select_HO_Acc_total_transfers: `
   SELECT COUNT(*) AS totaltransfer
FROM (SELECT distinct u.unplanexpbasicid, SUM(ud.appamt) AS appamt,SUM(ud.transferamt) AS transferamt
FROM unplanexpbasic u
JOIN unplanexpdetail ud  ON u.unplanexpbasicid = ud.unplanexpbasicid
--WHERE u.expdate >= date('now','start of month')
GROUP BY u.unplanexpbasicid
HAVING SUM(ud.transferamt)>0
)
  `,
    select_HO_Acc_pending_transfers_summary: `
SELECT 
    COUNT(ud.unplanexpbasicid) AS pendingtransfer,
    COALESCE(SUM(ud.appamt), 0) AS approvedamt,
    COALESCE(SUM(ud.transferamt), 0) AS transferamt
FROM unplanexpbasic u
JOIN unplanexpdetail ud 
    ON u.unplanexpbasicid = ud.unplanexpbasicid
WHERE COALESCE(ud.transferamt,0) = 0
-- optional: filter by current month
-- AND u.expdate >= date('now','start of month')
  `,
    Select_BudgetApprovalList: `
    SELECT  b.unplanexpbasicid, b.totreqamt, pm.projid, GROUP_CONCAT(bc.bcategory, ', ') AS bcategory, b.created_on submitted,
    CASE WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.any_reject = 1 THEN 'REJECTED' WHEN ? = 'SITE ACCOUNTANT ROLE'  AND maxseq.max_vstatus = 'YES' 
    THEN 'APPROVED' WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'NO' THEN 'PENDING' WHEN ap.vstatus = 'YES' THEN 'APPROVED'
    WHEN ap.vstatus = 'NO' THEN 'PENDING' ELSE 'REJECTED' END status, re.quotations, GROUP_CONCAT(a.exppurpose ,', ') AS exppurpose,
    SUM(a.reqamount) reqamt, eu.firstname, eu.rolename, b.docid
    FROM unplanexpdetail a
    JOIN unplanexpbasic b ON a.unplanexpbasicid = b.unplanexpbasicid
    LEFT JOIN (SELECT  SUM(quotations) quotations, unplanexpbasicid
    FROM ( SELECT  COUNT(quotdocdetailid) quotations,unplanexpbasicid FROM quotdocdetail WHERE vendor IS NOT NULL GROUP BY unplanexpbasicid) x 
    GROUP BY unplanexpbasicid) re ON re.unplanexpbasicid = b.unplanexpbasicid
    JOIN projectmast pm ON b.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid  AND LOWER(pu.usercreid) = LOWER(?)
    JOIN budgetsubcat bs  ON a.expsubcat = bs.budgetsubcatid
    JOIN budgetcat bc  ON a.expcategory = bc.budgetcatid
    JOIN ( SELECT  ua.unplanexpbasicid, ua.vstatus, ua.arolename, ua.appsequence FROM unexpappdetail ua WHERE ua.arolename = ?) ap 
    ON b.unplanexpbasicid = ap.unplanexpbasicid 
    LEFT JOIN ( SELECT  u1.unplanexpbasicid,MAX(appsequence) max_seq,
    MAX(CASE  WHEN appsequence = ( SELECT MAX(appsequence) FROM unexpappdetail u2 WHERE u2.unplanexpbasicid = u1.unplanexpbasicid) THEN vstatus END) max_vstatus, 
    MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END) any_reject FROM unexpappdetail u1  GROUP BY u1.unplanexpbasicid) maxseq ON b.unplanexpbasicid = maxseq.unplanexpbasicid
    JOIN euser eu ON LOWER(b.created_by) = LOWER(eu.username)
    WHERE b.is_cancelled = 'F'
    AND pm.acccenter=1704681445524
    AND pm.workstatus=1669617783395
    AND ( ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE') AND LOWER(pu.usercreid) = LOWER(?) ) )          
    AND ( ap.appsequence = 1
    OR EXISTS ( SELECT 1 FROM unexpappdetail prev WHERE prev.unplanexpbasicid = ap.unplanexpbasicid AND prev.appsequence = ap.appsequence - 1 AND prev.vstatus = 'YES' )
    OR ( ap.arolename in ('GMT ROLE','ERP AUDIT ROLE','P & M ROLE','ADMINISTRATIVE ROLE')
    AND EXISTS ( SELECT 1 FROM unexpappdetail pm WHERE pm.unplanexpbasicid = ap.unplanexpbasicid AND pm.arolename = 'PM ROLE' AND ap.vstatus = 'YES' ) )) 
    GROUP BY  b.unplanexpbasicid, b.totreqamt, pm.projid, b.created_on,ap.vstatus, eu.firstname, eu.rolename, b.docid,re.quotations,  maxseq.max_vstatus, maxseq.any_reject 
    `,

    Select_BudgetApprovalList_Detail: `
    select b.unplanexpbasicid,b.totreqamt,pm.projid,group_concat(bc.bcategory, ', ') bcategory,
    group_concat(bs.subcategory ,', ') subcategory,b.created_on submitted
    ,group_concat(a.exppurpose ,', ') as exppurpose,sum(a.reqamount) reqamt,group_concat(a.remarks ,', ') as justification,pm.branchid
    from  unplanexpdetail a
    join unplanexpbasic b on a.unplanexpbasicid=b.unplanexpbasicid
    left join (select sum(quotations) quotations ,unplanexpbasicid from (
    select count(quotdocdetailid) quotations,unplanexpbasicid from quotdocdetail  where vendor is not null group by unplanexpbasicid) a
    group by unplanexpbasicid ) re on re.unplanexpbasicid=b.unplanexpbasicid
    join projectmast pm on b.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on a.expsubcat=bs.budgetsubcatid
    join budgetcat bc on a.expcategory=bc.budgetcatid
    join euser eu on lower(b.created_by)=lower(eu.username)
    where b.is_cancelled='F'
    and b.unplanexpbasicid=?
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            or (
                                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                and lower(pu.usercreid) = lower(?)
                            ))
    group by b.unplanexpbasicid,b.totreqamt,pm.projid, b.created_on,pm.branchid  
    `,

    Select_BudgetList_Approval_workflow: `
        select ua.unexpappdetailid,ua.unplanexpbasicid,ua.vstatus,ua.arolename ,ua.appsequence, ua.approvedby, ua.approvedon, ua.appremarks
        from unexpappdetail ua
        join unplanexpbasic ub on ua.unplanexpbasicid=ub.unplanexpbasicid
        where ua.unplanexpbasicid=?   
        ORDER BY ua.appsequence
    `,

    Select_BudgetList_Approval_Timeline: `
        select ua.unexpappdetailid,ua.unplanexpbasicid,ua.vstatus,ua.arolename ,ua.appsequence,ua.approvedon,ub.created_on, ua.appduedays, ua.appduedate
        from unexpappdetail ua
        join unplanexpbasic ub on ua.unplanexpbasicid=ub.unplanexpbasicid
        where ua.unplanexpbasicid=?   
        ORDER BY ua.appsequence
    `,

    Select_BudgetList_Quatation_List: `
        select qu.vendor as vendorname,qu.amount as amount,
        qu.objectid as objectid,qu.attachfilename as docuploadfilename,
        qu.quotappstatus as quotappstatus,qu.quotapprovedon as quotapprovedon,qu.quotapprovedby as quotapprovedby,
        qu.quotdocdetailid as quotdocdetailid
        from quotdocdetail qu
        join unplanexpbasic b on qu.unplanexpbasicid=b.unplanexpbasicid
        where b.unplanexpbasicid =?
    `,

    Select_Budget_Approved_Amount_Detail: `
        select appsequence, firstname, rolename, appamt
        from (
        select a.appsequence,e.firstname,e.rolename,d.appamt,
        row_number() over (partition by a.unplanexpbasicid order by a.appsequence desc ) rn
        from unexpappdetail a
        left join euser e on lower(a.approvedby) = lower(e.firstname)
        join unplanexpbasic b on a.unplanexpbasicid = b.unplanexpbasicid
        join unplanexpdetail d on d.unplanexpbasicid = b.unplanexpbasicid
        where a.unplanexpbasicid =?
        and a.vstatus = 'YES' )a
        where rn = 1
    `,

    Select_BudgetList_Card_Count: `
    SELECT COUNT(CASE WHEN status = 'PENDING' THEN unplanexpbasicid END) AS pendingcount,
    COUNT(CASE WHEN status = 'APPROVED' THEN unplanexpbasicid END) AS approvecount,
    COUNT(CASE WHEN status = 'REJECTED' THEN unplanexpbasicid END) AS rejectcount
    FROM (SELECT  b.unplanexpbasicid, b.totreqamt, pm.projid, GROUP_CONCAT(bc.bcategory ,', ')  AS bcategory,
    b.created_on AS submitted,
    CASE  WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.any_reject = 1  THEN 'REJECTED' WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'YES'
    THEN 'APPROVED'  WHEN ? = 'SITE ACCOUNTANT ROLE' AND maxseq.max_vstatus = 'NO' THEN 'PENDING' WHEN ap.vstatus = 'YES' THEN 'APPROVED'
    WHEN ap.vstatus = 'NO' THEN 'PENDING' ELSE 'REJECTED' END AS status, re.quotations, GROUP_CONCAT(a.exppurpose ,', ') AS exppurpose,
    SUM(a.reqamount) AS reqamt, eu.firstname, b.docid
    FROM unplanexpdetail a
    JOIN unplanexpbasic b ON a.unplanexpbasicid = b.unplanexpbasicid
    LEFT JOIN ( SELECT SUM(quotations) quotations, unplanexpbasicid
    FROM ( SELECT COUNT(quotdocdetailid) quotations, unplanexpbasicid FROM quotdocdetail WHERE vendor IS NOT NULL GROUP BY unplanexpbasicid) x
    GROUP BY unplanexpbasicid
    ) re ON re.unplanexpbasicid = b.unplanexpbasicid
    JOIN projectmast pm ON b.projid = pm.projectmastid
    LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND LOWER(pu.usercreid) = LOWER(?)
    JOIN budgetsubcat bs  ON a.expsubcat = bs.budgetsubcatid
    JOIN budgetcat bc  ON a.expcategory = bc.budgetcatid
    JOIN ( SELECT  ua.unplanexpbasicid, ua.vstatus, ua.arolename,  ua.appsequence FROM unexpappdetail ua  
    WHERE ua.arolename = ?) ap ON b.unplanexpbasicid = ap.unplanexpbasicid
    LEFT JOIN ( SELECT  u1.unplanexpbasicid, MAX(appsequence) max_seq,
    MAX( CASE WHEN appsequence = ( SELECT MAX(appsequence)  FROM unexpappdetail u2 WHERE u2.unplanexpbasicid = u1.unplanexpbasicid ) THEN vstatus END) max_vstatus,
    MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END ) any_reject
    FROM unexpappdetail u1 GROUP BY u1.unplanexpbasicid) maxseq ON b.unplanexpbasicid = maxseq.unplanexpbasicid
    JOIN euser eu  ON LOWER(b.created_by) = LOWER(eu.username)
    WHERE b.is_cancelled = 'F'
    AND pm.acccenter = 1704681445524
    AND pm.workstatus = 1669617783395
    AND (  ? IN ( 'GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE','TESTING ROLE', 'DEVELOPMENT ROLE' )
    OR ( ? NOT IN ( 'GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE','TESTING ROLE', 'DEVELOPMENT ROLE' )
    AND LOWER(pu.usercreid) = LOWER(?) ))
    AND (ap.appsequence = 1 OR EXISTS ( SELECT 1 FROM unexpappdetail prev WHERE prev.unplanexpbasicid = ap.unplanexpbasicid 
    AND prev.appsequence = ap.appsequence - 1 AND prev.vstatus = 'YES')
    OR (ap.arolename in ('GMT ROLE','ERP AUDIT ROLE','P & M ROLE','ADMINISTRATIVE ROLE') AND EXISTS ( SELECT 1 FROM unexpappdetail pm  
    WHERE pm.unplanexpbasicid = ap.unplanexpbasicid  AND pm.arolename = 'PM ROLE' AND ap.vstatus = 'YES')))
    GROUP BY b.unplanexpbasicid, b.totreqamt, pm.projid, b.created_on, ap.vstatus, 
    eu.firstname,b.docid, re.quotations, maxseq.max_vstatus, maxseq.any_reject) t
    `,

    Select_ERPAuditor_Expense_Pending: `
    select DISTINCT db.dpbasicid as id,bs.subcategory as category,pm.projid as project,
    eu.firstname as submittedBy,db.created_on as submittedon,db.netamt as amount,eu.rolename
    from dpbasic db
    join dpappdetail da on da.dpbasicid=db.dpbasicid
    join projectmast pm on db.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat=bs.budgetsubcatid
    join budgetcat bc on db.budgetcat=bc.budgetcatid
    join euser eu on lower(db.created_by)=lower(eu.username)
    LEFT JOIN ( 
    SELECT d1.dpbasicid,MAX(appsequence) AS max_seq,MAX(CASE WHEN appsequence = (SELECT MAX(appsequence)FROM dpappdetail d2
    WHERE d2.dpbasicid = d1.dpbasicid )THEN vstatus END ) AS max_vstatus,MAX(CASE WHEN vstatus = 'REJECTED' THEN 1
    ELSE 0 END) AS any_reject FROM dpappdetail d1
    GROUP BY d1.dpbasicid ) maxseq ON db.dpbasicid = maxseq.dpbasicid
    JOIN (
    SELECT ua.dpbasicid, ua.vstatus, ua.arolename, ua.appsequence
    FROM dpappdetail ua
    WHERE ua.arolename ='ERP AUDIT ROLE'
    AND ua.VSTATUS='NO' ) ap
    ON ap.dpbasicid = db.dpbasicid
    WHERE db.transid = 'petty_bill_entry'
    AND pm.acccenter = 1704681445524
    AND pm.workstatus = 1669617783395
    AND db.is_cancelled = 'F'
    AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR ( ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?)))
    AND (ap.appsequence = 1 OR EXISTS (
    SELECT 1 FROM dpappdetail prev
    WHERE prev.dpbasicid = ap.dpbasicid
    AND prev.appsequence = ap.appsequence - 1
    AND prev.vstatus = 'YES' )
    OR (ap.arolename =?
    AND EXISTS (SELECT 1
    FROM dpappdetail pm WHERE pm.dpbasicid = ap.dpbasicid
    AND pm.arolename = 'AGM ROLE'
    AND pm.vstatus = 'YES')))
    ORDER BY db.created_on DESC
    `,

    Select_ERPAuditor_Expense_Recent_Activity: `
        select distinct b.unplanexpbasicid,b.docid,sum(appamt)-sum(transferamt) partialamount,sum(appamt) appamt,sum(transferamt) transferamt,
        case when ap.vstatus='YES' then 'Approved' else 'Rejected' end appstatus,
        case when sum(appamt)-sum(transferamt)>0 and sum(transferamt)> 0 then 'Partial' when sum(appamt)=sum(transferamt) then 'Full' else 'Pending' end status,
        eu.firstname,ap.approvedon,eu.rolename
        from  unplanexpdetail a
        join unplanexpbasic b on a.unplanexpbasicid=b.unplanexpbasicid
        left join quotdocdetail re on re.unplanexpbasicid=b.unplanexpbasicid
        join projectmast pm on b.projid=pm.projectmastid
        left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
        join budgetsubcat bs on a.expsubcat=bs.budgetsubcatid
        join budgetcat bc on a.expcategory=bc.budgetcatid
        join (select ua.unexpappdetailid,ua.unplanexpbasicid,ua.vstatus,ua.arolename,ua.approvedon from unexpappdetail ua where (ua.vstatus='YES' or ua.vstatus='REJECTED')
        and  ua.arolename='ERP AUDIT ROLE') ap 
        on b.unplanexpbasicid=ap.unplanexpbasicid
        join euser eu on lower(b.created_by)=lower(eu.username)
        where b.is_cancelled='F'
        and pm.acccenter=1704681445524
        and pm.workstatus=1669617783395
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                or (
                                    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                    and lower(pu.usercreid) = lower(?)
                                ))
        group by b.unplanexpbasicid,eu.firstname,ap.approvedon,eu.rolename,ap.vstatus,b.docid
        order by ap.approvedon desc 
    `,

    Select_ERPAuditor_Dashboard_Stats: `
        SELECT COUNT(DISTINCT CASE WHEN da.vstatus = 'YES' THEN dpbasicid END) AS approvecount,
        COUNT(DISTINCT CASE WHEN da.vstatus = 'NO' THEN dpbasicid END) AS pendingcount,
        COUNT(DISTINCT CASE WHEN da.vstatus = 'REJECTED' THEN dpbasicid END) AS rejectedcount
        from(
        select distinct db.dpbasicid,db.docid,da.vstatus 
        from dpbasic db
        join dpdetail dd on db.dpbasicid=dd.dpbasicid
        join dpappdetail da on da.dpbasicid=db.dpbasicid
        join projectmast pm on db.projid=pm.projectmastid
        left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
        join budgetsubcat bs on db.expcat=bs.budgetsubcatid
        join budgetcat bc on db.budgetcat=bc.budgetcatid
        join euser eu on lower(db.created_by)=lower(eu.username)
        where db.transid='petty_bill_entry'
        and pm.acccenter=1704681445524
        and pm.workstatus=1669617783395
        and db.is_cancelled='F' 
        and da.arolename='ERP AUDIT ROLE'
        and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                or (
                                    ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                    and lower(pu.usercreid) = lower(?)
                                )
                            )  )da
    `,

    select_erpaudit_expense_count: `
    SELECT  COUNT(CASE WHEN status = 'NO' THEN dpbasicid END) AS pending,
    COUNT(CASE WHEN status = 'YES' THEN dpbasicid END) AS approved,
    COUNT(CASE WHEN status = 'REJECTED' THEN dpbasicid END) AS rejected
    FROM(select DISTINCT db.dpbasicid,bs.subcategory as category,pm.projid as project,
    eu.firstname as submittedBy,db.created_on,db.netamt as amount,eu.rolename,ap.vstatus as status
    from dpbasic db
    join dpappdetail da on da.dpbasicid=db.dpbasicid
    join projectmast pm on db.projid=pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid=pm.projectmastid and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs on db.expcat=bs.budgetsubcatid
    join budgetcat bc on db.budgetcat=bc.budgetcatid
    join euser eu on lower(db.created_by)=lower(eu.username)
    LEFT JOIN (SELECT d1.dpbasicid,MAX(appsequence) AS max_seq,MAX(CASE WHEN appsequence = (
    SELECT MAX(appsequence) FROM dpappdetail d2 WHERE d2.dpbasicid = d1.dpbasicid ) THEN vstatus
    END) AS max_vstatus,MAX(CASE WHEN vstatus = 'REJECTED' THEN 1 ELSE 0 END ) AS any_reject
    FROM dpappdetail d1
    GROUP BY d1.dpbasicid ) maxseq
    ON db.dpbasicid = maxseq.dpbasicid
    JOIN (
    SELECT ua.dpbasicid, ua.vstatus, ua.arolename, ua.appsequence
    FROM dpappdetail ua
    WHERE ua.arolename ='ERP AUDIT ROLE') ap
    ON ap.dpbasicid = db.dpbasicid
    WHERE db.transid = 'petty_bill_entry'
    AND pm.acccenter = 1704681445524
    AND pm.workstatus = 1669617783395
    AND db.is_cancelled = 'F'
    AND (? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    OR (? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    AND LOWER(pu.usercreid) = LOWER(?)))
    AND ( ap.appsequence = 1
    OR EXISTS ( SELECT 1 FROM dpappdetail prev
    WHERE prev.dpbasicid = ap.dpbasicid
    AND prev.appsequence = ap.appsequence - 1
    AND prev.vstatus = 'YES' )
    OR ( ap.arolename =?
    AND EXISTS ( SELECT 1
    FROM dpappdetail pm
    WHERE pm.dpbasicid = ap.dpbasicid
    AND pm.arolename = 'AGM ROLE'
    AND pm.vstatus = 'YES'))))
    `,


    select_agm_recent_activity: `
SELECT
    db.dpbasicid AS id,
    db.docid AS docid,
    pm.projid AS projid,
da.approvedon AS hours_diff
FROM dpbasic db
JOIN dpappdetail da ON da.dpbasicid = db.dpbasicid
JOIN projectmast pm ON db.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND lower(pu.usercreid) = lower(?)
JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
JOIN euser eu ON lower(db.created_by) = lower(eu.username)
WHERE db.transid = 'petty_bill_entry'
AND pm.acccenter = 1704681445524
AND pm.workstatus = 1669617783395
AND db.is_cancelled = 'F'
AND da.vstatus='YES'
AND da.arolename = ?
AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
        OR (
            ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pu.usercreid) = lower(?)
        )
    )
ORDER BY db.dpbasicid DESC

`,


    // SELECT
    //     db.dpbasicid AS id,
    //     db.docid AS docid,
    //     pm.projid AS projid,
    //     CASE
    //         WHEN da.approvedon IS NOT NULL THEN ROUND((julianday('now') - julianday(da.approvedon)) * 24) || ' Hours ago'
    //         ELSE 'Pending'
    //     END AS hours_diff
    // FROM dpbasic db
    // JOIN dpdetail dd ON db.dpbasicid = dd.dpbasicid
    // JOIN dpappdetail da ON da.dpbasicid = db.dpbasicid
    // JOIN projectmast pm ON db.projid = pm.projectmastid
    // LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND lower(pu.usercreid) = lower(?)
    // JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
    // JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
    // JOIN euser eu ON lower(db.created_by) = lower(eu.username)
    // WHERE db.transid = 'petty_bill_entry'
    // AND pm.acccenter = 1704681445524
    // AND pm.workstatus = 1669617783395
    // AND db.is_cancelled = 'F'
    // AND da.vstatus='YES'
    // AND da.arolename = ?
    // AND ( ? IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    //         OR (
    //             ? NOT IN ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
    //             AND lower(pu.usercreid) = lower(?)
    //         )
    //     )
    // ORDER BY db.dpbasicid DESC
    // limit 5
    // `,

    Select_Budget_VendorList: `
    select p.partymastid, p.partyid 
    from partymast p
    where p.BCS_TYPE IN ('SUPPLIER')
    and p.activeyn = 'YES'
    and upper(p.is_cancelled) <> 'T'
`,

    Select_Last_Purchase_Rate: `
    SELECT  pr.projectmastid,pr.projid,pm.partymastid,pm.partyname,im.itemmasterid, im.itemid, gd.rate AS latest_rate, gd.docdate
    FROM
    ( SELECT gd.itemid, gb.projid, gb.partyid,gd.rate, gb.docdate,
            ROW_NUMBER() OVER (PARTITION BY gb.projid, gd.itemid ORDER BY gb.docdate DESC) rn
    FROM grndetail gd
    JOIN grnbasic gb ON gb.grnbasicid = gd.grnbasicid
    WHERE gb.is_cancelled = 'F') gd
    JOIN itemmaster im ON im.itemmasterid = gd.itemid
    JOIN projectmast pr ON pr.projectmastid = gd.projid
    JOIN partymast pm ON pm.partymastid = gd.partyid
    WHERE gd.rn = 1
    AND pr.projid = ?
    AND UPPER(im.itemid) = UPPER(?)
    AND (pm.partyid = ?  OR NOT EXISTS ( SELECT 1 FROM partymast p WHERE p.partyid = ?))
    ORDER BY pr.projid,pm.partyname,im.itemid
`,

    Select_Completed_Item_BOQUNWISE: `
    select lr.lmmrequirementid, tb.boqun,lr.boqunit,lr.lmmcategory as category,p.projid,lr.lmmunit,tb.boqqty,tb.boqqty - bq.balqty as completeqty,bq.balqty
    from lmmrequirement lr
    join projectmast p on p.projectmastid = lr.projid
    join datasheetbasic db on db.projid = p.projectmastid and db.transid = 'field_data_sheet_entry'
    join tenderboqdetail tb on tb.tenderboqdetailid = lr.boqun    and tb.tenderboqdetailid = db.boqun
    join itemmaster im on im.adequacy = lr.lmmcategoryid
    join (select x.projid,x.boqno,sum(x.qty) as balqty
    from(select a.projid,b.tenderboqdetailid as boqno,sum(b.boqqty) as qty
        from tenderboqbasic a
        join tenderboqdetail b on a.tenderboqbasicid = b.tenderboqbasicid
        group by a.projid,b.tenderboqdetailid
    union all
        select a.projid,a.boqun,-sum(a.mqty)
    from boqcore a
    where a.transtype in ('balance_work_done_entry','daily_measurement_sheet_out_turn')
    and a.is_cancelled = 'F'
    group by  a.projid, a.boqun ) x
    group by x.projid,x.boqno) bq  on bq.projid = p.projectmastid
        and bq.boqno = tb.tenderboqdetailid
    where lr.lmmtype = 'MATERIAL'
    and bq.balqty > 0
    and p.projid = ?
    and im.itemid = upper(?)
    order by 
        tb.tenderboqdetailrow
`,

    Select_Budget_Verification_Payment_Status: `
    SELECT  t.mname,t.projid, SUM(t.billamount) AS billamount, SUM(t.paidamount1) AS paidamount1,
    SUM(t.paidamount)  AS advancepaid, SUM(t.balanceamount) AS balanceamount, SUM(t.outstanding) AS outstanding,
    SUM(t.unadjamount) AS unadjamount
    FROM
    (  SELECT  m.mname, p.projid,pr.maindocid,
    CASE  WHEN ob.serial_number IS NULL THEN pr.plustotamount ELSE ob.total_amount END AS billamount,
    CASE WHEN ob.serial_number IS NULL THEN pr.plustotamount - IFNULL(SUM(se.adjamount),0) ELSE ob.total_amount - IFNULL(SUM(se.adjamount),0) END AS paidamount1,
    IFNULL(SUM(se.adjamount),0) AS paidamount,
            (CASE WHEN ob.serial_number IS NULL THEN pr.plustotamount ELSE ob.total_amount END - IFNULL(SUM(se.adjamount),0) ) AS balanceamount,
            IFNULL(SUM(se.adjamount),0) AS outstanding,0 AS unadjamount,0 AS advancepaid
    FROM rpdetailsnew pr
    JOIN rpdetailsnew se ON pr.maindocid = se.maindocid
    AND pr.branchid = se.branchid AND pr.partyname = se.partyname AND pr.projid = se.projid
    JOIN projectmast p  ON p.projectmastid = pr.projid
    JOIN ( SELECT masterid, mname FROM master  UNION ALL  SELECT sledgermasterid, mname FROM sledgermaster) m ON pr.partyname = m.masterid
    JOIN partymast pm ON pm.accountname = m.masterid
    LEFT JOIN olderpbills ob ON pr.maindocid = ob.serial_number
    WHERE pr.is_cancelled = 'F'
    AND se.is_cancelled = 'F'
    AND pr.primaryyn = 'Y'
    AND pr.maindocdate <= ?
    AND se.docdate <= ?
    AND p.projid = ?
    AND m.mname = ?
    GROUP BY  m.mname, p.projid,pr.plustotamount,ob.total_amount,ob.serial_number,pr.maindocid
    UNION ALL
    SELECT  m.mname,  p.projid,pr.maindocid,  0 AS billamount, ABS(SUM(se.adjamount)) AS paidamount1,-SUM(se.adjamount) AS paidamount,0 AS balanceamount,
    -SUM(se.adjamount) AS outstanding,-SUM(se.adjamount) AS unadjamount,pr.minustotamount AS advancepaid
    FROM rpdetailsnew pr
    JOIN rpdetailsnew se  ON pr.docid = se.docid  AND pr.branchid = se.branchid AND pr.partyname = se.partyname
    JOIN projectmast p  ON p.projectmastid = pr.projid
    JOIN ( SELECT masterid, mname FROM master  UNION ALL  SELECT sledgermasterid, mname FROM sledgermaster ) m ON pr.partyname = m.masterid
    JOIN partymast pm ON pm.accountname = m.masterid
    WHERE pr.is_cancelled = 'F'
    AND se.is_cancelled = 'F'
    AND pr.primaryyn = 'Y'
    AND pr.docdate <= ?
    AND se.docdate <= ?
    AND p.projid = ?
    AND m.mname = ?
    AND UPPER(pr.plusorminus) = 'M'
        GROUP BY m.mname,p.projid,pr.minustotamount,pr.maindocid) t
    GROUP BY t.mname,t.projid
    ORDER BY t.projid,t.mname
    `,

    Select_Budget_Frequent_Supplier: `
    SELECT *
    FROM (SELECT p.branchid,im.itemid, pm.partymastid,pm.partyid, pm.partyname,
    COUNT(*) AS frequency,SUM(gd.qty) AS total_grn_qty,ROW_NUMBER() OVER ( PARTITION BY  p.branchid,im.itemid ORDER BY COUNT(*) DESC ) rn
    FROM grndetail gd
    JOIN grnbasic gb ON gb.grnbasicid = gd.grnbasicid AND gb.is_cancelled = 'F'
    JOIN projectmast p  ON p.projectmastid = gb.projid
    JOIN itemmaster im ON im.itemmasterid = gd.itemid
    JOIN partymast pm ON pm.partymastid = gb.partyid
    WHERE p.branchid = ?
    AND UPPER(im.itemid) = UPPER(?)
    GROUP BY im.itemid,pm.partymastid, pm.partyid, pm.partyname,p.branchid
    )
    WHERE rn = 1
    `,

    Select_Budget_Completed_Boq: `
    select pm.projid, a.boqun, round(a.boqqty,3) as tqty, ifnull(d.outturnwdqty,0) as outturnwdqty,
    case when ((ifnull(a.boqqty,0) - ifnull(b.billedqty,0)) - ((ifnull(d.mqty,0) + ifnull(b.correctionqty,0)) - ifnull(b.billedqty,0))) > 0
    then (ifnull(a.boqqty,0) - ifnull(b.billedqty,0)) - ((ifnull(d.mqty,0) + ifnull(b.correctionqty,0)) - ifnull(b.billedqty,0)) else 0 end as balanceqty,
    case when ( (ifnull(a.boqqty,0) - ifnull(b.billedqty,0)) - ((ifnull(d.mqty,0) + ifnull(b.correctionqty,0)) - ifnull(b.billedqty,0)) ) > 0 then 'Pending' else 'Completed' end as status
    from projectmast pm
    join tenderboqbasic tb on pm.projectmastid = tb.projid
    join (select tb.projid, td.boqun, td.boqqty,td.tenderboqdetailid
        from tenderboqdetail td
        join tenderboqbasic tb on td.tenderboqbasicid = tb.tenderboqbasicid
        where tb.is_cancelled = 'F') a on pm.projectmastid = a.projid
    left join (select ps.projid, ps.boqun,sum(ifnull(ps.billqty,0)) as billedqty,sum(ifnull(ps.correctionqty,0)) as correctionqty
        from projstatuscore ps
        where ps.is_cancelled = 'F'
        group by ps.projid, ps.boqun) b  on a.tenderboqdetailid = b.boqun
        and pm.projectmastid = b.projid
    left join ( select projid, boqun,
            sum( case when transtype = 'daily_measurement_sheet_out_turn' then ifnull(mqty,0) else 0 end ) as outturnwdqty,sum(ifnull(mqty,0)) as mqty
        from boqcore where is_cancelled = 'F' group by projid, boqun) d on a.tenderboqdetailid = d.boqun
        and pm.projectmastid = d.projid
    where pm.projid = ?
    order by a.tenderboqdetailid, a.boqun
    `,

    Select_Budget_Quality_Of_Supplier: `
    select sum(qty) qty,sum(ordqty) ordqty,sum(rejqty) rejqty,sum(rejcount) rejcount,itemid,partyid from(
    select sum(gd.qty) qty,sum(ordqty) ordqty,im.itemid ,rejqty,case when rejqty>0 then 1 else 0 end rejcount,pm.partyid 
    from grnbasic g
    join grndetail gd on g.grnbasicid=gd.grnbasicid  
    join partymast pm on g.partyid=pm.partymastid
    join projectmast p on g.projid=p.projectmastid
    join itemmaster im on gd.itemid=im.itemmasterid
    join prjuserdetail pd on p.projectmastid=pd.projectmastid and lower(pd.usercreid) = lower(?)
    where p.acccenter=1704681445524
    and p.workstatus=1669617783395
    and g.is_cancelled='F'
    and pm.partyid=?
    and ( ? in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                            or (
                                ? not in ('GMT ROLE', 'MANAGEMENT ROLE', 'MD ROLE', 'TESTING ROLE','DEVELOPMENT ROLE')
                                and lower(pd.usercreid) = lower(?)
                            )
                        )
    and rejqty>0                
    group by im.itemid,refdno,rejqty,pm.partyid
    )
    group by itemid,partyid
`,

    Select_Missing_Bills_List: `
        SELECT db.dpbasicid, db.docid, db.docdate, pm.projid, db.netamt AS amount, bs.subcategory, GROUP_CONCAT(dd.eitemid, ',') AS eitemids, GROUP_CONCAT(dd.itemremark, ',') AS itemremarks, eu.firstname AS accountant, db.created_on AS submittedon, bc.bcategory, dp.remarks, CAST(julianday('now') - julianday(db.docdate) AS INTEGER) || ' Days Overdue' AS duedays
        FROM dpbasic db
        JOIN dpdetail dd ON db.dpbasicid = dd.dpbasicid
        JOIN projectmast pm ON db.projid = pm.projectmastid
        LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND lower(pu.usercreid) = lower(?)
        JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
        JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
        LEFT JOIN (SELECT b.remarks, b.dpbasicid
        FROM dpappdetail b
        JOIN (SELECT MAX(appsequence) AS appsequence, dpbasicid
            FROM dpappdetail
            WHERE vstatus='YES'
            GROUP BY dpbasicid
        ) a
        ON a.appsequence=b.appsequence
        AND a.dpbasicid=b.dpbasicid
        ) dp 
        ON dp.dpbasicid=db.dpbasicid
        JOIN euser eu ON lower(db.created_by)=lower(eu.username)
        WHERE db.transid='petty_bill_entry'
        AND pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        AND db.is_cancelled='F'
        AND db.docupload IS NULL
        AND (
           ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
        OR (
            ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            AND lower(pu.usercreid)=lower(?)
        )
        )
        GROUP BY db.dpbasicid, db.docid, db.docdate, pm.projid, db.netamt, bs.subcategory, eu.firstname, db.created_on, bc.bcategory, dp.remarks ORDER BY db.dpbasicid DESC
    `,

    Select_Missing_Bills_List_Count: `
        SELECT SUM(total) total,sum(amount) amount 
        FROM(
        SELECT 
        count(db.dpbasicid) total,
        (ifnull(db.netamt,0)) AS amount
        FROM dpbasic db
        JOIN dpdetail dd ON db.dpbasicid = dd.dpbasicid
        JOIN projectmast pm ON db.projid = pm.projectmastid
        LEFT JOIN prjuserdetail pu ON pu.projectmastid = pm.projectmastid AND lower(pu.usercreid) = lower(?)
        JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
        JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
        LEFT JOIN (
            SELECT b.remarks, b.dpbasicid
            FROM dpappdetail b
            JOIN (
                SELECT MAX(appsequence) AS appsequence, dpbasicid
                FROM dpappdetail
                WHERE vstatus='YES'
                GROUP BY dpbasicid
            ) a
            ON a.appsequence=b.appsequence
            AND a.dpbasicid=b.dpbasicid
        ) dp 
        ON dp.dpbasicid=db.dpbasicid
        JOIN euser eu ON lower(db.created_by)=lower(eu.username)
        WHERE db.transid='petty_bill_entry'
        AND pm.acccenter=1704681445524
        AND pm.workstatus=1669617783395
        AND db.is_cancelled='F'
        AND db.docupload IS NULL
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid)=lower(?)
            )
        )
        GROUP BY db.dpbasicid, db.docid, db.docdate, pm.projid, db.netamt, bs.subcategory, eu.firstname, db.created_on, bc.bcategory, dp.remarks ORDER BY db.dpbasicid DESC)
    `,

    Select_OverviewList_Today: `
        SELECT bc.bcategory,
        SUM(db.netamt) AS sub_amount,
        MAX(db.docdate) expdate
        FROM dpbasic db
        JOIN projectmast pm ON db.projid = pm.projectmastid
        JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
        JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
        LEFT JOIN prjuserdetail pu
            ON pu.projectmastid = pm.projectmastid
            AND LOWER(pu.usercreid) = LOWER(?)
        WHERE db.transid = 'petty_bill_entry'
        AND pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND db.is_cancelled = 'F'
        AND date(db.docdate) = date('now')
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid)=lower(?)
            )
        )
        GROUP BY bc.bcategory
        ORDER BY sub_amount DESC
    `,

    Select_OverviewList_Week: `
        SELECT bc.bcategory,
        SUM(db.netamt) AS sub_amount,
        MAX(db.docdate) expdate
        FROM dpbasic db
        JOIN projectmast pm ON db.projid = pm.projectmastid
        JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
        JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
        LEFT JOIN prjuserdetail pu
            ON pu.projectmastid = pm.projectmastid
            AND LOWER(pu.usercreid) = LOWER(?)
        WHERE db.transid = 'petty_bill_entry'
        AND pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND db.is_cancelled = 'F'
        AND date(db.docdate) >= date('now','-' || (strftime('%w','now')-1) || ' days')
        AND date(db.docdate) < date('now','-' || (strftime('%w','now')-1) || ' days','+7 days')
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid)=lower(?)
            )
        )
        GROUP BY bc.bcategory
        ORDER BY sub_amount DESC
    `,

    Select_OverviewList_Month: `
        SELECT bc.bcategory,
        SUM(db.netamt) AS sub_amount,
        MAX(db.docdate) expdate
        FROM dpbasic db
        JOIN projectmast pm ON db.projid = pm.projectmastid
        JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
        JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
        LEFT JOIN prjuserdetail pu
            ON pu.projectmastid = pm.projectmastid
            AND LOWER(pu.usercreid) = LOWER(?)
        WHERE db.transid = 'petty_bill_entry'
        AND pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND db.is_cancelled = 'F'
        AND date(db.docdate) >= date('now','start of month')
        AND date(db.docdate) < date('now','start of month','+1 month')
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid)=lower(?)
            )
        )
        GROUP BY bc.bcategory
        ORDER BY sub_amount DESC
    `,

    Select_OverviewList_LastMonth: `
        SELECT bc.bcategory,
        SUM(db.netamt) AS sub_amount,
        MAX(db.docdate) expdate
        FROM dpbasic db
        JOIN projectmast pm ON db.projid = pm.projectmastid
        JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
        JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
        LEFT JOIN prjuserdetail pu
            ON pu.projectmastid = pm.projectmastid
            AND LOWER(pu.usercreid) = LOWER(?)
        WHERE db.transid = 'petty_bill_entry'
        AND pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND db.is_cancelled = 'F'
        AND date(db.docdate) >= date('now','start of month','-1 month')
        AND date(db.docdate) < date('now','start of month')
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid)=lower(?)
            )
        )
        GROUP BY bc.bcategory
        ORDER BY sub_amount DESC
    `,

    Select_OverviewList_Quarter: `
        SELECT bc.bcategory,
        SUM(db.netamt) AS sub_amount,
        MAX(db.docdate) expdate
        FROM dpbasic db
        JOIN projectmast pm ON db.projid = pm.projectmastid
        JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
        JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
        LEFT JOIN prjuserdetail pu
            ON pu.projectmastid = pm.projectmastid
            AND LOWER(pu.usercreid) = LOWER(?)
        WHERE db.transid = 'petty_bill_entry'
        AND pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND db.is_cancelled = 'F'
        AND date(db.docdate) >= date(
                strftime('%Y','now') || '-' ||
                printf('%02d',
                    ((cast(strftime('%m','now') as integer)-1)/3)*3 + 1
                ) || '-01'
            )
        AND date(db.docdate) < date(
                strftime('%Y','now') || '-' ||
                printf('%02d',
                    ((cast(strftime('%m','now') as integer)-1)/3)*3 + 4
                ) || '-01'
            )
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid)=lower(?)
            )
        )
        GROUP BY bc.bcategory
        ORDER BY sub_amount DESC
    `,

    Select_OverviewList_Year: `
        SELECT bc.bcategory,
        SUM(db.netamt) AS sub_amount,
        MAX(db.docdate) expdate
        FROM dpbasic db
        JOIN projectmast pm ON db.projid = pm.projectmastid
        JOIN budgetsubcat bs ON db.expcat = bs.budgetsubcatid
        JOIN budgetcat bc ON db.budgetcat = bc.budgetcatid
        LEFT JOIN prjuserdetail pu
            ON pu.projectmastid = pm.projectmastid
            AND LOWER(pu.usercreid) = LOWER(?)
        WHERE db.transid = 'petty_bill_entry'
        AND pm.acccenter = 1704681445524
        AND pm.workstatus = 1669617783395
        AND db.is_cancelled = 'F'
        AND strftime('%Y',db.docdate) = strftime('%Y','now')
        AND (
            ? IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
            OR (
                ? NOT IN ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
                AND lower(pu.usercreid)=lower(?)
            )
        )
        GROUP BY bc.bcategory
        ORDER BY sub_amount DESC
    `,

    Select_Gst_Amount: `
        SELECT itemmasterid, amount
        FROM (
            SELECT
                itemmasterid,
                tsgstper,
                tcgstper,
                tigstper,
                tcessper,
                thsncode,
                ROW_NUMBER() OVER (
                    PARTITION BY itemmasterid
                    ORDER BY effectfrom DESC
                ) AS rw,
                (? * ?) * (IFNULL(tigstper, 0) / 100.0) AS amount
            FROM taxperdetail
            WHERE date (effectfrom) <= ?
        )
        WHERE rw = 1
        AND itemmasterid IN (?)

    `,

    force_sync_expensesubmission_post: `
    SELECT EXPENSESUBMISSIONID, TRANSID, PROJID, BRANCHID, DOCDATE, OGSTNOM, PARTYID, PSUPPLIERNAME, REFDT, REFNO, BUDGETCAT, EXPCAT, 
    GROSS, NET, NETAMT, CREATED_BY, CREATED_ON, PARTYCAT, TYPESOFPAY, LATITUDE, LONGITUDE, 
    BUDGETREQS, SYNCSTATUS, LASTSYNCED FROM EXPENSESUBMISSION_POST WHERE syncstatus=0
    ORDER BY CREATED_ON DESC
    `,

    force_sync_expensesubmission_details_post: `
    SELECT EXPENSESUBMISSIONDETAILSID, EXPENSESUBMISSIONID, ITEMID, EITEMID, ITEMREMARK, UNIT, QTY, RATE, AMOUNT, TOTALAMOUNT, 
    SYNCSTATUS, LASTSYNCED 
    FROM EXPENSESUBMISSION_DETAILS_POST 
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
    `,

    force_sync_expensesubmission_documents_post: `
    SELECT EXPENSESUBMISSIONDOCUMENTSID, EXPENSESUBMISSIONID, DOCUPLOAD, DOCUPLOADFILENAME, SYNCSTATUS, LASTSYNCED  
    FROM EXPENSESUBMISSION_DOCUMENTS_POST 
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
    `,

    force_sync_unplanexpbasic_post: `
    SELECT UNPLANEXPBASICID, PROJID, BRANCHID, REQUESTBY, EXPDATE, CREATED_BY, CREATED_ON, USERID, EXPCATEGORY, TOTREQAMT, LATITUDE, LONGITUDE, SYNCSTATUS, LASTSYNCED 
    FROM UNPLANEXPBASIC_POST 
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
    `,

    force_sync_unplanexpbasic_details_post: `
    SELECT UNPLANEXPBASICDETAILSID, UNPLANEXPBASICID, EXPCATEGORY, EXPSUBCAT, EXPPURPOSE, CASH, HAPCARD, REQRTGS, REQAMOUNT, APPCASH, APPCARD, APPRTGS, APPAMT, REMARKS, OBJECTID1, FILENAME1, SYNCSTATUS, LASTSYNCED 
    FROM UNPLANEXPBASIC_DETAILS_POST 
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
    `,

    force_sync_quotdocdetail_post: `
    SELECT QUOTDOCDETAILID, UNPLANEXPBASICID, ATTACHFILENAME, ATTACH, QUOTNO, VENDOR, AMOUNT, DOCREMARKS, SYNCSTATUS, LASTSYNCED 
    FROM QUOTDOCDETAIL_POST 
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
    `,

    force_sync_quotdocdetail_approval_post: `
    SELECT QUOTDOCDETAILAPPROVALID, QUOTDOCDETAILID, UNPLANEXPBASICID, QUOTAPPSTATUS, QUOTAPPROVEDON, QUOTAPPROVEDBY, SYNCSTATUS, LASTSYNCED
    FROM QUOTDOCDETAIL_APPROVAL_POST
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
    `,

    force_sync_unplanexpbasic_approval_post: `
    SELECT UNPLANEXPBASICAPPROVALID, UNPLANEXPBASICID, USERID, ROLENAME, APPROVEDON, APPROVEDBY, VSTATUS, REMARKS, APPAMT, APPSEQUENCE, FIRSTNAME, SYNCSTATUS, LASTSYNCED 
    FROM UNPLANEXPBASIC_APPROVAL_POST 
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
    `,

    force_sync_expensesubmission_approval_post: `
    SELECT EXPENSESUBMISSIONAPPROVALID, DPBASICID, VSTATUS, USERID, ROLENAME, APPROVEDON, FIRSTNAME, APPROVEDBY, REMARKS, APPAMT, APPSEQUENCE, SYNCSTATUS, LASTSYNCED 
    FROM EXPENSESUBMISSION_APPROVAL_POST 
    WHERE syncstatus=0
    ORDER BY LASTSYNCED DESC
    `,

    select_site_expense_lifeline_register_list: `
    SELECT
    db.dpbasicid,
    db.docid,
    db.docdate,
    pm.projid,
    db.netamt amount,
    bs.subcategory,
   GROUP_CONCAT(dd.eitemid, ',') AS eitemids,
        GROUP_CONCAT(dd.itemremark, ',') AS itemremarks,
    eu.firstname accountant,
    db.created_on submittedon,
    bc.bcategory,
    db.typesofpay,case when pm1.partyid is not null then  pm1.partyid else db.psuppliername end partyid,
   (SELECT GROUP_CONCAT(dp1.arolename || '|' || (case when dp1.vstatus='YES' then 'APPROVED' when dp1.vstatus='NO' then 'PENDING' else 'REJECTED' end), ';') 
         FROM dpappdetail dp1 WHERE dp1.dpbasicid = db.dpbasicid  ORDER BY dp1.appsequence) as workflow_str,db.approvalstatus
FROM dpbasic db
JOIN dpdetail dd
    ON db.dpbasicid = dd.dpbasicid
JOIN projectmast pm
    ON db.projid = pm.projectmastid
LEFT JOIN prjuserdetail pu
    ON pu.projectmastid = pm.projectmastid
   AND LOWER(pu.usercreid) = LOWER(?)
JOIN budgetsubcat bs
    ON db.expcat = bs.budgetsubcatid
JOIN budgetcat bc
    ON db.budgetcat = bc.budgetcatid
JOIN euser eu
    ON LOWER(db.created_by) = LOWER(eu.username)
left JOIN partymast pm1 on pm1.partymastid=db.partyid    
WHERE db.transid = 'petty_bill_entry'
  AND pm.acccenter = 1704681445524
  AND pm.workstatus = 1669617783395
  AND db.is_cancelled = 'F'
  AND (pm.projid = ? OR ? = 'ALL PROJECTS')
  AND (
        ? IN (
            'GMT ROLE',
            'MANAGEMENT ROLE',
            'MD ROLE',
            'TESTING ROLE',
            'DEVELOPMENT ROLE'
        )
        OR (
            ? NOT IN (
                'GMT ROLE',
                'MANAGEMENT ROLE',
                'MD ROLE',
                'TESTING ROLE',
                'DEVELOPMENT ROLE'
            )
            AND LOWER(pu.usercreid) = LOWER(?)
        )
      )
GROUP BY
    db.dpbasicid,
    db.docid,
    db.docdate,
    pm.projid,
    db.netamt,
    bs.subcategory,
    eu.firstname,
    db.created_on,
    bc.bcategory,
    db.typesofpay,
    pm1.partyid,
    db.suppliername,
    db.partycat,
    db.psuppliername,
    db.approvalstatus;
    `,

    select_site_expense_budget_lifeline_register_list: `
select  b.unplanexpbasicid, b.totreqamt, pm.projid,GROUP_CONCAT(bc.bcategory, ', ') AS bcategory,
    GROUP_CONCAT(a.exppurpose, ', ') AS exppurpose,
    sum(a.reqamount) reqamt, eu.firstname, b.docid,b.created_on,b.appstatus,
     (
        SELECT GROUP_CONCAT(
                   dp1.arolename || '-' ||
                   CASE
                       WHEN dp1.vstatus = 'YES' THEN 'APPROVED'
                       WHEN dp1.vstatus = 'NO' THEN 'PENDING'
                       ELSE 'REJECTED'
                   END,
                   ','
               )
        FROM unexpappdetail dp1
        WHERE dp1.unplanexpbasicid = b.unplanexpbasicid
        ORDER BY dp1.appsequence
    ) AS workflow_str
    from unplanexpdetail a
    join unplanexpbasic b on a.unplanexpbasicid = b.unplanexpbasicid
    join projectmast pm on b.projid = pm.projectmastid
    left join prjuserdetail pu on pu.projectmastid = pm.projectmastid  and lower(pu.usercreid) = lower(?)
    join budgetsubcat bs  on a.expsubcat = bs.budgetsubcatid
    join budgetcat bc  on a.expcategory = bc.budgetcatid
    join euser eu on lower(b.created_by) = lower(eu.username)
    where b.is_cancelled = 'F'
    and pm.acccenter=1704681445524
    and pm.workstatus=1669617783395
   and (pm.projid = ? OR ? = 'ALL PROJECTS')
    and ( ? in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE')
    or ( ? not in ('GMT ROLE','MANAGEMENT ROLE','MD ROLE','TESTING ROLE','DEVELOPMENT ROLE') and lower(pu.usercreid) = lower(?) ) )          
    group by  b.unplanexpbasicid, b.totreqamt, pm.projid, b.created_on, eu.firstname, b.docid,b.appstatus`,


    select_site_expense_budget_view_doc_api: `
select vendor,attachfilename,objectid from quotdocdetail  where unplanexpbasicid=?
    `,
    select_site_expense_view_doc_api: `
       select docdesc,objectid from documentdetail where dpbasicid=?
    `,


} as const;

