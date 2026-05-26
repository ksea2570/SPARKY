import React from 'react';
import './CoinModal.css';
import { Avatar } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

function CoinModal({ target, currentCoins, onConfirm, onCancel, loading }) {
    if (!target) return null;

    const resultCoins  = currentCoins - 5;
    const canAfford    = currentCoins >= 5;

    return (
        <div className='coinModal__backdrop' onClick={onCancel}>
            <div className='coinModal' onClick={e => e.stopPropagation()}>
                <button className='coinModal__close' onClick={onCancel}>
                    <CloseIcon fontSize='small' />
                </button>

                <p className='coinModal__title'>Mensaje Directo</p>

                <Avatar
                    src={target.foto_url}
                    alt={target.nombre}
                    className='coinModal__avatar'
                    sx={{ width: 72, height: 72 }}
                />
                <p className='coinModal__name'>{target.nombre}</p>
                {target.carrera && (
                    <p className='coinModal__carrera'>{target.carrera}</p>
                )}

                {canAfford ? (
                    <>
                        <div className='coinModal__costBox'>
                            <span className='coinModal__costLabel'>Costo</span>
                            <span className='coinModal__costValue'>⚡ 5 monedas</span>
                        </div>

                        <div className='coinModal__balanceRow'>
                            <div className='coinModal__balanceItem'>
                                <span className='coinModal__balanceLabel'>Saldo actual</span>
                                <span className='coinModal__balanceValue'>⚡ {currentCoins}</span>
                            </div>
                            <span className='coinModal__arrow'>→</span>
                            <div className='coinModal__balanceItem'>
                                <span className='coinModal__balanceLabel'>Tras confirmar</span>
                                <span className='coinModal__balanceValue coinModal__balanceValue--result'>
                                    ⚡ {resultCoins}
                                </span>
                            </div>
                        </div>

                        <p className='coinModal__desc'>
                            Se descontarán 5 monedas de tu saldo para iniciar esta conversación.
                            No hay reembolso una vez confirmado.
                        </p>

                        <div className='coinModal__actions'>
                            <button className='coinModal__btnCancel' onClick={onCancel} disabled={loading}>
                                Cancelar
                            </button>
                            <button className='coinModal__btnConfirm' onClick={onConfirm} disabled={loading}>
                                {loading ? 'Iniciando...' : 'Confirmar y chatear'}
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <div className='coinModal__insufficient'>
                            <span className='coinModal__insufficentIcon'>⚡</span>
                            <p>Necesitas al menos 5 monedas para iniciar esta conversación.</p>
                            <small>Consigue más monedas o espera un match mutuo para chatear gratis.</small>
                        </div>
                        <button className='coinModal__btnCancel coinModal__btnCancel--full' onClick={onCancel}>
                            Entendido
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}

export default CoinModal;
