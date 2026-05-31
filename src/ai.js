const C = {
  reset: "[0m", cyan: "[36m", green: "[32m",
  yellow: "[33m", gray: "[90m", red: "[31m"
};
const _ = (t, c) => c + t + C.reset;

class AI {
  constructor() { this.config = this.loadConfig(); }
  loadConfig() {
    try { const c = require(process.cwd() + '/sal.config.json'); return c.ai || { enabled: false }; }
    catch { return { enabled: false }; }
  }

  async chat(prompt) {
    console.log(_('🤖 SAL AI:', C.cyan));
    console.log(_('السؤال: ' + prompt, C.gray));
    if (!this.config.enabled) {
      this.localChat(prompt);
      return;
    }
    try {
      const OpenAI = require('openai');
      const openai = new OpenAI({ apiKey: this.config.api_key });
      const r = await openai.chat.completions.create({
        model: this.config.model || 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'أنت مساعد لغة SAL. ساعد في كتابة كود SAL.' },
          { role: 'user', content: prompt }
        ]
      });
      console.log(_('✅ الإجابة:', C.green));
      console.log(r.choices[0].message.content);
    } catch(err) {
      console.log(_('❌ خطأ AI: ' + err.message, C.red));
    }
  }

  localChat(prompt) {
    const p = prompt.toLowerCase();
    const responses = {
      'مرحبا': 'أهلاً بك في SAL! 👑',
      'hello': 'Welcome to SAL! 👑',
      'كيف': 'أنا بخير! كيف يمكنني مساعدتك في SAL؟',
      'مثال': `مثال على كود SAL:

صفحة "الرئيسية" {
  عنصر "div" {
    نص "مرحباً!"
    نمط { لون: "أزرق" }
  }
}`,
      'أوامر': 'sal init | sal dev | sal build | sal run | sal ai | sal color',
      'css': 'الخصائص: لون, خلفية, حجم_الخط, هامش, حشوة, عرض, ارتفاع, حدود, نصف_قطر_الحدود, محاذاة_النص, عرض_العرض, موضع, ظل, انتقال, مؤشر, تجاوز, ز_الفهرس',
      'دوال': 'دالة, متغير, ثابت, لو, وإلا, طالما, لكل, ارجع, اطبع, استورد, صنف, جديد',
    };
    for (const [k, v] of Object.entries(responses)) {
      if (p.includes(k)) { console.log(_('🤖 ' + v, C.green)); return; }
    }
    console.log(_('🤖 يمكنني مساعدتك في:', C.yellow));
    console.log(_('- كتابة كود SAL', C.gray));
    console.log(_('- شرح الأوامر والخصائص', C.gray));
    console.log(_('- أمثلة على المشاريع', C.gray));
    console.log(_('للحصول على إجابات ذكية، فعل AI في sal.config.json', C.gray));
  }
}

const ai = new AI();
module.exports = {
  chat: (prompt) => {
    if (ai.config.enabled) ai.chat(prompt);
    else ai.localChat(prompt);
  }
};
