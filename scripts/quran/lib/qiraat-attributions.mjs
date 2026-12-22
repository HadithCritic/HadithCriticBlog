/* Attributions the clause rules in qiraat-witnesses.mjs cannot read, each read
   by hand. The key is the catalog's wording without its final period.

   who: the transmitters, space separated. A reader's id stands for both of the
        reader's transmitters, "every" for all twenty and "rest" for whoever no
        other reading of the word names. "-id" leaves someone out. A mark after
        an id limits it:
          ~  some of the routes, or with disagreement
          ?  an isolated report (infirad)
          >  in connection only (wasl)      |  in pause only (waqf)
          ^  only when starting on the word (ibtida)
          *  the reader through someone other than the two transmitters
   say: the wording to print, where the catalog's own refers to its working
        papers or needs its scope spelled out. */
export const ATTRIBUTIONS = {
  'ʿĀṣim, al-Kisāʾī, Yaʿqūb, and Khalaf as the tenth reader':
    { who: 'asim kisai yaqub khalaf' },
  'Nāfiʿ, Ibn Kathīr, Abū ʿAmr, Ibn ʿĀmir, Ḥamza, and Abū Jaʿfar':
    { who: 'nafi ibn-kathir abu-amr ibn-amir hamza abu-jafar' },
  'Ruways from Yaʿqūb; Qunbul through Ibn Mujāhid and Aḥmad b. Thawbān; also al-Ḥulwānī from al-Qawwās':
    { who: 'ruways qunbul~' },
  'Al-Bazzī and the non-sīn routes of Qunbul (including Ibn Shanabūdh), Rawḥ from Yaʿqūb, and the other readers apart from Ḥamza. For Ḥamza’s routes, see the pronunciation panel below':
    { who: 'rest -hamza qunbul~', say: 'Al-Bazzī; the routes of Qunbul that do not read sīn, including Ibn Shanabūdh; Rawḥ; and the other readers apart from Ḥamza, whose routes blend the ṣād with zāy (ishmām) to differing extents' },
  'Ḥamza and Yaʿqūb. This entry concerns the vowel of hāʾ, not the independent rule for mīm when continuing':
    { who: 'hamza yaqub', say: 'Ḥamza; Yaʿqūb' },
  'The other eight readers. This entry concerns the vowel of hāʾ, not the independent rule for mīm when continuing':
    { who: 'rest', say: 'The other eight readers' },
  'Remaining readers/routes (Nāfiʿ via Warsh; Ibn Kathīr; Ibn ʿĀmir; ʿĀṣim; Ḥamza; Yaʿqūb; Khalaf)':
    { who: 'warsh ibn-kathir ibn-amir asim hamza yaqub khalaf', say: 'Warsh; Ibn Kathīr; Ibn ʿĀmir; ʿĀṣim; Ḥamza; Yaʿqūb; Khalaf al-ʿĀshir' },
  'Abū Jaʿfar via Ibn Jammāz and Ibn Wardān except Hibat Allāh and others; additionally exceptional Qutayba from al-Kisāʾī via Abū Khālid, and al-Aʿmash':
    { who: 'ibn-jammaz ibn-wardan~ kisai*', say: 'Abū Jaʿfar via Ibn Jammāz and Ibn Wardān, except Hibat Allāh and others; also Qutayba from al-Kisāʾī via Abū Khālid, and al-Aʿmash' },
  'Nāfiʿ; Ibn Kathīr; Abū ʿAmr; Ibn ʿĀmir; ʿĀṣim; Ḥamza; al-Kisāʾī; Yaʿqūb; Khalaf (tenth reader) (principal readings; exceptional al-Kisāʾī route separately noted)':
    { who: 'nafi ibn-kathir abu-amr ibn-amir asim hamza kisai yaqub khalaf', say: 'Nāfiʿ; Ibn Kathīr; Abū ʿAmr; Ibn ʿĀmir; ʿĀṣim; Ḥamza; al-Kisāʾī; Yaʿqūb; Khalaf al-ʿĀshir' },
  'Abū ʿAmr, iskān routes (see detailed route matrix)':
    { who: 'abu-amr~', say: 'Abū ʿAmr, by the routes that read sukūn' },
  'Full vowel: specified al-Dūrī routes from Abū ʿAmr; al-Ṣafrāwī general report; other readers (implicit)':
    { who: 'rest -abu-amr duri-amr~', say: 'Remaining readers; al-Dūrī from Abū ʿAmr by specified routes, with a general report from al-Ṣafrāwī' },
  'Remaining readers (implicit contrast; earlier single-hamza chapter governs exceptions)':
    { who: 'rest', say: 'Remaining readers' },
  'Remaining readers (implicit contrast)':
    { who: 'rest', say: 'Remaining readers' },
  'Ḥamza; al-Kisāʾī; Khalaf (tenth); Shuʿba via al-ʿUlaymī; some al-Ṣarīfīnī routes from Yaḥyā':
    { who: 'hamza kisai khalaf shuba~' },
  'Ibn ʿĀmir except Hishām via al-Dājūnī':
    { who: 'ibn-dhakwan hisham~' },
  'Hishām all routes; Ibn Dhakwān via al-Ramlī from al-Ṣūrī and most Iraqis via al-Akhfash except al-Naqqāsh; Maghribi and some eastern routes via Ibn al-Akhram from al-Akhfash':
    { who: 'hisham ibn-dhakwan~' },
  'Ibn Kathīr; Yaʿqūb; Abū ʿAmr specified sukūn routes':
    { who: 'ibn-kathir yaqub abu-amr~', say: 'Ibn Kathīr; Yaʿqūb; Abū ʿAmr by the routes that read sukūn' },
  'Remaining principal readers/routes; Abū ʿAmr reduced-vowel routes separately recorded':
    { who: 'rest -abu-amr', say: 'Remaining readers; the other routes of Abū ʿAmr shorten the vowel (ikhtilās)' },
  'Abū ʿAmr; Yaʿqūb; ʿĀṣim; Ḥamza; al-Kisāʾī; Khalaf (tenth) except Ḥafṣ':
    { who: 'abu-amr yaqub shuba hamza kisai khalaf', say: 'Abū ʿAmr; Yaʿqūb; Shuʿba; Ḥamza; al-Kisāʾī; Khalaf al-ʿĀshir' },
  'Remaining routes including al-Bazzī via Ibn al-Ḥubāb':
    { who: 'rest bazzi~' },
  'Yaʿqūb both states; Abū ʿAmr, Warsh, Abū Jaʿfar and Qālūn with disagreement in connection':
    { who: 'yaqub abu-amr> warsh> abu-jafar> qalun~', say: 'Yaʿqūb in both states; Abū ʿAmr, Warsh and Abū Jaʿfar in connection; Qālūn in connection, with disagreement' },
  'Remaining principal readers/routes; Ibn Jammāz outside al-Hāshimī; Ibn Wardān via Ibn Mahrān and others from Ibn Shabīb':
    { who: 'rest ibn-jammaz~ ibn-wardan~' },
  'Ibn Wardān outside Ibn Mahrān route from Ibn Shabīb; Ibn Jammāz via al-Hāshimī':
    { who: 'ibn-wardan~ ibn-jammaz~' },
  'Khalaf as reader and transmitter of Ḥamza; al-Dūrī from Abū ʿAmr; Hishām; Ruways; Qunbul via Ibn Mujāhid; specified al-Sūsī, Ibn Dhakwān, Ḥafṣ and Khallād routes; Ibn Dhakwān via al-Naqqāsh; isolated Shuʿba via Ibn Siwār → Shuʿayb → Yaḥyā; isolated Ruways route agrees here':
    { who: 'khalaf khalaf-hamza duri-amr hisham ruways qunbul~ susi~ ibn-dhakwan~ hafs~ khallad~ shuba?', say: 'Khalaf, as reader and as transmitter of Ḥamza; al-Dūrī from Abū ʿAmr; Hishām; Ruways; Qunbul via Ibn Mujāhid; al-Sūsī, Ḥafṣ and Khallād by specified routes; Ibn Dhakwān via al-Naqqāsh; isolated Shuʿba via Ibn Siwār → Shuʿayb → Yaḥyā' },
  'Nāfiʿ; Abū Jaʿfar; al-Kisāʾī; al-Bazzī; Shuʿba except the isolated Ibn Siwār report in this verse; Rawḥ; Qunbul via Ibn Shanabūdh; specific al-Sūsī, Ibn Dhakwān, Ḥafṣ and Khallād routes as charted in NR-0038':
    { who: 'nafi abu-jafar kisai bazzi shuba rawh qunbul~ susi~ ibn-dhakwan~ hafs~ khallad~', say: 'Nāfiʿ; Abū Jaʿfar; al-Kisāʾī; al-Bazzī; Shuʿba, except the isolated report of Ibn Siwār; Rawḥ; Qunbul via Ibn Shanabūdh; al-Sūsī, Ibn Dhakwān, Ḥafṣ and Khallād by specified routes' },
  'Ibn Shanabūdh from Qunbul all routes; Ibn Baqara from Qunbul; Abū Rabīʿa from al-Bazzī; al-Khuzāʿī from his three Ibn Kathīr authorities; isolated al-ʿUnwān and al-Aʿshā from Shuʿba; isolated al-Ahwāzī from Rawḥ':
    { who: 'qunbul~ bazzi~ shuba? rawh?' },
  'Abū Jaʿfar; Abū ʿAmr, Qālūn and Shuʿba via eastern/Iraqi routes':
    { who: 'abu-jafar abu-amr~ qalun~ shuba~' },
  'Abū Jaʿfar on specified routes; Qālūn on specified routes':
    { who: 'abu-jafar~ qalun~' },
  'Remaining readers/routes; Abū Jaʿfar and Qālūn also have ḍamma on their other routes':
    { who: 'rest abu-jafar~ qalun~', say: 'Remaining readers; Abū Jaʿfar and Qālūn by their other routes' },
  'Remaining principal readers/routes excluding Ḥamza and light-dhāl group':
    { who: 'rest', say: 'Remaining readers' },
  'Ḥamza; al-Kisāʾī; Khalaf; Ḥafṣ; from Abū ʿAmr: al-Nahrawānī and Bakr b. Shādhān → Zayd b. Faraḥ → al-Dūrī, ʿAbd al-Wārith, al-ʿAbbās, al-Naqqāsh → Abū al-Ḥārith → al-Sūsī; optional alongside taʾ via al-Mahdawī → Ibn Mujāhid → Abū al-Zaʿrāʾ → al-Dūrī':
    { who: 'hamza kisai khalaf hafs duri-amr~ susi~', say: 'Ḥamza; al-Kisāʾī; Khalaf al-ʿĀshir; Ḥafṣ; from Abū ʿAmr: al-Nahrawānī and Bakr b. Shādhān → Zayd b. Faraḥ → al-Dūrī, ʿAbd al-Wārith, al-ʿAbbās, al-Naqqāsh → Abū al-Ḥārith → al-Sūsī; optional alongside the tāʾ via al-Mahdawī → Ibn Mujāhid → Abū al-Zaʿrāʾ → al-Dūrī' },
  'Other principal readers/routes; Abū ʿAmr specified second-person routes':
    { who: 'rest abu-amr~', say: 'Remaining readers; Abū ʿAmr by the routes that read the second person' },
  'Hishām via both transmissions from Iraqi routes; al-Azraq al-Jammāl via al-Ḥulwānī; Ibrāhīm b. ʿAbbād':
    { who: 'hisham~' },
  'Hishām via al-Ḥulwānī majority; Hibat Allāh al-Mufassir via al-Dājūnī':
    { who: 'hisham~' },
  'Ibn Dhakwān; Hishām via al-Dājūnī majority; al-Naqqāsh; Ibn ʿAbbād; ʿUbayd Allāh b. Muḥammad via al-Ḥulwānī':
    { who: 'ibn-dhakwan hisham~' },
  'Other readers; Rawḥ except Abū al-Ṭayyib':
    { who: 'rest rawh~' },
  'Other principal readers/routes after excluding Ibn Kathīr, Abū ʿAmr, Abū Jaʿfar, Shuʿba and Rawḥ; Ruways included':
    { who: 'rest', say: 'Remaining readers, including Ruways' },
  'Hishām all routes; Ibn Dhakwān via al-Ramlī from al-Ṣūrī and most Iraqis via al-Akhfash except al-Naqqāsh':
    { who: 'hisham ibn-dhakwan~' },
  'Remaining principal readers/routes; Ibn Dhakwān via al-Naqqāsh from al-Akhfash and al-Muṭawwiʿī from al-Ṣūrī; Maghribi and some eastern routes via Ibn al-Akhram from al-Akhfash':
    { who: 'rest ibn-dhakwan~' },
  'Abū Jaʿfar; Qālūn Iraqi routes':
    { who: 'abu-jafar qalun~' },
  'Other principal readers/routes excluding Qālūn (ikhtilās is recorded separately)':
    { who: 'rest -qalun', say: 'Remaining readers; Qālūn’s other routes shorten the vowel (ikhtilās)' },
  'Remaining principal readers/routes; other Ibn Jammāz routes':
    { who: 'rest ibn-jammaz~' },
  'Shuʿba ḍamma via Khalaf and Muḥammad b. al-Mundhir from Yaḥyā; also via al-Kisāʾī, al-Aʿshā and Ibn Abī Ḥammād, and Abū ʿAwn al-Wāsiṭī from Shuʿayb. The early paragraph additionally reports al-Ḥijāzī and al-Khuzāʿī via al-Shadhāʾī → Nifṭawayh from Shuʿayb':
    { who: 'shuba~', say: 'Shuʿba via Khalaf and Muḥammad b. al-Mundhir from Yaḥyā; also via al-Kisāʾī, al-Aʿshā and Ibn Abī Ḥammād, and Abū ʿAwn al-Wāsiṭī from Shuʿayb; also al-Ḥijāzī and al-Khuzāʿī via al-Shadhāʾī → Nifṭawayh from Shuʿayb' },
  'Other principal readers/routes; Shuʿba specified kasr routes':
    { who: 'rest shuba~', say: 'Remaining readers; Shuʿba by the routes that read kasra' },
  'All principal readers except Nāfiʿ and al-Kisāʾī':
    { who: 'rest', say: 'Remaining readers' },
  'al-Nahrawānī and others via al-Faḍl from ʿĪsā (Ibn Wardān)':
    { who: 'ibn-wardan~' },
  'Abū Jaʿfar; Ibn ʿĀmir except Zayd from al-Dājūnī from Hishām; Abū Bakr (Shuʿba); al-Shadhāʾī from al-Dājūnī':
    { who: 'abu-jafar ibn-dhakwan hisham~ shuba' },
  'Remaining principal readers/routes; Zayd from al-Dājūnī':
    { who: 'rest hisham~' },
  'Ibn Kathīr; Abū ʿAmr; Yaʿqūb; Ibn ʿĀmir except al-Dājūnī from Hishām':
    { who: 'ibn-kathir abu-amr yaqub ibn-dhakwan hisham~' },
  'Ibn Kathīr; Abū Jaʿfar; Ḥamza; Ibn ʿĀmir except Hishām via the isolated al-Mufassir → al-Dājūnī transmission':
    { who: 'ibn-kathir abu-jafar hamza ibn-amir', say: 'Ibn Kathīr; Abū Jaʿfar; Ḥamza; Ibn ʿĀmir, except an isolated report of Hishām by al-Mufassir from al-Dājūnī' },
  'Remaining principal readers/routes; isolated Hishām route':
    { who: 'rest hisham?', say: 'Remaining readers; Hishām in the same isolated report' },
  'Nāfiʿ (al-Azraq from Warsh with disagreement); Abū Jaʿfar':
    { who: 'qalun warsh~ abu-jafar' },
  'Remaining principal readers/routes; Qunbul specified heavy routes':
    { who: 'rest qunbul~', say: 'Remaining readers; Qunbul by the routes that read the doubled nūn' },
  'al-Shaṭawī → Ibn Hārūn → al-Faḍl → Ibn Wardān':
    { who: 'ibn-wardan?' },
  'Khalaf as reader and transmitter of Ḥamza; al-Dūrī from Abū ʿAmr; Hishām; Ruways except the isolated Abū al-ʿAlāʾ → Abū al-Ṭayyib → al-Tammār report in this verse; Qunbul via Ibn Mujāhid; specified al-Sūsī, Ibn Dhakwān, Ḥafṣ and Khallād routes':
    { who: 'khalaf khalaf-hamza duri-amr hisham ruways qunbul~ susi~ ibn-dhakwan~ hafs~ khallad~', say: 'Khalaf, as reader and as transmitter of Ḥamza; al-Dūrī from Abū ʿAmr; Hishām; Ruways, except the isolated report Abū al-ʿAlāʾ → Abū al-Ṭayyib → al-Tammār; Qunbul via Ibn Mujāhid; al-Sūsī, Ibn Dhakwān, Ḥafṣ and Khallād by specified routes' },
  'Nāfiʿ; Abū Jaʿfar; al-Kisāʾī; al-Bazzī; Shuʿba; Rawḥ; Qunbul via Ibn Shanabūdh; specified al-Sūsī, Ibn Dhakwān, Ḥafṣ and Khallād routes; Ibn Dhakwān via al-Naqqāsh; isolated Ruways via Abū al-Ṭayyib from al-Tammār; isolated Shuʿba via Ibn Siwār → Shuʿayb → Yaḥyā':
    { who: 'nafi abu-jafar kisai bazzi shuba rawh qunbul~ susi~ ibn-dhakwan~ hafs~ khallad~ ruways?' },
  'Ḥamza; al-Kisāʾī; al-Warrāq from Khalaf; Idrīs via al-Muṭṭawwiʿī, Ibn Miqsam and al-Qaṭīʿī':
    { who: 'hamza kisai ishaq idris~' },
  'Ibn ʿĀmir excluding Zayd via al-Dājūnī':
    { who: 'ibn-dhakwan hisham~', say: 'Ibn ʿĀmir, except Zayd from al-Dājūnī from Hishām' },
  'Abū Bakr (Shuʿba) via Abū Ḥamdūn from Yaḥyā; Nafṭawayh and Abū Bakr b. Ḥammād (critical: المنقي) via al-Ṣarīfīnī from Yaḥyā; al-Aʿshā, al-Burjumī, al-Kisāʾī, and the dual-face channels through al-Qāfalāʾī, Khalaf via Yaḥyā, and al-Dānī via al-Ṣarīfīnī':
    { who: 'shuba~', say: 'Shuʿba via Abū Ḥamdūn from Yaḥyā; via Nafṭawayh and Abū Bakr b. Ḥammād from al-Ṣarīfīnī from Yaḥyā; via al-Aʿshā, al-Burjumī and al-Kisāʾī; and by the routes that transmit both forms (al-Qāfalāʾī, Khalaf via Yaḥyā, al-Dānī via al-Ṣarīfīnī)' },
  'Other principal readers; Shuʿba via al-ʿUlaymī, al-Aṣamm via al-Ṣarīfīnī, and al-Ḥarbī via Abū ʿAwn from al-Ṣarīfīnī; also the dual-face channels through al-Qāfalāʾī, Khalaf via Yaḥyā, and al-Dānī via al-Ṣarīfīnī. Abū Bakr\'s first-person account cites al-Aʿmash for this form':
    { who: 'rest shuba~', say: 'Remaining readers; Shuʿba via al-ʿUlaymī, al-Aṣamm via al-Ṣarīfīnī, and al-Ḥarbī via Abū ʿAwn from al-Ṣarīfīnī; also by the routes that transmit both forms (al-Qāfalāʾī, Khalaf via Yaḥyā, al-Dānī via al-Ṣarīfīnī)' },
  'Abū ʿAmr; Abū Jaʿfar; al-Dājūnī from Hishām in connection only; Yaʿqūb; al-Ḥulwānī from Hishām; report from Qunbul via Ibn Shanabūdh in both states':
    { who: 'abu-amr> abu-jafar> yaqub hisham~ qunbul~', say: 'Abū ʿAmr, Abū Jaʿfar and al-Dājūnī from Hishām in connection only; Yaʿqūb, al-Ḥulwānī from Hishām, and a report from Qunbul via Ibn Shanabūdh, in both states' },
  'Ibn Ḥabash from al-Sūsī; Abū Naṣr al-Shadhāʾī via Ibn Jumhūr; Shujāʿ, Ibn Jubayr, Abū Khallād, ʿAbd al-Wārith, al-Dājūnī via Ibn Jarīr from Abū ʿAmr':
    { who: 'susi~' },
  'al-Shanabūdhī via Ibn Jumhūr from al-Sūsī; ʿĀṣim al-Jaḥdarī':
    { who: 'susi~' },
  'Remaining principal readers/routes; Qunbul via Ibn Mujāhid, Ibn Thawbān, Ibn al-Ṣabbāḥ, Ibn ʿAbd al-Razzāq, Abū Rabīʿa; al-Ḥulwānī from al-Qawwās':
    { who: 'rest qunbul~' },
  'Remaining principal readers/routes excluding Abū Jaʿfar':
    { who: 'rest', say: 'Remaining readers' },
  'Ibn al-ʿAllāf → al-Nakhkhās → Ruways; Rawḥ b. Qurra and Fahd b. al-Ṣaqr from Yaʿqūb; Yūnus from Abū ʿAmr; Zayd b. ʿAlī; al-Zaʿfarānī':
    { who: 'ruways? abu-amr*' },
  'al-Shaṭawī → Ibn Hārūn → Ibn Wardān; Maymūna and al-Qūrasī from Abū Jaʿfar; Aḥmad b. Jubayr al-Anṭākī from Ibn Jammāz; ʿAbd Allāh b. al-Zubayr':
    { who: 'ibn-wardan? ibn-jammaz~' },
  'Abū Jaʿfar; Hubayra from Ḥafṣ via Fāris b. Aḥmad; Shayba; Ṭalḥa via al-Ḥulwānī':
    { who: 'abu-jafar hafs~', say: 'Abū Jaʿfar; Hubayra from Ḥafṣ via Fāris b. Aḥmad; also Shayba, and Ṭalḥa via al-Ḥulwānī' },
  'al-Nahrawānī → Zayd → Ibn Wardān':
    { who: 'ibn-wardan?' },
  'Remaining readers with construct case':
    { who: 'rest', say: 'Remaining readers, in the genitive' },
  'Remaining routes including Hishām via al-Dājūnī':
    { who: 'rest hisham~' },
  'Qunbul all routes; al-Bazzī via Iraqi routes from Abū Rabīʿa (al-Dānī through ʿAbd al-ʿAzīz al-Fārisī → al-Naqqāsh)':
    { who: 'qunbul bazzi~' },
  'Ibn Wardān; Ibn Jammāz majority; Qālūn Iraqi and some Maghribi/Egyptian routes; Abū ʿAmr via al-ʿUnwān and Shujāʿ report':
    { who: 'ibn-wardan ibn-jammaz~ qalun~ abu-amr~' },
  'Ruways; Ubayy b. Kaʿb':
    { who: 'ruways' },
  'Ruways via Abū al-Ṭayyib and al-Qāḍī Abū al-ʿAlāʾ → al-Nakhkhās → al-Tammār; Abū al-Faḍl al-Khuzāʿī from al-Nakhkhās; ʿĀṣim al-Jaḥdarī; ʿIṣma from Abū ʿAmr; report from Nāfiʿ; Ibn Miqsam; al-Zaʿfarānī':
    { who: 'ruways~ abu-amr* nafi*' },
  'Remaining principal readers/routes; other Ruways routes':
    { who: 'rest ruways~' },
  'Shuʿba via al-ʿUlaymī; Ibn ʿIṣām al-Aṣamm from Shuʿayb; al-Hudhalī via Nafṭawayh':
    { who: 'shuba~' },
  'Remaining principal readers/routes; other Shuʿba routes':
    { who: 'rest shuba~' },
  'Ibn Dhakwān via al-Taghlibī; reports Abū Zurʿa and Ibn al-Junayd':
    { who: 'ibn-dhakwan~' },
  'Ibn Kathīr; al-Dājūnī from Hishām except Hibat Allāh b. Salāma':
    { who: 'ibn-kathir hisham~' },
  'Nāfiʿ; Abū Jaʿfar; Ibn Dhakwān; al-Ḥulwānī from Hishām; Hibat Allāh b. Salāma from al-Dājūnī':
    { who: 'nafi abu-jafar ibn-dhakwan hisham~' },
  'Abū Jaʿfar; Abū ʿAmr in connection; Yaʿqūb; additional Qunbul report via Ibn Shanabūdh in both states':
    { who: 'abu-jafar> abu-amr> yaqub qunbul~', say: 'Abū Jaʿfar and Abū ʿAmr in connection; Yaʿqūb in both states; also a report from Qunbul via Ibn Shanabūdh in both states' },
  'Nāfiʿ; Abū Jaʿfar; Ibn Kathīr; Abū ʿAmr; Ibn Dhakwān; Hishām disagreement':
    { who: 'nafi abu-jafar ibn-kathir abu-amr ibn-dhakwan hisham~', say: 'Nāfiʿ; Abū Jaʿfar; Ibn Kathīr; Abū ʿAmr; Ibn Dhakwān; Hishām with disagreement' },
  'Abū Jaʿfar; Ṭalḥa; Shayba; ʿĪsā b. ʿUmar; Ibn Isḥāq; reports Naṣr b. ʿAlī and Maḥbūb b. al-Ḥasan from Abū ʿAmr':
    { who: 'abu-jafar abu-amr*' },
  'Ibn Jammāz; Shayba; Ibn Abī Uways from Nāfiʿ; al-Dānī from Ismāʿīl from Nāfiʿ':
    { who: 'ibn-jammaz nafi*' },
  'All readers except Nāfiʿ and Ḥafṣ from ʿĀṣim':
    { who: 'rest', say: 'Remaining readers' },
  'Abū Jaʿfar: al-Nashr expressly. Shayba and Ṭalḥa via al-Ḥulwānī: independently confirmed for this exact locus in al-Kāmil p.562. Fāris via Hubayra from Ḥafṣ: hold exact extension; keep Q9:36 report separate.; al-Khazzāz from Hubayra from Ḥafṣ is named at this verse in Abū Naṣr al-ʿIrāqī’s al-Ishāra. The exact Fāris attribution remains unconfirmed':
    { who: 'abu-jafar hafs~', say: 'Abū Jaʿfar; Shayba and Ṭalḥa via al-Ḥulwānī; al-Khazzāz from Hubayra from Ḥafṣ, named in Abū Naṣr al-ʿIrāqī’s al-Ishāra. An attribution to Ḥafṣ via Fāris is not confirmed here' },
  'Qunbul with disagreement':
    { who: 'qunbul~' },
  'Remaining principal readers except Nāfiʿ, Abū Jaʿfar and Ibn Kathīr':
    { who: 'rest', say: 'Remaining readers' },
  'Nāfiʿ; Abū Jaʿfar; Ibn Dhakwān. Also reported singly by al-Hudhalī from Hishām via al-Ḥulwānī, with no corroboration in Ibn al-Jazarī\'s account':
    { who: 'nafi abu-jafar ibn-dhakwan hisham?' },
  'Hishām via al-Ḥulwānī; al-Walīd b. Muslim from Ibn ʿĀmir':
    { who: 'hisham~' },
  'Nāfiʿ; Abū Jaʿfar with disagreement':
    { who: 'nafi abu-jafar~' },
  'Remaining principal readers/routes; Abū Jaʿfar disputed routes':
    { who: 'rest abu-jafar~', say: 'Remaining readers; Abū Jaʿfar by his other routes' },
  'Abū Jaʿfar; al-Azraq from Warsh; isolated al-Aṣbahānī and Qālūn routes':
    { who: 'abu-jafar warsh~ qalun?' },
  'Remaining principal readers/routes; disputed Qunbul routes':
    { who: 'rest qunbul~', say: 'Remaining readers; Qunbul by disputed routes' },
  'Nāfiʿ; Abū Jaʿfar; Ibn ʿĀmir; Ruways when starting only':
    { who: 'nafi abu-jafar ibn-amir ruways^' },
  'Remaining principal readers omit; Warsh also omits at pause. No Qunbul dispute documented at this locus in either checked section':
    { who: 'rest warsh|', say: 'Remaining readers; Warsh when pausing' },
  'Remaining principal readers/routes; connection-only readers in pause; Qunbul disputed routes':
    { who: 'rest qunbul~', say: 'Remaining readers; the readers named in connection only, when pausing; Qunbul by disputed routes' },
  'Hishām via al-Ḥulwānī (all routes); also al-Bakrāwī; al-Dājūnī and al-Akhfash routes as reported by Sibt al-Khayyāṭ; al-ʿAbbās b. al-Walīd al-Bayrūtī from his associates from Ibn ʿĀmir':
    { who: 'hisham~', say: 'Hishām via al-Ḥulwānī by all routes, and via al-Bakrāwī; by routes of al-Dājūnī and al-Akhfash as Sibṭ al-Khayyāṭ reports; al-ʿAbbās b. al-Walīd al-Bayrūtī from his associates from Ibn ʿĀmir' },
  'Remaining principal readers/routes; majority of al-Dājūnī routes and remaining Hishām routes':
    { who: 'rest hisham~' },
  'Abū Jaʿfar; Abū ʿAmr; Ḥamza; Warsh in connection; Yaʿqūb; al-Bazzī; Qunbul disputed in both states':
    { who: 'abu-jafar> abu-amr> hamza> warsh> yaqub bazzi qunbul~', say: 'Abū Jaʿfar, Abū ʿAmr, Ḥamza and Warsh in connection; Yaʿqūb and al-Bazzī in both states; Qunbul disputed in both states' },
  'Ruways via al-Qāḍī Abū al-ʿAlāʾ from al-Nakhkhās; Abū Zayd and Jabala from al-Mufaḍḍal; al-Ḥasan al-Baṣrī and others':
    { who: 'ruways?' },
  'Ruways via al-Qāḍī, Ibn al-ʿAllāf, al-Kārizīnī from al-Nakhkhās; al-Nakhkhās, Abū al-Ṭayyib and al-Shanabūdhī from al-Tammār':
    { who: 'ruways~' },
  'All routes admitted to al-Nashr':
    { who: 'every', say: 'The ten readers, by every route admitted to al-Nashr' },
  'al-Bazzī via Muḍar and al-Juddī; Ibn Faraḥ; reports of Ibn Shurayḥ, al-Mahdawī, Ibn Sufyān and Ibnā Ghalbūn':
    { who: 'bazzi?', say: 'Al-Bazzī via Muḍar and al-Juddī, and via Ibn Faraḥ, as Ibn Shurayḥ, al-Mahdawī, Ibn Sufyān and the two Ibn Ghalbūns report; not admitted to al-Nashr' },
  'Remaining principal readers/routes; Hishām and Ibn Dhakwān western routes':
    { who: 'rest hisham~ ibn-dhakwan~' },
  'al-Shaṭawī from Ibn Hārūn from al-Faḍl from Ibn Wardān; Ibn Miqsam; Qatāda; al-Ḥasan in one report':
    { who: 'ibn-wardan?' },
  'Ibn al-ʿAllāf from his teachers from al-Muʿaddal from Ibn Wahb from Rawḥ; ʿAṭāʾ b. Abī Rabāḥ':
    { who: 'rawh?' },
  'Remaining principal readers/routes; usual Rawḥ routes':
    { who: 'rest', say: 'Remaining readers; Rawḥ by his usual routes' },
  'Nāfiʿ; Abū Jaʿfar; Ibn Kathīr; Abū ʿAmr; Abū Bakr (Shuʿba); Ibn al-ʿAllāf from Rawḥ (choice)':
    { who: 'nafi abu-jafar ibn-kathir abu-amr shuba rawh?' },
  'Remaining principal readers/routes; usual Rawḥ; Ibn al-ʿAllāf choice':
    { who: 'rest', say: 'Remaining readers; Rawḥ by his usual routes, with Ibn al-ʿAllāf allowing either' },
  'Remaining principal readers/routes; exceptional Abū Jaʿfar route':
    { who: 'rest abu-jafar?', say: 'Remaining readers; Abū Jaʿfar in an isolated report' },
  'Nāfiʿ, Abū Jaʿfar and Hishām; Ibn Dhakwān with independently documented retained-yāʾ routes and disagreement over the two recitation states':
    { who: 'nafi abu-jafar hisham ibn-dhakwan~', say: 'Nāfiʿ; Abū Jaʿfar; Hishām; Ibn Dhakwān by the routes that keep the yāʾ, with disagreement over the two states' },
  'Hibat Allāh b. Jaʿfar from al-Muʿaddal from Rawḥ; Zayd and others from Yaʿqūb':
    { who: 'rawh? yaqub*' },
  'Remaining principal readers/routes; isolated Ibn Dhakwān route':
    { who: 'rest ibn-dhakwan?' },
  'Remaining principal readers/routes; Shuʿba via Shuʿayb al-Ṣarīfīnī from Yaḥyā; Khalaf from Yaḥyā; al-Aʿshā, al-Burjumī, Hārūn b. Ḥātim':
    { who: 'rest shuba~' },
  'Abū ʿAmr; Yaʿqūb; Warsh; specified Qālūn routes (see qualification)':
    { who: 'abu-amr yaqub warsh qalun~', say: 'Abū ʿAmr; Yaʿqūb; Warsh; Qālūn by specified routes: Ibn Būyān from Abū Ḥassān from Abū Nashīṭ' },
  'Remaining principal readers/routes; specified Qālūn routes; al-Walīd from Yaʿqūb (exceptional)':
    { who: 'rest qalun~', say: 'Remaining readers; Qālūn by specified routes, including al-Dānī’s own recitation via Abū Nashīṭ; al-Walīd from Yaʿqūb' },
  'Ibn Kathīr; Abū ʿAmr; Abū Jaʿfar; Shuʿba (isolated active report at Q40:40 only); Yaʿqūb':
    { who: 'ibn-kathir abu-amr abu-jafar shuba yaqub', say: 'Ibn Kathīr; Abū ʿAmr; Abū Jaʿfar; Shuʿba, with an isolated contrary report at Q 40:40; Yaʿqūb' },
  'Other principal readers/routes after excluding Ibn Kathīr, Abū ʿAmr, Abū Jaʿfar, Shuʿba and Yaʿqūb; isolated contrary report only at Q40:40':
    { who: 'rest', say: 'Remaining readers; Shuʿba only in an isolated report at Q 40:40' },
  'Ibn ʿĀmir; Ibn Wardān via al-Nahrawānī from his teachers from Ibn Shabīb from al-Faḍl; al-Hudhalī via all al-Faḍl routes':
    { who: 'ibn-amir ibn-wardan~' },
  'Remaining principal readers/routes; other Ibn Wardān routes':
    { who: 'rest ibn-wardan~' },
  'Remaining principal readers/routes; al-ʿUmarī from Abū Jaʿfar':
    { who: 'rest abu-jafar*' },
  'Remaining principal readers except Abū ʿAmr and Ibn Kathīr':
    { who: 'rest', say: 'Remaining readers' },
  'Ibn Wardān (principal); attributed to ʿAlī b. Abī Ṭālib; isolated Ibn Sawwār from Ibn Jammāz, not adopted as the principal allocation':
    { who: 'ibn-wardan ibn-jammaz?', say: 'Ibn Wardān; attributed to ʿAlī b. Abī Ṭālib; isolated Ibn Sawwār from Ibn Jammāz' },
  'Ibn Jammāz (principal); isolated Ibn Mihrān from Ibn Wardān, not adopted as the principal allocation':
    { who: 'ibn-jammaz ibn-wardan?', say: 'Ibn Jammāz; isolated Ibn Mihrān from Ibn Wardān' },
  'Remaining principal readers/routes; specified Ibn Wardān masculine routes':
    { who: 'rest ibn-wardan~', say: 'Remaining readers; Ibn Wardān by the routes that read the masculine' },
  'Ibn Dhakwān via al-Ṣūrī; al-Taghlibī; al-Mufaḍḍal from ʿĀṣim; ʿAlī b. Abī Ṭālib':
    { who: 'ibn-dhakwan~ asim*' },
  'Rawḥ via Ibn Mihrān; Zayd from Yaʿqūb; Ḥumayd; Mujāhid; others':
    { who: 'rawh? yaqub*' },
  'Remaining principal readers/routes; excludes isolated routes':
    { who: 'rest', say: 'Remaining readers' },
  'Remaining principal readers/routes in both states; Abū Jaʿfar, Abū ʿAmr and Warsh in pause only':
    { who: 'rest', say: 'Remaining readers in both states; Abū Jaʿfar, Abū ʿAmr and Warsh when pausing' },
  'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr; Yaʿqūb; ʿĀṣim; Idrīs from Khalaf via al-Shaṭṭī':
    { who: 'nafi abu-jafar abu-amr yaqub asim idris~' },
  'Remaining principal readers/routes; other Idrīs routes':
    { who: 'rest idris~' },
  'Remaining principal readers/routes in both states; Warsh in pause only':
    { who: 'rest', say: 'Remaining readers in both states; Warsh when pausing' },
  'Nāfiʿ; Abū Jaʿfar; Ḥamza; al-Kisāʾī; Khalaf; Shuʿba; specified Ruways routes when beginning (al-Jawharī/Ibn Miqsam via al-Tammār; Abū al-ʿAlāʾ/al-Kārizīnī via al-Naḥḥās)':
    { who: 'nafi abu-jafar hamza kisai khalaf shuba ruways~', say: 'Nāfiʿ; Abū Jaʿfar; Ḥamza; al-Kisāʾī; Khalaf al-ʿĀshir; Shuʿba; Ruways when starting, by specified routes (al-Jawharī and Ibn Miqsam via al-Tammār; Abū al-ʿAlāʾ and al-Kārizīnī via al-Naḥḥās)' },
  'Remaining principal readers/routes; Ruways in connection and, on the non-opening paths, also when beginning':
    { who: 'rest ruways~', say: 'Remaining readers; Ruways in connection, and by other routes also when starting' },
  'Remaining principal readers/routes; Rawḥ mainstream routes':
    { who: 'rest rawh', say: 'Remaining readers; Rawḥ by his usual routes' },
  'Rawḥ via Ibn Mihrān → Hibat Allāh; Zayd via al-Ḍarīr from Yaʿqūb; choice of Ibn Miqsam':
    { who: 'rawh? yaqub*' },
  'Qunbul via Ibn Shanabūdh; Ibn Abī Ḥaywa':
    { who: 'qunbul~' },
  'Remaining principal readers/routes; Hishām through the conventional al-Dājūnī report and exemplified via both branches in al-Tajrīd; Ibn Wardān majority scope':
    { who: 'rest hisham~ ibn-wardan~', say: 'Remaining readers; Hishām by the usual account of al-Dājūnī and some other routes; Ibn Wardān by most routes' },
  'Nāfiʿ, Abū Jaʿfar and Abū ʿAmr in connection only; Ibn Kathīr in both states, all without nūn assimilation':
    { who: 'nafi> abu-jafar> abu-amr> ibn-kathir' },
  'Readers outside Nāfiʿ, Abū Jaʿfar, Abū ʿAmr, Ibn Kathīr, Yaʿqūb and Ḥamza in both states; Nāfiʿ, Abū Jaʿfar, Abū ʿAmr in pause only':
    { who: 'rest', say: 'Remaining readers in both states; Nāfiʿ, Abū Jaʿfar and Abū ʿAmr when pausing' },
  'Yaʿqūb and Ḥamza, with assimilated nūns and retained yāʾ in both connected and pausal states':
    { who: 'yaqub hamza', say: 'Yaʿqūb and Ḥamza in both states, with the two nūns assimilated' },
  'In connection, remaining principal routes (with al-Mubhij\'s solitary Ibn Shanabūdh→Qunbul retention separately reported); in pause, stated deleting authorities and the deletion variants for Abū ʿAmr, Qālūn and Ḥafṣ; exclude Yaʿqūb and Ibn Shanabūdh→Qunbul from pause deletion':
    { who: 'rest rawh> warsh| abu-jafar| abu-amr~ qalun~ hafs~ qunbul~', say: 'In connection, the remaining readers. In pause, Warsh, Abū Jaʿfar and the remaining readers except Yaʿqūb and Ibn Shanabūdh from Qunbul; Abū ʿAmr, Qālūn and Ḥafṣ with disagreement' },
  'Remaining principal readers excluding the third-person and light-dhāl groups':
    { who: 'rest', say: 'Remaining readers' },
  'Ibn Kathīr; Abū ʿAmr; Yaʿqūb; specified Hishām, Ibn Dhakwān and Abū Bakr routes':
    { who: 'ibn-kathir abu-amr yaqub hisham~ ibn-dhakwan~ shuba~', say: 'Ibn Kathīr; Abū ʿAmr; Yaʿqūb; Hishām, Ibn Dhakwān and Shuʿba by specified routes' },
  'Yaʿqūb; Warsh (connection only)':
    { who: 'yaqub warsh>' },
  'Al-Dūrī; al-Sūsī via many authorities, including al-Dānī, Ibn Ghalbūn, Ibn Shurayḥ, Makkī':
    { who: 'duri-amr susi~' },
  'Remaining principal readers/routes; al-Sūsī via Ibn Sawwār and Abū al-ʿAlāʾ; optional alongside third person via al-Mahdawī and al-Hudhalī for both al-Sūsī and al-Dūrī and other Abū ʿAmr transmission':
    { who: 'rest susi~ duri-amr~', say: 'Remaining readers; al-Sūsī via Ibn Sawwār and Abū al-ʿAlāʾ; either form for both transmitters of Abū ʿAmr via al-Mahdawī and al-Hudhalī' },
  'al-Kisāʾī; Abū Jaʿfar on specified routes; Qālūn on specified routes':
    { who: 'kisai abu-jafar~ qalun~' },
  'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr; Ibn Kathīr both riwāyas via specified western and Egyptian transmissions, and Qunbul in majority Iraqi accounts':
    { who: 'nafi abu-jafar abu-amr ibn-kathir~', say: 'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr; Ibn Kathīr by specified western and Egyptian routes of both transmitters, and Qunbul in most Iraqi accounts' },
  'Remaining principal readers/routes; Ibn Kathīr via named quiescent al-Bazzī paths and rare Qunbul authorities outside baseline Ṭarīq Shāṭibiyya/Taysīr':
    { who: 'rest ibn-kathir~', say: 'Remaining readers; Ibn Kathīr by named routes of al-Bazzī, and rarely of Qunbul' },
  'Remaining principal readers and routes after excluding Yaʿqūb, Ibn Kathīr, Ḥamza, al-Kisāʾī, Khalaf (tenth) and Abū Bakr (Shuʿba)':
    { who: 'rest', say: 'Remaining readers' },
  'Remaining principal readers/routes; Yaʿqūb isolated report in al-Tadhkira':
    { who: 'rest yaqub?' },
  'Rawḥ; Qunbul via Ibn Mujāhid and al-Qāḍī Abū al-Faraj via Ibn Shanabūdh; Muḥammad b. Ḥamdūn al-Wāsiṭī and Aḥmad b. al-Ṣaqr Ibn Thawbān':
    { who: 'rawh qunbul~' },
  'Remaining principal readers/routes; Hishām (both al-Ḥulwānī and al-Dājūnī)':
    { who: 'rest hisham~', say: 'Remaining readers; Hishām by routes of both al-Ḥulwānī and al-Dājūnī' },
  'Abū Jaʿfar; Ibn Dhakwān; Hishām (both al-Ḥulwānī and al-Dājūnī)':
    { who: 'abu-jafar ibn-dhakwan hisham~', say: 'Abū Jaʿfar; Ibn Dhakwān; Hishām by routes of both al-Ḥulwānī and al-Dājūnī' },
  'ʿĀṣim; Ḥamza (Ḥafṣ fatḥ transmitted via ʿUbayd, Abū al-Rabīʿ al-Zahrānī and al-Fīl via ʿAmr)':
    { who: 'shuba hafs~ hamza', say: 'ʿĀṣim, for Ḥafṣ via ʿUbayd, Abū al-Rabīʿ al-Zahrānī and al-Fīl via ʿAmr; Ḥamza' },
  'Remaining principal readers/routes; Ḥafṣ via Ibn Hubayra, al-Qawwās and Zarʿān via ʿAmr; choice reported from ʿUbayd and ʿAmr':
    { who: 'rest hafs~' },
  'Remaining principal readers/routes excluding Ibn Kathīr':
    { who: 'rest', say: 'Remaining readers' },
  'Remaining principal readers/routes excluding Qunbul':
    { who: 'rest', say: 'Remaining readers' },
  'Nāfiʿ; Abū Jaʿfar; Ibn Kathīr; al-Ṣūrī and al-Taghlibī from Ibn Dhakwān; Salāma b. Hārūn and others via al-Akhfash':
    { who: 'nafi abu-jafar ibn-kathir ibn-dhakwan~' },
  'Remaining readers excluding Ḥamza and al-Kisāʾī; Ruways isolated in al-Tadhkira':
    { who: 'rest ruways?', say: 'Remaining readers; Ruways in an isolated report in al-Tadhkira' },
  'Ibn Mihrān from Hibat Allāh b. Jaʿfar from his associates from Rawḥ (isolated); Zayd from Yaʿqūb; also reported from ʿĀṣim and Abū ʿAmr':
    { who: 'rawh? yaqub* asim* abu-amr*' },
  'Usual reading':
    { who: 'rest', say: 'Remaining readers' },
  'Remaining principal readers except Abū Jaʿfar and Shuʿba':
    { who: 'rest', say: 'Remaining readers' },
  'Abū ʿAmr; Warsh in connection; al-Ḥanbalī isolated from Ibn Wardān in connection; Ibn Kathīr and Yaʿqūb in both states':
    { who: 'abu-amr> warsh> ibn-wardan? ibn-kathir yaqub' },
  'Remaining principal readers/routes; usual Yaʿqūb':
    { who: 'rest', say: 'Remaining readers; Yaʿqūb by his usual routes' },
  'Rawḥ; Ruways via al-Ḥammāmī, al-Saʿīdī and Abū al-ʿAlāʾ via al-Nakhkhās from al-Tammār; Abū al-Ṭayyib, Hibat Allāh and al-Shanabūdhī from al-Tammār':
    { who: 'rawh ruways~' },
  'al-Mubhij via al-Muʿaddal from Rawḥ (isolated); al-Ḥasan al-Baṣrī':
    { who: 'rawh?' },
  'Usual reading; contrast with isolated report':
    { who: 'rest', say: 'Remaining readers; Rawḥ by his usual routes' },
  'Ḥamza; additional reports: al-Aʿmash, al-Minqarī from ʿAbd al-Wārith from Abū ʿAmr, Ibn Abī Shurayḥ from al-Kisāʾī':
    { who: 'hamza kisai* abu-amr*' },
  'Abū Jaʿfar except isolated al-Hudhalī from Ibn Jammāz':
    { who: 'abu-jafar' },
  'Abū Jaʿfar; Qālūn in Iraqi routes and al-Dānī’s Jāmiʿ al-bayān; al-ʿUnwān':
    { who: 'abu-jafar qalun~' },
  'Ibn Kathīr; Warsh; al-Ḥulwānī from Hishām; Iraqi routes of Abū ʿAmr (except specified ikhtilās routes); Qālūn via Abū ʿAwn from al-Ḥulwānī and Abū Sulaymān; isolated Ibn Mihrān from Rawḥ':
    { who: 'ibn-kathir warsh hisham~ abu-amr~ qalun~ rawh?' },
  'Iraqi routes of Yaḥyā b. Ādam from Shuʿba (some restrict to Abū Ḥamdūn); also both forms from al-ʿUlaymī in al-Mubhij':
    { who: 'shuba~' },
  'Nāfiʿ; Abū Jaʿfar; Yaʿqūb; Ibn ʿĀmir specified routes':
    { who: 'nafi abu-jafar yaqub ibn-amir~', say: 'Nāfiʿ; Abū Jaʿfar; Yaʿqūb; Ibn ʿĀmir by specified routes' },
  'Remaining principal readers/routes; specified Ibn ʿĀmir third-person routes':
    { who: 'rest ibn-amir~', say: 'Remaining readers; Ibn ʿĀmir by his other routes' },
  'Abū Jaʿfar; Ibn ʿĀmir; Qālūn; al-Aṣbahānī from Warsh (with naql)':
    { who: 'abu-jafar ibn-amir qalun warsh~' },
  'Ibn ʿĀmir: al-Ṣūrī, al-Taghlibī, Aḥmad b. Anas, al-Tirmidhī, Ibn al-Muʿallā from Ibn Dhakwān; al-Naqqāsh via al-Akhfash; al-Dājūnī via Hishām and Ibn Dhakwān; further routes in source':
    { who: 'ibn-dhakwan~ hisham~', say: 'Ibn ʿĀmir: al-Ṣūrī, al-Taghlibī, Aḥmad b. Anas, al-Tirmidhī and Ibn al-Muʿallā from Ibn Dhakwān; al-Naqqāsh via al-Akhfash; al-Dājūnī via Hishām and Ibn Dhakwān' },
  'Remaining readers; Ibn ʿĀmir qaṭʿ routes, including al-Ḥulwānī; both from Ibn ʿĀmir accepted by author':
    { who: 'rest ibn-amir~', say: 'Remaining readers; Ibn ʿĀmir by other routes, including al-Ḥulwānī. Ibn al-Jazarī accepts both from Ibn ʿĀmir' },
  'Nāfiʿ; Ibn ʿĀmir; Yaʿqūb (except isolated Ibn Mihrān from Rawḥ)':
    { who: 'nafi ibn-amir yaqub' },
  'Abū Jaʿfar; al-Aṣbahānī from Warsh; Ismāʿīl b. Jaʿfar from Nāfiʿ':
    { who: 'abu-jafar warsh~ nafi*' },
  'Remaining principal readers (deletion)':
    { who: 'rest', say: 'Remaining readers' },
  'Qunbul via al-Shāṭibī; al-Hudhalī via Bakkār from Ibn Mujāhid and Abū Aḥmad al-Sāmarrī from Ibn Shanabūdh; Ibn Muḥayṣin via Naṣr b. ʿAlī':
    { who: 'qunbul~' },
  'Remaining principal readers/routes; al-Dājūnī and remaining Hishām routes':
    { who: 'rest hisham~' },
  'Ruways in both states with disagreement':
    { who: 'ruways~', say: 'Ruways in both states, with disagreement' },
  'Readers/routes and states not covered by retention':
    { who: 'rest', say: 'Remaining readers and routes, without the yāʾ' },
  'al-Sūsī in connection with disagreement':
    { who: 'susi~' },
  'Yaʿqūb in pause on his established principle; al-Sūsī with disagreement among those retaining in connection':
    { who: 'yaqub| susi~', say: 'Yaʿqūb when pausing, by his general rule; al-Sūsī, with disagreement among those who keep the yāʾ in connection' },
  'Ibn Jammāz; most Ibn Wardān routes':
    { who: 'ibn-jammaz ibn-wardan~' },
  'Ibn Wardān via Ibn al-ʿAllāf from Zayd; al-Khabbāzī from al-Faḍl; al-Ḥanbalī via Hibat Allāh from his father; both via al-Ḥulwānī':
    { who: 'ibn-wardan~' },
  'Nāfiʿ; Abū Jaʿfar; specified Ibn Dhakwān routes':
    { who: 'nafi abu-jafar ibn-dhakwan~', say: 'Nāfiʿ; Abū Jaʿfar; Ibn Dhakwān by specified routes' },
  'Ibn ʿĀmir majority routes':
    { who: 'hisham ibn-dhakwan~', say: 'Ibn ʿĀmir by most routes' },
  'Ibn Kathīr; Yaʿqūb in both states; Ibn Wardān; Warsh in connection; disagreement for Qālūn':
    { who: 'ibn-kathir yaqub ibn-wardan> warsh> qalun~', say: 'Ibn Kathīr and Yaʿqūb in both states; Ibn Wardān and Warsh in connection; Qālūn with disagreement' },
  'Remaining principal readers/routes; majority of Ibn Dhakwān routes':
    { who: 'rest ibn-dhakwan~' },
  'Ibn Kathīr; Yaʿqūb in both states; Abū Jaʿfar; Abū ʿAmr; Qālūn; al-Aṣbahānī in connection':
    { who: 'ibn-kathir yaqub abu-jafar> abu-amr> qalun> warsh~', say: 'Ibn Kathīr and Yaʿqūb in both states; Abū Jaʿfar, Abū ʿAmr, Qālūn and al-Aṣbahānī from Warsh in connection' },
  'Nāfiʿ; ʿĀṣim; Ḥamza; al-Kisāʾī; Khalaf (tenth reader); isolated al-Shanabūdhī via Ibn Hārūn from companions of Ibn Wardān':
    { who: 'nafi asim hamza kisai khalaf ibn-wardan?' },
  'Ibn Kathīr; Yaʿqūb; Abū ʿAmr specified sukūn routes; Ibn Dhakwān; Shuʿba; Hishām except al-Dājūnī':
    { who: 'ibn-kathir yaqub abu-amr~ ibn-dhakwan shuba hisham~', say: 'Ibn Kathīr; Yaʿqūb; Abū ʿAmr by the routes that read sukūn; Ibn Dhakwān; Shuʿba; Hishām except al-Dājūnī' },
  'Remaining principal readers/routes; Abū ʿAmr reduced-vowel routes separately recorded; Hishām via al-Dājūnī':
    { who: 'rest -abu-amr hisham~', say: 'Remaining readers; Hishām via al-Dājūnī. The other routes of Abū ʿAmr shorten the vowel (ikhtilās)' },
  'Nāfiʿ and the claimed Ibn Dhakwān routes (al-Ṣūrī except al-Muṭawwiʿī; specified al-Akhfash routes); solitary al-Tajrīd al-Fārisī from Hishām. Read the al-Taghlibī, Ibn Anas and Ibn al-Muʿallā parallel as Ibn Dhakwān, not Hishām':
    { who: 'nafi ibn-dhakwan~ hisham?', say: 'Nāfiʿ; Ibn Dhakwān via al-Ṣūrī (except al-Muṭawwiʿī) and by specified routes of al-Akhfash; a solitary report from Hishām via al-Fārisī in al-Tajrīd' },
  'Ḥamza; al-Kisāʾī; Khalaf (tenth reader); Ibn Dhakwān except Zayd via al-Ṣūrī':
    { who: 'hamza kisai khalaf ibn-dhakwan~' },
  'Remaining principal readers/routes; Ibn Dhakwān specifically via Zayd from al-Ṣūrī':
    { who: 'rest ibn-dhakwan~' },
  'ʿĀṣim; Ḥamza; Ibn Jammāz; Hishām with disagreement':
    { who: 'asim hamza ibn-jammaz hisham~' },
  'Remaining principal readers/routes; Hishām light routes':
    { who: 'rest hisham~', say: 'Remaining readers; Hishām by the routes that read the single mīm' },
  'Yaʿqūb; al-ʿUlaymī from Abū Bakr; Khalaf and Abū al-Ḥasan al-Khayyāṭ via Shuʿayb al-Ṣarīfīnī from Yaḥyā; ʿIṣma from Abū Bakr':
    { who: 'yaqub shuba~' },
  'Remaining principal readers/routes; isolated Ibn al-ʿAllāf route of Ruways':
    { who: 'rest ruways?' },
  'Yaʿqūb both states; Abū Jaʿfar and Abū ʿAmr connection; additional Qunbul via Ibn Shanabūdh report':
    { who: 'yaqub abu-jafar> abu-amr> qunbul?', say: 'Yaʿqūb in both states; Abū Jaʿfar and Abū ʿAmr in connection; also a report from Qunbul via Ibn Shanabūdh' },
  'Abū Bakr (Shuʿba); Ruways with disagreement':
    { who: 'shuba ruways~' },
  'Nāfiʿ, Abū ʿAmr, Ibn ʿĀmir, Abū Jaʿfar and Ruways outside Abū al-Ṭayyib retain still yāʾ in both states; Shuʿba and Ruways via Abū al-Ṭayyib retain it unopen at pause only':
    { who: 'nafi abu-amr ibn-amir abu-jafar ruways~ shuba|', say: 'Nāfiʿ, Abū ʿAmr, Ibn ʿĀmir, Abū Jaʿfar and Ruways (outside Abū al-Ṭayyib) in both states; Shuʿba and Ruways via Abū al-Ṭayyib when pausing' },
  'Abū Jaʿfar; Shayba; additional report from ʿĀṣim':
    { who: 'abu-jafar asim*' },
  'Remaining principal readers excluding Abū Jaʿfar':
    { who: 'rest', say: 'Remaining readers' },
  'Isolated Ibn al-ʿAllāf from al-Nakhkhās from al-Tammār from Ruways; Mūsā b. Isḥāq from Hārūn from Ḥusayn al-Juʿfī from Abū Bakr; al-Mundhir b. Muḥammad b. Hārūn from Abū Bakr; ʿAbd al-Ḥamīd b. Bakkār from Ibn ʿĀmir; al-Ḥasan al-Baṣrī; ʿUbayd b. ʿUmayr':
    { who: 'ruways? shuba? ibn-amir*' },
  'Principal consensus':
    { who: 'rest', say: 'Remaining readers' },
  'Nāfiʿ; Abū Jaʿfar; Ibn ʿĀmir; Yaʿqūb; al-Bazzī via ʿAbd al-ʿAzīz al-Fārisī and al-Shanabūdhī from al-Naqqāsh; al-Khuzāʿī, both al-Lahabīs, Ibn Hārūn; al-Dānī via Abū Rabīʿa':
    { who: 'nafi abu-jafar ibn-amir yaqub bazzi~' },
  'Short from al-Bazzī via Sibṭ al-Khayyāṭ (al-Naqqāsh and other Abū Rabīʿa routes and from al-Bazzī), Ibn Sawwār via Ibn Faraḥ, and Ibn Mujāhid via Muḍar b. Muḥammad; also the reading of Ibn Muḥayṣin. Al-Dānī via Abū al-Fatḥ from al-Sāmarrī is reported critically, not accepted into the al-Taysīr/al-Shāṭibiyya routes':
    { who: 'bazzi~', say: 'Al-Bazzī via Sibṭ al-Khayyāṭ (al-Naqqāsh and other routes of Abū Rabīʿa), Ibn Sawwār via Ibn Faraḥ, and Ibn Mujāhid via Muḍar b. Muḥammad; also Ibn Muḥayṣin. Al-Dānī’s report via Abū al-Fatḥ from al-Sāmarrī is cited critically' },
  'Shuʿba except isolated al-Nahrawānī report via Abū Ḥamdūn':
    { who: 'shuba' },
  'Remaining readers/routes excluding Abū Bakr':
    { who: 'rest', say: 'Remaining readers' },
  'Nāfiʿ; Abū Jaʿfar; Ruways except isolated al-Kārazīnī via al-Nakhkhās and Ṭāhir b. Ghalbūn via al-Jawharī from al-Tammār':
    { who: 'nafi abu-jafar ruways' },
  'Remaining readers/routes omit yāʾ; named connection-only readers omit it at pause':
    { who: 'rest', say: 'Remaining readers, without the yāʾ; the readers named in connection only, when pausing' },
  'Ibn Kathīr; Yaʿqūb in both states; Medinans and Abū ʿAmr in connection':
    { who: 'ibn-kathir yaqub nafi> abu-jafar> abu-amr>', say: 'Ibn Kathīr and Yaʿqūb in both states; Nāfiʿ, Abū Jaʿfar and Abū ʿAmr in connection' },
  'Abū Jaʿfar except al-Nahrawānī via ʿĪsā ibn Wardān':
    { who: 'ibn-jammaz ibn-wardan~' },
  'Remaining readers and al-Nahrawānī via ʿĪsā':
    { who: 'rest ibn-wardan~' },
  'Qunbul via Ibn Shanabūdh; al-Ḥulwānī from al-Qawwās; Ubayy b. Kaʿb; Ṭalḥa b. Muṣarrif; also al-Aʿmash':
    { who: 'qunbul~' },
  'Hishām; Qunbul through Ibn Mujāhid and Ibn Shanabūdh in al-Mustanīr; Ibn Dhakwān via al-Fārisī from al-Naqqāsh and Ibn al-Akhram; Ḥafṣ via Zarʿān from ʿAmr and other named routes; Qunbul and Ḥafṣ mixed s/ṣ routes':
    { who: 'hisham qunbul~ ibn-dhakwan~ hafs~', say: 'Hishām; Qunbul via Ibn Mujāhid, and via Ibn Shanabūdh in al-Mustanīr; Ibn Dhakwān via al-Fārisī from al-Naqqāsh and via Ibn al-Akhram; Ḥafṣ via Zarʿān from ʿAmr and other named routes' },
  'Remaining readers; Qunbul via Ibn Shanabūdh in al-Mubhij; Ibn Dhakwān via Ibn Sawwār and majority al-Naqqāsh; Ḥafṣ majority; Khallād via al-Ḥulwānī and Muḥammad b. Saʿīd':
    { who: 'rest -khalaf-hamza qunbul~ ibn-dhakwan~ hafs~ khallad~', say: 'Remaining readers; Qunbul via Ibn Shanabūdh in al-Mubhij; Ibn Dhakwān via Ibn Sawwār and most routes of al-Naqqāsh; Ḥafṣ by most routes; Khallād via al-Ḥulwānī and Muḥammad b. Saʿīd. Khalaf from Ḥamza, and Khallād by most routes, blend the ṣād with zāy (ishmām)' },
  'Ruways; Ibn ʿAbbās; Mujāhid; Manṣūr b. al-Muʿtamir; Ṭalḥa; Abū al-Jawzāʾ':
    { who: 'ruways' },
  'Remaining principal readers/routes; exceptional Shuʿba route':
    { who: 'rest shuba?', say: 'Remaining readers; Shuʿba in an isolated report' },
  'All principal readers per author':
    { who: 'every', say: 'The ten readers' },
  'Isolated Ibn Mihrān from Rawḥ; Abū Ḥaywa; also Zayd from Yaʿqūb':
    { who: 'rawh? yaqub*' },
  'Ḥamza; Abū Bakr via majority Iraqi routes; Ibn Mihrān from Yaḥyā b. Ādam; al-Dānī via Abū al-Fatḥ; al-Mubhij via Nifṭawayh':
    { who: 'hamza shuba~' },
  'Remaining readers; Abū Bakr via certain al-ʿUlaymī routes; both valid from Abū Bakr per majority Maghribis and Egyptians':
    { who: 'rest shuba~' },
  'al-Kisāʾī through specified routes; see pair matrix':
    { who: 'kisai~', say: 'Al-Kisāʾī by specified routes' },
  'Remaining readers; al-Kisāʾī through specified routes; see pair matrix':
    { who: 'rest kisai~', say: 'Remaining readers; al-Kisāʾī by specified routes' },
  'Ruways; isolated Ibn Mihrān from Rawḥ; also a report attributed to ʿĀʾisha via Abū Dāwūd':
    { who: 'ruways rawh?' },
  'Qunbul via Ibn Shanabūdh; Ibn Jurayj and Mujāhid; choice of Ibn Miqsam':
    { who: 'qunbul~' },
  'Nāfiʿ; Abū Jaʿfar; Ibn ʿĀmir; Ḥafṣ; majority routes of Abū Bakr including majority Iraqi Yaḥyā ibn Ādam routes':
    { who: 'nafi abu-jafar ibn-amir hafs shuba~' },
  'Remaining routes including Qunbul via Ibn Shanabūdh':
    { who: 'rest qunbul~' },
  'Rawḥ; Ibn Mihrān reports both from him':
    { who: 'rawh' },
  'Ibn Jammāz; ʿĪsā ibn Wardān except al-Nahrawānī; al-Kisāʾī in both riwāyas via specified routes':
    { who: 'ibn-jammaz ibn-wardan~ kisai~' },
  'Remaining readers; ʿĪsā via al-Nahrawānī; al-Kisāʾī in both riwāyas via specified routes':
    { who: 'rest ibn-wardan~ kisai~' },
  'Remaining readers; Warsh at pause':
    { who: 'rest warsh|', say: 'Remaining readers; Warsh when pausing' },
  'Third person: Ibn Kathīr, Yaʿqūb, Hishām, al-Ṣūrī from Ibn Dhakwān and most Iraqi al-Akhfash pathways. Al-Dānī\'s cited preference and first-person report for al-Akhfash are not Ibn al-Jazarī\'s own blanket claim; preserve the separately named second-person exceptions':
    { who: 'ibn-kathir yaqub hisham ibn-dhakwan~', say: 'Ibn Kathīr; Yaʿqūb; Hishām; Ibn Dhakwān via al-Ṣūrī and most Iraqi routes from al-Akhfash' },
  'Remaining principal readers; other Hibat Allāh routes and al-Muṭawwiʿī from al-Aṣbahānī':
    { who: 'rest' },
  'Hishām via Ibn ʿAbdān from al-Ḥulwānī and al-Tajrīd through al-Fārisī from both al-Ḥulwānī and al-Dājūnī; other named authorities':
    { who: 'hisham~' },
  'All principal readers except isolated reports':
    { who: 'every', say: 'The ten readers, apart from isolated reports' },
  'Hishām (accepted book routes)':
    { who: 'hisham', say: 'Hishām' },
  'Yaʿqūb; Ḥafṣ; Hishām via al-Shanabūdhī, al-Naqqāsh, al-Azraq al-Jammāl, al-Ḥulwānī; Ibn Shanabūdh via al-Jammāl; Hibat Allāh ibn Salāma via Zayd ibn ʿAlī from al-Dājūnī; al-Shadhāʾī from al-Dājūnī':
    { who: 'yaqub hafs hisham~' },
  'Remaining principal readers; Hishām via Ibn ʿAbdān from al-Ḥulwānī, Abū al-Qāsim al-Zaydī, Abū Ḥafṣ al-Naḥwī, Ibn Abī Hāshim via al-Naqqāsh and al-Azraq; Ibn Mujāhid via al-Azraq; remaining al-Dājūnī routes':
    { who: 'rest hisham~' },
  'Nāfiʿ; Abū Jaʿfar; al-Kisāʾī; Abū Bakr; isolated al-Shanabūdhī and Ibn Shanabūdh routes from Hishām, al-Shahrazūrī from al-Naqqāsh for this occurrence':
    { who: 'nafi abu-jafar kisai shuba hisham?' },
  'Ibn Kathīr; Abū ʿAmr; al-Ḥulwānī from Hishām via Maghribis; al-Dājūnī from Hishām via Mashriqis; al-Akhfash from Ibn Dhakwān except al-Ṭabarī via al-Naqqāsh and al-Kārazīnī via Ibn al-Akhram; al-Ṣūrī via Zayd from al-Ramlī':
    { who: 'ibn-kathir abu-amr hisham~ ibn-dhakwan~' },
  'Remaining principal readers/routes; Mashriqis from al-Ḥulwānī and Maghribis from al-Dājūnī; al-Ṭabarī via al-Naqqāsh and al-Kārazīnī via Ibn al-Akhram; al-Ṣūrī except Zayd':
    { who: 'rest hisham~ ibn-dhakwan~' },
  'Remaining readers; Ibn Jammāz via al-Dūrī from Ismāʿīl, Ibn Ḥabīb and al-Masjidī; Qutayba reports hamza':
    { who: 'rest ibn-jammaz~' },
  'Remaining readers; al-Dūrī from al-Kisāʾī optional both per cited authorities':
    { who: 'rest duri-kisai~', say: 'Remaining readers; al-Dūrī from al-Kisāʾī allows either' },
  'Other principal readers; Ruways at beginning; isolated Ibn Mihrān via Hibat Allāh from al-Tammār from Ruways in both states':
    { who: 'rest ruways^' },
  'Ibn Kathīr; Abū ʿAmr; Yaʿqūb except Abū al-Ṭayyib from Ruways':
    { who: 'ibn-kathir abu-amr rawh ruways~' },
  'Abū Jaʿfar; Ḥafṣ; al-Ramlī via al-Ṣūrī and other Ibn Dhakwān routes; al-Shadhāʾī via Ibn al-Akhram and al-Akhfash; Aḥmad b. Anas from Ibn Dhakwān; Abū al-ʿAlāʾ from al-Dājūnī via Hishām; Ibrāhīm b. ʿAbbād from Hishām':
    { who: 'abu-jafar hafs ibn-dhakwan~ hisham~' },
  'Remaining principal readers/routes; al-Muṭawwiʿī from al-Ṣūrī and al-Akhfash; al-Ḥulwānī and remaining al-Dājūnī routes from Hishām; al-Taghlibī and Ibn al-Muʿallā from Ibn Dhakwān; Ibn Abī Ḥassān and al-Bāghandī from Hishām':
    { who: 'rest hisham~ ibn-dhakwan~' },
  'Abū ʿAmr; isolated Ibn Mihrān reports from Rawḥ and disputed Ruways report':
    { who: 'abu-amr rawh? ruways?' },
  'Pure ṣād: remaining principal readers after excluding specified sīn and ishmām routes; Qunbul via Ibn Shanabūdh in al-Mubhij and al-Dānī’s Jāmiʿ, plus routes with sīn in Q52:37 and ṣād here; Ibn Dhakwān through Ibn Sawwār and most al-Naqqāsh routes; Ḥafṣ in the majority and the mixed Q52/Q88 routes; Khallād via al-Ḥulwānī and Muḥammad b. Saʿīd al-Bazzāz. The source separately reports Muḥammad b. Lāḥiq through Sulaym and ʿAbd Allāh b. Ṣāliḥ from Ḥamza. Khalaf from Ḥamza and the majority for Khallād use ishmām, not plain ṣād':
    { who: 'rest -khalaf-hamza khallad~ qunbul~ ibn-dhakwan~ hafs~', say: 'Remaining readers; Qunbul via Ibn Shanabūdh in al-Mubhij and in al-Dānī’s Jāmiʿ; Ibn Dhakwān via Ibn Sawwār and most routes of al-Naqqāsh; Ḥafṣ by most routes; Khallād via al-Ḥulwānī and Muḥammad b. Saʿīd al-Bazzāz; also Muḥammad b. Lāḥiq through Sulaym and ʿAbd Allāh b. Ṣāliḥ from Ḥamza. Khalaf from Ḥamza, and Khallād by most routes, blend the ṣād with zāy (ishmām)' },
  'Other readers/states/routes':
    { who: 'rest', say: 'Remaining readers and routes, without the yāʾ' },
  'Warsh in connection; Yaʿqūb and Ibn Kathīr in both states, with Qunbul pause disagreement':
    { who: 'warsh> yaqub bazzi qunbul~', say: 'Warsh in connection; Yaʿqūb and Ibn Kathīr in both states, with disagreement from Qunbul when pausing' },
  'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr (disagreement) in connection; Yaʿqūb and al-Bazzī in both states':
    { who: 'nafi> abu-jafar> abu-amr~ yaqub bazzi', say: 'Nāfiʿ and Abū Jaʿfar in connection; Abū ʿAmr in connection, with disagreement; Yaʿqūb and al-Bazzī in both states' },
  'Abū ʿAmr; Yaʿqūb except al-Zubayrī from Rawḥ':
    { who: 'abu-amr ruways rawh~' },
  'Qunbul via Ibn Shanabūdh, Abū Rabīʿa, Ibn al-Ṣabbāḥ, al-ʿAbbās ibn al-Faḍl, Aḥmad ibn Muḥammad ibn Hārūn, Dulba al-Balkhī, Ibn Thawbān, Aḥmad ibn Muḥammad al-Yaqṭīnī, Muḥammad ibn ʿĪsā al-Jaṣṣāṣ; Ibn Mujāhid via Ṣāliḥ al-Muʾaddib, Bakkār ibn Aḥmad, al-Muṭawwiʿī, al-Shanabūdhī, ʿAbd Allāh ibn al-Yasaʿ al-Anṭākī, Zayd ibn Abī Bilāl and others; both forms in some paths':
    { who: 'qunbul~' },
  'Remaining principal readers; Qunbul via al-Zaynabī; Ibn Mujāhid via Abū al-Ḥasan al-Muʿaddal, Abū Ṭāhir ibn Abī Hāshim, Abū Ḥafṣ al-Kattānī and others; both forms in some paths':
    { who: 'rest qunbul~' },
  'Abū Jaʿfar; ʿIkrima; Shayba; Ibn ʿUtba; also reported from Ibn Kathīr':
    { who: 'abu-jafar ibn-kathir*' },
  'Al-ʿUmarī from Abū Jaʿfar':
    { who: 'abu-jafar*' },
  'Al-Ahwāzī in al-Iqnāʿ; followed by Abū al-ʿAlāʾ and those taking from him, attributed to Abū Jaʿfar':
    { who: 'abu-jafar?' },
  'Nāfiʿ; Hishām; Ḥafṣ; al-Bazzī with disagreement':
    { who: 'nafi hisham hafs bazzi~' },
  'Remaining readers/routes, including alternative al-Bazzī report':
    { who: 'rest bazzi~' },
  'Ruways via al-Nakhkhās from al-Tammār (al-Kārazīnī and al-Jawharī paths), Aḥmad ibn Muḥammad al-Yaqṭīnī and others from al-Tammār; ʿAbd al-Salām al-Muʿallim from Ruways; Abū al-Fatḥ al-Naḥwī from Yaʿqūb; ʿAbd Allāh ibn al-Qāsim al-Madanī; Abū al-Sammāl; ʿĀṣim al-Jaḥdarī; Ibn Abī Surayj from al-Kisāʾī; also al-Ḥasan al-Baṣrī':
    { who: 'ruways~ kisai*' },
  'Remaining al-Tammār associates from Ruways; other principal readers subject to isolated Rawḥ report':
    { who: 'rest ruways~', say: 'Remaining readers; the remaining associates of al-Tammār from Ruways' },
  'Nāfiʿ; Ibn Kathīr; Abū ʿAmr; Yaʿqūb; al-Kisāʾī; Khalaf via Isḥāq and Idrīs via al-Muṭawwiʿī, Ibn Miqsam, al-Qaṭīʿī':
    { who: 'nafi ibn-kathir abu-amr yaqub kisai ishaq idris~' },
  'Isolated Abū Aḥmad ʿAbd al-Salām ibn al-Ḥusayn al-Baṣrī al-Jūkhānī via al-Ushnānī from ʿUbayd ibn al-Ṣabbāḥ from Ḥafṣ; also Abū Bakr Muḥammad ibn Yazīd ibn Hārūn al-Qaṭṭān via ʿAmr ibn al-Ṣabbāḥ from Ḥafṣ':
    { who: 'hafs?' },
  'Abū al-Karam al-Shahrazūrī, al-Miṣbāḥ, isolated report from Rawḥ':
    { who: 'rawh?' },
  'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr in connection; Yaʿqūb in both states; reported Qunbul via Ibn Shanabūdh':
    { who: 'nafi> abu-jafar> abu-amr> yaqub qunbul~', say: 'Nāfiʿ, Abū Jaʿfar and Abū ʿAmr in connection; Yaʿqūb in both states; also reported from Qunbul via Ibn Shanabūdh' },
  'Abū Jaʿfar; Abū ʿAmr in connection; Yaʿqūb in both states; reported Qunbul via Ibn Shanabūdh':
    { who: 'abu-jafar> abu-amr> yaqub qunbul~', say: 'Abū Jaʿfar and Abū ʿAmr in connection; Yaʿqūb in both states; also reported from Qunbul via Ibn Shanabūdh' },
  'Abū Jaʿfar; Warsh in connection':
    { who: 'abu-jafar> warsh>', say: 'Abū Jaʿfar and Warsh in connection' },
  'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr; al-Kisāʾī in connection; Ibn Kathīr; Yaʿqūb in both states':
    { who: 'nafi> abu-jafar> abu-amr> kisai> ibn-kathir yaqub', say: 'Nāfiʿ, Abū Jaʿfar, Abū ʿAmr and al-Kisāʾī in connection; Ibn Kathīr and Yaʿqūb in both states' },
  'Abū Jaʿfar; Abū ʿAmr in connection; Yaʿqūb; Qunbul via Ibn Shanabūdh (reported)':
    { who: 'abu-jafar> abu-amr> yaqub qunbul~', say: 'Abū Jaʿfar and Abū ʿAmr in connection; Yaʿqūb in both states; also reported from Qunbul via Ibn Shanabūdh' },
  'Nāfiʿ; Abū ʿAmr in connection only; Ibn Kathīr; Yaʿqūb both states':
    { who: 'nafi> abu-amr> ibn-kathir yaqub', say: 'Nāfiʿ and Abū ʿAmr in connection only; Ibn Kathīr and Yaʿqūb in both states' },
  'Abū Jaʿfar; Yaʿqūb in pause':
    { who: 'abu-jafar yaqub|' },
  'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr connection; Ibn Kathīr; Yaʿqūb connection and pause':
    { who: 'nafi> abu-jafar> abu-amr> ibn-kathir yaqub', say: 'Nāfiʿ, Abū Jaʿfar and Abū ʿAmr in connection; Ibn Kathīr and Yaʿqūb in both states' },
  'Abū Jaʿfar; Abū ʿAmr; Warsh in connection; Yaʿqūb and al-Bazzī in both states':
    { who: 'abu-jafar> abu-amr> warsh> yaqub bazzi', say: 'Abū Jaʿfar, Abū ʿAmr and Warsh in connection; Yaʿqūb and al-Bazzī in both states' },
  'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr in connection; Ibn Kathīr and Yaʿqūb in both states':
    { who: 'nafi> abu-jafar> abu-amr> ibn-kathir yaqub', say: 'Nāfiʿ, Abū Jaʿfar and Abū ʿAmr in connection; Ibn Kathīr and Yaʿqūb in both states' },
  'Nāfiʿ; Abū Jaʿfar; Abū ʿAmr in connection; Yaʿqūb and Ibn Kathīr in both states':
    { who: 'nafi> abu-jafar> abu-amr> yaqub ibn-kathir', say: 'Nāfiʿ, Abū Jaʿfar and Abū ʿAmr in connection; Yaʿqūb and Ibn Kathīr in both states' },
  'Nāfiʿ; Abū Jaʿfar; Ibn ʿĀmir; Abū Bakr (Shuʿba) in connection and pause; Ibn Kathīr, al-Kisāʾī, Khalaf and Ḥafṣ in pause only':
    { who: 'nafi abu-jafar ibn-amir shuba ibn-kathir| kisai| khalaf| hafs|', say: 'Nāfiʿ, Abū Jaʿfar, Ibn ʿĀmir and Shuʿba in both states; Ibn Kathīr, al-Kisāʾī, Khalaf al-ʿĀshir and Ḥafṣ when pausing only' },
  'Abū ʿAmr; Yaʿqūb; Ḥamza in both states; Ibn Kathīr, al-Kisāʾī, Khalaf and Ḥafṣ in connection only':
    { who: 'abu-amr yaqub hamza ibn-kathir> kisai> khalaf> hafs>', say: 'Abū ʿAmr, Yaʿqūb and Ḥamza in both states; Ibn Kathīr, al-Kisāʾī, Khalaf al-ʿĀshir and Ḥafṣ in connection only' },
  'ʿĀṣim; Ḥamza; al-Kisāʾī; Khalaf (tenth reader); Ruways in connection':
    { who: 'asim hamza kisai khalaf ruways>' },
  'Ibn Kathīr; ʿĀṣim; al-Kisāʾī; Hishām via the predominant al-Ḥulwānī path and some mixed-scope transmissions; Ibn Wardān through al-Nahrawānī\'s accepted minority transmission':
    { who: 'ibn-kathir asim kisai hisham~ ibn-wardan~', say: 'Ibn Kathīr; ʿĀṣim; al-Kisāʾī; Hishām by most routes of al-Ḥulwānī and some others; Ibn Wardān via al-Nahrawānī' },
};

