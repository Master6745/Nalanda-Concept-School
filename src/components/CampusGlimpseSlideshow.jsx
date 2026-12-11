import React, { useEffect, useRef, useState } from 'react';
import { GLIMPSE_SLIDES } from '../data/schoolData';

const SLIDE_DURATION = 3000;

export default function CampusGlimpseSlideshow() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [progressWidth, setProgressWidth] = useState('0%');
  const [progressTransition, setProgressTransition] = useState('none');
  const touchStartX = useRef(0);

  const totalSlides = GLIMPSE_SLIDES.length;

  useEffect(() => {
    setProgressTransition('none');
    setProgressWidth('0%');

    const rafId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setProgressTransition(`width ${SLIDE_DURATION}ms linear`);
        setProgressWidth('100%');
      });
    });

    const timer = setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }, SLIDE_DURATION);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, [currentSlide, totalSlides]);

  const showPrev = () => setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  const showNext = () => setCurrentSlide((prev) => (prev + 1) % totalSlides);

  return (
    <section className="glimpse-section" id="glimpse">
      <div className="container">
        <div className="section-header text-center">
          <span className="section-tag">Campus Glimpse</span>
          <h2 className="section-title">A Glimpse Into Nalanda Concept School</h2>
          <p className="section-subtitle">
            Explore our vibrant learning spaces, world-class science labs, sports arena, and serene campus grounds in this photo gallery.
          </p>
        </div>

        <div className="glimpse-slideshow-container">
          <div
            className="glimpse-slideshow-window"
            id="glimpseSlideshow"
            tabIndex={0}
            aria-label="Campus Glimpse Slideshow"
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') showPrev();
              else if (e.key === 'ArrowRight') showNext();
            }}
            onTouchStart={(e) => {
              touchStartX.current = e.changedTouches[0].screenX;
            }}
            onTouchEnd={(e) => {
              const diffX = e.changedTouches[0].screenX - touchStartX.current;
              if (Math.abs(diffX) > 40) {
                if (diffX > 0) showPrev();
                else showNext();
              }
            }}
          >
            {GLIMPSE_SLIDES.map((slide, idx) => (
              <div
                key={slide.index}
                className={`glimpse-slide${idx === currentSlide ? ' active' : ''}`}
                data-index={idx}
              >
                <img src={slide.image} alt={slide.alt} />
                <div className="glimpse-caption">
                  <div className="glimpse-caption-content">
                    <span className="glimpse-badge">
                      <i className={slide.icon}></i> {slide.badge}
                    </span>
                    <h3 className="glimpse-slide-title">{slide.title}</h3>
                    <p className="glimpse-slide-desc">{slide.desc}</p>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              className="glimpse-nav glimpse-nav-prev"
              id="glimpsePrev"
              aria-label="Previous Slide"
              onClick={showPrev}
            >
              <i className="fa-solid fa-chevron-left"></i>
            </button>
            <button
              type="button"
              className="glimpse-nav glimpse-nav-next"
              id="glimpseNext"
              aria-label="Next Slide"
              onClick={showNext}
            >
              <i className="fa-solid fa-chevron-right"></i>
            </button>

            <div className="glimpse-progress-bar">
              <div
                className="glimpse-progress-fill"
                id="glimpseProgress"
                style={{ width: progressWidth, transition: progressTransition }}
              ></div>
            </div>
          </div>

          <div className="glimpse-dots" id="glimpseDots" role="tablist" aria-label="Slide indicators">
            {GLIMPSE_SLIDES.map((slide, idx) => (
              <button
                key={slide.index}
                type="button"
                className={`glimpse-dot${idx === currentSlide ? ' active' : ''}`}
                aria-label={`Go to Slide ${idx + 1}: ${slide.badge}`}
                aria-selected={idx === currentSlide}
                title={slide.badge}
                onClick={() => setCurrentSlide(idx)}
              ></button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
