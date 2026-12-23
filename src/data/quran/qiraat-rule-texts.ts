/* The general rules of recitation in the Qira'at Atlas: what each rule is, what
   its ways are called, and where al-Nashr has it. Written by hand.

   Which verses a rule applies to, and who reads which way there, is worked out
   by scripts/quran/lib/rules/ and stored in src/data/quran/qiraat-rules/ under
   the same ids. test:lib checks that every id, way and note there is named here
   and the other way around.

   `cite` is volume:pages of al-Ḍabbāʿ's edition of al-Nashr. */

export interface RuleText {
  id: string;
  name: string;
  ar: string;
  text: string;
  cite: string;
  /** What each way of reading is called, in the order they are listed. */
  ways: Record<string, string>;
  /** What sets some of the places apart, by the key stored with the place. */
  notes?: Record<string, string>;
}

export interface RuleChapter {
  id: string;
  name: string;
  ar: string;
  text: string;
  rules: RuleText[];
}

export const RULE_CHAPTERS: readonly RuleChapter[] = [
  {
    id: 'between-surahs',
    name: 'Between one surah and the next',
    ar: 'بين السورتين',
    text: 'What is said when a reciter goes on from the end of one surah to the start of the next.',
    rules: [
      {
        id: 'basmala', name: 'The basmala between two surahs', ar: 'البسملة بين السورتين', cite: '1:259–270',
        text: 'Some say the basmala between two surahs. Others go straight on, or halt for a moment without taking a breath. No one says it between surahs 8 and 9. When a recitation begins at the start of any other surah, everyone says it.',
        ways: { basmala: 'The basmala is said', joined: 'The surahs are joined without it', pause: 'A short halt without it' },
        notes: { four: 'Before surahs 75, 83, 90 and 104, some who halt elsewhere say the basmala, and some who join elsewhere halt.' },
      },
      {
        id: 'takbir', name: 'The takbīr in the last surahs', ar: 'التكبير', cite: '2:405–430',
        text: 'In the Meccan practice “Allāhu akbar” is said between the short surahs at the end of the Qur’an. Some begin it at the start of surah 93 and others at its end. Some stop at the start of surah 114 and others at its end. By some routes al-Bazzī puts “lā ilāha illā Allāh” before it. Some say it for every reader when they complete the Qur’an.',
        ways: { none: 'No takbīr', takbir: '“Allāhu akbar” is said' },
      },
    ],
  },
  {
    id: 'pronouns',
    name: 'Pronouns',
    ar: 'الضمائر',
    text: 'The vowels of “him,” “them,” “you,” “he,” “she” and “I.” The meaning is the same in every form.',
    rules: [
      {
        id: 'alayhum', name: 'ʿAlayhim, ilayhim, ladayhim', ar: 'عليهم وإليهم ولديهم', cite: '1:272–274',
        text: 'In “upon them,” “to them” and “with them” the hāʾ takes an i after the yāʾ, or keeps the u of hum. Yaʿqūb does the same with the feminine and the dual, as in ʿalayhunna and ʿalayhumā.',
        ways: { i: 'With i: ʿalayhim', u: 'With u: ʿalayhum' },
      },
      {
        id: 'hum-after-ya', name: 'The pronoun after any other still yāʾ', ar: 'ضم الهاء بعد الياء الساكنة', cite: '1:272–274',
        text: 'Yaʿqūb keeps the u of the pronoun after every yāʾ that has no vowel, as in fīhum and yuzakkīhum.',
        ways: { i: 'With i: fīhim', u: 'With u: fīhum' },
      },
      {
        id: 'hum-fallen-ya', name: 'The pronoun where the yāʾ has dropped', ar: 'ضم الهاء عند سقوط الياء', cite: '1:272–274',
        text: 'Where grammar has dropped the yāʾ before the pronoun, as in fa-ātihim, Ruways still reads it with u, and in four of the places is reported both ways. All read 8:16, wa-man yuwallihim, with i.',
        ways: { i: 'With i', u: 'With u' },
      },
      {
        id: 'mim', name: 'The plural mīm', ar: 'صلة ميم الجمع', cite: '1:273–274',
        text: 'The mīm that ends “them” and “you” in the plural is read without a vowel, or with a long ū, as in ʿalayhimū. This is when going on to a letter that has a vowel. Everyone stops on it without a vowel.',
        ways: { plain: 'No vowel on the mīm', long: 'A long ū after the mīm' },
      },
      {
        id: 'mim-hamza', name: 'The plural mīm before a hamza', ar: 'ميم الجمع قبل همزة القطع', cite: '1:273–274',
        text: 'Warsh joins those who add the long ū where the next word begins with a hamza.',
        ways: { plain: 'No vowel on the mīm', long: 'A long ū after the mīm' },
      },
      {
        id: 'mim-joined', name: 'The pronoun -him before a still letter', ar: 'هم قبل الساكن', cite: '1:274',
        text: 'Before a letter that has no vowel the mīm of “them” must take one. After an i or a yāʾ the readers differ over both its vowel and that of the hāʾ. Everyone returns to a mīm without a vowel when stopping.',
        ways: { imu: 'himu', imi: 'himi', umu: 'humu' },
      },
      {
        id: 'ha', name: 'The pronoun -hu, -hi after a still letter', ar: 'هاء الكناية', cite: '1:304–305',
        text: 'After a letter without a vowel Ibn Kathīr lengthens the vowel of “him” or “it,” as in fīhī and minhū. After a vowel everyone lengthens it, and before a still letter no one does. The words over which the readers differ one by one are listed among the words of their verses.',
        ways: { short: 'Short', long: 'Long' },
      },
      {
        id: 'huwa', name: 'Huwa and hiya after wa-, fa- or la-', ar: 'وهو وهي', cite: '2:209',
        text: 'After one of these particles “he” and “she” keep the vowel of the hāʾ, or lose it: wa-hwa, wa-hya.',
        ways: { full: 'With the vowel: wa-huwa', still: 'Without it: wa-hwa' },
      },
      {
        id: 'ana', name: 'Anā before a hamza', ar: 'أنا قبل الهمزة', cite: '2:231',
        text: 'The alif that ends “I” is written but not sounded when going on. Before a hamza the readers of Medina sound it. Before a hamza with i only Qālūn does, by some routes. Everyone sounds it when stopping.',
        ways: { short: 'Short: ana', long: 'Long: anā' },
      },
    ],
  },
  {
    id: 'merging',
    name: 'Merging one letter into the next',
    ar: 'الإدغام',
    text: 'A letter is absorbed into the one after it, so that the two are said as one doubled letter. It is called great where the first letter had a vowel, and small where it had none.',
    rules: [
      {
        id: 'great', name: 'The great assimilation', ar: 'الإدغام الكبير بين كلمتين', cite: '1:274–303',
        text: 'The last letter of a word loses its vowel and merges into the first letter of the next, when they are the same letter or close in sound. Abū ʿAmr is known for it, mostly through al-Sūsī, and some routes give it for Yaʿqūb throughout. Ḥamza has it in a few places that are named one by one.',
        ways: { apart: 'Both letters sounded', merged: 'Merged' },
        notes: { disputed: 'Those who merge disagree over this one.' },
      },
      {
        id: 'great-inside', name: 'The great assimilation inside a word', ar: 'الإدغام الكبير في كلمة', cite: '1:286',
        text: 'Inside a word the qāf merges into the kāf of “you” in the plural, as in khalaqkkum for khalaqakum, and the two kāfs merge in manāsikakum and salakakum.',
        ways: { apart: 'Both letters sounded', merged: 'Merged' },
        notes: { disputed: 'Those who merge disagree over this one.' },
      },
      {
        id: 'great-yaqub', name: 'Two verbs that begin with two tāʾs', ar: 'تتمارى وتتفكروا', cite: '1:300–303',
        text: 'The two tāʾs merge only when going on from the word before. A recitation that starts from the verb sounds both.',
        ways: { apart: 'Both letters sounded', merged: 'Merged' },
      },
      {
        id: 'tamanna', name: 'Taʾmannā in 12:11', ar: 'تأمنا', cite: '1:303–304',
        text: 'The word stands for taʾmanunā, “you trust us.” All but Abū Jaʿfar leave a sign of the lost u, either by rounding the lips or by a trace of the vowel.',
        ways: { signed: 'With a sign of the u', merged: 'Merged outright' },
      },
      {
        id: 'idh', name: 'The dhāl of idh', ar: 'ذال إذ', cite: '2:2–3',
        text: 'Before tāʾ, jīm, dāl, zāy, sīn or ṣād.',
        ways: { apart: 'Dhāl sounded', merged: 'Merged' },
      },
      {
        id: 'qad', name: 'The dāl of qad', ar: 'دال قد', cite: '2:3–4',
        text: 'Before jīm, dhāl, zāy, sīn, shīn, ṣād, ḍād or ẓāʾ.',
        ways: { apart: 'Dāl sounded', merged: 'Merged' },
      },
      {
        id: 'ta', name: 'The tāʾ of a feminine verb', ar: 'تاء التأنيث', cite: '2:4–6',
        text: 'Before thāʾ, jīm, zāy, sīn, ṣād or ẓāʾ.',
        ways: { apart: 'Tāʾ sounded', merged: 'Merged' },
      },
      {
        id: 'hal-bal', name: 'The lām of hal and bal', ar: 'لام هل وبل', cite: '2:6–8',
        text: 'Before tāʾ, thāʾ, zāy, sīn, ḍād, ṭāʾ, ẓāʾ or nūn. In 4:155 Ḥamza is reported both ways.',
        ways: { apart: 'Lām sounded', merged: 'Merged' },
      },
      {
        id: 'ba-fa', name: 'Bāʾ into fāʾ', ar: 'الباء في الفاء', cite: '2:8–10',
        text: 'In five places, as in yaghlib fa-sawfa.',
        ways: { apart: 'Bāʾ sounded', merged: 'Merged' },
      },
      {
        id: 'ba-mim', name: 'Bāʾ into mīm', ar: 'الباء في الميم', cite: '2:10–12',
        text: 'In yuʿadhdhib man (2:284), for those who read the verb without a final vowel, and irkab maʿanā (11:42).',
        ways: { apart: 'Bāʾ sounded', merged: 'Merged' },
      },
      {
        id: 'fa-ba', name: 'Fāʾ into bāʾ', ar: 'الفاء في الباء', cite: '2:12',
        text: 'Only in nakhsif bihim (34:9).',
        ways: { apart: 'Fāʾ sounded', merged: 'Merged' },
      },
      {
        id: 'ra-lam', name: 'Rāʾ into lām', ar: 'الراء في اللام', cite: '2:12–13',
        text: 'Where the rāʾ has no vowel, as in naghfir lakum.',
        ways: { apart: 'Rāʾ sounded', merged: 'Merged' },
      },
      {
        id: 'lam-dhal', name: 'Lām into dhāl', ar: 'اللام في الذال', cite: '2:13',
        text: 'In yafʿal dhālika, wherever the verb has no final vowel.',
        ways: { apart: 'Lām sounded', merged: 'Merged' },
      },
      {
        id: 'dal-tha', name: 'Dāl into thāʾ', ar: 'الدال في الثاء', cite: '2:13',
        text: 'In yurid thawāb, twice in 3:145.',
        ways: { apart: 'Dāl sounded', merged: 'Merged' },
      },
      {
        id: 'tha-dhal', name: 'Thāʾ into dhāl', ar: 'الثاء في الذال', cite: '2:13–15',
        text: 'In yalhath dhālika (7:176).',
        ways: { apart: 'Thāʾ sounded', merged: 'Merged' },
      },
      {
        id: 'before-ta', name: 'Dhāl or thāʾ before the tāʾ of a verb', ar: 'الذال والثاء في التاء', cite: '2:15–17',
        text: 'In akhadhtu and its forms, ʿudhtu, nabadhtuhā, labithtu and ūrithtumūhā.',
        ways: { apart: 'Both letters sounded', merged: 'Merged' },
      },
      {
        id: 'letters', name: 'The letters that open a surah', ar: 'حروف الفواتح', cite: '2:17–19',
        text: 'The name of one letter merges into what follows it: ṣād into dhikr in 19:1, the nūn of yā sīn and of nūn into the next word in 36:1 and 68:1, and the nūn of sīn into mīm in 26:1 and 28:1.',
        ways: { apart: 'Sounded apart', merged: 'Merged' },
      },
      {
        id: 'all-divided', name: 'Two places reported both ways', ar: 'نخلقكم وماليه', cite: '2:19–21',
        text: 'In nakhluqkum (77:20) the qāf has no vowel for anyone, and in māliyah halak (69:28–29) two hāʾs meet. Each is read in both ways across the readers.',
        ways: { apart: 'Not fully merged', merged: 'Merged' },
        notes: {
          trace: 'The qāf merges completely, or leaves a trace of its heavy sound. Al-Nashr calls complete merging sounder.',
          halt: 'Those who keep the hāʾ halt on it lightly, or merge it into the next.',
        },
      },
    ],
  },
  {
    id: 'nun',
    name: 'Nūn and tanwīn',
    ar: 'النون الساكنة والتنوين',
    text: 'A nūn without a vowel, and the n that ends an indefinite noun, change with the letter after them. The readers agree on most of this. These are the places where they do not.',
    rules: [
      {
        id: 'nun-lam-ra', name: 'Before lām and rāʾ', ar: 'الغنة عند اللام والراء', cite: '2:23–24, 2:28–29',
        text: 'The n merges into the lām or rāʾ. By some routes a nasal sound is left with it. Al-Nashr prefers to keep that sound only where the nūn is written.',
        ways: { plain: 'No nasal sound', nasal: 'With a nasal sound' },
      },
      {
        id: 'nun-waw', name: 'Before wāw', ar: 'الغنة عند الواو', cite: '2:24',
        text: 'The n merges into the wāw, with a nasal sound or without it.',
        ways: { nasal: 'With a nasal sound', plain: 'No nasal sound' },
      },
      {
        id: 'nun-ya', name: 'Before yāʾ', ar: 'الغنة عند الياء', cite: '2:24',
        text: 'The n merges into the yāʾ, with a nasal sound or without it.',
        ways: { nasal: 'With a nasal sound', plain: 'No nasal sound' },
      },
      {
        id: 'nun-ghayn-kha', name: 'Before ghayn and khāʾ', ar: 'الإخفاء عند الغين والخاء', cite: '2:22–23',
        text: 'The n is sounded clearly, or hidden as it is before most letters. In three places Abū Jaʿfar is reported both ways.',
        ways: { clear: 'Sounded clearly', hidden: 'Hidden' },
      },
    ],
  },
  {
    id: 'lengthening',
    name: 'Lengthening',
    ar: 'المد والقصر',
    text: 'How long a vowel is held. The counts are the usual teaching measure, in which a plain long vowel is two. Al-Nashr describes finer steps between them, and says that the exact degree can only be learned by ear.',
    rules: [
      {
        id: 'long-apart', name: 'A long vowel before a hamza in the next word', ar: 'المد المنفصل', cite: '1:313–334',
        text: 'The vowel ends one word and the hamza opens the next, as in bi-mā unzila. Some leave the vowel plain and others hold it.',
        ways: { two: 'Two counts', four: 'About four', six: 'About six' },
      },
      {
        id: 'long-inside', name: 'A long vowel before a hamza in the same word', ar: 'المد المتصل', cite: '1:313–334',
        text: 'As in jāʾa. Everyone holds this vowel beyond its plain length. They differ over how long.',
        ways: { four: 'About four counts', six: 'About six' },
      },
      {
        id: 'after-hamza', name: 'A long vowel after a hamza', ar: 'مد البدل', cite: '1:338–344',
        text: 'As in āmanū. Warsh through al-Azraq holds it, in full or halfway, by some routes. The rest leave it plain.',
        ways: { two: 'Two counts', four: 'About four', six: 'About six' },
        notes: { disputed: 'Some of those who lengthen this vowel elsewhere leave it plain in this word.' },
      },
      {
        id: 'soft-letter', name: 'A yāʾ or wāw without a vowel before a hamza', ar: 'مد اللين المهموز', cite: '1:346–348',
        text: 'As in shayʾ and sawʾ. Warsh through al-Azraq holds it, and Ḥamza by some routes holds it in shayʾ.',
        ways: { short: 'Not held', four: 'About four counts', six: 'About six' },
      },
      {
        id: 'denial', name: 'The lā that denies a whole kind', ar: 'مد التبرئة', cite: '1:345',
        text: 'As in lā rayba, “no doubt at all.” By some routes Ḥamza holds the lā to stress the denial.',
        ways: { two: 'Two counts', four: 'About four' },
      },
    ],
  },
  {
    id: 'two-hamzas',
    name: 'Two hamzas together',
    ar: 'الهمزتان المجتمعتان',
    text: 'Two hamzas in a row are hard to say. Some sound both. Others soften one of them, turn it into a long vowel, put an alif between them, or drop it. A softened hamza is said between a hamza and the long vowel that goes with its own vowel.',
    rules: [
      {
        id: 'two-a', name: 'A question before a hamza with a', ar: 'الهمزتان المفتوحتان من كلمة', cite: '1:362–369',
        text: 'As in a-andhartahum, “whether you warn them.” Warsh turns the second hamza into a long ā through al-Azraq, by some routes.',
        ways: { both: 'Both sounded', soft: 'The second softened', 'soft-alif': 'An alif between, the second softened', 'both-alif': 'An alif between, both sounded', long: 'The second a long ā', waw: 'The first a wāw, the second softened' },
      },
      {
        id: 'two-i', name: 'A question before a hamza with i', ar: 'المفتوحة قبل المكسورة من كلمة', cite: '1:369–374',
        text: 'As in a-innaka, “are you indeed.” Some routes give Hishām the alif in only seven of these places: 7:81, 7:113, 19:66, 26:41, 37:52, 37:86 and 41:9.',
        ways: { both: 'Both sounded', soft: 'The second softened', 'soft-alif': 'An alif between, the second softened', 'both-alif': 'An alif between, both sounded' },
      },
      {
        id: 'two-u', name: 'A question before a hamza with u', ar: 'المفتوحة قبل المضمومة من كلمة', cite: '1:374–377',
        text: 'As in a-unzila, “has it been sent down.”',
        ways: { both: 'Both sounded', soft: 'The second softened', 'soft-alif': 'An alif between, the second softened', 'both-alif': 'An alif between, both sounded' },
      },
      {
        id: 'aimma', name: 'Aʾimma, “leaders”', ar: 'أئمة', cite: '1:378–381',
        text: 'Those who soften the second hamza say it between a hamza and a yāʾ, or as a plain yāʾ.',
        ways: { both: 'Both sounded', soft: 'The second softened', 'soft-alif': 'An alif between, the second softened', 'both-alif': 'An alif between, both sounded' },
      },
      {
        id: 'two-wasl', name: 'A question before “the”', ar: 'همزة الوصل بعد الاستفهام', cite: '1:377–378',
        text: 'In āl-dhakarayni, āl-āna, āllāhu, and al-siḥr for those who read it as a question. All agree that the hamza of “the” is changed. It becomes a long ā, or is softened.',
        ways: { long: 'A long ā', soft: 'Softened' },
      },
      {
        id: 'meet-same', name: 'Two hamzas with the same vowel, where words meet', ar: 'الهمزتان المتفقتان من كلمتين', cite: '1:382–386',
        text: 'One hamza ends a word and the other opens the next, as in jāʾa amrunā. In 2:31 and 24:33 some take a plain yāʾ with i from al-Azraq. If the recitation stops on the first word, everyone sounds both.',
        ways: { both: 'Both sounded', drop: 'The first dropped', 'soft-first': 'The first softened', 'merge-first': 'The first merged into the wāw', 'soft-second': 'The second softened', 'long-second': 'The second a long vowel' },
      },
      {
        id: 'meet-other', name: 'Two hamzas with different vowels, where words meet', ar: 'الهمزتان المختلفتان من كلمتين', cite: '1:386–390',
        text: 'As in al-sufahāʾu alā. The second is softened, or turned into the wāw or yāʾ that goes with the first one’s vowel. Where a hamza with u comes before one with i, both ways are transmitted.',
        ways: { both: 'Both sounded', soft: 'The second softened', letter: 'The second a wāw or yāʾ' },
      },
    ],
  },
  {
    id: 'single-hamza',
    name: 'A hamza on its own',
    ar: 'الهمز المفرد',
    text: 'A hamza that stands alone in a word is kept by most readers. Others turn it into the long vowel or the letter that suits the vowel before it, soften it or drop it.',
    rules: [
      {
        id: 'still', name: 'A hamza without a vowel', ar: 'الهمز الساكن', cite: '1:390–395',
        text: 'As in yuʾminūn, read yūminūn. Abū Jaʿfar changes nearly all of them. Warsh changes some through each of two routes. Abū ʿAmr changes them by some routes, apart from a set of words he keeps.',
        ways: { hamza: 'Hamza sounded', long: 'A long vowel' },
        notes: { ruya: 'Abū Jaʿfar then merges the wāw into the yāʾ: ruyyā.' },
      },
      {
        id: 'waw', name: 'A hamza with a after u', ar: 'المفتوحة بعد ضم', cite: '1:395–396',
        text: 'As in yuʾākhidhukum, read yuwākhidhukum.',
        ways: { hamza: 'Hamza sounded', waw: 'A wāw' },
      },
      {
        id: 'ya', name: 'A hamza with a after i', ar: 'المفتوحة بعد كسر', cite: '1:396–397',
        text: 'As in fiʾa, read fiya, and liʾallā, read liyallā.',
        ways: { hamza: 'Hamza sounded', ya: 'A yāʾ' },
      },
      {
        id: 'drop', name: 'A hamza that Abū Jaʿfar drops', ar: 'حذف الهمز المتحرك', cite: '1:397–399',
        text: 'Between an i and a long ū or ī, as in mustahziʾūn, read mustahzūn, with a few words of other patterns.',
        ways: { hamza: 'Hamza sounded', none: 'Dropped' },
      },
      {
        id: 'ara', name: 'A-raʾayta, “have you seen”', ar: 'أرأيت بعد الاستفهام', cite: '1:397–398',
        text: 'The second hamza of the verb where it comes after a question.',
        ways: { hamza: 'Hamza sounded', soft: 'Softened', long: 'A long ā', none: 'Dropped' },
      },
      {
        id: 'soft', name: 'Words in which a hamza is softened', ar: 'تسهيل الهمزة المفردة', cite: '1:398–401',
        text: 'Isrāʾīl and kāʾin for Abū Jaʿfar, laʾaʿnatakum for al-Bazzī by some routes, and kaʾanna, a-fa-anta and similar words for Warsh through al-Aṣbahānī.',
        ways: { hamza: 'Hamza sounded', soft: 'Softened' },
      },
      {
        id: 'haantum', name: 'Hā-antum', ar: 'ها أنتم', cite: '1:400–404',
        text: '“Here you are.” The readers differ over both the alif and the hamza.',
        ways: { hamza: 'Alif and hamza', short: 'Hamza without the alif', soft: 'Alif, the hamza softened', 'soft-short': 'No alif, the hamza softened', long: 'A long ā in place of the hamza' },
      },
      {
        id: 'allai', name: 'Al-lāʾī, for those without the final yāʾ', ar: 'اللائي', cite: '1:404–405',
        text: 'The feminine “those who.” Whether the word has a yāʾ after the hamza is listed among the words of its verses.',
        ways: { hamza: 'Hamza sounded', soft: 'Softened', ya: 'A still yāʾ' },
      },
      {
        id: 'merge-ya', name: 'A hamza merged into the yāʾ before it', ar: 'الإبدال مع الإدغام', cite: '1:405–406',
        text: 'As in barīʾ, read bariyy, and al-nasīʾ, read al-nasiyy.',
        ways: { hamza: 'Hamza sounded', merged: 'Merged into the yāʾ' },
      },
      {
        id: 'yayas', name: 'Yayʾas and its forms', ar: 'ييأس واستيأس', cite: '1:405',
        text: '“To despair.” By some routes al-Bazzī puts the hamza before the yāʾ and turns it into an alif: yāyas.',
        ways: { hamza: 'yayʾas', turned: 'yāyas' },
      },
      {
        id: 'words', name: 'Five words named one by one', ar: 'كلمات مخصوصة', cite: '1:394–395, 1:406',
        text: 'Yaʾjūj and Maʾjūj, ḍīzā, muʾṣada, riʾyā and juzʾ.',
        ways: { hamza: 'With a hamza', none: 'Without it' },
      },
    ],
  },
  {
    id: 'moved',
    name: 'The hamza’s vowel moved back',
    ar: 'نقل حركة الهمزة',
    text: 'The hamza is dropped and its vowel goes to the letter before it, which had none.',
    rules: [
      {
        id: 'moved', name: 'Warsh’s rule', ar: 'النقل لورش', cite: '1:408–414',
        text: 'It applies where a word ends in a letter without a vowel, other than a long vowel, and the next opens with a hamza, as in qad aflaḥa, read qada flaḥa. “The” counts as a word of its own: al-arḍ, read ala-rḍ. A few words have it from others too. An isolated report gives the rule to Ibn Jammāz.',
        ways: { hamza: 'Hamza sounded', moved: 'Vowel moved back' },
      },
      {
        id: 'moved-words', name: 'Qurʾān and three other words', ar: 'القرآن واسأل وردءا وملء', cite: '1:413–414',
        text: 'Qurʾān, the command “ask” after wa- or fa-, ridʾan (28:34) and milʾu (3:91).',
        ways: { hamza: 'Hamza sounded', moved: 'Vowel moved back' },
      },
      {
        id: 'ad', name: 'ʿĀdan al-ūlā in 53:50', ar: 'عادا الأولى', cite: '1:410–413',
        text: 'Some move the vowel to the lām and merge the tanwīn into it. By some routes Qālūn has a hamza in place of the wāw.',
        ways: { apart: 'ʿĀdani l-ūlā', merged: 'ʿĀda l-lūlā', 'merged-hamza': 'ʿĀda l-luʾlā' },
      },
    ],
  },
  {
    id: 'pause',
    name: 'A slight pause',
    ar: 'السكت',
    text: 'The voice is cut for a moment without taking a breath, and the recitation goes on. Before a hamza it keeps the hamza clear. Isolated reports give it to Ruways as well.',
    rules: [
      {
        id: 'pause-al', name: 'After “the” and in shayʾ', ar: 'السكت على أل وشيء', cite: '1:419–424',
        text: 'Before a hamza that follows the lām of “the,” and before the hamza of shayʾ, “thing.”',
        ways: { on: 'No pause', pause: 'A slight pause' },
      },
      {
        id: 'pause-apart', name: 'Between two words', ar: 'السكت على الساكن المفصول', cite: '1:419–424',
        text: 'Where a word ends in a letter without a vowel and the next opens with a hamza. Some routes from Ḥamza pause after a long vowel too.',
        ways: { on: 'No pause', pause: 'A slight pause' },
      },
      {
        id: 'pause-inside', name: 'Inside a word', ar: 'السكت على الساكن الموصول', cite: '1:419–424',
        text: 'Where a letter without a vowel comes before a hamza in the same word, as in Qurʾān.',
        ways: { on: 'No pause', pause: 'A slight pause' },
      },
      {
        id: 'pause-letters', name: 'On the letters that open a surah', ar: 'السكت على حروف الفواتح', cite: '1:424–425',
        text: 'Abū Jaʿfar pauses after each letter, so that none of them merges into the next.',
        ways: { on: 'No pause', pause: 'A slight pause on each letter' },
      },
      {
        id: 'pause-hafs', name: 'Ḥafṣ’s four places', ar: 'سكتات حفص', cite: '1:425–426',
        text: 'In 18:1, 36:52, 75:27 and 83:14, to keep apart two phrases or two words that could be heard as one.',
        ways: { on: 'No pause', pause: 'A slight pause' },
      },
    ],
  },
  {
    id: 'inclined',
    name: 'Inclined vowels',
    ar: 'الفتح والإمالة',
    text: 'A long ā is bent toward ī, about as in English “there.” Halfway is a sound between that and the open ā. Many who incline a vowel open it when what follows in recitation cuts it short.',
    rules: [
      {
        id: 'from-ya', name: 'An ā written or derived from yāʾ', ar: 'ذوات الياء', cite: '2:35–54',
        text: 'As in al-hudā and mūsā. It covers final alifs that come from a yāʾ, the feminine ending -ā, and the verse ends of eleven surahs. Abū ʿAmr fully inclines those after a rāʾ. By some routes al-Dūrī from Abū ʿAmr fully inclines al-dunyā.',
        ways: { open: 'Open', between: 'Halfway', inclined: 'Inclined' },
        notes: { pause: 'Only when stopping, since the vowel is cut short when going on.' },
      },
      {
        id: 'ra-before-still', name: 'An ā after rāʾ that is cut short', ar: 'ذوات الراء قبل الساكن', cite: '2:77–78',
        text: 'As in narā llāha. The long vowel is dropped before a still letter, but by some routes al-Sūsī still inclines the rāʾ. At tarāʾā (26:61) Ḥamza and Khalaf incline the rāʾ when going on.',
        ways: { open: 'Open', inclined: 'Inclined' },
      },
      {
        id: 'before-ra', name: 'An ā before a final rāʾ with i', ar: 'الألف قبل راء مكسورة', cite: '2:54–59',
        text: 'As in al-nāri and abṣārihim. Some of them open it when stopping, since the i that causes it is then lost.',
        ways: { open: 'Open', between: 'Halfway', inclined: 'Inclined' },
      },
      {
        id: 'verbs', name: 'Ten short verbs', ar: 'الأفعال الثلاثية', cite: '2:59–60',
        text: 'Zāda, shāʾa, jāʾa, khāba, rāna, khāfa, zāgha, ṭāba, ḍāqa and ḥāqa.',
        ways: { open: 'Open', inclined: 'Inclined' },
      },
      {
        id: 'raa', name: 'Raʾā, “he saw”', ar: 'رأى', cite: '2:44–48',
        text: 'The verb has two sounds that can be inclined, the a after the rāʾ and the ā after the hamza.',
        ways: { open: 'Open', between: 'Both halfway', ra: 'The rāʾ inclined', hamza: 'The hamza inclined', both: 'Both inclined' },
        notes: { pause: 'The next word begins with a still letter. This is how it is read when going on. When stopping, the readers divide as they do over the verb elsewhere.' },
      },
      {
        id: 'words-inclined', name: 'Words named one by one', ar: 'كلمات مخصوصة', cite: '2:42–44, 2:60–66',
        text: 'Among them al-Tawrāh, al-kāfirīn, al-nās with a final i, and words that al-Dūrī alone inclines from al-Kisāʾī, such as ṭughyānihim and ādhānihim.',
        ways: { open: 'Open', between: 'Halfway', inclined: 'Inclined' },
      },
      {
        id: 'opening-letters', name: 'The letters that open a surah', ar: 'إمالة حروف الفواتح', cite: '2:66–72',
        text: 'The names rā, hā, yā, ṭā and ḥā.',
        ways: { open: 'Open', between: 'Halfway', inclined: 'Inclined' },
        notes: { ra: 'The letter rā.', ha: 'The letter hā or ḥā.', ya: 'The letter yā.', ta: 'The letter ṭā.' },
      },
      {
        id: 'ha-of-femininity', name: 'The feminine ending when stopping', ar: 'إمالة هاء التأنيث', cite: '2:82–90',
        text: 'The a before the hāʾ of a feminine noun, as in raḥmah. Al-Kisāʾī inclines it after most letters and by some routes after all of them. Some routes give it to Ḥamza.',
        ways: { open: 'Open', inclined: 'Inclined' },
      },
    ],
  },
  {
    id: 'heavy-light',
    name: 'Heavy and light letters',
    ar: 'التفخيم والترقيق',
    text: 'A rāʾ or lām is said with a full mouth or a thin one. Most of this is agreed. The places here belong to Warsh through al-Azraq, with a few others.',
    rules: [
      {
        id: 'light-ra', name: 'A light rāʾ', ar: 'ترقيق الراءات', cite: '2:90–110',
        text: 'A rāʾ with a or u after an i or a still yāʾ, as in al-ākhira and khayr. The other readers keep it heavy.',
        ways: { heavy: 'Heavy', light: 'Light' },
        notes: {
          u: 'The rāʾ has a u. Some keep these heavy. Al-Nashr calls the light rāʾ sounder.',
          tanwin: 'The word ends in tanwīn. Some say the rāʾ heavy when going on and light when stopping.',
          six: 'One of six words that most from al-Azraq keep heavy.',
          disputed: 'Those who say this rāʾ light elsewhere disagree over this word.',
          firq: 'The i of the qāf makes both ways possible for every reader.',
        },
      },
      {
        id: 'heavy-lam', name: 'A heavy lām', ar: 'تغليظ اللامات', cite: '2:111–114',
        text: 'A lām with a after ṣād, ṭāʾ or ẓāʾ, as in al-ṣalāh.',
        ways: { light: 'Light', heavy: 'Heavy' },
        notes: {
          'after-ta': 'After ṭāʾ or ẓāʾ. Some keep the lām light here.',
          inclined: 'The vowel after the lām is one al-Azraq may say halfway. The lām is light with a halfway vowel and heavy with an open one.',
          alif: 'An alif comes between the two letters. Some keep the lām light here.',
          salsal: 'The lām has no vowel. Most keep it light.',
        },
      },
      {
        id: 'lam-of-allah', name: 'God’s name after an inclined rāʾ', ar: 'لام اسم الله بعد الإمالة', cite: '2:115–117',
        text: 'The lām of Allāh is heavy after a or u and light after i. After a rāʾ that al-Sūsī inclines, both are transmitted.',
        ways: { heavy: 'Heavy', light: 'Light' },
      },
    ],
  },
  {
    id: 'blends',
    name: 'Blended sounds',
    ar: 'الإشمام',
    text: 'One sound is given a touch of another.',
    rules: [
      {
        id: 'qila', name: 'Qīla and verbs like it', ar: 'إشمام قيل وبابه', cite: '2:208',
        text: 'In qīla, ghīḍa, jīʾa, ḥīla, sīqa, sīʾa and sīʾat the vowel begins with a short touch of u, a trace of the passive form.',
        ways: { i: 'A plain ī', blend: 'A touch of u first' },
      },
      {
        id: 'sad-dal', name: 'A still ṣād before dāl', ar: 'إشمام الصاد قبل الدال', cite: '2:250–251',
        text: 'As in aṣdaq. The ṣād is voiced, close to an emphatic z.',
        ways: { s: 'A plain ṣād', blend: 'A touch of z' },
      },
      {
        id: 'sirat', name: 'The ṣād of ṣirāṭ', ar: 'إشمام الصراط', cite: '1:271–272',
        text: 'Those who read “path” with a sīn are listed among the words of 1:6. This is about the ṣād of the others.',
        ways: { s: 'A plain ṣād', blend: 'A touch of z' },
      },
    ],
  },
  {
    id: 'stopping',
    name: 'Stopping on a word',
    ar: 'الوقف على أواخر الكلم',
    text: 'How a word is said when the recitation stops on it. These places matter only to a reciter who stops there, whether to take a breath or for the sense.',
    rules: [
      {
        id: 'stop-hamza', name: 'Stopping on a word with a hamza', ar: 'وقف حمزة وهشام على الهمز', cite: '1:428–491',
        text: 'Ḥamza lightens a hamza in the middle or at the end of the word being stopped on. By some routes Hishām does so at the end of a word. The way depends on the vowels around it. Some routes from Ḥamza also follow the letter the hamza is written on, or lighten a hamza that opens a word after the word before it. Those further ways are not listed place by place.',
        ways: { hamza: 'Hamza sounded', long: 'A long vowel', soft: 'Softened', waw: 'A wāw', ya: 'A yāʾ', moved: 'Its vowel moved back', merged: 'Merged into the letter before', none: 'Dropped' },
      },
      {
        id: 'open-ta', name: 'A feminine tāʾ written open', ar: 'الوقف على تاء التأنيث المرسومة تاء', cite: '2:129–131',
        text: 'As in raḥmat in 2:218. In most places the ending is written with a tāʾ marbūṭa and everyone stops with h.',
        ways: { t: 'Stops with t', h: 'Stops with h' },
      },
      {
        id: 'abati', name: 'Yā abati, “my father”', ar: 'يا أبت', cite: '2:131',
        text: 'In surahs 12, 19, 28 and 37.',
        ways: { plain: 'Stops with t', h: 'Stops with h' },
      },
      {
        id: 'hayhata', name: 'Hayhāta in 23:36', ar: 'هيهات', cite: '2:131–132',
        text: '“Far, far off,” said twice.',
        ways: { plain: 'Stops with t', h: 'Stops with h' },
      },
      {
        id: 'mardat', name: 'Marḍāt, lāta, al-Lāt and dhāta', ar: 'مرضات ولات واللات وذات', cite: '2:132',
        text: 'Four words that al-Kisāʾī stops on with h: marḍāt wherever it occurs, wa-lāta in 38:3, al-Lāt in 53:19 and dhāta bahja in 27:60.',
        ways: { plain: 'Stops with t', h: 'Stops with h' },
      },
      {
        id: 'asking', name: 'Lima, bima, fīma, ʿamma, mimma', ar: 'هاء السكت في ما الاستفهامية', cite: '2:134',
        text: 'Question words shortened from mā. A hāʾ is added to keep the last vowel.',
        ways: { plain: 'As written', h: 'With a hāʾ: limah' },
      },
      {
        id: 'huwa-stop', name: 'Huwa and hiya', ar: 'الوقف على هو وهي', cite: '2:135',
        text: 'A hāʾ is added to keep the last vowel.',
        ways: { plain: 'As written', h: 'With a hāʾ: huwah, hiyah' },
      },
      {
        id: 'hunna', name: 'The feminine plural pronoun', ar: 'الوقف على هن', cite: '2:135',
        text: 'As in ʿalayhinna and lahunna. Some routes from Yaʿqūb add the hāʾ to words that end in -na, such as al-ʿālamīna. Al-Nashr says that practice is without it.',
        ways: { plain: 'As written', h: 'With a hāʾ: -hunnah' },
      },
      {
        id: 'ilayya', name: 'A doubled yāʾ, “to me”', ar: 'الوقف على إلي وعلي', cite: '2:135',
        text: 'As in ilayya, ʿalayya and bi-yadayya.',
        ways: { plain: 'As written', h: 'With a hāʾ: ilayyah' },
      },
      {
        id: 'thamma', name: 'Thamma and cries of grief', ar: 'ثم ويا ويلتى ويا أسفى ويا حسرتى', cite: '2:136',
        text: 'Thamma, “there,” and yā waylatā, yā asafā and yā ḥasratā.',
        ways: { plain: 'As written', h: 'With a hāʾ: thammah' },
      },
      {
        id: 'written-ha', name: 'A silent hāʾ that is written', ar: 'هاء السكت المرسومة', cite: '2:142',
        text: 'In yatasannah, iqtadih, kitābiyah, ḥisābiyah, māliyah, sulṭāniyah and mā hiyah. Everyone sounds it when stopping. Some drop it when going on.',
        ways: { kept: 'Kept when going on', dropped: 'Dropped when going on', i: 'Kept with i', ii: 'Kept with a long ī' },
      },
      {
        id: 'hadin', name: 'Hādin, wāqin, wālin, bāqin', ar: 'هاد وواق ووال وباق', cite: '2:137',
        text: 'Four nouns whose final yāʾ was dropped for the tanwīn. Ibn Kathīr restores it when stopping.',
        ways: { plain: 'Without the yāʾ', ya: 'With the yāʾ' },
      },
      {
        id: 'ya-before-still', name: 'A yāʾ dropped before a still letter', ar: 'الياء المحذوفة قبل الساكن', cite: '2:138–140',
        text: 'The yāʾ is not sounded when going on, and so it was left out of the written text. Yaʿqūb restores it when stopping. The wāw left out in 17:11, 42:24, 54:6 and 96:18 is not restored by anyone in practice.',
        ways: { plain: 'As written', ya: 'With the yāʾ' },
      },
      {
        id: 'ayyuha', name: 'Ayyuha written without its alif', ar: 'أيه', cite: '2:141–142',
        text: 'In 24:31, 43:49 and 55:31.',
        ways: { plain: 'Without the alif', a: 'With the alif: ayyuhā' },
      },
      {
        id: 'kaayyin', name: 'Ka-ayyin, “how many”', ar: 'كأين', cite: '2:143',
        text: 'The nūn is the tanwīn of ayy, written as a letter.',
        ways: { plain: 'On the nūn', ya: 'On the yāʾ' },
      },
      {
        id: 'mali', name: 'Mā li- written as two words', ar: 'مال', cite: '2:146–147',
        text: 'In 4:78, 18:49, 25:7 and 70:36 the lām is written with mā and apart from its noun. Al-Nashr lets every reader stop on either.',
        ways: { lam: 'On the lām', ma: 'On mā' },
      },
      {
        id: 'ayyan-ma', name: 'Ayyan mā in 17:110', ar: 'أيا ما', cite: '2:144–146',
        text: 'Al-Nashr lets every reader stop on either word.',
        ways: { ma: 'On mā', ayyan: 'On ayyan' },
      },
      {
        id: 'waykaanna', name: 'Wayka-anna in 28:82', ar: 'ويكأن وويكأنه', cite: '2:151–152',
        text: 'Al-Kisāʾī is reported to stop on way, and Abū ʿAmr on wayka. The rest stop on the whole word.',
        ways: { whole: 'On the whole word', way: 'On way', wayka: 'On wayka' },
      },
    ],
  },
];