/* Words where al-Nashr separates connection from pause but the catalog's
   wording, shared with other verses, does not. Keyed by the reading's id. */
export const BY_READING = {
  /* Q 11:46: with the yāʾ in connection, without it in pause. */
  'NJ-02427': { who: 'qalun warsh| abu-jafar| ibn-dhakwan hisham~', say: 'Qālūn, Ibn Dhakwān, al-Ḥulwānī from Hishām, and Hibat Allāh b. Salāma from al-Dājūnī; Abū Jaʿfar and Warsh when pausing' },
  'NJ-02428': { who: 'rest', say: 'Remaining readers; Abū ʿAmr when pausing' },
  /* Q 27:36: the open yāʾ belongs to connection only. */
  'NJ-01392': { who: 'nafi> abu-jafar> abu-amr> hafs> ruways>', say: 'Nāfiʿ, Abū Jaʿfar, Abū ʿAmr, Ḥafṣ and Ruways in connection' },
  /* Q 36:23: open in connection, still in pause. */
  'NJ-01087': { who: 'abu-jafar>', say: 'Abū Jaʿfar in connection' },
  'NJ-01088': { who: 'abu-jafar| yaqub|', say: 'Abū Jaʿfar and Yaʿqūb when pausing' },
  /* Q 43:68: open in connection, still in pause. */
  'NJ-00887': { who: 'shuba> ruways~', say: 'Shuʿba in connection; Ruways via Abū al-Ṭayyib in connection' },
};
