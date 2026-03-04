const STORAGE_KEY = "forge.step1.models.v1";
const RULESET_STORAGE_KEY = "forge.step2.rulesets.v1";

const FIELD_TYPES = ["string", "number", "boolean", "date", "array<string>", "array<number>", "object"];

const defaultModels = {
  PatientInfo: {
    description: "Core demographics and enrollment fields for each patient/member.",
    fields: [
      { name: "patientId", type: "string", required: true, description: "Unique patient identifier" },
      { name: "memberId", type: "string", required: false, description: "Health plan member ID" },
      { name: "firstName", type: "string", required: true, description: "Patient first name" },
      { name: "lastName", type: "string", required: true, description: "Patient last name" },
      { name: "dateOfBirth", type: "date", required: true, description: "Date of birth" },
      { name: "gender", type: "string", required: true, description: "Administrative gender value" },
      { name: "active", type: "boolean", required: true, description: "Active enrollment/member flag" }
    ]
  },
  ClaimInfo: {
    description: "Medical and pharmacy claim fields used by quality and gap-in-care logic.",
    fields: [
      { name: "claimId", type: "string", required: true, description: "Unique claim identifier" },
      { name: "patientId", type: "string", required: true, description: "Links claim to patient" },
      { name: "claimType", type: "string", required: true, description: "medical or pharmacy" },
      { name: "claimStatus", type: "string", required: true, description: "Current claim state" },
      { name: "serviceStartDate", type: "date", required: true, description: "Service begin date" },
      { name: "diagnosisCodes", type: "array<string>", required: false, description: "Diagnosis code list" },
      { name: "procedureCodes", type: "array<string>", required: false, description: "Procedure code list" }
    ]
  },
  DrugInfo: {
    description: "Drug catalog fields used to evaluate therapy and adherence rules.",
    fields: [
      { name: "drugId", type: "string", required: true, description: "Internal drug ID" },
      { name: "codeSystem", type: "string", required: true, description: "NDC, RxNorm, etc." },
      { name: "code", type: "string", required: true, description: "Drug code in selected system" },
      { name: "genericName", type: "string", required: true, description: "Generic name" },
      { name: "therapeuticClass", type: "string", required: false, description: "Drug class category" },
      { name: "maintenanceDrug", type: "boolean", required: false, description: "Long-term maintenance drug flag" }
    ]
  }
};

const sampleDataByModel = {
  PatientInfo: [
    { patientId: "P1001", firstName: "Ava", lastName: "Turner", dateOfBirth: "1948-10-11", gender: "female", active: true },
    { patientId: "P1002", firstName: "James", lastName: "Reed", dateOfBirth: "1978-02-03", gender: "male", active: true },
    { patientId: "P1003", firstName: "Mary", lastName: "Cole", dateOfBirth: "1952-07-22", gender: "female", active: false },
    { patientId: "P1004", firstName: "Noah", lastName: "Cross", dateOfBirth: "1990-05-30", gender: "male", active: true }
  ],
  ClaimInfo: [
    { claimId: "C90001", patientId: "P1001", claimType: "medical", claimStatus: "paid", serviceStartDate: "2026-01-15" },
    { claimId: "C90002", patientId: "P1002", claimType: "medical", claimStatus: "denied", serviceStartDate: "2026-02-06" },
    { claimId: "C90003", patientId: "P1003", claimType: "pharmacy", claimStatus: "paid", serviceStartDate: "2026-02-18" }
  ],
  DrugInfo: [
    { drugId: "D5001", codeSystem: "NDC", code: "00093-7424-56", genericName: "metformin", therapeuticClass: "Biguanide", maintenanceDrug: true },
    { drugId: "D5002", codeSystem: "RxNorm", code: "617314", genericName: "atorvastatin", therapeuticClass: "HMG-CoA Reductase Inhibitor", maintenanceDrug: true },
    { drugId: "D5003", codeSystem: "NDC", code: "00054-4187-25", genericName: "amoxicillin", therapeuticClass: "Penicillin", maintenanceDrug: false }
  ]
};

