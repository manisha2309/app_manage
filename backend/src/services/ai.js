// const Groq = require('groq-sdk');

// const groq = new Groq({
//   apiKey: process.env.GROQ_API_KEY,
// });

// // Generate questions for a job using AI
// async function generateJobQuestions(jobTitle, jobDescription, requiredSkills) {
//   try {
//     const prompt = `You are an expert HR recruiter. Generate exactly 5 interview screening questions for this job position.

// Job Title: ${jobTitle}
// Job Description: ${jobDescription}
// Required Skills: ${requiredSkills}

// Rules:
// - Questions should test technical knowledge and experience
// - Mix of technical and behavioral questions
// - Questions should be specific to the job role
// - Keep each question concise and clear

// Respond ONLY with valid JSON in this exact format, no other text:
// {
//   "questions": [
//     {"question": "question text here", "questionType": "TEXT", "isRequired": true},
//     {"question": "question text here", "questionType": "TEXT", "isRequired": true},
//     {"question": "question text here", "questionType": "YES_NO", "isRequired": true},
//     {"question": "question text here", "questionType": "TEXT", "isRequired": false},
//     {"question": "question text here", "questionType": "TEXT", "isRequired": false}
//   ]
// }`;

//     const response = await groq.chat.completions.create({
//       messages: [{ role: 'user', content: prompt }],
//       model: 'llama-3.3-70b-versatile',
//       temperature: 0.7,
//       max_tokens: 1000,
//     });

//     const content = response.choices[0]?.message?.content || '';
    
//     // Extract JSON from response
//     const jsonMatch = content.match(/\{[\s\S]*\}/);
//     if (!jsonMatch) throw new Error('No JSON found in response');
    
//     const parsed = JSON.parse(jsonMatch[0]);
//     return parsed.questions || [];

//   } catch (error) {
//     console.error('AI question generation failed:', error);
//     // Return default questions if AI fails
//     return [
//       { question: `Describe your experience with ${jobTitle} role.`, questionType: 'TEXT', isRequired: true },
//       { question: `What relevant skills do you have for this position?`, questionType: 'TEXT', isRequired: true },
//       { question: `Do you have experience with the required technical skills?`, questionType: 'YES_NO', isRequired: true },
//       { question: `Describe a challenging project you worked on.`, questionType: 'TEXT', isRequired: false },
//       { question: `Why are you interested in this role?`, questionType: 'TEXT', isRequired: false },
//     ];
//   }
// }

// // Score candidate answers using AI
// async function scoreAnswers(jobTitle, jobDescription, questionsAndAnswers) {
//   try {
//     const qaText = questionsAndAnswers.map((qa, i) => 
//       `Q${i+1}: ${qa.question}\nA${i+1}: ${qa.answer || 'No answer provided'}`
//     ).join('\n\n');

//     const prompt = `You are an expert HR evaluator. Score this candidate's answers for a ${jobTitle} position.

// Job Description: ${jobDescription}

// Questions and Answers:
// ${qaText}

// Evaluate each answer and provide an overall score.

// Respond ONLY with valid JSON in this exact format, no other text:
// {
//   "scores": [
//     {"questionIndex": 0, "score": 8, "feedback": "brief feedback"},
//     {"questionIndex": 1, "score": 7, "feedback": "brief feedback"},
//     {"questionIndex": 2, "score": 9, "feedback": "brief feedback"},
//     {"questionIndex": 3, "score": 6, "feedback": "brief feedback"},
//     {"questionIndex": 4, "score": 8, "feedback": "brief feedback"}
//   ],
//   "overallScore": 7.6,
//   "summary": "Brief overall assessment of the candidate"
// }`;

//     const response = await groq.chat.completions.create({
//       messages: [{ role: 'user', content: prompt }],
//       model: 'llama-3.3-70b-versatile',
//       temperature: 0.3,
//       max_tokens: 1000,
//     });

//     const content = response.choices[0]?.message?.content || '';
    
//     const jsonMatch = content.match(/\{[\s\S]*\}/);
//     if (!jsonMatch) throw new Error('No JSON found in response');
    
//     const parsed = JSON.parse(jsonMatch[0]);
//     return parsed;

