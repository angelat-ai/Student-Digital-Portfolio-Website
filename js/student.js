'use strict';

function ls(key, defaultVal) {
  try {
    const item = localStorage.getItem(key);
    return item !== null ? JSON.parse(item) : defaultVal;
  } catch {
    return defaultVal;
  }
}

function lsSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function logout() {
  localStorage.removeItem('sdpms_token');
  window.location.href = 'login.html';
}

function setDates() {
  const el = document.getElementById('currentDate');
  if (el) {
    el.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
}

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('sec-' + name);
  if (target) target.classList.add('active');
  document.querySelectorAll('.sidebar-item').forEach(s => s.classList.remove('active'));

  const sectionActions = {
    'dashboard':     () => renderDashboardProjects(),
    'projects':      () => renderProjectsGrid(),
    'editor':        () => { renderEditorProjects(); updatePortfolioHeader(); },
    'figma-editor':  () => initFigmaEditor(),
    'templates':     () => loadTemplates(),
    'share':         () => setShareUrl(),
    'public-view':   () => renderPublicView(),
    'settings':      () => loadSettings(),
    'upload':        () => {},
    'analytics':     () => {},
  };

  if (sectionActions[name]) sectionActions[name]();
  loadStats();
}

function showPortfolioTab(tab) {
  const tabs = ['portfolio', 'pprojects', 'resume', 'aboutme'];
  tabs.forEach(t => {
    const el = document.getElementById('ptab-' + t);
    if (el) el.style.display = t === tab ? 'block' : 'none';
  });
  document.querySelectorAll('.ptab').forEach((btn, i) => {
    btn.classList.toggle('active', tabs[i] === tab);
  });
  if (tab === 'resume') renderResumeTemplates();
  if (tab === 'aboutme') loadAboutMe();
}

async function loadStats() {
  let projects = ls('sdpms_my_projects', []);
  try {
    const token = localStorage.getItem('sdpms_token') || '';
    const res = await fetch('/api/projects/', {
      headers: { 'Authorization': `Token ${token}` },
    });
    if (res.ok) projects = await res.json();
  } catch { }

  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  set('s-projects', projects.length);
  set('s-views',    ls('sdpms_my_views', 0));
  set('s-clicks',   ls('sdpms_my_clicks', 0));
  set('s-reviews',  ls('sdpms_my_reviews', 0));
}

function getProjects() {
  return ls('sdpms_my_projects', []);
}

function projectCard(p, i) {
  const thumb = p.image_url
    ? `<img src="${p.image_url}" alt="${p.title}">`
    : '<i class="fa-regular fa-image"></i>';
  return `
    <div class="project-card">
      <div class="project-thumb">${thumb}</div>
      <div class="project-card-actions">
        <button class="btn-action-sm" onclick="editProject(${i})">
          <i class="fa-solid fa-pen"></i> Edit
        </button>
        <button class="btn-action-sm" onclick="openProjectSettings(${i})">
          <i class="fa-solid fa-gear"></i> Settings
        </button>
      </div>
    </div>`;
}

function renderDashboardProjects() {
  const grid = document.getElementById('dashProjectsGrid');
  if (!grid) return;
  const projects = getProjects();
  grid.innerHTML = projects.map((p, i) => projectCard(p, i)).join('') + uploadCardHTML();
}

function renderProjectsGrid() {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;
  const projects = getProjects();
  grid.innerHTML = projects.map((p, i) => projectCard(p, i)).join('') + uploadCardHTML();
}

function renderEditorProjects() {
  const grid = document.getElementById('editorProjectsGrid');
  if (!grid) return;
  const projects = getProjects();
  grid.innerHTML = projects.map(p => `
    <div class="project-card">
      <div class="project-thumb">
        ${p.image_url ? `<img src="${p.image_url}" alt="${p.title}">` : '<i class="fa-regular fa-image"></i>'}
      </div>
      <div style="padding:10px;">
        <div style="font-weight:600;">${p.title}</div>
        <div style="color:var(--text-muted);font-size:.75rem;">${p.category || ''}</div>
      </div>
    </div>`).join('') + uploadCardHTML();
}

function uploadCardHTML() {
  return `
    <div class="upload-card" onclick="showSection('upload')">
      <i class="fa-solid fa-plus"></i>
      <span>Upload Project</span>
    </div>`;
}

function editProject(i) {
  const projects = getProjects();
  if (!projects[i]) return;
  showSection('upload');
}

function openProjectSettings(i) {
  alert(`Project settings for project #${i + 1} — coming soon.`);
}

async function uploadProject() {
  const title = document.getElementById('up-title')?.value.trim();
  const fb = document.getElementById('uploadFeedback');
  if (!title) {
    if (fb) fb.textContent = '⚠ Title is required.';
    return;
  }
  const proj = {
    title,
    description:     document.getElementById('up-desc')?.value || '',
    category:        document.getElementById('up-cat')?.value || '',
    status:          document.getElementById('up-status')?.value || '',
    image_url:       document.getElementById('up-image')?.value || '',
    file_url:        document.getElementById('up-file')?.value || '',
    video_url:       document.getElementById('up-video')?.value || '',
    skills:          document.getElementById('up-skills')?.value || '',
    completion_date: document.getElementById('up-date')?.value || '',
  };
  try {
    await fetch('/api/projects/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(proj),
    });
  } catch { }
  const projects = ls('sdpms_my_projects', []);
  projects.unshift(proj);
  lsSet('sdpms_my_projects', projects);
  if (fb) fb.textContent = '✓ Uploaded!';
  loadStats();
  setTimeout(() => showSection('projects'), 1500);
}

