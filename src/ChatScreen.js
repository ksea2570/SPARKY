import React, { useState, useEffect, useRef, useCallback } from 'react';
import './ChatScreen.css';
import { Avatar } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { useAuth } from './AuthContext';
import { useParams } from 'react-router-dom';
import { apiGetChatMessages, apiSendChatMessage } from './api';

const MESSAGE_LIMIT = 15;

const PHONE_REGEX = /(\+?57[\s\-.]?)?(3\d{2})[\s\-.]?\d{3}[\s\-.]?\d{4}|\bwa\.me\b|\bwsp\b|\b\d{7,11}\b/gi;

function formatTimestamp(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

function LimitBar({ remaining, limit }) {
    const used    = limit - remaining;
    const pct     = Math.min(100, (used / limit) * 100);
    const isLow   = remaining <= 3;
    const isEmpty = remaining === 0;

    return (
        <div className={`chatScreen__limitBar ${isEmpty ? 'chatScreen__limitBar--empty' : isLow ? 'chatScreen__limitBar--low' : ''}`}>
            <div className='chatScreen__limitBarTrack'>
                <div
                    className='chatScreen__limitBarFill'
                    style={{ width: `${pct}%` }}
                />
            </div>
            <span className='chatScreen__limitText'>
                {isEmpty
                    ? 'Límite de mensajes alcanzado'
                    : `Te quedan ${remaining} de ${limit} mensajes`
                }
            </span>
        </div>
    );
}

function ChatScreen() {
    const { currentUser }          = useAuth();
    const { chatId }               = useParams();
    const [messages, setMessages]  = useState([]);
    const [limits, setLimits]      = useState({ my_remaining: MESSAGE_LIMIT, their_exhausted: false });
    const [otherUser, setOtherUser] = useState(null);
    const [input, setInput]        = useState('');
    const [sending, setSending]    = useState(false);
    const [phoneError, setPhoneError] = useState(false);
    const [sendError, setSendError]   = useState('');
    const messagesEndRef = useRef(null);
    const pollRef        = useRef(null);

    const fetchMessages = useCallback(() => {
        if (!chatId) return;
        apiGetChatMessages(chatId)
            .then(data => {
                setMessages(data.messages || []);
                if (data.limits)     setLimits(data.limits);
                if (data.other_user) setOtherUser(data.other_user);
            })
            .catch(() => {});
    }, [chatId]);

    useEffect(() => {
        fetchMessages();
        pollRef.current = setInterval(fetchMessages, 3000);
        return () => clearInterval(pollRef.current);
    }, [fetchMessages]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);


    const handleInputChange = (e) => {
        const val = e.target.value;
        setInput(val);
        setPhoneError(PHONE_REGEX.test(val));
        setSendError('');
    };

    const handleSend = async (e) => {
        e.preventDefault();
        const text = input.trim();
        if (!text || !chatId || sending || limits.my_remaining <= 0) return;

        if (PHONE_REGEX.test(text)) {
            setPhoneError(true);
            return;
        }

        setSending(true);
        setSendError('');
        try {
            const newMsg = await apiSendChatMessage(chatId, text);
            setMessages(prev => [...prev, newMsg]);
            setInput('');
            setPhoneError(false);
            setLimits(prev => ({ ...prev, my_remaining: Math.max(0, prev.my_remaining - 1) }));
        } catch (err) {
            if (err.code === 'PHONE_NUMBER_DETECTED') {
                setPhoneError(true);
            } else if (err.code === 'LIMIT_REACHED') {
                setLimits(prev => ({ ...prev, my_remaining: 0 }));
            } else {
                setSendError(err.message || 'Error al enviar el mensaje.');
            }
        }
        setSending(false);
    };

    const myLimitReached    = limits.my_remaining <= 0;
    const theirLimitReached = limits.their_exhausted;
    const bothClosed        = myLimitReached && theirLimitReached;

    return (
        <div className='chatScreen'>
            {otherUser && (
                <div className='chatScreen__header'>
                    <Avatar
                        src={otherUser.foto_url}
                        alt={otherUser.nombre}
                        sx={{ width: 38, height: 38 }}
                        className='chatScreen__headerAvatar'
                    />
                    <div className='chatScreen__headerInfo'>
                        <span className='chatScreen__headerName'>{otherUser.nombre}</span>
                        {otherUser.carrera && (
                            <span className='chatScreen__headerCarrera'>{otherUser.carrera}</span>
                        )}
                    </div>
                </div>
            )}
            <LimitBar remaining={limits.my_remaining} limit={MESSAGE_LIMIT} />

            {theirLimitReached && !myLimitReached && (
                <div className='chatScreen__notice chatScreen__notice--info'>
                    Tu contacto ya no puede responderte en este chat.
                </div>
            )}

            {bothClosed && (
                <div className='chatScreen__notice chatScreen__notice--closed'>
                    Esta conversación está cerrada. Ambos han enviado sus 15 mensajes.
                    Conéctense por redes sociales desde el perfil.
                </div>
            )}

            <div className='chatScreen__messages'>
                {messages.length === 0 && (
                    <p className='chatScreen__empty'>No hay mensajes aún. ¡Di hola! 👋</p>
                )}

                {messages.map((msg) => {
                    const isMine = msg.sender_id === currentUser?.id;
                    return (
                        <div
                            key={msg.id}
                            className={`chatScreen__message ${isMine ? 'chatScreen__message--mine' : ''}`}
                        >
                            {!isMine && (
                                <Avatar
                                    src={otherUser?.foto_url}
                                    className='chatScreen__avatar'
                                    sx={{ width: 32, height: 32 }}
                                />
                            )}
                            <div className='chatScreen__bubbleWrap'>
                                <p className={`chatScreen__bubble ${isMine ? 'chatScreen__bubble--mine' : ''}`}>
                                    {msg.text}
                                </p>
                                <span className={`chatScreen__ts ${isMine ? 'chatScreen__ts--mine' : ''}`}>
                                    {formatTimestamp(msg.timestamp)}
                                </span>
                            </div>
                        </div>
                    );
                })}

                <div ref={messagesEndRef} />
            </div>

            {phoneError && (
                <div className='chatScreen__phoneWarn'>
                    ⚠️ Por seguridad no puedes compartir números de teléfono en el chat.
                </div>
            )}

            {sendError && (
                <div className='chatScreen__phoneWarn chatScreen__phoneWarn--generic'>
                    {sendError}
                </div>
            )}

            <form className='chatScreen__input' onSubmit={handleSend}>
                {myLimitReached ? (
                    <div className='chatScreen__limitMsg'>
                        Has alcanzado el límite de 15 mensajes en esta conversación.
                    </div>
                ) : (
                    <>
                        <textarea
                            value={input}
                            onChange={handleInputChange}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); }
                            }}
                            className={`chatScreen__inputField ${phoneError ? 'chatScreen__inputField--error' : ''}`}
                            placeholder='Escribe un mensaje...'
                            rows={1}
                            disabled={sending}
                        />
                        <button
                            type='submit'
                            className='chatScreen__inputButton'
                            disabled={!input.trim() || sending || phoneError}
                        >
                            <SendIcon fontSize='small' />
                        </button>
                    </>
                )}
            </form>
        </div>
    );
}

export default ChatScreen;