const stepTabs = [...document.querySelectorAll(".step-tab")];
const pageSubtitle = document.getElementById("pageSubtitle");
const step1View = document.getElementById("step1View");
const step2View = document.getElementById("step2View");

const modelTabs = [...document.querySelectorAll(".model-tab")];
const modelTitle = document.getElementById("modelTitle");
const modelDescription = document.getElementById("modelDescription");
const fieldsTableBody = document.getElementById("fieldsTableBody");
const addFieldForm = document.getElementById("addFieldForm");
const exportBtn = document.getElementById("exportBtn");
const resetBtn = document.getElementById("resetBtn");
const confirmDialog = document.getElementById("confirmDialog");
const confirmMessage = document.getElementById("confirmMessage");
const cancelDelete = document.getElementById("cancelDelete");
const confirmDelete = document.getElementById("confirmDelete");

const ruleForm = document.getElementById("ruleForm");
const ruleNameInput = document.getElementById("ruleName");
const ruleModelSelect = document.getElementById("ruleModel");
const ruleLogicSelect = document.getElementById("ruleLogic");
const addConditionBtn = document.getElementById("addConditionBtn");
const conditionsContainer = document.getElementById("conditionsContainer");
const runRuleBtn = document.getElementById("runRuleBtn");
const newRuleBtn = document.getElementById("newRuleBtn");
const rulesList = document.getElementById("rulesList");
const resultSummary = document.getElementById("resultSummary");
const resultTableWrap = document.getElementById("resultTableWrap");

let activeStep = "step1";
let selectedModel = "PatientInfo";
let pendingDelete = null;
let models = loadModels();
let ruleSets = loadRuleSets();
let activeRuleId = null;

function loadModels() {
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (!cached) {
      return structuredClone(defaultModels);
    }
    const parsed = JSON.parse(cached);
    for (const modelName of Object.keys(defaultModels)) {
      if (!parsed[modelName] || !Array.isArray(parsed[modelName].fields)) {
        return structuredClone(defaultModels);
      }
    }
    return parsed;
  } catch {
    return structuredClone(defaultModels);
  }
}

function saveModels() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(models));
}

function loadRuleSets() {
  try {
    const cached = localStorage.getItem(RULESET_STORAGE_KEY);
    if (!cached) {
      return [];
    }
    const parsed = JSON.parse(cached);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed;
  } catch {
    return [];
  }
}

function saveRuleSets() {
  localStorage.setItem(RULESET_STORAGE_KEY, JSON.stringify(ruleSets));
}

function switchStep(step) {
  activeStep = step;
  stepTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.step === step);
  });

  const isStep1 = step === "step1";
  step1View.classList.toggle("active", isStep1);
  step2View.classList.toggle("active", !isStep1);
  pageSubtitle.textContent = isStep1
    ? "Step 1: Define and maintain data models used for clinical rules."
    : "Step 2: Build rule sets from models and execute them against records.";
}

function renderModelTabs() {
  modelTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.model === selectedModel);
  });
}

