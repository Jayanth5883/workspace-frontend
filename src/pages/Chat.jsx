import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import api from '../api/client';
import { getAccessToken } from '../api/authToken';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../components/AppLayout';
import { MessageIcon, SendIcon } from '../components/Icons';

function Chat() {
    const { user } = useAuth();

    const socketRef = useRef(null);
    const messagesEndRef = useRef(null);

    const [users, setUsers] = useState([]);
    const [receiverId, setReceiverId] = useState('');
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState([]);
    const [error, setError] = useState('');
    const [connected, setConnected] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState([]);

    // Load users
    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const response = await api.get('/api/v1/users');
                const allUsers = response.data.persons || [];

                setUsers(
                    allUsers.filter((item) => item.id !== user?.id)
                );
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to load users'
                );
            }
        };

        if (user?.id) {
            fetchUsers();
        }
    }, [user?.id]);

    // Connect to Socket.IO
    useEffect(() => {
        const token = getAccessToken();

        if (!token || !user?.id) return;

        const socket = io(
            import.meta.env.VITE_SOCKET_URL || '/',
            {
                auth: { token },
            }
        );

        socketRef.current = socket;

        socket.on('connect', () => {
            setConnected(true);
            setError('');

            setOnlineUsers((current) =>
                current.includes(user.id)
                    ? current
                    : [...current, user.id]
            );
        });

        socket.on('disconnect', () => {
            setConnected(false);
        });

        socket.on('connect_error', () => {
            setError('Unable to connect to chat server');
        });

        // Backend sends { userId }, not a plain ID.
        socket.on('user:online', ({ userId }) => {
            setOnlineUsers((current) =>
                current.includes(userId)
                    ? current
                    : [...current, userId]
            );
        });

        socket.on('user:offline', ({ userId }) => {
            setOnlineUsers((current) =>
                current.filter((id) => id !== userId)
            );
        });

        socket.on('private:message', (data) => {
            setMessages((current) => [
                ...current,
                {
                    senderId: data.senderId,
                    message: data.message,
                    incoming: true,
                },
            ]);
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [user?.id]);

    // Send private message
    const handleSend = (e) => {
        e.preventDefault();

        if (!receiverId || !message.trim()) return;

        if (!socketRef.current?.connected) {
            setError('Chat server is not connected');
            return;
        }

        const text = message.trim();

        socketRef.current.emit('private:message', {
            receiverId: Number(receiverId),
            message: text,
        });

        setMessages((current) => [
            ...current,
            {
                senderId: user.id,
                receiverId: Number(receiverId),
                message: text,
                incoming: false,
            },
        ]);

        setMessage('');
        setError('');
    };

    const selectedUser = users.find(
        (item) => String(item.id) === receiverId
    );

    const visibleMessages = messages.filter((item) =>
        item.incoming
            ? String(item.senderId) === receiverId
            : String(item.receiverId) === receiverId
    );

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [visibleMessages.length, receiverId]);

    const handleSelectRecipient = (id) => {
        setReceiverId(String(id));
        setMessages([]);
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Private Chat</h1>
                    <p className="page-subtitle">
                        Real-time direct messaging with live presence indicators.
                    </p>
                </div>

                <div className="toolbar-group">
                    <span className={`badge ${connected ? 'badge-success' : 'badge-danger'}`}>
                        <span
                            className={`status-dot ${connected ? 'status-dot-online' : 'status-dot-offline'
                                }`}
                        />
                        Connection: {connected ? 'Connected' : 'Disconnected'}
                    </span>
                    <Link to="/dashboard" className="btn btn-secondary">
                        Back to Dashboard
                    </Link>
                </div>
            </div>

            {error && (
                <div className="error-message" role="alert">{error}</div>
            )}

            <div className="chat-layout">
                <aside className="chat-sidebar">
                    <div className="chat-sidebar-header">
                        <label className="form-label" htmlFor="chat-recipient-select">
                            Select recipient
                        </label>
                        <select
                            id="chat-recipient-select"
                            className="select"
                            value={receiverId}
                            onChange={(e) => {
                                setReceiverId(e.target.value);
                                setMessages([]);
                            }}
                        >
                            <option value="">Choose a user</option>
                            {users.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.email} - {
                                        onlineUsers.includes(item.id) ? 'Online' : 'Offline'
                                    }
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="chat-user-list" role="list" aria-label="Contacts">
                        {users.length === 0 ? (
                            <div className="empty-state" style={{ padding: '24px 12px' }}>
                                <p>No other users available.</p>
                            </div>
                        ) : (
                            users.map((item) => {
                                const isOnline = onlineUsers.includes(item.id);
                                const isActive = String(item.id) === receiverId;

                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className={`chat-user-item ${isActive ? 'active' : ''}`}
                                        onClick={() => handleSelectRecipient(item.id)}
                                    >
                                        <div className="avatar avatar-sm">
                                            {getInitials(item.email)}
                                        </div>
                                        <div className="chat-user-meta">
                                            <div className="chat-user-name">{item.email}</div>
                                            <div className="chat-user-status">
                                                <span
                                                    className={`status-dot ${isOnline ? 'status-dot-online' : 'status-dot-offline'
                                                        }`}
                                                />
                                                <span>{isOnline ? 'Online' : 'Offline'}</span>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </aside>

                <section className="chat-main">
                    {!selectedUser ? (
                        <div className="chat-empty">
                            <div className="feature-card-icon">
                                <MessageIcon size={22} />
                            </div>
                            <h3>Select a conversation</h3>
                            <p>Choose a user from the list to start chatting in real time.</p>
                        </div>
                    ) : (
                        <>
                            <div className="chat-header">
                                <div className="dashboard-hero-user" style={{ gap: '12px' }}>
                                    <div className="avatar avatar-sm">
                                        {getInitials(selectedUser.email)}
                                    </div>
                                    <div>
                                        <h2 style={{ fontSize: '1rem' }}>
                                            Chat with {selectedUser.email}
                                        </h2>
                                        <div className="chat-user-status">
                                            <span
                                                className={`status-dot ${onlineUsers.includes(selectedUser.id)
                                                        ? 'status-dot-online'
                                                        : 'status-dot-offline'
                                                    }`}
                                            />
                                            <span>
                                                Status:{' '}
                                                {onlineUsers.includes(selectedUser.id)
                                                    ? 'Online'
                                                    : 'Offline'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="chat-messages">
                                {visibleMessages.length === 0 && (
                                    <div className="chat-empty" style={{ padding: '24px' }}>
                                        <p>No messages yet. Start the conversation!</p>
                                    </div>
                                )}

                                {visibleMessages.map((item, index) => (
                                    <div
                                        key={index}
                                        className={`chat-bubble-row ${item.incoming ? 'incoming' : 'outgoing'
                                            }`}
                                    >
                                        <span className="chat-bubble-sender">
                                            {item.incoming ? 'Received' : 'You'}
                                        </span>
                                        <div className="chat-bubble">{item.message}</div>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>

                            <form className="chat-composer" onSubmit={handleSend}>
                                <input
                                    className="input"
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Type your message..."
                                    required
                                />

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={!connected}
                                >
                                    <SendIcon size={15} />
                                    <span>Send</span>
                                </button>
                            </form>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}

export default Chat;
