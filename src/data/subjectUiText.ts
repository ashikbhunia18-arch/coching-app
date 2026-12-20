export interface SubjectUiStrings {
  back: string;
  takeExam: string;
  yourQuestion: string;
  send: string;
  trySample: string;
  filterChapters: string;
  noChapters: string;
  mcqLabel: string;
  descriptiveLabel: string;
  semesterWord: string;
  subtitle: (nativeLang: string) => string;
  subtitleBengaliLocked: string;
  placeholder: (subject: string, nativeLang: string) => string;
  placeholderBengaliLocked: string;
  voiceHint: (nativeLang: string) => string;
  voiceHintBengaliLocked: string;
  recentDoubts: (subject: string) => string;
  chapterPrompt: (chapter: string) => string;
}

const DEFAULT_EN: SubjectUiStrings = {
  back: 'Back',
  takeExam: 'Take Exam',
  yourQuestion: 'Your question',
  send: 'Send',
  trySample: 'Try a sample question',
  filterChapters: 'Filter chapters...',
  noChapters: 'No matching chapters found.',
  mcqLabel: 'MCQ',
  descriptiveLabel: 'Descriptive',
  semesterWord: 'Semester',
  subtitle: (lang) =>
    `Type any question or pick a chapter from the syllabus below. Answers and voice narration play in ${lang}.`,
  subtitleBengaliLocked:
    'যেকোনো প্রশ্ন লিখুন বা নিচের সিলেবাসের অধ্যায় বেছে নিন। উত্তর ও ভয়েস সবসময় বাংলাতেই পাবেন।',
  placeholder: (subject, lang) => `Ask anything about ${subject} in ${lang}...`,
  placeholderBengaliLocked:
    'বাংলা সিলেবাসের যেকোনো গল্প, কবিতা, নাটক বা ব্যাকরণ নিয়ে প্রশ্ন লিখুন...',
  voiceHint: (lang) => `Voice explanation plays automatically in ${lang}`,
  voiceHintBengaliLocked: 'বাংলা বিষয়ের উত্তর ও ভয়েস সবসময় বাংলাতেই হবে।',
  recentDoubts: (subject) => `Recent ${subject} doubts`,
  chapterPrompt: (chapter) =>
    `Explain "${chapter}" — key concepts, important points, and likely exam questions.`,
};

