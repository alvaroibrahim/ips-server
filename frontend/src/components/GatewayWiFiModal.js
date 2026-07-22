import React, { useState, useEffect } from 'react';

const GatewayWiFiModal = ({ isOpen, onClose, targetGateway }) => {
    const [ssid, setSsid] = useState('');
    const [password, setPassword] = useState('');
    const [status, setStatus] = useState({ message: '', type: '' });
    const [isLoading, setIsLoading] = useState(false);

    // Reset form saat modal dibuka dengan gateway baru
    useEffect(() => {
        if (isOpen) {
            setSsid('');
            setPassword('');
            setStatus({ message: '', type: '' });
            setIsLoading(false);
        }
    }, [isOpen, targetGateway]);

    if (!isOpen || !targetGateway) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setStatus({ message: 'Mengirim perintah ke Gateway...', type: 'info' });

        try {
            const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
            const response = await fetch(`${API_URL}/api/gateways/${targetGateway.mac_address}/wifi`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ssid, password })
            });

            const result = await response.json();

            if (result.success) {
                setStatus({ message: '✅ Berhasil! Gateway akan segera restart.', type: 'success' });
                setTimeout(() => {
                    onClose();
                }, 2500); // Tutup otomatis setelah 2.5 detik
            } else {
                setStatus({ message: `❌ Gagal: ${result.message}`, type: 'error' });
                setIsLoading(false);
            }
        } catch (error) {
            console.error("Error updating WiFi:", error);
            setStatus({ message: '❌ Terjadi kesalahan jaringan. Backend tidak merespons.', type: 'error' });
            setIsLoading(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content neu-outset" style={{ maxWidth: '400px' }}>
                <div className="modal-header">
                    <h3 className="modal-title" style={{ color: '#10b981' }}>UPDATE WIFI NETWORK</h3>
                </div>
                
                <div style={{ marginBottom: '20px', fontSize: '0.9rem', color: '#6b7280' }}>
                    Mengubah jaringan untuk perangkat:<br/>
                    <strong style={{ color: '#1f2937', fontSize: '1.1rem' }}>{targetGateway.name}</strong><br/>
                    MAC: {targetGateway.mac_address}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>SSID WiFi Baru</label>
                        <input 
                            className="neu-inset-input"
                            type="text" 
                            placeholder="Masukkan nama WiFi"
                            value={ssid} 
                            onChange={(e) => setSsid(e.target.value)} 
                            required 
                            disabled={isLoading}
                        />
                    </div>

                    <div className="form-group">
                        <label>Password WiFi Baru</label>
                        <input 
                            className="neu-inset-input"
                            type="text" 
                            placeholder="Masukkan password WiFi"
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            required 
                            disabled={isLoading}
                        />
                    </div>

                    {status.message && (
                        <div style={{ 
                            marginTop: '15px', 
                            fontSize: '0.9rem', 
                            fontWeight: 'bold', 
                            color: status.type === 'error' ? '#ef4444' : (status.type === 'success' ? '#10b981' : '#3b82f6') 
                        }}>
                            {status.message}
                        </div>
                    )}

                    <div className="modal-actions" style={{ marginTop: '25px' }}>
                        <button type="button" className="btn-neu-action btn-red" onClick={onClose} disabled={isLoading}>
                            CANCEL
                        </button>
                        <button type="submit" className="btn-neu-action" style={{ backgroundColor: '#10b981', color: 'white' }} disabled={isLoading}>
                            {isLoading ? 'SENDING...' : 'SEND TO GATEWAY'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default GatewayWiFiModal;