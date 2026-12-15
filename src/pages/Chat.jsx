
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

    // --------------------------------------------------
    // LOAD USERS
    // --------------------------------------------------

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const response = await api.get('/api/v1/users');

                const allUsers = response.data.persons || [];

                setUsers(
                    allUsers.filter(
                        (item) => String(item.id) !== String(user?.id)
                    )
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


    // --------------------------------------------------
    // SOCKET CONNECTION
    // --------------------------------------------------

    useEffect(() => {
        const token = getAccessToken();

        if (!token || !user?.id) return;

        const socket = io(
            import.meta.env.VITE_SOCKET_URL || '/',
            {
                auth: { token }
            }
        );

        socketRef.current = socket;

        // Connection established
        socket.on('connect', () => {
            setConnected(true);
            setError('');

            setOnlineUsers((current) =>
                current.some((id) => String(id) === String(user.id))
                    ? current
                    : [...current, user.id]
            );

            console.log('Connected to chat server:', socket.id);
        });

        // Connection disconnected
        socket.on('disconnect', () => {
            setConnected(false);
        });

        // Connection error
        socket.on('connect_error', (err) => {
            console.error('Socket connection error:', err.message);

            setError('Unable to connect to chat server');
        });


        // --------------------------------------------------
        // USER ONLINE
        // --------------------------------------------------

        socket.on('user:online', ({ userId }) => {
            setOnlineUsers((current) =>
                current.some((id) => String(id) === String(userId))
                    ? current
                    : [...current, userId]
            );
        });


        // --------------------------------------------------
        // USER OFFLINE
        // --------------------------------------------------

        socket.on('user:offline', ({ userId }) => {
            setOnlineUsers((current) =>
                current.filter(
                    (id) => String(id) !== String(userId)
                )
            );
        });


        // --------------------------------------------------
        // RECEIVE PRIVATE MESSAGE
        // --------------------------------------------------

        socket.on('private:message', (data, acknowledge) => {

            console.log('Private message received:', data);

            if (!data?.messageId || typeof data.message !== 'string') {
                console.error('Invalid incoming message');

                acknowledge?.({ delivered: false });

                return;
            }

            // Add message to frontend memory.
            // Do not save it as permanent chat history.

            setMessages((current) => {

                // Prevent duplicate messages
                const alreadyExists = current.some(
                    (item) =>
                        item.messageId &&
                        String(item.messageId) === String(data.messageId)
                );

                if (alreadyExists) {
                    return current;
                }

                return [
                    ...current,
                    {
                        messageId: data.messageId,
                        senderId: data.senderId,
                        message: data.message,
                        incoming: true,
                        status: 'delivered',
                        createdAt: data.createdAt
                    }
                ];

            });

            // IMPORTANT:
            // Tell the backend that the frontend received the message.
            // Backend will delete the temporary PostgreSQL record
            // only after receiving this acknowledgement.

            acknowledge?.({ delivered: true });

            console.log(
                `Message ${data.messageId} acknowledged`
            );

        });


        // --------------------------------------------------
        // CLEANUP
        // --------------------------------------------------

        return () => {

            socket.removeAllListeners();

            socket.disconnect();

            socketRef.current = null;

        };

    }, [user?.id]);


    // --------------------------------------------------
    // SEND PRIVATE MESSAGE
    // --------------------------------------------------

    const handleSend = (e) => {

        e.preventDefault();

        if (!receiverId || !message.trim()) return;

        if (!socketRef.current?.connected) {

            setError('Chat server is not connected');

            return;
        }

        const text = message.trim();

        const selectedReceiverId = Number(receiverId);

        // Temporary frontend identifier
        const clientId = `${Date.now()}-${Math.random()}`;

        // Display outgoing message immediately
        setMessages((current) => [
            ...current,
            {
                clientId,
                senderId: user.id,
                receiverId: selectedReceiverId,
                message: text,
                incoming: false,
                status: 'sending'
            }
        ]);

        setMessage('');
        setError('');

        // Send message and wait for backend acknowledgement
        socketRef.current
            .timeout(15000)
            .emit(
                'private:message',
                {
                    receiverId: selectedReceiverId,
                    message: text
                },
                (err, response) => {

                    if (err) {

                        console.error(
                            'Message acknowledgement timeout'
                        );

                        setMessages((current) =>
                            current.map((item) =>
                                item.clientId === clientId
                                    ? {
                                        ...item,
                                        status: 'confirmation unavailable'
                                    }
                                    : item
                            )
                        );

                        setError(
                            'Message confirmation timed out. Check the receiver before retrying.'
                        );

                        return;
                    }

                    console.log(
                        'Backend message response:',
                        response
                    );

                    if (!response?.success) {

                        setMessages((current) =>
                            current.map((item) =>
                                item.clientId === clientId
                                    ? {
                                        ...item,
                                        status: 'failed'
                                    }
                                    : item
                            )
                        );

                        setError(
                            response?.message || 'Message delivery failed'
                        );

                        return;
                    }

                    // Update message status
                    setMessages((current) =>
                        current.map((item) =>
                            item.clientId === clientId
                                ? {
                                    ...item,
                                    messageId: response.messageId,
                                    status: response.status
                                }
                                : item
                        )
                    );

                    if (response.status === 'queued') {

                        console.log(
                            'Message queued for offline delivery'
                        );

                    } else {

                        console.log(
                            'Message delivered successfully'
                        );

                    }

                }
            );

    };


    // --------------------------------------------------
    // SELECT RECIPIENT
    // --------------------------------------------------

    const handleSelectRecipient = (id) => {

        setReceiverId(String(id));

        // Do not clear messages here.
        // Messages received while another conversation was selected
        // must remain available in frontend memory.

    };


    // --------------------------------------------------
    // SELECTED USER
    // --------------------------------------------------

    const selectedUser = users.find(
        (item) => String(item.id) === receiverId
    );


    // --------------------------------------------------
    // FILTER VISIBLE MESSAGES
    // --------------------------------------------------

    const visibleMessages = messages.filter((item) =>
        item.incoming
            ? String(item.senderId) === receiverId
            : String(item.receiverId) === receiverId
    );


    // --------------------------------------------------
    // AUTO SCROLL
    // --------------------------------------------------

    useEffect(() => {

        messagesEndRef.current?.scrollIntoView({
            behavior: 'smooth'
        });

    }, [visibleMessages.length, receiverId]);


    // --------------------------------------------------
    // CHAT UI
    // --------------------------------------------------

    return (

        <div>

            <div className="page-header">

                <div>
                    <h1 className="page-title">Chat Box</h1>

                    <p className="page-subtitle">
                        Real-time direct messaging with offline message delivery.
                    </p>
                </div>

                <div className="toolbar-group">

                    <span className={`badge ${connected ? 'badge-success' : 'badge-danger'}`}>

                        <span
                            className={`status-dot ${
                                connected
                                    ? 'status-dot-online'
                                    : 'status-dot-offline'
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
                <div className="error-message" role="alert">
                    {error}
                </div>
            )}


            <div className="chat-layout">

                {/* USER SIDEBAR */}

                <aside className="chat-sidebar">

                    <div className="chat-sidebar-header">

                        <label
                            className="form-label"
                            htmlFor="chat-recipient-select"
                        >
                            Select recipient
                        </label>

                        <select
                            id="chat-recipient-select"
                            className="select"
                            value={receiverId}
                            onChange={(e) =>
                                handleSelectRecipient(e.target.value)
                            }
                        >

                            <option value="">Choose a user</option>

                            {users.map((item) => (

                                <option key={item.id} value={item.id}>

                                    {item.email} - {
                                        onlineUsers.some(
                                            (id) => String(id) === String(item.id)
                                        )
                                            ? 'Online'
                                            : 'Offline'
                                    }

                                </option>

                            ))}

                        </select>

                    </div>


                    <div
                        className="chat-user-list"
                        role="list"
                        aria-label="Contacts"
                    >

                        {users.length === 0 ? (

                            <div
                                className="empty-state"
                                style={{ padding: '24px 12px' }}
                            >
                                <p>No other users available.</p>
                            </div>

                        ) : (

                            users.map((item) => {

                                const isOnline = onlineUsers.some(
                                    (id) => String(id) === String(item.id)
                                );

                                const isActive =
                                    String(item.id) === receiverId;

                                return (

                                    <button
                                        key={item.id}
                                        type="button"
                                        className={`chat-user-item ${
                                            isActive ? 'active' : ''
                                        }`}
                                        onClick={() =>
                                            handleSelectRecipient(item.id)
                                        }
                                    >

                                        <div className="avatar avatar-sm">
                                            {getInitials(item.email)}
                                        </div>

                                        <div className="chat-user-meta">

                                            <div className="chat-user-name">
                                                {item.email}
                                            </div>

                                            <div className="chat-user-status">

                                                <span
                                                    className={`status-dot ${
                                                        isOnline
                                                            ? 'status-dot-online'
                                                            : 'status-dot-offline'
                                                    }`}
                                                />

                                                <span>
                                                    {isOnline ? 'Online' : 'Offline'}
                                                </span>

                                            </div>

                                        </div>

                                    </button>

                                );

                            })

                        )}

                    </div>

                </aside>


                {/* CHAT WINDOW */}

                <section className="chat-main">

                    {!selectedUser ? (

                        <div className="chat-empty">

                            <div className="feature-card-icon">
                                <MessageIcon size={22} />
                            </div>

                            <h3>Select a conversation</h3>

                            <p>
                                Choose a user from the list to start chatting.
                            </p>

                        </div>

                    ) : (

                        <>

                            {/* CHAT HEADER */}

                            <div className="chat-header">

                                <div
                                    className="dashboard-hero-user"
                                    style={{ gap: '12px' }}
                                >

                                    <div className="avatar avatar-sm">
                                        {getInitials(selectedUser.email)}
                                    </div>

                                    <div>

                                        <h2 style={{ fontSize: '1rem' }}>
                                            Chat with {selectedUser.email}
                                        </h2>

                                        <div className="chat-user-status">

                                            <span
                                                className={`status-dot ${
                                                    onlineUsers.some(
                                                        (id) =>
                                                            String(id) ===
                                                            String(selectedUser.id)
                                                    )
                                                        ? 'status-dot-online'
                                                        : 'status-dot-offline'
                                                }`}
                                            />

                                            <span>
                                                Status:{' '}
                                                {onlineUsers.some(
                                                    (id) =>
                                                        String(id) ===
                                                        String(selectedUser.id)
                                                )
                                                    ? 'Online'
                                                    : 'Offline'}
                                            </span>

                                        </div>

                                    </div>

                                </div>

                            </div>


                            {/* MESSAGES */}

                            <div className="chat-messages">

                                {visibleMessages.length === 0 && (

                                    <div
                                        className="chat-empty"
                                        style={{ padding: '24px' }}
                                    >
                                        <p>
                                            No messages yet. Start the conversation!
                                        </p>
                                    </div>

                                )}


                                {visibleMessages.map((item, index) => (

                                    <div
                                        key={
                                            item.messageId ||
                                            item.clientId ||
                                            index
                                        }
                                        className={`chat-bubble-row ${
                                            item.incoming
                                                ? 'incoming'
                                                : 'outgoing'
                                        }`}
                                    >

                                        <span className="chat-bubble-sender">

                                            {item.incoming
                                                ? 'Received'
                                                : 'You'}

                                            {!item.incoming && item.status && (
                                                <> · {item.status}</>
                                            )}

                                        </span>

                                        <div className="chat-bubble">
                                            {item.message}
                                        </div>

                                    </div>

                                ))}

                                <div ref={messagesEndRef} />

                            </div>


                            {/* MESSAGE INPUT */}

                            <form
                                className="chat-composer"
                                onSubmit={handleSend}
                            >

                                <input
                                    className="input"
                                    value={message}
                                    onChange={(e) =>
                                        setMessage(e.target.value)
                                    }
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