function renderFields() {
  const model = models[selectedModel];
  modelTitle.textContent = selectedModel;
  modelDescription.textContent = model.description;

  fieldsTableBody.innerHTML = "";

  model.fields.forEach((field, index) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    const nameInput = document.createElement("input");
    nameInput.value = field.name;
    nameInput.setAttribute("aria-label", `Field name ${index + 1}`);
    nameInput.addEventListener("change", (event) => {
      updateField(index, "name", event.target.value.trim());
    });
    nameCell.appendChild(nameInput);

    const typeCell = document.createElement("td");
    const typeSelect = document.createElement("select");
    FIELD_TYPES.forEach((type) => {
      const option = document.createElement("option");
      option.value = type;
      option.textContent = type;
      option.selected = field.type === type;
      typeSelect.appendChild(option);
    });
    typeSelect.addEventListener("change", (event) => {
      updateField(index, "type", event.target.value);
    });
    typeCell.appendChild(typeSelect);

    const reqCell = document.createElement("td");
    reqCell.className = "checkbox-cell";
    const reqInput = document.createElement("input");
    reqInput.type = "checkbox";
    reqInput.checked = field.required;
    reqInput.setAttribute("aria-label", `Required toggle ${field.name}`);
    reqInput.addEventListener("change", (event) => {
      updateField(index, "required", event.target.checked);
    });
    reqCell.appendChild(reqInput);

    const descCell = document.createElement("td");
    const descInput = document.createElement("input");
    descInput.value = field.description ?? "";
    descInput.setAttribute("aria-label", `Description for ${field.name}`);
    descInput.addEventListener("change", (event) => {
      updateField(index, "description", event.target.value.trim());
    });
    descCell.appendChild(descInput);

    const actionCell = document.createElement("td");
    const actionWrap = document.createElement("div");
    actionWrap.className = "actions";

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "danger-btn small";
    deleteBtn.type = "button";
    deleteBtn.addEventListener("click", () => askDeleteField(index, field.name));
    actionWrap.appendChild(deleteBtn);

    actionCell.appendChild(actionWrap);

    row.appendChild(nameCell);
    row.appendChild(typeCell);
    row.appendChild(reqCell);
    row.appendChild(descCell);
    row.appendChild(actionCell);

    fieldsTableBody.appendChild(row);
  });
}

function updateField(index, key, value) {
  if (key === "name" && !value) {
    alert("Field name cannot be empty.");
    renderFields();
    return;
  }
  models[selectedModel].fields[index][key] = value;
  saveModels();
  renderFields();
  if (activeStep === "step2") {
    refreshConditionFieldOptions();
  }
}

function addField(field) {
  const existing = models[selectedModel].fields;
  const duplicate = existing.some((f) => f.name.toLowerCase() === field.name.toLowerCase());
  if (duplicate) {
    alert(`Field '${field.name}' already exists in ${selectedModel}.`);
    return;
  }

  existing.push(field);
  saveModels();
  renderFields();
  if (activeStep === "step2") {
    refreshConditionFieldOptions();
  }
}

function askDeleteField(index, fieldName) {
  pendingDelete = { index, fieldName };
  confirmMessage.textContent = `Delete field '${fieldName}' from ${selectedModel}?`;
  confirmDialog.showModal();
}

function deletePendingField() {
  if (!pendingDelete) {
    return;
  }
  models[selectedModel].fields.splice(pendingDelete.index, 1);
  pendingDelete = null;
  saveModels();
  renderFields();
  if (activeStep === "step2") {
    refreshConditionFieldOptions();
  }
}

function getRuleFields(modelName) {
  const fields = [...models[modelName].fields];
  if (modelName === "PatientInfo") {
    const hasDob = fields.some((field) => field.name === "dateOfBirth");
    const hasAge = fields.some((field) => field.name === "age");
    if (hasDob && !hasAge) {
      fields.push({ name: "age", type: "number", required: false, description: "Derived from dateOfBirth" });
    }
  }
  return fields;
}

function getOperatorsForFieldType(fieldType) {
  if (fieldType === "number" || fieldType === "date") {
    return ["==", "!=", ">", ">=", "<", "<="];
  }
  if (fieldType === "boolean") {
    return ["==", "!="];
  }
  if (fieldType.startsWith("array")) {
    return ["contains", "not_contains"];
  }
  return ["==", "!=", "contains", "starts_with", "ends_with"];
}

