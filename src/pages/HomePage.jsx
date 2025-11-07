import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import apiClient from '../api/api'; // 依赖全局正确的 apiClient

// --- 1. (新增) CSS 样式 ---
// (我们将 HomePage.css 的内容合并到这里，以修复预览错误)
const GlobalStyles = () => (
  <style>{`
    /* --- 通用 --- */
    .homepage-container { max-width: 800px; margin: 0 auto; padding: 20px; font-family: sans-serif; }
    .homepage-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding-bottom: 10px; margin-bottom: 20px; }
    .logout-btn { padding: 8px 15px; border: none; background-color: #dc3545; color: white; border-radius: 4px; cursor: pointer; }
    .error-message { color: #dc3545; background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 10px; border-radius: 4px; text-align: center; }

    /* --- 1. (新增) 套题选择界面 --- */
    .practice-selection-view h2 {
        text-align: center;
    }
    .set-list {
        list-style: none;
        padding: 0;
    }
    .set-list-item {
        margin-bottom: 15px;
    }
    .set-button, .random-practice-btn {
        display: block;
        width: 100%;
        padding: 20px;
        font-size: 1.2em;
        text-align: left;
        border: 1px solid #007bff;
        background-color: #fff;
        color: #007bff;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s;
        box-sizing: border-box; /* 确保 padding 不会撑开 */
    }
    .set-button:hover {
        background-color: #007bff;
        color: white;
    }
    .random-practice-btn {
        border-color: #5a6268;
        color: #5a6268;
        margin-top: 30px;
    }
    .random-practice-btn:hover {
        background-color: #5a6268;
        color: white;
    }

    /* --- 2. 练习界面 --- */
    .practice-view-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
    }
    .practice-view-header h2 {
        margin: 0;
        font-size: 1.5em;
    }
    .back-to-sets-btn {
        padding: 8px 15px;
        font-size: 0.9em;
        border: none;
        background-color: #6c757d;
        color: white;
        border-radius: 4px;
        cursor: pointer;
    }

    /* 题目卡片 */
    .question-list { margin-top: 20px; }
    .question-card { background: #f9f9f9; border: 1px solid #ddd; border-radius: 8px; padding: 20px; margin-bottom: 20px; }
    .question-text { font-weight: bold; margin-top: 0; font-size: 1.1em; margin-bottom: 15px; white-space: pre-wrap; /* 保留题干换行 */ }

    /* 选项列表 (选择题) */
    .options-list { padding-left: 0; }
    .option-item { margin-bottom: 10px; display: flex; align-items: center; padding: 5px; border-radius: 4px; }
    .option-item input[type="radio"] { margin-right: 10px; cursor: pointer; }
    .option-item label { cursor: pointer; flex-grow: 1; }

    /* 听力播放器 */
    .audio-player-container { margin-bottom: 15px; }
    .audio-player-container audio { width: 100%; }

    /* 作文/翻译/填空 */
    .text-answer-area textarea {
        width: 100%;
        min-height: 150px;
        padding: 10px;
        border: 1px solid #ccc;
        border-radius: 4px;
        font-size: 1em;
        font-family: sans-serif;
        resize: vertical;
        box-sizing: border-box; 
    }
    .text-answer-area input[type="text"] {
        width: 100%;
        padding: 10px;
        border: 1px solid #ccc;
        border-radius: 4px;
        font-size: 1em;
        font-family: sans-serif;
        box-sizing: border-box; 
    }
    .text-answer-area textarea:disabled,
    .text-answer-area input:disabled {
        background-color: #f0f0f0; 
    }

    /* --- 3. 结果界面 --- */
    .results-summary {
        background-color: #e2e3e5;
        border: 1px solid #d6d8db;
        border-radius: 8px;
        padding: 15px;
        text-align: center;
        margin-bottom: 20px;
    }
    .results-summary h3 { margin: 0; color: #343a40; }

    /* 批改反馈 */
    .result-feedback {
        margin-top: 15px;
        padding: 10px;
        border-radius: 4px;
        font-weight: bold;
        text-align: center;
    }
    .result-feedback.correct {
        background-color: #d4edda; /* 绿色 */
        color: #155724;
    }
    .result-feedback.incorrect {
        background-color: #f8d7da; /* 红色 */
        color: #721c24;
    }
    .result-feedback.pending {
         background-color: #fff3cd; /* 黄色 */
        color: #856404;
    }

    /* 提交按钮 */
    .submit-answers-btn, .new-practice-btn {
        display: block;
        width: 200px;
        margin: 30px auto;
        padding: 12px 20px;
        font-size: 16px;
        font-weight: bold;
        color: white;
        background-color: #007bff;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        text-align: center;
    }
    .submit-answers-btn:hover, .new-practice-btn:hover { background-color: #0056b3; }
  `}</style>
);


/**
 * 辅助组件：渲染不同题型
 * (保持不变, 已支持所有题型)
 */
