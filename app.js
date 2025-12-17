const views = {
  register: document.getElementById('view-register'),
  login: document.getElementById('view-login'),
  dashboard: document.getElementById('view-dashboard')
}
const navRegister = document.getElementById('nav-register')
const navLogin = document.getElementById('nav-login')
const navDashboard = document.getElementById('nav-dashboard')
const goLogin = document.getElementById('go-login')
const formRegister = document.getElementById('form-register')
const formLogin = document.getElementById('form-login')
const regError = document.getElementById('reg-error')
const regSuccess = document.getElementById('reg-success')
const loginError = document.getElementById('login-error')
const accName = document.getElementById('acc-name')
const accNumber = document.getElementById('acc-number')
const accBalance = document.getElementById('acc-balance')
const logoutBtn = document.getElementById('logout')
const formDeposit = document.getElementById('form-deposit')
const formWithdraw = document.getElementById('form-withdraw')
const formTransfer = document.getElementById('form-transfer')
const formPin = document.getElementById('form-pin')
const formClose = document.getElementById('form-close')
const opsMsg = document.getElementById('ops-msg')
const opsErr = document.getElementById('ops-err')
const historyList = document.getElementById('history-list')
const toastContainer = document.getElementById('toast-container')
const formReport = document.getElementById('form-report')
const reportType = document.getElementById('report-type')
const reportFrom = document.getElementById('report-from')
const reportTo = document.getElementById('report-to')
const reportExport = document.getElementById('report-export')
const reportList = document.getElementById('report-list')
const totalDeposit = document.getElementById('total-deposit')
const totalWithdraw = document.getElementById('total-withdraw')
const totalTin = document.getElementById('total-tin')
const totalTout = document.getElementById('total-tout')
const totalNet = document.getElementById('total-net')
let lastReportRows = []

function showView(name) {
  Object.values(views).forEach(v => v.classList.remove('visible'))
  views[name].classList.add('visible')
  ;[navRegister, navLogin, navDashboard].forEach(x => x.classList.remove('active'))
  if (name === 'register') navRegister.classList.add('active')
  if (name === 'login') navLogin.classList.add('active')
  if (name === 'dashboard') navDashboard.classList.add('active')
}

