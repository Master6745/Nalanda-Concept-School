import React from 'react';

export default function ClassDivisionBar({
  title,
  classesList,
  students,
  selectedClass,
  onSelectClass,
}) {
  return (
    <div className="class-division-container">
      <div className="class-division-header">
        <div className="class-division-title">
          <i className="fa-solid fa-layer-group" style={{ color: 'var(--admin-gold)' }}></i>
          <span>{title}</span>
        </div>
        <span className="class-division-hint">
          {selectedClass === 'ALL'
            ? 'Showing All Classes (Divided Class-Wise)'
            : `Showing ${selectedClass} (${
                students.filter((s) => s.class === selectedClass).length
              } students)`}
        </span>
      </div>
      <div className="class-division-pills">
        <button
          type="button"
          className={`class-pill-btn${selectedClass === 'ALL' ? ' active' : ''}`}
          onClick={() => onSelectClass('ALL')}
        >
          <i className="fa-solid fa-layer-group"></i> All Classes
          <span className="class-pill-badge">{students.length}</span>
        </button>

        {classesList.map((cls) => {
          const count = students.filter((s) => s.class === cls).length;
          return (
            <button
              key={cls}
              type="button"
              className={`class-pill-btn${selectedClass === cls ? ' active' : ''}`}
              onClick={() => onSelectClass(cls)}
            >
              <span>{cls}</span>
              <span className="class-pill-badge">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