const SUBJECT_UI_MAP: Record<string, SubjectUiStrings> = {
  en: DEFAULT_EN,
  bn: {
    back: 'ফিরে যান',
    takeExam: 'পরীক্ষা দিন',
    yourQuestion: 'আপনার প্রশ্ন',
    send: 'পাঠান',
    trySample: 'একটি নমুনা প্রশ্ন চেষ্টা করুন',
    filterChapters: 'অধ্যায় খুঁজুন...',
    noChapters: 'কোনো অধ্যায় পাওয়া যায়নি।',
    mcqLabel: 'MCQ',
    descriptiveLabel: 'বর্ণনামূলক',
    semesterWord: 'সেমিস্টার',
    subtitle: (lang) =>
      `যেকোনো প্রশ্ন লিখুন বা নিচের সিলেবাসের অধ্যায় বেছে নিন। উত্তর ও ভয়েস ${lang} ভাষাতেই পাবেন।`,
    subtitleBengaliLocked:
      'যেকোনো প্রশ্ন লিখুন বা নিচের সিলেবাসের অধ্যায় বেছে নিন। উত্তর ও ভয়েস সবসময় বাংলাতেই পাবেন।',
    placeholder: (subject, lang) => `${subject} বিষয়ে ${lang} ভাষায় যেকোনো প্রশ্ন লিখুন...`,
    placeholderBengaliLocked:
      'বাংলা সিলেবাসের যেকোনো গল্প, কবিতা, নাটক বা ব্যাকরণ নিয়ে প্রশ্ন লিখুন...',
    voiceHint: (lang) => `ভয়েস ব্যাখ্যা স্বয়ংক্রিয়ভাবে ${lang} ভাষায় চলবে`,
    voiceHintBengaliLocked: 'বাংলা বিষয়ের উত্তর ও ভয়েস সবসময় বাংলাতেই হবে।',
    recentDoubts: (subject) => `সাম্প্রতিক ${subject} প্রশ্নোত্তর`,
    chapterPrompt: (chapter) =>
      `‘${chapter}’ — এই অধ্যায়/পাঠের মূল ধারণা ও গুরুত্বপূর্ণ প্রশ্নোত্তর সহজ বাংলায় বুঝিয়ে দাও।`,
  },
  hi: {
    back: 'वापस जाएं',
    takeExam: 'परीक्षा दें',
    yourQuestion: 'आपका प्रश्न',
    send: 'भेजें',
    trySample: 'एक नमूना प्रश्न आज़माएं',
    filterChapters: 'अध्याय खोजें...',
    noChapters: 'कोई मिलता-जुलता अध्याय नहीं मिला।',
    mcqLabel: 'MCQ',
    descriptiveLabel: 'वर्णनात्मक',
    semesterWord: 'सेमेस्टर',
    subtitle: (lang) =>
      `कोई भी प्रश्न लिखें या नीचे पाठ्यक्रम से अध्याय चुनें। उत्तर और वॉइस ${lang} में चलेंगे।`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `${subject} के बारे में ${lang} में कुछ भी पूछें...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `वॉइस व्याख्या अपने आप ${lang} में चलेगी`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `हाल के ${subject} प्रश्न`,
    chapterPrompt: (chapter) =>
      `"${chapter}" — मुख्य अवधारणाएँ, महत्वपूर्ण बिंदु और परीक्षा के संभावित प्रश्न सरल हिन्दी में समझाओ।`,
  },
  es: {
    back: 'Volver',
    takeExam: 'Hacer examen',
    yourQuestion: 'Tu pregunta',
    send: 'Enviar',
    trySample: 'Prueba una pregunta de ejemplo',
    filterChapters: 'Filtrar capítulos...',
    noChapters: 'No se encontraron capítulos.',
    mcqLabel: 'Opción múltiple',
    descriptiveLabel: 'Descriptivo',
    semesterWord: 'Semestre',
    subtitle: (lang) =>
      `Escribe cualquier pregunta o elige un capítulo del temario. Las respuestas y la voz estarán en ${lang}.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `Pregunta cualquier cosa sobre ${subject} en ${lang}...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `La explicación por voz se reproduce automáticamente en ${lang}`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `Dudas recientes de ${subject}`,
    chapterPrompt: (chapter) =>
      `Explica "${chapter}" — conceptos clave, puntos importantes y posibles preguntas de examen.`,
  },
  ar: {
    back: 'رجوع',
    takeExam: 'ابدأ الاختبار',
    yourQuestion: 'سؤالك',
    send: 'إرسال',
    trySample: 'جرّب سؤالًا نموذجيًا',
    filterChapters: 'تصفية الفصول...',
    noChapters: 'لم يتم العثور على فصول مطابقة.',
    mcqLabel: 'اختيار من متعدد',
    descriptiveLabel: 'مقالي',
    semesterWord: 'الفصل الدراسي',
    subtitle: (lang) =>
      `اكتب أي سؤال أو اختر فصلًا من المنهج أدناه. ستظهر الإجابات والصوت باللغة ${lang}.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `اسأل أي شيء عن ${subject} باللغة ${lang}...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `يتم تشغيل الشرح الصوتي تلقائيًا باللغة ${lang}`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `أسئلة ${subject} الأخيرة`,
    chapterPrompt: (chapter) =>
      `اشرح "${chapter}" — المفاهيم الأساسية والنقاط المهمة وأسئلة الامتحان المحتملة.`,
  },
  fr: {
    back: 'Retour',
    takeExam: 'Passer un examen',
    yourQuestion: 'Votre question',
    send: 'Envoyer',
    trySample: 'Essayez un exemple de question',
    filterChapters: 'Filtrer les chapitres...',
    noChapters: 'Aucun chapitre correspondant.',
    mcqLabel: 'QCM',
    descriptiveLabel: 'Descriptif',
    semesterWord: 'Semestre',
    subtitle: (lang) =>
      `Tapez une question ou choisissez un chapitre ci-dessous. Les réponses et la voix seront en ${lang}.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `Posez une question sur ${subject} en ${lang}...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `L'explication vocale est lue automatiquement en ${lang}`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `Questions récentes en ${subject}`,
    chapterPrompt: (chapter) =>
      `Explique "${chapter}" — concepts clés, points importants et questions probables d'examen.`,
  },
  de: {
    back: 'Zurück',
    takeExam: 'Prüfung starten',
    yourQuestion: 'Deine Frage',
    send: 'Senden',
    trySample: 'Probiere eine Beispielfrage',
    filterChapters: 'Kapitel filtern...',
    noChapters: 'Keine passenden Kapitel gefunden.',
    mcqLabel: 'Multiple Choice',
    descriptiveLabel: 'Ausführlich',
    semesterWord: 'Semester',
    subtitle: (lang) =>
      `Gib eine Frage ein oder wähle ein Kapitel unten. Antworten und Sprachausgabe erfolgen auf ${lang}.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `Stelle eine Frage zu ${subject} auf ${lang}...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `Die Spracherklärung wird automatisch auf ${lang} abgespielt`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `Letzte ${subject}-Fragen`,
    chapterPrompt: (chapter) =>
      `Erkläre "${chapter}" — Kernbegriffe, wichtige Punkte und mögliche Prüfungsfragen.`,
  },
  pt: {
    back: 'Voltar',
    takeExam: 'Fazer prova',
    yourQuestion: 'Sua pergunta',
    send: 'Enviar',
    trySample: 'Experimente uma pergunta de exemplo',
    filterChapters: 'Filtrar capítulos...',
    noChapters: 'Nenhum capítulo encontrado.',
    mcqLabel: 'Múltipla escolha',
    descriptiveLabel: 'Discursivo',
    semesterWord: 'Semestre',
    subtitle: (lang) =>
      `Digite qualquer pergunta ou escolha um capítulo abaixo. Respostas e voz em ${lang}.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `Pergunte qualquer coisa sobre ${subject} em ${lang}...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `A explicação por voz toca automaticamente em ${lang}`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `Dúvidas recentes de ${subject}`,
    chapterPrompt: (chapter) =>
      `Explique "${chapter}" — conceitos-chave, pontos importantes e possíveis questões de prova.`,
  },
  ru: {
    back: 'Назад',
    takeExam: 'Пройти тест',
    yourQuestion: 'Ваш вопрос',
    send: 'Отправить',
    trySample: 'Попробуйте пример вопроса',
    filterChapters: 'Поиск глав...',
    noChapters: 'Подходящие главы не найдены.',
    mcqLabel: 'Тест',
    descriptiveLabel: 'Развёрнутый',
    semesterWord: 'Семестр',
    subtitle: (lang) =>
      `Введите любой вопрос или выберите главу ниже. Ответы и озвучка будут на языке: ${lang}.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `Спросите что угодно о ${subject} (${lang})...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `Голосовое объяснение автоматически воспроизводится (${lang})`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `Недавние вопросы: ${subject}`,
    chapterPrompt: (chapter) =>
      `Объясни «${chapter}» — основные понятия, важные моменты и возможные экзаменационные вопросы.`,
  },
  ja: {
    back: '戻る',
    takeExam: 'テストを受ける',
    yourQuestion: 'あなたの質問',
    send: '送信',
    trySample: 'サンプルの質問を試す',
    filterChapters: '章を検索...',
    noChapters: '一致する章が見つかりません。',
    mcqLabel: '選択式',
    descriptiveLabel: '記述式',
    semesterWord: '学期',
    subtitle: (lang) =>
      `質問を入力するか下のシラバスから章を選んでください。回答と音声は${lang}で再生されます。`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `${subject}について${lang}で何でも質問してください...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `音声解説は自動的に${lang}で再生されます`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `最近の${subject}の質問`,
    chapterPrompt: (chapter) =>
      `「${chapter}」の重要な概念、ポイント、試験によく出る問題を分かりやすく説明してください。`,
  },
  ko: {
    back: '뒤로',
    takeExam: '시험 보기',
    yourQuestion: '질문 입력',
    send: '보내기',
    trySample: '예시 질문 시도하기',
    filterChapters: '단원 검색...',
    noChapters: '일치하는 단원이 없습니다.',
    mcqLabel: '객관식',
    descriptiveLabel: '서술형',
    semesterWord: '학기',
    subtitle: (lang) =>
      `질문을 입력하거나 아래 단원을 선택하세요. 답변과 음성은 ${lang}로 제공됩니다.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `${subject}에 대해 ${lang}로 무엇이든 물어보세요...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `음성 설명이 자동으로 ${lang}로 재생됩니다`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `최근 ${subject} 질문`,
    chapterPrompt: (chapter) =>
      `"${chapter}"의 핵심 개념, 중요 포인트, 시험에 나올 만한 문제를 쉽게 설명해 주세요.`,
  },
  zh: {
    back: '返回',
    takeExam: '参加测验',
    yourQuestion: '你的问题',
    send: '发送',
    trySample: '试试示例问题',
    filterChapters: '筛选章节...',
    noChapters: '未找到匹配的章节。',
    mcqLabel: '选择题',
    descriptiveLabel: '简答题',
    semesterWord: '学期',
    subtitle: (lang) => `输入任何问题或从下方课程大纲中选择章节。回答和语音将使用${lang}。`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `用${lang}提出关于${subject}的任何问题...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `语音讲解将自动以${lang}播放`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `最近的${subject}问题`,
    chapterPrompt: (chapter) => `请详细解释“${chapter}”的核心概念、重点内容以及常见考试题。`,
  },
  ta: {
    back: 'பின்செல்க',
    takeExam: 'தேர்வு எழுது',
    yourQuestion: 'உங்கள் கேள்வி',
    send: 'அனுப்பு',
    trySample: 'மாதிரி கேள்வியை முயற்சிக்கவும்',
    filterChapters: 'பாடங்களைத் தேடு...',
    noChapters: 'பொருத்தமான பாடங்கள் இல்லை.',
    mcqLabel: 'MCQ',
    descriptiveLabel: 'விவரிப்பு',
    semesterWord: 'பருவம்',
    subtitle: (lang) =>
      `எந்தக் கேள்வியையும் தட்டச்சு செய்யவும் அல்லது கீழேயுள்ள பாடத்தைத் தேர்ந்தெடுக்கவும். பதிலும் குரலும் ${lang} மொழியில் வரும்.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `${subject} பற்றி ${lang} மொழியில் எதையும் கேளுங்கள்...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `குரல் விளக்கம் தானாகவே ${lang} மொழியில் இயங்கும்`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `சமீபத்திய ${subject} கேள்விகள்`,
    chapterPrompt: (chapter) =>
      `"${chapter}" — முக்கிய கருத்துக்கள் மற்றும் தேர்வுக்கு முக்கியமான கேள்விகளை எளிதாக விளக்கவும்.`,
  },
  te: {
    back: 'వెనుకకు',
    takeExam: 'పరీక్ష రాయండి',
    yourQuestion: 'మీ ప్రశ్న',
    send: 'పంపండి',
    trySample: 'నమూనా ప్రశ్నను ప్రయత్నించండి',
    filterChapters: 'అధ్యాయాలను శోధించండి...',
    noChapters: 'సరిపోయే అధ్యాయాలు కనుగొనబడలేదు.',
    mcqLabel: 'MCQ',
    descriptiveLabel: 'వివరణాత్మక',
    semesterWord: 'సెమిస్టర్',
    subtitle: (lang) =>
      `ఏదైనా ప్రశ్న టైప్ చేయండి లేదా క్రింది సిలబస్ నుండి అధ్యాయాన్ని ఎంచుకోండి. సమాధానాలు మరియు వాయిస్ ${lang}లో వస్తాయి.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `${subject} గురించి ${lang}లో ఏదైనా అడగండి...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `వాయిస్ వివరణ ఆటోమేటిక్‌గా ${lang}లో ప్లే అవుతుంది`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `ఇటీవలి ${subject} సందేహాలు`,
    chapterPrompt: (chapter) =>
      `"${chapter}" — ముఖ్యమైన భావనలు, పాయింట్లు మరియు పరీక్ష ప్రశ్నలను సులభంగా వివరించండి.`,
  },
  mr: {
    back: 'मागे जा',
    takeExam: 'परीक्षा द्या',
    yourQuestion: 'तुमचा प्रश्न',
    send: 'पाठवा',
    trySample: 'एक नमुना प्रश्न वापरून पहा',
    filterChapters: 'प्रकरणे शोधा...',
    noChapters: 'कोणतेही जुळणारे प्रकरण आढळले नाही.',
    mcqLabel: 'MCQ',
    descriptiveLabel: 'वर्णनात्मक',
    semesterWord: 'सत्र',
    subtitle: (lang) =>
      `कोणताही प्रश्न लिहा किंवा खालील अभ्यासक्रमातून प्रकरण निवडा. उत्तरे आणि आवाज ${lang} मध्ये असतील.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `${subject} बद्दल ${lang} मध्ये काहीही विचारा...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `आवाजातील स्पष्टीकरण आपोआप ${lang} मध्ये सुरू होईल`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `अलीकडील ${subject} प्रश्न`,
    chapterPrompt: (chapter) =>
      `"${chapter}" — मुख्य संकल्पना, महत्त्वाचे मुद्दे आणि संभाव्य परीक्षेतील प्रश्न सोप्या भाषेत समजावून सांगा.`,
  },
  ur: {
    back: 'واپس',
    takeExam: 'امتحان دیں',
    yourQuestion: 'آپ کا سوال',
    send: 'بھیجیں',
    trySample: 'نمونہ سوال آزمائیں',
    filterChapters: 'اسباق تلاش کریں...',
    noChapters: 'کوئی مماثل سبق نہیں ملا۔',
    mcqLabel: 'MCQ',
    descriptiveLabel: 'تفصیلی',
    semesterWord: 'سمسٹر',
    subtitle: (lang) =>
      `کوئی بھی سوال لکھیں یا نیچے نصاب سے سبق منتخب کریں۔ جوابات اور آواز ${lang} میں ہوں گے۔`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `${subject} کے بارے میں ${lang} میں کچھ بھی پوچھیں...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `آواز کی وضاحت خود بخود ${lang} میں چلے گی`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `${subject} کے حالیہ سوالات`,
    chapterPrompt: (chapter) =>
      `"${chapter}" — اہم تصورات، ضروری نکات اور ممکنہ امتحانی سوالات آسان زبان میں سمجھائیں۔`,
  },
  it: {
    back: 'Indietro',
    takeExam: 'Fai esame',
    yourQuestion: 'La tua domanda',
    send: 'Invia',
    trySample: 'Prova una domanda di esempio',
    filterChapters: 'Filtra capitoli...',
    noChapters: 'Nessun capitolo corrispondente.',
    mcqLabel: 'Scelta multipla',
    descriptiveLabel: 'Descrittivo',
    semesterWord: 'Semestre',
    subtitle: (lang) =>
      `Scrivi qualsiasi domanda o scegli un capitolo qui sotto. Risposte e voce saranno in ${lang}.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `Chiedi qualsiasi cosa su ${subject} in ${lang}...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `La spiegazione vocale viene riprodotta automaticamente in ${lang}`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `Domande recenti di ${subject}`,
    chapterPrompt: (chapter) =>
      `Spiega "${chapter}" — concetti chiave, punti importanti e possibili domande d'esame.`,
  },
  tr: {
    back: 'Geri',
    takeExam: 'Sınava Gir',
    yourQuestion: 'Sorunuz',
    send: 'Gönder',
    trySample: 'Örnek bir soru deneyin',
    filterChapters: 'Bölüm filtrele...',
    noChapters: 'Eşleşen bölüm bulunamadı.',
    mcqLabel: 'Çoktan seçmeli',
    descriptiveLabel: 'Açık uçlu',
    semesterWord: 'Dönem',
    subtitle: (lang) =>
      `Herhangi bir soru yazın veya aşağıdan bir bölüm seçin. Yanıtlar ve seslendirme ${lang} dilinde olacak.`,
    subtitleBengaliLocked: DEFAULT_EN.subtitleBengaliLocked,
    placeholder: (subject, lang) => `${subject} hakkında ${lang} dilinde her şeyi sorun...`,
    placeholderBengaliLocked: DEFAULT_EN.placeholderBengaliLocked,
    voiceHint: (lang) => `Sesli açıklama otomatik olarak ${lang} dilinde oynatılır`,
    voiceHintBengaliLocked: DEFAULT_EN.voiceHintBengaliLocked,
    recentDoubts: (subject) => `Son ${subject} soruları`,
    chapterPrompt: (chapter) =>
      `"${chapter}" konusunu — temel kavramlar, önemli noktalar ve muhtemel sınav sorularıyla açıkla.`,
  },
};