function getData() {
  const raw = localStorage.getItem('atm.accounts')
  return raw ? JSON.parse(raw) : {}
}
function setData(data) {
  localStorage.setItem('atm.accounts', JSON.stringify(data))
}
function getSession() {
  const raw = localStorage.getItem('atm.session')
  return raw ? JSON.parse(raw) : null
}
function setSession(accountNumber) {
  localStorage.setItem('atm.session', JSON.stringify({ accountNumber }))
}
function clearSession() {
  localStorage.removeItem('atm.session')
}
function nextAccountNumber(data) {
  const base = 10000000
  const nums = Object.keys(data).map(n => Number(n))
  if (!nums.length) return base + 1
  return Math.max(...nums) + 1
}
function djb2(str) {
  let h = 5381
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) + str.charCodeAt(i)
  return (h >>> 0).toString(16)
}
function hashPIN(pin, salt) {
  return djb2(String(pin) + ':' + String(salt))
}
function currency(n) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(n || 0))
}
function nowISO() {
  return new Date().toISOString()
}
function pushHistory(acc, item) {
  acc.history.unshift(item)
  acc.history = acc.history.slice(0, 200)
}
function refreshDashboard() {
  const session = getSession()
  if (!session) return
  const data = getData()
  const acc = data[session.accountNumber]
  if (!acc) return
  accName.textContent = acc.name
  accNumber.textContent = session.accountNumber
  accBalance.textContent = currency(acc.balance)
  historyList.innerHTML = ''
  acc.history.forEach(h => {
    const el = document.createElement('div')
    el.className = 'history-item'
    const type = document.createElement('div')
    type.className = 'type'
    type.textContent = h.type
    const meta = document.createElement('div')
    meta.className = 'amount'
    meta.textContent = currency(h.amount)
    el.appendChild(type)
    el.appendChild(meta)
    const note = document.createElement('div')
    note.textContent = h.note + ' • ' + new Date(h.date).toLocaleString()
    note.style.gridColumn = '1 / span 2'
    el.appendChild(note)
    historyList.appendChild(el)
  })
}
function notify(message, type = 'info') {
  if (!toastContainer) return
  const el = document.createElement('div')
  el.className = 'toast ' + type
  el.textContent = message
  toastContainer.appendChild(el)
  setTimeout(() => {
    el.style.opacity = '0'
    el.style.transform = 'translateY(6px)'
  }, 2800)
  setTimeout(() => {
    el.remove()
  }, 3400)
}
function parseDateOnly(val) {
  if (!val) return null
  const d = new Date(val + 'T00:00:00')
  return isNaN(d.getTime()) ? null : d
}
function buildReport() {
  const session = getSession()
  if (!session) return
  const data = getData()
  const acc = data[session.accountNumber]
  const t = reportType.value || 'ALL'
  const from = parseDateOnly(reportFrom.value)
  const to = parseDateOnly(reportTo.value)
  const rows = acc.history.filter(h => {
    if (t !== 'ALL' && h.type !== t) return false
    const hd = new Date(h.date)
    if (from && hd < from) return false
    if (to) {
      const end = new Date(to)
      end.setHours(23, 59, 59, 999)
      if (hd > end) return false
    }
    return true
  })
  lastReportRows = rows
  reportList.innerHTML = ''
  let sumDeposit = 0, sumWithdraw = 0, sumTin = 0, sumTout = 0
  rows.forEach(r => {
    if (r.type === 'DEPOSIT') sumDeposit += Number(r.amount)
    if (r.type === 'WITHDRAW') sumWithdraw += Number(r.amount)
    if (r.type === 'TRANSFER IN') sumTin += Number(r.amount)
    if (r.type === 'TRANSFER OUT') sumTout += Number(r.amount)
    const row = document.createElement('div')
    row.className = 'row'
    const col1 = document.createElement('div')
    col1.textContent = new Date(r.date).toLocaleString()
    const col2 = document.createElement('div')
    col2.textContent = r.type
    const col3 = document.createElement('div')
    col3.textContent = currency(r.amount) + ' • ' + r.note
    row.appendChild(col1)
    row.appendChild(col2)
    row.appendChild(col3)
    reportList.appendChild(row)
  })
  totalDeposit.textContent = currency(sumDeposit)
  totalWithdraw.textContent = currency(sumWithdraw)
  totalTin.textContent = currency(sumTin)
  totalTout.textContent = currency(sumTout)
  const net = sumDeposit + sumTin - sumWithdraw - sumTout
  totalNet.textContent = currency(net)
}
function exportCSV() {
  const lines = ['Date,Type,Amount,Note']
  lastReportRows.forEach(r => {
    const d = new Date(r.date).toISOString()
    const amt = Number(r.amount).toFixed(2)
    const note = String(r.note || '').replace(/"/g, '""')
    lines.push(`${d},${r.type},${amt},"${note}"`)
  })
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'atm_report.csv'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
  notify('Report exported as CSV', 'success')
}

navRegister.addEventListener('click', () => showView('register'))
navLogin.addEventListener('click', () => showView('login'))
navDashboard.addEventListener('click', () => showView('dashboard'))
goLogin.addEventListener('click', () => showView('login'))

formRegister.addEventListener('submit', e => {
  e.preventDefault()
  regError.textContent = ''
  regSuccess.textContent = ''
  const name = document.getElementById('reg-name').value.trim()
  const email = document.getElementById('reg-email').value.trim().toLowerCase()
  const pin = document.getElementById('reg-pin').value.trim()
  const deposit = Number(document.getElementById('reg-deposit').value)
  if (!name || !email || !pin || isNaN(deposit)) {
    regError.textContent = 'All fields are required.'
    return
  }
  if (!/^\d{4}$/.test(pin)) {
    regError.textContent = 'PIN must be exactly 4 digits.'
    return
  }
  if (deposit < 0) {
    regError.textContent = 'Deposit must be non-negative.'
    return
  }
  const data = getData()
  const exists = Object.values(data).find(a => a.email === email)
  if (exists) {
    regError.textContent = 'Email already registered.'
    return
  }
  const accountNumber = String(nextAccountNumber(data))
  const pinHash = hashPIN(pin, accountNumber)
  const acc = {
    name,
    email,
    pinHash,
    balance: deposit,
    history: [],
    createdAt: nowISO()
  }
  pushHistory(acc, { type: 'OPEN', amount: deposit, date: nowISO(), note: 'Account opened' })
  setData({ ...data, [accountNumber]: acc })
  regSuccess.textContent = 'Account created. Your account number: ' + accountNumber
  setSession(accountNumber)
  showView('dashboard')
  refreshDashboard()
})

formLogin.addEventListener('submit', e => {
  e.preventDefault()
  loginError.textContent = ''
  const accountNumber = document.getElementById('login-account').value.trim()
  const pin = document.getElementById('login-pin').value.trim()
  const data = getData()
  const acc = data[accountNumber]
  if (!acc) {
    loginError.textContent = 'Account not found.'
    return
  }
  const pinHash = hashPIN(pin, accountNumber)
  if (pinHash !== acc.pinHash) {
    loginError.textContent = 'Invalid PIN.'
    return
  }
  setSession(accountNumber)
  showView('dashboard')
  refreshDashboard()
})

logoutBtn.addEventListener('click', () => {
  clearSession()
  showView('login')
})

formDeposit.addEventListener('submit', e => {
  e.preventDefault()
  opsMsg.textContent = ''
  opsErr.textContent = ''
  const amt = Number(document.getElementById('deposit-amount').value)
  if (isNaN(amt) || amt <= 0) {
    opsErr.textContent = 'Enter a valid amount.'
    return
  }
  const session = getSession()
  const data = getData()
  const acc = data[session.accountNumber]
  acc.balance = Number((acc.balance + amt).toFixed(2))
  pushHistory(acc, { type: 'DEPOSIT', amount: amt, date: nowISO(), note: 'Cash deposit' })
  setData(data)
  opsMsg.textContent = 'Deposit successful.'
  refreshDashboard()
  formDeposit.reset()
  notify('Deposit completed', 'success')
})

formWithdraw.addEventListener('submit', e => {
  e.preventDefault()
  opsMsg.textContent = ''
  opsErr.textContent = ''
  const amt = Number(document.getElementById('withdraw-amount').value)
  if (isNaN(amt) || amt <= 0) {
    opsErr.textContent = 'Enter a valid amount.'
    return
  }
  const session = getSession()
  const data = getData()
  const acc = data[session.accountNumber]
  if (amt > acc.balance) {
    opsErr.textContent = 'Insufficient balance.'
    return
  }
  acc.balance = Number((acc.balance - amt).toFixed(2))
  pushHistory(acc, { type: 'WITHDRAW', amount: amt, date: nowISO(), note: 'Cash withdrawal' })
  setData(data)
  opsMsg.textContent = 'Withdrawal successful.'
  refreshDashboard()
  formWithdraw.reset()
  notify('Withdrawal completed', 'success')
})

formTransfer.addEventListener('submit', e => {
  e.preventDefault()
  opsMsg.textContent = ''
  opsErr.textContent = ''
  const toAccNum = document.getElementById('transfer-to').value.trim()
  const amt = Number(document.getElementById('transfer-amount').value)
  if (!toAccNum || isNaN(amt) || amt <= 0) {
    opsErr.textContent = 'Enter destination and valid amount.'
    return
  }
  const session = getSession()
  const data = getData()
  const fromAcc = data[session.accountNumber]
  const toAcc = data[toAccNum]
  if (!toAcc) {
    opsErr.textContent = 'Destination account not found.'
    return
  }
  if (amt > fromAcc.balance) {
    opsErr.textContent = 'Insufficient balance.'
    return
  }
  fromAcc.balance = Number((fromAcc.balance - amt).toFixed(2))
  toAcc.balance = Number((toAcc.balance + amt).toFixed(2))
  pushHistory(fromAcc, { type: 'TRANSFER OUT', amount: amt, date: nowISO(), note: 'To ' + toAccNum })
  pushHistory(toAcc, { type: 'TRANSFER IN', amount: amt, date: nowISO(), note: 'From ' + session.accountNumber })
  setData(data)
  opsMsg.textContent = 'Transfer successful.'
  refreshDashboard()
  formTransfer.reset()
  notify('Transfer completed', 'success')
})

formPin.addEventListener('submit', e => {
  e.preventDefault()
  opsMsg.textContent = ''
  opsErr.textContent = ''
  const current = document.getElementById('pin-current').value.trim()
  const next = document.getElementById('pin-new').value.trim()
  if (!/^\d{4}$/.test(next)) {
    opsErr.textContent = 'New PIN must be 4 digits.'
    return
  }
  const session = getSession()
  const data = getData()
  const acc = data[session.accountNumber]
  const currentHash = hashPIN(current, session.accountNumber)
  if (currentHash !== acc.pinHash) {
    opsErr.textContent = 'Current PIN is incorrect.'
    return
  }
  acc.pinHash = hashPIN(next, session.accountNumber)
  pushHistory(acc, { type: 'PIN CHANGE', amount: 0, date: nowISO(), note: 'PIN updated' })
  setData(data)
  opsMsg.textContent = 'PIN updated.'
  formPin.reset()
  notify('PIN updated', 'success')
})

formClose.addEventListener('submit', e => {
  e.preventDefault()
  opsMsg.textContent = ''
  opsErr.textContent = ''
  const confirmPin = document.getElementById('close-pin').value.trim()
  const session = getSession()
  const data = getData()
  const acc = data[session.accountNumber]
  const hash = hashPIN(confirmPin, session.accountNumber)
  if (hash !== acc.pinHash) {
    opsErr.textContent = 'PIN incorrect.'
    return
  }
  pushHistory(acc, { type: 'CLOSE', amount: acc.balance, date: nowISO(), note: 'Account closed' })
  delete data[session.accountNumber]
  setData(data)
  clearSession()
  showView('register')
  opsMsg.textContent = ''
  opsErr.textContent = ''
  notify('Account closed', 'info')
})

window.addEventListener('load', () => {
  const session = getSession()
  if (session) {
    showView('dashboard')
    refreshDashboard()
  } else {
    showView('register')
  }
  if (formReport) {
    formReport.addEventListener('submit', e => {
      e.preventDefault()
      buildReport()
    })
    if (reportExport) {
      reportExport.addEventListener('click', () => {
        exportCSV()
      })
    }
  }
})
