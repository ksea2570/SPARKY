import React, { useState } from 'react';
import './FeedFilters.css';
import CloseIcon from '@mui/icons-material/Close';
import TuneIcon from '@mui/icons-material/Tune';

const FACULTADES = [
    'Ingeniería',
    'Ciencias Económicas',
    'Ciencias Humanas',
    'Ciencias Básicas',
];

const GENEROS = [
    'Masculino',
    'Femenino',
    'No binario',
    'Prefiero no decir',
];

const SEMESTRES = Array.from({ length: 10 }, (_, i) => i + 1);

const EMPTY = { facultad: '', genero: '', semestre: '', carrera: '' };

function FeedFilters({ filters, onChange }) {
    const [open, setOpen]     = useState(false);
    const [draft, setDraft]   = useState(filters);

    const activeCount = Object.values(filters).filter(Boolean).length;

    const handleOpen = () => {
        setDraft(filters);
        setOpen(true);
    };

    const handleApply = () => {
        onChange(draft);
        setOpen(false);
    };

    const handleClear = () => {
        setDraft(EMPTY);
        onChange(EMPTY);
        setOpen(false);
    };

    const set = (key, val) => setDraft(prev => ({ ...prev, [key]: prev[key] === val ? '' : val }));

    return (
        <>
            {/* Botón flotante */}
            <button className={`feedFilters__trigger ${activeCount > 0 ? 'feedFilters__trigger--active' : ''}`} onClick={handleOpen}>
                <TuneIcon sx={{ fontSize: 18 }} />
                <span>Filtros</span>
                {activeCount > 0 && <span className='feedFilters__badge'>{activeCount}</span>}
            </button>

            {/* Panel */}
            {open && (
                <div className='feedFilters__backdrop' onClick={() => setOpen(false)}>
                    <div className='feedFilters__panel' onClick={e => e.stopPropagation()}>
                        {/* Header */}
                        <div className='feedFilters__header'>
                            <span className='feedFilters__title'>Filtrar perfiles</span>
                            <button className='feedFilters__close' onClick={() => setOpen(false)}>
                                <CloseIcon fontSize='small' />
                            </button>
                        </div>

                        <div className='feedFilters__body'>
                            {/* Facultad */}
                            <div className='feedFilters__section'>
                                <p className='feedFilters__label'>Facultad</p>
                                <div className='feedFilters__chips'>
                                    {FACULTADES.map(f => (
                                        <button
                                            key={f}
                                            className={`feedFilters__chip ${draft.facultad === f ? 'feedFilters__chip--active' : ''}`}
                                            onClick={() => set('facultad', f)}
                                        >
                                            {f}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Género */}
                            <div className='feedFilters__section'>
                                <p className='feedFilters__label'>Género</p>
                                <div className='feedFilters__chips'>
                                    {GENEROS.map(g => (
                                        <button
                                            key={g}
                                            className={`feedFilters__chip ${draft.genero === g ? 'feedFilters__chip--active' : ''}`}
                                            onClick={() => set('genero', g)}
                                        >
                                            {g}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Semestre */}
                            <div className='feedFilters__section'>
                                <p className='feedFilters__label'>Semestre</p>
                                <div className='feedFilters__chips feedFilters__chips--compact'>
                                    {SEMESTRES.map(s => (
                                        <button
                                            key={s}
                                            className={`feedFilters__chip feedFilters__chip--num ${draft.semestre === String(s) ? 'feedFilters__chip--active' : ''}`}
                                            onClick={() => set('semestre', String(s))}
                                        >
                                            {s}°
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Acciones */}
                        <div className='feedFilters__actions'>
                            <button className='feedFilters__btnClear' onClick={handleClear}>
                                Limpiar filtros
                            </button>
                            <button className='feedFilters__btnApply' onClick={handleApply}>
                                Aplicar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default FeedFilters;
