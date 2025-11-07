import axios from 'axios';

// 创建一个 Axios 的实例
const apiClient = axios.create({
    baseURL: 'http://localhost:8080', // 您的后端API基础地址
});

// 添加一个请求拦截器
apiClient.interceptors.request.use(
    (config) => {
        // 在发送请求之前，从 localStorage 获取 token
        const token = localStorage.getItem('token');
        if (token) {
            // 如果 token 存在，则将其添加到 Authorization 请求头中
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        // 对请求错误做些什么
        return Promise.reject(error);
    }
);

export default apiClient;