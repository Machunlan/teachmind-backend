// server.js - TeachMind 后端服务
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// 智谱 API 配置
const ZHIPU_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const API_KEY = process.env.ZHIPU_API_KEY;

// ========== 健康检查 ==========
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'TeachMind 后端服务运行中' });
});

// ========== 备课接口 ==========
app.post('/api/prepare', async (req, res) => {
    try {
        const { userMessage } = req.body;
        
        if (!API_KEY) {
            return res.status(500).json({ 
                success: false, 
                error: 'API Key 未配置，请检查 .env 文件' 
            });
        }

        const systemPrompt = `你是一位资深高校英语教学专家，擅长教学设计。
你的任务是帮助教师进行备课，提供专业、实用的教学建议。
请基于以下信息回应教师的需求：
- 课程：大学英语写作
- 班级：53人，大一
- 当前问题：学生论据展开能力较弱（平均分68分）

请用专业但亲切的语气回应，给出具体可操作的建议。`;

        const response = await axios.post(
            ZHIPU_API_URL,
            {
                model: 'glm-4-flash',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userMessage }
                ],
                temperature: 0.7,
                max_tokens: 2000
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_KEY}`
                }
            }
        );

        res.json({
            success: true,
            content: response.data.choices[0].message.content
        });

    } catch (error) {
        console.error('备课API调用失败:', error.response?.data || error.message);
        res.status(500).json({
            success: false,
            error: error.response?.data?.error?.message || '服务器错误，请检查API Key是否正确'
        });
    }
});

// ========== 教学反思接口 ==========
app.post('/api/reflect', async (req, res) => {
    try {
        const { userMessage, step } = req.body;
        
        if (!API_KEY) {
            return res.status(500).json({ 
                success: false, 
                error: 'API Key 未配置' 
            });
        }

        const stepPrompts = {
            'what': '请引导教师描述这节课实际发生了什么，与预期有何不同。使用温和、鼓励的语气。',
            'sowhat': '请基于教师的描述，引导其分析现象背后的原因和教学意义。',
            'nowhat': '请基于前面的反思，帮助教师制定具体的改进行动计划。'
        };

        const messages = [
            { 
                role: 'system', 
                content: `你是一位教学反思引导专家，使用"What → So What → Now What"三步框架协助教师深度反思。
当前步骤：${step || 'what'}。${stepPrompts[step || 'what']}
请保持专业、共情的语气。`
            },
            { role: 'user', content: userMessage }
        ];

        const response = await axios.post(
            ZHIPU_API_URL,
            {
                model: 'glm-4-flash',
                messages: messages,
                temperature: 0.8,
                max_tokens: 1500
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_KEY}`
                }
            }
        );

        res.json({
            success: true,
            content: response.data.choices[0].message.content
        });

    } catch (error) {
        console.error('反思API调用失败:', error.response?.data || error.message);
        res.status(500).json({
            success: false,
            error: error.response?.data?.error?.message || '服务器错误'
        });
    }
});

// ========== 启动服务器 ==========
app.listen(PORT, () => {
    console.log('');
    console.log('🚀 TeachMind 后端服务已启动！');
    console.log(`📡 地址: http://localhost:${PORT}`);
    console.log('');
    console.log('✅ 可用的接口:');
    console.log('   POST /api/prepare  - 智能备课');
    console.log('   POST /api/reflect  - 教学反思');
    console.log('   GET  /api/health   - 健康检查');
    console.log('');
    console.log('💡 按 Ctrl+C 可以停止服务');
    console.log('');
});