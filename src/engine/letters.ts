import type { Language } from "./cases.ts";
import { type Category, type Cell, isDate } from "./types.ts";

export const kinds = ["reached", "mayFile", "papers", "back", "stopped", "waiting", "tooFar"] as const;
export type Kind = (typeof kinds)[number];
export const kindName: Record<Kind, string> = {
  reached: "The date has been reached", mayFile: "May be able to file, inside the US", papers: "May be able to send papers, abroad", back: "The line went back", stopped: "No visas this month", waiting: "Still waiting, with a range", tooFar: "Still waiting, too far to say",
};
/** Raised whenever any wording below changes. A check by a speaker is only good for the version they read. */
export const wordingVersion = 1;

export type Facts = { client: string; firm: string; signer: string; category: Category; priority: string; month: string; cell: Cell; low?: number; high?: number | null };

const locale: Record<Language, string> = { en: "en-US", es: "es-US", tl: "fil-PH", zh: "zh-CN", hi: "hi-IN-u-nu-latn" };
export const dateIn = (d: string, l: Language) => new Intl.DateTimeFormat(locale[l], { dateStyle: "long", timeZone: "UTC" }).format(new Date(d));
export const monthIn = (m: string, l: Language) => new Intl.DateTimeFormat(locale[l], { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01`));

type Words = {
  subject: (v: { month: string }) => string; hello: string; about: string; table: string; current: string; unavailable: string;
  body: Record<Kind, string[]>; end: string[]; bye: string; years: (n: number) => string; over: string;
};
const years = (y1: string, y2: string, m1: string, m2: string, join: string) => (n: number) => {
  const y = Math.floor(n / 12), m = n % 12;
  return [y ? `${y} ${y === 1 ? y1 : y2}` : "", m ? `${m} ${m === 1 ? m1 : m2}` : ""].filter(Boolean).join(join);
};
export const words: Record<Language, Words> = {
  en: {
    subject: (v) => `Your family petition: the ${v.month} Visa Bulletin`, hello: "Dear {client},",
    about: "The US government publishes the Visa Bulletin each month. It shows whose turn it is. Your category is {category} and your priority date is {priority}.",
    table: "In the {month} bulletin, the date for your line is {cell}.", current: "“Current”, which means open to everyone in the category", unavailable: "“Unavailable”, which means no visas this month",
    body: {
      reached: ["Your priority date has been reached. This is good news, but it can change: the date can move back in a later month.", "Please call our office this week so that we can tell you the next step. Do not travel, resign from a job or sell anything because of this letter."],
      mayFile: ["Your priority date has been reached in the table for filing. You may be able to file your application now. It can't be approved until the final date is also reached.", "Please call our office this week. We will check whether you can file and what we need from you."],
      papers: ["Your priority date has been reached in the table for filing. Your case may be able to go ahead with fees and papers. A visa can't be issued until the final date is also reached.", "Please call our office so that we can check what is needed."],
      back: ["Last month your priority date had been reached. This month the government moved the date back, so your turn has to wait again. You did nothing wrong, and you keep your place in the line.", "Please call our office before you make any plans. We will tell you what this means for your case."],
      stopped: ["The government is not giving out visas in your line this month. You keep your place in the line.", "We will look again when the next bulletin comes out."],
      waiting: ["Your turn has not come yet. Looking at how your line has moved since 2015, it may take between {low} and {high} more. This is an estimate, not a promise. The line can stop or go back.", "Please do not plan a move, a job or a wedding around these dates. Tell us if your address, marriage or family changes."],
      tooFar: ["Your turn has not come yet, and it is too far away for an honest estimate.", "We check every new bulletin and will write when something changes for you. Tell us if your address, marriage or family changes."],
    },
    end: ["If a child in your family is close to 21 years old, tell us now. Age can matter."], bye: "Sincerely,", years: years("year", "years", "month", "months", " and "), over: "more than 11 years",
  },
  es: {
    subject: (v) => `Su petición familiar: Boletín de Visas de ${v.month}`, hello: "Estimado/a {client}:",
    about: "El gobierno de Estados Unidos publica cada mes el Boletín de Visas. El boletín muestra a quién le toca el turno. Su categoría es {category} y su fecha de prioridad es el {priority}.",
    table: "En el boletín de {month}, la fecha de su fila es: {cell}.", current: "“Current” (actual), es decir, abierta para todos en la categoría", unavailable: "“Unavailable” (no disponible), es decir, no hay visas este mes",
    body: {
      reached: ["Ya se alcanzó su fecha de prioridad. Es una buena noticia, pero puede cambiar: la fecha puede retroceder en un mes posterior.", "Por favor, llame a nuestra oficina esta semana para que le indiquemos el siguiente paso. No viaje, no renuncie a su trabajo ni venda nada a causa de esta carta."],
      mayFile: ["Su fecha de prioridad ya se alcanzó en la tabla para presentar solicitudes. Es posible que ya pueda presentar su solicitud. No se puede aprobar hasta que también se alcance la fecha final.", "Por favor, llame a nuestra oficina esta semana. Revisaremos si puede presentarla y qué necesitamos de usted."],
      papers: ["Su fecha de prioridad ya se alcanzó en la tabla para presentar solicitudes. Es posible que su caso pueda avanzar con los pagos y los documentos. No se puede emitir una visa hasta que también se alcance la fecha final.", "Por favor, llame a nuestra oficina para revisar lo que se necesita."],
      back: ["El mes pasado ya se había alcanzado su fecha de prioridad. Este mes el gobierno hizo retroceder la fecha, así que su turno tiene que esperar otra vez. Usted no hizo nada mal y conserva su lugar en la fila.", "Por favor, llame a nuestra oficina antes de hacer planes. Le explicaremos qué significa esto para su caso."],
      stopped: ["Este mes el gobierno no está otorgando visas en su fila. Usted conserva su lugar en la fila.", "Volveremos a revisar cuando salga el próximo boletín."],
      waiting: ["Todavía no ha llegado su turno. Según cómo ha avanzado su fila desde 2015, puede tardar entre {low} y {high} más. Es un cálculo aproximado, no una promesa. La fila puede detenerse o retroceder.", "Por favor, no planee una mudanza, un trabajo ni una boda con base en estas fechas. Avísenos si cambia su dirección, su estado civil o su familia."],
      tooFar: ["Todavía no ha llegado su turno, y falta demasiado para darle un cálculo honesto.", "Revisamos cada boletín nuevo y le escribiremos cuando algo cambie para usted. Avísenos si cambia su dirección, su estado civil o su familia."],
    },
    end: ["Si un hijo o una hija de su familia está por cumplir 21 años, avísenos ahora. La edad puede ser importante."], bye: "Atentamente,", years: years("año", "años", "mes", "meses", " y "), over: "más de 11 años",
  },
  tl: {
    subject: (v) => `Ang inyong petisyon para sa pamilya: Visa Bulletin ng ${v.month}`, hello: "Mahal na {client},",
    about: "Buwan-buwan ay naglalabas ang pamahalaan ng Estados Unidos ng Visa Bulletin. Ipinapakita nito kung sino na ang nasa turno. Ang inyong kategorya ay {category} at ang inyong priority date ay {priority}.",
    table: "Sa bulletin ng {month}, ang petsa para sa inyong pila ay: {cell}.", current: "“Current”, ibig sabihin ay bukas para sa lahat sa kategorya", unavailable: "“Unavailable”, ibig sabihin ay walang visa ngayong buwan",
    body: {
      reached: ["Naabot na ang inyong priority date. Magandang balita ito, pero maaari itong magbago: maaaring umatras ang petsa sa susunod na buwan.", "Pakitawagan ang aming opisina ngayong linggo para masabi namin ang susunod na hakbang. Huwag munang bumiyahe, magbitiw sa trabaho o magbenta ng anuman dahil sa sulat na ito."],
      mayFile: ["Naabot na ang inyong priority date sa talaan para sa pagsusumite. Maaaring puwede na kayong magsumite ng aplikasyon. Hindi pa ito maaaprubahan hangga't hindi rin naaabot ang huling petsa.", "Pakitawagan ang aming opisina ngayong linggo. Titingnan namin kung puwede na kayong magsumite at kung ano ang kailangan namin mula sa inyo."],
      papers: ["Naabot na ang inyong priority date sa talaan para sa pagsusumite. Maaaring magpatuloy ang inyong kaso sa mga bayarin at dokumento. Hindi pa makapagbibigay ng visa hangga't hindi rin naaabot ang huling petsa.", "Pakitawagan ang aming opisina para matingnan namin kung ano ang kailangan."],
      back: ["Noong nakaraang buwan ay naabot na ang inyong priority date. Ngayong buwan ay iniatras ng pamahalaan ang petsa, kaya kailangan ninyong maghintay muli. Wala kayong ginawang mali, at hindi nawala ang inyong puwesto sa pila.", "Pakitawagan ang aming opisina bago gumawa ng anumang plano. Ipapaliwanag namin kung ano ang kahulugan nito para sa inyong kaso."],
      stopped: ["Hindi nagbibigay ng visa ang pamahalaan sa inyong pila ngayong buwan. Hindi nawala ang inyong puwesto sa pila.", "Titingnan namin ulit paglabas ng susunod na bulletin."],
      waiting: ["Hindi pa ninyo turno. Batay sa galaw ng inyong pila mula noong 2015, maaaring umabot pa ito ng mula {low} hanggang {high}. Tantiya lamang ito at hindi pangako. Maaaring huminto o umatras ang pila.", "Pakiusap, huwag magplano ng paglipat, trabaho o kasal batay sa mga petsang ito. Sabihan kami kung magbago ang inyong tirahan, katayuan sa pag-aasawa o pamilya."],
      tooFar: ["Hindi pa ninyo turno, at masyado pa itong malayo para makapagbigay kami ng tapat na tantiya.", "Tinitingnan namin ang bawat bagong bulletin at susulat kami kapag may nagbago para sa inyo. Sabihan kami kung magbago ang inyong tirahan, katayuan sa pag-aasawa o pamilya."],
    },
    end: ["Kung may anak sa inyong pamilya na malapit nang mag-21 taong gulang, sabihin agad sa amin. Maaaring mahalaga ang edad."], bye: "Lubos na gumagalang,", years: years("taon", "taon", "buwan", "buwan", " at "), over: "mahigit 11 taon",
  },
  zh: {
    subject: (v) => `您的亲属移民申请：${v.month}签证公告`, hello: "{client}，您好：",
    about: "美国政府每月发布签证公告，说明轮到哪些人。您的类别是 {category}，您的优先日期是{priority}。",
    table: "在{month}的公告中，您所在队列的日期是：{cell}。", current: "“Current”（有名额），即对该类别的所有人开放", unavailable: "“Unavailable”（无名额），即本月没有签证",
    body: {
      reached: ["您的优先日期已经排到。这是好消息，但情况可能改变：以后某个月日期可能会倒退。", "请在本周致电我们的办公室，我们会告诉您下一步怎么做。请不要因为这封信而出行、辞职或变卖财产。"],
      mayFile: ["在递交申请的表格中，您的优先日期已经排到。您现在可能可以递交申请。在最终日期也排到之前，申请不能获得批准。", "请在本周致电我们的办公室。我们会确认您是否可以递交，以及需要您提供什么。"],
      papers: ["在递交申请的表格中，您的优先日期已经排到。您的案件可能可以开始缴费和提交文件。在最终日期也排到之前，不能签发签证。", "请致电我们的办公室，以便我们确认需要哪些材料。"],
      back: ["上个月您的优先日期已经排到。本月政府把日期往回调，所以您需要继续等待。您没有做错任何事，您在队列中的位置仍然保留。", "在做任何安排之前，请先致电我们的办公室。我们会说明这对您的案件意味着什么。"],
      stopped: ["本月政府没有为您所在的队列发放签证。您在队列中的位置仍然保留。", "下一期公告发布后，我们会再次查看。"],
      waiting: ["现在还没有轮到您。根据您所在队列自2015年以来的进展，可能还需要{low}到{high}。这只是估计，不是承诺。队列可能停止或倒退。", "请不要根据这些日期安排搬家、工作或婚礼。如果您的地址、婚姻或家庭情况有变化，请告诉我们。"],
      tooFar: ["现在还没有轮到您，而且时间还太远，我们无法给出可靠的估计。", "我们会查看每一期新公告，有变化时会写信给您。如果您的地址、婚姻或家庭情况有变化，请告诉我们。"],
    },
    end: ["如果您家中有孩子快满21岁，请立即告诉我们。年龄可能很重要。"], bye: "此致", years: (n) => [n >= 12 ? `${Math.floor(n / 12)}年` : "", n % 12 ? `${n % 12}个月` : ""].join(""), over: "11年以上",
  },
  hi: {
    subject: (v) => `आपकी पारिवारिक याचिका: ${v.month} का वीज़ा बुलेटिन`, hello: "प्रिय {client},",
    about: "अमेरिकी सरकार हर महीने वीज़ा बुलेटिन जारी करती है। इससे पता चलता है कि किसकी बारी है। आपकी श्रेणी {category} है और आपकी प्राथमिकता तिथि {priority} है।",
    table: "{month} के बुलेटिन में आपकी कतार की तिथि है: {cell}।", current: "“Current”, यानी इस श्रेणी में सबके लिए खुला", unavailable: "“Unavailable”, यानी इस महीने कोई वीज़ा नहीं",
    body: {
      reached: ["आपकी प्राथमिकता तिथि आ गई है। यह अच्छी खबर है, लेकिन यह बदल सकती है: किसी अगले महीने तिथि पीछे जा सकती है।", "कृपया इसी सप्ताह हमारे कार्यालय को फ़ोन करें ताकि हम आपको अगला कदम बता सकें। इस पत्र के कारण यात्रा न करें, नौकरी न छोड़ें और कुछ न बेचें।"],
      mayFile: ["आवेदन जमा करने वाली तालिका में आपकी प्राथमिकता तिथि आ गई है। हो सकता है कि आप अभी आवेदन जमा कर सकें। जब तक अंतिम तिथि भी नहीं आती, आवेदन मंज़ूर नहीं हो सकता।", "कृपया इसी सप्ताह हमारे कार्यालय को फ़ोन करें। हम देखेंगे कि क्या आप आवेदन जमा कर सकते हैं और हमें आपसे क्या चाहिए।"],
      papers: ["आवेदन जमा करने वाली तालिका में आपकी प्राथमिकता तिथि आ गई है। हो सकता है कि आपका मामला शुल्क और दस्तावेज़ों के साथ आगे बढ़ सके। जब तक अंतिम तिथि भी नहीं आती, वीज़ा जारी नहीं हो सकता।", "कृपया हमारे कार्यालय को फ़ोन करें ताकि हम देख सकें कि क्या चाहिए।"],
      back: ["पिछले महीने आपकी प्राथमिकता तिथि आ गई थी। इस महीने सरकार ने तिथि पीछे कर दी है, इसलिए आपको फिर इंतज़ार करना होगा। आपने कुछ गलत नहीं किया है और कतार में आपकी जगह बनी हुई है।", "कोई भी योजना बनाने से पहले कृपया हमारे कार्यालय को फ़ोन करें। हम बताएँगे कि आपके मामले में इसका क्या अर्थ है।"],
      stopped: ["इस महीने सरकार आपकी कतार में वीज़ा नहीं दे रही है। कतार में आपकी जगह बनी हुई है।", "अगला बुलेटिन आने पर हम फिर देखेंगे।"],
      waiting: ["अभी आपकी बारी नहीं आई है। 2015 से आपकी कतार जिस तरह बढ़ी है, उसे देखते हुए अभी {low} से {high} तक और लग सकते हैं। यह अनुमान है, वादा नहीं। कतार रुक सकती है या पीछे जा सकती है।", "कृपया इन तिथियों के आधार पर घर बदलने, नौकरी या शादी की योजना न बनाएँ। पता, विवाह या परिवार में बदलाव हो तो हमें बताएँ।"],
      tooFar: ["अभी आपकी बारी नहीं आई है, और समय इतना दूर है कि हम ईमानदारी से अनुमान नहीं दे सकते।", "हम हर नया बुलेटिन देखते हैं और आपके लिए कुछ बदलने पर लिखेंगे। पता, विवाह या परिवार में बदलाव हो तो हमें बताएँ।"],
    },
    end: ["अगर आपके परिवार में कोई बच्चा 21 साल का होने वाला है, तो हमें अभी बताएँ। उम्र मायने रख सकती है।"], bye: "सादर,", years: (n) => [n >= 12 ? `${Math.floor(n / 12)} साल` : "", n % 12 ? `${n % 12} महीने` : ""].filter(Boolean).join(" "), over: "11 साल से ज़्यादा",
  },
};

export function letter(kind: Kind, lang: Language, f: Facts): { subject: string; body: string } {
  const w = words[lang];
  if (kind === "waiting" && f.low === undefined) throw new Error("A letter with a range needs a range");
  const v: Record<string, string> = {
    client: f.client, category: f.category, priority: dateIn(f.priority, lang), month: monthIn(f.month, lang),
    cell: isDate(f.cell) ? dateIn(f.cell, lang) : f.cell === "current" ? w.current : w.unavailable,
    low: f.low === undefined ? "" : w.years(f.low), high: f.high ? w.years(f.high) : w.over,
  };
  // One pass, so a client's name with braces in it is never filled in again.
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
  return { subject: w.subject({ month: v.month }), body: [w.hello, `${w.about} ${w.table}`, ...w.body[kind], ...w.end, `${w.bye}\n${f.signer}\n${f.firm}`].map(fill).map((x, i, a) => (i === a.length - 1 ? `${w.bye}\n${f.signer}\n${f.firm}` : x)).join("\n\n") };
}
/** Everything a speaker of the language has to read before the firm can say that someone checked it. */
export const sample = (lang: Language) => kinds.map((k) => ({ kind: k, ...letter(k, lang, { client: "M. Santos", firm: "Example Law Office", signer: "A. Lawyer", category: "F4", priority: "2006-03-15", month: "2027-02", cell: k === "stopped" ? "unavailable" : "2006-03-22", low: 5, high: 27 }) }));
export const notChecked = (lang: Language) => `Nobody who speaks ${({ es: "Spanish", tl: "Tagalog", zh: "Chinese", hi: "Hindi", en: "English" } as const)[lang]} has checked this wording.`;
