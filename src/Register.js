import React, { useState, useRef } from 'react';
import './Register.css';
import { Link, useHistory } from 'react-router-dom';
import { apiRegister, apiUploadPhoto } from './api';
import { useAuth } from './AuthContext';

const carreraFacultadMap = {
    'Ingeniería de Sistemas y Telecomunicaciones': 'Ingeniería',
    'Ingeniería Industrial':                       'Ingeniería',
    'Ingeniería Electrónica':                      'Ingeniería',
    'Ingeniería Civil':                            'Ingeniería',
    'Ingeniería Mecatrónica':                      'Ingeniería',
    'Administración de Empresas':                  'Ciencias Económicas',
    'Contaduría Pública':                          'Ciencias Económicas',
    'Tecnología en Sistematización de Datos':      'Ingeniería',
    'Tecnología en Logística':                     'Ciencias Económicas',
};

const semestres = ['1','2','3','4','5','6','7','8','9','10'];

function nameFromEmail(email) {
    const local = email.split('@')[0];
    return local.split('.').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function Register() {
    const [step, setStep]         = useState(1);
    const [loading, setLoading]   = useState(false);
    const [error, setError]       = useState('');
    const [photoPreview, setPhotoPreview] = useState(null);
    const photoFileRef = useRef(null);
    const history = useHistory();
    const { login } = useAuth();

    const [form, setForm] = useState({
        email: '', password: '', confirmPassword: '',
        carrera: '', facultad: '', semestre: '',
        edad: '', genero: '', bio: '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'carrera') {
            setForm(prev => ({ ...prev, carrera: value, facultad: carreraFacultadMap[value] || '' }));
        } else {
            setForm(prev => ({ ...prev, [name]: value }));
        }
    };

    const handlePhoto = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        photoFileRef.current = file;
        setPhotoPreview(URL.createObjectURL(file));
    };

    const validateStep1 = () => {
        if (!form.email.toLowerCase().endsWith('@ecci.edu.co')) return 'Solo se permiten correos @ecci.edu.co';
        if (form.password.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
        if (form.password !== form.confirmPassword) return 'Las contraseñas no coinciden.';
        return null;
    };

    const validateStep2 = () => {
        if (!form.carrera)  return 'Selecciona tu carrera.';
        if (!form.semestre) return 'Selecciona tu semestre.';
        if (!form.edad || form.edad < 15 || form.edad > 60) return 'Ingresa una edad válida (15-60).';
        if (!form.genero)   return 'Selecciona tu género.';
        return null;
    };

    const nextStep = () => {
        const err = validateStep1();
        if (err) { setError(err); return; }
        setError('');
        setStep(2);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const err = validateStep2();
        if (err) { setError(err); return; }

        setLoading(true);
        setError('');
        try {
            const user = await apiRegister({
                email:    form.email,
                password: form.password,
                carrera:  form.carrera,
                facultad: form.facultad,
                semestre: parseInt(form.semestre),
                edad:     parseInt(form.edad),
                genero:   form.genero,
                bio:      form.bio,
            });

            // Subir foto si el usuario seleccionó una
            if (photoFileRef.current) {
                await apiUploadPhoto(photoFileRef.current);
            }

            login(user);
            history.replace('/');
        } catch (err) {
            setError(err.message || 'Error al crear la cuenta. Intenta de nuevo.');
        }
        setLoading(false);
    };

    const nombrePreview = form.email.includes('@ecci.edu.co')
        ? nameFromEmail(form.email)
        : null;

    return (
        <div className='register'>
            <div className='register__container'>
                <div className='register__logo'>
                    <span style={{ fontSize: '2rem', filter: 'drop-shadow(0 0 8px rgba(255,200,0,0.8))' }}>⚡</span>
                    <span className='register__logoText'>Sparky</span>
                </div>

                <div className='register__steps'>
                    <div className={`register__step ${step === 1 ? 'active' : 'done'}`}>1</div>
                    <div className='register__stepLine' />
                    <div className={`register__step ${step === 2 ? 'active' : ''}`}>2</div>
                </div>
                <p className='register__stepLabel'>
                    {step === 1 ? 'Datos de cuenta' : 'Información académica'}
                </p>

                {error && <p className='register__error'>{error}</p>}

                {step === 1 && (
                    <div className='register__form'>
                        <div className='register__inputGroup'>
                            <label>Correo institucional</label>
                            <input type='email' name='email' placeholder='tu.nombre@ecci.edu.co'
                                value={form.email} onChange={handleChange} />
                            {nombrePreview && (
                                <p className='register__namePreview'>👤 Tu nombre será: <strong>{nombrePreview}</strong></p>
                            )}
                        </div>
                        <div className='register__inputGroup'>
                            <label>Contraseña</label>
                            <input type='password' name='password' placeholder='Mínimo 6 caracteres'
                                value={form.password} onChange={handleChange} />
                        </div>
                        <div className='register__inputGroup'>
                            <label>Confirmar contraseña</label>
                            <input type='password' name='confirmPassword' placeholder='Repite tu contraseña'
                                value={form.confirmPassword} onChange={handleChange} />
                        </div>
                        <button className='register__btn' onClick={nextStep}>Siguiente →</button>
                    </div>
                )}

                {step === 2 && (
                    <form className='register__form' onSubmit={handleSubmit}>
                        {/* Foto de perfil */}
                        <div className='register__photoGroup'>
                            <div
                                className='register__photoPreview'
                                style={photoPreview ? { backgroundImage: `url(${photoPreview})` } : {}}
                                onClick={() => document.getElementById('photoInput').click()}
                            >
                                {!photoPreview && <span>📷</span>}
                            </div>
                            <input id='photoInput' type='file' accept='image/*'
                                style={{ display: 'none' }} onChange={handlePhoto} />
                            <p className='register__photoHint'>Toca para subir foto <span className='register__optional'>(opcional)</span></p>
                        </div>

                        <div className='register__inputGroup'>
                            <label>Carrera</label>
                            <select name='carrera' value={form.carrera} onChange={handleChange}>
                                <option value=''>Selecciona tu carrera</option>
                                {Object.keys(carreraFacultadMap).map(c => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        {form.facultad && (
                            <div className='register__inputGroup'>
                                <label>Facultad</label>
                                <input type='text' value={form.facultad} readOnly className='register__readonly' />
                            </div>
                        )}
                        <div className='register__inputGroup'>
                            <label>Semestre</label>
                            <select name='semestre' value={form.semestre} onChange={handleChange}>
                                <option value=''>Selecciona tu semestre</option>
                                {semestres.map(s => <option key={s} value={s}>{s}° semestre</option>)}
                            </select>
                        </div>
                        <div className='register__row'>
                            <div className='register__inputGroup'>
                                <label>Edad</label>
                                <input type='number' name='edad' placeholder='Ej: 20'
                                    min='15' max='60' value={form.edad} onChange={handleChange} />
                            </div>
                            <div className='register__inputGroup'>
                                <label>Género</label>
                                <select name='genero' value={form.genero} onChange={handleChange}>
                                    <option value=''>Selecciona</option>
                                    <option value='Masculino'>Masculino</option>
                                    <option value='Femenino'>Femenino</option>
                                    <option value='No binario'>No binario</option>
                                    <option value='Prefiero no decir'>Prefiero no decir</option>
                                </select>
                            </div>
                        </div>
                        <div className='register__inputGroup'>
                            <label>Bio <span className='register__optional'>(opcional)</span></label>
                            <textarea name='bio' placeholder='Cuéntanos algo sobre ti...'
                                value={form.bio} onChange={handleChange} rows={3} />
                        </div>

                        <div className='register__btnRow'>
                            <button type='button' className='register__btnBack'
                                onClick={() => { setStep(1); setError(''); }}>← Atrás</button>
                            <button type='submit' className='register__btn' disabled={loading}>
                                {loading ? 'Creando...' : 'Crear cuenta'}
                            </button>
                        </div>
                    </form>
                )}

                <div className='register__login'>
                    <p>¿Ya tienes cuenta?</p>
                    <Link to='/login' className='register__loginLink'>Inicia sesión</Link>
                </div>
            </div>
        </div>
    );
}

export default Register;
