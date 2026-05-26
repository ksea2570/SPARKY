import React, { useEffect } from 'react';
import './MatchOverlay.css';
import { useAuth } from './AuthContext';

function MatchOverlay({ person, chatId, onClose, onGoToChat }) {
    const { currentUser } = useAuth();

    // Vibrar al aparecer
    useEffect(() => {
        navigator.vibrate?.([100, 80, 200]);
    }, []);

    return (
        <div className='matchOverlay' onClick={onClose}>
            {/* Partículas flotantes */}
            <div className='matchOverlay__particles'>
                {['⭐','💫','✨','❤️','🔥','⚡','💛'].map((e, i) => (
                    <span key={i} style={{ '--i': i + 1 }}>{e}</span>
                ))}
            </div>

            <div className='matchOverlay__card' onClick={e => e.stopPropagation()}>
                <p className='matchOverlay__eyebrow'>¡Sparky lo hizo! 🎓</p>
                <h1 className='matchOverlay__title'>Es un Match</h1>
                <p className='matchOverlay__sub'>Tú y <strong>{person?.nombre}</strong> se gustaron</p>

                {/* Fotos */}
                <div className='matchOverlay__photos'>
                    <div className='matchOverlay__photoWrap matchOverlay__photoWrap--left'>
                        <img
                            src={currentUser?.foto_url || 'https://i.pravatar.cc/150?u=me'}
                            alt='Tú'
                        />
                    </div>
                    <div className='matchOverlay__heart'>❤️</div>
                    <div className='matchOverlay__photoWrap matchOverlay__photoWrap--right'>
                        <img
                            src={person?.foto_url || 'https://i.pravatar.cc/150?u=them'}
                            alt={person?.nombre}
                        />
                    </div>
                </div>

                {/* Acciones */}
                <button className='matchOverlay__btnChat' onClick={onGoToChat}>
                    💬 Abrir chat
                </button>
                <button className='matchOverlay__btnKeep' onClick={onClose}>
                    Seguir explorando →
                </button>
            </div>
        </div>
    );
}

export default MatchOverlay;
