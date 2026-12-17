import React, { useMemo, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { Search, BookMarked } from 'lucide-react';
import { CHESS_TERMS } from '../data/initialData';

export default function TermsPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Barchasi');
  const [selectedTerm, setSelectedTerm] = useState(CHESS_TERMS[0]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(CHESS_TERMS.map((t) => t.category)));
    return ['Barchasi', ...cats];
  }, []);

  const filteredTerms = useMemo(() => {
    return CHESS_TERMS.filter((item) => {
      const matchCat = category === 'Barchasi' || item.category === category;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.term.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [query, category]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Shaxmat Atamalari (Terminlar)</h1>
          <p className="page-subtitle">
            Eng muhim shaxmat tushunchalari, taktik usullar va qoidalar lug'ati
          </p>
        </div>
        <span className="badge badge-blue">
          <BookMarked size={14} /> {CHESS_TERMS.length} ta atama
        </span>
      </div>

      {/* Qidiruv va Filtr */}
      <div className="card" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Atama yoki tavsif bo'yicha qidirish..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`btn btn-sm ${category === cat ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Atamalar ro'yxati */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredTerms.length === 0 ? (
            <div className="card" style={{ color: 'var(--text-secondary)' }}>
              Hech qanday atama topilmadi.
            </div>
          ) : (
            filteredTerms.map((item) => {
              const isSelected = selectedTerm?.term === item.term;
              return (
                <button
                  key={item.term}
                  type="button"
                  onClick={() => setSelectedTerm(item)}
                  className="card card-interactive"
                  style={{
                    textAlign: 'left',
                    borderColor: isSelected ? 'var(--accent-emerald)' : undefined,
                    background: isSelected ? 'var(--bg-card-hover)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                      {item.term}
                    </strong>
                    <span className="badge badge-muted">{item.category}</span>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {item.description}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Tanlangan atama doskasi */}
        {selectedTerm && (
          <div className="card" style={{ position: 'sticky', top: 86 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{selectedTerm.term}</h2>
              <span className="badge badge-emerald">{selectedTerm.category}</span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginBottom: 16 }}>
              {selectedTerm.description}
            </p>
            <div style={{ maxWidth: 380, margin: '0 auto', borderRadius: 10, overflow: 'hidden' }}>
              <Chessboard
                options={{
                  id: 'term-preview-board',
                  position: selectedTerm.fen,
                  allowDragging: false,
                  darkSquareStyle: { backgroundColor: '#2d5a47' },
                  lightSquareStyle: { backgroundColor: '#cbd5c0' },
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
