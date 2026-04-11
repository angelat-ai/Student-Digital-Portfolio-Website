'use strict';

const API = '/api';
let allUsers = [];
let currentPage = 1;
const PAGE_SIZE = 10;
let currentTemplateFilter = 'all';

const defaultCategories = [
  { name: 'Arts',        icon: 'fa-solid fa-palette',          desc: 'Creative arts and design portfolios' },
  { name: 'Nursing',     icon: 'fa-solid fa-heart-pulse',       desc: 'Healthcare and nursing portfolios' },
  { name: 'Certificate', icon: 'fa-solid fa-certificate',       desc: 'Professional certificate showcases' },
  { name: 'UX Designer', icon: 'fa-solid fa-pen-ruler',         desc: 'UI/UX design portfolios' },
  { name: 'IT',          icon: 'fa-solid fa-laptop-code',       desc: 'Information technology projects' },
  { name: 'Engineering', icon: 'fa-solid fa-gear',              desc: 'Engineering and technical portfolios' },
  { name: 'Creative',    icon: 'fa-solid fa-wand-magic-sparkles', desc: 'Creative and multimedia works' },
  { name: 'Technical',   icon: 'fa-solid fa-code',              desc: 'Technical and programming projects' },
];

const demoTemplates = [
  { id: 1,  name: 'Modern Portfolio', category: 'presentation', desc: 'Clean modern portfolio design',    previewIcon: 'fa-solid fa-layer-group', color: '#2563eb', elements: [], pages: ['Page 1'], bg: '#ffffff' },
  { id: 2,  name: 'Creative Resume',  category: 'resume',       desc: 'Eye-catching resume template',     previewIcon: 'fa-solid fa-file-alt',    color: '#e879f9', elements: [], pages: ['Page 1'], bg: '#ffffff' },
  { id: 3,  name: 'Tech Brand',       category: 'logo',         desc: 'Modern tech logo design',          previewIcon: 'fa-solid fa-crown',       color: '#fbbf24', elements: [], pages: ['Page 1'], bg: '#ffffff' },
  { id: 4,  name: 'Marketing Pitch',  category: 'marketing',    desc: 'Professional marketing deck',      previewIcon: 'fa-solid fa-chart-line',  color: '#4ade80', elements: [], pages: ['Page 1'], bg: '#ffffff' },
  { id: 5,  name: 'Business Card',    category: 'business',     desc: 'Elegant business card',            previewIcon: 'fa-solid fa-id-card',     color: '#f97316', elements: [], pages: ['Page 1'], bg: '#ffffff' },
  { id: 6,  name: 'Instagram Post',   category: 'social',       desc: 'Engaging social media post',       previewIcon: 'fa-brands fa-instagram',  color: '#ec4899', elements: [], pages: ['Page 1'], bg: '#ffffff' },
  { id: 7,  name: 'Video Intro',      category: 'video',        desc: 'Dynamic video opener',             previewIcon: 'fa-solid fa-video',       color: '#06b6d4', elements: [], pages: ['Page 1'], bg: '#ffffff' },
  { id: 8,  name: 'Course Certificate',category:'education',    desc: 'Academic achievement certificate', previewIcon: 'fa-solid fa-award',       color: '#8b5cf6', elements: [], pages: ['Page 1'], bg: '#ffffff' },
  { id: 9,  name: 'Event Poster',     category: 'poster',       desc: 'Vibrant event poster',             previewIcon: 'fa-solid fa-bullhorn',    color: '#ef4444', elements: [], pages: ['Page 1'], bg: '#ffffff' },
];


function ls(key, def) {
  try { return JSON.parse(localStorage.getItem(key)) ?? def; }
  catch { return def; }
}

