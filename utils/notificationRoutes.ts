export const getRouteFromData = (data: any, user?: any) => {
  console.log("ROUTE DATA >>>", data);

  const masterId =
    data.recordId ||
    data.dpbasicId ||
    data.DPBASICID ||
    data.expenseId;
console.log("MASTER ID >>>", masterId);
  if (!masterId) return null;

  const table = String(data.tableName || "")
    .toLowerCase()
    .trim();

  // ✅ USE MASTER ID
  const id = String(masterId);

  // ADHOC TASK
  if (
    table === "adhoc" ||
    table === "adhoc task"
  ) {
    return {
      pathname: "/(billtrack)/(tasks)/TaskDetail",
      params: {
        taskId: id,
        type: "adhoc",
      },
    };
  }

  // HINDRANCE TASK
  if (
    table === "task" ||
    table === "hindrance task"
  ) {
    return {
      pathname: "/(billtrack)/(tasks)/TaskDetail",
      params: {
        taskId: id,
        type: "hindrance",
      },
    };
  }

  // BILLS
  if (
    table === "bill" ||
    table.includes("bill")
  ) {
    return {
      pathname: "/(billtrack)/(bills)/BillDetail",
      params: {
        billId: id,
      },
    };
  }

  // EXPENSE APPROVAL
  if (
    table === "expense" ||
    table.includes("expense")
  ) {
    return {
      pathname:
        "/(site-expense)/(expenses)/ExpenseApprovalDetail",
      params: {
        expenseId: id,
        billNo: data.billNo || "",
      },
    };
  }

  // BUDGET REQUEST
  if (
    table === "budget request" ||
    table === "budget approval" ||
    table === "site expense budget request" ||
    table === "dpappdetail" ||
    table.includes("budget")
  ) {
    return {
      pathname:
        "/(site-expense)/(budget)/BudgetApprovalDetail",
      params: {
        UNPLANEXPBASICID: id,
        DOCID: data.billNo || "",
        Status: data.Status || data.status || "PENDING",
        FIRSTNAME:
          data.FIRSTNAME ||
          data.firstname ||
          "",
        userrole: user?.rolename || "",
      },
    };
  }

  console.log("❌ No route matched for table:", table);

  return null;
};