import React from 'react';
import './NotFound.css';
import { Link } from 'react-router-dom';

function NotFound() {
    return (
        <div className='notFound'>
            <div className='notFound__sparks'>
                {[1,2,3,4,5].map(i => <span key={i} style={{ '--i': i }}>⚡</span>)}
            </div>
            <div className='notFound__content'>
                <span className='notFound__code'>404</span>
                <h1>Página no encontrada</h1>
                <p>Esta ruta no existe en el universo Sparky.</p>
                <Link to='/' className='notFound__btn'>← Volver al inicio</Link>
            </div>
        </div>
    );
}

export default NotFound;
