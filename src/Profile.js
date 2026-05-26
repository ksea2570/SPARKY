import React, { useState, useEffect, useRef } from 'react';
import './Profile.css';
import { useHistory } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { apiGetProfile, apiUpdateProfile, apiUploadPhoto } from './api';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import SchoolIcon from '@mui/icons-material/School';
import CameraAltIcon from '@mui/icons-material/CameraAlt';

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

function Profile() {
    const { currentUser, logout } = useAuth();
    const history = useHistory();
    const [editing, setEditing]   = useState(false);
    const [loading, setLoading]   = useState(true);
    const [saving, setSaving]     = useState(false);
    const [success, setSuccess]   = useState(false);
    const [fotoUrl, setFotoUrl]   = useState(null);
    const [fotoPreview, setFotoPreview] = useState(null);
    const photoFileRef = useRef(null);

    const [form, setForm] = useState({
        nombre: '', carrera: '', facultad: '',
        semestre: '', edad: '', genero: '', bio: '',
    });

    useEffect(() => {
        apiGetProfile()
            .then(data => {
                const p = data.profile || {};
                setForm({
                    nombre:   p.nombre   || '',
                    carrera:  p.carrera  || '',
                    facultad: p.facultad || '',
                    semestre: p.semestre || '',
                    edad:     p.edad     || '',
                    genero:   p.genero   || '',
                    bio:      p.bio      || '',
                });
                setFotoUrl(data.foto_url || null);
            })
            .catch(err => console.error('Error cargando perfil:', err))
            .finally(() => setLoading(false));
    }, []);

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
        setFotoPreview(URL.createObjectURL(file));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            if (photoFileRef.current) {
                const { foto_url } = await apiUploadPhoto(photoFileRef.current);
                setFotoUrl(foto_url);
                photoFileRef.current = null;
                setFotoPreview(null);
            }
            await apiUpdateProfile({
                carrera:  form.carrera,
                facultad: form.facultad,
                semestre: parseInt(form.semestre) || null,
                edad:     parseInt(form.edad) || null,
                genero:   form.genero,
                bio:      form.bio,
            });
            setEditing(false);
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
        } catch (err) {
            console.error('Error guardando perfil:', err);
        }
        setSaving(false);
    };

    const [confirmLogout, setConfirmLogout] = useState(false);

    const handleLogout = () => {
        if (!confirmLogout) { setConfirmLogout(true); return; }
        logout();
        history.replace('/login');
    };

    const avatarSrc = fotoPreview || fotoUrl || `https://i.pravatar.cc/300?u=${currentUser?.email}`;

    if (loading) return <div className='profile__loading'>Cargando perfil...</div>;

    return (
        <div className='profile'>
            <div className='profile__header'>
                {/* Avatar con botón de cámara encima */}
                <div className='profile__avatarWrap'>
                    <img src={avatarSrc} alt={form.nombre} className='profile__avatar' />
                    {editing && (
                        <label className='profile__cameraBtn' htmlFor='profilePhotoInput'>
                            <CameraAltIcon sx={{ fontSize: 18 }} />
                            <input id='profilePhotoInput' type='file' accept='image/*'
                                style={{ display: 'none' }} onChange={handlePhoto} />
                        </label>
                    )}
                </div>

                <h2 className='profile__name'>{form.nombre}</h2>
                <p className='profile__email'>{currentUser?.email}</p>
                {form.carrera && (
                    <div className='profile__carreraTag'>
                        <SchoolIcon sx={{ fontSize: 14 }} />
                        <span>{form.carrera}</span>
                    </div>
                )}
            </div>

            {success && <div className='profile__success'>✓ Perfil actualizado correctamente</div>}

            <div className='profile__body'>
                {editing ? (
                    <div className='profile__form'>
                        <div className='profile__inputGroup'>
                            <label>Carrera</label>
                            <select name='carrera' value={form.carrera} onChange={handleChange}>
                                <option value=''>Selecciona</option>
                                {Object.keys(carreraFacultadMap).map(c => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        {form.facultad && (
                            <div className='profile__inputGroup'>
                                <label>Facultad</label>
                                <input value={form.facultad} readOnly className='profile__readonly' />
                            </div>
                        )}
                        <div className='profile__row'>
                            <div className='profile__inputGroup'>
                                <label>Semestre</label>
                                <select name='semestre' value={form.semestre} onChange={handleChange}>
                                    <option value=''>-</option>
                                    {['1','2','3','4','5','6','7','8','9','10'].map(s => (
                                        <option key={s} value={s}>{s}°</option>
                                    ))}
                                </select>
                            </div>
                            <div className='profile__inputGroup'>
                                <label>Edad</label>
                                <input type='number' name='edad' value={form.edad}
                                    onChange={handleChange} min='15' max='60' />
                            </div>
                            <div className='profile__inputGroup'>
                                <label>Género</label>
                                <select name='genero' value={form.genero} onChange={handleChange}>
                                    <option value=''>-</option>
                                    <option value='Masculino'>Masculino</option>
                                    <option value='Femenino'>Femenino</option>
                                    <option value='No binario'>No binario</option>
                                    <option value='Prefiero no decir'>Prefiero no decir</option>
                                </select>
                            </div>
                        </div>
                        <div className='profile__inputGroup'>
                            <label>Bio</label>
                            <textarea name='bio' value={form.bio} onChange={handleChange}
                                rows={3} placeholder='Cuéntanos algo sobre ti...' />
                        </div>
                        <div className='profile__btnRow'>
                            <button className='profile__btnCancel' onClick={() => { setEditing(false); setFotoPreview(null); }}>
                                Cancelar
                            </button>
                            <button className='profile__btnSave' onClick={handleSave} disabled={saving}>
                                <SaveIcon sx={{ fontSize: 18 }} />
                                {saving ? 'Guardando...' : 'Guardar'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className='profile__info'>
                        <div className='profile__infoGrid'>
                            <div className='profile__infoItem'>
                                <span className='profile__infoLabel'>Semestre</span>
                                <span className='profile__infoValue'>{form.semestre ? `${form.semestre}°` : '—'}</span>
                            </div>
                            <div className='profile__infoItem'>
                                <span className='profile__infoLabel'>Edad</span>
                                <span className='profile__infoValue'>{form.edad || '—'}</span>
                            </div>
                            <div className='profile__infoItem'>
                                <span className='profile__infoLabel'>Género</span>
                                <span className='profile__infoValue'>{form.genero || '—'}</span>
                            </div>
                            <div className='profile__infoItem'>
                                <span className='profile__infoLabel'>Facultad</span>
                                <span className='profile__infoValue'>{form.facultad || '—'}</span>
                            </div>
                        </div>
                        {form.bio && (
                            <div className='profile__bio'>
                                <p className='profile__bioLabel'>Sobre mí</p>
                                <p className='profile__bioText'>{form.bio}</p>
                            </div>
                        )}
                        <button className='profile__btnEdit' onClick={() => setEditing(true)}>
                            <EditIcon sx={{ fontSize: 18 }} />
                            Editar perfil
                        </button>
                    </div>
                )}
                {confirmLogout ? (
                    <div className='profile__logoutConfirm'>
                        <p>¿Seguro que quieres salir?</p>
                        <div className='profile__logoutConfirmBtns'>
                            <button onClick={() => setConfirmLogout(false)}>Cancelar</button>
                            <button className='profile__logoutConfirmYes' onClick={handleLogout}>
                                Sí, salir
                            </button>
                        </div>
                    </div>
                ) : (
                    <button className='profile__btnLogout' onClick={handleLogout}>
                        <ExitToAppIcon sx={{ fontSize: 18 }} />
                        Cerrar sesión
                    </button>
                )}
            </div>
        </div>
    );
}

export default Profile;
