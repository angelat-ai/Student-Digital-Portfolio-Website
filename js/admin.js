const API = '/api';
let allUsers = [];
let currentPage = 1;
const PAGE_SIZE = 10;
let currentTemplateFilter = 'all';
let editorElements = [];
let editorSelectedEl = null;
let editorActiveTool = 'cursor';
let editorNextId = 1;

const defaultCategories = [
  { name: 'Arts', icon: 'fa-solid fa-palette', desc: 'Creative arts and design portfolios' },
  { name: 'Nursing', icon: 'fa-solid fa-heart-pulse', desc: 'Healthcare and nursing portfolios' },
  { name: 'Certificate', icon: 'fa-solid fa-certificate', desc: 'Professional certificate showcases' },
  { name: 'UX Designer', icon: 'fa-solid fa-pen-ruler', desc: 'UI/UX design portfolios' },
  { name: 'IT', icon: 'fa-solid fa-laptop-code', desc: 'Information technology projects' },
  { name: 'Engineering', icon: 'fa-solid fa-gear', desc: 'Engineering and technical portfolios' },
  { name: 'Creative', icon: 'fa-solid fa-wand-magic-sparkles', desc: 'Creative and multimedia works' },
  { name: 'Technical', icon: 'fa-solid fa-code', desc: 'Technical and programming projects' },
];

const demo = [
  { id: 1, name: 'Modern Portfolio', category: 'presentation', desc: 'Clean and modern portfolio design', previewIcon: 'fa-solid fa-layer-group', color: '#2563eb' },
  { id: 2, name: 'Creative Resume', category: 'resume', desc: 'Eye-catching resume template', previewIcon: 'fa-solid fa-file-alt', color: '#e879f9' },
  { id: 3, name: 'Tech Brand', category: 'logo', desc: 'Modern tech logo design', previewIcon: 'fa-solid fa-crown', color: '#fbbf24' },
  { id: 4, name: 'Marketing Pitch', category: 'marketing', desc: 'Professional marketing deck', previewIcon: 'fa-solid fa-chart-line', color: '#4ade80' },
  { id: 5, name: 'Business Card', category: 'business', desc: 'Elegant business card', previewIcon: 'fa-solid fa-id-card', color: '#f97316' },
  { id: 6, name: 'Instagram Post', category: 'social', desc: 'Engaging social media post', previewIcon: 'fa-brands fa-instagram', color: '#ec4899' },
  { id: 7, name: 'Video Intro', category: 'video', desc: 'Dynamic video opener', previewIcon: 'fa-solid fa-video', color: '#06b6d4' },
  { id: 8, name: 'Course Certificate', category: 'education', desc: 'Academic achievement certificate', previewIcon: 'fa-solid fa-award', color: '#8b5cf6' },
  { id: 9, name: 'Event Poster', category: 'poster', desc: 'Vibrant event poster', previewIcon: 'fa-solid fa-poster', color: '#ef4444' },
];

function ls(key, def) { try { return JSON.parse(localStorage.getItem(key)) ?? def; } catch { return def; } }
function lsSet(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-item').forEach(s => s.classList.remove('active'));
  const sec = document.getElementById('sec-' + name);
  if (sec) sec.classList.add('active');
  if (event && event.currentTarget) event.currentTarget.classList.add('active');
  if (name === 'categories') renderCategories();
  if (name === 'templates') renderTemplates();
  if (name === 'announcements') renderAnnouncements();
  if (name === 'users') renderUsersTable();
}

function logout() { localStorage.removeItem('sdpms_token'); localStorage.removeItem('sdpms_role'); window.location.href = 'login.html'; }

function setDate() {
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('currentDate').textContent = now.toLocaleDateString('en-US', opts);
}

