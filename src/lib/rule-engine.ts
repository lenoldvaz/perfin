interface Condition {
  field: "merchant" | "description" | "amount" | "currency" | "account";
  operator: "contains" | "not_contains" | "equals" | "gt" | "lt" | "regex";
  value: string;
}

interface Rule {
  id: string;
  conditions: { logic: "AND" | "OR"; items: Condition[] };
  categoryId: string | null;
  tagIds: string[];
  autoApply: boolean;
}

interface Transaction {
  id: string;
  merchantName: string | null;
  description: string;
  amount: number | string;
  currency: string;
  accountId: string;
}

function testCondition(condition: Condition, tx: Transaction): boolean {
  let fieldValue = "";
  switch (condition.field) {
    case "merchant": fieldValue = tx.merchantName?.toLowerCase() ?? tx.description.toLowerCase(); break;
    case "description": fieldValue = tx.description.toLowerCase(); break;
    case "amount": fieldValue = String(Math.abs(Number(tx.amount))); break;
    case "currency": fieldValue = tx.currency; break;
    case "account": fieldValue = tx.accountId; break;
  }

  const target = condition.value.toLowerCase();

  switch (condition.operator) {
    case "contains": return fieldValue.includes(target);
    case "not_contains": return !fieldValue.includes(target);
    case "equals": return fieldValue === target;
    case "gt": return Number(fieldValue) > Number(condition.value);
    case "lt": return Number(fieldValue) < Number(condition.value);
    case "regex": try { return new RegExp(condition.value, "i").test(fieldValue); } catch { return false; }
    default: return false;
  }
}

export function matchesRule(rule: Rule, tx: Transaction): boolean {
  const { logic, items } = rule.conditions;
  if (!items?.length) return false;
  if (logic === "AND") return items.every((c) => testCondition(c, tx));
  return items.some((c) => testCondition(c, tx));
}
