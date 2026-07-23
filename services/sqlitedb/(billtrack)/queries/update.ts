export const updateQueries = {
  update_projecttype: `
    UPDATE PROJECTTYPE
    SET PROJECTSTYPE = ?
    WHERE PROJECTTYPEID = ?
  `,

  update_projectmast: `
    UPDATE PROJECTMAST
    SET PROJID = ?, PROJECTTYPE = ?
    WHERE PROJECTMASTID = ?
  `,

  update_projbillmast: `
    UPDATE PROJBILLMAST
    SET BILLNO = ?, PROJBILLID = ?
    WHERE PROJBILLMASTID = ?
  `,

  update_taskflowcore_status: `
    UPDATE TASKFLOWCORE
    SET TASKSTATUS = ?, LASTACTIONON = ?
    WHERE TASKFLOWCOREID = ?
  `,

  update_tfubasic: `
    UPDATE TFUBASIC
    SET TASKSTATUS = ?, TASKCOMMENT = ?
    WHERE TFUBASICID = ?
  `,

  update_tallbasic: `
    UPDATE TALLBASIC
    SET BILLNO = ?, PRIORITYP = ?
    WHERE TALLBASICID = ?
  `,

  update_talltodetail_status: `
    UPDATE TALLTODETAIL
    SET STATUS = ?
    WHERE TALLTODETAILID = ?
  `,

  update_billtargetcore_followup: `
    UPDATE BILLTARGETCORE
    SET RECEIVEYN = ?, PLANREALISEDATE = ?
    WHERE BILLTARGETCOREID = ?
  `,

  update_tfubasic_post_syncstatus: `
    UPDATE TFUBASIC_POST
    SET syncstatus = 1, lastsynced = CURRENT_TIMESTAMP
    WHERE TFUBASICID = ?
  `,

  update_tallbasic_post_syncstatus: `
    UPDATE TALLBASIC_POST
    SET syncstatus = 1, lastsynced = CURRENT_TIMESTAMP
    WHERE TALLBASICID = ?
  `,

  update_talltodetail_post_syncstatus: `
    UPDATE TALLTODETAIL_POST
    SET syncstatus = 1, lastsynced = CURRENT_TIMESTAMP
    WHERE TALLTODETAILID = ?
  `,

  update_escalatemd_post_syncstatus: `
    UPDATE ESCALATEMD_POST
    SET syncstatus = 1, lastsynced = CURRENT_TIMESTAMP
    WHERE ESCALATEMDID = ?
  `,

  update_adhtcbasic_post_syncstatus: `
    UPDATE ADHTCBASIC_POST
    SET syncstatus = 1, lastsynced = CURRENT_TIMESTAMP
    WHERE ADHTCBASICID = ?
  `,

  /* ---------- SITE TO SITE TRANSFER ---------- */

  /* Mark a request as issued once Inter Project Issues saves against it. */
  update_ist_request_issueflag: `
    UPDATE IBREQBASIC
    SET ISSUEFLAG = '1', MODIFIED_BY = ?, MODIFIED_ON = ?, SYNCSTATUS = 0
    WHERE IBREQBASICID = ?
  `,

  /* Mark an issue as received once Inter Project Receipt (GRN) saves against it. */
  update_ist_issue_receiptflag: `
    UPDATE IBISSUEBASIC
    SET RECEIPTFLAG = '1', MODIFIED_BY = ?, MODIFIED_ON = ?, SYNCSTATUS = 0
    WHERE IBISSUEBASICID = ?
  `,
} as const;