async function loadStats() {
  try {
    const res = await fetch(`${API}/admin/stats/`, { headers: authHeaders() });
    if (res.ok) {
      const d = await res.json();
      document.getElementById('stat-users').textContent = d.total_users ?? 0;
      document.getElementById('stat-projects').textContent = d.projects_uploaded ?? 0;
      document.getElementById('stat-views').textContent = (d.portfolio_views ?? 0).toLocaleString();
      document.getElementById('stat-flags').textContent = d.flagged_content ?? 0;
      document.getElementById('stat-users-today').textContent = (d.users_today ?? 0) + ' Today';
      document.getElementById('stat-proj-today').textContent = (d.proj_today ?? 0) + ' Today';
      document.getElementById('stat-views-today').textContent = (d.views_today ?? 0) + ' today';
      return;
    }
  } catch {}
  const users = ls('sdpms_users', []);
  const projects = ls('sdpms_projects', []);
  document.getElementById('stat-users').textContent = users.length;
  document.getElementById('stat-projects').textContent = projects.length;
  document.getElementById('stat-views').textContent = 0;
  document.getElementById('stat-flags').textContent = ls('sdpms_flags', []).length;
}

function authHeaders() {
  const token = localStorage.getItem('sdpms_token');
  return token ? { 'Authorization': `Token ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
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
  const search = (document.getElementById('userSearchInput')?.value || document.getElementById('userSearch2')?.value || '').toLowerCase();
  const filtered = allUsers.filter(u => (u.name || '').toLowerCase().includes(search) || (u.email || '').toLowerCase().includes(search));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, totalPages);
  const page = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  ['usersTableBody', 'usersTableBody2'].forEach(id => {
    const tbody = document.getElementById(id);
    if (!tbody) return;
    if (page.length === 0) { tbody.innerHTML = '<tr><td colspan="6" class="empty-td">No users found</td></tr>'; }
    else {
      tbody.innerHTML = page.map(u => `<tr><td>${u.name || '-'}</td><td>${u.email || '-'}</td><td><span class="role-pill ${u.role || 'student'}">${u.role || 'student'}</span></td><td><span class="status-pill ${u.is_active !== false ? 'active' : 'suspended'}">${u.is_active !== false ? 'active' : 'suspended'}</span></td><td>${u.last_active || '—'}</td><td><div class="table-actions"><button class="btn-edit" onclick="editUser(${u.id})">Edit</button><button class="btn-suspend" onclick="toggleSuspend(${u.id})">${u.is_active !== false ? 'Suspend' : 'Restore'}</button></div></td></tr>`).join('');
    }
    document.getElementById(id === 'usersTableBody' ? 'pageInfo' : 'pageInfo2').textContent = `${currentPage} / ${totalPages}`;
  });
}

function filterUsers() { currentPage = 1; renderUsersTable(); }
function prevPage() { if (currentPage > 1) { currentPage--; renderUsersTable(); } }
function nextPage() { currentPage++; renderUsersTable(); }

function openAddUserModal() {
  document.getElementById('userModalTitle').textContent = 'Add New User';
  document.getElementById('u-name').value = ''; document.getElementById('u-age').value = '';
  document.getElementById('u-sex').value = 'Male'; document.getElementById('u-role').value = 'student';
  document.getElementById('u-address').value = ''; document.getElementById('u-email').value = '';
  document.getElementById('u-password').value = ''; document.getElementById('u-edit-id').value = '';
  document.getElementById('userModalError').textContent = '';
  openModal('addUserModal');
}

function editUser(id) {
  const user = allUsers.find(u => u.id == id);
  if (!user) return;
  document.getElementById('userModalTitle').textContent = 'Edit User';
  document.getElementById('u-name').value = user.name || ''; document.getElementById('u-age').value = user.age || '';
  document.getElementById('u-sex').value = user.sex || 'Male'; document.getElementById('u-role').value = user.role || 'student';
  document.getElementById('u-address').value = user.address || ''; document.getElementById('u-email').value = user.email || '';
  document.getElementById('u-password').value = ''; document.getElementById('u-edit-id').value = id;
  document.getElementById('userModalError').textContent = '';
  openModal('addUserModal');
}

async function saveUser() {
  const name = document.getElementById('u-name').value.trim();
  const age = document.getElementById('u-age').value;
  const sex = document.getElementById('u-sex').value;
  const role = document.getElementById('u-role').value;
  const address = document.getElementById('u-address').value.trim();
  const email = document.getElementById('u-email').value.trim();
  const password = document.getElementById('u-password').value;
  const editId = document.getElementById('u-edit-id').value;
  const errEl = document.getElementById('userModalError');
  if (!name || !email) { errEl.textContent = 'Name and email are required.'; return; }
  const body = { name, age, sex, role, address, email };
  if (password) body.password = password;
  try {
    const method = editId ? 'PATCH' : 'POST';
    const url = editId ? `${API}/users/${editId}/` : `${API}/register/`;
    const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
    if (res.ok) { closeModal('addUserModal'); await loadUsers(); loadStats(); return; }
    const err = await res.json(); errEl.textContent = err.detail || JSON.stringify(err);
  } catch {
    const users = ls('sdpms_users', []);
    if (editId) { const idx = users.findIndex(u => u.id == editId); if (idx > -1) users[idx] = { ...users[idx], name, age, sex, role, address, email }; }
    else { users.push({ id: Date.now(), name, age, sex, role, address, email, is_active: true, last_active: 'just now' }); }
    lsSet('sdpms_users', users); allUsers = users; closeModal('addUserModal'); renderUsersTable(); loadStats();
  }
}

function toggleSuspend(id) {
  const users = ls('sdpms_users', allUsers);
  const idx = users.findIndex(u => u.id == id);
  if (idx > -1) { users[idx].is_active = !users[idx].is_active; lsSet('sdpms_users', users); allUsers = users; renderUsersTable(); }
}

function renderModerationQueue() {
  const flags = ls('sdpms_flags', []);
  const el = document.getElementById('modQueue');
  if (!flags.length) { el.innerHTML = '<div class="empty-queue">No items to review</div>'; return; }
  el.innerHTML = flags.map((f, i) => `<div class="mod-item"><div class="mod-item-info"><div class="mod-icon"><i class="fa-solid fa-file"></i></div><div><div class="mod-name">${f.name}</div><div class="mod-reason">Reported: ${f.reason || 'inappropriate content'}</div></div></div><div class="mod-actions"><button class="btn-approve" onclick="resolveFlag(${i}, true)"><i class="fa-solid fa-check"></i></button><button class="btn-reject" onclick="resolveFlag(${i}, false)"><i class="fa-solid fa-xmark"></i></button></div></div>`).join('');
}

function resolveFlag(idx, approve) { const flags = ls('sdpms_flags', []); flags.splice(idx, 1); lsSet('sdpms_flags', flags); renderModerationQueue(); loadStats(); }

function renderActivityFeed() {
  const logs = ls('sdpms_logs', []);
  const el = document.getElementById('activityFeed');
  if (!logs.length) { el.innerHTML = '<div class="empty-queue">No recent activity</div>'; return; }
  el.innerHTML = logs.slice(0, 8).map(l => `<div class="activity-item"><div class="activity-dot ${l.color || 'gray'}"></div><div><div class="activity-text">${l.text}</div><div class="activity-time">${l.time}</div></div></div>`).join('');
}

let calYear, calMonth;
const calEvents = {};

function buildCalendar(year, month) {
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  let html = `<div class="cal-nav"><button onclick="changeMonth(-1)">&#8249;</button><span class="cal-month">${monthNames[month]} ${year}</span><button onclick="changeMonth(1)">&#8250;</button></div><div class="cal-grid">${days.map(d => `<div class="cal-header-day">${d}</div>`).join('')}`;
  for (let i = 0; i < firstDay; i++) html += '<div class="cal-day empty"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${month+1}-${d}`;
    const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    const hasEvent = calEvents[key] && calEvents[key].length > 0;
    html += `<div class="cal-day${isToday?' today':''}${hasEvent?' has-event':''}" onclick="showCalDay(${d},${month},${year})">${d}</div>`;
  }
  html += '</div>';
  document.getElementById('calendarWidget').innerHTML = html;
  document.getElementById('calendarEventView').style.display = 'none';
}

