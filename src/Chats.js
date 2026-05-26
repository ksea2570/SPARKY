import React, { useState, useEffect } from 'react';
import './Chats.css';
import Chat from './Chat';
import { apiGetChats } from './api';

function formatTime(iso) {
    if (!iso) return '';
    const d    = new Date(iso);
    const now  = new Date();
    const diff = now - d;
    const mins = Math.floor(diff / 60000);
    if (mins < 1)  return 'Ahora';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `${hrs}h`;
    return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
}

function Chats() {
    const [chats, setChats]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError]   = useState(null);

    useEffect(() => {
        apiGetChats()
            .then(data => setChats(data))
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className='chats chats--loading'>
                <div className='chats__spinner' />
                <p>Cargando chats...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className='chats chats--empty'>
                <span>⚠️</span>
                <p>Error al cargar chats</p>
                <small>{error}</small>
            </div>
        );
    }

    if (chats.length === 0) {
        return (
            <div className='chats chats--empty'>
                <span>💫</span>
                <p>Aún no tienes conversaciones</p>
                <small>¡Da likes para conseguir matches y chatear gratis, o envía un mensaje directo!</small>
            </div>
        );
    }

    return (
        <div className='chats'>
            <div className='chats__header'>
                <h1>Mensajes</h1>
                <span className='chats__count'>{chats.length}</span>
            </div>
            <div className='chats__list'>
                {chats.map(chat => {
                    const other = chat.other_user || {};
                    return (
                        <Chat
                            key={chat.id}
                            chatId={chat.id}
                            name={other.nombre || 'Estudiante'}
                            carrera={other.carrera}
                            profilePic={other.foto_url}
                            message={chat.last_message_preview || null}
                            timestamp={formatTime(chat.last_message_at || chat.created_at)}
                            originLabel={chat.origin_label}
                            unreadCount={chat.unread_count || 0}
                            isClosed={chat.is_closed}
                        />
                    );
                })}
            </div>
        </div>
    );
}

export default Chats;