function lsSet(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function authHeaders() {
  const token = localStorage.getItem('sdpms_token');
  return token
    ? { 'Authorization': `Token ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

function logout() {
  localStorage.removeItem('sdpms_token');
  localStorage.removeItem('sdpms_role');
  window.location.href = 'login.html';
}

function setDate() {
  const el = document.getElementById('currentDate');
  if (el) {
    el.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
  }
}

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-item').forEach(s => s.classList.remove('active'));

  const sec = document.getElementById('sec-' + name);
  if (sec) sec.classList.add('active');

  const btn = document.querySelector(`.sidebar-item[onclick*="'${name}'"]`);
  if (btn) btn.classList.add('active');

  const actions = {
    categories:    renderCategories,
    templates:     renderTemplates,
    announcements: renderAnnouncements,
    users:         renderUsersTable,
  };
  if (actions[name]) actions[name]();
}


async function loadStats() {
  try {
    const res = await fetch(`${API}/admin/stats/`, { headers: authHeaders() });
    if (res.ok) {
      const d = await res.json();
      document.getElementById('stat-users').textContent    = d.total_users ?? 0;
      document.getElementById('stat-projects').textContent = d.projects_uploaded ?? 0;
      document.getElementById('stat-views').textContent    = (d.portfolio_views ?? 0).toLocaleString();
      document.getElementById('stat-flags').textContent    = d.flagged_content ?? 0;
      document.getElementById('stat-users-today').textContent  = (d.users_today ?? 0) + ' Today';
      document.getElementById('stat-proj-today').textContent   = (d.proj_today ?? 0) + ' Today';
      document.getElementById('stat-views-today').textContent  = (d.views_today ?? 0) + ' today';
      return;
    }
  } catch {}

  const users    = ls('sdpms_users', []);
  const projects = ls('sdpms_projects', []);
  document.getElementById('stat-users').textContent    = users.length;
  document.getElementById('stat-projects').textContent = projects.length;
  document.getElementById('stat-views').textContent    = 0;
  document.getElementById('stat-flags').textContent    = ls('sdpms_flags', []).length;
}


async function loadUsers() {
  try {
    const res = await fetch(`${API}/users/`, { headers: authHeaders() });
    if (res.ok) { allUsers = await res.json(); renderUsersTable(); return; }
  } catch {}
  allUsers = ls('sdpms_users', []);
  renderUsersTable();
}

function renderUsersTable() {
  const s1 = document.getElementById('userSearchInput')?.value || '';
  const s2 = document.getElementById('userSearch2')?.value || '';
  const search = (s1 || s2).toLowerCase();

  const filtered = allUsers.filter(u =>
    (u.name || '').toLowerCase().includes(search) ||
    (u.email || '').toLowerCase().includes(search)
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, totalPages);
  const page = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const rowHtml = page.length === 0
    ? '<tr><td colspan="6" class="empty-td">No users found</td></tr>'
    : page.map(u => `
        <tr>
          <td>${u.name || '-'}</td>
          <td>${u.email || '-'}</td>
          <td><span class="role-pill ${u.role || 'student'}">${u.role || 'student'}</span></td>
          <td><span class="status-pill ${u.is_active !== false ? 'active' : 'suspended'}">${u.is_active !== false ? 'active' : 'suspended'}</span></td>
          <td>${u.last_active || '—'}</td>
          <td>
            <div class="table-actions">
              <button class="btn-edit" onclick="editUser(${u.id})">Edit</button>
              <button class="btn-suspend" onclick="toggleSuspend(${u.id})">${u.is_active !== false ? 'Suspend' : 'Restore'}</button>
            </div>
          </td>
        </tr>`).join('');

  ['usersTableBody', 'usersTableBody2'].forEach(id => {
    const tbody = document.getElementById(id);
    if (tbody) tbody.innerHTML = rowHtml;
  });

  const info = `${currentPage} / ${totalPages}`;
  const p1 = document.getElementById('pageInfo');
  const p2 = document.getElementById('pageInfo2');
  if (p1) p1.textContent = info;
  if (p2) p2.textContent = info;
}

function filterUsers() { currentPage = 1; renderUsersTable(); }
function prevPage()     { if (currentPage > 1) { currentPage--; renderUsersTable(); } }
function nextPage()     { currentPage++; renderUsersTable(); }

function openAddUserModal() {
  document.getElementById('userModalTitle').textContent = 'Add New User';
  ['u-name','u-age','u-address','u-email','u-password'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('u-sex').value = 'Male';
  document.getElementById('u-role').value = 'student';
  document.getElementById('u-edit-id').value = '';
  document.getElementById('userModalError').textContent = '';
  openModal('addUserModal');
}

function editUser(id) {
  const user = allUsers.find(u => u.id == id);
  if (!user) return;
  document.getElementById('userModalTitle').textContent = 'Edit User';
  document.getElementById('u-name').value    = user.name || '';
  document.getElementById('u-age').value     = user.age || '';
  document.getElementById('u-sex').value     = user.sex || 'Male';
  document.getElementById('u-role').value    = user.role || 'student';
  document.getElementById('u-address').value = user.address || '';
  document.getElementById('u-email').value   = user.email || '';
  document.getElementById('u-password').value = '';
  document.getElementById('u-edit-id').value = id;
  document.getElementById('userModalError').textContent = '';
  openModal('addUserModal');
}

async function saveUser() {
  const name     = document.getElementById('u-name').value.trim();
  const email    = document.getElementById('u-email').value.trim();
  const age      = document.getElementById('u-age').value;
  const sex      = document.getElementById('u-sex').value;
  const role     = document.getElementById('u-role').value;
  const address  = document.getElementById('u-address').value.trim();
  const password = document.getElementById('u-password').value;
  const editId   = document.getElementById('u-edit-id').value;
  const errEl    = document.getElementById('userModalError');

  if (!name || !email) { errEl.textContent = 'Name and email are required.'; return; }

  const body = { name, age, sex, role, address, email };
  if (password) body.password = password;

  try {
    const method = editId ? 'PATCH' : 'POST';
    const url    = editId ? `${API}/users/${editId}/` : `${API}/register/`;
    const res    = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
    if (res.ok) { closeModal('addUserModal'); await loadUsers(); loadStats(); return; }
    const err = await res.json();
    errEl.textContent = err.detail || JSON.stringify(err);
  } catch {
    const users = ls('sdpms_users', []);
    if (editId) {
      const idx = users.findIndex(u => u.id == editId);
      if (idx > -1) users[idx] = { ...users[idx], name, age, sex, role, address, email };
    } else {
      users.push({ id: Date.now(), name, age, sex, role, address, email, is_active: true, last_active: 'just now' });
    }
    lsSet('sdpms_users', users);
    allUsers = users;
    closeModal('addUserModal');
    renderUsersTable();
    loadStats();
  }
}

function toggleSuspend(id) {
  const users = ls('sdpms_users', allUsers);
  const idx   = users.findIndex(u => u.id == id);
  if (idx > -1) {
    users[idx].is_active = !users[idx].is_active;
    lsSet('sdpms_users', users);
    allUsers = users;
    renderUsersTable();
  }
}


function renderModerationQueue() {
  const flags = ls('sdpms_flags', []);
  const el    = document.getElementById('modQueue');
  if (!el) return;
  if (!flags.length) { el.innerHTML = '<div class="empty-queue">No items to review</div>'; return; }

  el.innerHTML = flags.map((f, i) => `
    <div class="mod-item">
      <div class="mod-item-info">
        <div class="mod-icon"><i class="fa-solid fa-file"></i></div>
        <div>
          <div class="mod-name">${f.name}</div>
          <div class="mod-reason">Reported: ${f.reason || 'inappropriate content'}</div>
        </div>
      </div>
      <div class="mod-actions">
        <button class="btn-approve" onclick="resolveFlag(${i}, true)"><i class="fa-solid fa-check"></i></button>
        <button class="btn-reject"  onclick="resolveFlag(${i}, false)"><i class="fa-solid fa-xmark"></i></button>
      </div>
    </div>`).join('');
}

function resolveFlag(idx, approve) {
  const flags = ls('sdpms_flags', []);
  flags.splice(idx, 1);
  lsSet('sdpms_flags', flags);
  renderModerationQueue();
  loadStats();
}

function renderActivityFeed() {
  const logs = ls('sdpms_logs', []);
  const el   = document.getElementById('activityFeed');
  if (!el) return;
  if (!logs.length) { el.innerHTML = '<div class="empty-queue">No recent activity</div>'; return; }

  el.innerHTML = logs.slice(0, 8).map(l => `
    <div class="activity-item">
      <div class="activity-dot ${l.color || 'gray'}"></div>
      <div>
        <div class="activity-text">${l.text}</div>
        <div class="activity-time">${l.time}</div>
      </div>
    </div>`).join('');
}


let calYear, calMonth;
const calEvents = {};

function buildCalendar(year, month) {
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const days       = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const firstDay   = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today      = new Date();

  let html = `
    <div class="cal-nav">
      <button onclick="changeMonth(-1)">&#8249;</button>
      <span class="cal-month">${monthNames[month]} ${year}</span>
      <button onclick="changeMonth(1)">&#8250;</button>
    </div>
    <div class="cal-grid">
      ${days.map(d => `<div class="cal-header-day">${d}</div>`).join('')}`;

  for (let i = 0; i < firstDay; i++) html += '<div class="cal-day empty"></div>';

  for (let d = 1; d <= daysInMonth; d++) {
    const key      = `${year}-${month + 1}-${d}`;
    const isToday  = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    const hasEvent = calEvents[key] && calEvents[key].length > 0;
    html += `<div class="cal-day${isToday ? ' today' : ''}${hasEvent ? ' has-event' : ''}" onclick="showCalDay(${d},${month},${year})">${d}</div>`;
  }

  html += '</div>';
  document.getElementById('calendarWidget').innerHTML = html;
  document.getElementById('calendarEventView').style.display = 'none';
}

function changeMonth(dir) {
  calMonth += dir;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  if (calMonth < 0)  { calMonth = 11; calYear--; }
  buildCalendar(calYear, calMonth);
}

function showCalDay(d, m, y) {
  const key        = `${y}-${m + 1}-${d}`;
  const events     = calEvents[key] || [];
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const el         = document.getElementById('calendarEventView');
  el.style.display = 'block';
  el.innerHTML     = `
    <h4>${monthNames[m]} ${d}, ${y}</h4>
    ${events.length
      ? events.map(e => `<div style="color:var(--text-muted);padding:4px 0;">${e}</div>`).join('')
      : '<div style="color:var(--text-dim);">No events for this day.</div>'}`;
}

function toggleCalendarModal() { openModal('calendarModal'); }


function loadContent() {
  const ct = ls('sdpms_content', {});
  const set = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined) el.value = val; };
  set('ct-heroTitle', ct.heroTitle);
  set('ct-heroSub',   ct.heroSub);
  set('ct-stat1',     ct.stat1);
  set('ct-stat2',     ct.stat2);
  set('ct-stat3',     ct.stat3);
  set('ct-ctaHead',   ct.ctaHead);
  set('ct-ctaSub',    ct.ctaSub);
  set('ct-cats',      ct.cats);
}

async function saveContent() {
  const data = {
    heroTitle: document.getElementById('ct-heroTitle').value,
    heroSub:   document.getElementById('ct-heroSub').value,
    stat1:     document.getElementById('ct-stat1').value,
    stat2:     document.getElementById('ct-stat2').value,
    stat3:     document.getElementById('ct-stat3').value,
    ctaHead:   document.getElementById('ct-ctaHead').value,
    ctaSub:    document.getElementById('ct-ctaSub').value,
    cats:      document.getElementById('ct-cats').value,
  };
  try { await fetch(`${API}/content/landing/`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(data) }); } catch {}
  lsSet('sdpms_content', data);
  const fb = document.getElementById('contentSaveFeedback');
  fb.textContent = '✓ Changes saved!';
  setTimeout(() => { fb.textContent = ''; }, 3000);
}


async function sendAnnouncement() {
  const title    = document.getElementById('ann-title').value.trim();
  const message  = document.getElementById('ann-message').value.trim();
  const audience = document.getElementById('ann-audience').value;
  const fb       = document.getElementById('annFeedback');

  if (!title || !message) {
    fb.className = 'save-feedback error';
    fb.textContent = 'Please fill in all fields.';
    return;
  }

  const ann = { title, message, audience, created_at: new Date().toLocaleString() };
  try { await fetch(`${API}/announcements/`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(ann) }); } catch {}

  const anns = ls('sdpms_announcements', []);
  anns.unshift(ann);
  lsSet('sdpms_announcements', anns);

  document.getElementById('ann-title').value   = '';
  document.getElementById('ann-message').value = '';
  fb.className   = 'save-feedback';
  fb.textContent = '✓ Announcement sent!';
  setTimeout(() => { fb.textContent = ''; }, 2500);
  renderAnnouncements();
}

function renderAnnouncements() {
  const anns = ls('sdpms_announcements', []);
  const el   = document.getElementById('announcementsList');
  if (!el) return;

  if (!anns.length) {
    el.innerHTML = '<h3 style="margin-bottom:16px;">Sent Announcements</h3><div class="empty-queue">No announcements yet</div>';
    return;
  }

  el.innerHTML = '<h3 style="margin-bottom:16px;">Sent Announcements</h3>' + anns.map(a => `
    <div class="ann-item">
      <div class="ann-item-header">
        <div class="ann-title">${a.title}</div>
        <div class="ann-audience">${a.audience || 'all'}</div>
      </div>
      <div class="ann-msg">${a.message}</div>
      <div class="ann-date">${a.created_at}</div>
    </div>`).join('');
}


function renderTemplates() {
  let templates = ls('sdpms_templates', demoTemplates);
  const filtered = currentTemplateFilter === 'all'
    ? templates
    : templates.filter(t => t.category === currentTemplateFilter);

  const grid = document.getElementById('templatesGrid');
  if (!grid) return;

  if (!filtered.length) {
    grid.innerHTML = '<div class="empty-queue" style="grid-column:1/-1;">No templates found. Create one!</div>';
    return;
  }

  grid.innerHTML = filtered.map(t => `
    <div class="template-card">
      <div class="template-preview" style="background:linear-gradient(135deg,${t.color || '#2563eb'},${t.color || '#2563eb'}88);">
        <i class="${t.previewIcon || 'fa-solid fa-palette'}" style="font-size:3rem;color:#fff;opacity:.9;"></i>
      </div>
      <div class="template-info">
        <div class="template-title">${t.name}</div>
        <div class="template-category">${t.category}</div>
        <div class="template-desc">${t.desc || ''}</div>
        <div class="template-actions">
          <button onclick="event.stopPropagation();deleteTemplate(${t.id})">
            <i class="fa-solid fa-trash"></i> Delete
          </button>
          <button onclick="event.stopPropagation();editTemplate(${t.id})">
            <i class="fa-solid fa-pen"></i> Edit
          </button>
        </div>
      </div>
    </div>`).join('');
}

function filterTemplates(cat, btn) {
  currentTemplateFilter = cat;
  document.querySelectorAll('.template-cat-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderTemplates();
}

function deleteTemplate(id) {
  let templates = ls('sdpms_templates', demoTemplates);
  templates = templates.filter(t => t.id != id);
  lsSet('sdpms_templates', templates);
  renderTemplates();
}


function renderCategories() {
  let cats = ls('sdpms_categories', null);
  if (!cats) { cats = defaultCategories; lsSet('sdpms_categories', cats); }

  const el = document.getElementById('categoriesList');
  if (!el) return;

  el.innerHTML = cats.map((c, i) => `
    <div class="cat-item">
      <div class="cat-info">
        <div class="cat-icon"><i class="${c.icon || 'fa-solid fa-folder'}"></i></div>
        <div>
          <div class="cat-name">${c.name}</div>
          <div class="cat-desc">${c.desc || c.description || ''}</div>
        </div>
      </div>
      <div class="cat-actions">
        <button class="btn-suspend" onclick="deleteCategory(${i})">Delete</button>
      </div>
    </div>`).join('');
}

function openAddCatModal() { openModal('addCatModal'); }

function saveCategory() {
  const name = document.getElementById('cat-name').value.trim();
  const icon = document.getElementById('cat-icon').value.trim() || 'fa-solid fa-folder';
  const desc = document.getElementById('cat-desc').value.trim();

  if (!name) { document.getElementById('catModalError').textContent = 'Name is required.'; return; }

  const cats = ls('sdpms_categories', defaultCategories);
  cats.push({ name, icon, desc });
  lsSet('sdpms_categories', cats);
  closeModal('addCatModal');
  renderCategories();
}

function deleteCategory(i) {
  const cats = ls('sdpms_categories', []);
  cats.splice(i, 1);
  lsSet('sdpms_categories', cats);
  renderCategories();
}


function openModal(id)  { const el = document.getElementById(id); if (el) el.classList.add('open'); }
function closeModal(id) { const el = document.getElementById(id); if (el) el.classList.remove('open'); }


const TPL = {
  activeTool:    'cursor',
  selectedEl:    null,
  elements:      {},
  pages:         ['Page 1'],
  currentPage:   0,
  elIdCounter:   0,
  zoom:          1,
  editingId:     null,
  canvasBg:      '#ffffff',
};

function openTemplateEditor() {
  TPL.elements    = { 0: [] };
  TPL.pages       = ['Page 1'];
  TPL.currentPage = 0;
  TPL.selectedEl  = null;
  TPL.elIdCounter = 0;
  TPL.editingId   = null;
  TPL.zoom        = 1;
  TPL.canvasBg    = '#ffffff';
  TPL.activeTool  = 'cursor';

  document.getElementById('tplEditorTitleLabel').textContent = 'New Template';
  document.getElementById('tplBgPicker').value   = '#ffffff';
  document.getElementById('tplFillPicker').value = '#2563eb';
  document.getElementById('tplZoomLabel').textContent = '100%';

  tplRenderPages();
  tplRenderCanvas();
  tplApplyZoom();
  tplDeselectAll();
  openModal('templateEditorModal');

  document.querySelectorAll('.tpl-tool-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tpl-tool-cursor')?.classList.add('active');
}

function editTemplate(id) {
  const templates = ls('sdpms_templates', demoTemplates);
  const tpl       = templates.find(t => t.id == id);

  TPL.editingId   = id;
  TPL.activeTool  = 'cursor';
  TPL.selectedEl  = null;
  TPL.zoom        = 1;
  TPL.pages       = tpl?.pages ? [...tpl.pages] : ['Page 1'];
  TPL.currentPage = 0;
  TPL.canvasBg    = tpl?.bg || '#ffffff';

  TPL.elements = {};
  if (tpl?.elements) {
    TPL.elements[0] = JSON.parse(JSON.stringify(tpl.elements));
    TPL.elIdCounter = tpl.elements.length > 0
      ? Math.max(...tpl.elements.map(e => e.id)) + 1
      : 0;
  } else {
    TPL.elements[0] = [];
    TPL.elIdCounter = 0;
  }

  document.getElementById('tplEditorTitleLabel').textContent = tpl?.name || 'Edit Template';
  document.getElementById('tplBgPicker').value   = TPL.canvasBg;
  document.getElementById('tplFillPicker').value = '#2563eb';
  document.getElementById('tplZoomLabel').textContent = '100%';

  tplRenderPages();
  tplRenderCanvas();
  tplApplyZoom();
  tplDeselectAll();
  openModal('templateEditorModal');

  document.querySelectorAll('.tpl-tool-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tpl-tool-cursor')?.classList.add('active');
}

function tplSetTool(tool, btn) {
  TPL.activeTool = tool;
  document.querySelectorAll('.tpl-tool-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function tplZoomIn()    { TPL.zoom = Math.min(3, TPL.zoom + 0.1); tplApplyZoom(); }
function tplZoomOut()   { TPL.zoom = Math.max(0.25, TPL.zoom - 0.1); tplApplyZoom(); }
function tplZoomReset() { TPL.zoom = 1; tplApplyZoom(); }

function tplApplyZoom() {
  const wrapper = document.getElementById('tplCanvasWrapper');
  if (wrapper) wrapper.style.transform = `scale(${TPL.zoom})`;
  const label = document.getElementById('tplZoomLabel');
  if (label) label.textContent = `${Math.round(TPL.zoom * 100)}%`;
}

function tplSetCanvasBg(color) {
  TPL.canvasBg = color;
  const canvas = document.getElementById('tplCanvas');
  if (canvas) canvas.style.background = color;
}

function tplUpdateSelectedFill(color) {
  if (TPL.selectedEl) tplUpdateElProp('fill', color);
}

function tplUpdateSelectedStroke(color) {
  if (TPL.selectedEl) tplUpdateElProp('stroke', color);
}

function tplAddPage() {
  TPL.pages.push(`Page ${TPL.pages.length + 1}`);
  TPL.currentPage = TPL.pages.length - 1;
  if (!TPL.elements[TPL.currentPage]) TPL.elements[TPL.currentPage] = [];
  tplRenderPages();
  tplRenderCanvas();
  tplDeselectAll();
}

function tplSwitchPage(i) {
  TPL.currentPage = i;
  TPL.selectedEl  = null;
  tplRenderPages();
  tplRenderCanvas();
  tplDeselectAll();
}

function tplRenderPages() {
  const list = document.getElementById('tplPagesList');
  if (!list) return;
  list.innerHTML = TPL.pages.map((p, i) => `
    <div class="tpl-page-item ${i === TPL.currentPage ? 'active' : ''}" onclick="tplSwitchPage(${i})">
      <i class="fa-regular fa-file"></i> ${p}
    </div>`).join('');
}

function tplCanvasClick(e) {
  if (TPL.activeTool === 'cursor') return;

  const canvas = document.getElementById('tplCanvas');
  const rect   = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / TPL.zoom;
  const y = (e.clientY - rect.top)  / TPL.zoom;
  const key = TPL.currentPage;
  if (!TPL.elements[key]) TPL.elements[key] = [];

  const fill   = document.getElementById('tplFillPicker')?.value || '#2563eb';
  const stroke = document.getElementById('tplStrokePicker')?.value || 'transparent';
  let data = null;

  switch (TPL.activeTool) {
    case 'rect':
      data = { type: 'rect',     x, y, w: 120, h: 80,  fill, stroke, strokeWidth: 1 }; break;
    case 'rounded':
      data = { type: 'rounded',  x, y, w: 120, h: 80,  fill, stroke, strokeWidth: 1 }; break;
    case 'circle':
      data = { type: 'circle',   x, y, w: 80,  h: 80,  fill, stroke, strokeWidth: 1 }; break;
    case 'triangle':
      data = { type: 'triangle', x, y, w: 80,  h: 80,  fill, stroke, strokeWidth: 0 }; break;
    case 'line':
      data = { type: 'line',     x, y, w: 160, h: 2,   fill,  stroke: fill, strokeWidth: 2 }; break;
    case 'frame':
      data = { type: 'frame',    x, y, w: 240, h: 160, fill: 'rgba(37,99,235,0.05)', stroke: '#2563eb', strokeWidth: 1 }; break;
    case 'text':
      data = { type: 'text',     x, y, content: 'Text', fontSize: 20, color: '#000000', fontWeight: '400', fontFamily: 'Arial' }; break;
  }

  if (data) {
    data.id = ++TPL.elIdCounter;
    TPL.elements[key].push(data);
    tplRenderCanvas();

    const newDom = document.querySelector(`.tpl-element[data-id="${data.id}"]`);
    if (newDom) tplSelectEl(data, newDom);
  }
}

function tplCanvasMouseDown(e) {
  if (e.target === document.getElementById('tplCanvas')) tplDeselectAll();
}

function tplRenderCanvas() {
  const canvas   = document.getElementById('tplCanvas');
  const emptyMsg = document.getElementById('tplCanvasEmpty');
  if (!canvas) return;

  canvas.style.background = TPL.canvasBg;
  canvas.querySelectorAll('.tpl-element').forEach(e => e.remove());

  const els = TPL.elements[TPL.currentPage] || [];
  if (emptyMsg) emptyMsg.style.display = els.length === 0 ? 'flex' : 'none';

  els.forEach(el => tplRenderElDOM(el));
  tplRenderLayers();
}

function tplRenderElDOM(data) {
  const canvas = document.getElementById('tplCanvas');
  const el     = document.createElement('div');
  el.dataset.id = data.id;
  el.className  = `tpl-element ${data.type}-el`;
  el.style.left = data.x + 'px';
  el.style.top  = data.y + 'px';

  if (data.type === 'text') {
    el.contentEditable = 'true';
    el.textContent     = data.content || 'Text';
    el.style.fontSize  = (data.fontSize || 20) + 'px';
    el.style.color     = data.color || '#000000';
    el.style.fontWeight  = data.fontWeight || '400';
    el.style.fontFamily  = data.fontFamily || 'Arial';
    el.style.outline   = 'none';
    el.style.minWidth  = '40px';
    el.addEventListener('input', () => { data.content = el.textContent; });
  } else if (data.type === 'triangle') {
    const size = Math.min(data.w || 80, data.h || 80);
    el.style.borderLeft   = `${size / 2}px solid transparent`;
    el.style.borderRight  = `${size / 2}px solid transparent`;
    el.style.borderBottom = `${size}px solid ${data.fill || '#2563eb'}`;
  } else if (data.type === 'line') {
    el.style.width       = (data.w || 160) + 'px';
    el.style.height      = (data.strokeWidth || 2) + 'px';
    el.style.background  = data.fill || '#2563eb';
    el.style.borderRadius = '2px';
  } else {
    el.style.width      = (data.w || 120) + 'px';
    el.style.height     = (data.h || 80)  + 'px';
    el.style.background = data.fill || '#2563eb';
    if (data.stroke && data.stroke !== 'transparent') {
      el.style.border = `${data.strokeWidth || 1}px solid ${data.stroke}`;
    }
  }

  el.addEventListener('click', e => { e.stopPropagation(); tplSelectEl(data, el); });
  el.addEventListener('dblclick', e => { if (data.type === 'text') { el.focus(); e.stopPropagation(); } });

  tplMakeDraggable(el, data);
  if (data.type !== 'text' && data.type !== 'line' && data.type !== 'triangle') {
    tplMakeResizable(el, data);
  }

  canvas.appendChild(el);
}

function tplMakeDraggable(el, data) {
  el.addEventListener('mousedown', e => {
    if (data.type === 'text' && document.activeElement === el) return;
    e.stopPropagation();
    tplSelectEl(data, el);

    const startX = e.clientX - data.x;
    const startY = e.clientY - data.y;

    const onMove = ev => {
      data.x = ev.clientX - startX;
      data.y = ev.clientY - startY;
      el.style.left = data.x + 'px';
      el.style.top  = data.y + 'px';
      tplUpdatePropsPanel(data);
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  });
}

function tplMakeResizable(el, data) {
  const handle = document.createElement('div');
  handle.className = 'tpl-resize-handle';
  el.appendChild(handle);

  handle.addEventListener('mousedown', e => {
    e.stopPropagation();
    const startW = data.w || 120;
    const startH = data.h || 80;
    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = ev => {
      data.w = Math.max(20, startW + (ev.clientX - startX));
      data.h = Math.max(20, startH + (ev.clientY - startY));
      el.style.width  = data.w + 'px';
      el.style.height = data.h + 'px';
      tplUpdatePropsPanel(data);
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  });
}

function tplSelectEl(data, el) {
  document.querySelectorAll('.tpl-element').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  TPL.selectedEl = { data, el };
  tplUpdatePropsPanel(data);
  tplRenderLayers();

  const fillPicker   = document.getElementById('tplFillPicker');
  const strokePicker = document.getElementById('tplStrokePicker');
  if (fillPicker && data.fill && !data.fill.startsWith('rgba') && !data.fill.startsWith('url')) {
    fillPicker.value = data.fill;
  }
  if (strokePicker && data.stroke && data.stroke !== 'transparent' && !data.stroke.startsWith('rgba')) {
    strokePicker.value = data.stroke;
  }
}

function tplDeselectAll() {
  document.querySelectorAll('.tpl-element').forEach(e => e.classList.remove('selected'));
  TPL.selectedEl = null;

  const panel = document.getElementById('tplPropsPanel');
  if (panel) {
    panel.innerHTML = `
      <div class="tpl-props-empty">
        <i class="fa-regular fa-hand-pointer"></i>
        <p>Select an element</p>
      </div>`;
  }
}

function tplUpdatePropsPanel(data) {
  const panel = document.getElementById('tplPropsPanel');
  if (!panel) return;

  const isText = data.type === 'text';
  const isLine = data.type === 'line';

  panel.innerHTML = `
    <div class="tpl-prop-section">Position</div>
    <div class="tpl-prop-row">
      <div class="tpl-prop-item"><label>X</label><input type="number" value="${Math.round(data.x)}" onchange="tplUpdateElProp('x',this.value)"></div>
      <div class="tpl-prop-item"><label>Y</label><input type="number" value="${Math.round(data.y)}" onchange="tplUpdateElProp('y',this.value)"></div>
    </div>
    ${!isText ? `
    <div class="tpl-prop-section">Size</div>
    <div class="tpl-prop-row">
      <div class="tpl-prop-item"><label>W</label><input type="number" value="${data.w || 120}" onchange="tplUpdateElProp('w',this.value)"></div>
      <div class="tpl-prop-item"><label>H</label><input type="number" value="${data.h || 80}" onchange="tplUpdateElProp('h',this.value)"></div>
    </div>` : ''}
    <div class="tpl-prop-section">Color</div>
    <div class="tpl-prop-row">
      <div class="tpl-prop-item">
        <label>${isText ? 'Text Color' : 'Fill'}</label>
        <input type="color" value="${isText ? (data.color || '#000000') : (data.fill && !data.fill.startsWith('rgba') ? data.fill : '#2563eb')}"
               onchange="tplUpdateElProp('${isText ? 'color' : 'fill'}',this.value)">
      </div>
      ${!isText && !isLine ? `
      <div class="tpl-prop-item">
        <label>Stroke</label>
        <input type="color" value="${data.stroke && data.stroke !== 'transparent' ? data.stroke : '#ffffff'}"
               onchange="tplUpdateElProp('stroke',this.value)">
      </div>` : ''}
    </div>
    ${isText ? `
    <div class="tpl-prop-section">Typography</div>
    <div class="tpl-prop-row">
      <div class="tpl-prop-item"><label>Size</label><input type="number" value="${data.fontSize || 20}" onchange="tplUpdateElProp('fontSize',this.value)"></div>
      <div class="tpl-prop-item">
        <label>Weight</label>
        <select onchange="tplUpdateElProp('fontWeight',this.value)">
          <option value="400" ${data.fontWeight === '400' ? 'selected' : ''}>Regular</option>
          <option value="600" ${data.fontWeight === '600' ? 'selected' : ''}>Semi Bold</option>
          <option value="700" ${data.fontWeight === '700' ? 'selected' : ''}>Bold</option>
          <option value="800" ${data.fontWeight === '800' ? 'selected' : ''}>Extra Bold</option>
        </select>
      </div>
    </div>
    <div class="tpl-prop-row">
      <div class="tpl-prop-item">
        <label>Font</label>
        <select onchange="tplUpdateElProp('fontFamily',this.value)">
          <option value="Arial" ${data.fontFamily === 'Arial' ? 'selected' : ''}>Arial</option>
          <option value="Syne, sans-serif" ${data.fontFamily === 'Syne, sans-serif' ? 'selected' : ''}>Syne</option>
          <option value="DM Sans, sans-serif" ${data.fontFamily === 'DM Sans, sans-serif' ? 'selected' : ''}>DM Sans</option>
          <option value="Georgia, serif" ${data.fontFamily === 'Georgia, serif' ? 'selected' : ''}>Georgia</option>
          <option value="monospace" ${data.fontFamily === 'monospace' ? 'selected' : ''}>Mono</option>
        </select>
      </div>
    </div>` : ''}
    <div style="padding:10px;">
      <button onclick="tplDeleteSelected()"
        style="background:rgba(248,113,113,.1);border:1px solid var(--red);color:var(--red);
               padding:8px;width:100%;cursor:pointer;border-radius:7px;font-family:var(--font-body);
               font-size:.85rem;display:flex;align-items:center;justify-content:center;gap:6px;">
        <i class="fa-solid fa-trash"></i> Delete Element
      </button>
    </div>`;
}

function tplUpdateElProp(prop, val) {
  if (!TPL.selectedEl) return;
  const { data, el } = TPL.selectedEl;

  if (['x','y','w','h','fontSize','strokeWidth'].includes(prop)) val = parseFloat(val);
  data[prop] = val;

  if (prop === 'x')          el.style.left       = val + 'px';
  if (prop === 'y')          el.style.top        = val + 'px';
  if (prop === 'w' && data.type !== 'text') el.style.width  = val + 'px';
  if (prop === 'h' && data.type !== 'text') el.style.height = val + 'px';
  if (prop === 'fill'   && data.type !== 'text') el.style.background = val;
  if (prop === 'stroke') el.style.borderColor = val;
  if (prop === 'color')  el.style.color  = val;
  if (prop === 'fontSize')   el.style.fontSize   = val + 'px';
  if (prop === 'fontWeight') el.style.fontWeight = val;
  if (prop === 'fontFamily') el.style.fontFamily = val;
}

function tplDeleteSelected() {
  if (!TPL.selectedEl) return;
  const key = TPL.currentPage;
  TPL.elements[key] = (TPL.elements[key] || []).filter(e => e.id !== TPL.selectedEl.data.id);
  TPL.selectedEl.el.remove();
  TPL.selectedEl = null;
  tplRenderLayers();
  tplDeselectAll();
}

function tplDuplicate() {
  if (!TPL.selectedEl) return;
  const key   = TPL.currentPage;
  const clone = JSON.parse(JSON.stringify(TPL.selectedEl.data));
  clone.id = ++TPL.elIdCounter;
  clone.x  += 20;
  clone.y  += 20;
  if (!TPL.elements[key]) TPL.elements[key] = [];
  TPL.elements[key].push(clone);
  tplRenderCanvas();

  const newEl = document.querySelector(`.tpl-element[data-id="${clone.id}"]`);
  if (newEl) tplSelectEl(clone, newEl);
}

function tplAddImage() {
  const url = prompt('Enter image URL:');
  if (!url) return;

  const key = TPL.currentPage;
  if (!TPL.elements[key]) TPL.elements[key] = [];

  const img = new Image();
  img.onload = () => {
    const data = {
      id:     ++TPL.elIdCounter,
      type:   'rect',
      x: 80, y: 60,
      w: Math.min(img.width, 280),
      h: Math.min(img.height, 200),
      fill:   `url(${url}) center / cover no-repeat`,
      stroke: 'transparent',
      strokeWidth: 0,
    };
    TPL.elements[key].push(data);
    tplRenderCanvas();
  };
  img.onerror = () => alert('Could not load that image URL.');
  img.src = url;
}

function tplRenderLayers() {
  const list = document.getElementById('tplLayersList');
  if (!list) return;

  const els = (TPL.elements[TPL.currentPage] || []).slice().reverse();
  const icons = { text: 'font', frame: 'border-all', circle: 'circle', rounded: 'square', triangle: 'play', line: 'minus', rect: 'square' };

  list.innerHTML = els.map(el => `
    <div class="tpl-layer-item ${TPL.selectedEl?.data?.id === el.id ? 'selected' : ''}"
         onclick="tplSelectLayerEl(${el.id})">
      <i class="fa-solid fa-${icons[el.type] || 'square'}"></i>
      <span>${el.type}${el.type === 'text' ? ` — "${(el.content || '').substring(0, 12)}"` : ''}</span>
    </div>`).join('');
}

function tplSelectLayerEl(id) {
  const key  = TPL.currentPage;
  const data = (TPL.elements[key] || []).find(e => e.id == id);
  if (!data) return;
  const el = document.querySelector(`.tpl-element[data-id="${id}"]`);
  if (el) tplSelectEl(data, el);
}

function tplSaveTemplate() {
  const name = prompt('Template name:', document.getElementById('tplEditorTitleLabel').textContent);
  if (!name) return;

  const category = prompt('Category (presentation, resume, logo, marketing, business, social, video, education, poster):', 'presentation');
  const desc     = prompt('Description:', 'Custom template');

  const templates = ls('sdpms_templates', demoTemplates);
  const allEls    = Object.values(TPL.elements).flat();

  if (TPL.editingId) {
    const idx = templates.findIndex(t => t.id == TPL.editingId);
    if (idx > -1) {
      templates[idx] = {
        ...templates[idx],
        name,
        category: category || 'presentation',
        desc:     desc || '',
        elements: allEls,
        pages:    TPL.pages,
        bg:       TPL.canvasBg,
      };
    }
  } else {
    templates.push({
      id:          Date.now(),
      name,
      category:    category || 'presentation',
      desc:        desc || '',
      previewIcon: 'fa-solid fa-palette',
      color:       document.getElementById('tplFillPicker')?.value || '#2563eb',
      elements:    allEls,
      pages:       TPL.pages,
      bg:          TPL.canvasBg,
    });
  }

  lsSet('sdpms_templates', templates);
  closeModal('templateEditorModal');
  renderTemplates();

  const btn = document.querySelector('.tpl-save-btn');
  if (btn) {
    const orig = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Saved!';
    setTimeout(() => { btn.innerHTML = orig; }, 2000);
  }
}


document.addEventListener('keydown', e => {
  const tag = document.activeElement.tagName;
  const editing = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement.isContentEditable;
  if (editing) return;

  if (e.key === 'Delete' && TPL.selectedEl) tplDeleteSelected();
  if ((e.key === 'd' || e.key === 'D') && TPL.selectedEl) tplDuplicate();
  if (e.key === 'Escape') tplDeselectAll();
  if (e.key === 'v' || e.key === 'V') tplSetTool('cursor', document.getElementById('tpl-tool-cursor'));
  if (e.key === 'r' || e.key === 'R') tplSetTool('rect',   document.getElementById('tpl-tool-rect'));
  if (e.key === 'o' || e.key === 'O') tplSetTool('circle', document.getElementById('tpl-tool-circle'));
  if (e.key === 't' || e.key === 'T') tplSetTool('text',   document.getElementById('tpl-tool-text'));
  if (e.key === 'f' || e.key === 'F') tplSetTool('frame',  document.getElementById('tpl-tool-frame'));
});

document.querySelectorAll('.modal-overlay').forEach(m => {
  m.addEventListener('click', e => {
    if (e.target === m) m.classList.remove('open');
  });
});

window.addEventListener('DOMContentLoaded', () => {
  setDate();

  const now = new Date();
  calYear  = now.getFullYear();
  calMonth = now.getMonth();
  buildCalendar(calYear, calMonth);

  loadStats();
  loadUsers();
  renderModerationQueue();
  renderActivityFeed();
  loadContent();
  renderCategories();
});