function changeMonth(dir) { calMonth += dir; if (calMonth > 11) { calMonth = 0; calYear++; } if (calMonth < 0) { calMonth = 11; calYear--; } buildCalendar(calYear, calMonth); }
function showCalDay(d, m, y) {
  const key = `${y}-${m+1}-${d}`;
  const events = calEvents[key] || [];
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const el = document.getElementById('calendarEventView');
  el.style.display = 'block';
  el.innerHTML = `<h4>${monthNames[m]} ${d}, ${y}</h4>${events.length ? events.map(e => `<div style="color:var(--text-muted);padding:4px 0;">${e}</div>`).join('') : '<div style="color:var(--text-dim);">No events for this day.</div>'}`;
}
function toggleCalendarModal() { openModal('calendarModal'); }

function loadContent() {
  const ct = ls('sdpms_content', {});
  if (ct.heroTitle) document.getElementById('ct-heroTitle').value = ct.heroTitle;
  if (ct.heroSub) document.getElementById('ct-heroSub').value = ct.heroSub;
  if (ct.stat1 !== undefined) document.getElementById('ct-stat1').value = ct.stat1;
  if (ct.stat2 !== undefined) document.getElementById('ct-stat2').value = ct.stat2;
  if (ct.stat3 !== undefined) document.getElementById('ct-stat3').value = ct.stat3;
  if (ct.ctaHead) document.getElementById('ct-ctaHead').value = ct.ctaHead;
  if (ct.ctaSub) document.getElementById('ct-ctaSub').value = ct.ctaSub;
  if (ct.cats) document.getElementById('ct-cats').value = ct.cats;
}

