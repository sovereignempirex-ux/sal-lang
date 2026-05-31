const SAL = require('./src/index.js');
const fs = require('fs');

console.log('🧪 اختبار SAL...\n');

// اختبار 1: Lexer
const code1 = `متغير x = 10`;
const lexer = new SAL.Lexer(code1);
const tokens = lexer.tokenize();
console.log('✅ Lexer:', tokens.map(t => t.type).join(', '));

// اختبار 2: Parser
const code2 = `
دالة جمع(أ, ب) {
  ارجع أ + ب
}
`;
const lexer2 = new SAL.Lexer(code2);
const tokens2 = lexer2.tokenize();
const parser = new SAL.Parser(tokens2);
const ast = parser.parse();
console.log('✅ Parser:', ast.body[0].type, ast.body[0].name);

// اختبار 3: Runtime
const code3 = `
متغير x = 10
متغير y = 20
اطبع(x + y)
`;
const sal = new SAL();
sal.run(code3);
console.log('✅ Runtime: اكتمل');

// اختبار 4: Compiler (HTML)
const code4 = `
صفحة "اختبار" {
  عنصر "div" {
    نص "مرحباً!"
    نمط {
      لون: "أحمر"
      حجم_الخط: "20px"
    }
  }

  زر "اضغط" {
    عند_النقر = دالة() {
      تنبيه("تم!")
    }
  }
}
`;
const html = sal.compile(code4);
console.log('✅ Compiler: HTML تم إنشاؤه (' + html.length + ' حرف)');

// اختبار 5: Highlighter
const { highlight } = require('./src/highlighter.js');
const colored = highlight(code4);
console.log('✅ Highlighter: تم التلوين');

console.log('\n🎉 جميع الاختبارات ناجحة!');
