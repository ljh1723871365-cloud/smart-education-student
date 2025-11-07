import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom'; // 1. 导入 useNavigate 用于页面跳转
import axios from 'axios'; // 2. 导入 axios
import './AuthForm.css';

function RegisterPage() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate(); // 3. 初始化 navigate

    // 4. 将 handleSubmit 修改为异步函数
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            // 5. 调用后端的注册API
            await axios.post('http://localhost:8080/api/auth/register', {
                username: username,
                password: password
            });

            // 6. 注册成功后的操作
            setSuccess('注册成功！正在跳转到登录页面...');

            // 延迟2秒后跳转到登录页，给用户看成功提示
            setTimeout(() => {
                navigate('/login');
            }, 2000);

        } catch (err) {
            // 7. 处理后端返回的错误
            if (err.response && err.response.data) {
                setError(err.response.data); // 显示后端返回的具体错误信息，例如 "Username is already taken!"
            } else {
                setError('注册失败，请检查网络或联系管理员。');
            }
            console.error(err);
        }
    };

    return (
        <div className="auth-container">
            <form className="auth-form" onSubmit={handleSubmit}>
                <h2>学生注册</h2>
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
                {success && <p className="success-message">{success}</p>}
                <button type="submit" className="submit-btn">注册</button>
                <p className="switch-form-text">
                    已有账户？ <Link to="/login">返回登录</Link>
                </p>
            </form>
        </div>
    );
}

export default RegisterPage;