async function saveContent() {
  const data = { heroTitle: document.getElementById('ct-heroTitle').value, heroSub: document.getElementById('ct-heroSub').value, stat1: document.getElementById('ct-stat1').value, stat2: document.getElementById('ct-stat2').value, stat3: document.getElementById('ct-stat3').value, ctaHead: document.getElementById('ct-ctaHead').value, ctaSub: document.getElementById('ct-ctaSub').value, cats: document.getElementById('ct-cats').value };
  try { await fetch(`${API}/content/landing/`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(data) }); } catch {}
  lsSet('sdpms_content', data);
  const fb = document.getElementById('contentSaveFeedback');
  fb.textContent = '✓ Changes saved!'; setTimeout(() => { fb.textContent = ''; }, 3000);
}

async function sendAnnouncement() {
  const title = document.getElementById('ann-title').value.trim();
  const message = document.getElementById('ann-message').value.trim();
  const audience = document.getElementById('ann-audience').value;
  const fb = document.getElementById('annFeedback');
  if (!title || !message) { fb.className = 'save-feedback error'; fb.textContent = 'Please fill in all fields.'; return; }
  const ann = { title, message, audience, created_at: new Date().toLocaleString() };
  try { await fetch(`${API}/announcements/`, { method: 'POST', headers: authHeaders(), body: JSON.stringify(ann) }); } catch {}
  const anns = ls('sdpms_announcements', []); anns.unshift(ann); lsSet('sdpms_announcements', anns);
  document.getElementById('ann-title').value = ''; document.getElementById('ann-message').value = '';
  fb.className = 'save-feedback'; fb.textContent = '✓ Announcement sent!'; setTimeout(() => { fb.textContent = ''; }, 2000);
  renderAnnouncements();
}

