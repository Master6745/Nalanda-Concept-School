/**
 * Nalanda Concept School - Main Application Script
 * Shaping Bright Future
 */

document.addEventListener('DOMContentLoaded', () => {

  /* ==========================================================
     1. ANNOUNCEMENT TICKER & DISMISS
     ========================================================== */
  const announcementBar = document.getElementById('announcementBar');
  const closeAnnouncementBtn = document.getElementById('closeAnnouncement');
  const tickerItems = document.querySelectorAll('.ticker-item');
  let currentTickerIndex = 0;
  let tickerTimer = null;

  if (tickerItems.length > 1) {
    tickerTimer = setInterval(() => {
      tickerItems[currentTickerIndex].classList.remove('active');
      currentTickerIndex = (currentTickerIndex + 1) % tickerItems.length;
      tickerItems[currentTickerIndex].classList.add('active');
    }, 4500);
  }

  if (closeAnnouncementBtn && announcementBar) {
    closeAnnouncementBtn.addEventListener('click', () => {
      announcementBar.classList.add('closed');
      clearInterval(tickerTimer);
    });
  }

  /* ==========================================================
     2. MOBILE NAVIGATION MENU
     ========================================================== */
  const mobileToggle = document.getElementById('mobileToggle');
  const navLinks = document.getElementById('navLinks');
  const navItems = document.querySelectorAll('.nav-item');

  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      mobileToggle.innerHTML = isOpen 
        ? '<i class="fa-solid fa-xmark"></i>' 
        : '<i class="fa-solid fa-bars"></i>';
    });

    // Close mobile menu when clicking any nav link
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        if (navLinks.classList.contains('open')) {
          navLinks.classList.remove('open');
          mobileToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
        }
      });
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!navLinks.contains(e.target) && !mobileToggle.contains(e.target) && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        mobileToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
      }
    });
  }

  /* ==========================================================
     3. GALLERY FILTERING
     ========================================================== */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const galleryCards = document.querySelectorAll('.gallery-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      galleryCards.forEach(card => {
        const category = card.getAttribute('data-category');
        if (filterValue === 'all' || category === filterValue) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
    });
  });

  /* ==========================================================
     4. GALLERY LIGHTBOX PREVIEW
     ========================================================== */
  const lightboxModal = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxDescription = document.getElementById('lightboxDescription');
  const lightboxCategory = document.getElementById('lightboxCategory');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxBackdrop = document.getElementById('lightboxBackdrop');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  // Gather current visible cards or all cards for lightbox cycling
  let visibleCards = Array.from(galleryCards);
  let currentIndex = 0;

  function updateVisibleCards() {
    visibleCards = Array.from(galleryCards).filter(card => !card.classList.contains('hidden'));
  }

  function showLightboxIndex(index) {
    if (visibleCards.length === 0) return;
    
    // Normalize index wrap around
    if (index < 0) {
      currentIndex = visibleCards.length - 1;
    } else if (index >= visibleCards.length) {
      currentIndex = 0;
    } else {
      currentIndex = index;
    }

    const currentCard = visibleCards[currentIndex];
    const imgEl = currentCard.querySelector('img');
    const titleEl = currentCard.querySelector('.gallery-image-title');
    const descEl = currentCard.querySelector('.gallery-image-sub');
    const catEl = currentCard.querySelector('.gallery-category-badge');

    // Smoothly swap image
    lightboxImg.style.opacity = '0';
    setTimeout(() => {
      lightboxImg.src = imgEl ? imgEl.src : '';
      lightboxImg.alt = imgEl ? imgEl.alt : 'School preview image';
      lightboxImg.style.opacity = '1';
    }, 150);

    lightboxTitle.textContent = titleEl ? titleEl.textContent : '';
    lightboxDescription.textContent = descEl ? descEl.textContent : '';
    lightboxCategory.textContent = catEl ? catEl.textContent : 'Campus';
    lightboxCounter.textContent = `${currentIndex + 1} / ${visibleCards.length}`;

    lightboxModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightboxModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  galleryCards.forEach(card => {
    card.addEventListener('click', () => {
      updateVisibleCards();
      const cardIndexInVisible = visibleCards.indexOf(card);
      showLightboxIndex(cardIndexInVisible !== -1 ? cardIndexInVisible : 0);
    });
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', closeLightbox);

  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', (e) => {
      e.stopPropagation();
      showLightboxIndex(currentIndex - 1);
    });
  }

  if (lightboxNext) {
    lightboxNext.addEventListener('click', (e) => {
      e.stopPropagation();
      showLightboxIndex(currentIndex + 1);
    });
  }

  // Keyboard navigation for Lightbox
  document.addEventListener('keydown', (e) => {
    if (!lightboxModal.classList.contains('active')) return;

    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowLeft') {
      showLightboxIndex(currentIndex - 1);
    } else if (e.key === 'ArrowRight') {
      showLightboxIndex(currentIndex + 1);
    }
  });

  /* ==========================================================
     5. SCROLL EFFECTS & BACK TO TOP
     ========================================================== */
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  const navbar = document.getElementById('mainNavbar');

  window.addEventListener('scroll', () => {
    // Show / hide back to top
    if (window.scrollY > 400) {
      scrollTopBtn.classList.add('visible');
    } else {
      scrollTopBtn.classList.remove('visible');
    }

    // Navbar shadow on scroll
    if (window.scrollY > 30) {
      navbar.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.1)';
    } else {
      navbar.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
    }
  });

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  // Smooth scroll for internal links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#' || !targetId) return;
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        const navHeight = navbar ? navbar.offsetHeight : 70;
        const targetPos = targetElement.getBoundingClientRect().top + window.pageYOffset - navHeight;
        window.scrollTo({
          top: targetPos,
          behavior: 'smooth'
        });
      }
    });
  });

});
