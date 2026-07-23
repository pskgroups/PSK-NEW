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
    WHERE TFUBASIC_POSTID = ?
  `,

  delete_tallbasic_post: `
    DELETE FROM TALLBASIC_POST
    WHERE TALLBASIC_POSTID = ?
  `,

  delete_talltodetail_post: `
    DELETE FROM TALLTODETAIL_POST
    WHERE TALLTODETAIL_POSTID = ?
  `,

  delete_escalatemd_post: `
    DELETE FROM ESCALATEMD_POST
    WHERE ESCALATEMD_POSTID = ?
  `,

  delete_adhtcbasic_post: `
    DELETE FROM ADHTCBASIC_POST
    WHERE ADHTCBASIC_POSTID = ?
  `,
  delete_qcEntry_post: `
  DELETE FROM QCENTRY_POST
  WHERE grndetailid = ?
  `,
  delete_qcEntryDetails_post: `
  DELETE FROM QCENTRY_DETAILS_POST
  WHERE grndetailid = ?
  `,
  delete_qcEntryDocuments_post: `
  DELETE FROM QCENTRY_DOCUMENTS_POST
  WHERE grndetailid = ?
  `,
  delete_DirectPurchase_Approve_Post: `
  DELETE FROM DIRECTPURCHASE_APPROVE_POST
  WHERE DIRECTPURCHASE_APPROVE_POSTID = ?
  `,
  delete_GRNApprovalDetail: `
  DELETE FROM GRNAPPROVALDETAIL
  WHERE GRNAPPROVALDETAILID = ?
  `,
  delete_GRNApprovalDetail_documents: `
  DELETE FROM GRNAPPROVALDETAIL_DOCUMENTS
  WHERE grnapprovaldetailid = ?
  `,

  delete_directpurchase_post: `
  DELETE FROM DIRECTPURCHASE_POST
  WHERE DIRECTPURCHASE_POSTID = ?
  `,

  delete_directpurchase_details_post: `
  DELETE FROM DIRECTPURCHASE_DETAILS_POST
  WHERE localtransid = ?
  `,

  delete_directpurchase_documents_post: `
  DELETE FROM DIRECTPURCHASE_DOCUMENTS_POST
  WHERE localtransid = ?
  `,

  delete_stockissuerequest_post: `
  DELETE FROM STOCKISSUEREQUEST_POST
  WHERE STOCKISSUEREQUEST_POSTID = ?
  `,

  delete_stockissuerequest_details_post: `
  DELETE FROM STOCKISSUEREQUEST_DETAILS_POST
  WHERE localtransid = ?
  `,
  delete_hindrance_task_post: `
  DELETE FROM HINDRANCE_TASK_CREATE_POST
  WHERE HINDRANCE_TASK_CREATE_POSTID = ?
  `,
  delete_hindrance_task_document_post: `
  DELETE FROM HINDRANCE_TASK_CREATE_DOCUMENT_POST
  WHERE localtransid = ?
  `,
  delete_hindrance_task_update_post: `
  DELETE FROM HINDRANCE_TASK_UPDATE_POST
  WHERE HINDRANCE_TASK_UPDATE_POSTID = ?
  `,

  delete_grn_post: `
  DELETE FROM GRN_POST
  WHERE GRNBASICID = ?
  `,

  delete_grn_details_post: `
  DELETE FROM GRN_DETAILS_POST
  WHERE GRNBASICID = ?
  `,

  delete_grn_mesmdt_post: `
  DELETE FROM GRN_MESMDT_POST
  WHERE GRNBASICID = ?
  `,

  delete_grn_mesmqc_post: `
  DELETE FROM GRN_MESMQC_POST
  WHERE GRNBASICID = ?
  `,

  delete_grn_unloaddets_post: `
  DELETE FROM GRN_UNLOADDETS_POST
  WHERE GRNBASICID = ?
  `,

  delete_grn_documents_post: `
  DELETE FROM GRN_DOCUMENTS_POST
  WHERE GRNBASICID = ?
  `,
} as const;