function renderAnnouncements() {
  const anns = ls('sdpms_announcements', []);
  const el = document.getElementById('announcementsList');
  if (!anns.length) { el.innerHTML = '<h3 style="margin-bottom:16px;">Sent Announcements</h3><div class="empty-queue">No announcements yet</div>'; return; }
  el.innerHTML = '<h3 style="margin-bottom:16px;">Sent Announcements</h3>' + anns.map(a => `<div class="ann-item"><div class="ann-item-header"><div class="ann-title">${a.title}</div><div class="ann-audience">${a.audience || 'all'}</div></div><div class="ann-msg">${a.message}</div><div class="ann-date">${a.created_at}</div></div>`).join('');
}

function renderTemplates() {
  let templates = ls('sdpms_templates', demo);
  if (currentTemplateFilter !== 'all') templates = templates.filter(t => t.category === currentTemplateFilter);
  const el = document.getElementById('templatesGrid');
  if (!templates.length) { el.innerHTML = '<div class="empty-queue">No templates yet. Create one!</div>'; return; }
  el.innerHTML = templates.map(t => `<div class="template-card" onclick="editTemplate(${t.id})"><div class="template-preview" style="background:linear-gradient(135deg, ${t.color || '#2563eb'}, ${t.color || '#2563eb'}88);"><i class="${t.previewIcon || 'fa-solid fa-palette'}" style="font-size:3rem;"></i></div><div class="template-info"><div class="template-title">${t.name}</div><div class="template-category">${t.category}</div><div class="template-desc">${t.desc || ''}</div><div class="template-actions"><button onclick="event.stopPropagation();deleteTemplate(${t.id})">Delete</button><button onclick="event.stopPropagation();editTemplate(${t.id})">Edit</button></div></div></div>`).join('');
}

function filterTemplates(cat) {
  currentTemplateFilter = cat;
  document.querySelectorAll('.template-cat-btn').forEach(btn => btn.classList.remove('active'));
  event.currentTarget.classList.add('active');
  renderTemplates();
}

function openTemplateEditor() {
  editorElements = [];
  editorSelectedEl = null;
  renderEditorCanvas();
  openModal('templateEditorModal');
}

function editTemplate(id) {
  const templates = ls('sdpms_templates', demo);
  const template = templates.find(t => t.id == id);
  if (template && template.elements) editorElements = JSON.parse(JSON.stringify(template.elements));
  else editorElements = [];
  editorSelectedEl = null;
  renderEditorCanvas();
  openModal('templateEditorModal');
}

function deleteTemplate(id) {
  let templates = ls('sdpms_templates', demo);
  templates = templates.filter(t => t.id != id);
  lsSet('sdpms_templates', templates);
  renderTemplates();
}

function renderEditorCanvas() {
  const canvas = document.getElementById('editorCanvas');
  const msg = document.querySelector('.canvas-placeholder');
  canvas.querySelectorAll('.editor-element').forEach(e => e.remove());
  if (editorElements.length === 0) msg.style.display = 'flex';
  else { msg.style.display = 'none'; editorElements.forEach(el => renderEditorElement(el)); }
}

function renderEditorElement(data) {
  const canvas = document.getElementById('editorCanvas');
  const el = document.createElement('div');
  el.dataset.id = data.id;
  el.className = `editor-element ${data.type}-el`;
  el.style.left = data.x + 'px'; el.style.top = data.y + 'px';
  if (data.type === 'text') {
    el.contentEditable = true;
    el.textContent = data.content || 'Text';
    el.style.fontSize = (data.fontSize || 16) + 'px';
    el.style.color = data.color || '#000';
    el.style.fontFamily = 'Arial, sans-serif';
    el.addEventListener('input', () => { data.content = el.textContent; });
  } else {
    el.style.width = (data.w || 100) + 'px';
    el.style.height = (data.h || 60) + 'px';
    el.style.background = data.fill || '#2563eb';
    if (data.type === 'circle') el.style.borderRadius = '50%';
    else if (data.type === 'frame') { el.style.background = 'rgba(37,99,235,0.1)'; el.style.border = '2px dashed #2563eb'; }
  }
  el.addEventListener('click', e => { e.stopPropagation(); selectEditorElement(data, el); });
  makeDraggableEditor(el, data);
  canvas.appendChild(el);
}

