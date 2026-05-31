const C = {
  reset: "[0m", bold: "[1m", gray: "[90m",
  red: "[31m", green: "[32m", yellow: "[33m",
  blue: "[34m", magenta: "[35m", cyan: "[36m",
  white: "[37m", redBright: "[91m"
};

const KEYWORDS = [
  'صفحة','عنصر','نمط','زر','دالة','متغير','ثابت','لو','وإلا','طالما','لكل',
  'ارجع','اطبع','استورد','صنف','جديد','هذا','صح','خطأ','فارغ','و','أو','ليس',
  'page','element','style','button','function','var','const','if','else','while','for',
  'return','print','import','class','new','this','true','false','null','and','or','not',
  'نص','رقم','منطقي','string','number','boolean',
  'تنبيه','طول','دفع','حذف','alert','length','push','delete',
  'عند_النقر','عند_التحميل','on_click','on_load'
];
const TYPES = ['نص','رقم','منطقي','string','number','boolean'];
const BUILTINS = ['تنبيه','طول','دفع','حذف','alert','length','push','delete','اطبع','print'];
const EVENTS = ['عند_النقر','عند_التحميل','on_click','on_load'];

function _(t, c) { return c + t + C.reset; }

function highlight(code) {
  const lines = code.split('\n');
  let result = '';
  for (const line of lines) {
    let h = '', i = 0;
    while (i < line.length) {
      if (line.substring(i, i+2) === '//') { h += _(line.substring(i), C.gray); break; }
      if (line[i] === '"' || line[i] === "'") {
        const q = line[i]; let s = q; i++;
        while (i < line.length && line[i] !== q) { if (line[i] === '\\') s += line[i++]; s += line[i++]; }
        s += q; h += _(s, C.green); continue;
      }
      if (/[0-9]/.test(line[i])) {
        let n = ''; while (i < line.length && /[0-9.]/.test(line[i])) n += line[i++];
        h += _(n, C.magenta); continue;
      }
      if (/[a-zA-Z_ء-ي]/.test(line[i])) {
        let w = ''; while (i < line.length && /[a-zA-Z_ء-ي0-9]/.test(line[i])) w += line[i++];
        if (KEYWORDS.includes(w)) {
          if (TYPES.includes(w)) h += _(w, C.cyan + C.bold);
          else if (BUILTINS.includes(w)) h += _(w, C.yellow);
          else if (EVENTS.includes(w)) h += _(w, C.redBright);
          else h += _(w, C.blue + C.bold);
        } else h += _(w, C.white);
        continue;
      }
      const ch = line[i];
      if ('{}()[];:,.'.includes(ch)) h += _(ch, C.gray);
      else if ('=+-*/%<>!'.includes(ch)) h += _(ch, C.red);
      else h += ch;
      i++;
    }
    result += h + '\n';
  }
  return result;
}

module.exports = { highlight };
