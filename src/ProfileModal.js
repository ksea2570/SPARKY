import React, { useState } from 'react';
import './ProfileModal.css';
import SchoolIcon from '@mui/icons-material/School';
import CloseIcon from '@mui/icons-material/Close';
import FavoriteIcon from '@mui/icons-material/Favorite';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import FlagIcon from '@mui/icons-material/Flag';
import { apiReportUser } from './api';

const REPORT_REASONS = [
    { value: 'spam',       label: 'Spam o publicidad' },
    { value: 'fake',       label: 'Perfil falso' },
    { value: 'harassment', label: 'Acoso' },
    { value: 'underage',   label: 'Menor de edad' },
    { value: 'other',      label: 'Otro' },
];

const FACULTAD_ICONS = {
    'Ingeniería':          '⚙️',
    'Ciencias Económicas': '📊',
    'Ciencias Humanas':    '📚',
    'Ciencias Básicas':    '🔬',
};

const GENERO_ICONS = {
    'Masculino':        '♂️',
    'Femenino':         '♀️',
    'No binario':       '⚧',
    'Prefiero no decir':'🤐',
};

function ProfileModal({ person, onClose, onLike, onDislike }) {
    const [reporting, setReporting]   = useState(false);
    const [reason, setReason]         = useState('');
    const [reportDone, setReportDone] = useState(false);

    const handleReport = async () => {
        if (!reason) return;
        try {
            await apiReportUser(person.id, reason);
            setReportDone(true);
            setTimeout(() => { setReporting(false); setReportDone(false); setReason(''); onClose(); }, 1800);
        } catch (_) {}
    };

    if (!person) return null;

    return (
        <div className='profileModal__backdrop' onClick={onClose}>
            <div className='profileModal' onClick={e => e.stopPropagation()}>

                {/* Foto grande */}
                <div className='profileModal__photo'
                    style={{ backgroundImage: `url(${person.foto_url || 'https://i.pravatar.cc/400'})` }}
                >
                    <button className='profileModal__close' onClick={onClose}>
                        <CloseIcon fontSize='small' />
                    </button>
                    <div className='profileModal__photoGradient' />
                    <div className='profileModal__photoInfo'>
                        <div className='profileModal__nameRow'>
                            <h2>{person.nombre}</h2>
                            {person.edad && <span>{person.edad}</span>}
                        </div>
                        {person.carrera && (
                            <div className='profileModal__carreraRow'>
                                <SchoolIcon sx={{ fontSize: 15 }} />
                                <span>{person.carrera}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Datos */}
                <div className='profileModal__body'>

                    {/* Grid de info */}
                    <div className='profileModal__grid'>
                        {person.semestre && (
                            <div className='profileModal__chip'>
                                <span>📖</span>
                                <span>{person.semestre}° semestre</span>
                            </div>
                        )}
                        {person.facultad && (
                            <div className='profileModal__chip'>
                                <span>{FACULTAD_ICONS[person.facultad] || '🏫'}</span>
                                <span>{person.facultad}</span>
                            </div>
                        )}
                        {person.genero && (
                            <div className='profileModal__chip'>
                                <span>{GENERO_ICONS[person.genero] || '👤'}</span>
                                <span>{person.genero}</span>
                            </div>
                        )}
                    </div>

                    {/* Bio */}
                    {person.bio ? (
                        <div className='profileModal__bio'>
                            <p className='profileModal__bioLabel'>Sobre mí</p>
                            <p className='profileModal__bioText'>{person.bio}</p>
                        </div>
                    ) : (
                        <p className='profileModal__noBio'>Este perfil aún no tiene biografía.</p>
                    )}

                    {/* Acciones */}
                    <div className='profileModal__actions'>
                        <button
                            className='profileModal__btnDislike'
                            onClick={() => { onDislike?.(); onClose(); }}
                            title='Pasar'
                        >
                            <CloseRoundedIcon />
                            <span>Pasar</span>
                        </button>
                        <button
                            className='profileModal__btnLike'
                            onClick={() => { onLike?.(); onClose(); }}
                            title='Like'
                        >
                            <FavoriteIcon />
                            <span>Like</span>
                        </button>
                    </div>

                    {/* Reporte */}
                    {!reporting ? (
                        <button className='profileModal__btnReport' onClick={() => setReporting(true)}>
                            <FlagIcon sx={{ fontSize: 15 }} /> Reportar perfil
                        </button>
                    ) : reportDone ? (
                        <p className='profileModal__reportDone'>✅ Reporte enviado. Gracias.</p>
                    ) : (
                        <div className='profileModal__reportPanel'>
                            <p>¿Por qué reportas este perfil?</p>
                            <div className='profileModal__reportChips'>
                                {REPORT_REASONS.map(r => (
                                    <button
                                        key={r.value}
                                        className={`profileModal__reportChip ${reason === r.value ? 'profileModal__reportChip--active' : ''}`}
                                        onClick={() => setReason(r.value)}
                                    >
                                        {r.label}
                                    </button>
                                ))}
                            </div>
                            <div className='profileModal__reportActions'>
                                <button onClick={() => setReporting(false)}>Cancelar</button>
                                <button className='profileModal__reportSend' onClick={handleReport} disabled={!reason}>
                                    Enviar reporte
                                </button>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

export default ProfileModal;