function updatePortfolioHeader() {
  const profile = ls('sdpms_profile', {});
  const setEl = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setEl('ph-name',     (profile.name || 'ANGEL GARCIA').toUpperCase());
  setEl('ph-desc',     profile.program || 'Technical Portfolio');
  setEl('ph-category', profile.category || 'Certificate');
  setEl('ph-views',    ls('sdpms_my_views', 0));
  setEl('ph-updated',  profile.updated || 'Jan 2025');
  const coverEl = document.getElementById('portfolioCover');
  if (coverEl && profile.coverImage) {
    coverEl.innerHTML = `
      <img src="${profile.coverImage}" alt="cover">
      <div class="cover-edit-btn" onclick="openImageEditor('cover')">
        <i class="fa-solid fa-camera"></i> Edit Cover
      </div>`;
  }
  const avatarEl = document.getElementById('profileAvatarDisplay');
  if (avatarEl && profile.avatarImage) {
    avatarEl.innerHTML = `
      <img src="${profile.avatarImage}" alt="avatar">
      <div class="avatar-edit-overlay" onclick="openImageEditor('avatar')">
        <i class="fa-solid fa-camera"></i>
      </div>`;
  }
}

let pendingImageType = null;
const imgEditor = {
  img: null,
  canvas: null,
  ctx: null,
  imgX: 0, imgY: 0,
  imgW: 0, imgH: 0,
  isDragging: false,
  dragStartX: 0, dragStartY: 0,
  currentUrl: null,
};

function openImageEditor(type) {
  pendingImageType = type;
  const profile = ls('sdpms_profile', {});
  const titleEl = document.getElementById('imageEditorTitle');
  if (titleEl) titleEl.textContent = type === 'cover' ? 'Edit Cover Photo' : 'Edit Profile Photo';
  const canvas = document.getElementById('imageEditorCanvas');
  imgEditor.canvas = canvas;
  imgEditor.ctx = canvas.getContext('2d');
  const currentUrl = type === 'cover' ? (profile.coverImage || '') : (profile.avatarImage || '');
  const urlInput = document.getElementById('imageUrlInput');
  if (urlInput) urlInput.value = currentUrl || '';
  const preview = document.getElementById('imgUrlPreview');
  if (preview) preview.style.display = 'none';
  const copyFb = document.getElementById('imgCopyFeedback');
  if (copyFb) copyFb.textContent = '';
  if (currentUrl) {
    loadImageIntoEditor(currentUrl);
  } else {
    imgEditor.img = null;
    imgEditor.ctx.fillStyle = '#111b2e';
    imgEditor.ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  openModal('imageEditorModal');
}

function loadImageIntoEditor(url) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    imgEditor.img = img;
    imgEditor.currentUrl = url;
    fitImageToCanvas(img);
    drawImageEditor();
  };
  img.onerror = () => {
    imgEditor.ctx.fillStyle = '#111b2e';
    imgEditor.ctx.fillRect(0, 0, imgEditor.canvas.width, imgEditor.canvas.height);
    imgEditor.ctx.fillStyle = 'rgba(248,113,113,0.8)';
    imgEditor.ctx.font = '14px DM Sans';
    imgEditor.ctx.textAlign = 'center';
    imgEditor.ctx.fillText('Could not load image', imgEditor.canvas.width / 2, imgEditor.canvas.height / 2);
  };
  img.src = url;
}

function fitImageToCanvas(img) {
  const { canvas } = imgEditor;
  const maxW = canvas.width;
  const maxH = canvas.height;
  let w = img.width;
  let h = img.height;
  const ratio = Math.min(maxW / w, maxH / h);
  w = w * ratio;
  h = h * ratio;
  imgEditor.imgW = w;
  imgEditor.imgH = h;
  imgEditor.imgX = (maxW - w) / 2;
  imgEditor.imgY = (maxH - h) / 2;
}

function drawImageEditor() {
  const { canvas, ctx, img, imgX, imgY, imgW, imgH } = imgEditor;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#111b2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (img) {
    ctx.drawImage(img, imgX, imgY, imgW, imgH);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(imgX + imgW - 8, imgY + imgH - 8, 8, 8);
  }
}

function loadImageFromUrl() {
  const url = document.getElementById('imageUrlInput')?.value.trim();
  if (!url) return;
  const preview = document.getElementById('imgUrlPreview');
  const thumb = document.getElementById('imgUrlThumb');
  const status = document.getElementById('imgUrlStatus');
  if (thumb) thumb.src = url;
  if (preview) preview.style.display = 'block';
  if (status) status.textContent = 'Loading...';
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    imgEditor.img = img;
    imgEditor.currentUrl = url;
    fitImageToCanvas(img);
    drawImageEditor();
    if (status) status.textContent = '✓ Image loaded';
  };
  img.onerror = () => {
    if (status) { status.style.color = 'var(--red)'; status.textContent = '✗ Failed to load image'; }
  };
  img.src = url;
}

let urlPreviewTimer = null;
function previewImageUrl(val) {
  clearTimeout(urlPreviewTimer);
  if (!val) return;
  urlPreviewTimer = setTimeout(() => {
    const preview = document.getElementById('imgUrlPreview');
    const thumb = document.getElementById('imgUrlThumb');
    if (thumb) thumb.src = val;
    if (preview) preview.style.display = 'block';
  }, 600);
}

function imageEditorOpenFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      const urlInput = document.getElementById('imageUrlInput');
      if (urlInput) urlInput.value = '(local file)';
      imgEditor.currentUrl = dataUrl;
      loadImageIntoEditor(dataUrl);
      const preview = document.getElementById('imgUrlPreview');
      const thumb = document.getElementById('imgUrlThumb');
      if (thumb) thumb.src = dataUrl;
      if (preview) preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
  };
  input.click();
}