function makeDraggableEditor(el, data) {
  el.addEventListener('mousedown', e => {
    if (el.contentEditable === 'true' && document.activeElement === el) return;
    e.stopPropagation();
    selectEditorElement(data, el);
    const startX = e.clientX - data.x, startY = e.clientY - data.y;
    const onMove = ev => { data.x = ev.clientX - startX; data.y = ev.clientY - startY; el.style.left = data.x + 'px'; el.style.top = data.y + 'px'; updateEditorProps(data); };
    const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
    document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp);
  });
}

function selectEditorElement(data, el) {
  document.querySelectorAll('.editor-element').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  editorSelectedEl = { data, el };
  updateEditorProps(data);
}

function deselectEditorElement() {
  document.querySelectorAll('.editor-element').forEach(e => e.classList.remove('selected'));
  editorSelectedEl = null;
  document.getElementById('editorPropsPanel').innerHTML = '<div class="editor-props-empty">Select an element to edit</div>';
}

function updateEditorProps(data) {
  const panel = document.getElementById('editorPropsPanel');
  panel.innerHTML = `<div class="prop-row"><div class="prop-item"><label>X</label><input type="number" value="${Math.round(data.x)}" onchange="updateEditorProp('x', this.value)"></div><div class="prop-item"><label>Y</label><input type="number" value="${Math.round(data.y)}" onchange="updateEditorProp('y', this.value)"></div></div>${data.w !== undefined ? `<div class="prop-row"><div class="prop-item"><label>W</label><input type="number" value="${data.w}" onchange="updateEditorProp('w', this.value)"></div><div class="prop-item"><label>H</label><input type="number" value="${data.h}" onchange="updateEditorProp('h', this.value)"></div></div>` : ''}<div class="prop-row"><div class="prop-item"><label>Fill/Color</label><input type="color" value="${data.fill || data.color || '#2563eb'}" onchange="updateEditorProp('fill', this.value)"></div></div>${data.type === 'text' ? `<div class="prop-row"><div class="prop-item"><label>Font Size</label><input type="number" value="${data.fontSize || 16}" onchange="updateEditorProp('fontSize', this.value)"></div></div>` : ''}<button onclick="editorDeleteSelected()" style="margin-top:10px;width:100%;padding:8px;background:rgba(248,113,113,0.15);border:1px solid var(--red);color:var(--red);border-radius:8px;cursor:pointer;">Delete Element</button>`;
}

function updateEditorProp(prop, val) {
  if (!editorSelectedEl) return;
  const { data, el } = editorSelectedEl;
  if (['x','y','w','h','fontSize'].includes(prop)) val = parseFloat(val);
  data[prop] = val;
  if (prop === 'x') el.style.left = val + 'px';
  else if (prop === 'y') el.style.top = val + 'px';
  else if (prop === 'w') el.style.width = val + 'px';
  else if (prop === 'h') el.style.height = val + 'px';
  else if (prop === 'fill') { data.fill = val; if (data.type !== 'text') el.style.background = val; else el.style.color = val; }
  else if (prop === 'fontSize') { data.fontSize = val; el.style.fontSize = val + 'px'; }
}

function editorSetTool(tool) { editorActiveTool = tool; }
function editorSetColor() { if (editorSelectedEl) updateEditorProp('fill', document.getElementById('editorColorPicker').value); }
function editorSetFontSize() { if (editorSelectedEl && editorSelectedEl.data.type === 'text') updateEditorProp('fontSize', document.getElementById('editorFontSize').value); }

