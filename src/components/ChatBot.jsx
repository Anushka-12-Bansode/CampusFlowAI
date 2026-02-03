import React, { useState, useEffect, useRef } from 'react';
import './ChatBot.css';

const ChatBot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { text: "Hello! Ask me about the library forecast for any day of the week.", sender: 'bot' }
    ]);
    const [inputText, setInputText] = useState("");
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    const toggleChat = () => {
        setIsOpen(!isOpen);
        if (!isOpen) {
            // Reset logic if needed
        }
    };

    const handleSend = async () => {
        if (!inputText.trim()) return;

        // Add user message
        setMessages(prev => [...prev, { text: inputText, sender: 'user' }]);
        const userInput = inputText;
        setInputText("");

        // Mock response for now (Backend integration later)
        setTimeout(() => {
            // Simple client-side logic as placeholder
            const daysMap = { "monday": "Mon", "tuesday": "Tue", "wednesday": "Wed", "thursday": "Thu", "friday": "Fri", "saturday": "Sat", "sunday": "Sun" };
            let foundDay = Object.keys(daysMap).find(day => userInput.toLowerCase().includes(day));

            let responseText = "I can tell you the forecast for any day! Try asking about Friday.";
            if (foundDay) {
                responseText = `I'm checking the forecast for ${foundDay}... (Backend not connected yet)`;
            }

            setMessages(prev => [...prev, { text: responseText, sender: 'bot' }]);
        }, 500);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') handleSend();
    };

    return (
        <>
            <div
                id="chat-logo"
                onClick={toggleChat}
                title="Ask the Assistant"
                className={isOpen ? 'hidden-logo' : ''}
            >
                <span>💬</span>
            </div>

            <div id="chat-container" className={!isOpen ? 'hidden' : ''}>
                <div className="chat-header">
                    <div className="header-info">
                        <span className="online-dot"></span>
                        <span>Campus Assistant</span>
                    </div>
                    <button className="close-btn" onClick={toggleChat}>×</button>
                </div>

                <div id="chat-window">
                    {messages.map((msg, index) => (
                        <div key={index} className={`chat-msg ${msg.sender}-msg`}>
                            <strong>{msg.sender === 'bot' ? 'Bot' : 'You'}:</strong> {msg.text}
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>

                <div className="chat-input-area">
                    <input
                        type="text"
                        placeholder="e.g., How is Wednesday?"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyPress={handleKeyPress}
                    />
                    <button onClick={handleSend}>Send</button>
                </div>
            </div>
        </>
    );
};

export default ChatBot;
