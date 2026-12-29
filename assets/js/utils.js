const getElement = (id) => document.getElementById(id);
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const shuffledCopy = (items) => items.slice().sort(() => Math.random() - 0.5);
function setControlsDisabled(ids, disabled) {
  for (const id of ids) getElement(id).disabled = disabled;
}

function addHistoryRow(tableId, limit, ...values) {
  const table = getElement(tableId);
  const row = table.insertRow(1);
  for (const value of values) row.insertCell().textContent = value;
  while (table.rows.length > limit + 1) table.deleteRow(-1);
}
