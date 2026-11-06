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
  const tickerWrapper = document.getElementById('announcementTickerWrapper') || document.querySelector('.ticker-wrapper');
  let tickerTimer = null;

  function runTickerRotation() {
    if (tickerTimer) clearInterval(tickerTimer);
    if (!tickerWrapper) return;
    const items = tickerWrapper.querySelectorAll('.ticker-item');
    if (items.length <= 1) return;

    let currentIndex = 0;
    items.forEach((it, idx) => it.classList.toggle('active', idx === 0));

    tickerTimer = setInterval(() => {
      items[currentIndex].classList.remove('active');
      currentIndex = (currentIndex + 1) % items.length;
      items[currentIndex].classList.add('active');
    }, 4500);
  }

  runTickerRotation();

  if (closeAnnouncementBtn && announcementBar) {
    closeAnnouncementBtn.addEventListener('click', () => {
      announcementBar.classList.add('closed');
      if (tickerTimer) clearInterval(tickerTimer);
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

    // Handle nav items click
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        if (item.classList.contains('nav-dropdown-toggle')) {
          const parentDropdown = item.closest('.nav-dropdown-item');
          if (parentDropdown && window.innerWidth <= 992) {
            e.preventDefault();
            const isOpen = parentDropdown.classList.contains('open');
            document.querySelectorAll('.nav-dropdown-item.open').forEach(d => {
              if (d !== parentDropdown) d.classList.remove('open');
            });
            parentDropdown.classList.toggle('open', !isOpen);
            item.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
            return;
          }
        }

        if (navLinks.classList.contains('open')) {
          navLinks.classList.remove('open');
          mobileToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
        }
      });
    });

    // Close mobile menu when clicking a dropdown sub-link
    document.querySelectorAll('.dropdown-link').forEach(link => {
      link.addEventListener('click', () => {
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
      if (!e.target.closest('.nav-dropdown-item')) {
        document.querySelectorAll('.nav-dropdown-item.open').forEach(d => {
          d.classList.remove('open');
        });
      }
    });
  }

  /* ==========================================================
     3. CAMPUS GLIMPSE SLIDESHOW WINDOW
     ========================================================== */
  const glimpseSlideshow = document.getElementById('glimpseSlideshow');
  const glimpseSlides = document.querySelectorAll('.glimpse-slide');
  const glimpseDots = document.querySelectorAll('.glimpse-dot');
  const glimpseProgress = document.getElementById('glimpseProgress');
  const glimpsePrev = document.getElementById('glimpsePrev');
  const glimpseNext = document.getElementById('glimpseNext');

  if (glimpseSlideshow && glimpseSlides.length > 0) {
    let currentSlide = 0;
    const totalSlides = glimpseSlides.length;
    const slideDuration = 3000; // 3 seconds auto-transition
    let autoPlayTimer = null;

    function updateProgress() {
      if (!glimpseProgress) return;
      glimpseProgress.style.transition = 'none';
      glimpseProgress.style.width = '0%';
      // Force repaint
      void glimpseProgress.offsetWidth;
      glimpseProgress.style.transition = `width ${slideDuration}ms linear`;
      glimpseProgress.style.width = '100%';
    }

    function showSlide(index) {
      if (index < 0) {
        currentSlide = totalSlides - 1;
      } else if (index >= totalSlides) {
        currentSlide = 0;
      } else {
        currentSlide = index;
      }

      // Update slides
      glimpseSlides.forEach((slide, idx) => {
        if (idx === currentSlide) {
          slide.classList.add('active');
        } else {
          slide.classList.remove('active');
        }
      });

      // Update dots
      glimpseDots.forEach((dot, idx) => {
        if (idx === currentSlide) {
          dot.classList.add('active');
          dot.setAttribute('aria-selected', 'true');
        } else {
          dot.classList.remove('active');
          dot.setAttribute('aria-selected', 'false');
        }
      });

      updateProgress();
    }

    function nextSlide() {
      showSlide(currentSlide + 1);
    }

    function prevSlide() {
      showSlide(currentSlide - 1);
    }

    function startAutoPlay() {
      stopAutoPlay();
      updateProgress();
      autoPlayTimer = setInterval(() => {
        nextSlide();
      }, slideDuration);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
      if (glimpseProgress) {
        glimpseProgress.style.transition = 'none';
        glimpseProgress.style.width = '0%';
      }
    }

    function resetAutoPlay() {
      stopAutoPlay();
      startAutoPlay();
    }

    // Arrow navigation
    if (glimpsePrev) {
      glimpsePrev.addEventListener('click', (e) => {
        e.preventDefault();
        prevSlide();
        resetAutoPlay();
      });
    }

    if (glimpseNext) {
      glimpseNext.addEventListener('click', (e) => {
        e.preventDefault();
        nextSlide();
        resetAutoPlay();
      });
    }

    // Dot indicators
    glimpseDots.forEach(dot => {
      dot.addEventListener('click', (e) => {
        e.preventDefault();
        const targetIndex = parseInt(dot.getAttribute('data-index'), 10);
        if (!isNaN(targetIndex)) {
          showSlide(targetIndex);
          resetAutoPlay();
        }
      });
    });

    // Keyboard navigation
    glimpseSlideshow.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        prevSlide();
        resetAutoPlay();
      } else if (e.key === 'ArrowRight') {
        nextSlide();
        resetAutoPlay();
      }
    });

    // Touch swipe support for mobile
    let touchStartX = 0;
    let touchEndX = 0;

    glimpseSlideshow.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    glimpseSlideshow.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diffX = touchEndX - touchStartX;
      if (Math.abs(diffX) > 40) {
        if (diffX > 0) {
          prevSlide();
        } else {
          nextSlide();
        }
        resetAutoPlay();
      }
    }, { passive: true });

    // Initial start
    showSlide(0);
    startAutoPlay();
  }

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

  /* ==========================================================
     6. FIXED ADMISSION BOX POPUP CONTROLLER
     ========================================================== */
  const admissionBoxPopup = document.getElementById('admissionBoxPopup');
  const closeAdmissionPopup = document.getElementById('closeAdmissionPopup');

  if (admissionBoxPopup && closeAdmissionPopup) {
    const isDismissed = sessionStorage.getItem('ncs_admission_popup_dismissed');

    if (isDismissed === 'true') {
      admissionBoxPopup.style.display = 'none';
    } else {
      document.body.classList.add('has-admission-popup');
    }

    closeAdmissionPopup.addEventListener('click', (e) => {
      e.preventDefault();
      admissionBoxPopup.classList.add('dismissed');
      document.body.classList.remove('has-admission-popup');
      sessionStorage.setItem('ncs_admission_popup_dismissed', 'true');
      setTimeout(() => {
        admissionBoxPopup.style.display = 'none';
      }, 400);
    });
  }

  /* ==========================================================
     7. GOOGLE DRIVE LIVE PHOTO GALLERY - ALBUM & FOLDER BROWSER
     (Displays subfolders by name first; contents viewed after selecting heading)
     ========================================================== */
  const DriveGalleryNamespace = {
    apiKey: 'AIzaSyCF3E7LiexviM5Xk6BvmCYd9cJgsju3s8Q',
    folderId: '1NpZkrMHX6TXyld5MefFb8A_LxovEFuxg',
    container: null,
    albumHeader: null,
    btnBack: null,
    albumTitle: null,
    albumCount: null,
    albums: [],
    currentView: 'albums', // 'albums' or 'photos'
    selectedAlbum: null,
    currentPhotos: [],
    currentPhotoIndex: 0,

    // Lightbox modal elements
    modal: null,
    modalBackdrop: null,
    modalClose: null,
    modalImg: null,
    modalLoader: null,
    modalTitle: null,
    modalCounter: null,
    modalDownloadBtn: null,
    prevBtn: null,
    nextBtn: null,

    fetchData: async function() {
      if (!this.container) return;
      this.container.innerHTML = '<div style="text-align:center; padding:3.5rem 1rem; width:100%; color:#0a4d2e;"><i class="fa-solid fa-spinner fa-spin" style="font-size:2.2rem; margin-bottom:0.75rem; display:block;"></i><span style="font-weight:600;">Loading photo albums from Google Drive...</span></div>';

      const mainUrl = `https://www.googleapis.com/drive/v3/files?q='${this.folderId}'+in+parents+and+trashed=false&fields=files(id,name,mimeType,thumbnailLink)&key=${this.apiKey}`;

      try {
        const response = await fetch(mainUrl);
        const data = await response.json();

        if (!data.files || data.files.length === 0) {
          this.renderEmpty();
          return;
        }

        const directImages = [];
        const subfolders = [];

        data.files.forEach(item => {
          if (item.mimeType === 'application/vnd.google-apps.folder') {
            subfolders.push(item);
          } else if (item.thumbnailLink) {
            directImages.push(item);
          }
        });

        // Fetch contents for each subfolder (each subfolder represents an event)
        const folderPromises = subfolders.map(async (folder) => {
          try {
            const subUrl = `https://www.googleapis.com/drive/v3/files?q='${folder.id}'+in+parents+and+trashed=false&fields=files(id,name,mimeType,thumbnailLink)&key=${this.apiKey}`;
            const res = await fetch(subUrl);
            const subData = await res.json();
            const photos = (subData.files || []).filter(f => f.thumbnailLink);
            return {
              id: folder.id,
              name: folder.name,
              photos: photos
            };
          } catch (e) {
            console.warn(`Error loading folder ${folder.name}:`, e);
            return { id: folder.id, name: folder.name, photos: [] };
          }
        });

        const fetchedAlbums = await Promise.all(folderPromises);

        // If there are direct images in root, group them as an album too
        if (directImages.length > 0) {
          fetchedAlbums.push({
            id: 'root-general',
            name: 'General Campus Photos',
            photos: directImages
          });
        }

        this.albums = fetchedAlbums;

        if (this.albums.length === 0) {
          this.renderEmpty();
          return;
        }

        // Show folder/album cards initially
        this.showAlbumsView();

      } catch (error) {
        console.error("Error fetching gallery:", error);
        this.container.innerHTML = '<p style="text-align:center; color:#dc2626; padding: 2.5rem;">Error loading albums from Google Drive. Please check your connection or console.</p>';
      }
    },

    showAlbumsView: function() {
      this.currentView = 'albums';
      this.selectedAlbum = null;

      if (this.albumHeader) this.albumHeader.style.display = 'none';

      this.container.innerHTML = '';
      this.container.className = 'school-albums-grid';

      this.albums.forEach(album => {
        const card = document.createElement('div');
        card.className = 'drive-album-card';

        const photoCount = album.photos.length;
        const coverPhoto = photoCount > 0 ? album.photos[0].thumbnailLink.replace('=s220', '=s600') : '';

        card.innerHTML = `
          <div class="album-cover-wrap">
            ${coverPhoto ? `<img src="${coverPhoto}" alt="${album.name}" loading="lazy" class="album-cover-img">` : `<div class="album-empty-cover"><i class="fa-solid fa-folder-open"></i></div>`}
            <div class="album-count-badge">
              <i class="fa-regular fa-images"></i> ${photoCount} ${photoCount === 1 ? 'Photo' : 'Photos'}
            </div>
          </div>
          <div class="album-info">
            <h3 class="album-name" title="${album.name}">
              <i class="fa-solid fa-folder"></i>
              <span>${album.name}</span>
            </h3>
            <div class="album-action-row">
              <span class="album-cta-text">Open Album &rarr;</span>
            </div>
          </div>
        `;

        card.addEventListener('click', () => {
          this.showPhotosView(album);
        });

        this.container.appendChild(card);
      });
    },

    showPhotosView: function(album) {
      this.currentView = 'photos';
      this.selectedAlbum = album;
      this.currentPhotos = album.photos || [];

      if (this.albumHeader) {
        this.albumHeader.style.display = 'flex';
        if (this.albumTitle) {
          const span = this.albumTitle.querySelector('span');
          if (span) span.textContent = album.name;
          else this.albumTitle.textContent = album.name;
        }
        if (this.albumCount) {
          this.albumCount.textContent = `(${this.currentPhotos.length} ${this.currentPhotos.length === 1 ? 'Photo' : 'Photos'})`;
        }
      }

      this.container.innerHTML = '';
      this.container.className = 'school-drive-gallery-wrap';

      if (this.currentPhotos.length === 0) {
        this.container.innerHTML = '<div style="text-align:center; padding: 3rem 1.5rem; width:100%; color:#64748b;"><i class="fa-regular fa-folder-open" style="font-size: 2.5rem; color:#cbd5e1; margin-bottom: 0.5rem; display:block;"></i><p>This album has no photos yet.</p></div>';
        return;
      }

      this.currentPhotos.forEach((file, index) => {
        const highResThumb = file.thumbnailLink ? file.thumbnailLink.replace('=s220', '=s800') : '';
        const displayName = file.name || 'Photo.jpg';

        const card = document.createElement('div');
        card.className = 'drive-photo-card';

        card.innerHTML = `
          <img src="${highResThumb}" alt="${displayName}" loading="lazy">
          <div class="drive-photo-overlay">
            <span class="drive-photo-title" title="${displayName}">${displayName}</span>
            <button type="button" class="drive-photo-dl-btn" title="Download Photo" aria-label="Download Photo">
              <i class="fa-solid fa-download"></i>
            </button>
          </div>
        `;

        // Direct download button click (stops propagation so modal doesn't open)
        const dlBtn = card.querySelector('.drive-photo-dl-btn');
        if (dlBtn) {
          dlBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.downloadPhoto(file);
          });
        }

        // Clicking the photo card opens the large lightbox modal
        card.addEventListener('click', () => {
          this.openModal(index);
        });

        this.container.appendChild(card);
      });

      // Smooth scroll up to gallery header
      const gallerySection = document.querySelector('.gallery-section');
      if (gallerySection) {
        gallerySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },

    openModal: function(index) {
      if (!this.modal || !this.currentPhotos || this.currentPhotos.length === 0) return;
      this.currentPhotoIndex = (index >= 0 && index < this.currentPhotos.length) ? index : 0;
      this.modal.classList.add('active');
      this.modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      this.updateModalView();
    },

    closeModal: function() {
      if (!this.modal) return;
      this.modal.classList.remove('active');
      this.modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    },

    updateModalView: function() {
      if (!this.currentPhotos || this.currentPhotos.length === 0) return;
      const file = this.currentPhotos[this.currentPhotoIndex];
      if (!file) return;

      const displayName = file.name || 'Photo.jpg';
      const largeImgUrl = file.thumbnailLink ? file.thumbnailLink.replace(/=s\d+/, '=s1600') : '';

      if (this.modalTitle) this.modalTitle.textContent = displayName;

      if (this.modalLoader) this.modalLoader.classList.add('active');
      if (this.modalImg) {
        this.modalImg.style.opacity = '0.35';
        this.modalImg.src = largeImgUrl;
        this.modalImg.onload = () => {
          this.modalImg.style.opacity = '1';
          if (this.modalLoader) this.modalLoader.classList.remove('active');
        };
        this.modalImg.onerror = () => {
          this.modalImg.style.opacity = '1';
          if (this.modalLoader) this.modalLoader.classList.remove('active');
        };
      }
    },

    nextPhoto: function() {
      if (!this.currentPhotos || this.currentPhotos.length <= 1) return;
      this.currentPhotoIndex = (this.currentPhotoIndex + 1) % this.currentPhotos.length;
      this.updateModalView();
    },

    prevPhoto: function() {
      if (!this.currentPhotos || this.currentPhotos.length <= 1) return;
      this.currentPhotoIndex = (this.currentPhotoIndex - 1 + this.currentPhotos.length) % this.currentPhotos.length;
      this.updateModalView();
    },

    downloadPhoto: async function(file) {
      if (!file) return;
      const filename = file.name || 'nalanda-concept-school-photo.jpg';
      const highResUrl = file.thumbnailLink ? file.thumbnailLink.replace(/=s\d+/, '=s2500') : '';

      try {
        if (highResUrl) {
          const res = await fetch(highResUrl, { mode: 'cors' });
          if (res.ok) {
            const blob = await res.blob();
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
            return;
          }
        }
      } catch (err) {
        console.warn('Direct blob fetch failed, falling back to download URL:', err);
      }

      // Fallback: Google Drive direct download URL or new tab
      const directUrl = `https://drive.google.com/uc?export=download&id=${file.id}`;
      const a = document.createElement('a');
      a.href = directUrl;
      a.download = filename;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },

    initSwipe: function() {
      let touchStartX = 0;
      let touchStartY = 0;
      let touchEndX = 0;
      let touchEndY = 0;

      if (!this.modal) return;

      this.modal.addEventListener('touchstart', (e) => {
        if (e.changedTouches && e.changedTouches[0]) {
          touchStartX = e.changedTouches[0].screenX;
          touchStartY = e.changedTouches[0].screenY;
        }
      }, { passive: true });

      this.modal.addEventListener('touchend', (e) => {
        if (e.changedTouches && e.changedTouches[0]) {
          touchEndX = e.changedTouches[0].screenX;
          touchEndY = e.changedTouches[0].screenY;
          
          const deltaX = touchEndX - touchStartX;
          const deltaY = touchEndY - touchStartY;

          // Check if horizontal swipe was decisive
          if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
            if (deltaX < 0) {
              // Swiped left -> Next photo
              this.nextPhoto();
            } else {
              // Swiped right -> Previous photo
              this.prevPhoto();
            }
          }
        }
      }, { passive: true });
    },

    renderEmpty: function() {
      if (this.albumHeader) this.albumHeader.style.display = 'none';
      this.container.className = 'school-albums-grid';
      this.container.innerHTML = '<div style="text-align: center; padding: 3.5rem 1.5rem; background: #ffffff; border-radius: 14px; border: 2px dashed #cbd5e1; max-width: 600px; margin: 0 auto; width: 100%; box-shadow: 0 4px 12px rgba(10, 77, 46, 0.05);"><i class="fa-solid fa-folder-open" style="font-size: 2.8rem; color: #0a4d2e; margin-bottom: 0.85rem; display: block;"></i><h4 style="font-size: 1.15rem; color: #0a4d2e; font-weight: 700; margin-bottom: 0.35rem;">Google Drive Connected</h4><p style="font-size: 0.9rem; color: #64748b; margin-bottom: 0;">Create subfolders (e.g. "Sports Day", "Annual Fest") in your Google Drive folder "School" to display photo albums here.</p></div>';
    },

    init: function() {
      this.container = document.getElementById('school-gallery');
      this.albumHeader = document.getElementById('gallery-album-header');
      this.btnBack = document.getElementById('btnBackToAlbums');
      this.albumTitle = document.getElementById('activeAlbumTitle');
      this.albumCount = document.getElementById('activeAlbumCount');

      // Lightbox Modal Elements
      this.modal = document.getElementById('galleryLightboxModal');
      this.modalBackdrop = document.getElementById('galleryModalBackdrop');
      this.modalClose = document.getElementById('galleryModalClose');
      this.modalImg = document.getElementById('galleryModalImg');
      this.modalLoader = document.getElementById('galleryImgLoader');
      this.modalTitle = document.getElementById('galleryModalTitle');
      this.modalCounter = document.getElementById('galleryModalCounter');
      this.modalDownloadBtn = document.getElementById('galleryModalDownloadBtn');
      this.prevBtn = document.getElementById('galleryPrevBtn');
      this.nextBtn = document.getElementById('galleryNextBtn');

      if (this.btnBack) {
        this.btnBack.addEventListener('click', (e) => {
          e.preventDefault();
          this.showAlbumsView();
        });
      }

      if (this.modalClose) {
        this.modalClose.addEventListener('click', () => this.closeModal());
      }

      if (this.modalBackdrop) {
        this.modalBackdrop.addEventListener('click', () => this.closeModal());
      }

      if (this.prevBtn) {
        this.prevBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.prevPhoto();
        });
      }

      if (this.nextBtn) {
        this.nextBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.nextPhoto();
        });
      }

      if (this.modalDownloadBtn) {
        this.modalDownloadBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.currentPhotos && this.currentPhotos[this.currentPhotoIndex]) {
            this.downloadPhoto(this.currentPhotos[this.currentPhotoIndex]);
          }
        });
      }

      // Keyboard navigation (Arrow keys & Escape)
      window.addEventListener('keydown', (e) => {
        if (!this.modal || !this.modal.classList.contains('active')) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.nextPhoto();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.prevPhoto();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          this.closeModal();
        }
      });

      // Touch swipe gestures
      this.initSwipe();

      if (this.container) {
        this.fetchData();
      }
    }
  };

  DriveGalleryNamespace.init();

  /* ==========================================================
     NOTICE BOARD LOADER (Home Page)
     ========================================================== */
  const homeNoticesList = document.getElementById('homeNoticesList');
  if (homeNoticesList) {
    loadHomeNotices();
  }

  async function loadHomeNotices() {
    try {
      const apiBase = window.location.port === '5000' ? '' : 'http://localhost:5000';

      let res;
      try {
        res = await fetch(`${apiBase}/api/notices`);
      } catch (e) {
        if (apiBase.includes('localhost')) {
          res = await fetch('http://127.0.0.1:5000/api/notices');
        } else {
          throw e;
        }
      }

      const data = await res.json();

      if (!data.success || !data.notices || data.notices.length === 0) {
        homeNoticesList.innerHTML = `
          <div class="notices-empty">
            <i class="fa-regular fa-folder-open"></i>
            <span>No notices or circulars published at the moment. Please check back later.</span>
          </div>
        `;
        return;
      }

      const now = new Date();
      const categoryColors = {
        General: { bg: '#f1f5f9', text: '#475569' },
        Academic: { bg: '#dbeafe', text: '#1d4ed8' },
        Examination: { bg: '#f3e8ff', text: '#6d28d9' },
        Holiday: { bg: '#dcfce7', text: '#15803d' },
        Circular: { bg: '#cffafe', text: '#0e7490' },
        Admission: { bg: '#fef3c7', text: '#b45309' },
        Event: { bg: '#fce7f3', text: '#be185d' },
        Other: { bg: '#f3f4f6', text: '#374151' }
      };

      homeNoticesList.innerHTML = data.notices.map(notice => {
        const publishDate = new Date(notice.publishDate);
        const formattedDate = publishDate.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        });

        // Check if published within last 7 days
        const diffDays = Math.floor((now - publishDate) / (1000 * 60 * 60 * 24));
        const isNew = diffDays <= 7;

        const cat = categoryColors[notice.category] || categoryColors.General;

        return `
          <a href="${notice.driveViewLink}" target="_blank" rel="noopener noreferrer" class="notice-item-card" title="Click to view document: ${notice.title}">
            <div class="notice-left-col">
              <div class="notice-icon-box">
                <i class="fa-solid fa-file-pdf"></i>
              </div>
              <div class="notice-details">
                <div class="notice-meta-row">
                  <span class="notice-category-badge" style="background:${cat.bg}; color:${cat.text};">
                    ${notice.category}
                  </span>
                  <span class="notice-date-badge">
                    <i class="fa-regular fa-calendar"></i> ${formattedDate}
                  </span>
                  ${isNew ? '<span class="notice-new-tag">NEW</span>' : ''}
                </div>
                <h3 class="notice-heading-text">${notice.title}</h3>
              </div>
            </div>
            <div class="notice-action-btn">
              <span>View Document</span>
              <i class="fa-solid fa-arrow-up-right-from-square"></i>
            </div>
          </a>
        `;
      }).join('');

      // Also display the first two notices in the top announcement bar with the admission announcement
      if (tickerWrapper && data.notices.length > 0) {
        const admissionHtml = `
          <div class="ticker-item active">
            <span>Admissions Open for Session 2026-27!</span>
            <a href="admissions.html" class="ticker-link">Apply Now <i class="fa-solid fa-arrow-right"></i></a>
          </div>
        `;

        const topNotices = data.notices.slice(0, 2);
        const noticesTickerHtml = topNotices.map(n => `
          <div class="ticker-item">
            <span><strong style="color:var(--secondary); font-weight:800;">[Notice]</strong> ${n.title}</span>
            <a href="${n.driveViewLink}" target="_blank" rel="noopener noreferrer" class="ticker-link">View Notice <i class="fa-solid fa-arrow-right"></i></a>
          </div>
        `).join('');

        tickerWrapper.innerHTML = admissionHtml + noticesTickerHtml;
        runTickerRotation();
      }

    } catch (err) {
      console.warn('Could not load notices from server:', err);
      homeNoticesList.innerHTML = `
        <div class="notices-empty">
          <i class="fa-solid fa-triangle-exclamation" style="color: #d97706;"></i>
          <span>Notice board is currently updating. Please check back shortly.</span>
        </div>
      `;
    }
  }

});
