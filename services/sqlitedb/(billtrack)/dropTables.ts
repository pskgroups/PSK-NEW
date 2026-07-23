export const dropTablesSQL = `

DROP TABLE IF EXISTS changelog;
DROP TABLE IF EXISTS projecttype;
DROP TABLE IF EXISTS projectmast;
DROP TABLE IF EXISTS projbillmast;
DROP TABLE IF EXISTS taskflowcore;
DROP TABLE IF EXISTS tfubasic;
DROP TABLE IF EXISTS tallbasic;
DROP TABLE IF EXISTS talltodetail;
DROP TABLE IF EXISTS billtargetcore;
DROP TABLE IF EXISTS mopbasic;
DROP TABLE IF EXISTS billrecbasic;

DROP INDEX IF EXISTS idx_projectmast_type;
DROP INDEX IF EXISTS idx_billtarget_proj;
DROP INDEX IF EXISTS idx_tfubasic_taskflow;
DROP INDEX IF EXISTS idx_talltodetail_basic;
`;