function editorCanvasClick(e) {
  if (e.target === document.getElementById('editorCanvas')) deselectEditorElement();
  if (editorActiveTool === 'cursor') return;
  const canvas = document.getElementById('editorCanvas');
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  let newEl;
  if (editorActiveTool === 'text') newEl = { id: editorNextId++, type: 'text', x, y, content: 'New Text', fontSize: 16, color: '#000' };
  else if (editorActiveTool === 'rect') newEl = { id: editorNextId++, type: 'rect', x, y, w: 100, h: 60, fill: document.getElementById('editorColorPicker').value };
  else if (editorActiveTool === 'circle') newEl = { id: editorNextId++, type: 'circle', x, y, w: 60, h: 60, fill: document.getElementById('editorColorPicker').value };
  else if (editorActiveTool === 'frame') newEl = { id: editorNextId++, type: 'frame', x, y, w: 200, h: 150, fill: 'rgba(37,99,235,0.1)' };
  if (newEl) { editorElements.push(newEl); renderEditorCanvas(); document.querySelector('.canvas-placeholder').style.display = 'none'; }
}

function editorCanvasMouseDown(e) { if (e.target === document.getElementById('editorCanvas')) deselectEditorElement(); }

function editorDeleteSelected() {
  if (!editorSelectedEl) return;
  editorElements = editorElements.filter(e => e.id !== editorSelectedEl.data.id);
  editorSelectedEl.el.remove();
  editorSelectedEl = null;
  document.getElementById('editorPropsPanel').innerHTML = '<div class="editor-props-empty">Select an element to edit</div>';
}

function editorSaveTemplate() {
  const name = prompt('Enter template name:', 'My Template');
  if (!name) return;
  const category = prompt('Enter category (presentation, resume, logo, etc.):', 'presentation');
  const templates = ls('sdpms_templates', demo);
  const newId = Date.now();
  templates.push({ id: newId, name, category, desc: 'Custom template', previewIcon: 'fa-solid fa-palette', color: '#2563eb', elements: editorElements });
  lsSet('sdpms_templates', templates);
  closeModal('templateEditorModal');
  renderTemplates();
  alert('Template saved!');
}

function renderCategories() {
  let cats = ls('sdpms_categories', null);
  if (!cats) { cats = defaultCategories; lsSet('sdpms_categories', cats); }
  const el = document.getElementById('categoriesList');
  el.innerHTML = cats.map((c, i) => `<div class="cat-item"><div class="cat-info"><div class="cat-icon"><i class="${c.icon || 'fa-solid fa-folder'}"></i></div><div><div class="cat-name">${c.name}</div><div class="cat-desc">${c.desc || c.description || ''}</div></div></div><div class="cat-actions"><button class="btn-suspend" onclick="deleteCategory(${i})">Delete</button></div></div>`).join('');
}

function openAddCatModal() { openModal('addCatModal'); }
function saveCategory() {
  const name = document.getElementById('cat-name').value.trim();
  const icon = document.getElementById('cat-icon').value.trim() || 'fa-solid fa-folder';
  const desc = document.getElementById('cat-desc').value.trim();
  if (!name) { document.getElementById('catModalError').textContent = 'Name is required.'; return; }
  const cats = ls('sdpms_categories', defaultCategories);
  cats.push({ name, icon, desc }); lsSet('sdpms_categories', cats);
  closeModal('addCatModal'); renderCategories();
}
function deleteCategory(i) { const cats = ls('sdpms_categories', []); cats.splice(i, 1); lsSet('sdpms_categories', cats); renderCategories(); }

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('.modal-overlay').forEach(m => m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); }));

window.addEventListener('DOMContentLoaded', () => {
  setDate();
  const now = new Date(); calYear = now.getFullYear(); calMonth = now.getMonth();
  buildCalendar(calYear, calMonth);
  loadStats(); loadUsers(); renderModerationQueue(); renderActivityFeed(); loadContent(); renderCategories();
});