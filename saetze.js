// Die 30 Sätze – in Lernreihenfolge (die wichtigsten zuerst).
//   ko = Koreanisch, de = Deutsch, c = Situation
//   w  = Bausteine [Koreanisch, Bedeutung] – zusammen ergeben sie genau den Satz (ohne Satzzeichen)
//   wl = wörtliche Übersetzung (optional), n = kurzer Tipp
// Bitte die Reihenfolge nicht umsortieren, sobald gelernt wird – der Fortschritt hängt an der Position (1–30).
// Das Bild zu jedem Satz steht in bilder.js unter derselben Nummer.

const SAETZE = [
  { ko: "안녕하세요.", de: "Hallo! / Guten Tag.", c: "Grundlagen",
    w: [["안녕", "Frieden, Wohlergehen"], ["하세요", "sind Sie? (höflich)"]],
    wl: "Sind Sie wohlauf?", n: "Passt immer – zu jeder Tageszeit, zu jedem." },

  { ko: "감사합니다.", de: "Vielen Dank.", c: "Grundlagen",
    w: [["감사", "Dank"], ["합니다", "mache ich (förmlich)"]],
    n: "Höflich und passt überall. Etwas lockerer, z. B. unter Gleichaltrigen: 고마워요." },

  { ko: "네, 좋아요.", de: "Ja, gerne!", c: "Grundlagen",
    w: [["네", "ja"], ["좋아요", "ist gut"]],
    wl: "Ja, ist gut.", n: "Die perfekte Antwort auf fast jede Einladung." },

  { ko: "아니요, 괜찮아요.", de: "Nein danke, passt schon.", c: "Grundlagen",
    w: [["아니요", "nein"], ["괜찮아요", "ist in Ordnung"]],
    n: "Höfliches Nein – z. B. wenn dir noch mehr Essen angeboten wird." },

  { ko: "죄송합니다.", de: "Entschuldigung. / Es tut mir leid.", c: "Grundlagen",
    w: [["죄송", "Bedauern"], ["합니다", "empfinde ich (förmlich)"]],
    n: "Sehr höflich – so immer zu Älteren, z. B. den Schwiegereltern. Unter Gleichaltrigen reicht 미안해요." },

  { ko: "잘 먹겠습니다.", de: "Danke für das Essen! (vor dem Essen)", c: "Familie",
    w: [["잘", "gut"], ["먹겠습니다", "werde ich essen (förmlich)"]],
    wl: "Ich werde gut essen.", n: "Vor dem ersten Bissen – zu der Person, die gekocht hat oder einlädt. Oft die Antwort auf 맛있게 드세요! – Guten Appetit!" },

  { ko: "맛있어요!", de: "Lecker!", c: "Essen",
    w: [["맛", "Geschmack"], ["있어요", "ist da"]],
    wl: "Geschmack ist da!", n: "Freut jeden, der gekocht hat. Noch mehr Lob: 정말 맛있어요! – Wirklich lecker!" },

  { ko: "이거 주세요.", de: "Das hier, bitte.", c: "Essen",
    w: [["이거", "das hier"], ["주세요", "geben Sie bitte"]],
    n: "Dabei einfach auf die Sache zeigen – klappt in jedem Laden und Restaurant." },

  { ko: "저기요!", de: "Entschuldigung! (um jemanden zu rufen)", c: "Essen",
    w: [["저기", "dort"], ["요", "(höflich)"]],
    wl: "Hallo, Sie dort!", n: "So ruft man in Korea die Bedienung – ruhig laut, dabei die Hand heben. Im Restaurant hört man auch oft 여기요!" },

  { ko: "잘 모르겠어요.", de: "Das weiß ich leider nicht.", c: "Verständigung",
    w: [["잘", "gut"], ["모르겠어요", "weiß ich nicht"]],
    wl: "Ich weiß es nicht gut.", n: "Klingt weicher als nur 몰라요. Nicht verstanden? Dann lieber: 다시 한번 말씀해 주세요." },

  { ko: "네, 알겠어요.", de: "Ja, verstanden! / Alles klar.", c: "Verständigung",
    w: [["네", "ja"], ["알겠어요", "verstanden"]],
    n: "Zeigt, dass du verstanden hast – oder es gleich machst. Zu den Schwiegereltern noch respektvoller: 네, 알겠습니다." },

  { ko: "화장실이 어디예요?", de: "Wo ist die Toilette?", c: "Unterwegs",
    w: [["화장실이", "die Toilette (이: Subjekt)"], ["어디", "wo"], ["예요", "ist"]],
    n: "Mit „… 어디예요?“ fragst du nach jedem Ort: 역이 어디예요? – Wo ist der Bahnhof?" },

  { ko: "잘 먹었습니다.", de: "Danke für das Essen! (nach dem Essen)", c: "Familie",
    w: [["잘", "gut"], ["먹었습니다", "habe ich gegessen (förmlich)"]],
    wl: "Ich habe gut gegessen.", n: "Nach dem Essen – auch beim Gehen im Restaurant. Das Gegenstück zu 잘 먹겠습니다." },

  { ko: "얼마예요?", de: "Wie viel kostet es?", c: "Unterwegs",
    w: [["얼마", "wie viel"], ["예요", "ist es"]],
    n: "Mit Zeigen: 이거 얼마예요? – Wie viel kostet das hier?" },

  { ko: "만나서 반가워요.", de: "Schön, dich kennenzulernen.", c: "Smalltalk",
    w: [["만나서", "weil wir uns treffen"], ["반가워요", "freue ich mich"]],
    n: "Beim ersten Treffen. Bei Älteren, z. B. Changs Verwandten, noch höflicher: 처음 뵙겠습니다." },

  { ko: "저는 독일 사람이에요.", de: "Ich bin Deutsche.", c: "Smalltalk",
    w: [["저는", "ich (höflich)"], ["독일", "Deutschland"], ["사람", "Mensch"], ["이에요", "bin (nach Vokal: 예요)"]],
    wl: "Ich bin ein Deutschland-Mensch.", n: "Antwort auf 어느 나라 사람이에요? – Woher kommst du? Mit jedem Land: 한국 사람 – Koreaner/in." },

  { ko: "한국어를 조금 해요.", de: "Ich spreche ein bisschen Koreanisch.", c: "Smalltalk",
    w: [["한국어를", "Koreanisch (를: Objekt)"], ["조금", "ein bisschen"], ["해요", "mache, spreche"]],
    n: "Die ehrliche Antwort auf „Sprechen Sie Koreanisch?“ – meistens gibt’s ein Lächeln dafür." },

  { ko: "다시 한번 말씀해 주세요.", de: "Sagen Sie das bitte noch einmal.", c: "Verständigung",
    w: [["다시", "wieder"], ["한번", "einmal"], ["말씀해", "sagen (respektvoll)"], ["주세요", "Sie bitte"]],
    n: "Dein Rettungssatz, wenn es zu schnell ging – respektvoll, passt auch zu Älteren." },

  { ko: "안녕히 가세요.", de: "Tschüss! (zu jemandem, der geht)", c: "Grundlagen",
    w: [["안녕히", "in Frieden"], ["가세요", "gehen Sie"]],
    wl: "Gehen Sie in Frieden.", n: "Du bleibst, die andere Person geht. Gehen beide, sagen beide 안녕히 가세요." },

  { ko: "배불러요.", de: "Ich bin satt.", c: "Familie",
    w: [["배", "Bauch"], ["불러요", "ist voll"]],
    wl: "Der Bauch ist voll.", n: "Rettet dich, wenn nachgelegt wird. Mit Nachdruck: 너무 배불러요! – Ich bin so satt!" },

  { ko: "이게 뭐예요?", de: "Was ist das?", c: "Verständigung",
    w: [["이게", "das hier"], ["뭐", "was"], ["예요", "ist"]],
    n: "Der schnellste Weg zu neuen Wörtern – einfach fragen!" },

  { ko: "천천히 말씀해 주세요.", de: "Sprechen Sie bitte langsamer.", c: "Verständigung",
    w: [["천천히", "langsam"], ["말씀해", "sprechen (respektvoll)"], ["주세요", "Sie bitte"]],
    n: "Die meisten machen das gern – und freuen sich, dass du Koreanisch lernst." },

  { ko: "사랑해요.", de: "Ich liebe dich.", c: "Familie",
    w: [["사랑", "Liebe"], ["해요", "tue (→ lieben)"]],
    n: "Am besten jeden Tag üben – zum Beispiel mit Chang." },

  { ko: "잠깐만요.", de: "Moment bitte! / Darf ich mal durch?", c: "Unterwegs",
    w: [["잠깐", "kurz"], ["만요", "nur (höflich)"]],
    n: "Auch im vollen Bus oder in der U-Bahn, wenn du durchwillst." },

  { ko: "안녕히 계세요.", de: "Tschüss! (wenn du selbst gehst)", c: "Grundlagen",
    w: [["안녕히", "in Frieden"], ["계세요", "bleiben Sie"]],
    wl: "Bleiben Sie in Frieden.", n: "Du gehst, die anderen bleiben." },

  { ko: "도와드릴까요?", de: "Soll ich helfen?", c: "Familie",
    w: [["도와", "helfen"], ["드릴까요", "soll ich (für Sie)?"]],
    n: "Bei den Schwiegereltern Gold wert: 어머님, 도와드릴까요? (어머님 = Schwiegermutter, 아버님 = Schwiegervater)" },

  { ko: "진짜요?", de: "Wirklich?", c: "Smalltalk",
    w: [["진짜", "echt"], ["요", "(höflich)"]],
    n: "Für alles Überraschende. Zu Älteren etwas feiner: 정말요?" },

  { ko: "배고파요.", de: "Ich habe Hunger.", c: "Familie",
    w: [["배", "Bauch"], ["고파요", "ist hungrig"]],
    wl: "Der Bauch ist hungrig.", n: "Das Gegenstück zu 배불러요." },

  { ko: "계산해 주세요.", de: "Ich möchte bitte zahlen.", c: "Essen",
    w: [["계산", "Rechnung"], ["해", "machen"], ["주세요", "Sie bitte"]],
    wl: "Bitte machen Sie die Rechnung.", n: "In Korea zahlt man meist vorne an der Kasse – Trinkgeld ist nicht üblich." },

  { ko: "안녕히 주무세요.", de: "Gute Nacht! (zu Älteren)", c: "Familie",
    w: [["안녕히", "in Frieden"], ["주무세요", "schlafen Sie"]],
    wl: "Schlafen Sie wohl.", n: "Zu den Schwiegereltern vor dem Schlafengehen. Zu Chang: 잘 자요. Am Morgen: 안녕히 주무셨어요?" },
];
