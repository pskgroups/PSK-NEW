/**
 * API Endpoints - Centralized endpoint definitions
 */


export const ENDPOINTS = {

    // Login
    LOGIN: '/rest/api/login',
    
    LOGOUT:'/rest/api/logout',
    // user access
    USER_ACCESS: (email: string) => `/rest/api/v1/getuserrole?mobusername=${email}`,

    // Auth
    // CHANGELOG: '/changelog',
    // CHANGELOG: '/changelogtest',
    CHANGELOG: '/module/changelog',

    // Fetch Records
    FETCH_RECORDS: '/fetch-records',

    // Acknowledge
    ACKNOWLEDGE: '/acknowledge-sync',

    //Task Followup Status Update
    TASK_FOLLOWUP_STATUS_UPDATE: '/avt/api/v2/update-status',

    //Escalation MD
    ESCALATION_MD: '/avt/api/v2/escalate-md',

    //Hindrance Task Create:
    HINDRA_TASK_CREATE: '/avt/api/v2/task-create',

    //Hindrance Task Update:
    HINDRA_TASK_UPDATE: '/avt/api/v2/create-hindrance',

    //Adhoc Task Create:
    ADHOC_TASK_CREATE: '/avt/api/v2/create-adhoc',

    //Document Upload:
    DOCUMENT_UPLOAD: '/rest/api/files/upload?collection=griduploadcollection',

    //Document View:
    DOCUMENT_VIEW: (id: string) => `/rest/api/files/view/${id}?collection=griduploadcollection`,

    //Document Download:
    DOCUMENT_DOWNLOAD: (id: string) => `/rest/api/files/download${id}?collection=griduploadcollection`,

    //Mobile Notification Read Status Update:
    MOBILE_NOTIFICATION_READ_STATUS_UPDATE: '/avt/api/v2/read-notification',

    //Mobile Notification Delete:
    MOBILE_NOTIFICATION_DELETE: '/avt/api/v2/delete-notification',

    //Inventory QualityInspection Entry:
    QUALITY_INSPECTION_ENTRY: '/avt/api/v2/create-qc',

    //Direct Purchase New Entry:
    DIRECT_PURCHASE_NEW_ENTRY: '/avt/api/v2/create-dp',

    //Direct Purchase Approve:
    DIRECT_PURCHASE_APPROVE: '/avt/api/v2/update-dp-approval',

    //GRN Creation:
    GRN_CREATION: '/avt/api/v2/create-grn',

    //Vahaan API:
    VAHAN_API: '/AuvitServiceApi/api/v1',

    //Stock Issue:
    STOCK_ISSUE: '/avt/api/v2/create-issues',

    //Vahaan Consumption Track API:
    VAHAN_CONSUMPTION_TRACK: '/avt/api/v2/track-vapi',

    //STOCK_ISSUE_REQUEST
    STOCK_ISSUE_REQUEST: '/avt/api/v2/create-omr',

    //STOCK_ISSUE_REQUEST_APPROVAL
    STOCK_ISSUE_APPROVAL_DETAIL_API: '/avt/api/v2/update-mr-approval',

    //STOCK_ISSUE_PARTIAL_APPROVAL_DETAIL_API
    STOCK_ISSUE_PARTIAL_APPROVAL_DETAIL_API: '/avt/api/v2/update-partial-omr',

    //GRN Approve:
    GRN_APPROVE: '/avt/api/v2/update-grn-approval',

    //Vehicle RC Detail:
    CREATE_RC_DETAIL: '/avt/api/v2/create-rc-detail',

    //Tender Notice:
    TENDER_NOTICE: '/avt/api/v2/create-tender-notice',

    //Tender Approval:
    TENDER_APPROVAL: '/avt/api/v2/update-tender-approval',

    // PUSH_NOTIFICATION   
    REGISTER_PUSH_TOKEN: '/api/dev/register-push-token',

    // Create Vehicle History
    CREATE_VEHICLE_HISTORY: '/avt/api/v2/create-vehicle-history',

    // Site Expenses - Expense Submission API
    SITE_EXPENSES: '/avt/api/v2/create-dp',

    // Site Expenses - Budget Request API
    SITE_EXPENSE_BUDGET_REQUEST: '/avt/api/v2/create-upse-request',

    UPDATE_UPSE_REQUEST: '/avt/api/v2/update-upse-request',

    UPDATE_UPSE_EXPBASIC: '/avt/api/v2/update-upse-expbasic',

    UPDATE_UPSE_EXPDET: '/avt/api/v2/update-upse-expdet',

    BUDGET_QUOTATION_APPROVAL: '/avt/api/v2/update-quot-doc',

    PO_FOLLOW_UP_DETAIL: '/avt/api/v2/create-sup-followup',

};