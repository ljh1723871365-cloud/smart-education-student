import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AuthForm.css';

function LoginPage() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
        const response = await axios.post('http://localhost:8080/api/auth/login', {
            username: username,
            password: password
        });

        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify({
            id: response.data.id,
            username: response.data.username,
            role: response.data.role
        }));

        // alert('登录成功！'); // 我们可以移除alert，直接跳转

        // --- ↓↓↓ 添加或确保是这行代码 ↓↓↓ ---
        navigate('/'); // 登录成功后跳转到主页

    } catch (err) {
        // ... (错误处理保持不变) ...
    }
};

    return (
        <div className="auth-container">
            <form className="auth-form" onSubmit={handleSubmit}>
                <h2>学生登录</h2>
                <div className="form-group">
                    <label>用户名</label>
                    <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />
                </div>
                <div className="form-group">
                    <label>密码</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>
                {error && <p className="error-message">{error}</p>}
                <button type="submit" className="submit-btn">登录</button>
                <p className="switch-form-text">
                    还没有账户？ <Link to="/register">立即注册</Link>
                </p>
            </form>
        </div>
    );
}

export default LoginPage;