const BENGALI_SUBJECT_NAMES: Record<string, string> = {
  English: 'ইংরেজি (English)',
  Geography: 'ভূগোল (Geography)',
  History: 'ইতিহাস (History)',
  Mathematics: 'গণিত (Mathematics)',
  'Applied Mathematics': 'ফলিত গণিত (Applied Mathematics)',
  Physics: 'পদার্থবিদ্যা (Physics)',
  Chemistry: 'রসায়ন (Chemistry)',
  Biology: 'জীববিজ্ঞান (Biology)',
  'Biological Science': 'জীববিজ্ঞান (Biological Science)',
  'Physical Science': 'ভৌত বিজ্ঞান (Physical Science)',
  'Life Science': 'জীবন বিজ্ঞান (Life Science)',
  Science: 'বিজ্ঞান (Science)',
  'Political Science': 'রাষ্ট্রবিজ্ঞান (Political Science)',
  Philosophy: 'দর্শন (Philosophy)',
  Education: 'শিক্ষাবিজ্ঞান (Education)',
  Sociology: 'সমাজবিদ্যা (Sociology)',
  Sanskrit: 'সংস্কৃত (Sanskrit)',
  Economics: 'অর্থনীতি (Economics)',
  Psychology: 'মনোবিজ্ঞান (Psychology)',
  Nutrition: 'পুষ্টিবিজ্ঞান (Nutrition)',
  'Environmental Studies': 'পরিবেশবিদ্যা (Environmental Studies)',
  'Computer Science': 'কম্পিউটার বিজ্ঞান (Computer Science)',
  Statistics: 'পরিসংখ্যান (Statistics)',
  Accountancy: 'হিসাবশাস্ত্র (Accountancy)',
  'Business Studies': 'কারবারী বিদ্যা (Business Studies)',
  'Costing & Taxation': 'ব্যয় ও করবিধি (Costing & Taxation)',
  'Commercial Law': 'বাণিজ্যিক আইন (Commercial Law)',
  'Modern Computer Application': 'কম্পিউটার অ্যাপ্লিকেশন',
  Biotechnology: 'জৈবপ্রযুক্তি (Biotechnology)',
  'Home Management': 'গৃহ ব্যবস্থাপনা',
};