const QuestionInput = ({ question, answer, onChange, disabled, textOnlyOptions = false }) => {
    const API_BASE_URL = 'http://localhost:8080';
    const type = question.content.questionType || 'MULTIPLE_CHOICE';
    const resourceId = question.content.resourceId;

    switch (type) {
        case 'LISTENING': 
            if (!Array.isArray(question.content.options)) {
                 return <div className="error-message">错误：此听力题缺少选项。</div>;
            }
            // 听力题只显示选项，音频播放器在页面顶部统一显示
            return (
                <div className="options-list">
                    {question.content.options.map(opt => {
                        const isChecked = answer === String(opt.id);
                        return (
                            <div key={opt.id} className="option-item">
                                <input
                                    type="radio"
                                    id={`q${question.id}_opt${opt.id}`}
                                    name={`question_${question.id}`}
                                    value={opt.id}
                                    checked={isChecked}
                                    onChange={() => onChange(question.id, String(opt.id))}
                                    disabled={disabled}
                                />
                                <label htmlFor={`q${question.id}_opt${opt.id}`}>
                                    {opt.optionIdentifier}. {opt.optionText}
                                </label>
                            </div>
                        );
                    })}
                </div>
            );

        case 'MULTIPLE_CHOICE':
            if (!Array.isArray(question.content.options)) {
                 return <div className="error-message">错误：此选择题缺少选项。</div>;
            }
            
            // 如果是纯文本模式（阅读理解），只显示文本不显示单选按钮
            if (textOnlyOptions) {
                return (
                    <div className="options-list" style={{ lineHeight: '1.8' }}>
                        {question.content.options.map((opt, idx) => (
                            <div key={opt.id} style={{ marginBottom: '8px' }}>
                                {opt.optionIdentifier}. {opt.optionText}
                            </div>
                        ))}
                    </div>
                );
            }
            
            // 普通模式，显示单选按钮
            return (
                <div className="options-list">
                    {question.content.options.map(opt => {
                        const isChecked = answer === String(opt.id); 
                        return (
                            <div key={opt.id} className="option-item">
                                <input
                                    type="radio"
                                    id={`q${question.id}_opt${opt.id}`}
                                    name={`question_${question.id}`}
                                    value={opt.id}
                                    checked={isChecked}
                                    onChange={() => onChange(question.id, String(opt.id))}
                                    disabled={disabled}
                                />
                                <label htmlFor={`q${question.id}_opt${opt.id}`}>
                                    {opt.optionIdentifier}. {opt.optionText}
                                </label>
                            </div>
                        );
                    })}
                </div>
            );

        case 'WRITING':
        case 'TRANSLATION':
            return (
                <div className="text-answer-area">
                    <textarea
                        placeholder={type === 'WRITING' ? '请输入您的作文...' : '请输入您的翻译...'}
                        value={answer || ''} 
                        onChange={(e) => onChange(question.id, e.target.value)}
                        disabled={disabled}
                    />
                </div>
            );

        case 'FILL_IN_THE_BLANK':
            return (
                <div className="text-answer-area">
                     <input
                        type="text"
                        placeholder="请输入您的答案..."
                        value={answer || ''} 
                        onChange={(e) => onChange(question.id, e.target.value)}
                        disabled={disabled}
                    />
                </div>
            );

        default:
            return <div className="error-message">错误：暂不支持的题型 ({type})</div>;
    }
};


/**
 * (新增) 视图 1: 套题选择
 */
