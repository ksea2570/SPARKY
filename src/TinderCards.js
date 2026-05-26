import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import './TinderCards.css';
import TinderCard from 'react-tinder-card';
import SchoolIcon from '@mui/icons-material/School';
import { useHistory } from 'react-router-dom';
import { apiGetUsers, apiLike, apiDislike, apiStartDirectChat } from './api';
import { useAuth } from './AuthContext';
import CoinModal from './CoinModal';
import ProfileModal from './ProfileModal';
import FeedFilters from './FeedFilters';
import MatchOverlay from './MatchOverlay';

const TinderCards = forwardRef(function TinderCards(_, ref) {
    const history                 = useHistory();
    const { coins, refreshCoins } = useAuth();

    const [people, setPeople]               = useState([]);
    const [currentIndex, setCurrentIndex]   = useState(-1);
    const [lastMatch, setLastMatch]         = useState(null);
    const [dmTarget, setDmTarget]           = useState(null);
    const [dmLoading, setDmLoading]         = useState(false);
    const [previewPerson, setPreviewPerson] = useState(null);
    const [filters, setFilters]             = useState({ facultad: '', genero: '', semestre: '', carrera: '' });
    const [loadingFeed, setLoadingFeed]     = useState(false);
    const [matchData, setMatchData]         = useState(null); // { person, chatId }

    const currentIndexRef = useRef(-1);
    const childRefs       = useRef([]);

    const loadUsers = (activeFilters) => {
        setLoadingFeed(true);
        apiGetUsers(activeFilters)
            .then(data => {
                childRefs.current = data.map(() => React.createRef());
                setPeople(data);
                setCurrentIndex(data.length - 1);
                currentIndexRef.current = data.length - 1;
            })
            .catch(err => console.error('Error cargando usuarios:', err))
            .finally(() => setLoadingFeed(false));
    };

    useEffect(() => { loadUsers(filters); }, []); // eslint-disable-line

    const handleFiltersChange = (newFilters) => {
        setFilters(newFilters);
        loadUsers(newFilters);
    };

    const updateIndex = (val) => {
        setCurrentIndex(val);
        currentIndexRef.current = val;
    };

    const handleSwipe = async (direction, person, index) => {
        updateIndex(index - 1);

        // Vibración suave en cada swipe
        if (direction === 'right')  navigator.vibrate?.([60]);
        if (direction === 'left')   navigator.vibrate?.([30]);
        if (direction === 'up')     navigator.vibrate?.([80, 40, 80]); // super like

        if (direction === 'right' || direction === 'up') {
            try {
                const result = await apiLike(person.id);
                if (result?.is_match) {
                    setMatchData({ person, chatId: result.chat_id });
                }
            } catch (err) {
                console.error('Error al dar like:', err);
            }
        } else if (direction === 'left') {
            apiDislike(person.id).catch(() => {});
        }
    };

    const swipe = async (dir) => {
        const idx = currentIndexRef.current;
        if (idx < 0 || !childRefs.current[idx]?.current) return;
        await childRefs.current[idx].current.swipe(dir);
    };

    const goBack = async () => {
        const idx  = currentIndexRef.current;
        const next = idx + 1;
        if (next >= people.length || !childRefs.current[next]?.current) return;
        updateIndex(next);
        await childRefs.current[next].current.restoreCard();
    };

    useImperativeHandle(ref, () => ({ swipe, goBack }));

    /* ── Perfil completo ─────────────────────────────────────────────────── */
    const handleViewProfile = (e, person) => {
        e.stopPropagation();
        setPreviewPerson(person);
    };

    const handleProfileLike = () => {
        swipe('right');
        setPreviewPerson(null);
    };

    const handleProfileDislike = () => {
        swipe('left');
        setPreviewPerson(null);
    };

    /* ── Mensaje directo ─────────────────────────────────────────────────── */
    const handleDirectMessage = (e, person) => {
        e.stopPropagation();
        setDmTarget(person);
    };

    const handleDmConfirm = async () => {
        if (!dmTarget) return;
        setDmLoading(true);
        try {
            const result = await apiStartDirectChat(dmTarget.id);
            if (result.charged) await refreshCoins();
            setDmTarget(null);
            history.push(`/chat/${result.chat.id}`);
        } catch (err) {
            if (err.code !== 'INSUFFICIENT_COINS') {
                console.error('Error iniciando chat directo:', err);
            }
            setDmLoading(false);
        }
    };

    return (
        <div className='tinderCards'>
            {/* Barra de filtros */}
            <div className='tinderCards__toolbar'>
                <FeedFilters filters={filters} onChange={handleFiltersChange} />
                {loadingFeed && <span className='tinderCards__loading'>Buscando...</span>}
            </div>

            <div className='tinderCards__cardContainer'>
                {people.length > 0 && currentIndex < 0 && (
                    <div className='tinderCards__empty'>
                        <span>🎓</span>
                        <p>No hay más perfiles por ahora</p>
                        <small>Vuelve más tarde</small>
                    </div>
                )}

                {people.map((person, index) => (
                    <TinderCard
                        ref={childRefs.current[index]}
                        className='swipe'
                        key={person.id}
                        preventSwipe={['down']}
                        onSwipe={(dir) => handleSwipe(dir, person, index)}
                    >
                        <div
                            style={{ backgroundImage: `url(${person.foto_url || 'https://i.pravatar.cc/300'})` }}
                            className='card'
                        >
                            <div className='card__info'>
                                <div className='card__nameRow'>
                                    <h3 className='card__name'>{person.nombre}</h3>
                                    {person.edad && <span className='card__age'>{person.edad}</span>}
                                </div>
                                {person.carrera && (
                                    <div className='card__carrera'>
                                        <SchoolIcon className='card__schoolIcon' />
                                        <span>{person.carrera}</span>
                                    </div>
                                )}
                                {person.semestre && (
                                    <span className='card__semestre'>{person.semestre}° semestre</span>
                                )}

                                {/* Botones de la tarjeta */}
                                <div className='card__btns'>
                                    <button
                                        className='card__btnProfile'
                                        onClick={(e) => handleViewProfile(e, person)}
                                        title='Ver perfil completo'
                                    >
                                        👤 Ver perfil
                                    </button>
                                    <button
                                        className='card__dmBtn'
                                        onClick={(e) => handleDirectMessage(e, person)}
                                        title='Mensaje directo (5 monedas)'
                                    >
                                        💬 Mensaje
                                    </button>
                                </div>
                            </div>
                        </div>
                    </TinderCard>
                ))}
            </div>

            {/* Modal perfil completo */}
            {previewPerson && (
                <ProfileModal
                    person={previewPerson}
                    onClose={() => setPreviewPerson(null)}
                    onLike={handleProfileLike}
                    onDislike={handleProfileDislike}
                />
            )}

            {/* Overlay de match */}
            {matchData && (
                <MatchOverlay
                    person={matchData.person}
                    chatId={matchData.chatId}
                    onClose={() => setMatchData(null)}
                    onGoToChat={() => { setMatchData(null); history.push(`/chat/${matchData.chatId}`); }}
                />
            )}

            {/* Modal mensaje directo */}
            {dmTarget && (
                <CoinModal
                    target={dmTarget}
                    currentCoins={coins}
                    onConfirm={handleDmConfirm}
                    onCancel={() => { setDmTarget(null); setDmLoading(false); }}
                    loading={dmLoading}
                />
            )}
        </div>
    );
});

export default TinderCards;
