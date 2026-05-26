import React, { useState } from 'react';
import './RechargeCoins.css';
import { useAuth } from './AuthContext';
import { apiRequestCoins } from './api';

const PACKAGES = [
    { amount: 10,  label: 'Inicio',   emoji: '⚡', desc: 'Para 2 chats directos',  color: '#8B6914' },
    { amount: 50,  label: 'Popular',  emoji: '🔥', desc: 'Para 10 chats directos', color: '#C8920A', featured: true },
    { amount: 100, label: 'Pro',      emoji: '💎', desc: 'Para 20 chats directos', color: '#FFD700' },
];

function RechargeCoins() {
    const { coins } = useAuth();
    const [loading, setLoading]   = useState(false);
    const [toast, setToast]       = useState(null);   // { text, err }
    const [reason, setReason]     = useState('');
    const [selected, setSelected] = useState(null);
    const [sent, setSent]         = useState(false);

    const handleRequest = async (amount) => {
        setLoading(true);
        setToast(null);
        try {
            await apiRequestCoins(amount, reason.trim());
            setSent(true);
        } catch (err) {
            setToast({ text: err.message || 'Error al enviar la solicitud.', err: true });
        }
        setLoading(false);
    };

    if (sent) {
        return (
            <div className='recharge'>
                <div className='recharge__successBox'>
                    <span className='recharge__successIcon'>🎉</span>
                    <h2>¡Solicitud enviada!</h2>
                    <p>
                        Tu solicitud fue recibida y será revisada por el equipo de Sparky.
                        Te avisaremos cuando sea aprobada.
                    </p>
                    <button
                        className='recharge__cardBtn'
                        style={{ '--accent': '#FFD700', marginTop: 20, width: '100%' }}
                        onClick={() => { setSent(false); setSelected(null); setReason(''); }}
                    >Enviar otra solicitud</button>
                </div>
            </div>
        );
    }

    return (
        <div className='recharge'>
            <div className='recharge__header'>
                <span className='recharge__headerIcon'>⚡</span>
                <div>
                    <h1>Monedas Sparky</h1>
                    <p>Saldo actual: <strong>{coins} monedas</strong></p>
                </div>
            </div>

            <p className='recharge__info'>
                Selecciona la cantidad que necesitas y envía una solicitud. Un administrador
                la revisará y aprobará en breve. Cada chat directo cuesta <strong>5 monedas</strong>.
            </p>

            <div className='recharge__adminNote'>
                🛡️ Las monedas son autorizadas por el equipo de Sparky ECCI.
            </div>

            {toast && (
                <div className={`recharge__toast ${toast.err ? 'recharge__toast--err' : ''}`}>
                    {toast.text}
                </div>
            )}

            <div className='recharge__packages'>
                {PACKAGES.map(pkg => (
                    <div
                        key={pkg.amount}
                        className={`recharge__card ${pkg.featured ? 'recharge__card--featured' : ''} ${selected === pkg.amount ? 'recharge__card--selected' : ''}`}
                        onClick={() => setSelected(pkg.amount)}
                    >
                        {pkg.featured && <span className='recharge__featuredTag'>Más popular</span>}
                        <span className='recharge__cardEmoji'>{pkg.emoji}</span>
                        <span className='recharge__cardAmount'>+{pkg.amount}</span>
                        <span className='recharge__cardLabel'>{pkg.label}</span>
                        <span className='recharge__cardDesc'>{pkg.desc}</span>
                        {selected === pkg.amount && (
                            <span className='recharge__selectedBadge'>✓ Seleccionado</span>
                        )}
                    </div>
                ))}
            </div>

            {selected && (
                <div className='recharge__requestForm'>
                    <label className='recharge__reasonLabel'>
                        Motivo <span>(opcional)</span>
                    </label>
                    <textarea
                        className='recharge__reasonInput'
                        placeholder='Ej: quiero hablar con alguien sin match…'
                        value={reason}
                        onChange={e => setReason(e.target.value)}
                        maxLength={200}
                        rows={3}
                    />
                    <button
                        className='recharge__cardBtn recharge__sendBtn'
                        style={{ '--accent': '#FFD700' }}
                        onClick={() => handleRequest(selected)}
                        disabled={loading}
                    >
                        {loading ? 'Enviando…' : `Solicitar +${selected} ⚡`}
                    </button>
                </div>
            )}

            <p className='recharge__disclaimer'>
                🎓 App universitaria ECCI — las monedas son virtuales sin costo real.
            </p>
        </div>
    );
}

export default RechargeCoins;
