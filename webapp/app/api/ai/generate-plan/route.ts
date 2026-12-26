import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { name, sportName, level, language } = await request.json();
    
    // Check if API key exists. If not, use mock mode gracefully.
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      // Mock Mode
      await new Promise(r => setTimeout(r, 1500)); // Simulate delay
      return NextResponse.json({
        description: language === 'en' 
          ? `Discover your potential with our intensive ${sportName} - ${level} training program. Whether you're looking to learn the basics or advance your skills, our professional coaches will guide you every step of the way!`
          : `اكتشف إمكانياتك مع برنامج تدريب ${sportName} المكثف لمستوى (${level}). سواء كنت ترغب في تعلم الأساسيات أو تطوير مهاراتك، سيقوم مدربونا المحترفون بتوجيهك خطوة بخطوة للوصول إلى أهدافك!`,
        price: level === 'مبتدئ' || level === 'Beginner' ? '250' : '400'
      }, { status: 200 });
    }

    // Call Gemini API via fetch
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    const prompt = `You are a professional marketing copywriter for a sports academy platform called NadiTech. 
Write a catchy, compelling description for a new sports training plan.
Details:
- Sport: ${sportName}
- Plan Name: ${name}
- Audience Level: ${level}
- Output Language: ${language === 'en' ? 'English' : 'Arabic'}

Output a strict JSON object (NO markdown formatting or codeblocks) with exactly two keys:
1. "description": A paragraph describing the plan (approx 30-50 words).
2. "price": A suggested realistic market price string in SAR as a number only (e.g. "300").
DO NOT use backticks. Just plain JSON.`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7 }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini API Error:", data.error);
      throw new Error(data.error?.message || "Failed to generate content");
    }

    const aiText = data.candidates[0].content.parts[0].text.trim();
    // Safely parse JSON
    let parsedData;
    try {
      parsedData = JSON.parse(aiText);
    } catch {
      // In case it comes with backticks
      parsedData = JSON.parse(aiText.replace(/```json|```/g, ''));
    }

    return NextResponse.json(parsedData, { status: 200 });
    
  } catch (error) {
    console.error('AI Generation Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
