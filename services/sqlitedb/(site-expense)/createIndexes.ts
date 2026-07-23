export const createIndexesSQL = `
/*DPBASIC INDEXES*/

CREATE INDEX IF NOT EXISTS idx_dpbasic_pm
ON dpbasic (transid, is_cancelled, projid);

CREATE INDEX IF NOT EXISTS idx_dpbasic_pm_role_pending_expenses
ON dpbasic (dpbasicid, projid, expcat, budgetcat, created_by, transid, is_cancelled, created_on);

CREATE INDEX IF NOT EXISTS idx_dpappdetail_pm_role_pending_expenses
ON dpappdetail (dpbasicid, arolename, vstatus);

CREATE INDEX IF NOT EXISTS idx_budgetsubcat_pm_role_pending_expenses
ON budgetsubcat (budgetsubcatid);

CREATE INDEX IF NOT EXISTS idx_budgetcat_pm_role_pending_expenses
ON budgetcat (budgetcatid);

CREATE INDEX IF NOT EXISTS idx_prjuserdetail_pm_role_pending_expenses
ON prjuserdetail (projectmastid,(lower(usercreid)));

CREATE INDEX IF NOT EXISTS idx_euser_pm_role_pending_expenses
ON euser (lower(username));

CREATE INDEX IF NOT EXISTS idx_dpbasic_transid_cancelled 
    ON dpbasic(transid, is_cancelled);

CREATE INDEX IF NOT EXISTS idx_dpbasic_projid 
    ON dpbasic(projid);

CREATE INDEX IF NOT EXISTS idx_dpbasic_expcat_budgetcat 
    ON dpbasic(expcat, budgetcat);

CREATE INDEX IF NOT EXISTS idx_dpbasic_approvalstatus 
    ON dpbasic(approvalstatus);


/*DPAPPDETAIL INDEXES*/

CREATE INDEX IF NOT EXISTS idx_dpappdetail_pm
ON dpappdetail (dpbasicid, arolename, vstatus);

CREATE INDEX IF NOT EXISTS idx_dpappdetail_dpbasicid_arolename 
    ON dpappdetail(dpbasicid, arolename);

CREATE INDEX IF NOT EXISTS idx_dpappdetail_vstatus 
    ON dpappdetail(vstatus);

/* Query-specific indexes for select_pm_role_expense_counts */
CREATE INDEX IF NOT EXISTS idx_dpappdetail_role_dpbasic_seq_status
    ON dpappdetail(arolename, dpbasicid, appsequence, vstatus);

CREATE INDEX IF NOT EXISTS idx_dpappdetail_dpbasic_seq_status
    ON dpappdetail(dpbasicid, appsequence, vstatus);

CREATE INDEX IF NOT EXISTS idx_projectmast_acc_work_project
    ON projectmast(acccenter, workstatus, projectmastid);



/*DPDETAIL INDEXES*/

CREATE INDEX IF NOT EXISTS idx_dpdetail_dpbasicid 
    ON dpdetail(dpbasicid);

CREATE INDEX IF NOT EXISTS idx_dpdetail_dpbasicid_eitemid
    ON dpdetail(dpbasicid, eitemid);

/*PROJECT + USER ACCESS INDEXES*/
CREATE INDEX IF NOT EXISTS idx_projectmast_acc_work
    ON projectmast(acccenter, workstatus);

CREATE INDEX IF NOT EXISTS idx_projectmast_projid
    ON projectmast(projid);

CREATE INDEX IF NOT EXISTS idx_prjuserdetail_project_user_lc
    ON prjuserdetail(projectmastid, lower(usercreid));

CREATE INDEX IF NOT EXISTS idx_euser_username_lc
    ON euser(lower(username));

CREATE INDEX IF NOT EXISTS idx_euser_firstname_lc
    ON euser(lower(firstname));

/*DPBASIC QUERY PATH INDEXES*/
CREATE INDEX IF NOT EXISTS idx_dpbasic_docdate
    ON dpbasic(docdate);

CREATE INDEX IF NOT EXISTS idx_dpbasic_created_on
    ON dpbasic(created_on);

CREATE INDEX IF NOT EXISTS idx_dpbasic_created_by_lc
    ON dpbasic(lower(created_by));

CREATE INDEX IF NOT EXISTS idx_dpbasic_filter_pack
    ON dpbasic(transid, is_cancelled, projid, budgetcat, expcat, docdate);

/*DPAPPDETAIL WORKFLOW INDEXES*/
CREATE INDEX IF NOT EXISTS idx_dpappdetail_dpbasic_seq
    ON dpappdetail(dpbasicid, appsequence);

CREATE INDEX IF NOT EXISTS idx_dpappdetail_dpbasic_status_seq
    ON dpappdetail(dpbasicid, vstatus, appsequence);

CREATE INDEX IF NOT EXISTS idx_dpappdetail_arolename_status_seq
    ON dpappdetail(arolename, vstatus, appsequence);

CREATE INDEX IF NOT EXISTS idx_dpappdetail_dpbasic_arolename_seq
    ON dpappdetail(dpbasicid, arolename, appsequence);

/*MASTER LOOKUP INDEXES*/
CREATE INDEX IF NOT EXISTS idx_budgetsubcat_budgetcatid
    ON budgetsubcat(budgetcatid);

CREATE INDEX IF NOT EXISTS idx_budgetcat_budgettype
    ON budgetcat(budgettype);

/*UNPLAN EXPENSE FLOW INDEXES*/
CREATE INDEX IF NOT EXISTS idx_unplanexpbasic_cancel_proj_expdate
    ON unplanexpbasic(is_cancelled, projid, expdate);

CREATE INDEX IF NOT EXISTS idx_unplanexpbasic_created_by_lc
    ON unplanexpbasic(lower(created_by));

CREATE INDEX IF NOT EXISTS idx_unplanexpdetail_unplanexpbasicid
    ON unplanexpdetail(unplanexpbasicid);

CREATE INDEX IF NOT EXISTS idx_unplanexpdetail_category_subcat
    ON unplanexpdetail(expcategory, expsubcat);

CREATE INDEX IF NOT EXISTS idx_unexpappdetail_basic_role_seq_status
    ON unexpappdetail(unplanexpbasicid, arolename, appsequence, vstatus);

CREATE INDEX IF NOT EXISTS idx_unexpappdetail_role_status
    ON unexpappdetail(arolename, vstatus);

/*FUND TRANSFER INDEXES*/
CREATE INDEX IF NOT EXISTS idx_unplanhaptransbasic_proj_docdate_cancel
    ON unplanhaptransbasic(projid, docdate, is_cancelled);

CREATE INDEX IF NOT EXISTS idx_unplanhaptransdetail_basic_req
    ON unplanhaptransdetail(unplanhaptransbasicid, requestno);

CREATE INDEX IF NOT EXISTS idx_unplanhaptransdetail_sebr
    ON unplanhaptransdetail(sebrwdetailid);

/*OTHER HEAVILY USED TABLES*/
CREATE INDEX IF NOT EXISTS idx_pettybillcore_proj_docdate_cancel
    ON pettybillcore(projid, docdate, is_cancelled);

CREATE INDEX IF NOT EXISTS idx_boqcore_proj_boqun_cancel
    ON boqcore(projid, boqun, is_cancelled);

CREATE INDEX IF NOT EXISTS idx_tenderboqbasic_projid_cancel
    ON tenderboqbasic(projid, is_cancelled);

CREATE INDEX IF NOT EXISTS idx_tenderboqdetail_basic
    ON tenderboqdetail(tenderboqbasicid);

CREATE INDEX IF NOT EXISTS idx_grnbasic_proj_party_docdate_cancel
    ON grnbasic(projid, partyid, docdate, is_cancelled);

CREATE INDEX IF NOT EXISTS idx_grndetail_grn_item
    ON grndetail(grnbasicid, itemid);

CREATE INDEX IF NOT EXISTS idx_partymast_partyid
    ON partymast(partyid);

CREATE INDEX IF NOT EXISTS idx_partymast_accountname
    ON partymast(accountname);

CREATE INDEX IF NOT EXISTS idx_itemmaster_itemid_upper
    ON itemmaster(upper(itemid));

CREATE INDEX IF NOT EXISTS idx_rpdetailsnew_main_keys
    ON rpdetailsnew(maindocid, branchid, partyname, projid);

CREATE INDEX IF NOT EXISTS idx_rpdetailsnew_docdate_cancel
    ON rpdetailsnew(docdate, is_cancelled);

CREATE INDEX IF NOT EXISTS idx_quotdocdetail_unplanexpbasicid
    ON quotdocdetail(unplanexpbasicid);

`;

