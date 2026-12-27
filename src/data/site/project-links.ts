/* The research projects as the site's menus list them: the header's Projects
   menu (ProjectNavigation.astro) and the tiles in the footer
   (SiteFooter.astro). `id` names the project's dither ground in
   public/images/projects. */
export interface ProjectLink {
  id: 'hadith' | 'tafsir' | 'qiraat' | 'history' | 'icma';
  title: string;
  arabic: string;
  href: string;
  description: string;
}

export const PROJECT_LINKS: ProjectLink[] = [
  { id: 'hadith', title: 'Hadith Corpus', arabic: 'الحديث', href: '/projects/hadith/', description: 'Early texts in Arabic and English' },
  { id: 'tafsir', title: 'Tafsīr', arabic: 'التفسير', href: '/projects/tafsir/', description: 'Early commentaries in English' },
  { id: 'qiraat', title: 'Qira’at Atlas', arabic: 'القراءات', href: '/projects/qiraat/', description: 'The ten readings compared' },
  { id: 'history', title: 'History (Tārīkh)', arabic: 'التاريخ', href: '/projects/history/', description: 'Early histories in English' },
  { id: 'icma', title: 'ICMA Register', arabic: 'الإسناد والمتن', href: '/projects/icma/', description: 'Traditions traced and dated' },
];
