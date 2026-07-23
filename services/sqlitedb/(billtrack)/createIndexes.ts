export const createIndexesSQL = `
CREATE INDEX IF NOT EXISTS idx_projectmast_type
  ON PROJECTMAST (PROJECTTYPE);

CREATE INDEX IF NOT EXISTS idx_billtarget_proj
  ON BILLTARGETCORE (PROJID);

CREATE INDEX IF NOT EXISTS idx_tfubasic_taskflow
  ON TFUBASIC (TASKFLOWCOREID);

CREATE INDEX IF NOT EXISTS idx_talltodetail_basic
  ON TALLTODETAIL (TALLBASICID);

  -- grnbasic (core query + ordering)
CREATE INDEX IF NOT EXISTS idx_grnbasic_main
ON grnbasic (is_cancelled, projid, docdate, docid, grnbasicid);

-- grndetail (subqueries)
CREATE INDEX IF NOT EXISTS idx_grndetail_grn
ON grndetail (GRNBASICID, REFDNO, ITEMID);

-- project/user mapping
CREATE INDEX IF NOT EXISTS idx_prjuser_user_lc
ON prjuserdetail (projectmastid, usercreid);

-- joins
CREATE INDEX IF NOT EXISTS idx_projectmast_id
ON projectmast (projectmastid);

CREATE INDEX IF NOT EXISTS idx_partymast_id
ON partymast (partymastid);

CREATE INDEX IF NOT EXISTS idx_euser_username
ON euser (username);

-- Invoice Matching indexes
CREATE INDEX IF NOT EXISTS idx_pbillbasic_main
ON pbillbasic (is_cancelled, projid, transid, docid, pbillbasicid);

CREATE INDEX IF NOT EXISTS idx_pbilldetail_basic
ON pbilldetail (pbillbasicid, itemid, poupdateid);

CREATE INDEX IF NOT EXISTS idx_podetail_main
ON podetail (podetailid, pobasicid, itemid);
`;

