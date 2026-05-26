import React from 'react';
import './Chat.css';
import { Avatar } from '@mui/material';
import { Link } from 'react-router-dom';

function Chat({ chatId, name, carrera, message, timestamp, profilePic, originLabel, unreadCount, isClosed }) {
    return (
        <Link to={`/chat/${chatId}`}>
            <div className={`chat ${isClosed ? 'chat--closed' : ''}`}>
                <div className='chat__avatarWrap'>
                    <Avatar className='chat__image' alt={name} src={profilePic} />
                    {unreadCount > 0 && (
                        <span className='chat__badge'>{unreadCount > 9 ? '9+' : unreadCount}</span>
                    )}
                </div>
                <div className='chat__details'>
                    <div className='chat__topRow'>
                        <h2>{name}</h2>
                        <span className='chat__timestamp'>{timestamp}</span>
                    </div>
                    <div className='chat__bottomRow'>
                        <p className='chat__preview'>{message || 'Di hola 👋'}</p>
                        {isClosed && <span className='chat__closedTag'>Cerrado</span>}
                    </div>
                    <span className='chat__originTag'>{originLabel}</span>
                </div>
            </div>
        </Link>
    );
}

export default Chat;