function addConditionRow(condition = null) {
  const modelName = ruleModelSelect.value;
  const modelFields = getRuleFields(modelName);

  if (modelFields.length === 0) {
    alert("This model has no fields. Add fields in Step 1 first.");
    return;
  }

  const initialField = condition?.field || modelFields[0].name;
  const fieldMeta = modelFields.find((f) => f.name === initialField) || modelFields[0];
  const initialOperator = condition?.operator || getOperatorsForFieldType(fieldMeta.type)[0];

  const row = document.createElement("div");
  row.className = "condition-row";

  const fieldLabel = document.createElement("label");
  fieldLabel.textContent = "Field";
  const fieldSelect = document.createElement("select");
  fieldSelect.className = "condition-field";
  modelFields.forEach((field) => {
    const option = document.createElement("option");
    option.value = field.name;
    option.textContent = `${field.name} (${field.type})`;
    option.selected = field.name === initialField;
    fieldSelect.appendChild(option);
  });
  fieldLabel.appendChild(fieldSelect);

  const operatorLabel = document.createElement("label");
  operatorLabel.textContent = "Operator";
  const operatorSelect = document.createElement("select");
  operatorSelect.className = "condition-operator";
  getOperatorsForFieldType(fieldMeta.type).forEach((op) => {
    const option = document.createElement("option");
    option.value = op;
    option.textContent = op;
    option.selected = op === initialOperator;
    operatorSelect.appendChild(option);
  });
  operatorLabel.appendChild(operatorSelect);

  const valueLabel = document.createElement("label");
  valueLabel.textContent = "Value";
  const valueInput = document.createElement("input");
  valueInput.className = "condition-value";
  valueInput.placeholder = "Enter comparison value";
  valueInput.value = condition?.value ?? "";
  valueLabel.appendChild(valueInput);

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "danger-btn small";
  deleteBtn.textContent = "Remove";
  deleteBtn.addEventListener("click", () => {
    row.remove();
    if (conditionsContainer.children.length === 0) {
      addConditionRow();
    }
  });

  fieldSelect.addEventListener("change", () => {
    const selectedField = modelFields.find((field) => field.name === fieldSelect.value) || modelFields[0];
    operatorSelect.innerHTML = "";
    getOperatorsForFieldType(selectedField.type).forEach((op) => {
      const option = document.createElement("option");
      option.value = op;
      option.textContent = op;
      operatorSelect.appendChild(option);
    });
  });

  row.appendChild(fieldLabel);
  row.appendChild(operatorLabel);
  row.appendChild(valueLabel);
  row.appendChild(deleteBtn);
  conditionsContainer.appendChild(row);
}

function collectConditionsFromForm() {
  const conditions = [];
  const rows = [...conditionsContainer.querySelectorAll(".condition-row")];

  for (const row of rows) {
    const field = row.querySelector(".condition-field")?.value;
    const operator = row.querySelector(".condition-operator")?.value;
    const value = row.querySelector(".condition-value")?.value?.trim();

    if (!field || !operator) {
      continue;
    }

    if (value === undefined || value === "") {
      alert("Each condition must include a value.");
      return null;
    }

    conditions.push({ field, operator, value });
  }

  return conditions;
}

