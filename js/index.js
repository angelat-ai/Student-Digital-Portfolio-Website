function renderPortfolios(list) {
  const grid = document.getElementById('portfoliosGrid');
  const empty = document.getElementById('emptyState');
  const viewMore = document.getElementById('viewMoreWrap');
  grid.innerHTML = '';
  if (!list || list.length === 0) {
    empty.style.display = 'flex';
    viewMore.style.display = 'none';
    grid.appendChild(empty);
    return;
  }
  empty.style.display = 'none';
  viewMore.style.display = list.length >= 6 ? 'block' : 'none';
  list.slice(0,6).forEach(p => {
    const el = document.createElement('div');
    el.className = 'portfolio-item';
    el.innerHTML = `
      <div class="portfolio-thumbnail"><i class="fa-regular fa-image"></i></div>
      <div class="portfolio-info">
        <div class="portfolio-title">${escapeHtml(p.title)}</div>
        <div class="portfolio-author">${escapeHtml(p.author)}</div>
        <div class="portfolio-tags">
          ${(p.tags || []).map(t => `<span class="portfolio-tag">${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>`;
    grid.appendChild(el);
  });
}

function escapeHtml(str) {
  if(!str) return '';
  return str.replace(/[&<>]/g, function(m) {
    if(m === '&') return '&amp;';
    if(m === '<') return '&lt;';
    if(m === '>') return '&gt;';
    return m;
  });
}

function animateStats() {
  const statNumbers = document.querySelectorAll('.stat-number');
  statNumbers.forEach(stat => {
    const target = parseInt(stat.getAttribute('data-target') || '0');
    let current = 0;
    const increment = Math.ceil(target / 45);
    const updateCounter = () => {
      current += increment;
      if (current >= target) {
        stat.innerText = target + (stat.innerText.includes('+') ? '+' : '');
        return;
      }
      stat.innerText = current + (stat.innerText.includes('+') ? '+' : '');
      requestAnimationFrame(() => setTimeout(updateCounter, 25));
    };
    updateCounter();
  });
}

function filterPortfolios(filter, searchTerm = '') {
  const allPortfolios = [];
  let filtered = [...allPortfolios];
  if (searchTerm.trim() !== '') {
    const term = searchTerm.toLowerCase();
    filtered = filtered.filter(p => p.title.toLowerCase().includes(term) || p.author.toLowerCase().includes(term) || (p.tags && p.tags.some(t => t.toLowerCase().includes(term))));
  }
  if (filter === 'latest') filtered = filtered.slice();
  else if (filter === 'oldest') filtered = filtered.slice().reverse();
  else if (filter === 'trending') filtered = filtered.sort(() => Math.random() - 0.5);
  else if (filter === 'tech') filtered = filtered.filter(p => p.tags && p.tags.some(t => t.toLowerCase() === 'tech'));
  else if (filter === 'certs') filtered = filtered.filter(p => p.tags && p.tags.some(t => t.toLowerCase() === 'certs'));
  renderPortfolios(filtered);
}

function startLoaderMessages() {
  const msgEl = document.getElementById('loaderMessage');
  if (!msgEl) return null;
  const messages = [
    "This will be the best choice for you!",
    "Preparing your creative space...",
    "Almost ready, future star ✨",
    "Loading inspiration..."
  ];
  let idx = 0;
  const interval = setInterval(() => {
    idx = (idx + 1) % messages.length;
    if (msgEl) msgEl.textContent = messages[idx];
  }, 500);
  return interval;
}

document.addEventListener('DOMContentLoaded', () => {
  const loader = document.getElementById('loaderOverlay');
  const mainContent = document.getElementById('mainContent');
  const loaderShown = sessionStorage.getItem('loaderShown');
  if (loaderShown) {
    if (loader) loader.style.display = 'none';
    mainContent.classList.add('visible');
    animateStats();
  } else {
    sessionStorage.setItem('loaderShown', 'true');
    const msgInterval = startLoaderMessages();
    setTimeout(() => {
      if (msgInterval) clearInterval(msgInterval);
      if (loader) {
        loader.classList.add('fade-out');
        setTimeout(() => {
          loader.style.display = 'none';
        }, 500);
      }
      mainContent.classList.add('visible');
      animateStats();
    }, 2000);
  }
  const filterBtns = document.querySelectorAll('.filter-btn:not(.view-all)');
  const searchInput = document.getElementById('searchInput');
  let activeFilter = 'latest';
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-filter') || 'latest';
      filterPortfolios(activeFilter, searchInput ? searchInput.value : '');
    });
  });
  if(searchInput) {
    let deb;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(deb);
      deb = setTimeout(() => {
        filterPortfolios(activeFilter, e.target.value);
      }, 300);
    });
  }
  filterPortfolios('latest', '');
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if(href === "#" || href === "") return;
      const target = document.querySelector(href);
      if(target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
});