import React, { useState } from 'react';
import './Login.css';
import { Link, useHistory } from 'react-router-dom';
import { apiLogin } from './api';
import { useAuth } from './AuthContext';

function Login() {
    const [email, setEmail]     = useState('');
    const [password, setPassword] = useState('');
    const [error, setError]     = useState('');
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);
    const history = useHistory();
    const { login } = useAuth();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');

        if (!email.toLowerCase().endsWith('@ecci.edu.co')) {
            setError('Solo se permiten correos @ecci.edu.co');
            return;
        }

        setLoading(true);
        try {
            const user = await apiLogin(email, password);
            login(user);
            history.replace('/');
        } catch (err) {
            setError(err.message || 'Error al iniciar sesión. Intenta de nuevo.');
        }
        setLoading(false);
    };

    return (
        <div className='login'>
            {/* Floating decorative sparks */}
            <div className='login__sparks'>
                <span style={{ '--i': 1 }}>⚡</span>
                <span style={{ '--i': 2 }}>✨</span>
                <span style={{ '--i': 3 }}>🔥</span>
                <span style={{ '--i': 4 }}>⚡</span>
                <span style={{ '--i': 5 }}>💫</span>
                <span style={{ '--i': 6 }}>✨</span>
                <span style={{ '--i': 7 }}>⚡</span>
            </div>

            <div className='login__card'>
                {/* Logo */}
                <div className='login__logo'>
                    <span className='login__logoEmoji'>⚡</span>
                    <span className='login__logoText'>Sparky</span>
                </div>
                <p className='login__tagline'>Conecta. Chatea. Conoce tu U. 🎓</p>

                <form className='login__form' onSubmit={handleLogin}>
                    <div className='login__field'>
                        <span className='login__fieldIcon'>📧</span>
                        <input
                            type='email'
                            placeholder='correo@ecci.edu.co'
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className='login__field'>
                        <span className='login__fieldIcon'>🔒</span>
                        <input
                            type={showPass ? 'text' : 'password'}
                            placeholder='Contraseña'
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />
                        <button
                            type='button'
                            className='login__eyeBtn'
                            onClick={() => setShowPass(p => !p)}
                        >
                            {showPass ? '🙈' : '👁️'}
                        </button>
                    </div>

                    {error && (
                        <div className='login__error'>
                            <span>⚠️</span> {error}
                        </div>
                    )}

                    <button type='submit' className='login__btn' disabled={loading}>
                        {loading ? (
                            <span className='login__spinner' />
                        ) : (
                            <>Entrar <span>→</span></>
                        )}
                    </button>
                </form>

                <Link to='/forgot-password' className='login__forgotLink'>
                    ¿Olvidaste tu contraseña?
                </Link>

                <div className='login__divider'>
                    <span>¿Nuevo en Sparky?</span>
                </div>

                <Link to='/register' className='login__registerBtn'>
                    Crear cuenta gratis ✨
                </Link>

                <p className='login__note'>Solo para estudiantes <strong>@ecci.edu.co</strong></p>
            </div>
        </div>
    );
}

export default Login;
