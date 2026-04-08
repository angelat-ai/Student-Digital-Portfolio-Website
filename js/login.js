const DEMO_USERS = {
  'admin@school.edu': { password: 'admin123', role: 'admin' },
  'student@school.edu': { password: 'student123', role: 'student' },
  'prof@school.edu': { password: 'prof123', role: 'professor' },
};

function switchView(view) {
  document.getElementById('loginView').style.display = view === 'login' ? 'block' : 'none';
  document.getElementById('registerView').style.display = view === 'register' ? 'block' : 'none';
}

function togglePass(id, btn) {
  const input = document.getElementById(id);
  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';
  btn.querySelector('i').className = isHidden ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
}

function fillDemo(email, pass) {
  document.getElementById('loginEmail').value = email;
  document.getElementById('loginPassword').value = pass;
}

function getCookie(name) {
  const v = document.cookie.match('(^|;) ?' + name + '=([^;]*)(;|$)');
  return v ? v[2] : null;
}

async function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  errEl.textContent = '';

  if (!email || !password) { errEl.textContent = 'Please fill in all fields.'; return; }

  try {
    const res = await fetch('/api/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      const data = await res.json();
      localStorage.setItem('sdpms_token', data.token || '');
      localStorage.setItem('sdpms_role', data.role || '');
      redirectByRole(data.role);
      return;
    }
    const err = await res.json();
    errEl.textContent = err.detail || err.error || 'Invalid credentials.';
  } catch {
    const demo = DEMO_USERS[email];
    if (demo && demo.password === password) {
      localStorage.setItem('sdpms_role', demo.role);
      localStorage.setItem('sdpms_email', email);
      redirectByRole(demo.role);
    } else {
      errEl.textContent = 'Invalid email or password.';
    }
  }
}

async function doRegister() {
  const name = document.getElementById('regName').value.trim();
  const age = document.getElementById('regAge').value;
  const sex = document.getElementById('regSex').value;
  const role = document.getElementById('regRole').value;
  const address = document.getElementById('regAddress').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const errEl = document.getElementById('registerError');
  errEl.textContent = '';

  if (!name || !email || !password) { errEl.textContent = 'Please fill in required fields.'; return; }

  try {
    const res = await fetch('/api/register/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
      body: JSON.stringify({ name, age, sex, role, address, email, password }),
    });
    if (res.ok) {
      const data = await res.json();
      localStorage.setItem('sdpms_token', data.token || '');
      localStorage.setItem('sdpms_role', data.role || role);
      redirectByRole(data.role || role);
      return;
    }
    const err = await res.json();
    errEl.textContent = err.detail || err.error || 'Registration failed.';
  } catch {
    localStorage.setItem('sdpms_role', role);
    localStorage.setItem('sdpms_email', email);
    localStorage.setItem('sdpms_name', name);
    redirectByRole(role);
  }
}

function redirectByRole(role) {
  if (role === 'admin') window.location.href = 'admin.html';
  else if (role === 'professor') window.location.href = 'professor.html';
  else window.location.href = 'student.html';
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    if (document.getElementById('loginView').style.display !== 'none') doLogin();
    else doRegister();
  }
});