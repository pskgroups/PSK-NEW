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

    delete_expensesubmission_post: `
      DELETE FROM EXPENSESUBMISSION_POST
      WHERE EXPENSESUBMISSIONID = ?
    `,

    delete_expensesubmission_details_post: `
      DELETE FROM EXPENSESUBMISSION_DETAILS_POST
      WHERE EXPENSESUBMISSIONID = ?
    `,

    delete_expensesubmission_documents_post: `
      DELETE FROM EXPENSESUBMISSION_DOCUMENTS_POST
      WHERE EXPENSESUBMISSIONID = ?
    `,

    delete_unplanexpbasic_post: `
      DELETE FROM UNPLANEXPBASIC_POST
      WHERE UNPLANEXPBASICID = ?
    `,

    delete_unplanexpbasic_details_post: `
      DELETE FROM UNPLANEXPBASIC_DETAILS_POST
      WHERE UNPLANEXPBASICID = ?
    `,

    delete_quotdocdetail_post: `
      DELETE FROM QUOTDOCDETAIL_POST
      WHERE QUOTDOCDETAILID = ?
    `,

    delete_unplanexpbasic_approval_post: `
      DELETE FROM UNPLANEXPBASIC_APPROVAL_POST
      WHERE UNPLANEXPBASICAPPROVALID = ?
    `,

    delete_quotdocdetail_approval_post: `
      DELETE FROM QUOTDOCDETAIL_APPROVAL_POST
      WHERE QUOTDOCDETAILID = ?
    `,

    delete_expensesubmission_approval_post: `
      DELETE FROM EXPENSESUBMISSION_APPROVAL_POST
      WHERE EXPENSESUBMISSIONAPPROVALID = ?
    `,
    
  } as const;