function imageEditorCopyUrl() {
  const copyFb = document.getElementById('imgCopyFeedback');
  if (!imgEditor.img) {
    if (copyFb) { copyFb.style.color = 'var(--red)'; copyFb.textContent = '✗ No image loaded'; }
    return;
  }
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = imgEditor.canvas.width;
  tempCanvas.height = imgEditor.canvas.height;
  const ctx = tempCanvas.getContext('2d');
  ctx.drawImage(imgEditor.img, imgEditor.imgX, imgEditor.imgY, imgEditor.imgW, imgEditor.imgH);
  const dataUrl = tempCanvas.toDataURL();
  navigator.clipboard.writeText(dataUrl).then(() => {
    if (copyFb) { copyFb.style.color = 'var(--green)'; copyFb.textContent = '✓ URL copied to clipboard'; }
    setTimeout(() => { if (copyFb) copyFb.textContent = ''; }, 3000);
  }).catch(() => {
    if (copyFb) { copyFb.style.color = 'var(--red)'; copyFb.textContent = '✗ Copy failed'; }
  });
}

function imageEditorApply() {
  if (!imgEditor.img) {
    alert('Please load an image first.');
    return;
  }
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = Math.round(imgEditor.imgW);
  tempCanvas.height = Math.round(imgEditor.imgH);
  tempCanvas.getContext('2d').drawImage(imgEditor.img, 0, 0, imgEditor.imgW, imgEditor.imgH);
  const finalUrl = tempCanvas.toDataURL();
  const profile = ls('sdpms_profile', {});
  if (pendingImageType === 'cover') {
    profile.coverImage = finalUrl;
    const coverEl = document.getElementById('portfolioCover');
    if (coverEl) {
      coverEl.innerHTML = `
        <img src="${finalUrl}" alt="cover">
        <div class="cover-edit-btn" onclick="openImageEditor('cover')">
          <i class="fa-solid fa-camera"></i> Edit Cover
        </div>`;
    }
  } else {
    profile.avatarImage = finalUrl;
    const avatarEl = document.getElementById('profileAvatarDisplay');
    if (avatarEl) {
      avatarEl.innerHTML = `
        <img src="${finalUrl}" alt="avatar">
        <div class="avatar-edit-overlay" onclick="openImageEditor('avatar')">
          <i class="fa-solid fa-camera"></i>
        </div>`;
    }
  }
  lsSet('sdpms_profile', profile);
  closeModal('imageEditorModal');
}

function setupImageEditorEvents() {
  const canvas = document.getElementById('imageEditorCanvas');
  if (!canvas) return;
  canvas.addEventListener('mousedown', (e) => {
    const { mx, my } = getCanvasMouse(canvas, e);
    const { imgX, imgY, imgW, imgH } = imgEditor;
    if (mx >= imgX && mx <= imgX + imgW && my >= imgY && my <= imgY + imgH) {
      imgEditor.isDragging = true;
      imgEditor.dragStartX = mx - imgX;
      imgEditor.dragStartY = my - imgY;
      e.preventDefault();
    }
  });
  window.addEventListener('mousemove', (e) => {
    if (!imgEditor.isDragging) return;
    const { mx, my } = getCanvasMouse(canvas, e);
    imgEditor.imgX = mx - imgEditor.dragStartX;
    imgEditor.imgY = my - imgEditor.dragStartY;
    drawImageEditor();
  });
  window.addEventListener('mouseup', () => {
    imgEditor.isDragging = false;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!imgEditor.img) return;
    const delta = e.deltaY > 0 ? 0.92 : 1.08;
    const newW = imgEditor.imgW * delta;
    if (newW < 40 || newW > 1600) return;
    const cx = imgEditor.imgX + imgEditor.imgW / 2;
    const cy = imgEditor.imgY + imgEditor.imgH / 2;
    const aspect = imgEditor.imgH / imgEditor.imgW;
    imgEditor.imgW = newW;
    imgEditor.imgH = newW * aspect;
    imgEditor.imgX = cx - imgEditor.imgW / 2;
    imgEditor.imgY = cy - imgEditor.imgH / 2;
    drawImageEditor();
  }, { passive: false });
}

function getCanvasMouse(canvas, e) {
  const rect = canvas.getBoundingClientRect();
  return {
    mx: (e.clientX - rect.left) * (canvas.width / rect.width),
    my: (e.clientY - rect.top) * (canvas.height / rect.height),
  };
}

const RESUME_TEMPLATES = [
  { name: 'Modern',    icon: 'fa-solid fa-file-alt',  color: '#2563eb' },
  { name: 'Classic',   icon: 'fa-solid fa-file',       color: '#0f766e' },
  { name: 'Technical', icon: 'fa-solid fa-code',       color: '#7c3aed' },
  { name: 'Creative',  icon: 'fa-solid fa-palette',    color: '#db2777' },
];

let currentResumeTemplate = 0;

function renderResumeTemplates() {
  const list = document.getElementById('resumeTemplatesList');
  if (!list) return;
  list.innerHTML = RESUME_TEMPLATES.map((t, i) => `
    <div class="resume-template-thumb ${i === currentResumeTemplate ? 'selected' : ''}"
         onclick="selectResumeTemplate(${i})">
      <i class="${t.icon}" style="color:${t.color}; font-size:1.5rem;"></i>
      <span>${t.name}</span>
    </div>`).join('');
  loadResumeFields();
  renderResumePreview();
}

function selectResumeTemplate(i) {
  currentResumeTemplate = i;
  renderResumeTemplates();
}

function loadResumeFields() {
  const r = ls('sdpms_resume', {});
  const fields = ['name','age','sex','nationality','email','phone','address','role','skills','edu','exp','summary','certs'];
  fields.forEach(f => {
    const el = document.getElementById('r-' + f);
    if (el) el.value = r[f] || '';
  });
}

