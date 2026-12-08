const createForm = document.querySelector('#create-form');
const historyForm = document.querySelector('#history-form');
const createMessage = document.querySelector('#create-message');
const historyMessage = document.querySelector('#history-message');
const table = document.querySelector('table');
const rows = table.querySelector('tbody');

let historyRequest = 0;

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

function renderTransfer(transfer) {
  const row = rows.insertRow();
  const values = [
    transfer.id, transfer.recipient_id, `$${transfer.amount}`,
    `$${transfer.fee}`, `$${transfer.total}`, transfer.status,
  ];
  for (const value of values) {
    row.insertCell().textContent = value;
  }

  const action = row.insertCell();
  if (transfer.status === 'PENDING') {
    const button = document.createElement('button');
    button.textContent = 'Cancel';
    button.setAttribute('aria-label', `Cancel transfer ${transfer.id}`);
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await request(`/transfers/${transfer.id}/cancel`, { method: 'PATCH' });
        await loadHistory(`Transfer #${transfer.id} cancelled.`);
      } catch (error) {
        showMessage(historyMessage, error.message, true);
        button.disabled = false;
      }
    });
    action.append(button);
  }
}

async function loadHistory(confirmation = '') {
  const currentRequest = ++historyRequest;
  const customerId = historyForm.elements.customerId.valueAsNumber;
  const status = historyForm.elements.status.value;
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  showMessage(historyMessage, 'Loading transfers…');

  try {
    const transfers = await request(`/customers/${customerId}/transfers${query}`);
    if (currentRequest !== historyRequest) return;
    rows.replaceChildren();
    transfers.forEach(renderTransfer);
    table.hidden = transfers.length === 0;
    const summary = transfers.length ? `Showing transfers for customer #${customerId}.` : 'No matching transfers.';
    showMessage(historyMessage, [confirmation, summary].filter(Boolean).join(' '));
  } catch (error) {
    if (currentRequest !== historyRequest) return;
    table.hidden = true;
    showMessage(historyMessage, [confirmation, error.message].filter(Boolean).join(' '), true);
  }
}

createForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = createForm.querySelector('button');
  const { customerId, recipientId, amount } = createForm.elements;
  submit.disabled = true;
  showMessage(createMessage, 'Creating transfer…');

  try {
    const transfer = await request('/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: customerId.valueAsNumber,
        recipientId: recipientId.valueAsNumber,
        amount: amount.valueAsNumber,
      }),
    });
    showMessage(createMessage, `Transfer #${transfer.id} · Fee $${transfer.fee} · Total $${transfer.total} · ${transfer.status}`);
    historyForm.elements.customerId.value = transfer.customer_id;
    historyForm.elements.status.value = '';
    await loadHistory();
  } catch (error) {
    showMessage(createMessage, error.message, true);
  } finally {
    submit.disabled = false;
  }
});

historyForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadHistory();
});
loadHistory();
