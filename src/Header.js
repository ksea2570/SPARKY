import React from 'react';
import './Header.css';
import PersonIcon from '@mui/icons-material/Person';
import ForumIcon from '@mui/icons-material/Forum';
import FavoriteIcon from '@mui/icons-material/Favorite';
import ArrowBackIosIcon from '@mui/icons-material/ArrowBackIos';
import ShieldIcon from '@mui/icons-material/Shield';
import { IconButton } from '@mui/material';
import { Link, useHistory } from 'react-router-dom';
import { useAuth } from './AuthContext';

function Header({ backButton }) {
    const history = useHistory();
    const { coins, currentUser } = useAuth();

    return (
        <div className='header'>
            {/* Izquierda */}
            {backButton ? (
                <IconButton onClick={() => history.replace(backButton)}>
                    <ArrowBackIosIcon fontSize='large' className='header__icon' />
                </IconButton>
            ) : (
                <Link to='/profile' className='header__navBtn'>
                    <PersonIcon sx={{ fontSize: 20 }} />
                    <span>Perfil</span>
                </Link>
            )}

            {/* Centro — logo */}
            <Link to='/' className='header__logoLink'>
                <div className='header__logo'>
                    <span className='header__logoText'>Sparky</span>
                    <FavoriteIcon className='header__logoHeart' />
                </div>
            </Link>

            {/* Derecha */}
            <div className='header__right'>
                {currentUser?.is_staff && (
                    <Link to='/admin-panel' className='header__navBtn header__navBtn--admin' title='Panel Admin'>
                        <ShieldIcon sx={{ fontSize: 18 }} />
                        <span>Admin</span>
                    </Link>
                )}
                <Link to='/recharge' style={{ textDecoration: 'none' }}>
                    <div className={`header__coins ${coins === 0 ? 'header__coins--empty' : ''}`} title='Solicitar monedas'>
                        <span className='header__coinsIcon'>⚡</span>
                        <span className='header__coinsValue'>{coins}</span>
                    </div>
                </Link>
                <Link to='/chat' className='header__navBtn header__navBtn--chat'>
                    <ForumIcon sx={{ fontSize: 20 }} />
                    <span>Chats</span>
                </Link>
            </div>
        </div>
    );
}

export default Header;
