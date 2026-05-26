import React, { useState, useEffect, useCallback } from 'react';
import './AdminPanel.css';
import {
    apiAdminGetRequests,
    apiAdminReviewRequest,
    apiAdminGiveCoins,
    apiAdminGetUsers,
} from './api';

const STATUS_LABELS = { pending: 'Pendiente', approved: 'Aprobada', rejected: 'Rechazada' };

function RequestCard({ req, onReview }) {
    const [loading, setLoading] = useState(false);

    const handle = async (action) => {
        setLoading(true);
        try { await onReview(req.id, action); }
        finally { setLoading(false); }
    };

    return (
        <div className='admin__reqCard'>
            <div className='admin__reqInfo'>
                <span className='admin__reqUser'>
                    {req.user_nombre || req.user_email}
                </span>
                <span className='admin__reqEmail'>{req.user_email}</span>
                {req.reason && (
                    <span className='admin__reqReason'>"{req.reason}"</span>
                )}
                <span className='admin__reqDate'>
                    {new Date(req.created_at).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
            </div>
            <div className='admin__reqRight'>
                <span className='admin__reqAmount'>+{req.amount} ⚡</span>
                <div className='admin__reqActions'>
                    <button
                        className='admin__btn admin__btn--approve'
                        onClick={() => handle('approve')}
                        disabled={loading}
                    >✅ Aprobar</button>
                    <button
                        className='admin__btn admin__btn--reject'
                        onClick={() => handle('reject')}
                        disabled={loading}
                    >❌ Rechazar</button>
                </div>
            </div>
        </div>
    );
}

function HistoryCard({ req }) {
    const approved = req.status === 'approved';
    return (
        <div className={`admin__reqCard admin__reqCard--${req.status}`}>
            <div className='admin__reqInfo'>
                <span className='admin__reqUser'>{req.user_nombre || req.user_email}</span>
                <span className='admin__reqEmail'>{req.user_email}</span>
                {req.reason && <span className='admin__reqReason'>"{req.reason}"</span>}
            </div>
            <div className='admin__reqRight'>
                <span className='admin__reqAmount'>{approved ? '+' : ''}{req.amount} ⚡</span>
                <span className={`admin__badge admin__badge--${req.status}`}>
                    {STATUS_LABELS[req.status]}
                </span>
            </div>
        </div>
    );
}

function UsersTab() {
    const [users, setUsers]     = useState([]);
    const [loading, setLoading] = useState(true);
    const [giving, setGiving]   = useState({});    // { userId: amount }
    const [msg, setMsg]         = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        try { setUsers(await apiAdminGetUsers()); }
        catch { setMsg('Error cargando usuarios.'); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleGive = async (userId) => {
        const amount = parseInt(giving[userId] || 0);
        if (!amount || amount <= 0) return;
        try {
            await apiAdminGiveCoins(userId, amount);
            setMsg(`✅ +${amount} monedas entregadas.`);
            setGiving(g => ({ ...g, [userId]: '' }));
            load();
        } catch (err) {
            setMsg(`Error: ${err.message}`);
        }
        setTimeout(() => setMsg(null), 3000);
    };

    if (loading) return <div className='admin__loading'>Cargando usuarios…</div>;

    return (
        <div className='admin__usersTab'>
            {msg && <div className='admin__toast'>{msg}</div>}
            {users.map(u => (
                <div key={u.id} className='admin__userRow'>
                    <div className='admin__userInfo'>
                        <div>
                            <span className='admin__userName'>{u.nombre || u.email}</span>
                            <span className='admin__userEmail'>{u.email}</span>
                        </div>
                    </div>
                    <div className='admin__userRight'>
                        <span className='admin__userCoins'>⚡ {u.coins}</span>
                        <div className='admin__giveForm'>
                            <input
                                type='number'
                                min='1'
                                placeholder='Monto'
                                className='admin__giveInput'
                                value={giving[u.id] || ''}
                                onChange={e => setGiving(g => ({ ...g, [u.id]: e.target.value }))}
                            />
                            <button
                                className='admin__btn admin__btn--give'
                                onClick={() => handleGive(u.id)}
                            >Dar ⚡</button>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function RequestsTab() {
    const [tab, setTab]         = useState('pending');  // 'pending' | 'approved' | 'rejected'
    const [items, setItems]     = useState([]);
    const [loading, setLoading] = useState(true);
    const [msg, setMsg]         = useState(null);

    const load = useCallback(async (status) => {
        setLoading(true);
        try { setItems(await apiAdminGetRequests(status)); }
        catch { setMsg('Error cargando solicitudes.'); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { load(tab); }, [tab, load]);

    const handleReview = async (id, action) => {
        try {
            await apiAdminReviewRequest(id, action);
            setMsg(action === 'approve' ? '✅ Solicitud aprobada.' : '❌ Solicitud rechazada.');
            load(tab);
        } catch (err) {
            setMsg(`Error: ${err.message}`);
        }
        setTimeout(() => setMsg(null), 3000);
    };

    return (
        <div>
            <div className='admin__subTabs'>
                {['pending','approved','rejected'].map(s => (
                    <button
                        key={s}
                        className={`admin__subTab ${tab === s ? 'admin__subTab--active' : ''}`}
                        onClick={() => setTab(s)}
                    >
                        {STATUS_LABELS[s]}
                        {s === 'pending' && items.length > 0 && tab === 'pending' && (
                            <span className='admin__subTabBadge'>{items.length}</span>
                        )}
                    </button>
                ))}
            </div>

            {msg && <div className='admin__toast'>{msg}</div>}

            {loading ? (
                <div className='admin__loading'>Cargando…</div>
            ) : items.length === 0 ? (
                <div className='admin__empty'>
                    {tab === 'pending' ? '🎉 No hay solicitudes pendientes.' : 'Sin registros.'}
                </div>
            ) : (
                <div className='admin__list'>
                    {items.map(req =>
                        tab === 'pending'
                            ? <RequestCard key={req.id} req={req} onReview={handleReview} />
                            : <HistoryCard key={req.id} req={req} />
                    )}
                </div>
            )}
        </div>
    );
}

function AdminPanel() {
    const [mainTab, setMainTab] = useState('requests');

    return (
        <div className='admin'>
            <div className='admin__header'>
                <span className='admin__headerIcon'>🛡️</span>
                <div>
                    <h1>Panel de Admin</h1>
                    <p>Gestión de monedas y usuarios</p>
                </div>
            </div>

            <div className='admin__mainTabs'>
                <button
                    className={`admin__mainTab ${mainTab === 'requests' ? 'admin__mainTab--active' : ''}`}
                    onClick={() => setMainTab('requests')}
                >⚡ Solicitudes</button>
                <button
                    className={`admin__mainTab ${mainTab === 'users' ? 'admin__mainTab--active' : ''}`}
                    onClick={() => setMainTab('users')}
                >👥 Usuarios</button>
            </div>

            <div className='admin__body'>
                {mainTab === 'requests' ? <RequestsTab /> : <UsersTab />}
            </div>
        </div>
    );
}

export default AdminPanel;