function renderResumePreview() {
  const preview = document.getElementById('resumePreview');
  if (!preview) return;
  const r = ls('sdpms_resume', {});
  const tpl = RESUME_TEMPLATES[currentResumeTemplate];
  const border = tpl.color;
  preview.innerHTML = `
    <div style="border-top:4px solid ${border}; padding:16px; font-family:var(--font-body);">
      <h2 style="color:${border}; font-family:var(--font-display); margin-bottom:4px;">${r.name || 'Your Name'}</h2>
      <p style="color:var(--text-muted); font-size:.85rem; margin-bottom:12px;">
        ${r.role || 'Student'}
        ${r.email ? ` · ${r.email}` : ''}
        ${r.phone ? ` · ${r.phone}` : ''}
      </p>
      ${r.address ? `<p style="color:var(--text-muted);font-size:.82rem;margin-bottom:12px;">📍 ${r.address}</p>` : ''}
      ${r.summary ? `<div style="background:rgba(255,255,255,.04);border-left:3px solid ${border};padding:10px;border-radius:4px;margin-bottom:14px;font-size:.88rem;">${r.summary}</div>` : ''}
      ${r.skills ? `
        <div style="margin-bottom:14px;">
          <strong style="color:${border}; font-size:.82rem; text-transform:uppercase; letter-spacing:.06em;">Skills</strong>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
            ${r.skills.split(',').map(s => `<span style="background:rgba(37,99,235,.15);border:1px solid rgba(37,99,235,.25);padding:2px 10px;border-radius:20px;font-size:.78rem;">${s.trim()}</span>`).join('')}
          </div>
        </div>` : ''}
      ${r.edu ? `
        <div style="margin-bottom:12px;">
          <strong style="color:${border}; font-size:.82rem; text-transform:uppercase; letter-spacing:.06em;">Education</strong>
          <p style="margin-top:6px;font-size:.88rem;white-space:pre-line;">${r.edu}</p>
        </div>` : ''}
      ${r.exp ? `
        <div style="margin-bottom:12px;">
          <strong style="color:${border}; font-size:.82rem; text-transform:uppercase; letter-spacing:.06em;">Experience</strong>
          <p style="margin-top:6px;font-size:.88rem;white-space:pre-line;">${r.exp}</p>
        </div>` : ''}
      ${r.certs ? `
        <div style="margin-bottom:12px;">
          <strong style="color:${border}; font-size:.82rem; text-transform:uppercase; letter-spacing:.06em;">Certifications</strong>
          <p style="margin-top:6px;font-size:.88rem;white-space:pre-line;">${r.certs}</p>
        </div>` : ''}
    </div>`;
}

function saveResume() {
  const fields = ['name','age','sex','nationality','email','phone','address','role','skills','edu','exp','summary','certs'];
  const data = {};
  fields.forEach(f => {
    const el = document.getElementById('r-' + f);
    data[f] = el ? el.value : '';
  });
  data.template = currentResumeTemplate;
  lsSet('sdpms_resume', data);
  renderResumePreview();
  const fb = document.getElementById('resumeSaveFb');
  if (fb) {
    fb.textContent = '✓ Resume saved!';
    setTimeout(() => { fb.textContent = ''; }, 2500);
  }
}

function setupResumeListeners() {
  const fields = ['r-name','r-age','r-sex','r-nationality','r-email','r-phone','r-address','r-role','r-skills','r-edu','r-exp','r-summary','r-certs'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', renderResumePreview);
  });
}

function loadAboutMe() {
  const data = ls('sdpms_aboutme', {});
  const fields = ['bio', 'interests', 'languages', 'github', 'linkedin', 'goals'];
  fields.forEach(f => {
    const el = document.getElementById('am-' + f);
    if (el) el.value = data[f] || '';
  });
  renderAboutMePreview();
}

function renderAboutMePreview() {
  const data = {
    bio:       document.getElementById('am-bio')?.value || '',
    interests: document.getElementById('am-interests')?.value || '',
    languages: document.getElementById('am-languages')?.value || '',
    github:    document.getElementById('am-github')?.value || '',
    linkedin:  document.getElementById('am-linkedin')?.value || '',
    goals:     document.getElementById('am-goals')?.value || '',
  };
  const preview = document.getElementById('aboutmePreview');
  if (!preview) return;
  if (!data.bio && !data.interests && !data.goals) {
    preview.innerHTML = `
      <div class="aboutme-preview-inner">
        <p class="aboutme-preview-empty"><i class="fa-regular fa-user"></i> Fill in the fields above and save to preview.</p>
      </div>`;
    return;
  }
  preview.innerHTML = `
    <div style="padding:4px;">
      <h4 style="font-family:var(--font-display);color:var(--accent-light);margin-bottom:14px;">Preview</h4>
      ${data.bio ? `<p style="margin-bottom:14px;line-height:1.7;font-size:.9rem;">${data.bio}</p>` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
        ${data.interests ? `<div><div style="font-size:.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px;">Interests</div><div style="font-size:.88rem;">${data.interests}</div></div>` : ''}
        ${data.languages ? `<div><div style="font-size:.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px;">Languages</div><div style="font-size:.88rem;">${data.languages}</div></div>` : ''}
      </div>
      ${data.goals ? `<div style="background:rgba(37,99,235,.08);border-left:3px solid var(--accent);padding:10px;border-radius:4px;margin-bottom:14px;font-size:.88rem;">${data.goals}</div>` : ''}
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        ${data.github ? `<a href="${data.github}" target="_blank" style="color:var(--accent-light);font-size:.85rem;text-decoration:none;display:flex;align-items:center;gap:6px;"><i class="fa-brands fa-github"></i> GitHub</a>` : ''}
        ${data.linkedin ? `<a href="${data.linkedin}" target="_blank" style="color:var(--accent-light);font-size:.85rem;text-decoration:none;display:flex;align-items:center;gap:6px;"><i class="fa-brands fa-linkedin"></i> LinkedIn</a>` : ''}
      </div>
    </div>`;
}

