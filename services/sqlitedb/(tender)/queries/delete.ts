export const deleteQueries = {
  delete_projecttype: `
    DELETE FROM PROJECTTYPE
    WHERE PROJECTTYPEID = ?
  `,

  delete_projectmast: `
    DELETE FROM PROJECTMAST
    WHERE PROJECTMASTID = ?
  `,

  delete_projbillmast: `
    DELETE FROM PROJBILLMAST
    WHERE PROJBILLMASTID = ?
  `,

  delete_taskflowcore: `
    DELETE FROM TASKFLOWCORE
    WHERE TASKFLOWCOREID = ?
  `,

  delete_tfubasic: `
    DELETE FROM TFUBASIC
    WHERE TFUBASICID = ?
  `,

  delete_tallbasic: `
    DELETE FROM TALLBASIC
    WHERE TALLBASICID = ?
  `,

  delete_talltodetail: `
    DELETE FROM TALLTODETAIL
    WHERE TALLTODETAILID = ?
  `,

  delete_billtargetcore: `
    DELETE FROM BILLTARGETCORE
    WHERE BILLTARGETCOREID = ?
  `,

  delete_tfubasic_post: `
    DELETE FROM TFUBASIC_POST
    WHERE TFUBASICID = ?
  `,

  delete_tallbasic_post: `
    DELETE FROM TALLBASIC_POST
    WHERE TALLBASICID = ?
  `,

  delete_talltodetail_post: `
    DELETE FROM TALLTODETAIL_POST
    WHERE TALLTODETAILID = ?
  `,

  delete_escalatemd_post: `
    DELETE FROM ESCALATEMD_POST
    WHERE ESCALATEMDID = ?
  `,

  delete_adhtcbasic_post: `
    DELETE FROM ADHTCBASIC_POST
    WHERE ADHTCBASICID = ?
  `,

  delete_tender_department: `
    DELETE FROM TENDER_DEPARTMENT
    WHERE TENDER_DEPARTMENTID = ?
  `,

  delete_tender_department_document: `
    DELETE FROM TENDER_DEPARTMENT_DOCUMENT
    WHERE TENDER_DEPARTMENTID = ?
  `,

  delete_tender_internet: `
    DELETE FROM TENDER_INTERNET
    WHERE TENDER_INTERNETID = ?
  `,

  delete_tender_internet_document: `
    DELETE FROM TENDER_INTERNET_DOCUMENT
    WHERE TENDER_INTERNETID = ?
  `,

  delete_tender_newspaper: `
    DELETE FROM TENDER_NEWSPAPER
    WHERE TENDER_NEWSPAPERID = ?
  `,

  delete_tender_newspaper_document: `
    DELETE FROM TENDER_NEWSPAPER_DOCUMENT
    WHERE TENDER_NEWSPAPERID = ?
  `,
  
  delete_tender_portal: `
    DELETE FROM TENDER_PORTAL
    WHERE TENDER_PORTALID = ?
  `,
  delete_tender_portal_document: `
    DELETE FROM TENDER_PORTAL_DOCUMENT
    WHERE TENDER_PORTALID = ?
  `,

  delete_tender_approval: `
    DELETE FROM TENDER_APPROVAL
    WHERE TENDER_APPROVALID = ?
  `,

} as const;