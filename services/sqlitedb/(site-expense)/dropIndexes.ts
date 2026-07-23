export const dropIndexesSQL = `

/*DPBASIC INDEXES*/
DROP INDEX IF EXISTS idx_dpbasic_pm;
DROP INDEX IF EXISTS idx_dpbasic_pm_role_pending_expenses;
DROP INDEX IF EXISTS idx_dpappdetail_pm_role_pending_expenses;
DROP INDEX IF EXISTS idx_budgetsubcat_pm_role_pending_expenses;
DROP INDEX IF EXISTS idx_budgetcat_pm_role_pending_expenses;
DROP INDEX IF EXISTS idx_prjuserdetail_pm_role_pending_expenses;
DROP INDEX IF EXISTS idx_euser_pm_role_pending_expenses;
DROP INDEX IF EXISTS idx_dpbasic_transid_cancelled;
DROP INDEX IF EXISTS idx_dpbasic_projid;
DROP INDEX IF EXISTS idx_dpbasic_expcat_budgetcat;
DROP INDEX IF EXISTS idx_dpbasic_approvalstatus;

`;