function saveAboutMe() {
  const data = {
    bio:       document.getElementById('am-bio')?.value || '',
    interests: document.getElementById('am-interests')?.value || '',
    languages: document.getElementById('am-languages')?.value || '',
    github:    document.getElementById('am-github')?.value || '',
    linkedin:  document.getElementById('am-linkedin')?.value || '',
    goals:     document.getElementById('am-goals')?.value || '',
  };
  lsSet('sdpms_aboutme', data);
  renderAboutMePreview();
  const fb = document.getElementById('aboutmeSaveFb');
  if (fb) {
    fb.textContent = '✓ About Me saved!';
    setTimeout(() => { fb.textContent = ''; }, 2500);
  }
}

function setupAboutMeListeners() {
  const fields = ['am-bio','am-interests','am-languages','am-github','am-linkedin','am-goals'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', renderAboutMePreview);
  });
}

let selectedEl = null;
let activeTool = 'cursor';
let figmaPages = ['Page 1'];
let figmaCurrentPage = 0;
let figmaElements = {};
let elIdCounter = 0;
let figmaZoom = 1;

function initFigmaEditor() {
  const saved = ls('sdpms_figma', { pages: ['Page 1'], elements: {} });
  figmaPages = saved.pages || ['Page 1'];
  figmaElements = saved.elements || {};
  figmaCurrentPage = 0;
  renderFigmaPages();
  renderFigmaCanvas();
  setCanvasBgFromStorage();
}

function setCanvasBgFromStorage() {
  const bg = ls('sdpms_figma_bg', '#1a2744');
  const canvas = document.getElementById('figmaCanvas');
  const picker = document.getElementById('canvasBgPicker');
  if (canvas) canvas.style.background = bg;
  if (picker) picker.value = bg;
}

function setCanvasBg(color) {
  const canvas = document.getElementById('figmaCanvas');
  if (canvas) canvas.style.background = color;
  lsSet('sdpms_figma_bg', color);
}

function renderFigmaPages() {
  const list = document.getElementById('figmaPagesList');
  if (!list) return;
  list.innerHTML = figmaPages.map((p, i) => `
    <div class="figma-page-item ${i === figmaCurrentPage ? 'active' : ''}"
         onclick="switchPage(${i})">
      <i class="fa-regular fa-file"></i> ${p}
    </div>`).join('');
}

function switchPage(i) {
  figmaCurrentPage = i;
  renderFigmaPages();
  renderFigmaCanvas();
  selectedEl = null;
  document.getElementById('figmaPropsContent').innerHTML = `
    <div class="props-placeholder">
      <i class="fa-regular fa-hand-pointer"></i>
      <p>Select an element</p>
    </div>`;
}

function addPage() {
  figmaPages.push(`Page ${figmaPages.length + 1}`);
  figmaCurrentPage = figmaPages.length - 1;
  renderFigmaPages();
  renderFigmaCanvas();
}