/** What al-Nashr says of every reciter alike, or leaves to choice: no place divides the readers. */
export const RULES_WITHOUT_PLACES: readonly Omit<RuleText, 'ways' | 'notes'>[] = [
  {
    id: 'refuge', name: 'Seeking refuge before reciting', ar: 'الاستعاذة', cite: '1:243–258',
    text: 'The wording chosen for every reader is “aʿūdhu bi-llāhi mina l-shayṭāni l-rajīm,” from 16:98. Other wordings are transmitted as well. It is said before the recitation, aloud where others are listening.',
  },
  {
    id: 'rawm', name: 'A trace of the final vowel when stopping', ar: 'الروم والإشمام', cite: '2:120–126',
    text: 'A reciter stops without the final vowel. It may still be shown by a faint trace of it (rawm), or for u by rounding the lips in silence (ishmām). This is transmitted from Abū ʿAmr, Ḥamza, al-Kisāʾī, Khalaf and Abū Jaʿfar, and from ʿĀṣim in the sounder report. Teachers allow it for all ten.',
  },
  {
    id: 'stop-length', name: 'A long vowel before the last letter when stopping', ar: 'المد للساكن العارض', cite: '1:335–336',
    text: 'Stopping on a word such as al-ʿālamīn leaves its last letter without a vowel. The long vowel before it may be held for two counts, about four or about six. All three are open to every reader.',
  },
  {
    id: 'ayn', name: 'The letter ʿayn in 19:1 and 42:2', ar: 'مد عين في الفاتحتين', cite: '1:348',
    text: 'Its name has a yāʾ without a vowel before a still nūn. Teachers hold it for about six counts, about four or two, for every reader.',
  },
  {
    id: 'reverence', name: 'The lā of “no god but God”', ar: 'مد التعظيم', cite: '1:344',
    text: 'Some who leave a long vowel plain before a hamza in the next word still hold the lā of lā ilāha illā Allāh, out of reverence.',
  },
];