//   } catch (error) {
//     console.error('AI scoring failed:', error);
//     return {
//       scores: [],
//       overallScore: 5,
//       summary: 'AI scoring unavailable. Manual review required.'
//     };
//   }
// }

// module.exports = { generateJobQuestions, scoreAnswers };

const Groq = require('groq-sdk');

const OLLAMA_ENDPOINT = process.env.OLLAMA_ENDPOINT || 'http://10.10.10.7:12434';
const OLLAMA_MODEL = 'llama3.1:8b';

// Call AI — try Ollama first, fallback to Groq
async function callAI(prompt) {
  try {
    const response = await fetch(`${OLLAMA_ENDPOINT}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt: prompt,
        stream: false,
        options: { temperature: 0.3 }
      }),
    });

    if (!response.ok) throw new Error('Ollama failed');
    const data = await response.json();
    console.log('✅ Using Ollama for AI');
    return data.response || '';

  } catch (err) {
    console.log('⚠️ Ollama unavailable, using Groq...');
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const response = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 1000,
    });
    console.log('Using Groq as fallback');
    return response.choices[0]?.message?.content || '';
  }
}

// Generate questions for a job using AI
async function generateJobQuestions(jobTitle, jobDescription, requiredSkills) {
  try {
    const prompt = `You are an expert HR recruiter. Generate exactly 5 interview screening questions for this job position.

Job Title: ${jobTitle}
Job Description: ${jobDescription}
Required Skills: ${requiredSkills}

Rules:
- Questions should test technical knowledge and experience
- Mix of technical and behavioral questions
- Questions should be specific to the job role
- Keep each question concise and clear

Respond ONLY with valid JSON in this exact format, no other text:
{
  "questions": [
    {"question": "question text here", "questionType": "TEXT", "isRequired": true},
    {"question": "question text here", "questionType": "TEXT", "isRequired": true},
    {"question": "question text here", "questionType": "YES_NO", "isRequired": true},
    {"question": "question text here", "questionType": "TEXT", "isRequired": false},
    {"question": "question text here", "questionType": "TEXT", "isRequired": false}
  ]
}`;

    const content = await callAI(prompt);
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    const parsed = JSON.parse(jsonMatch[0]);
    return parsed.questions || [];

  } catch (error) {
    console.error('AI question generation failed:', error);
    return [
      { question: `Describe your experience with ${jobTitle} role.`, questionType: 'TEXT', isRequired: true },
      { question: `What relevant skills do you have for this position?`, questionType: 'TEXT', isRequired: true },
      { question: `Do you have experience with the required technical skills?`, questionType: 'YES_NO', isRequired: true },
      { question: `Describe a challenging project you worked on.`, questionType: 'TEXT', isRequired: false },
      { question: `Why are you interested in this role?`, questionType: 'TEXT', isRequired: false },
    ];
  }
}

// Score candidate answers using AI
async function scoreAnswers(jobTitle, jobDescription, questionsAndAnswers) {
  try {
    const qaText = questionsAndAnswers.map((qa, i) =>
      `Q${i+1}: ${qa.question}\nA${i+1}: ${qa.answer || 'No answer provided'}`
    ).join('\n\n');

    const prompt = `You are an expert HR evaluator. Score this candidate's answers for a ${jobTitle} position.

Job Description: ${jobDescription}

Questions and Answers:
${qaText}

Respond ONLY with valid JSON in this exact format, no other text:
{
  "scores": [
    {"questionIndex": 0, "score": 8, "feedback": "brief feedback"},
    {"questionIndex": 1, "score": 7, "feedback": "brief feedback"},
    {"questionIndex": 2, "score": 9, "feedback": "brief feedback"},
    {"questionIndex": 3, "score": 6, "feedback": "brief feedback"},
    {"questionIndex": 4, "score": 8, "feedback": "brief feedback"}
  ],
  "overallScore": 7.6,
  "summary": "Brief overall assessment of the candidate"
}`;

    const content = await callAI(prompt);
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    return JSON.parse(jsonMatch[0]);

  } catch (error) {
    console.error('AI scoring failed:', error);
    return {
      scores: [],
      overallScore: 5,
      summary: 'AI scoring unavailable. Manual review required.'
    };
  }
}

module.exports = { generateJobQuestions, scoreAnswers };