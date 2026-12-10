const createForm = document.querySelector('#create-form');
const historyForm = document.querySelector('#history-form');
const createMessage = document.querySelector('#create-message');
const historyMessage = document.querySelector('#history-message');
const table = document.querySelector('table');
const rows = table.querySelector('tbody');
const { customerId, recipientId, amount } = createForm.elements;
const submit = createForm.querySelector('button');

let customers = [];
let historyRequest = 0;
let latestTransferId;

function selectedCustomer() {
  return customers.find((customer) => customer.id === Number(customerId.value));
}

function setOptions(select, items) {
  select.replaceChildren(...items.map(({ id, name }) => new Option(name, id)));
}

function updateRecipients() {
  const { recipients } = selectedCustomer();
  const hasRecipients = recipients.length > 0;
  setOptions(recipientId, hasRecipients ? recipients : [{ id: '', name: 'No saved recipients' }]);
  recipientId.disabled = !hasRecipients;
  submit.disabled = !hasRecipients;
}

function showMessage(element, text, isError = false) {
  element.textContent = text;
  element.classList.toggle('error', isError);
}

async function request(path, options) {
  const response = await fetch(path, options);
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error || 'The request could not be completed.');
  }
  return body;
}

function renderTransfer(transfer, customer) {
  const row = rows.insertRow();
  const recipient = customer.recipients.find(({ id }) => id === transfer.recipient_id);
  const values = [
    `#${transfer.id}`, customer.name, recipient?.name ?? `Recipient #${transfer.recipient_id}`,
    `$${transfer.amount}`, `$${transfer.fee}`, `$${transfer.total}`,
  ];
  for (const value of values) {
    row.insertCell().textContent = value;
  }

  const badge = document.createElement('span');
  badge.className = 'transfer-status';
  badge.dataset.status = transfer.status;
  badge.textContent = transfer.status;
  row.insertCell().append(badge);

  const action = row.insertCell();
  if (transfer.status === 'PENDING') {
    const controls = document.createElement('div');
    controls.className = 'status-controls';
    const select = document.createElement('select');
    select.setAttribute('aria-label', `New status for transfer ${transfer.id}`);
    select.append(
      new Option('Change status', ''),
      new Option('Mark paid', 'PAID'),
      new Option('Mark failed', 'FAILED'),
      new Option('Cancel', 'CANCELLED'),
    );
    const button = document.createElement('button');
    button.textContent = 'Apply';
    button.disabled = true;
    button.setAttribute('aria-label', `Apply status to transfer ${transfer.id}`);
    select.addEventListener('change', () => {
      button.disabled = !select.value;
    });
    button.addEventListener('click', async () => {
      const status = select.value;
      button.disabled = true;
      select.disabled = true;
      try {
        const updated = await request(`/transfers/${transfer.id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
        if (selectedCustomer() === customer) {
          if (latestTransferId === updated.id) showTransferResult(updated, customer);
          await loadHistory(`Transfer #${transfer.id} is now ${updated.status}.`);
        }
      } catch (error) {
        if (selectedCustomer() === customer) showMessage(historyMessage, error.message, true);
        button.disabled = false;
        select.disabled = false;
      }
    });
    controls.append(select, button);
    action.append(controls);
  }
}

async function loadHistory(confirmation = '') {
  const currentRequest = ++historyRequest;
  const customer = selectedCustomer();
  const status = historyForm.elements.status.value;
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  showMessage(historyMessage, 'Loading transfers…');
  table.hidden = true;

  try {
    const transfers = await request(`/customers/${customer.id}/transfers${query}`);
    if (currentRequest !== historyRequest) return;
    rows.replaceChildren();
    transfers.forEach((transfer) => renderTransfer(transfer, customer));
    table.hidden = transfers.length === 0;
    const summary = transfers.length ? `Showing transfers for ${customer.name}.` : `No matching transfers for ${customer.name}.`;
    showMessage(historyMessage, [confirmation, summary].filter(Boolean).join(' '));
  } catch (error) {
    if (currentRequest !== historyRequest) return;
    table.hidden = true;
    showMessage(historyMessage, [confirmation, error.message].filter(Boolean).join(' '), true);
  }
}

function showTransferResult(transfer, customer) {
  const recipient = customer.recipients.find(({ id }) => id === transfer.recipient_id);
  showMessage(createMessage, [
    `Transfer #${transfer.id}`,
    `${customer.name} → ${recipient?.name ?? `Recipient #${transfer.recipient_id}`}`,
    `Amount $${transfer.amount}`,
    `Fee $${transfer.fee}`,
    `Total $${transfer.total}`,
    transfer.status,
  ].join(' · '));
}

createForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const customer = selectedCustomer();
  const details = { customerId: customer.id, recipientId: Number(recipientId.value), amount: amount.valueAsNumber };
  latestTransferId = undefined;
  submit.disabled = true;
  customerId.disabled = true;
  recipientId.disabled = true;
  showMessage(createMessage, 'Creating transfer…');

  try {
    const transfer = await request('/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    });
    latestTransferId = transfer.id;
    showTransferResult(transfer, customer);
    historyForm.elements.status.value = '';
    await loadHistory();
  } catch (error) {
    showMessage(createMessage, error.message, true);
  } finally {
    customerId.disabled = false;
    recipientId.disabled = false;
    submit.disabled = false;
  }
});

historyForm.addEventListener('submit', (event) => {
  event.preventDefault();
});
historyForm.elements.status.addEventListener('change', () => loadHistory());
customerId.addEventListener('change', () => {
  latestTransferId = undefined;
  showMessage(createMessage, '');
  updateRecipients();
  loadHistory();
});
async function initialiseDemo() {
  showMessage(createMessage, 'Loading senders…');
  try {
    customers = await request('/demo/customers');
    if (customers.length === 0) {
      showMessage(createMessage, 'No customers are available.');
      return;
    }
    setOptions(customerId, customers);
    customerId.disabled = false;
    historyForm.elements.status.disabled = false;
    updateRecipients();
    showMessage(createMessage, '');
    await loadHistory();
  } catch (error) {
    showMessage(createMessage, error.message, true);
  }
}

initialiseDemo();
