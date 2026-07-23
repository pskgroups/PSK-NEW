import { deleteByKey, deleteSiteExpenseByKey, deleteTenderByKey, initDB, selectByKey, selectSiteExpenseByKey, selectTenderByKey } from "./sqlitedb/db";
import { adhocTaskAPI, BudgetQuotationApprovalAPI, DirectPurchaseApproveAPI, DirectPurchaseNewEntryAPI, docuploadAPI, escalationAPI, followupAPI, GRNApproveAPI, grnCreationAPI, hindranceTaskAPI, inventoryQCNewEntryAPI, PoFollowUpDetailApi, SiteExpenseAPI, SiteExpenseBudgetRequestAPI, StockIssueRequestAPI, tenderNoticeAPI, updateHindranceTaskAPI, updateUpseExpBasicAPI, updateUpseExpDetAPI, updateUpseRequestAPI, tenderNoticeApprovalAPI } from '@/services/api/postAPI';
import { LoginUser } from "@/types";
import { getUser } from "@/utils/storage";
import { markHeldGrnSynced } from "./sqlitedb/grnHold";

export type ForceSyncOptions = {
  onStatus?: (status: string) => void;
};

let forceSyncInFlight = false;

/** Sync pending offline POST records to the server. Safe to call from effects or event handlers. */
export async function runForceSync(options?: ForceSyncOptions): Promise<void> {
  const setSyncStatus = (msg: string) => options?.onStatus?.(msg);

  if (forceSyncInFlight) return;

  forceSyncInFlight = true;
  setSyncStatus('Starting sync...');

  const user: LoginUser | null = await getUser();

  try {
    await initDB();

    // Get all pending records
    const tfubasicRecords = selectByKey('force_sync_tfubasic_post', []) as any[];
    const tallbasicRecords = selectByKey('force_sync_tallbasic_post', []) as any[];
    const escalatemdRecords = selectByKey('force_sync_escalatemd_post', []) as any[];
    const adhtcbasicRecords = selectByKey('force_sync_adhtcbasic_post', []) as any[];
    const expensesubmissionRecords = selectSiteExpenseByKey('force_sync_expensesubmission_post', []) as any[];
    const expensesubmissionDetailsRecords = selectSiteExpenseByKey('force_sync_expensesubmission_details_post', []) as any[];
    const expensesubmissionDocumentsRecords = selectSiteExpenseByKey('force_sync_expensesubmission_documents_post', []) as any[];
    const unplanexpbasicRecords = selectSiteExpenseByKey('force_sync_unplanexpbasic_post', []) as any[];
    const unplanexpbasicDetailsRecords = selectSiteExpenseByKey('force_sync_unplanexpbasic_details_post', []) as any[];
    const quotdocdetailRecords = selectSiteExpenseByKey('force_sync_quotdocdetail_post', []) as any[];
    const unplanexpbasicApprovalRecords = selectSiteExpenseByKey('force_sync_unplanexpbasic_approval_post', []) as any[];
    const quotdocdetailApprovalRecords = selectSiteExpenseByKey('force_sync_quotdocdetail_approval_post', []) as any[];
    const expensesubmissionApprovalRecords = selectSiteExpenseByKey('force_sync_expensesubmission_approval_post', []) as any[];

    const qcEntryRecords = selectByKey('force_sync_qcEntry_post', []) as any[];
    const directPurchaseApproveRecords = selectByKey('force_sync_directPurchaseApprove_post', []) as any[];
    const grnApprovalDetailRecords = selectByKey('force_sync_grnApprovalDetail_post', []) as any[];

    const directPurchaseRecords = selectByKey('force_sync_directpurchase_post', []) as any[];
    const directPurchaseDetailsRecords = selectByKey('force_sync_directpurchase_details_post', []) as any[];
    const directPurchaseDocumentsRecords = selectByKey('force_sync_directpurchase_documents_post', []) as any[];

    const stockIssueRequestRecords = selectByKey('force_sync_stockissuerequest_post', []) as any[];
    const stockIssueRequestDetailsRecords = selectByKey('force_sync_stockissuerequest_details_post', []) as any[];

    const grnRecords = selectByKey('force_sync_grn_post', []) as any[];
    const grnDetailsRecords = selectByKey('force_sync_grn_details_post', []) as any[];
    const grnMesmdtRecords = selectByKey('force_sync_grn_mesmdt_post', []) as any[];
    const grnUnloadRecords= selectByKey('force_sync_grn_unloaddets_post', []) as any[];
    const grnMesmqcRecords = selectByKey('force_sync_grn_mesmqc_post', []) as any[];
    const grnDocumentsRecords = selectByKey('force_sync_grn_documents_post', []) as any[];
    const tenderDepartmentRecords = selectTenderByKey('force_sync_tender_department', []) as any[];
    const tenderDepartmentDocumentRecords = selectTenderByKey('force_sync_tender_department_document', []) as any[];
    const tenderInternetRecords = selectTenderByKey('force_sync_tender_internet', []) as any[];
    const tenderInternetDocumentRecords = selectTenderByKey('force_sync_tender_internet_document', []) as any[];
    const tenderNewspaperRecords = selectTenderByKey('force_sync_tender_newspaper', []) as any[];
    const tenderNewspaperDocumentRecords = selectTenderByKey('force_sync_tender_newspaper_document', []) as any[];
    const tenderPortalRecords = selectTenderByKey('force_sync_tender_portal', []) as any[];
    const tenderPortalDocumentRecords = selectTenderByKey('force_sync_tender_portal_document', []) as any[];
    const tenderApprovalRecords = selectTenderByKey('force_sync_tender_approval', []) as any[];
    const hindranceTaskRecords = selectByKey('force_sync_hindrance_task_post', []) as any[];
    const hindranceTaskDocumentRecords = selectByKey('force_sync_hindrance_task_document_post', []) as any[];
    const hindranceTaskUpdateRecords = selectByKey('force_sync_hindrance_task_update_post', []) as any[];

    const totalRecords = tfubasicRecords.length + tallbasicRecords.length + escalatemdRecords.length + adhtcbasicRecords.length + expensesubmissionRecords.length + qcEntryRecords.length + directPurchaseApproveRecords.length + grnApprovalDetailRecords.length + directPurchaseRecords.length + unplanexpbasicRecords.length + stockIssueRequestRecords.length + unplanexpbasicApprovalRecords.length + quotdocdetailApprovalRecords.length + expensesubmissionApprovalRecords.length + tenderDepartmentRecords.length + tenderInternetRecords.length + tenderNewspaperRecords.length + tenderPortalRecords.length + tenderApprovalRecords.length + hindranceTaskRecords.length + hindranceTaskUpdateRecords.length + grnRecords.length;

    console.log('totalRecords', totalRecords);
    console.log('tfubasicRecords', tfubasicRecords);
    console.log('tallbasicRecords', tallbasicRecords);
    console.log('escalatemdRecords', escalatemdRecords);
    console.log('adhtcbasicRecords', adhtcbasicRecords);
    console.log('expensesubmissionRecords', expensesubmissionRecords);
    console.log('qcEntryRecords', qcEntryRecords);
    console.log('directPurchaseApproveRecords', directPurchaseApproveRecords);
    console.log('grnApprovalDetailRecords', grnApprovalDetailRecords);
    console.log('directPurchaseRecords', directPurchaseRecords);
    console.log('stockIssueRequestRecords', stockIssueRequestRecords);
    console.log('grnRecords', grnRecords);
    console.log('unplanexpbasicApprovalRecords', unplanexpbasicApprovalRecords);
    console.log('expensesubmissionApprovalRecords', expensesubmissionApprovalRecords);
    console.log('tenderDepartmentRecords', tenderDepartmentRecords);
    console.log('tenderInternetRecords', tenderInternetRecords);
    console.log('tenderNewspaperRecords', tenderNewspaperRecords);
    console.log('tenderPortalRecords', tenderPortalRecords);
    console.log('tenderApprovalRecords', tenderApprovalRecords);

    console.log('hindranceTaskRecords', hindranceTaskRecords);
    console.log('hindranceTaskDocumentRecords', hindranceTaskDocumentRecords);
    console.log('hindranceTaskUpdateRecords', hindranceTaskUpdateRecords);

    console.log('quotdocdetailApprovalRecords', quotdocdetailApprovalRecords);

    if (totalRecords === 0) {
      setSyncStatus('No pending records to sync');
      // setIsSyncing(false);
      return;
    }

    setSyncStatus(`Syncing ${totalRecords} records...`);

    // Prepare all API calls
    const apiCalls: Array<() => Promise<{ success: boolean; recordId: string; type: string; detailIds?: string[]; documentIds?: string[]; grnbasicid?: string; localtransid?: string }>> = [];

    // Followup API calls (TFUBASIC_POST)
    tfubasicRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await followupAPI({
            id: record.id,
            created_on: record.created_on,
            status: record.status,
            taskcomment: record.taskcomment,
            docdate: record.docdate,
            created_by: record.created_by,
            latitude: record.latitude ? parseFloat(record.latitude) : null,
            longitude: record.longitude ? parseFloat(record.longitude) : null,
            ...(record.uploaddoc2 ? {
              uploaddoc2: record.uploaddoc2,
              uploaddoc2filename: record.uploaddoc2filename,
            } : {}),
          });
          return { success: !!response, recordId: record.TFUBASIC_POSTID, type: 'followup' };
        } catch (error) {
          console.error('Followup sync error:', error);
          return { success: false, recordId: record.id || record.TFUBASIC_POSTID, type: 'followup' };
        }
      });
    });

    // Escalation API calls (ESCALATEMD_POST)
    escalatemdRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await escalationAPI({
            project_id: record.project_id,
            bill_id: record.bill_id,
            created_by: record.created_by,
            created_on: record.created_on,
            remarks: record.remarks,
            reason: record.reason,
            type: record.type,
            latitude: record.latitude ? parseFloat(record.latitude) : null,
            longitude: record.longitude ? parseFloat(record.longitude) : null,
            taskid: record.taskid || '',
          });
          return { success: !!response, recordId: record.ESCALATEMD_POSTID, type: 'escalation' };
        } catch (error) {
          console.error('Escalation sync error:', error);
          return { success: false, recordId: record.ESCALATEMD_POSTID || record.project_id + record.bill_id, type: 'escalation' };
        }
      });
    });

    // Hindrance API calls (TALLBASIC_POST) - similar to DelayReasonsDialog handleSubmit
    tallbasicRecords.forEach((basicRecord: any) => {
      apiCalls.push(async () => {
        try {
          // Get user for document upload
          const currentUser = await getUser();

          /* =====================
             DOCUMENT UPLOAD
             Similar to DelayReasonsDialog handleSubmit
          ===================== */
          let uploadResult: { fileId: string; fileName: string } | null = null;

          // Upload document if URI exists in local database
          if (basicRecord.docupload1uri && basicRecord.docupload1filename) {
            try {
              uploadResult = await docuploadAPI(
                basicRecord.docupload1uri,
                basicRecord.docupload1filename,
                basicRecord.created_by || currentUser?.mailid || currentUser?.firstname || '',
                'task_allocation'
              );
            } catch (uploadError) {
              console.warn('Document upload failed during sync, continuing without document:', uploadError);
              // Continue with sync even if upload fails
              uploadResult = null;
            }
          }

          // Build details payload similar to DelayReasonsDialog
          const detailsPayload = {
            docdate: basicRecord.docdate,
            taskdelcat: basicRecord.taskdelcat || '',
            taskdelspcat: basicRecord.taskdelspcat || '',
            taskdescription: basicRecord.taskdescription || '',
            remarks: basicRecord.remarks || '',
            duedate: basicRecord.duedate || '',
            cusname: basicRecord.cusname || '',
          };

          const updateDetailsPayload = {
            docdate: basicRecord.docdate,
            taskdelcat: basicRecord.taskdelcat || '',
            taskdelspcat: basicRecord.taskdelspcat || '',
            taskdescription: basicRecord.taskdescription || '',
            remarks: basicRecord.remarks || '',
            duedate: basicRecord.duedate || '',
            cusname: basicRecord.cusname || '',
            tallbasicid: basicRecord.tallbasicid || 0,
          };

          // Check if this is an update (tallbasicid exists and is not 0/null) or create
          // Similar to DelayReasonsDialog: bill?.hindrancebasicid === 0 || bill?.hindrancebasicid === null
          const isCreate = basicRecord.tallbasicid === 0 || basicRecord.tallbasicid === null || basicRecord.tallbasicid === '';

          const baseRequestBody = isCreate
            ? {
              docdate: basicRecord.docdate,
              created_by: basicRecord.created_by || '',
              created_on: basicRecord.created_on,
              jobdetails: basicRecord.jobdetails || '',
              latitude: basicRecord.latitude ? parseFloat(basicRecord.latitude) : null,
              longitude: basicRecord.longitude ? parseFloat(basicRecord.longitude) : null,
              projid: basicRecord.projid || '',
              billno: basicRecord.billno || '',
              details: [detailsPayload],
            }
            : updateDetailsPayload;

          // Add document data if upload was successful (similar to DelayReasonsDialog)
          const requestBody = uploadResult
            ? {
              ...baseRequestBody,
              docupload1: uploadResult.fileId,
              docupload1filename: uploadResult.fileName,
            }
            : baseRequestBody;

          // Call API similar to DelayReasonsDialog
          const response = isCreate
            ? await hindranceTaskAPI(requestBody)
            : await updateHindranceTaskAPI(requestBody);

          return {
            success: !!response,
            recordId: basicRecord.TALLBASIC_POSTID,
            type: 'hindrance',
          };
        } catch (error) {
          console.error('Hindrance sync error:', error);
          return { success: false, recordId: basicRecord.TALLBASIC_POSTID, type: 'hindrance' };
        }
      });
    });

    // Expense Submission API calls (EXPENSESUBMISSION_POST)
    expensesubmissionRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          // Parent EXPENSESUBMISSIONID is INTEGER (number); child FK column is TEXT (string).
          // Coerce both to string so the join works regardless of storage type.
          const parentExpenseId = String(record.EXPENSESUBMISSIONID);
          const detailRecords = expensesubmissionDetailsRecords.filter(
            (d: any) => String(d.EXPENSESUBMISSIONID) === parentExpenseId,
          );
          const documentRecords = expensesubmissionDocumentsRecords.filter(
            (d: any) => String(d.EXPENSESUBMISSIONID) === parentExpenseId,
          );

          let docupload = '';
          let docuploadfilename = '';

          for (const doc of documentRecords) {
            const docUri = doc.DOCUPLOAD || '';
            const docName = doc.DOCUPLOADFILENAME || `Bill_${Date.now()}.jpg`;
            if (!docUri) continue;

            if (docUri.startsWith('http') || docUri.length > 100) {
              docupload = docUri;
              docuploadfilename = docName;
              continue;
            }

            try {
              const uploadResult = await docuploadAPI(
                docUri,
                docName,
                record.CREATED_BY || user?.mailid || '',
                'petty_bill_entry',
              );
              if (uploadResult) {
                docupload = uploadResult.fileId;
                docuploadfilename = uploadResult.fileName;
              }
            } catch (uploadError) {
              console.warn('Expense bill upload failed during sync:', uploadError);
            }
          }

          let budgetreqs: any[] = [];
          try {
            budgetreqs = record.BUDGETREQS ? JSON.parse(record.BUDGETREQS) : [];
          } catch {
            budgetreqs = [];
          }

          const response = await SiteExpenseAPI({
            transid: 'petty_bill_entry',
            projid: record.PROJID,
            branchid: record.BRANCHID,
            docdate: record.DOCDATE,
            ogstnom: record.OGSTNOM,
            partyid: record.PARTYID || null,
            psuppliername: record.PSUPPLIERNAME || record.PSUPPLIERNAMETEXT || null,
            refdt: record.REFDT,
            refno: record.REFNO,
            budgetcat: record.BUDGETCAT,
            expcat: record.EXPCAT,
            gross: record.GROSS ? parseFloat(record.GROSS) : 0,
            net: record.NET ? parseFloat(record.NET) : 0,
            netamt: record.NETAMT ? parseFloat(record.NETAMT) : 0,
            created_by: record.CREATED_BY,
            created_on: record.CREATED_ON,
            partycat: record.PARTYCAT,
            typesofpay: record.TYPESOFPAY,
            latitude: record.LATITUDE ? parseFloat(record.LATITUDE) : null,
            longitute: record.LONGITUDE ? parseFloat(record.LONGITUDE) : null,
            budgetreqs,
            details: detailRecords.map((d: any) => ({
              itemid: d.ITEMID || null,
              eitemid: d.EITEMID,
              itemremark: d.ITEMREMARK,
              unit: d.UNIT,
              qty: d.QTY ? parseFloat(d.QTY) : 0,
              rate: d.RATE ? parseFloat(d.RATE) : 0,
              amount: d.AMOUNT ? parseFloat(d.AMOUNT) : 0,
              totalamount: d.TOTALAMOUNT ? parseFloat(d.TOTALAMOUNT) : 0,
            })),
            documents: [],
            docupload,
            docuploadfilename,
          });

          return {
            success: !!response,
            recordId: record.EXPENSESUBMISSIONID,
            type: 'expense',
            detailIds: detailRecords.map((d: any) => d.EXPENSESUBMISSIONDETAILSID),
            documentIds: documentRecords.map((d: any) => d.EXPENSESUBMISSIONDOCUMENTSID),
          };
        } catch (error) {
          console.error('Expense submission sync error:', error);
          return { success: false, recordId: record.EXPENSESUBMISSIONID, type: 'expense' };
        }
      });
    });

    // Budget Request API calls (UNPLANEXPBASIC_POST)
    unplanexpbasicRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          // Parent UNPLANEXPBASICID is INTEGER (number); child FK column is TEXT (string).
          // Coerce both to string so the join works regardless of storage type.
          const parentUnplanexpbasicId = String(record.UNPLANEXPBASICID);
          const detailRecords = unplanexpbasicDetailsRecords.filter(
            (d: any) => String(d.UNPLANEXPBASICID) === parentUnplanexpbasicId,
          );
          const quotRecords = quotdocdetailRecords.filter(
            (d: any) => String(d.UNPLANEXPBASICID) === parentUnplanexpbasicId,
          );

          const uploadedDocuments: any[] = [];
          for (const doc of quotRecords) {
            const docUri = doc.ATTACH || '';
            const docName = doc.ATTACHFILENAME || `quotation_${Date.now()}.jpg`;
            let attachObjectId = '';
            let attachFileName = '';

            if (docUri) {
              if (docUri.startsWith('http') || docUri.length > 100) {
                attachObjectId = docUri;
                attachFileName = docName;
              } else {
                try {
                  const uploadResult = await docuploadAPI(
                    docUri,
                    docName,
                    record.CREATED_BY || user?.mailid || '',
                    'site_expense_budget_request',
                  );
                  if (uploadResult) {
                    attachObjectId = uploadResult.fileId;
                    attachFileName = uploadResult.fileName;
                  }
                } catch (uploadError) {
                  console.warn('Budget quotation upload failed during sync:', uploadError);
                }
              }
            }

            uploadedDocuments.push({
              attachfilename: attachFileName,
              attach: attachObjectId,
              quotno: doc.QUOTNO || '',
              vendor: doc.VENDOR || '',
              amount: doc.AMOUNT || '',
            });
          }

          const response = await SiteExpenseBudgetRequestAPI({
            projid: record.PROJID,
            branchid: record.BRANCHID,
            requestby: record.REQUESTBY,
            expdate: record.EXPDATE,
            created_by: record.CREATED_BY,
            created_on: record.CREATED_ON,
            userid: record.USERID,
            expcategory: record.EXPCATEGORY,
            totreqamt: record.TOTREQAMT,
            latitude: record.LATITUDE ? parseFloat(record.LATITUDE) : null,
            longitute: record.LONGITUDE ? parseFloat(record.LONGITUDE) : null,
            details: detailRecords.map((d: any) => ({
              expcategory: d.EXPCATEGORY || '',
              expsubcat: d.EXPSUBCAT || '',
              exppurpose: d.EXPPURPOSE || '',
              cash: d.CASH ? d.CASH : null,
              hapcard: d.HAPCARD ? d.HAPCARD : null,
              reqrtgs: d.REQRTGS ? d.REQRTGS : null,
              reqamount: d.REQAMOUNT ? d.REQAMOUNT : null,
              appcash: d.APPCASH ? d.APPCASH : null,
              appcard: d.APPCARD ? d.APPCARD : null,
              apprtgs: d.APPRTGS ? d.APPRTGS : null,
              appamt: d.APPAMT ? d.APPAMT : null,
              remarks: d.REMARKS || '',
              objectid1: d.OBJECTID1 || '',
              filename1: d.FILENAME1 || '',
            })),
            documents: uploadedDocuments,
          });

          return {
            success: !!response,
            recordId: record.UNPLANEXPBASICID,
            type: 'unplanexpbasic',
            documentIds: quotRecords.map((d: any) => d.QUOTDOCDETAILID),
          };
        } catch (error) {
          console.error('Budget request sync error:', error);
          return {
            success: false,
            recordId: record.UNPLANEXPBASICID,
            type: 'unplanexpbasic',
          };
        }
      });
    });


    // Quotation Approval API calls (QUOTDOCDETAIL_APPROVAL_POST)
    quotdocdetailApprovalRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await BudgetQuotationApprovalAPI({
            quotappstatus: record.QUOTAPPSTATUS,
            quotapprovedon: record.QUOTAPPROVEDON,
            quotapprovedby: record.QUOTAPPROVEDBY,
            quotdocdetailid:
              Number(record.QUOTDOCDETAILID) || record.QUOTDOCDETAILID,
            rolename: record.ROLENAME,
          });

          return {
            success: !!response,
            recordId: record.QUOTDOCDETAILID,
            type: 'quotdocdetailapproval',
          };
        } catch (error) {
          console.error('Quotation Approval sync error:', error);
          return {
            success: false,
            recordId: record.QUOTDOCDETAILID,
            type: 'quotdocdetailapproval',
          };
        }
      });
    });

    // Budget Approval API calls (UNPLANEXPBASIC_APPROVAL_POST)
    unplanexpbasicApprovalRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await updateUpseRequestAPI({
            userid: record.USERID,
            rolename: record.ROLENAME,
            unplanexpbasicid: record.UNPLANEXPBASICID,
            approvedon: record.APPROVEDON,
            firstname: record.FIRSTNAME,
            approvedby: record.APPROVEDBY,
            vstatus: record.VSTATUS,
            remarks: record.REMARKS,
          });

          // Approved with a modified amount: also sync the amount updates so that
          // the basic+detail tables reflect the approver's modification.
          if (response && record.VSTATUS === 'YES' && record.APPAMT) {
            try {
              await updateUpseExpBasicAPI({
                appamt: record.APPAMT,
                unplanexpbasicid: record.UNPLANEXPBASICID,
              });
            } catch (basicError) {
              console.warn('Budget Approval basic amount sync failed:', basicError);
            }
            try {
              await updateUpseExpDetAPI({
                appamt: record.APPAMT,
                unplanexpbasicid: record.UNPLANEXPBASICID,
              });
            } catch (detError) {
              console.warn('Budget Approval detail amount sync failed:', detError);
            }
          }

          return {
            success: !!response,
            recordId: record.UNPLANEXPBASICAPPROVALID,
            type: 'unplanexpbasicapproval',
          };
        } catch (error) {
          console.error('Budget Approval sync error:', error);
          return {
            success: false,
            recordId: record.UNPLANEXPBASICAPPROVALID,
            type: 'unplanexpbasicapproval',
          };
        }
      });
    });

    // Expense Submission Approval API calls (EXPENSESUBMISSION_APPROVAL_POST)
    expensesubmissionApprovalRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await DirectPurchaseApproveAPI({
            dpbasicid: record.DPBASICID ? Number(record.DPBASICID) : record.DPBASICID,
            vstatus: record.VSTATUS,
            userid: record.VSTATUS === 'REJECTED' ? record.FIRSTNAME : record.USERID,
            rolename: record.ROLENAME,
            approvedon: record.APPROVEDON,
            approvedby: record.APPROVEDBY,
            remarks: record.REMARKS || undefined,
            firstname: record.FIRSTNAME,
          });

          return {
            success: !!response,
            recordId: record.EXPENSESUBMISSIONAPPROVALID,
            type: 'expensesubmissionapproval',
          };
        } catch (error) {
          console.error('Expense Approval sync error:', error);
          return {
            success: false,
            recordId: record.EXPENSESUBMISSIONAPPROVALID,
            type: 'expensesubmissionapproval',
          };
        }
      });
    });

    // Adhoc Task API calls (ADHTCBASIC_POST)
    adhtcbasicRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await adhocTaskAPI({
            projid: record.projid,
            taskid: record.taskid,
            billno: record.billno || '',
            allocatedto: record.allocatedto,
            duedate: record.duedate,
            remarks: record.remarks,
            created_by: record.created_by,
            created_on: record.created_on,
            tpiority: record.tpiority,
            allocatedby: record.allocatedby,
            status: record.status,
            docdate: record.docdate,
            allcatto: record.allcatto,
            latitude: record.latitude ? parseFloat(record.latitude) : null,
            longitude: record.longitude ? parseFloat(record.longitude) : null,
          });
          return { success: !!response, recordId: record.ADHTCBASIC_POSTID, type: 'adhoc' };
        } catch (error) {
          console.error('Adhoc sync error:', error);
          return { success: false, recordId: record.ADHTCBASIC_POSTID || record.projid + record.taskid, type: 'adhoc' };
        }
      });
    });

    // QC Entry API calls (QCENTRY_POST)
    qcEntryRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const qcEntryDetailsRecords = selectByKey('force_sync_qcEntryDetails_post', [record.grndetailid]) as any[];
          const qcEntryDocumentsRecords = selectByKey('force_sync_qcEntryDocuments_post', [record.grndetailid]) as any[];

          console.log('qcEntryDetailsRecords', qcEntryDetailsRecords);
          console.log('qcEntryDocumentsRecords', qcEntryDocumentsRecords);
          let uploadedDocuments: { filename: string; objectid: string; docdesc: string }[] = [];

          for (const document of qcEntryDocumentsRecords) {
            if (!document.objectid || !document.filename) continue;

            const objectid = String(document.objectid);
            const isLocalFile =
              objectid.startsWith('file://') ||
              objectid.startsWith('content://') ||
              objectid.startsWith('ph://') ||
              objectid.startsWith('assets-library://');

            if (isLocalFile) {
              const res = await docuploadAPI(
                objectid,
                document.filename,
                user?.mailid || '',
                document.screendesc
              );
              if (res) {
                uploadedDocuments.push({
                  filename: res.fileName,
                  objectid: res.fileId,
                  docdesc: document.docdesc,
                });
              }
            } else {
              uploadedDocuments.push({
                filename: document.filename,
                objectid,
                docdesc: document.docdesc,
              });
            }
          }
          console.log('uploadedDocuments', uploadedDocuments);
          const response = await inventoryQCNewEntryAPI({
            projid: record.projid,
            branchid: record.branchid,
            templateid: record.templateid || 0,
            templatedesc: record.templatedesc || '',
            grnqty: record.grnqty,
            lotyn: record.lotyn || 'BULK',
            unitid: record.unitid,
            itemid: record.itemid,
            itemdesc: record.itemdesc,
            grnno: record.grnno,
            grndate: record.grndate,
            qc_stage: 0,
            ipadd: '',
            projectid: record.projectid,
            userid: record.userid,
            created_by: record.created_by,
            created_on: record.created_on,
            is_cancelled: '',
            locationid: record.locationid || 0,
            srcdocid: record.srcdocid,
            cgrnno: record.cgrnno,
            remarks: record.remarks,
            testedby: record.testedby,
            testresult: record.testresult,
            accqty: record.accqty,
            grndetailid: record.grndetailid,
            docdate: record.docdate,
            documents: uploadedDocuments,
            details: qcEntryDetailsRecords.map((detail: any) => ({
              testdesc: detail.testdesc,
              valueormanual: detail.valueormanual,
              startvalue: detail.startvalue,
              endvalue: detail.endvalue,
              qctestresult: detail.qctestresult,
              remarks: detail.remarks,
            })),
          });
          return {
            success: !!response,
            recordId: record.grndetailid,
            type: 'qcEntry',
          };
        } catch (error) {
          console.error('QC Entry sync error:', error);
          return { success: false, recordId: record.QCENTRY_POSTID || record.projid + record.branchid, type: 'qcEntry' };
        }
      });
    });

    // Direct Purchase Approve API calls (DIRECTPURCHASE_APPROVE_POST)
    directPurchaseApproveRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await DirectPurchaseApproveAPI({
            userid: record.userid,
            rolename: record.rolename,
            dpbasicid: record.dpbasicid,
            vstatus: record.vstatus,
            approvedon: record.approvedon,
            approvedby: record.approvedby,
            appuserid: record.appuserid,
          });
          return { success: !!response, recordId: record.DIRECTPURCHASE_APPROVE_POSTID, type: 'directPurchaseApprove' };
        } catch (error) {
          console.error('Direct Purchase Approve sync error:', error);
          return { success: false, recordId: record.DIRECTPURCHASE_APPROVE_POSTID || record.userid + record.dpbasicid, type: 'directPurchaseApprove' };
        }
      });
    });

    // GRN Approval Detail API calls (GRNAPPROVALDETAIL)
    grnApprovalDetailRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const grnApprovalDocumentsRecords = selectByKey(
            'force_sync_grnApprovalDetail_documents_post',
            [record.grnbasicid],
          ) as any[];
          console.log('grnApprovalDocumentsRecords', grnApprovalDocumentsRecords);


          const documentRecords = grnApprovalDocumentsRecords.filter(
            (d: any) => d.grnapprovaldetailid === record.grnbasicid,
          );

          let docupload = '';
          let docuploadfilename = '';

          for (const doc of documentRecords) {
            const docUri = doc.objectid || '';
            const docName = doc.filename || `Bill_${Date.now()}.jpg`;
            if (!docUri) continue;

            if (docUri.startsWith('http') || docUri.length > 100) {
              docupload = docUri;
              docuploadfilename = docName;
              continue;
            }

            try {
              console.log('docUri', docUri);
              console.log('docName', docName);
              console.log('record.CREATED_BY', record.CREATED_BY);
              console.log('user?.mailid', user?.mailid);
              console.log('doc.screendesc', doc.screendesc);
              console.log('record.grnbasicid', record.grnbasicid);
              console.log('doc.screendesc || `GRN_APPROVAL_${record.grnbasicid}`', doc.screendesc || `GRN_APPROVAL_${record.grnbasicid}`);
              const uploadResult = await docuploadAPI(
                docUri,
                docName,
                user?.mailid || '',
                // `GRN_APPROVAL_${record.grnbasicid || 'SELFIE'}`,
                'goods_received_note_txview',
              );
              console.log('uploadResult', uploadResult);
              if (uploadResult) {
                docupload = uploadResult.fileId;
                docuploadfilename = uploadResult.fileName;
              }
            } catch (uploadError) {
              console.warn('Expense bill upload failed during sync:', uploadError);
            }
          }

          const response = await GRNApproveAPI({
            userid: record.userid,
            grnbasicid: record.grnbasicid,
            approvedon: record.approvedon,
            rolename: record.rolename,
            firstname: record.firstname,
          });
          return {
            success: !!response,
            recordId: record.GRNAPPROVALDETAILID,
            type: 'grnApprovalDetail',
            grnbasicid: record.grnbasicid,
          };
        } catch (error) {
          console.error('GRN Approval Detail sync error:', error);
          return {
            success: false,
            recordId: record.GRNAPPROVALDETAILID || record.userid + record.grnbasicid,
            type: 'grnApprovalDetail',
            grnbasicid: record.grnbasicid,
          };
        }
      });
    });

    // Direct Purchase Entry API calls (DIRECTPURCHASE_POST)
    directPurchaseRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const detailRecords = directPurchaseDetailsRecords.filter(
            (d: any) => d.localtransid === record.localtransid,
          );
          const documentRecords = directPurchaseDocumentsRecords.filter(
            (d: any) => d.localtransid === record.localtransid,
          );

          const uploadedDocuments: { filename: string; objectid: string; docdesc: string }[] = [];
          for (const doc of documentRecords) {
            const docUri = doc.docupload || '';
            const docName = doc.docuploadfilename || `Doc_${Date.now()}.jpg`;
            const docDesc = doc.docdesc || 'DC/INVOICE COPY';
            if (!docUri) continue;

            // Already uploaded objectid (server-side reference)
            if (!docUri.startsWith('file://') && !docUri.startsWith('content://') &&
              !docUri.startsWith('ph://') && !docUri.startsWith('assets-library://')) {
              uploadedDocuments.push({
                filename: docName,
                objectid: docUri,
                docdesc: docDesc,
              });
              continue;
            }

            try {
              const uploadResult = await docuploadAPI(
                docUri,
                docName,
                record.created_by || user?.mailid || '',
                'direct_purchase_entry_txview',
              );
              if (uploadResult) {
                uploadedDocuments.push({
                  filename: uploadResult.fileName,
                  objectid: uploadResult.fileId,
                  docdesc: docDesc,
                });
              }
            } catch (uploadError) {
              console.warn('Direct Purchase document upload failed during sync:', uploadError);
            }
          }

          let budgetreqs: any[] = [];
          try {
            budgetreqs = record.budgetreqs ? JSON.parse(record.budgetreqs) : [];
          } catch {
            budgetreqs = [];
          }
          console.log("record", record);

          const response = await DirectPurchaseNewEntryAPI({
            transid: record.transid || 'direct_purchase_entry_txview',
            projid: record.projid,
            docdate: record.docdate,
            partyid: record.partyid,
            recfromstate: record.recfromstate ? Number(record.recfromstate) : 0,
            refdt: record.refdt,
            refno: record.refno,
            locid: record.locid,
            sergroup: record.sergroup,
            servicetype: record.servicetype,
            subsubcat: record.subsubcat,
            typeofbill: record.typeofbill || 'NONE',
            gross: record.gross ? parseFloat(record.gross) : 0,
            net: record.net ? parseFloat(record.net) : 0,
            budgetreqs,
            created_by: record.created_by,
            created_on: record.created_on,
            remarks: record.remarks || '',
            documents: uploadedDocuments,
            capitalpuryn: record.capitalpuryn,
            details: detailRecords.map((d: any) => ({
              itemid: d.itemid,
              unit: d.unit,
              hsncode: d.hsncode || '',
              itceligibleyn: d.itceligibleyn || 'YES',
              itceligibletype: d.itceligibletype || 'Inputs',
              qty: d.qty ? Number(d.qty) : 0,
              rate: d.rate ? Number(d.rate) : 0,
              amount: d.amount ? Number(d.amount) : 0,
              gstassvalue: d.gstassvalue ? Number(d.gstassvalue) : 0,
              totalamount: d.totalamount ? Number(d.totalamount) : 0,
              disctype: d.disctype || 'N/A',
              DISCPER: d.discper ? Number(d.discper) : 0,
              discamount: d.discamount ? Number(d.discamount) : 0,
              SGSTPER: d.sgstper ? Number(d.sgstper) : 0,
              SGSTAMT: d.sgstamt ? Number(d.sgstamt) : 0,
              CGSTPER: d.cgstper ? Number(d.cgstper) : 0,
              CGSTAMT: d.cgstamt ? Number(d.cgstamt) : 0,
              IGSTPER: d.igstper ? Number(d.igstper) : 0,
              IGSTAMT: d.igstamt ? Number(d.igstamt) : 0,
              TAXPER: d.taxper ? Number(d.taxper) : 0,
              TAXAMT: d.taxamt ? Number(d.taxamt) : 0,
              TOTPER: d.totper ? Number(d.totper) : 0,
            })),
          });

          return {
            success: !!response,
            recordId: record.DIRECTPURCHASE_POSTID,
            type: 'directPurchase',
            localtransid: record.localtransid,
          };
        } catch (error) {
          console.error('Direct Purchase sync error:', error);
          return {
            success: false,
            recordId: record.DIRECTPURCHASE_POSTID,
            type: 'directPurchase',
            localtransid: record.localtransid,
          };
        }
      });
    });

    // Stock Issue Request API calls (STOCKISSUEREQUEST_POST)
    stockIssueRequestRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const detailRecords = stockIssueRequestDetailsRecords.filter(
            (d: any) => d.localtransid === record.localtransid,
          );

          const response = await StockIssueRequestAPI({
            projid: record.projid ? Number(record.projid) : 0,
            branchid: record.branchid ? Number(record.branchid) : 0,
            tlocid: record.tlocid ? Number(record.tlocid) : 0,
            flocid: record.flocid ? Number(record.flocid) : 0,
            empid: record.empid ? Number(record.empid) : 0,
            docdate: record.docdate,
            prodorddate: record.prodorddate,
            remarks: record.remarks || '',
            narration: record.narration || '',
            ipadd: record.ipadd || '0.0.0.0',
            created_by: record.created_by,
            latitude: record.latitude ? parseFloat(record.latitude) : null,
            longitude: record.longitude ? parseFloat(record.longitude) : null,
            boqun: record.boqun || '',
            boqalias: record.boqalias || '',
            Created_on: record.created_on,
            details: detailRecords.map((d: any) => ({
              issuedqty: d.issuedqty ? Number(d.issuedqty) : 0,
              receiptqty: d.receiptqty ? Number(d.receiptqty) : 0,
              itemid: d.itemid ? Number(d.itemid) : 0,
              qty: d.qty ? Number(d.qty) : 0,
              unit: d.unit || '',
            })),
          });

          return {
            success: !!response,
            recordId: record.STOCKISSUEREQUEST_POSTID,
            type: 'stockIssueRequest',
            localtransid: record.localtransid,
          };
        } catch (error) {
          console.error('Stock Issue Request sync error:', error);
          return {
            success: false,
            recordId: record.STOCKISSUEREQUEST_POSTID,
            type: 'stockIssueRequest',
            localtransid: record.localtransid,
          };
        }
      });
    });

    // GRN Creation API calls (GRN_POST)
    grnRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        const grnBasicId = record.GRNBASICID ?? record.grnbasicid;
        try {
          const toNumOrNull = (val: unknown) => {
            if (val === '' || val == null) return null;
            const n = Number(val);
            return Number.isNaN(n) ? null : n;
          };
          const toApiDate = (dateStr?: string) => {
            if (!dateStr?.trim()) return null;
            const parts = dateStr.includes('/') ? dateStr.split('/') : dateStr.split('-');
            if (parts.length !== 3) return null;
            const [day, month, year] = parts.map((p) => p.trim());
            if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{2,4}$/.test(year)) {
              return null;
            }
            const fullYear = year.length === 2 ? `20${year}` : year;
            const parsed = new Date(
              `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
            );
            if (Number.isNaN(parsed.getTime())) return null;
            return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${String(fullYear).slice(-2)}`;
          };

          const detailRecords = grnDetailsRecords.filter(
            (d: any) => (d.grnbasicid ?? d.GRNBASICID) === grnBasicId,
          );
          const mesmdtRecords = grnMesmdtRecords.filter(
            (d: any) => (d.grnbasicid ?? d.GRNBASICID) === grnBasicId,
          );
          const mesmqcRecords = grnMesmqcRecords.filter(
            (d: any) => (d.grnbasicid ?? d.GRNBASICID) === grnBasicId,
          );
          const unloadRecords = grnUnloadRecords.filter(
            (d: any) => (d.grnbasicid ?? d.GRNBASICID) === grnBasicId,
          );


          const documentRecords = grnDocumentsRecords.filter(
            (d: any) => (d.grnbasicid ?? d.GRNBASICID) === grnBasicId,
          );

          const isLocalUri = (uri: string) =>
            uri.startsWith('file://') ||
            uri.startsWith('content://') ||
            uri.startsWith('ph://') ||
            uri.startsWith('assets-library://');

          let ewaydocupload = record.ewaydocupload || '';
          let ewaydocuploadfilename = record.ewaydocuploadfilename || '';
          let cordelpname = record.cordelpname || '';
          let cordelpmobno = record.cordelpmobno || '';
          if (isLocalUri(cordelpname) && !ewaydocupload) {
            ewaydocupload = cordelpname;
            if (!ewaydocuploadfilename && cordelpmobno) {
              ewaydocuploadfilename = cordelpmobno;
            }
            cordelpname = '';
            cordelpmobno = '';
          }
          if (ewaydocupload && isLocalUri(ewaydocupload)) {
            try {
              const uploadResult = await docuploadAPI(
                ewaydocupload,
                ewaydocuploadfilename || `EwayBill_${Date.now()}.jpg`,
                record.created_by || user?.mailid || '',
                'goods_received_note',
              );
              if (uploadResult) {
                ewaydocupload = uploadResult.fileId;
                ewaydocuploadfilename = uploadResult.fileName;
              }
            } catch (uploadError) {
              console.warn('GRN ewaybill upload failed during sync:', uploadError);
            }
          }

          const uploadedDocuments: { filename: string; objectid: string; docdesc: string }[] = [];
          for (const doc of documentRecords) {
            const docUri = doc.docupload || '';
            const docName = doc.docuploadfilename || `Doc_${Date.now()}.jpg`;
            const docDesc = doc.docdesc || 'DOCUMENT';
            if (!docUri) continue;

            if (!isLocalUri(docUri)) {
              uploadedDocuments.push({
                filename: docName,
                objectid: docUri,
                docdesc: docDesc,
              });
              continue;
            }

            try {
              const uploadResult = await docuploadAPI(
                docUri,
                docName,
                record.created_by || user?.mailid || '',
                'goods_received_note',
              );
              if (uploadResult) {
                uploadedDocuments.push({
                  filename: uploadResult.fileName,
                  objectid: uploadResult.fileId,
                  docdesc: docDesc,
                });
              }
            } catch (uploadError) {
              console.warn('GRN document upload failed during sync:', uploadError);
            }
          }

          const response = await grnCreationAPI({
            projid: record.projid ? Number(record.projid) : 0,
            branchid: record.branchid ? Number(record.branchid) : 0,
            po: record.po ? Number(record.po) : 0,
            partyid: record.partyid ? Number(record.partyid) : 0,
            refno: record.refno,
            refdate: toApiDate(record.refdate),
            locid: record.locid ? Number(record.locid) : 0,
            modeoftransports: record.modeoftransports,
            vchno: record.vchno,
            drivername: record.drivername,
            registration_date: record.registration_date || '',
            owner_name: record.owner_name || '',
            vehicle_category: record.vehicle_category || '',
            permanent_address: record.permanent_address || '',
            grossvalidation: record.grossvalidation || '',
            remarks: record.remarks || '',
            docdate: toApiDate(record.docdate),
            created_by: record.created_by,
            created_on: record.created_on,
            drivermobile: record.drivermobile || '',
            weighgross: toNumOrNull(record.weighgross),
            weightare: toNumOrNull(record.weightare),
            weighnet: toNumOrNull(record.weighnet),
            ewaybillno: record.ewaybillno || '',
            ewayvalidupto: toApiDate(record.ewayvalidupto),
            ewaydocupload,
            ewaydocuploadfilename,
            gstno: record.gstno || '',
            ewaybilldate: record.ewaybilldate || '',
            assignedto: record.assignedto || '',
            assignedtoname: record.assignedtoname || '',
            assignedby: record.assignedby || '',
            assignedon: record.assignedon || '',
            // Hold metadata (grnstatus 'HOLD' = paused GRN pushed for visibility)
            grnbasicid: grnBasicId,
            grnstatus: record.grnstatus || 'FINAL',
            holdreason: record.holdreason || '',
            heldby: record.heldby || '',
            heldon: record.heldon || '',
            cordelpname,
            cordelpmobno,
            corsendby: record.corsendby || '',
            corsenloc: record.corsenloc || '',
            correcpdt: toApiDate(record.correcpdt),
            correctime: record.correctime || null,
            correcvby: toNumOrNull(record.correcvby),
            corsername: record.corsername || '',
            cortrackno: record.cortrackno || '',
            corawbno: record.corawbno || '',
            corconsno: record.corconsno || '',
            idprftype: record.idprftype || '',
            idprfno: record.idprfno || '',
            details: detailRecords.map((d: any) => ({
              refdno: d.refdno || '',
              podate: d.podate || '',
              itemid: d.itemid ? Number(d.itemid) : 0,
              itembrand: d.itembrand || '',
              itemcolor: d.itemcolor || '',
              itemsize: d.itemsize || '',
              unit: d.unit || '',
              pcf: d.pcf || '',
              pendqty: d.pendqty || '',
              dcqty: d.dcqty ? Number(d.dcqty) : 0,
              rejqty: d.rejqty ? Number(d.rejqty) : 0,
              refdetailid: d.refdetailid ? Number(d.refdetailid) : 0,
              qclocid: d.qclocid ? Number(d.qclocid) : null,
              reclocdetailid: d.reclocdetailid ? Number(d.reclocdetailid) : 0,
              qc: d.qc || 'NO',
            })),
            mesmdt: mesmdtRecords.map((m: any) => ({
              mesaccqty: m.mesaccqty || '',
              mesrejqty: m.mesrejqty ? Number(m.mesrejqty) : 0,
              mesqty: m.mesqty || '',
              mesdepth: m.mesdepth || '',
              mesbrdth: m.mesbrdth || '',
              meslen: m.meslen || '',
              mesnos: m.mesnos ? Number(m.mesnos) : 0,
              mesunit: m.mesunit || '',
              mesitem: m.mesitem || '',
            })),
            documents: uploadedDocuments,
            mesmqc: mesmqcRecords.map((q: any) => ({
              msqcstatus: q.msqcstatus || '',
              msvisqcparam: q.msvisqcparam || '',
            })),
            unload: unloadRecords.map((u: any) => ({
              fromtime: u.fromtime || '',
              totime: u.totime || '',
          })
          )})

          return {
            success: !!response,
            recordId: grnBasicId,
            type: 'grn',
            localtransid: grnBasicId,
            isHold: String(record.grnstatus || 'FINAL') === 'HOLD',
          };
        } catch (error) {
          console.error('GRN sync error:', error);
          return {
            success: false,
            recordId: grnBasicId,
            type: 'grn',
            localtransid: grnBasicId,
            isHold: String(record.grnstatus || 'FINAL') === 'HOLD',
          };
        }
      });
    });

    // Tender Department API calls (TENDER_DEPARTMENT)
    tenderDepartmentRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const tenderDepartmentId = String(record.TENDER_DEPARTMENTID);
          const docRecord = tenderDepartmentDocumentRecords.find(
            (d: any) => String(d.TENDER_DEPARTMENTID) === tenderDepartmentId,
          );

          const uploadAndGetFile = async (uri?: string, fileName?: string) => {
            if (!uri) return { fileId: '', fileName: fileName || '' };
            const isLocalUri =
              uri.startsWith('file://') ||
              uri.startsWith('content://') ||
              uri.startsWith('ph://') ||
              uri.startsWith('assets-library://');

            if (!isLocalUri) {
              return { fileId: uri, fileName: fileName || '' };
            }

            try {
              const uploadResult = await docuploadAPI(
                uri,
                fileName || `department_${Date.now()}.jpg`,
                record.CREATED_BY || user?.mailid || '',
                'tender_enquiry',
              );
              if (uploadResult?.fileId) {
                return { fileId: uploadResult.fileId, fileName: uploadResult.fileName || fileName || '' };
              }
            } catch (uploadErr) {
              console.warn('Tender department document upload failed during sync:', uploadErr);
            }
            return { fileId: '', fileName: fileName || '' };
          };

          const uploadedDoc1 = await uploadAndGetFile(docRecord?.DOCUPLOAD, docRecord?.DOCUPLOADFILENAME);
          const uploadedDoc2 = await uploadAndGetFile(docRecord?.DOCUPLOAD2, docRecord?.DOCUPLOAD2FILENAME);
          const uploadedDoc3 = await uploadAndGetFile(docRecord?.DOCUPLOAD3, docRecord?.DOCUPLOAD3FILENAME);

          const response = await tenderNoticeAPI({
            enquirydate: record.ENQUIRYDATE,
            entrydt: record.ENTRYDT,
            tendertitle: record.TENDERTITLE,
            cnoticenum: record.CNOTICENUM,
            noticeno: record.NOTICENO,
            loc: record.LOC,
            tenderdate: record.TENDERDATE,
            tendervalue: record.TENDERVALUE,
            emd: record.EMD,
            howreceive: record.HOWRECEIVE,
            receivedate: record.RECEIVEDATE,
            tenderinfo: record.TENDERINFO,
            reffrom: record.REFFROM,
            refdetail: record.REFDETAIL,
            tencategory: record.TENCATEGORY,
            sector: record.SECTOR,
            deptperson: record.DEPTPERSON,
            created_on: record.CREATED_ON,
            created_by: record.CREATED_BY,
            contactno: record.CONTACTNO,
            docupload: uploadedDoc1.fileId,
            docuploadfilename: uploadedDoc1.fileName,
            docupload2: uploadedDoc2.fileId,
            docupload2filename: uploadedDoc2.fileName,
            docupload3: uploadedDoc3.fileId,
            docupload3filename: uploadedDoc3.fileName,
            latitude: record.LATITUDE ? parseFloat(record.LATITUDE) : null,
            longitude: record.LONGITUDE ? parseFloat(record.LONGITUDE) : null,
          });

          return {
            success: !!response && (response as { success?: boolean }).success !== false,
            recordId: record.TENDER_DEPARTMENTID,
            type: 'tenderDepartment',
            documentRecordId: docRecord?.TENDER_DEPARTMENT_DOCUMENTID,
          };
        } catch (error) {
          console.error('Tender Department sync error:', error);
          return {
            success: false,
            recordId: record.TENDER_DEPARTMENTID,
            type: 'tenderDepartment',
          };
        }
      });
    });

    // Tender Internet API calls (TENDER_INTERNET)
    tenderInternetRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const tenderInternetId = String(record.TENDER_INTERNETID);
          const docRecord = tenderInternetDocumentRecords.find(
            (d: any) => String(d.TENDER_INTERNETID) === tenderInternetId,
          );

          const uploadAndGetFile = async (uri?: string, fileName?: string) => {
            if (!uri) return { fileId: '', fileName: fileName || '' };
            const isLocalUri =
              uri.startsWith('file://') ||
              uri.startsWith('content://') ||
              uri.startsWith('ph://') ||
              uri.startsWith('assets-library://');

            if (!isLocalUri) {
              return { fileId: uri, fileName: fileName || '' };
            }

            try {
              const uploadResult = await docuploadAPI(
                uri,
                fileName || `internet_${Date.now()}.jpg`,
                record.CREATED_BY || user?.mailid || '',
                'tender_enquiry',
              );
              if (uploadResult?.fileId) {
                return { fileId: uploadResult.fileId, fileName: uploadResult.fileName || fileName || '' };
              }
            } catch (uploadErr) {
              console.warn('Tender internet document upload failed during sync:', uploadErr);
            }
            return { fileId: '', fileName: fileName || '' };
          };

          const uploadedDoc1 = await uploadAndGetFile(docRecord?.DOCUPLOAD, docRecord?.DOCUPLOADFILENAME);
          const uploadedDoc2 = await uploadAndGetFile(docRecord?.DOCUPLOAD2, docRecord?.DOCUPLOAD2FILENAME);
          const uploadedDoc3 = await uploadAndGetFile(docRecord?.DOCUPLOAD3, docRecord?.DOCUPLOAD3FILENAME);

          const response = await tenderNoticeAPI({
            enquirydate: record.ENQUIRYDATE,
            entrydt: record.ENTRYDT,
            tendertitle: record.TENDERTITLE,
            noticeno: record.NOTICENO,
            loc: record.LOC,
            tenderdate: record.TENDERDATE,
            tendervalue: record.TENDERVALUE,
            emd: record.EMD,
            portalurl: record.PORTALURL,
            receivthrough: record.RECEIVETHROUGH,
            tenderinfo: record.TENDERINFO,
            reffrom: record.REFFROM,
            refdetail: record.REFDETAIL,
            tencategory: record.TENCATEGORY,
            sector: record.SECTOR,
            deptperson: record.DEPTPERSON,
            created_on: record.CREATED_ON,
            created_by: record.CREATED_BY,
            contactno: record.CONTACTNO,
            docupload: uploadedDoc1.fileId,
            docuploadfilename: uploadedDoc1.fileName,
            docupload2: uploadedDoc2.fileId,
            docupload2filename: uploadedDoc2.fileName,
            docupload3: uploadedDoc3.fileId,
            docupload3filename: uploadedDoc3.fileName,
            latitude: record.LATITUDE ? parseFloat(record.LATITUDE) : null,
            longitude: record.LONGITUDE ? parseFloat(record.LONGITUDE) : null,
            websitename: record.WEBSITENAME,
          });

          return {
            success: !!response && (response as { success?: boolean }).success !== false,
            recordId: record.TENDER_INTERNETID,
            type: 'tenderInternet',
            documentRecordId: docRecord?.TENDER_INTERNET_DOCUMENTID,
          };
        } catch (error) {
          console.error('Tender Internet sync error:', error);
          return {
            success: false,
            recordId: record.TENDER_INTERNETID,
            type: 'tenderInternet',
          };
        }
      });
    });

    // Tender Newspaper API calls (TENDER_NEWSPAPER)
    tenderNewspaperRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const tenderNewspaperId = String(record.TENDER_NEWSPAPERID);
          const docRecord = tenderNewspaperDocumentRecords.find(
            (d: any) => String(d.TENDER_NEWSPAPERID) === tenderNewspaperId,
          );

          const uploadAndGetFile = async (uri?: string, fileName?: string) => {
            if (!uri) return { fileId: '', fileName: fileName || '' };
            const isLocalUri =
              uri.startsWith('file://') ||
              uri.startsWith('content://') ||
              uri.startsWith('ph://') ||
              uri.startsWith('assets-library://');

            if (!isLocalUri) {
              return { fileId: uri, fileName: fileName || '' };
            }

            try {
              const uploadResult = await docuploadAPI(
                uri,
                fileName || `newspaper_${Date.now()}.jpg`,
                record.CREATED_BY || user?.mailid || '',
                'tender_enquiry',
              );
              if (uploadResult?.fileId) {
                return { fileId: uploadResult.fileId, fileName: uploadResult.fileName || fileName || '' };
              }
            } catch (uploadErr) {
              console.warn('Tender newspaper document upload failed during sync:', uploadErr);
            }
            return { fileId: '', fileName: fileName || '' };
          };

          const uploadedDoc1 = await uploadAndGetFile(docRecord?.DOCUPLOAD, docRecord?.DOCUPLOADFILENAME);
          const uploadedDoc2 = await uploadAndGetFile(docRecord?.DOCUPLOAD2, docRecord?.DOCUPLOAD2FILENAME);
          const uploadedDoc3 = await uploadAndGetFile(docRecord?.DOCUPLOAD3, docRecord?.DOCUPLOAD3FILENAME);

          const response = await tenderNoticeAPI({
            enquirydate: record.ENQUIRYDATE,
            entrydt: record.ENTRYDT,
            tendertitle: record.TENDERTITLE,
            noticeno: record.NOTICENO,
            loc: record.LOC,
            tenderdate: record.TENDERDATE,
            tendervalue: record.TENDERVALUE,
            emdamt: record.EMDAMT,
            prebidmeetingdate: record.PREBIDMEETINGDATE,
            tenderinfo: record.TENDERINFO,
            reffrom: record.REFFROM,
            refdetail: record.REFDETAIL,
            tencategory: record.TENCATEGORY,
            sector: record.SECTOR,
            deptperson: record.DEPTPERSON,
            created_on: record.CREATED_ON,
            created_by: record.CREATED_BY,
            contactno: record.CONTACTNO,
            pagenumber: record.PAGENUMBER,
            pagesize: record.PAGESIZE,
            adsize: record.ADSZIE,
            emd: record.EMD,
            prebiddate: record.PREBIDDATE,
            docupload: uploadedDoc1.fileId,
            docuploadfilename: uploadedDoc1.fileName,
            docupload2: uploadedDoc2.fileId,
            docupload2filename: uploadedDoc2.fileName,
            docupload3: uploadedDoc3.fileId,
            docupload3filename: uploadedDoc3.fileName,
            latitude: record.LATITUDE ? parseFloat(record.LATITUDE) : null,
            longitude: record.LONGITUDE ? parseFloat(record.LONGITUDE) : null,
          });

          return {
            success: !!response && (response as { success?: boolean }).success !== false,
            recordId: record.TENDER_NEWSPAPERID,
            type: 'tenderNewspaper',
            documentRecordId: docRecord?.TENDER_NEWSPAPER_DOCUMENTID,
          };
        } catch (error) {
          console.error('Tender Newspaper sync error:', error);
          return {
            success: false,
            recordId: record.TENDER_NEWSPAPERID,
            type: 'tenderNewspaper',
          };
        }
      });
    });

    // Tender Portal API calls (TENDER_PORTAL)
    tenderPortalRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const tenderPortalId = String(record.TENDER_PORTALID);
          const docRecord = tenderPortalDocumentRecords.find(
            (d: any) => String(d.TENDER_PORTALID) === tenderPortalId,
          );

          const uploadAndGetFile = async (uri?: string, fileName?: string) => {
            if (!uri) return { fileId: '', fileName: fileName || '' };
            const isLocalUri =
              uri.startsWith('file://') ||
              uri.startsWith('content://') ||
              uri.startsWith('ph://') ||
              uri.startsWith('assets-library://');

            if (!isLocalUri) {
              return { fileId: uri, fileName: fileName || '' };
            }

            try {
              const uploadResult = await docuploadAPI(
                uri,
                fileName || `portal_${Date.now()}.jpg`,
                record.CREATED_BY || user?.mailid || '',
                'tender_enquiry',
              );
              if (uploadResult?.fileId) {
                return { fileId: uploadResult.fileId, fileName: uploadResult.fileName || fileName || '' };
              }
            } catch (uploadErr) {
              console.warn('Tender portal document upload failed during sync:', uploadErr);
            }
            return { fileId: '', fileName: fileName || '' };
          };

          const uploadedDoc1 = await uploadAndGetFile(docRecord?.DOCUPLOAD, docRecord?.DOCUPLOADFILENAME);
          const uploadedDoc2 = await uploadAndGetFile(docRecord?.DOCUPLOAD2, docRecord?.DOCUPLOAD2FILENAME);
          const uploadedDoc3 = await uploadAndGetFile(docRecord?.DOCUPLOAD3, docRecord?.DOCUPLOAD3FILENAME);

          const response = await tenderNoticeAPI({
            enquirydate: record.ENQUIRYDATE,
            entrydt: record.ENTRYDT,
            tendertitle: record.TENDERTITLE,
            noticeno: record.NOTICENO,
            loc: record.LOC,
            tenderdate: record.TENDERDATE,
            tendervalue: record.TENDERVALUE,
            emd: record.EMD,
            prebiddate: record.PREBIDDATE,
            tenderfees: record.TENDERFEES,
            tenderqualify: record.TENDERQUALIFY,
            publishonportal: record.PUBLISHONPORTAL,
            tenderinfo: record.TENDERINFO,
            reffrom: record.REFFROM,
            refdetail: record.REFDETAIL,
            tencategory: record.TENCATEGORY,
            sector: record.SECTOR,
            deptperson: record.DEPTPERSON,
            created_on: record.CREATED_ON,
            created_by: record.CREATED_BY,
            contactno: record.CONTACTNO,
            docupload: uploadedDoc1.fileId,
            docuploadfilename: uploadedDoc1.fileName,
            docupload2: uploadedDoc2.fileId,
            docupload2filename: uploadedDoc2.fileName,
            docupload3: uploadedDoc3.fileId,
            docupload3filename: uploadedDoc3.fileName,
            latitude: record.LATITUDE ? parseFloat(record.LATITUDE) : null,
            longitude: record.LONGITUDE ? parseFloat(record.LONGITUDE) : null,
            portalurl: record.PORTALURL,
            tenderidornum: record.TENDERIDORNUM,
          });

          return {
            success: !!response && (response as { success?: boolean }).success !== false,
            recordId: record.TENDER_PORTALID,
            type: 'tenderPortal',
            documentRecordId: docRecord?.TENDER_PORTAL_DOCUMENTID,
          };
        } catch (error) {
          console.error('Tender Portal sync error:', error);
          return {
            success: false,
            recordId: record.TENDER_PORTALID,
            type: 'tenderPortal',
          };
        }
      });
    });

    // Tender Notice Approval API calls (TENDER_APPROVAL)
    tenderApprovalRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await tenderNoticeApprovalAPI({
            appsts: record.APPSTS,
            appon: record.APPON,
            username: record.USERNAME,
            remarks: record.REMARKS ?? '',
            tenderenquiryid: record.TENDERENQUIRYID,
          });

          return {
            success: response != null && (response as { success?: boolean }).success !== false,
            recordId: record.TENDER_APPROVALID,
            type: 'tenderApproval',
          };
        } catch (error) {
          console.error('Tender Notice Approval sync error:', error);
          return {
            success: false,
            recordId: record.TENDER_APPROVALID,
            type: 'tenderApproval',
          };
        }
      });
    });

    // Hindrance Task API calls (HINDRANCE_TASK_CREATE_POST)
    hindranceTaskRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const documentRecords = hindranceTaskDocumentRecords.filter(
            (d: any) => d.localtransid === record.localtransid,
          );

          let uploadResult: { fileId: string; fileName: string } | null = null;
          const document = documentRecords[0];
          if (document?.docupload && document?.docuploadfilename) {
            const docUri = String(document.docupload);
            const docName = document.docuploadfilename;
            const isLocalFile =
              docUri.startsWith('file://') ||
              docUri.startsWith('content://') ||
              docUri.startsWith('ph://') ||
              docUri.startsWith('assets-library://');

            if (isLocalFile) {
              try {
                uploadResult = await docuploadAPI(
                  docUri,
                  docName,
                  record.created_by || user?.mailid || '',
                  'task_allocation',
                );
              } catch (uploadError) {
                console.warn('Hindrance task document upload failed during sync:', uploadError);
              }
            } else {
              uploadResult = { fileId: docUri, fileName: docName };
            }
          }

          const detailspayload = {
            docdate: record.docdate,
            taskdelcat: record.taskdelcat,
            taskdelspcat: record.taskdelspcat,
            taskdescription: record.taskdescription,
            remarks: record.remarks,
            duedate: record.duedate,
            cusname: record.cusname,
            tsequence: record.tsequence,
            talltodetailrow: record.talltodetailrow,
            fullname: record.fullname,
            mobilenumber: record.mobilenumber,
            allocatedto: record.allocatedto,
          };

          const baseRequestBody = {
            docdate: record.docdate,
            created_by: record.created_by,
            created_on: record.created_on,
            jobdetails: record.jobdetails,
            latitude: record.latitude ? parseFloat(record.latitude) : null,
            longitude: record.longitude ? parseFloat(record.longitude) : null,
            projid: record.projid,
            billno: record.billno,
            details: [detailspayload],
          };

          const requestBody = uploadResult
            ? {
              ...baseRequestBody,
              docupload1: uploadResult.fileId,
              docupload1filename: uploadResult.fileName,
            }
            : baseRequestBody;

          const response = await hindranceTaskAPI(requestBody);
          return {
            success: !!response,
            recordId: record.HINDRANCE_TASK_CREATE_POSTID,
            type: 'hindranceTask',
            localtransid: record.localtransid,
          };
        } catch (error) {
          console.error('Hindrance Task sync error:', error);
          return {
            success: false,
            recordId: record.HINDRANCE_TASK_CREATE_POSTID,
            type: 'hindranceTask',
            localtransid: record.localtransid,
          };
        }
      });
    });

    // Hindrance Task Update API calls (HINDRANCE_TASK_UPDATE_POST)
    hindranceTaskUpdateRecords.forEach((record: any) => {
      apiCalls.push(async () => {
        try {
          const response = await updateHindranceTaskAPI({
            docdate: record.docdate,
            taskdelcat: record.taskdelcat,
            taskdelspcat: record.taskdelspcat,
            taskdescription: record.taskdescription,
            remarks: record.remarks,
            duedate: record.duedate,
            cusname: record.cusname,
            tallbasicid: record.tallbasicid,
            tsequence: record.tsequence,
            talltodetailrow: record.talltodetailrow,
            fullname: record.fullname,
            mobilenumber: record.mobilenumber,
            allocatedto: record.allocatedto,
          });
          return {
            success: !!response,
            recordId: record.HINDRANCE_TASK_UPDATE_POSTID,
            type: 'hindranceUpdate',
          };
        } catch (error) {
          console.error('Hindrance Task Update sync error:', error);
          return {
            success: false,
            recordId: record.HINDRANCE_TASK_UPDATE_POSTID,
            type: 'hindranceUpdate',
          };
        }
      });
    });

    // Execute all API calls in parallel (with batching to avoid overwhelming the server)
    const BATCH_SIZE = 5;
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < apiCalls.length; i += BATCH_SIZE) {
      const batch = apiCalls.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(batch.map(call => call()));

      results.forEach((result, index) => {
        // IMPORTANT: Only delete records if API call was successful
        // Failed records remain in table (syncstatus=0) for retry on next sync
        if (result.status === 'fulfilled' && result.value.success) {
          successCount++;
          const { recordId, type, detailIds, documentIds, grnbasicid, localtransid, documentRecordId } = result.value as any;
          try {
            // Delete record from POST table only after successful API sync
            if (type === 'followup') {
              deleteByKey('delete_tfubasic_post', [recordId]);
            } else if (type === 'escalation') {
              deleteByKey('delete_escalatemd_post', [recordId]);
            } else if (type === 'hindrance') {
              deleteByKey('delete_tallbasic_post', [recordId]);
              // Also delete related detail records only if basic record was successfully synced
              if (detailIds && detailIds.length > 0) {
                detailIds.forEach((detailId: string) => {
                  deleteByKey('delete_talltodetail_post', [detailId]);
                });
              }
            } else if (type === 'adhoc') {
              deleteByKey('delete_adhtcbasic_post', [recordId]);
            } else if (type === 'expense') {
              deleteSiteExpenseByKey('delete_expensesubmission_post', [recordId]);
              if (detailIds && detailIds.length > 0) {
                detailIds.forEach((detailId: string) => {
                  deleteSiteExpenseByKey('delete_expensesubmission_details_post', [detailId]);
                });
              }
              if (documentIds && documentIds.length > 0) {
                documentIds.forEach((documentId: string) => {
                  deleteSiteExpenseByKey('delete_expensesubmission_documents_post', [documentId]);
                });
              }
            } else if (type === 'unplanexpbasic') {
              deleteSiteExpenseByKey('delete_unplanexpbasic_post', [recordId]);
              deleteSiteExpenseByKey('delete_unplanexpbasic_details_post', [recordId]);
              if (documentIds && documentIds.length > 0) {
                documentIds.forEach((documentId: string) => {
                  deleteSiteExpenseByKey('delete_quotdocdetail_post', [documentId]);
                });
              }
            } else if (type === 'unplanexpbasicapproval') {
              deleteSiteExpenseByKey('delete_unplanexpbasic_approval_post', [recordId]);
            } else if (type === 'quotdocdetailapproval') {
              deleteSiteExpenseByKey('delete_quotdocdetail_approval_post', [recordId]);
            } else if (type === 'expensesubmissionapproval') {
              deleteSiteExpenseByKey('delete_expensesubmission_approval_post', [recordId]);
            } else if (type === 'qcEntry') {
              deleteByKey('delete_qcEntry_post', [recordId]);
              deleteByKey('delete_qcEntryDetails_post', [recordId]);
              deleteByKey('delete_qcEntryDocuments_post', [recordId]);
            } else if (type === 'directPurchaseApprove') {
              deleteByKey('delete_DirectPurchase_Approve_Post', [recordId]);
            } else if (type === 'grnApprovalDetail') {
              deleteByKey('delete_GRNApprovalDetail', [recordId]);
              if (grnbasicid) {
                deleteByKey('delete_GRNApprovalDetail_documents', [grnbasicid]);
              }
            } else if (type === 'directPurchase') {
              deleteByKey('delete_directpurchase_post', [recordId]);
              if (localtransid) {
                deleteByKey('delete_directpurchase_details_post', [localtransid]);
                deleteByKey('delete_directpurchase_documents_post', [localtransid]);
              }
            } else if (type === 'stockIssueRequest') {
              deleteByKey('delete_stockissuerequest_post', [recordId]);
              if (localtransid) {
                deleteByKey('delete_stockissuerequest_details_post', [localtransid]);
              }
            } else if (type === 'grn') {
              if ((result.value as any).isHold) {
                // Held GRN: pushed to the ERP but KEPT locally so it can be resumed.
                markHeldGrnSynced(recordId);
              } else {
                deleteByKey('delete_grn_post', [recordId]);
                if (localtransid) {
                  deleteByKey('delete_grn_details_post', [localtransid]);
                  deleteByKey('delete_grn_mesmdt_post', [localtransid]);
                  deleteByKey('delete_grn_mesmqc_post', [localtransid]);
                  deleteByKey('delete_grn_unloaddets_post', [localtransid]);
                  deleteByKey('delete_grn_documents_post', [localtransid]);
                }
              }
            } else if (type === 'tenderDepartment') {
              if (documentRecordId) {
                deleteTenderByKey('delete_tender_department_document', [recordId]);
              }
              deleteTenderByKey('delete_tender_department', [recordId]);
            } else if (type === 'tenderInternet') {
              if (documentRecordId) {
                deleteTenderByKey('delete_tender_internet_document', [recordId]);
              }
              deleteTenderByKey('delete_tender_internet', [recordId]);
            } else if (type === 'tenderNewspaper') {
              if (documentRecordId) {
                deleteTenderByKey('delete_tender_newspaper_document', [recordId]);
              }
              deleteTenderByKey('delete_tender_newspaper', [recordId]);
            } else if (type === 'tenderPortal') {
              if (documentRecordId) {
                deleteTenderByKey('delete_tender_portal_document', [recordId]);
              }
              deleteTenderByKey('delete_tender_portal', [recordId]);
            } else if (type === 'tenderApproval') {
              deleteTenderByKey('delete_tender_approval', [recordId]);
            } else if (type === 'hindranceTask') {
              deleteByKey('delete_hindrance_task_post', [recordId]);
              if (localtransid) {
                deleteByKey('delete_hindrance_task_document_post', [localtransid]);
              }
            } else if (type === 'hindranceUpdate') {
              deleteByKey('delete_hindrance_task_update_post', [recordId]);
            }
          } catch (deleteError) {
            console.error('Error deleting record after successful sync:', deleteError);
            // Even if delete fails, we count it as success since API call succeeded
          }
        } else {
          // API call failed or was rejected - DO NOT DELETE, keep record in table for retry
          failCount++;
          if (result.status === 'rejected') {
            console.error('API call rejected - record kept in table:', result.reason);
          } else if (result.status === 'fulfilled' && !result.value.success) {
            console.error('API call returned failure - record kept in table:', result.value.recordId, result.value.type);
          }
        }
      });

      setSyncStatus(`Synced ${Math.min(i + BATCH_SIZE, apiCalls.length)}/${apiCalls.length} records...`);
    }

    setSyncStatus(`Sync completed: ${successCount} succeeded, ${failCount} failed`);
  } catch (error) {
    console.error('Force sync error:', error);
    setSyncStatus('Sync failed. Please try again.');
  } finally {
    forceSyncInFlight = false;
    setTimeout(() => setSyncStatus(''), 3000);
  }
}

export default runForceSync;
