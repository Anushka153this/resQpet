// ── AUTH ──────────────────────────────────────────────────────
const Auth = {
  getUser() { try { return JSON.parse(localStorage.getItem('rq_user') || 'null') } catch { return null } },
  setUser(u) { localStorage.setItem('rq_user', JSON.stringify(u)) },
  logout() { localStorage.removeItem('rq_user'); window.location.href = 'index.html' },
  require() { if (!this.getUser()) { window.location.href = 'pages/signup.html'; return false } return true },
  redirect() { if (this.getUser()) { window.location.href = 'pages/dashboard.html' } }
}

// ── CASES STORE ───────────────────────────────────────────────
const Cases = {
  getAll() { try { return JSON.parse(localStorage.getItem('rq_cases') || '[]') } catch { return [] } },
  save(cases) { localStorage.setItem('rq_cases', JSON.stringify(cases)) },
  add(c) {
    const cases = this.getAll()
    const newCase = {
      id: 'CASE-' + Date.now(),
      ...c,
      status: 'pending',
      createdAt: new Date().toISOString(),
      reporterName: Auth.getUser()?.name || 'You'
    }
    cases.unshift(newCase)
    this.save(cases)
    return newCase
  },
  updateStatus(id, status) {
    const cases = this.getAll()
    const i = cases.findIndex(c => c.id === id)
    if (i > -1) { cases[i].status = status; this.save(cases) }
  },
  forUser() {
    const user = Auth.getUser()
    if (!user) return []
    return this.getAll().filter(c => c.reporterEmail === user.email)
  }
}

// ── NAVBAR ────────────────────────────────────────────────────
function initNavbar() {
  window.addEventListener('scroll', () => {
    const nb = document.querySelector('.navbar')
    if (nb) nb.classList.toggle('scrolled', window.scrollY > 20)
  })

  // Mobile toggle
  const toggle = document.querySelector('.navbar-toggle')
  const links = document.querySelector('.navbar-links')
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.style.display = links.style.display === 'flex' ? 'none' : 'flex'
      links.style.flexDirection = 'column'
      links.style.position = 'absolute'
      links.style.top = '68px'
      links.style.left = '0'; links.style.right = '0'
      links.style.background = '#fff'
      links.style.padding = '16px 24px'
      links.style.borderBottom = '1px solid #E2E8F0'
      links.style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)'
    })
  }

  // Update auth buttons in navbar
  const user = Auth.getUser()
  const authBtns = document.querySelector('.navbar-auth')
  if (authBtns) {
    if (user) {
      authBtns.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;">
          <a href="pages/dashboard.html" class="btn btn-secondary btn-sm">Dashboard</a>
          <div class="avatar-circle" title="${user.name}">${user.name[0].toUpperCase()}</div>
        </div>`
    }
  }
}

// ── TOAST ─────────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const t = document.createElement('div')
  t.style.cssText = `position:fixed;bottom:32px;left:50%;transform:translateX(-50%);
    background:${type === 'error' ? '#E53E3E' : '#38A169'};color:#fff;
    padding:12px 24px;border-radius:100px;font-size:14px;font-weight:600;
    box-shadow:0 8px 24px rgba(0,0,0,0.2);z-index:9999;
    animation:fadeUp 0.3s ease;font-family:'DM Sans',sans-serif;`
  t.textContent = msg
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3000)
}

// ── PASSWORD STRENGTH ─────────────────────────────────────────
function checkStrength(pass) {
  let s = 0
  if (pass.length >= 8) s++
  if (/[A-Z]/.test(pass)) s++
  if (/[0-9]/.test(pass)) s++
  if (/[^A-Za-z0-9]/.test(pass)) s++
  return s
}

function updateStrengthBar(pass) {
  const segs = document.querySelectorAll('.strength-seg')
  if (!segs.length) return
  const s = checkStrength(pass)
  const cols = ['', '#E53E3E', '#ED8936', '#ECC94B', '#38A169']
  segs.forEach((seg, i) => {
    seg.style.background = i < s ? cols[s] : '#E2E8F0'
  })
}

// ── MODAL ─────────────────────────────────────────────────────
function openModal(id) {
  const m = document.getElementById(id)
  if (m) { m.classList.add('open'); document.body.style.overflow = 'hidden' }
}
function closeModal(id) {
  const m = document.getElementById(id)
  if (m) { m.classList.remove('open'); document.body.style.overflow = '' }
}

// ── FORMAT DATE ───────────────────────────────────────────────
function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
function timeAgo(iso) {
  const diff = Date.now() - new Date(iso)
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

// ── URGENCY CONFIG ────────────────────────────────────────────
const URGENCY = {
  critical: { label: 'Critical', dot: 'critical', status: 'status-pending', emoji: '🚨' },
  normal:   { label: 'Normal',   dot: 'normal',   status: 'status-active',  emoji: '⚠️' },
  low:      { label: 'Non-urgent', dot: 'low',    status: 'status-done',    emoji: '🟢' }
}
const STATUS_LABELS = {
  pending: { label: 'Pending', cls: 'status-pending' },
  assigned: { label: 'Rescuer En Route', cls: 'status-active' },
  completed: { label: 'Completed', cls: 'status-done' },
  cancelled: { label: 'Cancelled', cls: '' }
}
const ANIMAL_EMOJIS = { dog: '🐕', cat: '🐈', bird: '🐦', other: '🐾' }

// ── INIT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initNavbar()

  // Intersection observer for fade-up
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target) } })
  }, { threshold: 0.1 })
  document.querySelectorAll('.observe').forEach(el => obs.observe(el))
})
