import React, { useCallback, useEffect, useRef, useState } from 'react';
import AnnouncementBar from '../components/AnnouncementBar';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ScrollToTop from '../components/ScrollToTop';

const DRIVE_API_KEY =
  import.meta.env.VITE_GOOGLE_DRIVE_API_KEY || 'AIzaSyCF3E7LiexviM5Xk6BvmCYd9cJgsju3s8Q';
const DRIVE_FOLDER_ID =
  import.meta.env.VITE_GOOGLE_DRIVE_FOLDER_ID || '1NpZkrMHX6TXyld5MefFb8A_LxovEFuxg';

export default function GalleryPage() {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [imgLoading, setImgLoading] = useState(false);

  const gallerySectionRef = useRef(null);
  const touchStart = useRef({ x: 0, y: 0 });

  useEffect(() => {
    document.title = 'Photo Gallery | Nalanda Concept School - SD EDUCATION';
    let cancelled = false;

    async function fetchGallery() {
      const mainUrl = `https://www.googleapis.com/drive/v3/files?q='${DRIVE_FOLDER_ID}'+in+parents+and+trashed=false&fields=files(id,name,mimeType,thumbnailLink)&key=${DRIVE_API_KEY}`;

      try {
        const response = await fetch(mainUrl);
        const data = await response.json();

        if (!data.files || data.files.length === 0) {
          if (!cancelled) {
            setAlbums([]);
            setLoading(false);
          }
          return;
        }

        const directImages = [];
        const subfolders = [];

        data.files.forEach((item) => {
          if (item.mimeType === 'application/vnd.google-apps.folder') {
            subfolders.push(item);
          } else if (item.thumbnailLink) {
            directImages.push(item);
          }
        });

        const fetchedAlbums = await Promise.all(
          subfolders.map(async (folder) => {
            try {
              const subUrl = `https://www.googleapis.com/drive/v3/files?q='${folder.id}'+in+parents+and+trashed=false&fields=files(id,name,mimeType,thumbnailLink)&key=${DRIVE_API_KEY}`;
              const res = await fetch(subUrl);
              const subData = await res.json();
              const photos = (subData.files || []).filter((f) => f.thumbnailLink);
              return { id: folder.id, name: folder.name, photos };
            } catch {
              return { id: folder.id, name: folder.name, photos: [] };
            }
          })
        );

        if (directImages.length > 0) {
          fetchedAlbums.push({
            id: 'root-general',
            name: 'General Campus Photos',
            photos: directImages,
          });
        }

        if (!cancelled) {
          setAlbums(fetchedAlbums);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    }

    fetchGallery();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentPhotos = selectedAlbum?.photos || [];

  const openModal = (idx) => {
    setLightboxIndex(idx);
    setImgLoading(true);
    document.body.style.overflow = 'hidden';
  };

  const closeModal = useCallback(() => {
    setLightboxIndex(null);
    document.body.style.overflow = '';
  }, []);

  const nextPhoto = useCallback(() => {
    if (currentPhotos.length <= 1) return;
    setImgLoading(true);
    setLightboxIndex((prev) => (prev + 1) % currentPhotos.length);
  }, [currentPhotos.length]);

  const prevPhoto = useCallback(() => {
    if (currentPhotos.length <= 1) return;
    setImgLoading(true);
    setLightboxIndex((prev) => (prev - 1 + currentPhotos.length) % currentPhotos.length);
  }, [currentPhotos.length]);

  useEffect(() => {
    if (lightboxIndex === null) return undefined;

    const handleKey = (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextPhoto();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevPhoto();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, nextPhoto, prevPhoto, closeModal]);

  useEffect(() => {
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const downloadPhoto = async (file) => {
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
    } catch {
      // Fallback below
    }

    const directUrl = `https://drive.google.com/uc?export=download&id=${file.id}`;
    const a = document.createElement('a');
    a.href = directUrl;
    a.download = filename;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const activePhoto = lightboxIndex !== null ? currentPhotos[lightboxIndex] : null;
  const largeImgUrl = activePhoto?.thumbnailLink
    ? activePhoto.thumbnailLink.replace(/=s\d+/, '=s1600')
    : '';

  return (
    <>
      <AnnouncementBar />
      <Navbar />

      <section className="hero-section" style={{ padding: '3rem 0 2.5rem 0' }}>
        <div className="hero-bg-overlay"></div>
        <div className="container hero-content">
          <span className="hero-pill">
            <i className="fa-brands fa-google-drive"></i> Real-time Photo Stream
          </span>
          <h1 className="hero-title">School Photo Gallery</h1>
          <p className="hero-desc">
            Explore life, academics, sports, and celebrations at Nalanda Concept School. Live photo stream directly synced from our campus Google Drive archive.
          </p>
        </div>
      </section>

      <section
        ref={gallerySectionRef}
        className="gallery-section"
        style={{ padding: '3.5rem 0 5rem 0', minHeight: '55vh' }}
      >
        <div className="container">
          {selectedAlbum && (
            <div id="gallery-album-header" className="gallery-album-header" style={{ display: 'flex' }}>
              <button
                type="button"
                className="btn-back-albums"
                aria-label="Back to Albums list"
                onClick={() => setSelectedAlbum(null)}
              >
                <i className="fa-solid fa-arrow-left"></i>
                <span>Back to All Albums</span>
              </button>
              <div className="active-album-title-wrap">
                <h2 className="active-album-title">
                  <i className="fa-solid fa-folder-open"></i>
                  <span>{selectedAlbum.name}</span>
                </h2>
                <span className="active-album-count">
                  ({currentPhotos.length} {currentPhotos.length === 1 ? 'Photo' : 'Photos'})
                </span>
              </div>
            </div>
          )}

          {loading ? (
            <div
              style={{
                textAlign: 'center',
                padding: '3.5rem 1rem',
                width: '100%',
                color: '#0a4d2e',
              }}
            >
              <i
                className="fa-solid fa-spinner fa-spin"
                style={{ fontSize: '2.2rem', marginBottom: '0.75rem', display: 'block' }}
              ></i>
              <span style={{ fontWeight: 600 }}>Loading photo albums from Google Drive...</span>
            </div>
          ) : error ? (
            <p style={{ textAlign: 'center', color: '#dc2626', padding: '2.5rem' }}>
              Error loading albums from Google Drive. Please check your connection or console.
            </p>
          ) : !selectedAlbum ? (
            albums.length === 0 ? (
              <div className="school-albums-grid">
                <div
                  style={{
                    textAlign: 'center',
                    padding: '3.5rem 1.5rem',
                    background: '#ffffff',
                    borderRadius: '14px',
                    border: '2px dashed #cbd5e1',
                    maxWidth: '600px',
                    margin: '0 auto',
                    width: '100%',
                    boxShadow: '0 4px 12px rgba(10, 77, 46, 0.05)',
                  }}
                >
                  <i
                    className="fa-solid fa-folder-open"
                    style={{
                      fontSize: '2.8rem',
                      color: '#0a4d2e',
                      marginBottom: '0.85rem',
                      display: 'block',
                    }}
                  ></i>
                  <h4
                    style={{
                      fontSize: '1.15rem',
                      color: '#0a4d2e',
                      fontWeight: 700,
                      marginBottom: '0.35rem',
                    }}
                  >
                    Google Drive Connected
                  </h4>
                  <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: 0 }}>
                    Create subfolders (e.g. &quot;Sports Day&quot;, &quot;Annual Fest&quot;) in your Google Drive folder &quot;School&quot; to display photo albums here.
                  </p>
                </div>
              </div>
            ) : (
              <div id="school-gallery" className="school-albums-grid">
                {albums.map((album) => {
                  const photoCount = album.photos.length;
                  const coverPhoto =
                    photoCount > 0 ? album.photos[0].thumbnailLink.replace('=s220', '=s600') : '';

                  return (
                    <div
                      key={album.id}
                      className="drive-album-card"
                      onClick={() => {
                        setSelectedAlbum(album);
                        gallerySectionRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }}
                    >
                      <div className="album-cover-wrap">
                        {coverPhoto ? (
                          <img
                            src={coverPhoto}
                            alt={album.name}
                            loading="lazy"
                            className="album-cover-img"
                          />
                        ) : (
                          <div className="album-empty-cover">
                            <i className="fa-solid fa-folder-open"></i>
                          </div>
                        )}
                        <div className="album-count-badge">
                          <i className="fa-regular fa-images"></i> {photoCount}{' '}
                          {photoCount === 1 ? 'Photo' : 'Photos'}
                        </div>
                      </div>
                      <div className="album-info">
                        <h3 className="album-name" title={album.name}>
                          <i className="fa-solid fa-folder"></i>
                          <span>{album.name}</span>
                        </h3>
                        <div className="album-action-row">
                          <span className="album-cta-text">Open Album &rarr;</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : currentPhotos.length === 0 ? (
            <div className="school-drive-gallery-wrap">
              <div
                style={{
                  textAlign: 'center',
                  padding: '3rem 1.5rem',
                  width: '100%',
                  color: '#64748b',
                }}
              >
                <i
                  className="fa-regular fa-folder-open"
                  style={{
                    fontSize: '2.5rem',
                    color: '#cbd5e1',
                    marginBottom: '0.5rem',
                    display: 'block',
                  }}
                ></i>
                <p>This album has no photos yet.</p>
              </div>
            </div>
          ) : (
            <div id="school-gallery" className="school-drive-gallery-wrap">
              {currentPhotos.map((file, index) => {
                const highResThumb = file.thumbnailLink
                  ? file.thumbnailLink.replace('=s220', '=s800')
                  : '';
                const displayName = file.name || 'Photo.jpg';

                return (
                  <div
                    key={file.id}
                    className="drive-photo-card"
                    onClick={() => openModal(index)}
                  >
                    <img src={highResThumb} alt={displayName} loading="lazy" />
                    <div className="drive-photo-overlay">
                      <span className="drive-photo-title" title={displayName}>
                        {displayName}
                      </span>
                      <button
                        type="button"
                        className="drive-photo-dl-btn"
                        title="Download Photo"
                        aria-label="Download Photo"
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadPhoto(file);
                        }}
                      >
                        <i className="fa-solid fa-download"></i>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
      <ScrollToTop />

      {lightboxIndex !== null && activePhoto && (
        <div
          id="galleryLightboxModal"
          className="gallery-lightbox-modal active"
          aria-hidden="false"
          role="dialog"
          aria-label="Photo Viewer"
          onTouchStart={(e) => {
            if (e.changedTouches?.[0]) {
              touchStart.current = {
                x: e.changedTouches[0].screenX,
                y: e.changedTouches[0].screenY,
              };
            }
          }}
          onTouchEnd={(e) => {
            if (e.changedTouches?.[0]) {
              const deltaX = e.changedTouches[0].screenX - touchStart.current.x;
              const deltaY = e.changedTouches[0].screenY - touchStart.current.y;
              if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
                if (deltaX < 0) nextPhoto();
                else prevPhoto();
              }
            }
          }}
        >
          <div className="gallery-modal-backdrop" onClick={closeModal}></div>

          <div className="gallery-modal-dialog">
            <button
              type="button"
              className="gallery-modal-close"
              aria-label="Close photo preview"
              onClick={closeModal}
            >
              <i className="fa-solid fa-xmark"></i>
            </button>

            <div className="gallery-stage-wrapper">
              <button
                type="button"
                className="gallery-nav-arrow gallery-nav-prev"
                aria-label="Previous photo"
                title="Previous photo (Left arrow)"
                onClick={(e) => {
                  e.stopPropagation();
                  prevPhoto();
                }}
              >
                <i className="fa-solid fa-chevron-left"></i>
              </button>

              <div className="gallery-stage-content">
                <div className="gallery-img-container">
                  <img
                    src={largeImgUrl}
                    alt={activePhoto.name || 'Enlarged photo preview'}
                    className="gallery-large-img"
                    style={{ opacity: imgLoading ? 0.35 : 1 }}
                    onLoad={() => setImgLoading(false)}
                    onError={() => setImgLoading(false)}
                  />
                  <div className={`gallery-img-loader${imgLoading ? ' active' : ''}`}>
                    <i className="fa-solid fa-spinner fa-spin"></i>
                  </div>
                </div>

                <div className="gallery-modal-caption">
                  <div className="gallery-caption-info">
                    <span className="gallery-caption-title">{activePhoto.name || 'Photo.jpg'}</span>
                  </div>
                  <button
                    type="button"
                    className="gallery-modal-dl-btn"
                    title="Download Full Resolution Photo"
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadPhoto(activePhoto);
                    }}
                  >
                    <i className="fa-solid fa-download"></i>
                    <span>Download</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="gallery-nav-arrow gallery-nav-next"
                aria-label="Next photo"
                title="Next photo (Right arrow)"
                onClick={(e) => {
                  e.stopPropagation();
                  nextPhoto();
                }}
              >
                <i className="fa-solid fa-chevron-right"></i>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