const HINDI_SUBJECT_NAMES: Record<string, string> = {
  English: 'अंग्रेज़ी (English)',
  Geography: 'भूगोल (Geography)',
  History: 'इतिहास (History)',
  Mathematics: 'गणित (Mathematics)',
  'Applied Mathematics': 'अनुप्रयुक्त गणित',
  Physics: 'भौतिक विज्ञान (Physics)',
  Chemistry: 'रसायन विज्ञान (Chemistry)',
  Biology: 'जीव विज्ञान (Biology)',
  'Biological Science': 'जीव विज्ञान (Biological Science)',
  'Physical Science': 'भौतिक विज्ञान (Physical Science)',
  'Life Science': 'जीवन विज्ञान (Life Science)',
  Science: 'विज्ञान (Science)',
  'Political Science': 'राजनीति विज्ञान (Political Science)',
  Philosophy: 'दर्शनशास्त्र (Philosophy)',
  Education: 'शिक्षाशास्त्र (Education)',
  Sociology: 'समाजशास्त्र (Sociology)',
  Sanskrit: 'संस्कृत (Sanskrit)',
  Economics: 'अर्थशास्त्र (Economics)',
  Psychology: 'मनोविज्ञान (Psychology)',
  Nutrition: 'पोषण विज्ञान (Nutrition)',
  'Environmental Studies': 'पर्यावरण अध्ययन (EVS)',
  'Computer Science': 'कंप्यूटर विज्ञान (Computer Science)',
  Statistics: 'सांख्यिकी (Statistics)',
  Accountancy: 'लेखाशास्त्र (Accountancy)',
  'Business Studies': 'व्यवसाय अध्ययन (Business Studies)',
};

export function getSubjectUiStrings(langCode: string): SubjectUiStrings {
  return SUBJECT_UI_MAP[langCode] || DEFAULT_EN;
}

export function getLocalizedSubjectName(subject: string, langCode: string): string {
  if (langCode === 'bn' && BENGALI_SUBJECT_NAMES[subject]) {
    return BENGALI_SUBJECT_NAMES[subject];
  }
  if (langCode === 'hi' && HINDI_SUBJECT_NAMES[subject]) {
    return HINDI_SUBJECT_NAMES[subject];
  }
  return subject;
}