function switchFigmaTab(tab, btn) {
  document.querySelectorAll('.figma-tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function setTool(tool, btn) {
  activeTool = tool;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function zoomIn() {
  figmaZoom = Math.min(3, figmaZoom + 0.1);
  applyZoom();
}

function zoomOut() {
  figmaZoom = Math.max(0.3, figmaZoom - 0.1);
  applyZoom();
}

function resetZoom() {
  figmaZoom = 1;
  applyZoom();
}

function applyZoom() {
  const wrapper = document.getElementById('figmaCanvasWrapper');
  if (wrapper) wrapper.style.transform = `scale(${figmaZoom})`;
  const label = document.getElementById('zoomLabel');
  if (label) label.textContent = `${Math.round(figmaZoom * 100)}%`;
}

function canvasClick(e) {
  if (activeTool === 'cursor') return;
  const canvas = document.getElementById('figmaCanvas');
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / figmaZoom;
  const y = (e.clientY - rect.top) / figmaZoom;
  const key = figmaCurrentPage;
  if (!figmaElements[key]) figmaElements[key] = [];
  let data = null;
  switch (activeTool) {
    case 'frame':
      data = { type: 'frame', x, y, w: 240, h: 160, fill: 'rgba(255,255,255,0.03)', stroke: 'rgba(255,255,255,0.2)', strokeWidth: 1 };
      break;
    case 'rect':
      data = { type: 'rect', x, y, w: 120, h: 80, fill: '#3b82f6', stroke: '#ffffff', strokeWidth: 1 };
      break;
    case 'rounded':
      data = { type: 'rounded', x, y, w: 120, h: 80, fill: '#8b5cf6', stroke: '#ffffff', strokeWidth: 1 };
      break;
    case 'circle':
      data = { type: 'circle', x, y, w: 80, h: 80, fill: '#4ade80', stroke: '#ffffff', strokeWidth: 1 };
      break;
    case 'triangle':
      data = { type: 'triangle', x, y, w: 80, h: 80, fill: '#fbbf24', stroke: 'none', strokeWidth: 0 };
      break;
    case 'line':
      data = { type: 'line', x, y, w: 150, h: 2, fill: '#60a5fa', stroke: '#60a5fa', strokeWidth: 2 };
      break;
    case 'text':
      data = { type: 'text', x, y, content: 'Text', fontSize: 18, color: '#ffffff', fontWeight: '400' };
      break;
  }
  if (data) {
    data.id = ++elIdCounter;
    figmaElements[key].push(data);
    renderFigmaCanvas();
    const newEl = document.querySelector(`.figma-element[data-id="${data.id}"]`);
    if (newEl) selectFigmaEl(data, newEl);
  }
}

function canvasMouseDown(e) {
  if (e.target === document.getElementById('figmaCanvas')) {
    deselectFigmaEl();
  }
}

function renderFigmaCanvas() {
  const canvas = document.getElementById('figmaCanvas');
  const emptyMsg = document.getElementById('canvasEmptyMsg');
  if (!canvas) return;
  const key = figmaCurrentPage;
  const els = figmaElements[key] || [];
  canvas.querySelectorAll('.figma-element').forEach(e => e.remove());
  if (emptyMsg) emptyMsg.style.display = els.length === 0 ? 'flex' : 'none';
  els.forEach(el => renderFigmaElDOM(el));
  renderFigmaLayers();
}

function renderFigmaElDOM(data) {
  const canvas = document.getElementById('figmaCanvas');
  const el = document.createElement('div');
  el.dataset.id = data.id;
  el.className = `figma-element ${data.type}-el`;
  el.style.left = data.x + 'px';
  el.style.top = data.y + 'px';
  if (data.type === 'text') {
    el.contentEditable = 'true';
    el.textContent = data.content || 'Text';
    el.style.fontSize = (data.fontSize || 18) + 'px';
    el.style.color = data.color || '#fff';
    el.style.fontWeight = data.fontWeight || '400';
    el.style.minWidth = '40px';
    el.style.outline = 'none';
    el.addEventListener('input', () => { data.content = el.textContent; });
  } else if (data.type === 'triangle') {
    const size = Math.min(data.w || 80, data.h || 80);
    el.style.width = '0';
    el.style.height = '0';
    el.style.borderLeft = `${size / 2}px solid transparent`;
    el.style.borderRight = `${size / 2}px solid transparent`;
    el.style.borderBottom = `${size}px solid ${data.fill || '#fbbf24'}`;
    el.style.background = 'none';
  } else if (data.type === 'line') {
    el.style.width = (data.w || 150) + 'px';
    el.style.height = (data.strokeWidth || 2) + 'px';
    el.style.background = data.fill || '#60a5fa';
    el.style.borderRadius = '2px';
  } else {
    el.style.width = (data.w || 120) + 'px';
    el.style.height = (data.h || 80) + 'px';
    el.style.background = data.fill || '#3b82f6';
    el.style.border = `${data.strokeWidth || 1}px solid ${data.stroke || 'transparent'}`;
  }
  el.addEventListener('click', (e) => { e.stopPropagation(); selectFigmaEl(data, el); });
  el.addEventListener('dblclick', (e) => {
    if (data.type === 'text') { el.focus(); e.stopPropagation(); }
  });
  makeDraggableFigma(el, data);
  if (data.type !== 'text' && data.type !== 'line') makeResizable(el, data);
  canvas.appendChild(el);
}

function makeDraggableFigma(el, data) {
  el.addEventListener('mousedown', (e) => {
    if (data.type === 'text' && document.activeElement === el) return;
    e.stopPropagation();
    selectFigmaEl(data, el);
    const startX = e.clientX - data.x;
    const startY = e.clientY - data.y;
    const onMove = (ev) => {
      data.x = ev.clientX - startX;
      data.y = ev.clientY - startY;
      el.style.left = data.x + 'px';
      el.style.top = data.y + 'px';
      updatePropsPanel(data);
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

function makeResizable(el, data) {
  const handle = document.createElement('div');
  handle.className = 'figma-resize-handle';
  el.appendChild(handle);
  handle.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    const startW = data.w;
    const startH = data.h;
    const startX = e.clientX;
    const startY = e.clientY;
    const onMove = (ev) => {
      data.w = Math.max(20, startW + (ev.clientX - startX));
      data.h = Math.max(20, startH + (ev.clientY - startY));
      el.style.width = data.w + 'px';
      el.style.height = data.h + 'px';
      updatePropsPanel(data);
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

function selectFigmaEl(data, el) {
  document.querySelectorAll('.figma-element').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  selectedEl = { data, el };
  updatePropsPanel(data);
  renderFigmaLayers();
  const fillPicker = document.getElementById('elementColorPicker');
  const strokePicker = document.getElementById('elementStrokePicker');
  if (fillPicker && data.fill && !data.fill.startsWith('rgba') && !data.fill.startsWith('url')) {
    fillPicker.value = data.fill;
  }
  if (strokePicker && data.stroke && data.stroke !== 'none' && !data.stroke.startsWith('rgba')) {
    strokePicker.value = data.stroke;
  }
}

function deselectFigmaEl() {
  document.querySelectorAll('.figma-element').forEach(e => e.classList.remove('selected'));
  selectedEl = null;
  const propsEl = document.getElementById('figmaPropsContent');
  if (propsEl) {
    propsEl.innerHTML = `
      <div class="props-placeholder">
        <i class="fa-regular fa-hand-pointer"></i>
        <p>Select an element</p>
      </div>`;
  }
}

function updatePropsPanel(data) {
  const panel = document.getElementById('figmaPropsContent');
  if (!panel) return;
  const isText = data.type === 'text';
  panel.innerHTML = `
    <div class="prop-section">Position</div>
    <div class="prop-row">
      <div class="prop-item">
        <label>X</label>
        <input type="number" value="${Math.round(data.x)}" onchange="updateElProp('x', this.value)">
      </div>
      <div class="prop-item">
        <label>Y</label>
        <input type="number" value="${Math.round(data.y)}" onchange="updateElProp('y', this.value)">
      </div>
    </div>
    ${!isText ? `
    <div class="prop-section">Size</div>
    <div class="prop-row">
      <div class="prop-item">
        <label>W</label>
        <input type="number" value="${data.w || 120}" onchange="updateElProp('w', this.value)">
      </div>
      <div class="prop-item">
        <label>H</label>
        <input type="number" value="${data.h || 80}" onchange="updateElProp('h', this.value)">
      </div>
    </div>` : ''}
    <div class="prop-section">Appearance</div>
    <div class="prop-row">
      <div class="prop-item">
        <label>Fill</label>
        <input type="color" value="${(data.fill && !data.fill.startsWith('rgba') && !data.fill.startsWith('url')) ? data.fill : '#3b82f6'}" onchange="updateElProp('fill', this.value)">
      </div>
      <div class="prop-item">
        <label>Stroke</label>
        <input type="color" value="${(data.stroke && data.stroke !== 'none' && !data.stroke.startsWith('rgba')) ? data.stroke : '#ffffff'}" onchange="updateElProp('stroke', this.value)">
      </div>
    </div>
    ${isText ? `
    <div class="prop-section">Typography</div>
    <div class="prop-row">
      <div class="prop-item">
        <label>Size</label>
        <input type="number" value="${data.fontSize || 18}" onchange="updateElProp('fontSize', this.value)">
      </div>
      <div class="prop-item">
        <label>Color</label>
        <input type="color" value="${data.color || '#ffffff'}" onchange="updateElProp('color', this.value)">
      </div>
    </div>` : ''}
    <div style="padding:10px;">
      <button onclick="deleteSelectedEl()"
        style="background:rgba(248,113,113,.1);border:1px solid var(--red);color:var(--red);
               padding:8px;width:100%;cursor:pointer;border-radius:7px;font-family:var(--font-body);
               font-size:.85rem;display:flex;align-items:center;justify-content:center;gap:6px;">
        <i class="fa-solid fa-trash"></i> Delete Element
      </button>
    </div>`;
}

function updateElProp(prop, val) {
  if (!selectedEl) return;
  const { data, el } = selectedEl;
  if (['x', 'y', 'w', 'h', 'fontSize', 'strokeWidth'].includes(prop)) {
    val = parseFloat(val);
  }
  data[prop] = val;
  if (prop === 'x') el.style.left = val + 'px';
  if (prop === 'y') el.style.top = val + 'px';
  if (prop === 'w' && data.type !== 'text') el.style.width = val + 'px';
  if (prop === 'h' && data.type !== 'text') el.style.height = val + 'px';
  if (prop === 'fill' && data.type !== 'triangle') el.style.background = val;
  if (prop === 'stroke') el.style.border = `${data.strokeWidth || 1}px solid ${val}`;
  if (prop === 'color') el.style.color = val;
  if (prop === 'fontSize') el.style.fontSize = val + 'px';
}

function deleteSelectedEl() {
  if (!selectedEl) return;
  const key = figmaCurrentPage;
  figmaElements[key] = (figmaElements[key] || []).filter(e => e.id !== selectedEl.data.id);
  selectedEl.el.remove();
  selectedEl = null;
  const propsEl = document.getElementById('figmaPropsContent');
  if (propsEl) {
    propsEl.innerHTML = `
      <div class="props-placeholder">
        <i class="fa-regular fa-hand-pointer"></i>
        <p>Select an element</p>
      </div>`;
  }
  renderFigmaLayers();
}

function duplicateSelected() {
  if (!selectedEl) return;
  const key = figmaCurrentPage;
  if (!figmaElements[key]) figmaElements[key] = [];
  const clone = JSON.parse(JSON.stringify(selectedEl.data));
  clone.id = ++elIdCounter;
  clone.x += 20;
  clone.y += 20;
  figmaElements[key].push(clone);
  renderFigmaCanvas();
  const newEl = document.querySelector(`.figma-element[data-id="${clone.id}"]`);
  if (newEl) selectFigmaEl(clone, newEl);
}

function renderFigmaLayers() {
  const list = document.getElementById('figmaLayersList');
  if (!list) return;
  const key = figmaCurrentPage;
  const els = (figmaElements[key] || []).slice().reverse();
  const typeIcons = {
    text: 'font', frame: 'border-all', circle: 'circle',
    rounded: 'square', triangle: 'play', line: 'minus',
  };
  list.innerHTML = els.map(el => `
    <div class="figma-layer-item ${selectedEl?.data?.id === el.id ? 'selected' : ''}"
         onclick="selectLayerEl(${el.id})">
      <i class="fa-solid fa-${typeIcons[el.type] || 'square'}"></i>
      <span>${el.type}${el.type === 'text' ? ` — "${(el.content || '').substring(0, 10)}"` : ''}</span>
    </div>`).join('');
}

function selectLayerEl(id) {
  const key = figmaCurrentPage;
  const data = (figmaElements[key] || []).find(e => e.id == id);
  if (!data) return;
  const el = document.querySelector(`.figma-element[data-id="${id}"]`);
  if (el) selectFigmaEl(data, el);
}

function addImageElement() {
  const url = prompt('Enter image URL:');
  if (!url) return;
  const key = figmaCurrentPage;
  if (!figmaElements[key]) figmaElements[key] = [];
  const img = new Image();
  img.onload = () => {
    const data = {
      id: ++elIdCounter,
      type: 'rect',
      x: 100, y: 80,
      w: Math.min(img.width, 300),
      h: Math.min(img.height, 200),
      fill: `url(${url}) center / cover no-repeat`,
      stroke: 'rgba(255,255,255,0.2)',
      strokeWidth: 1,
    };
    figmaElements[key].push(data);
    renderFigmaCanvas();
  };
  img.onerror = () => {
    alert('Could not load that image URL.');
  };
  img.src = url;
}

function updateSelectedColor(color) {
  if (selectedEl) updateElProp('fill', color);
}

function updateSelectedStroke(color) {
  if (selectedEl) updateElProp('stroke', color);
}

function saveFigma() {
  lsSet('sdpms_figma', { pages: figmaPages, elements: figmaElements });
  const btn = document.querySelector('.btn-save-figma');
  if (btn) {
    const orig = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Saved!';
    btn.style.background = 'var(--green)';
    btn.style.color = '#0a1628';
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.style.background = '';
      btn.style.color = '';
    }, 2000);
  }
}

function previewFigma() {
  alert('Preview mode — full preview will show the live portfolio page.');
}

function loadTemplates() {
  let templates = ls('sdpms_templates', []);
  if (templates.length === 0) {
    templates = [
      { id: 1, name: 'Modern Dark', elements: [] },
      { id: 2, name: 'Tech Blue',   elements: [] },
      { id: 3, name: 'Minimal',     elements: [] },
    ];
    lsSet('sdpms_templates', templates);
  }
  const grid = document.getElementById('templatesGrid');
  if (!grid) return;
  grid.innerHTML = templates.map(t => `
    <div class="template-card">
      <div class="template-preview">
        <i class="fa-solid fa-palette" style="font-size:3rem;"></i>
      </div>
      <div class="template-info">
        <h4>${t.name}</h4>
        <p>Click Apply to use this design</p>
        <button class="apply-template-btn" onclick="applyTemplate(${t.id})">Apply Template</button>
      </div>
    </div>`).join('');
}

function applyTemplate(templateId) {
  const templates = ls('sdpms_templates', []);
  const template = templates.find(t => t.id === templateId);
  if (!template) return;
  if (template.elements && template.elements.length > 0) {
    figmaElements = { 0: template.elements };
    figmaPages = ['Page 1'];
    figmaCurrentPage = 0;
    renderFigmaCanvas();
    renderFigmaPages();
    alert('Template applied! Opening editor...');
    showSection('figma-editor');
  } else {
    alert('This template has no design elements yet. You can start building with it in the editor!');
    showSection('figma-editor');
  }
}

function setShareUrl() {
  const email = localStorage.getItem('sdpms_email') || 'student';
  const slug = email.split('@')[0].replace(/[^a-z0-9]/g, '-');
  const urlEl = document.getElementById('shareUrl');
  if (urlEl) urlEl.value = `${window.location.origin}/portfolio/${slug}`;
}

function copyShareLink() {
  const urlEl = document.getElementById('shareUrl');
  if (!urlEl) return;
  navigator.clipboard.writeText(urlEl.value);
  const fb = document.getElementById('shareCopyFb');
  if (fb) {
    fb.textContent = '✓ Copied to clipboard!';
    setTimeout(() => { fb.textContent = ''; }, 2500);
  }
}

function loadSettings() {
  const p = ls('sdpms_profile', {});
  const fields = ['name','age','sex','program','address','bio','skills'];
  fields.forEach(f => {
    const el = document.getElementById('set-' + f);
    if (el) el.value = p[f] || '';
  });
}

function saveSettings() {
  const data = {};
  ['name','age','sex','program','address','bio','skills'].forEach(f => {
    const el = document.getElementById('set-' + f);
    data[f] = el ? el.value : '';
  });
  data.updated = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  lsSet('sdpms_profile', data);
  lsSet('sdpms_name', data.name);
  const fb = document.getElementById('settingsFb');
  if (fb) {
    fb.textContent = '✓ Settings saved!';
    setTimeout(() => { fb.textContent = ''; }, 2500);
  }
  updatePortfolioHeader();
}

function renderPublicView() {
  const profile = ls('sdpms_profile', {});
  const projects = getProjects().filter(p => p.privacy !== 'private');
  const nameEl = document.getElementById('pv-name');
  const descEl = document.getElementById('pv-desc');
  if (nameEl) nameEl.textContent = profile.name || 'Your Name';
  if (descEl) descEl.textContent = profile.program || 'Portfolio';
  const list = document.getElementById('pvProjectsList');
  if (!list) return;
  if (!projects.length) {
    list.innerHTML = '<p style="text-align:center;padding:40px;color:var(--text-muted);">No public projects yet.</p>';
    return;
  }
  list.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;">
      ${projects.map(p => `
        <div style="background:var(--card-bg);border-radius:12px;overflow:hidden;">
          <div style="height:140px;background:linear-gradient(135deg,#1a3a8f,#2563eb);display:flex;align-items:center;justify-content:center;">
            ${p.image_url ? `<img src="${p.image_url}" style="width:100%;height:100%;object-fit:cover;">` : '<i class="fa-regular fa-image" style="font-size:2rem;color:rgba(255,255,255,.3);"></i>'}
          </div>
          <div style="padding:12px;">
            <div style="font-weight:700;">${p.title}</div>
            <div style="color:var(--text-muted);font-size:.82rem;">${p.category || ''}</div>
          </div>
        </div>`).join('')}
    </div>`;
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement.tagName;
  const isEditing = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement.isContentEditable;
  if (isEditing) return;
  if (e.key === 'Delete' && selectedEl) deleteSelectedEl();
  if ((e.key === 'd' || e.key === 'D') && selectedEl) duplicateSelected();
  if (e.key === 'Escape') deselectFigmaEl();
});

document.addEventListener('DOMContentLoaded', () => {
  setDates();
  const profile = ls('sdpms_profile', {});
  const nameEl = document.getElementById('studentName');
  if (nameEl) nameEl.textContent = profile.name || 'User';
  loadStats();
  renderDashboardProjects();
  updatePortfolioHeader();
  setupImageEditorEvents();
  setupResumeListeners();
  setupAboutMeListeners();
  document.querySelectorAll('.modal-overlay').forEach(m => {
    m.addEventListener('click', (e) => {
      if (e.target === m) m.classList.remove('open');
    });
  });
});