const PracticeSelectionView = ({ onStartSet }) => {
    const [sets, setSets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // 加载时获取所有套题
    useEffect(() => {
        const fetchSets = async () => {
            setLoading(true);
            try {
                // --- 调用新 API ---
                const response = await apiClient.get('/api/practice/sets');
                // 过滤掉重复的套题：删除 ID 1（保留 ID 6）
                const filteredSets = response.data.filter(set => set.id !== 1);
                setSets(filteredSets);
            } catch (err) {
                console.error("Failed to fetch sets", err);
                setError('获取套题列表失败，请刷新重试。');
            } finally {
                setLoading(false);
            }
        };
        fetchSets();
    }, []);

    if (loading) return <p>正在加载套题列表...</p>;
    if (error) return <p className="error-message">{error}</p>;

    return (
        <div className="practice-selection-view">
            <h2>选择练习模式</h2>
            <ul className="set-list">
                {sets.length === 0 && (
                    <p style={{textAlign: 'center'}}>暂无套题，请等待管理员上传。</p>
                )}
                {sets.map(set => (
                    <li key={set.id} className="set-list-item">
                        {/* 点击时，调用父组件的 onStartSet */}
                        <button className="set-button" onClick={() => onStartSet(set.id, set.title)}>
                            {set.title}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
};

/**
 * (新增) 视图 2: 练习界面
 */
const PracticeView = ({ practiceData, currentSetId, currentSetTitle, onBack }) => {
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [submissionResult, setSubmissionResult] = useState(null);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // 解析 Section A (完形填空)
    const parseSectionA = (text) => {
        const lines = text.split('\n').filter(line => line.trim());
        
        // 提取说明
        const directions = lines.slice(0, 2).join('\n');
        
        // 提取文章 (从第3行到括号前)
        const articleStart = 2;
        let articleEnd = articleStart;
        for (let i = articleStart; i < lines.length; i++) {
            if (lines[i].trim() === '(') break;
            articleEnd = i + 1;
        }
        const article = lines.slice(articleStart, articleEnd).join('\n');
        
        // 提取词库 (括号后到结束)
        const wordBankStart = lines.findIndex(line => line.trim() === '(') + 1;
        const wordBankEnd = lines.findIndex(line => line.trim() === ')');
        const wordBank = lines.slice(wordBankStart, wordBankEnd).filter(w => w.trim());
        
        return { directions, article, wordBank };
    };

    // 解析 Section B (段落匹配)
    const parseSectionB = (text) => {
        const lines = text.split('\n').filter(line => line.trim());
        
        // 提取说明 (Section B 和 Directions 两行)
        const directions = lines.slice(0, 2).join('\n');
        
        // 提取标题 (第3行，如 "Why it's wrong to...")
        const title = lines[2];
        
        // 文章段落从第4行开始，最后10行是陈述（36-45）
        // 所以文章段落是从第4行到倒数第11行
        const articleLines = lines.slice(3, -10);
        
        // 将文章分成段落（每个非空行就是一个段落）
        // 标记为 A, B, C, ... L (共12个段落)
        const paragraphs = [];
        const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
        
        articleLines.forEach((line, idx) => {
            if (line.trim() && idx < letters.length) {
                paragraphs.push({
                    letter: letters[idx],
                    text: line.trim()
                });
            }
        });
        
        // 提取陈述 (最后10行，对应36-45)
        const statements = lines.slice(-10).map(line => line.trim()).filter(s => s.length > 0);
        
        return { directions, title, paragraphs, statements };
    };

    // 当题目变化时 (切换了新套题)，重置答案
    useEffect(() => {
        setSelectedAnswers({});
        setSubmissionResult(null);
        setError('');
    }, [practiceData]);

    const handleAnswerChange = (questionId, value) => {
        if (submissionResult) return; 
        setSelectedAnswers(prevAnswers => ({
            ...prevAnswers,
            [questionId]: value 
        }));
    };

    // 提交答案
    const handleSubmitAnswers = async () => {
        // 只检查主要题目（不包括Section B的子陈述）
        const mainQuestionIds = practiceData.questions.map(q => q.id);
        const answeredMainQuestions = Object.keys(selectedAnswers).filter(key => {
            // 过滤出主题目ID（纯数字）
            return mainQuestionIds.includes(parseInt(key)) || !key.includes('_');
        });
        
        // 放宽检查：至少回答了50%的题目即可提交
        const minRequired = Math.ceil(practiceData.questions.length * 0.5);
        if (answeredMainQuestions.length < minRequired) {
            alert(`请至少完成 ${minRequired} 道题后再提交！（当前已作答：${answeredMainQuestions.length}）`);
            return;
        }
        
        setSubmitting(true);
        setError('');

        try {
            const submissionData = { 
                answers: selectedAnswers,
                questionSetId: currentSetId
            };
            
            console.log('提交数据:', submissionData);
            
            const response = await apiClient.post('/api/practice/submit', submissionData);
            setSubmissionResult(response.data);
            console.log('提交成功:', response.data);
        } catch (err) {
            console.error('提交失败:', err);
            console.error('错误详情:', {
                status: err.response?.status,
                statusText: err.response?.statusText,
                data: err.response?.data,
                message: err.message
            });
            
            // 如果是403错误，可能是token过期，提示重新登录
            if (err.response?.status === 403) {
                const errorMsg = err.response?.data?.error || '权限不足，请重新登录后重试。';
                setError(`提交失败: ${errorMsg}`);
                // 可选：自动跳转到登录页
                // setTimeout(() => {
                //     window.location.href = '/login';
                // }, 2000);
            } else {
                const errorMsg = err.response?.data?.message || err.message || '提交答案失败，请稍后重试。';
                setError(`提交失败: ${errorMsg}`);
            }
        } finally {
            setSubmitting(false);
        }
    };
    
    // --- ↓↓↓ (核心修改) 对题目进行分组，根据题目文本中的"Questions X to Y"标记 ---
    const questionGroups = useMemo(() => {
        if (!practiceData || !practiceData.questions) return [];
        
        const groups = [];
        let currentGroup = null; // 当前分组（听力或阅读）
        let lastGroupTitle = null;

        practiceData.questions.forEach(q => {
            // 检查是否包含"Questions X to Y"或"Questions X and Y"标记（听力题和阅读题都适用）
            const groupTitleMatch = q.content.questionText.match(/Questions?\s+\d+\s+(to|and)\s+\d+\s+are\s+based\s+on[^\.]*\./i);
            
            if (groupTitleMatch && (q.content.questionType === 'LISTENING' || q.content.questionType === 'MULTIPLE_CHOICE')) {
                // === 听力题或阅读题分组 ===
                const groupTitle = groupTitleMatch[0]; // 完整的标题
                
                // 提取题号范围
                const numberMatch = groupTitle.match(/Questions?\s+(\d+)\s+(to|and)\s+(\d+)/i);
                const startNum = numberMatch ? parseInt(numberMatch[1]) : null;
                const endNum = numberMatch ? parseInt(numberMatch[3]) : null;
                
                // 判断是否为阅读理解的文章段落（Passage One/Two，包含大段文字）
                const isPassage = q.content.questionText.startsWith('Passage ') && q.content.questionText.length > 500;
                
                // 如果是新的分组标题，或者没有当前分组
                if (!currentGroup || groupTitle !== lastGroupTitle) {
                    // 结束上一个分组，开始新分组
                    const groupType = q.content.questionType === 'LISTENING' ? 'LISTENING_GROUP' : 'READING_GROUP';
                    currentGroup = {
                        type: groupType,
                        questions: [],
                        passage: null, // 存储文章段落（如果有）
                        groupTitle: groupTitle,
                        startNumber: startNum,
                        currentIndex: 0
                    };
                    groups.push(currentGroup);
                    lastGroupTitle = groupTitle;
                }
                
                if (isPassage) {
                    // 这是文章段落，但可能在末尾包含第一个问题
                    let passageText = q.content.questionText
                        .replace(/^Passage (One|Two)\s*/i, '')
                        .replace(/Questions?\s+\d+\s+(to|and)\s+\d+\s+are\s+based\s+on[^\.]*\.\s*/i, '')
                        .trim();
                    
                    // 检查是否在文章末尾包含问题（以问号结尾的行）
                    const lines = passageText.split('\n');
                    let questionStartIndex = -1;
                    
                    // 从后往前找，找到第一个问题行
                    for (let i = lines.length - 1; i >= 0; i--) {
                        const line = lines[i].trim();
                        if (line.match(/^[A-Z].+\?$/)) {
                            // 找到问题，继续往前看是否还有选项
                            questionStartIndex = i;
                            // 检查前面是否有选项（A) B) C) D)）
                            for (let j = i - 1; j >= Math.max(0, i - 10); j--) {
                                if (lines[j].match(/^[A-D]\)/)) {
                                    questionStartIndex = j;
                                } else if (lines[j].trim().length > 50) {
                                    // 遇到长文本，说明是文章内容，停止
                                    break;
                                }
                            }
                            break;
                        }
                    }
                    
                    // 如果找到问题，分离文章和问题
                    if (questionStartIndex > 0 && q.content.options && q.content.options.length > 0) {
                        // 文章部分（问题之前）
                        const articlePart = lines.slice(0, questionStartIndex).join('\n').trim();
                        // 问题部分（问题及选项）
                        const questionPart = lines.slice(questionStartIndex).join('\n').trim();
                        
                        currentGroup.passage = {
                            text: articlePart,
                            title: q.content.questionText.match(/^Passage (One|Two)/i)?.[0] || ''
                        };
                        
                        // 提取纯问题文本（移除选项）
                        let cleanedQuestionText = questionPart;
                        const questionMatch = cleanedQuestionText.match(/^(.+\?)/);
                        if (questionMatch) {
                            cleanedQuestionText = questionMatch[1].trim();
                        }
                        cleanedQuestionText = cleanedQuestionText.replace(/^[A-D]\)\s*/, '').trim();
                        
                        // 将问题作为第一题添加
                        const displayNumber = currentGroup.startNumber + currentGroup.currentIndex;
                        currentGroup.currentIndex++;
                        
                        currentGroup.questions.push({
                            ...q,
                            cleanedQuestionText: cleanedQuestionText,
                            displayNumber: displayNumber
                        });
                    } else {
                        // 没有问题，纯文章
                        currentGroup.passage = {
                            text: passageText,
                            title: q.content.questionText.match(/^Passage (One|Two)/i)?.[0] || ''
                        };
                    }
                } else {
                    // 这是具体的题目
                    // 题目格式: "Passage One\nQuestions 46 to 50...\n...\nWhat did researchers find...?\nA) ...\nB) ..."
                    // 需要提取问题文本（移除选项）
                    let cleanedText = q.content.questionText;
                    
                    // 先移除 "Passage One/Two" 和 "Questions X to Y" 标记
                    cleanedText = cleanedText
                        .replace(/^Passage (One|Two)\s*/i, '')
                        .replace(/Questions?\s+\d+\s+(to|and)\s+\d+\s+are\s+based\s+on[^\.]*\.\s*/i, '')
                        .trim();
                    
                    // 如果以 "..." 开头，说明前面还有文章内容，提取 "..." 后面的文本
                    if (cleanedText.startsWith('...')) {
                        cleanedText = cleanedText.replace(/^\.{3,}\s*/, '').trim();
                    }
                    
                    // 如果文本很长（>300字符），说明还包含文章，尝试提取问题部分
                    if (cleanedText.length > 300) {
                        const questionMatch = cleanedText.match(/([A-Z][^?]+\?)\s*$/);
                        if (questionMatch) {
                            cleanedText = questionMatch[1];
                        } else {
                            const lines = cleanedText.split('\n').filter(l => l.trim());
                            cleanedText = lines[lines.length - 1] || cleanedText;
                        }
                    }
                    
                    // 移除选项部分 (A) ... B) ... C) ... D) ...)
                    // 问题通常以问号结束，选项在问号后面
                    const lines = cleanedText.split('\n');
                    const questionLine = lines.find(line => line.includes('?'));
                    if (questionLine) {
                        // 只保留问号前的部分（包括问号）
                        const questionMatch = questionLine.match(/^(.+\?)/);
                        if (questionMatch) {
                            cleanedText = questionMatch[1].trim();
                        }
                    } else {
                        // 如果没有问号，找到第一个 A) 或 B) 或 C) 或 D) 之前的文本
                        const textBeforeOptions = cleanedText.split(/\n[A-D]\)/)[0];
                        cleanedText = textBeforeOptions.trim();
                    }
                    
                    // 额外清理：如果问题本身以 A) B) C) D) 开头，移除这个前缀
                    // 例如："D) It has been popularised..." -> "It has been popularised..."
                    cleanedText = cleanedText.replace(/^[A-D]\)\s*/, '').trim();
                    
                    // 计算正确的显示题号
                    const displayNumber = currentGroup.startNumber + currentGroup.currentIndex;
                    currentGroup.currentIndex++;
                    
                    currentGroup.questions.push({
                        ...q,
                        cleanedQuestionText: cleanedText,
                        displayNumber: displayNumber
                    });
                }
            } else {
                // 其他题型自成一组
                currentGroup = null;
                lastGroupTitle = null;
                
                // 检查是否为 Section A (完形填空) 或 Section B (段落匹配)
                if (q.content.questionText.startsWith('Section A')) {
                    groups.push({
                        type: 'SECTION_A',
                        question: q
                    });
                } else if (q.content.questionText.startsWith('Section B')) {
                    groups.push({
                        type: 'SECTION_B',
                        question: q
                    });
                } else {
                    groups.push({
                        type: 'SINGLE',
                        question: q
                    });
                }
            }
        });

        return groups;

    }, [practiceData]);
    // --- ↑↑↑ (核心修改) 结束 ---

    return (
        <div className="practice-view">
            <div className="practice-view-header">
                <h2>{currentSetTitle || "随机练习"}</h2>
                <button onClick={onBack} className="back-to-sets-btn">返回列表</button>
            </div>

            {submissionResult && (
                <div className="results-summary">
                    <h3>本次得分: {submissionResult.score} / {submissionResult.totalQuestions} (仅计算选择题)</h3>
                </div>
            )}

            {/* 如果有音频文件，在顶部显示唯一的音频播放器 */}
            {practiceData && practiceData.resourceFile && (
                <div className="global-audio-player" style={{ 
                    padding: '20px', 
                    backgroundColor: '#f8f9fa', 
                    borderRadius: '8px', 
                    marginBottom: '20px',
                    textAlign: 'center'
                }}>
                    <h3 style={{ marginBottom: '15px', fontSize: '18px' }}>听力音频</h3>
                    <audio 
                        controls 
                        src={`http://localhost:8080/api/files/${practiceData.resourceFile.fileName}`}
                        style={{ width: '100%', maxWidth: '600px' }}
                    >
                        您的浏览器不支持播放音频。
                    </audio>
                </div>
            )}

            <div className="question-list">
                {/* --- ↓↓↓ (核心修改) 按分组渲染 --- */}
                {questionGroups.map((group, index) => {
                    // 1. 如果是听力题组
                    if (group.type === 'LISTENING_GROUP') {
                        // 使用提取出的分组标题
                        const title = group.groupTitle || `Questions ${group.questions[0].sequenceNumber} to ${group.questions[group.questions.length - 1].sequenceNumber}`;

                        return (
                            <div key={`group-${index}`} className="question-card">
                                <p className="question-text" style={{ fontWeight: 'bold', marginBottom: '15px' }}>
                                    {title}
                                </p>

                                {/* 渲染组内的所有听力题（音频播放器已移到页面顶部） */}
                                {group.questions.map(q => (
                                    <div key={q.id} className="listening-question-item" style={{ marginTop: '20px' }}>
                                        {/* 只显示题号，不显示题目文本 */}
                                        <p className="question-text" style={{ fontWeight: 'bold', marginBottom: '10px' }}>
                                            {q.displayNumber || q.sequenceNumber}.
                                        </p>
                                        {/* 直接渲染选项 */}
                                        <QuestionInput
                                            question={q}
                                            answer={selectedAnswers[q.id]}
                                            onChange={handleAnswerChange}
                                            disabled={!!submissionResult}
                                        />
                                        {/* 批改反馈 */}
                                        {submissionResult && (
                                            <div className={`result-feedback ${submissionResult.correctnessMap[q.id] ? 'correct' : 'incorrect'}`}>
                                                {submissionResult.correctnessMap[q.id] ? '回答正确' : '回答错误'}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        );
                    }

                    // 2. 如果是阅读理解题组
                    if (group.type === 'READING_GROUP') {
                        return (
                            <div key={`group-${index}`} className="question-card">
                                {/* 如果有文章段落，先显示 Passage 标题和文章 */}
                                {group.passage && (
                                    <>
                                        {/* Passage 标题 (Passage One/Two) */}
                                        {group.passage.title && (
                                            <h3 style={{ 
                                                fontWeight: 'bold', 
                                                marginBottom: '10px',
                                                fontSize: '18px',
                                                color: '#2c3e50'
                                            }}>
                                                {group.passage.title}
                                            </h3>
                                        )}
                                        
                                        {/* Questions X to Y 标题 */}
                                        <p className="question-text" style={{ 
                                            fontWeight: 'bold', 
                                            marginBottom: '15px',
                                            fontSize: '15px'
                                        }}>
                                            {group.groupTitle}
                                        </p>
                                        
                                        {/* 文章内容 */}
                                        <div className="passage-text" style={{ 
                                            backgroundColor: '#f8f9fa', 
                                            padding: '20px', 
                                            borderRadius: '5px', 
                                            marginBottom: '25px',
                                            lineHeight: '1.8',
                                            whiteSpace: 'pre-wrap',
                                            textAlign: 'justify'
                                        }}>
                                            {group.passage.text}
                                        </div>
                                    </>
                                )}

                                {/* 渲染组内的所有阅读题（题号在问题前面） */}
                                {group.questions.map(q => (
                                    <div key={q.id} className="reading-question-item" style={{ marginBottom: '20px' }}>
                                        <p className="question-text" style={{ marginBottom: '12px' }}>
                                            <span style={{ fontWeight: 'bold', fontSize: '15px' }}>{q.displayNumber || q.sequenceNumber}.</span> {q.cleanedQuestionText}
                                        </p>
                                        <QuestionInput
                                            question={q}
                                            answer={selectedAnswers[q.id]}
                                            onChange={handleAnswerChange}
                                            disabled={!!submissionResult}
                                        />
                                        {/* 批改反馈 */}
                                        {submissionResult && (
                                            <div className={`result-feedback ${submissionResult.correctnessMap[q.id] ? 'correct' : 'incorrect'}`}>
                                                {submissionResult.correctnessMap[q.id] ? '回答正确' : '回答错误'}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        );
                    }

                    // 3. Section A (完形填空)
                    if (group.type === 'SECTION_A') {
                        const q = group.question;
                        const parsed = parseSectionA(q.content.questionText);
                        
                        return (
                            <div key={q.id} className="question-card">
                                <h3 style={{ marginBottom: '15px', color: '#2c3e50' }}>Section A - 完形填空</h3>
                                
                                {/* 说明 */}
                                <div style={{ 
                                    backgroundColor: '#e8f4f8', 
                                    padding: '12px', 
                                    borderRadius: '5px', 
                                    marginBottom: '20px',
                                    fontSize: '14px',
                                    lineHeight: '1.6'
                                }}>
                                    {parsed.directions}
                                </div>

                                {/* 文章 (保留空格标记 26-35) */}
                                <div style={{ 
                                    backgroundColor: '#f8f9fa', 
                                    padding: '20px', 
                                    borderRadius: '5px', 
                                    marginBottom: '20px',
                                    lineHeight: '2',
                                    whiteSpace: 'pre-wrap'
                                }}>
                                    {parsed.article}
                                </div>

                                {/* 词库 */}
                                <div style={{ 
                                    border: '2px dashed #ccc', 
                                    padding: '15px', 
                                    borderRadius: '5px',
                                    backgroundColor: '#fffef8'
                                }}>
                                    <h4 style={{ marginBottom: '10px', color: '#666' }}>词库 (Word Bank):</h4>
                                    <div style={{ 
                                        display: 'grid', 
                                        gridTemplateColumns: 'repeat(3, 1fr)', 
                                        gap: '10px'
                                    }}>
                                        {parsed.wordBank.map((word, idx) => (
                                            <div key={idx} style={{ 
                                                padding: '8px 12px', 
                                                backgroundColor: '#fff', 
                                                border: '1px solid #ddd',
                                                borderRadius: '4px',
                                                textAlign: 'center'
                                            }}>
                                                {word}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* 答案输入 */}
                                <div style={{ marginTop: '20px' }}>
                                    <h4 style={{ marginBottom: '10px' }}>请输入答案 (用空格分隔，例如: actually component deteriorate ...):</h4>
                                    <textarea
                                        value={selectedAnswers[q.id] || ''}
                                        onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                        disabled={!!submissionResult}
                                        style={{
                                            width: '100%',
                                            minHeight: '80px',
                                            padding: '12px',
                                            fontSize: '14px',
                                            borderRadius: '5px',
                                            border: '1px solid #ddd'
                                        }}
                                        placeholder="输入26-35题的答案，用空格分隔..."
                                    />
                                </div>

                                {/* 批改反馈 */}
                                {submissionResult && (
                                    <div className="result-feedback pending">
                                        (此题待人工批改)
                                    </div>
                                )}
                            </div>
                        );
                    }

                    // 4. Section B (段落匹配)
                    if (group.type === 'SECTION_B') {
                        const q = group.question;
                        const parsed = parseSectionB(q.content.questionText);
                        
                        return (
                            <div key={q.id} className="question-card">
                                <h3 style={{ marginBottom: '15px', color: '#2c3e50' }}>Section B - 段落匹配</h3>
                                
                                {/* 说明 */}
                                <div style={{ 
                                    backgroundColor: '#e8f4f8', 
                                    padding: '12px', 
                                    borderRadius: '5px', 
                                    marginBottom: '20px',
                                    fontSize: '14px',
                                    lineHeight: '1.6'
                                }}>
                                    {parsed.directions}
                                </div>

                                {/* 标题 */}
                                <h4 style={{ 
                                    marginBottom: '20px', 
                                    color: '#2c3e50',
                                    fontSize: '18px',
                                    fontWeight: 'bold',
                                    textAlign: 'center'
                                }}>
                                    {parsed.title}
                                </h4>

                                {/* 文章段落 (A-L 标记) */}
                                <div style={{ 
                                    backgroundColor: '#f8f9fa', 
                                    padding: '20px', 
                                    borderRadius: '5px', 
                                    marginBottom: '30px'
                                }}>
                                    {parsed.paragraphs.map((para, idx) => (
                                        <div key={idx} style={{ marginBottom: '15px' }}>
                                            <p style={{ lineHeight: '1.8', textAlign: 'justify' }}>
                                                <span style={{ 
                                                    fontWeight: 'bold', 
                                                    color: '#2c3e50',
                                                    fontSize: '16px',
                                                    marginRight: '5px'
                                                }}>
                                                    {para.letter})
                                                </span>
                                                {para.text}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {/* 陈述 (36-45) */}
                                <div style={{ marginBottom: '20px' }}>
                                    <h4 style={{ 
                                        marginBottom: '15px', 
                                        color: '#2c3e50',
                                        fontSize: '16px',
                                        fontWeight: 'bold'
                                    }}>
                                        Questions 36-45
                                    </h4>
                                    {parsed.statements.map((statement, idx) => {
                                        const questionNumber = 36 + idx;
                                        const answerKey = `${q.id}_statement_${idx}`;
                                        
                                        return (
                                            <div key={idx} style={{ 
                                                marginBottom: '20px',
                                                padding: '15px',
                                                backgroundColor: '#fff',
                                                border: '1px solid #e0e0e0',
                                                borderRadius: '5px'
                                            }}>
                                                <p style={{ marginBottom: '12px', lineHeight: '1.6' }}>
                                                    <span style={{ fontWeight: 'bold', color: '#2c3e50', fontSize: '15px' }}>
                                                        {questionNumber}.
                                                    </span> {statement}
                                                </p>
                                                {/* 字母选择 A-L (对应段落) */}
                                                <div style={{ 
                                                    display: 'flex', 
                                                    gap: '8px', 
                                                    flexWrap: 'wrap',
                                                    marginTop: '12px'
                                                }}>
                                                    {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'].map(letter => (
                                                        <button
                                                            key={letter}
                                                            onClick={() => handleAnswerChange(answerKey, letter)}
                                                            disabled={!!submissionResult}
                                                            style={{
                                                                padding: '8px 14px',
                                                                border: selectedAnswers[answerKey] === letter ? '2px solid #3498db' : '1px solid #ddd',
                                                                backgroundColor: selectedAnswers[answerKey] === letter ? '#3498db' : '#fff',
                                                                color: selectedAnswers[answerKey] === letter ? '#fff' : '#333',
                                                                borderRadius: '4px',
                                                                cursor: submissionResult ? 'not-allowed' : 'pointer',
                                                                fontWeight: selectedAnswers[answerKey] === letter ? 'bold' : 'normal',
                                                                fontSize: '14px',
                                                                minWidth: '40px'
                                                            }}
                                                        >
                                                            {letter}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* 批改反馈 */}
                                {submissionResult && (
                                    <div className="result-feedback pending">
                                        (此题待人工批改)
                                    </div>
                                )}
                            </div>
                        );
                    }

                    // 5. 如果是单个题目
                    if (group.type === 'SINGLE') {
                        const q = group.question;
                        return (
                            <div key={q.id} className="question-card">
                                <p className="question-text">
                                    {q.sequenceNumber ? `${q.sequenceNumber}. ` : ''} 
                                    {q.content.questionText}
                                </p>
                                
                                <QuestionInput
                                    question={q}
                                    answer={selectedAnswers[q.id]}
                                    onChange={handleAnswerChange}
                                    disabled={!!submissionResult} 
                                />

                                {/* 批改反馈 */}
                                {submissionResult && (q.content.questionType === 'MULTIPLE_CHOICE') && (
                                    <div className={`result-feedback ${submissionResult.correctnessMap[q.id] ? 'correct' : 'incorrect'}`}>
                                        {submissionResult.correctnessMap[q.id] ? '回答正确' : '回答错误'}
                                    </div>
                                )}
                                {submissionResult && (q.content.questionType === 'WRITING' || q.content.questionType === 'TRANSLATION' || q.content.questionType === 'FILL_IN_THE_BLANK') && (
                                    <div className="result-feedback pending">
                                        (此题待人工批改)
                                    </div>
                                )}
                            </div>
                        )
                    }
                    return null;
                })}
                {/* --- ↑↑↑ (核心修改) 结束 --- */}
            </div>

            {error && <div className="error-message">{error}</div>}

            {practiceData && practiceData.questions.length > 0 && !submissionResult && (
                <button onClick={handleSubmitAnswers} className="submit-answers-btn" disabled={submitting}>
                    {submitting ? '提交中...' : '提交答案'}
                </button>
            )}
            {submissionResult && (
                 <button onClick={onBack} className="new-practice-btn">
                     返回列表
                 </button>
            )}
        </div>
    );
};


/**
 * 您的主页组件 (已重构为状态机)
 */
function HomePage() {
    // 'selection' (默认) 或 'practice'
    const [viewMode, setViewMode] = useState('selection'); 
    
    // --- (核心修改) 用一个对象存储套题数据 ---
    const [practiceData, setPracticeData] = useState({ questions: [], resourceFile: null });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    
    // 跟踪当前正在做的套题
    const [currentSetId, setCurrentSetId] = useState(null);
    const [currentSetTitle, setCurrentSetTitle] = useState('');

    // 登出 (不变)
    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login'; 
    };

    // (新增) 处理 "开始套题"
    const handleStartSet = async (setId, setTitle) => {
        setLoading(true);
        setError('');
        try {
            // --- (核心修改) 接收新的 DTO ---
            const response = await apiClient.get(`/api/practice/set/${setId}`);
            if (response.data && Array.isArray(response.data.questions)) {
                setPracticeData(response.data); // 直接保存整个 DTO
                setCurrentSetId(setId);
                setCurrentSetTitle(setTitle);
                setViewMode('practice'); // 切换到练习视图
            } else {
                setPracticeData({ questions: [], resourceFile: null });
            }
        } catch (err) {
            setError('加载套题失败，请重试。');
        } finally {
            setLoading(false);
        }
    };


    // (新增) 处理 "返回"
    const handleBackToSelection = () => {
        setViewMode('selection');
        setPracticeData({ questions: [], resourceFile: null });
        setCurrentSetId(null);
        setCurrentSetTitle('');
    };

    // (主渲染逻辑)
    return (
        <div className="homepage-container">
            <GlobalStyles /> {/* 注入 CSS */}
            
            <header className="homepage-header">
                <h1>欢迎来到练习中心</h1>
                <button onClick={handleLogout} className="logout-btn">退出登录</button>
            </header>

            <main>
                {loading ? (
                    <p>加载中...</p>
                ) : error ? (
                    <div className="error-message">{error}</div>
                // --- ↓↓↓ (核心修改) 根据 viewMode 渲染不同视图 ↓↓↓ ---
                ) : viewMode === 'selection' ? (
                    <PracticeSelectionView 
                        onStartSet={handleStartSet}
                    />
                ) : (
                    <PracticeView 
                        practiceData={practiceData}
                        currentSetId={currentSetId}
                        currentSetTitle={currentSetTitle}
                        onBack={handleBackToSelection}
                    />
                )}
                {/* --- ↑↑↑ (核心修改) 结束 ↑↑↑ --- */}
            </main>
        </div>
    );
}

// 确保 HomePage 是默认导出
export default HomePage;

