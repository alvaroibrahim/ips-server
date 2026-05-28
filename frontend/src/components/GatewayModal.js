import React, { useState, useEffect } from 'react';

const GatewayModal = ({ isOpen, onClose, onSave, editData }) => {
    const [availableRooms, setAvailableRooms] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        mac_address: '',
        model: 'ESP32-WROOM',
        room_id: ''
    });

    useEffect(() => {
        if (isOpen) {
            fetchRooms();
            if (editData) {
                setFormData({
                    name: editData.name || '',
                    mac_address: editData.mac_address || '',
                    model: editData.model || 'ESP32-WROOM',
                    room_id: editData.room_id ? editData.room_id.toString() : ''
                });
            } else {
                setFormData({
                    name: '',
                    mac_address: '',
                    model: 'ESP32-WROOM',
                    room_id: ''
                });
            }
        }
    }, [isOpen, editData]);

    const fetchRooms = async () => {
        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL}/api/gateways/available-rooms`);
            const result = await response.json();
            
            if (result.success) {
                let rooms = result.data;
                if (editData && !rooms.find(r => r.id === editData.room_id)) {
                    rooms.push({ 
                        id: editData.room_id, 
                        name: editData.room_name || `Current Room (${editData.room_id})` 
                    });
                }
                setAvailableRooms(rooms);
            }
        } catch (error) {
            console.error("Gagal mengambil daftar ruangan:", error);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!formData.name || !formData.mac_address) {
            alert("Harap isi Nama Gateway dan MAC Address!");
            return;
        }

        const dataToSave = {
            ...formData,
            room_id: formData.room_id ? parseInt(formData.room_id, 10) : null
        };

        onSave(dataToSave);
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content neu-outset">
                <div className="modal-header">
                    <h3 className="modal-title">{editData ? 'EDIT GATEWAY' : 'ADD NEW GATEWAY'}</h3>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Gateway Name</label>
                        <input 
                            className="neu-inset-input"
                            type="text" 
                            placeholder="e.g. Gateway-Room-1"
                            value={formData.name} 
                            onChange={(e) => setFormData({...formData, name: e.target.value})} 
                            required 
                        />
                    </div>

                    <div className="form-group">
                        <label>MAC Address</label>
                        <input 
                            className="neu-inset-input"
                            type="text" 
                            placeholder="AA:BB:CC:DD:EE:FF"
                            value={formData.mac_address} 
                            onChange={(e) => setFormData({...formData, mac_address: e.target.value})} 
                            required 
                        />
                    </div>

                    <div className="form-group">
                        <label>Model Device</label>
                        <select 
                            className="neu-inset-input forced-select"
                            value={formData.model} 
                            onChange={(e) => setFormData({...formData, model: e.target.value})}
                        >
                            <option value="ESP32-WROOM">ESP32-WROOM</option>
                            <option value="ESP32-S3">ESP32-S3</option>
                            <option value="Raspberry-Pi">Raspberry Pi</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Assign to Room</label>
                        <select 
                            className="neu-inset-input forced-select"
                            value={formData.room_id} 
                            onChange={(e) => setFormData({...formData, room_id: e.target.value})} 
                        >
                            <option value="">-- Choose Available Room --</option>
                            {availableRooms.map(room => (
                                <option key={room.id} value={room.id}>
                                    {room.name} {room.floor ? `(Floor ${room.floor})` : ''}
                                </option>
                            ))}
                        </select>
                        {availableRooms.length === 0 && !editData && (
                            <small style={{ color: '#ef4444', marginTop: '8px', display: 'block', fontWeight: 'bold' }}>
                                Tidak ada ruangan tersedia. Buat ruangan baru di Room Management.
                            </small>
                        )}
                    </div>

                    <div className="modal-actions">
                        <button type="button" className="btn-neu-action btn-red" onClick={onClose}>
                            CANCEL
                        </button>
                        <button type="submit" className="btn-neu-action btn-blue">
                            {editData ? 'UPDATE DEVICE' : 'SAVE DEVICE'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default GatewayModal;