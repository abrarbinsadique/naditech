import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { metrics, language } = await request.json();
    
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      await new Promise(r => setTimeout(r, 1500));
      return NextResponse.json({
        insight: language === 'en' 
          ? `Your academy is performing steadily! You have generated ${metrics.revenue} SAR this month with ${metrics.activeTrainees} active trainees across ${metrics.totalPlans} programs. Consider adjusting pricing or launching a new plan to maximize growth.`
          : `أداء أكاديميتك مستقر! لقد حققت إيرادات بقيمة ${metrics.revenue} ريال مع ${metrics.activeTrainees} متدرب نشط موزعين على ${metrics.totalPlans} برنامج. فكر في تعديل الأسعار أو إطلاق خطة جديدة لزيادة النمو.`
      }, { status: 200 });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    const prompt = `You are a strict, professional Data Analyst for a SaaS platform called NadiTech that manages sports academies.
Given the following key performance indicators for a specific academy manager, write a 2-sentence actionable insight. Be encouraging but analytical.
Data:
- Total Revenue Generated: ${metrics.revenue} SAR
- Active Trainees / Evaluations: ${metrics.activeTrainees}
- Total Sports Plans: ${metrics.totalPlans}
- Total Coaches: ${metrics.totalCoaches}

Requirements:
- Output Language MUST be exactly: ${language === 'en' ? 'English' : 'Arabic'}.
- Output ONLY the 2-sentence paragraph text nothing else (no json, no quotes, no markdown). Do not start with phrases like "here is your text". Just the insight text.`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5 }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Failed to generate insights");
    }

    const aiText = data.candidates[0].content.parts[0].text.trim();
    return NextResponse.json({ insight: aiText }, { status: 200 });
    
  } catch (error) {
    console.error('Smart Insights Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
