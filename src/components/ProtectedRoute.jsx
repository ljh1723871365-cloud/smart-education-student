import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

function ProtectedRoute() {
    // 检查 localStorage 中是否存在 token
    const token = localStorage.getItem('token');

    // 如果 token 存在，则渲染子路由（通过 <Outlet />）
    // 如果 token 不存在，则重定向到登录页面
    return token ? <Outlet /> : <Navigate to="/login" replace />;
}

export default ProtectedRoute;