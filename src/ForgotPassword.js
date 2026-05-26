import React, { useState } from 'react';
import './Login.css';
import './ForgotPassword.css';
import { Link, useHistory } from 'react-router-dom';
import { apiResetPassword } from './api';

function ForgotPassword() {
    const history = useHistory();
    const [step, setStep]           = useState(1); // 1 = email, 2 = nueva contraseña, 3 = éxito
    const [email, setEmail]         = useState('');
    const [password, setPassword]   = useState('');
    const [confirm, setConfirm]     = useState('');
    const [showPass, setShowPass]   = useState(false);
    const [error, setError]         = useState('');
    const [loading, setLoading]     = useState(false);

    const handleStep1 = (e) => {
        e.preventDefault();
        setError('');
        if (!email.toLowerCase().endsWith('@ecci.edu.co')) {
            setError('Solo se permiten correos @ecci.edu.co');
            return;
        }
        setStep(2);
    };

    const handleStep2 = async (e) => {
        e.preventDefault();
        setError('');
        if (password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres.');
            return;
        }
        if (password !== confirm) {
            setError('Las contraseñas no coinciden.');
            return;
        }
        setLoading(true);
        try {
            await apiResetPassword(email, password);
            setStep(3);
        } catch (err) {
            setError(err.message || 'No se pudo restablecer la contraseña.');
        }
        setLoading(false);
    };

    return (
        <div className='login'>
            <div className='login__sparks'>
                {[1,2,3,4,5,6,7].map(i => (
                    <span key={i} style={{ '--i': i }}>⚡</span>
                ))}
            </div>

            <div className='login__card'>
                <div className='login__logo'>
                    <span className='login__logoEmoji'>🔑</span>
                    <span className='login__logoText'>Sparky</span>
                </div>

                {/* Paso 1 — Correo */}
                {step === 1 && (
                    <>
                        <p className='login__tagline'>Restablecer contraseña</p>
                        <p className='fp__subtitle'>Ingresa tu correo institucional y te ayudamos a recuperar el acceso.</p>
                        <form className='login__form' onSubmit={handleStep1}>
                            <div className='login__field'>
                                <span className='login__fieldIcon'>📧</span>
                                <input
                                    type='email'
                                    placeholder='correo@ecci.edu.co'
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    required
                                    autoFocus
                                />
                            </div>
                            {error && <div className='login__error'><span>⚠️</span> {error}</div>}
                            <button type='submit' className='login__btn'>
                                Continuar →
                            </button>
                        </form>
                    </>
                )}

                {/* Paso 2 — Nueva contraseña */}
                {step === 2 && (
                    <>
                        <p className='login__tagline'>Nueva contraseña</p>
                        <p className='fp__subtitle'>Cuenta: <strong>{email}</strong></p>
                        <form className='login__form' onSubmit={handleStep2}>
                            <div className='login__field'>
                                <span className='login__fieldIcon'>🔒</span>
                                <input
                                    type={showPass ? 'text' : 'password'}
                                    placeholder='Nueva contraseña'
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                    autoFocus
                                />
                                <button type='button' className='login__eyeBtn' onClick={() => setShowPass(p => !p)}>
                                    {showPass ? '🙈' : '👁️'}
                                </button>
                            </div>
                            <div className='login__field'>
                                <span className='login__fieldIcon'>🔒</span>
                                <input
                                    type={showPass ? 'text' : 'password'}
                                    placeholder='Confirmar contraseña'
                                    value={confirm}
                                    onChange={e => setConfirm(e.target.value)}
                                    required
                                />
                            </div>
                            {error && <div className='login__error'><span>⚠️</span> {error}</div>}
                            <button type='submit' className='login__btn' disabled={loading}>
                                {loading ? <span className='login__spinner' /> : 'Guardar contraseña'}
                            </button>
                            <button type='button' className='fp__backBtn' onClick={() => setStep(1)}>
                                ← Volver
                            </button>
                        </form>
                    </>
                )}

                {/* Paso 3 — Éxito */}
                {step === 3 && (
                    <div className='fp__success'>
                        <span className='fp__successIcon'>✅</span>
                        <p>¡Contraseña actualizada!</p>
                        <small>Ya puedes iniciar sesión con tu nueva contraseña.</small>
                        <button className='login__btn fp__loginBtn' onClick={() => history.replace('/login')}>
                            Ir al inicio de sesión
                        </button>
                    </div>
                )}

                <div className='login__divider'><span>¿Recordaste tu contraseña?</span></div>
                <Link to='/login' className='login__registerBtn'>Volver al inicio de sesión</Link>
            </div>
        </div>
    );
}

export default ForgotPassword;