function coerceValue(raw, fieldType) {
  if (fieldType === "number") {
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (fieldType === "boolean") {
    const normalized = String(raw).toLowerCase();
    if (normalized === "true") {
      return true;
    }
    if (normalized === "false") {
      return false;
    }
    return null;
  }
  if (fieldType === "date") {
    const ts = Date.parse(String(raw));
    return Number.isNaN(ts) ? null : ts;
  }
  return String(raw);
}

function calculateAgeFromDob(dateOfBirth) {
  const dobTs = Date.parse(dateOfBirth);
  if (Number.isNaN(dobTs)) {
    return null;
  }
  const today = new Date();
  const dob = new Date(dobTs);
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

function getRecordFieldValue(record, modelName, fieldName) {
  if (modelName === "PatientInfo" && fieldName === "age") {
    const derivedAge = calculateAgeFromDob(record.dateOfBirth);
    if (derivedAge !== null) {
      return derivedAge;
    }
    if (typeof record.age === "number") {
      return record.age;
    }
    return null;
  }
  return record[fieldName];
}

function evaluateCondition(left, operator, right) {
  if (left === null || left === undefined || right === null || right === undefined) {
    return false;
  }

  if (Array.isArray(left)) {
    const leftList = left.map((item) => String(item).toLowerCase());
    const rightValue = String(right).toLowerCase();
    if (operator === "contains") {
      return leftList.some((item) => item.includes(rightValue));
    }
    if (operator === "not_contains") {
      return !leftList.some((item) => item.includes(rightValue));
    }
    return false;
  }

  const leftString = String(left).toLowerCase();
  const rightString = String(right).toLowerCase();

  switch (operator) {
    case "==":
      return left === right;
    case "!=":
      return left !== right;
    case ">":
      return left > right;
    case ">=":
      return left >= right;
    case "<":
      return left < right;
    case "<=":
      return left <= right;
    case "contains":
      return leftString.includes(rightString);
    case "not_contains":
      return !leftString.includes(rightString);
    case "starts_with":
      return leftString.startsWith(rightString);
    case "ends_with":
      return leftString.endsWith(rightString);
    default:
      return false;
  }
}

function executeRule(ruleSet) {
  const records = sampleDataByModel[ruleSet.model] || [];
  const ruleFields = getRuleFields(ruleSet.model);

  const matched = records.filter((record) => {
    const conditionResults = ruleSet.conditions.map((condition) => {
      const fieldMeta = ruleFields.find((field) => field.name === condition.field);
      const fieldType = fieldMeta?.type || "string";

      const leftRaw = getRecordFieldValue(record, ruleSet.model, condition.field);
      const leftValue = fieldType === "date" ? coerceValue(leftRaw, "date") : leftRaw;
      const rightValue = coerceValue(condition.value, fieldType);

      return evaluateCondition(leftValue, condition.operator, rightValue);
    });

    if (ruleSet.logic === "any") {
      return conditionResults.some(Boolean);
    }
    return conditionResults.every(Boolean);
  });

  return matched;
}

function renderResults(modelName, matches) {
  if (!Array.isArray(matches) || matches.length === 0) {
    resultSummary.textContent = `Matched 0 records in ${modelName}.`;
    resultTableWrap.innerHTML = "";
    return;
  }

  resultSummary.textContent = `Matched ${matches.length} record(s) in ${modelName}.`;

  const headers = Object.keys(matches[0]);
  const table = document.createElement("table");
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  headers.forEach((header) => {
    const th = document.createElement("th");
    th.textContent = header;
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  matches.forEach((rowData) => {
    const tr = document.createElement("tr");
    headers.forEach((header) => {
      const td = document.createElement("td");
      const value = rowData[header];
      td.textContent = typeof value === "object" ? JSON.stringify(value) : String(value);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  resultTableWrap.innerHTML = "";
  resultTableWrap.appendChild(table);
}

function renderRuleSetsList() {
  rulesList.innerHTML = "";

  if (ruleSets.length === 0) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No rule sets saved yet.";
    rulesList.appendChild(empty);
    return;
  }

  ruleSets.forEach((ruleSet) => {
    const item = document.createElement("div");
    item.className = "rule-item";

    const head = document.createElement("div");
    head.className = "rule-item-head";

    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "ghost-btn small";
    titleBtn.textContent = ruleSet.name;
    titleBtn.addEventListener("click", () => loadRuleSetIntoForm(ruleSet.id));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "danger-btn small";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      const ok = confirm(`Delete rule set '${ruleSet.name}'?`);
      if (!ok) {
        return;
      }
      ruleSets = ruleSets.filter((entry) => entry.id !== ruleSet.id);
      if (activeRuleId === ruleSet.id) {
        startNewRule();
      }
      saveRuleSets();
      renderRuleSetsList();
    });

    head.appendChild(titleBtn);
    head.appendChild(delBtn);
    item.appendChild(head);

    const detail = document.createElement("p");
    detail.textContent = `${ruleSet.model} | ${ruleSet.logic.toUpperCase()} | ${ruleSet.conditions.length} condition(s)`;
    item.appendChild(detail);

    rulesList.appendChild(item);
  });
}

function startNewRule() {
  activeRuleId = null;
  ruleNameInput.value = "";
  ruleModelSelect.value = "PatientInfo";
  ruleLogicSelect.value = "all";
  conditionsContainer.innerHTML = "";
  addConditionRow({ field: "age", operator: ">", value: "65" });
  resultSummary.textContent = "Run a rule set to view matched records.";
  resultTableWrap.innerHTML = "";
}

function loadRuleSetIntoForm(ruleId) {
  const target = ruleSets.find((item) => item.id === ruleId);
  if (!target) {
    return;
  }

  activeRuleId = target.id;
  ruleNameInput.value = target.name;
  ruleModelSelect.value = target.model;
  ruleLogicSelect.value = target.logic;

  conditionsContainer.innerHTML = "";
  target.conditions.forEach((condition) => addConditionRow(condition));

  const matches = executeRule(target);
  renderResults(target.model, matches);
}

function serializeCurrentRuleFromForm() {
  const name = ruleNameInput.value.trim();
  if (!name) {
    alert("Rule set name is required.");
    return null;
  }

  const conditions = collectConditionsFromForm();
  if (!conditions || conditions.length === 0) {
    alert("At least one condition is required.");
    return null;
  }

  return {
    id: activeRuleId || `rule_${Date.now()}`,
    name,
    model: ruleModelSelect.value,
    logic: ruleLogicSelect.value,
    conditions
  };
}

function refreshConditionFieldOptions() {
  const existingRows = [...conditionsContainer.querySelectorAll(".condition-row")].map((row) => ({
    field: row.querySelector(".condition-field")?.value,
    operator: row.querySelector(".condition-operator")?.value,
    value: row.querySelector(".condition-value")?.value ?? ""
  }));

  conditionsContainer.innerHTML = "";

  if (existingRows.length === 0) {
    addConditionRow();
    return;
  }

  existingRows.forEach((condition) => {
    addConditionRow(condition);
  });
}

stepTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    switchStep(tab.dataset.step);
  });
});

modelTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    selectedModel = tab.dataset.model;
    renderModelTabs();
    renderFields();
  });
});

addFieldForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const form = new FormData(addFieldForm);
  const name = String(form.get("fieldName") || "").trim();
  const type = String(form.get("fieldType") || "string");
  const required = form.get("fieldRequired") === "on";
  const description = String(form.get("fieldDescription") || "").trim();

  if (!name) {
    alert("Field name is required.");
    return;
  }

  addField({ name, type, required, description });
  addFieldForm.reset();
  document.getElementById("newFieldType").value = "string";
});

exportBtn.addEventListener("click", () => {
  const payload = {
    model: selectedModel,
    ...models[selectedModel]
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${selectedModel}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
});

resetBtn.addEventListener("click", () => {
  const ok = confirm("Reset all models and rule sets to defaults? This cannot be undone.");
  if (!ok) {
    return;
  }
  models = structuredClone(defaultModels);
  ruleSets = [];
  saveModels();
  saveRuleSets();
  renderModelTabs();
  renderFields();
  renderRuleSetsList();
  startNewRule();
});

cancelDelete.addEventListener("click", () => {
  pendingDelete = null;
  confirmDialog.close();
});

confirmDelete.addEventListener("click", () => {
  deletePendingField();
  confirmDialog.close();
});

ruleModelSelect.addEventListener("change", () => {
  refreshConditionFieldOptions();
});

addConditionBtn.addEventListener("click", () => {
  addConditionRow();
});

ruleForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const ruleSet = serializeCurrentRuleFromForm();
  if (!ruleSet) {
    return;
  }

  activeRuleId = ruleSet.id;
  const existingIndex = ruleSets.findIndex((entry) => entry.id === ruleSet.id);
  if (existingIndex >= 0) {
    ruleSets[existingIndex] = ruleSet;
  } else {
    ruleSets.push(ruleSet);
  }
  saveRuleSets();
  renderRuleSetsList();

  const matches = executeRule(ruleSet);
  renderResults(ruleSet.model, matches);
});

runRuleBtn.addEventListener("click", () => {
  const ruleSet = serializeCurrentRuleFromForm();
  if (!ruleSet) {
    return;
  }
  const matches = executeRule(ruleSet);
  renderResults(ruleSet.model, matches);
});

newRuleBtn.addEventListener("click", () => {
  startNewRule();
});

renderModelTabs();
renderFields();
renderRuleSetsList();
startNewRule();
switchStep("step1");
