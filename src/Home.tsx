'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { flushSync } from 'react-dom';
import {
  IconCopy,
  IconMoon,
  IconSun,
} from './components/icons';
import GradientASCII from './components/GradientASCII';
import MembrereFooter from './components/MembrereFooter';
import ProfileCard, {
  type ProfileCardSocialLink,
} from './components/ProfileCard';
import { sendContactEmail } from './emailjs-config';
import './Home.css';

// Vite asset URLs: ensures local images are included in production builds.
const PORTFOLIO_ASSETS = import.meta.glob(
  './assets/**/*.{png,jpg,jpeg,webp,gif,svg,pdf}',
  { eager: true, query: '?url', import: 'default' }
) as Record<string, string>;


/* =========================================================================
   CONSOLIDATION PASS - one page file, one stylesheet
   -------------------------------------------------------------------------
   The page was reorganized from a single 4.5k-line file into focused
   modules; this pass folds those modules BACK into this file at the
   owner's request - no separate component, hook or data files anymore:

     - ./data/portfolio.ts         -> the CONTENT DATA block below (only
                                      the constants the mounted page
                                      consumes; the parked components'
                                      values were dropped with their
                                      readers)
     - ./hooks/portfolio.ts        -> the SHARED BEHAVIOR block below
                                      (theme, reduced-motion, in-page
                                      scroll, section reveal; the hooks
                                      file's roadmap wave/progress hooks
                                      had no readers - the roadmap below
                                      runs its own newer in-file wiring -
                                      so they are not carried over)
     - ./components/TypedHello.tsx -> the greeting's typing loop, run
                                      inside the Portfolio component
                                      itself (constants below, effect in
                                      the component body, markup in the
                                      About identity column; its styles -
                                      .portfolio-about__hello* - were
                                      already in Portfolio.css)

   The only import that remains besides react / react-dom is the
   untouched icon set (./components/icons.tsx). No new files, no new
   dependencies, no behavior changes.
   ========================================================================= */

/* =========================================================================
   CONTENT DATA (formerly ./data/portfolio.ts)
   ========================================================================= */

/* NAVIGATION - the floating navigation panel's destinations, in this
   exact order: HOME -> ABOUT ME -> EXPERIENCE -> WORK PROCESS ->
   CASE STUDY -> CONTACT (the page's own section arrangement - the Work
   Process section stands between the Experience section and the Case
   Study showcase, and the Case Study showcase stands as its own block
   before Let's Talk). Each target is a section id elsewhere in the
   portfolio page. Text-only labels: the panel renders them UPPERCASE
   via CSS (text-transform) while the data keeps its mixed-case
   values. The scroll spy drives the links' aria-current active state. */
type NavLink = {
  id: string;
  label: string;
};

const NAV_LINKS: NavLink[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  /* "Work Process" (this pass, per the brief) - the navigation entry
     for the three-step Work Process section (id="work-process"), which
     renders between the Experience section and the Case Study showcase.
     Same treatment as the other destinations: a real section anchor,
     the scroll spy drives its active state, and the dropdown renders
     its label ("Work Process" reads as two words at the panel's
     compact scale - the label override map below carries no entry for
     it, so the data's own label renders). */
  { id: 'work-process', label: 'Work Process' },
  /* "Selected Works" - the navigation entry for the Case Study showcase
     (id="case-study"), which stands as its own block between the
     Experience section and Let's Talk: main nav and mobile menu. It
     shares its destination with the About section's "Selected Works"
     action (SELECTED_WORK_TARGET below). The id is the anchor already
     present in the project. */
  { id: 'case-study', label: 'Selected Works' },
  { id: 'contact', label: 'Contact' }
];

/* The About section's portrait: the portfolio's own portrait asset
   (src/assets/images/profile.png - THIS PASS, back to the correct asset
   per the brief; the interim square substitution is reverted), presented
   by the ProfileCard component in the About section's center column.
   THIS PASS ALSO FIXES THE REPORTED IMAGE ARTIFACT (the glowing,
   gradient-like effect on the image's right side and the gap risk it
   implied): the source was the card's lighting stack, not the image -
   the holographic foil layer (spectrum + bars, mix-blended, running at
   the mount's holo 0.8) and the pointer-driven sheen / glare / shade
   layers all render OVER the photo once the pointer goes active, and
   the foil's rainbow bands land hardest wherever the photo is
   brightest. The mounting now passes holo={0} and glare={0} (both
   reference-native prop values - ProfileCard.tsx itself is untouched),
   which hold every lighting layer at opacity 0 permanently: the
   portrait reads clean and continuous, with only the card's own bottom
   scrim + name band over it. The photo crop returns to the component
   default (object-fit: cover, object-bottom) - the interim
   object-position override is removed from Portfolio.css - and the
   layer's own parallax overdraw still keeps every tilt/shift from
   exposing a sliver of the tile's gradient backdrop, so no gaps can
   open on any side. */
const PROFILE_CARD_AVATAR_URL = PORTFOLIO_ASSETS['./assets/images/profile.png'];

/* THE AVAILABILITY STATUS (this pass, per the brief) - the indicator is a
   SINGLE STATIC phrase now: "Available for Work" only. The former
   rotation ("Open for Freelance" as the second phrase) is REMOVED
   entirely - no rotating slot, no swap timer, no stacked phrases, no
   .pc-status-swap markup: the phrase renders once, plainly, wherever
   the indicator shows (the About section's under-ABOUT-ME line on
   phones, the Profile Card's own status line on desktop). */
const AVAILABILITY_STATUS = 'Available for Work';

/* THE CARD'S SOCIAL LINKS (this pass) - the owner's real social
   destinations, replacing the card's generic Contact button (the footer's
   Connect group carries the SAME destinations - one set of channels
   everywhere; see the MembrereFooter mount below). The card renders each
   as a small tile pill with the brand glyph, a new-tab anchor and an
   accessible label. No other destination is invented. */
const PROFILE_CARD_SOCIAL_LINKS: readonly ProfileCardSocialLink[] = [
  {
    kind: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com/karlmembrere'
  },
  {
    kind: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/krl.mmbrr/?hl=en'
  },
  {
    kind: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/karl-justine-membrere-723787434/'
  }
];

/* The resume / CV PDF the secondary "Download CV" action links to, served
   alongside the rest of the project's static assets. The action is a
   plain anchor with a `download` attribute. */
const RESUME_URL = PORTFOLIO_ASSETS['./assets/pdf/Karl-Justine-Membrere-Resume.pdf'];

/* "Selected Works" button destination - the About section's action button
   scrolls to the "Selected works" showcase, which stands as its own block
   between the Experience section and Let's Talk (the showcase root
   carries id="case-study"; see SELECTED_PROJECTS below). The main
   navigation and the mobile menu point at this same id (the "Selected
   Works" entry in NAV_LINKS above). The scrollToId helper keeps its hash
   fallback for safety wherever the target lives. */
const SELECTED_WORK_TARGET = 'case-study';

/* ABOUT ME STATEMENT (THIS PASS, per the brief): the description is
   REPLACED by the owner's new sentence:
   "I create meaningful digital experiences through thoughtful
   interface design and interactive prototypes using Figma."
   The word "Figma" renders INSIDE the sentence as an INLINE TECHNOLOGY
   BADGE (.portfolio-about__tech-badge in Portfolio.css): the REAL
   Figma SVG asset (src/assets/svg/figma.svg) + the label "Figma", in
   a rounded-corner, dashed-outline pill that rides inline with the
   paragraph's own text flow (see the statement markup below). The
   former verb constant (the frozen rotating word "Design") is retired
   with the old sentence. Nothing else about the statement's layout
   changes - same h3, same measure, same type scale; the other About
   animations (the greeting's typing loop, the section reveal
   stagger) are untouched. */
const ABOUT_STATEMENT_FIGMA_SVG = PORTFOLIO_ASSETS['./assets/svg/figma.svg'];

/* CONTACT EMAIL - the ONE mailbox every contact surface uses.
   -------------------------------------------------------------------------
   The portfolio sources carry NO email address, so NONE is invented here:
   the constant ships EMPTY. While it is empty the Let's Talk section hides
   the email + copy row (no fabricated contact data is displayed).
   EMAILJS INTEGRATION PASS: the form's "Send Message" action no longer
   composes a mailto draft - it posts through EmailJS (./emailjs-config.ts,
   the owner's existing Service / Template / Public Key configuration) and
   EmailJS delivers every message to the Gmail recipient configured in the
   service's dashboard. This constant is now ONLY the display address for
   the email + copy row in the intro column: filling it in (the owner's
   real address) immediately shows that row; the delivery recipient itself
   is managed in the EmailJS dashboard, never in code. */
const CONTACT_EMAIL = '';

/* SELECTED PROJECTS - the "Selected Works" showcase (the CASE STUDY
   block). The six showcased projects, presented by the Selected Works
   showcase that this file renders between the Experience section and
   Let's Talk (the showcase root carries id="case-study" - the
   destination of the "Selected Works" action via SELECTED_WORK_TARGET
   above, and of the "Selected Works" entry in NAV_LINKS). It is its own
   page block, placed after Experience so the page reads exactly HOME ->
   ABOUT ME -> EXPERIENCE -> CASE STUDY -> CONTACT. The banners are
   STATIC presentations: no click modal, no case study view.

   THIS PASS - each project presents its name, its DESCRIPTION (the
   concise summary below each title) and its CATEGORIES: the separate
   design disciplines the project belongs to (project type + design
   specialization), rendered as individual tags in the existing
   dot-separated label row - never one combined string. The six keep the
   established order: NORVA, Planty, Nova AI, Music Player, Car Rental,
   FLOWZA.

   - banner : the six REAL banner assets under src/assets/banner/,
     referenced with the same project-relative path convention as the
     other images in this file (PROFILE_CARD_AVATAR_URL). Nothing is
     placeholderd or regenerated.
   - alt    : each banner's accessible description. */
type SelectedProject = {
  id: string;
  title: string;
  banner: string;
  alt: string;
  categories: readonly string[];
  description: string;
};

const SELECTED_PROJECTS: readonly SelectedProject[] = [
  {
    id: 'norva',
    title: 'NORVA',
    banner: PORTFOLIO_ASSETS['./assets/banner/Norva_Banner.png'],
    alt: 'NORVA project banner',
    categories: ['E-commerce', 'Web Design', 'UI/UX Design'],
    description:
      'A fashion e-commerce website designed to deliver a refined and engaging online shopping experience through a clean interface, elegant visual presentation, and intuitive product browsing.'
  },
  {
    id: 'planty',
    title: 'Planty',
    banner: PORTFOLIO_ASSETS['./assets/banner/Planty_Banner.png'],
    alt: 'Planty project banner',
    categories: ['E-commerce', 'Mobile Application Design', 'UI/UX Design'],
    description:
      'A plant-focused mobile shopping application designed to provide a convenient and engaging shopping experience through intuitive navigation, product discovery, and a user-friendly mobile interface.'
  },
  {
    id: 'novaai',
    title: 'Nova AI',
    banner: PORTFOLIO_ASSETS['./assets/banner/NOVAAI_Banner.png'],
    alt: 'Nova AI project banner',
    categories: ['AI-Powered Chatbot', 'Mobile Application Design', 'UI/UX Design'],
    description:
      'An AI-powered chat application designed to provide users with an intuitive conversational experience through a clean interface and accessible chatbot interactions.'
  },
  {
    id: 'music-player',
    title: 'Music Player',
    banner: PORTFOLIO_ASSETS['./assets/banner/MusicPlayer_Banner.png'],
    alt: 'Music Player project banner',
    categories: ['Music Streaming', 'Web Application Design', 'Web Design', 'UI/UX Design'],
    description:
      'A web-based music streaming application designed to provide an engaging listening experience through an intuitive interface, accessible music controls, and organized music discovery.'
  },
  {
    id: 'car-rental',
    title: 'Car Rental',
    banner: PORTFOLIO_ASSETS['./assets/banner/CarRental_Banner.png'],
    alt: 'Car Rental project banner',
    categories: ['Car Rental', 'Mobile Application Design', 'UI/UX Design'],
    description:
      'A car rental mobile application designed to simplify the vehicle rental experience through intuitive navigation, accessible vehicle information, and a user-friendly booking interface.'
  },
  {
    id: 'flowza',
    title: 'FLOWZA',
    banner: PORTFOLIO_ASSETS['./assets/banner/FLOWZA_Banner.png'],
    alt: 'FLOWZA project banner',
    categories: ['Web-Based Dashboard', 'Web Design', 'UI/UX Design'],
    description:
      'A web-based dashboard platform designed to present information in a structured and accessible way through organized data visualization, intuitive navigation, and a clear interface.'
  }
];

/* CASE STUDY CONTENT - adopted from the old Laravel portfolio draft.
   -------------------------------------------------------------------------
   SOURCE: the draft's projectData object (uploaded portfolio.js) and its
   home.blade.php case study page. The draft is used ONLY as a content
   source: every string below is the draft's own copy, transferred
   VERBATIM (overview, problem, solution, design approach, key features,
   outcome, tagline, platform, category) and organized per project - the
   draft's visual design (margins, type, layout, palette) is NOT adopted.
   Nothing is invented: sections the draft does not carry are omitted.

   The interface screenshots follow the draft's gallery order for each
   project exactly (the same order its Home masonry grouped them by),
   and point at the project's own assets under src/assets/interfaces/
   (the same string-path convention the rest of this file uses for
   project images). shotLayout mirrors the draft's platform field:
   'mobile' renders the tall phone screens in a responsive grid,
   'web' stacks the wide desktop screens full-width - both keep each
   image's natural aspect ratio (no stretching, no cropping).

   Keys match SELECTED_PROJECTS ids ('music-player' / 'car-rental' carry
   the draft's musicplayer / carrental content). */
type CaseStudyShot = {
  src: string;
  alt: string;
};

type CaseStudyFeature = {
  title: string;
  description: string;
};

type CaseStudy = {
  id: string;
  tagline: string;
  platform: string;
  category: string;
  overview: string;
  problem: string;
  solution: string;
  designApproach: string;
  keyFeatures: readonly CaseStudyFeature[];
  outcome: string;
  shots: readonly CaseStudyShot[];
  shotLayout: 'mobile' | 'web';
};

const CASE_STUDIES: Record<string, CaseStudy> = {
  novaai: {
    id: 'novaai',
    tagline: 'An AI-powered mobile application for conversations, creativity, and problem-solving.',
    platform: 'Mobile Application',
    category: 'AI Chat Assistant',
    overview: 'Nova AI is a mobile app that helps users ask questions, solve problems, generate content, and explore ideas through AI-powered conversations, unifying text chat, voice interaction, and content creation in one interface.',
    problem: 'Users need convenient access to AI for everyday tasks. When text chat, voice, and content creation are split across separate experiences, the journey feels fragmented, and previous conversations are hard to revisit.',
    solution: 'Nova AI brings its core interaction modes together in one mobile experience. A centralized dashboard gives access to text chat, voice, content creation, and conversation history.',
    designApproach: 'The design simplifies navigation, organizes the main AI features, and makes it easy to move from onboarding to a preferred interaction mode.',
    keyFeatures: [
      {
        title: 'Onboarding and Login',
        description: 'Introduces the app\'s potential uses, offers email and social sign-in, and includes terms and conditions where shown.'
      },
      {
        title: 'Centralized Dashboard',
        description: 'Provides access to the main AI interaction modes and presents conversation history for revisiting.'
      },
      {
        title: 'Talk with Bot',
        description: 'A voice-based AI interaction experience with spoken input where implemented.'
      },
      {
        title: 'Chat with Bot',
        description: 'Supports text-based conversations and questions, with AI-generated responses.'
      },
      {
        title: 'Create with Bot',
        description: 'An entry point for AI-assisted content generation and creative exploration.'
      },
      {
        title: 'Conversation History',
        description: 'Lets users revisit and continue earlier conversations where supported.'
      }
    ],
    outcome: 'Nova AI makes AI assistance more accessible through a unified mobile experience, clearer feature navigation, and convenient access to different interaction modes.',
    shots: [
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NOVAAI_SplashScreen.png'], alt: 'NOVA AI Splash Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NOVAAI_LoginScreen.png'], alt: 'NOVA AI Login Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NOVAAI_DashboardScreen.png'], alt: 'NOVA AI Dashboard Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NOVAAI_TalkScreen.png'], alt: 'NOVA AI Talk Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NOVAAI_ChatScreen.png'], alt: 'NOVA AI Chat Screen' }
    ],
    shotLayout: 'mobile'
  },
  flowza: {
    id: 'flowza',
    tagline: 'A centralized project management dashboard for better team collaboration.',
    platform: 'Web Application',
    category: 'System Dashboard Design',
    overview: 'Flowza is a project management dashboard concept that helps teams organize projects, manage tasks, monitor progress, and collaborate in one workspace.',
    problem: 'Tracking multiple projects, deadlines, and team activity is difficult. Without a clear overview, teams struggle to spot overdue tasks, monitor performance, and stay on top of upcoming deadlines.',
    solution: 'Flowza consolidates project tracking, task management, team collaboration, and progress insights in one dashboard, using navigation, summary cards, charts, activity feeds, and notifications.',
    designApproach: 'The design prioritizes workspace organization and information hierarchy through summary cards, charts, task overviews, and team activity summaries.',
    keyFeatures: [
      {
        title: 'Workspace Navigation',
        description: 'Branding and profile info, with main navigation (Overview, Projects, Tasks, Team, Calendar), collaboration tools (Messages, Notifications), Reports, and a workspace selector.'
      },
      {
        title: 'Project Overview',
        description: 'Active Projects, Tasks Due Soon, Overdue Tasks, and Overall Progress summaries.'
      },
      {
        title: 'Project Progress Chart',
        description: 'Visualizes progress across Website Redesign, Mobile App, Marketing Campaign, Brand Refresh, and Client Portal, with existing chart controls preserved.'
      },
      {
        title: 'Task Overview',
        description: 'A donut chart representing Overdue, To Do, In Progress, and Completed tasks.'
      },
      {
        title: 'Team Activity',
        description: 'Activity across the days shown in the interface (Monday through Saturday). Treat any displayed figure, such as +18.4%, as sample data.'
      },
      {
        title: 'Notifications and Deadlines',
        description: 'Example tasks like Homepage Design (due today) and Mobile Navigation (due tomorrow) with relevant task information.'
      },
      {
        title: 'Team Workspace Selector',
        description: 'Lets users select a team or workspace via the existing dropdown.'
      }
    ],
    outcome: 'Flowza is designed to improve project visibility, simplify task tracking, and keep teams organized and aligned through a centralized dashboard.',
    shots: [
      { src: PORTFOLIO_ASSETS['./assets/interfaces/FLOWZA_DashboardScreen1.png'], alt: 'FLOWZA Dashboard Screen 1' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/FLOWZA_DashboardScreen2.png'], alt: 'FLOWZA Dashboard Screen 2' }
    ],
    shotLayout: 'web'
  },
  planty: {
    id: 'planty',
    tagline: 'A seamless mobile shopping experience for plant lovers.',
    platform: 'Mobile Application',
    category: 'Mobile E-commerce',
    overview: 'Planty is a mobile shopping experience that helps users discover indoor plants, explore product details, manage a cart, and purchase through available payment methods.',
    problem: 'Discovering and purchasing plants becomes difficult when product info, categories, and checkout aren\'t organized clearly. Shoppers need to browse, review details and prices, manage quantities, and understand totals before buying.',
    solution: 'Planty unifies plant discovery, product information, favorites, cart management, and checkout in one mobile shopping experience.',
    designApproach: 'The design uses clear product cards, organized categories, intuitive navigation, and readable order summaries for a straightforward shopping journey.',
    keyFeatures: [
      {
        title: 'Splash Screen',
        description: 'Introduces the experience with the message: "Explore beautiful indoor plants for every room, style, and lifestyle."'
      },
      {
        title: 'Plant Discovery Dashboard',
        description: 'Promotional banner "Your Perfect Plant Awaits" with All Plants, New Arrivals, and Popular categories, plus product photos, names, prices, and favorite controls.'
      },
      {
        title: 'Search and Filtering',
        description: 'Helps users search for indoor plants and narrow their selection via the filtering interface.'
      },
      {
        title: 'Product Details',
        description: 'Plant photos, product name, price, and description, with Add to Cart, Favorite, and Buy Now actions where shown.'
      },
      {
        title: 'Shopping Cart',
        description: 'Selected products, quantities, and stock info where available, with item amounts, tax, total, and checkout access.'
      },
      {
        title: 'Checkout and Payment',
        description: 'Supports the payment options shown in the project, including card payment and cash on delivery.'
      },
      {
        title: 'Product Purchase Flow',
        description: 'Buy Now interface lets users review product info, description, price, and quantity before proceeding.'
      }
    ],
    outcome: 'Planty is designed to make plant discovery more convenient, product selection clearer, and the mobile checkout experience easier to follow.',
    shots: [
      { src: PORTFOLIO_ASSETS['./assets/interfaces/Planty_SplashScreen.png'], alt: 'Planty Splash Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/Planty_HomeScreen.png'], alt: 'Planty Home Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/Planty_CartScreen.png'], alt: 'Planty Cart Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/Planty_ItemDetailsScreen.png'], alt: 'Planty Item Details Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/Planty_QuantityScreen.png'], alt: 'Planty Quantity Screen' }
    ],
    shotLayout: 'mobile'
  },
  norva: {
    id: 'norva',
    tagline: 'A modern e-commerce experience for everyday fashion essentials.',
    platform: 'Website',
    category: 'Fashion E-commerce',
    overview: 'Norva is a fashion e-commerce concept focused on jackets, pants, and everyday essentials, combining product discovery, curated collections, browsing, and brand storytelling in a clean, editorial experience.',
    problem: 'Fashion shopping feels disconnected when product discovery, collection navigation, and brand storytelling lack consistent presentation. Shoppers need a straightforward way to explore products while understanding the brand\'s style, quality, and identity.',
    solution: 'Norva combines intuitive navigation, curated collections, new arrivals, and editorial brand content within a modern e-commerce interface.',
    designApproach: 'The design emphasizes minimalism, visual hierarchy, typography, product imagery, and clear navigation, balancing shopping with brand storytelling.',
    keyFeatures: [
      {
        title: 'Navigation',
        description: 'Home, Shop, Jackets, Pants, New Arrivals, About, and Contact, with search, cart, and profile controls where shown.'
      },
      {
        title: 'Hero Section',
        description: 'Shop Now and Explore Collection actions, introducing the brand\'s focus on premium materials, clean silhouettes, and everyday wear.'
      },
      {
        title: 'Promotional Marquee',
        description: 'Scrolling text highlighting Premium Materials, Modern Fit, and Everyday Wear.'
      },
      {
        title: 'Featured Collections',
        description: 'Curated jacket and pants collections, including "The New Standard" and supporting copy about everyday outerwear and essentials.'
      },
      {
        title: 'New Arrivals',
        description: 'Essential Overshirt, Urban Utility Jacket, Relaxed Cargo Pants, and Wide-Leg Trouser, preserving existing product numbering.'
      },
      {
        title: 'Brand Storytelling',
        description: 'Introduces Norva as a brand focused on modern outerwear and everyday essentials, with a mission of combining quality, comfort, and confidence.'
      },
      {
        title: 'Brand Statistics',
        description: 'Customer Satisfaction 90%, Customers 10K+, Established 2026, and Industry Fashion and Apparel. Treat as displayed interface content, not verified metrics.'
      },
      {
        title: 'Footer',
        description: 'Norva brand presentation with "Find Your Everyday Fit" messaging, preserving existing social and shopping links (Jackets, Pants, New Arrivals, Bestsellers) and About links (About Us, Our Story, Materials, Journal).'
      }
    ],
    outcome: 'Norva is designed to provide intuitive product browsing while presenting a modern, refined fashion brand identity.',
    shots: [
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NORVA_HomeWeb.png'], alt: 'NORVA Home Web' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NORVA_Jacket&PantsWeb.png'], alt: 'NORVA Jackets & Pants Web' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NORVA_NewArrivalsWeb.png'], alt: 'NORVA New Arrivals Web' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/NORVA_About&FooterWeb.png'], alt: 'NORVA About & Footer Web' }
    ],
    shotLayout: 'web'
  },
  'music-player': {
    id: 'music-player',
    tagline: 'An immersive music streaming experience connecting listeners to music and friends.',
    platform: 'Web Application',
    category: 'Music Streaming',
    overview: 'Music Player is a music streaming web app concept that helps users discover artists, explore trending songs and genres, manage playlists, and connect with friends through listening activity.',
    problem: 'Music discovery, personal libraries, and friends\' listening activity feel fragmented across different interfaces. Users need a centralized experience for discovering songs, controlling playback, managing favorites, and exploring music with friends.',
    solution: 'The interface combines music discovery, playback controls, personal libraries, and social activity, with organized navigation and curated sections.',
    designApproach: 'The design focuses on intuitive navigation, clear music categorization, an engaging listening experience, and social features that complement the core playback.',
    keyFeatures: [
      {
        title: 'Main Navigation',
        description: 'Home, Library, Playlists, Favorites, Recents, and Activity, with Messages, Notifications, Profile, and Settings.'
      },
      {
        title: 'Music Discovery',
        description: 'Categories including Discover, Popular, Latest, and Trending, with search where shown.'
      },
      {
        title: 'Popular Artists',
        description: 'Artists shown in the supplied design, including Ariana Grande, The Weeknd, Taylor Swift, and Chase Atlantic.'
      },
      {
        title: 'Trending Songs',
        description: 'Example entries like Ariana Grande — "Hate That I Made You Love Me" and The Weeknd — "One of the Girls." Treat as sample content, not live trending data.'
      },
      {
        title: 'Recently Played',
        description: 'Helps users return to previously played tracks, with the existing play-again interaction where implemented.'
      },
      {
        title: 'Player Controls',
        description: 'Playback, volume, fullscreen, and lyrics controls, with the option to add the current song to a playlist where supported.'
      },
      {
        title: 'Personal Library',
        description: 'Access to playlists, favorites, and recently played tracks.'
      },
      {
        title: 'Friend Activity',
        description: 'Example friend activity, including Rio Belmendoza listening to Miguel, with listening and messaging interactions where implemented.'
      },
      {
        title: 'Music Genres',
        description: 'Pop, Hip-Hop, Electronic Music, Smooth Jazz, K-pop, and Acoustic Music.'
      },
      {
        title: 'Messages and Notifications',
        description: 'Existing communication and account-update interfaces where implemented.'
      }
    ],
    outcome: 'Music Player is designed to make music discovery, playlist management, and connecting with friends more seamless and engaging.',
    shots: [
      { src: PORTFOLIO_ASSETS['./assets/interfaces/MusicPlayer1.png'], alt: 'Music Player Screen 1' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/MusicPlayer2.png'], alt: 'Music Player Screen 2' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/MusicPlayer3.png'], alt: 'Music Player Screen 3' }
    ],
    shotLayout: 'web'
  },
  'car-rental': {
    id: 'car-rental',
    tagline: 'A mobile car rental experience for discovering vehicles and booking your preferred ride.',
    platform: 'Mobile Application',
    category: 'Car Rental / Travel',
    overview: 'Car Rental is a mobile app concept that helps users explore available rental cars, discover vehicle locations on a map, save favorites, review details, and book a car for their travel needs.',
    problem: 'Finding a suitable rental car means comparing vehicles, prices, features, and pickup locations. When these details are hard to browse or spread across disconnected screens, booking becomes less convenient.',
    solution: 'Car Rental unifies vehicle discovery, search and filtering, favorites, vehicle details, map-based pickup info, and rental actions in one mobile experience.',
    designApproach: 'The design focuses on clear vehicle presentation, scannable car info, accessible search and category navigation, and a straightforward path from discovery to booking, with map and pickup info for collection points.',
    keyFeatures: [
      {
        title: 'Splash Screen and Introduction',
        description: 'Headline "Find Your Car" with the message "Fast booking, trusted vehicle, effortless travel all in one app" and an "Explore Now" button.'
      },
      {
        title: 'Home Dashboard and Current Location',
        description: 'User\'s current or selected address at the top, with notification and profile access, search and filtering, and a promotional banner "Reserve Early, Up to 40% Off" with a three-slide carousel.'
      },
      {
        title: 'Vehicle Categories',
        description: 'Categories with a "View All" option, including All, Toyota, Honda, and Vans, matching the supplied interface.'
      },
      {
        title: 'Featured Vehicle Cards',
        description: 'Vehicle image, name, short description, customer review rating, rental price, and a details arrow. Example: Honda Civic Type R with a sample 4.5 rating.'
      },
      {
        title: 'Bottom Navigation',
        description: 'Home, Calendar, Favorites, and Profile, with a clear active state and access to saved vehicles and account or rental screens.'
      },
      {
        title: 'Vehicle Details',
        description: 'Vehicle name, rental price, image, description, and features or performance info. Example: "High-performance engine, powerful acceleration, thrilling performance." Includes a favorite action and a "Rent Now" button.'
      },
      {
        title: 'Map-Based Pickup and Location Details',
        description: 'Map with the user\'s position or selected location, a "You\'re Here" or "Pick Up Here" indicator, and pickup address. Example current location: One Market Street, San Francisco, CA 94105. Example pickup: Embarcadero, San Francisco, CA 94111. Treat as illustrative content. Distance in miles and/or estimated travel time shown where available.'
      },
      {
        title: 'Rental Review and Confirmation',
        description: 'Selected car and rental details, with a review score (e.g., 4.7/5.0), reviewer profile images, rental price (e.g., $65.89), and a "Rent Now" button.'
      }
    ],
    outcome: 'Car Rental is designed to make vehicle discovery more convenient, comparisons easier to follow, pickup info clearer, and the journey from selecting a car to initiating a rental more straightforward.',
    shots: [
      { src: PORTFOLIO_ASSETS['./assets/interfaces/CarRental_SplashScreen.png'], alt: 'Car Rental Splash Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/CarRental_HomeScreen.png'], alt: 'Car Rental Home Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/CarRental_CarDetailsScreen.png'], alt: 'Car Rental Car Details Screen' },
      { src: PORTFOLIO_ASSETS['./assets/interfaces/CarRental_CarMapScreen.png'], alt: 'Car Rental Car Map Screen' }
    ],
    shotLayout: 'mobile'
  }
};

/* EXPERIENCE - professional experience, on-the-job training and capstone
   work.
   -------------------------------------------------------------------------
   The content is the reference timeline (originally transferred VERBATIM
   from the Laravel draft) as UPDATED by the owner's correction passes: the
   freelance and OJT entries carry the corrected positions, employment
   types and dates below (the OJT title explicitly reads "Web Developer").
   THIS PASS - the FREELANCE title reverts to exactly "UI/UX Designer":
   the "Front-end Web Developer" qualifier is removed from the position per
   the brief, and the entry's description, dates and every other detail
   are unchanged. The CAPSTONE role title becomes the specific, professional
   role the project asked for - "UI/UX Designer, Web & Mobile Application
   Developer" - naming exactly the responsibilities the portfolio already
   documents for the capstone (UI/UX design + building the project's web
   and mobile applications): no technology, duty or claim is invented, and
   the capstone's description, details and dates are untouched.
   `subtitle` is the entry's employment
   type qualifier (rendered under the role title - see the timeline
   markup); `details` is the fuller responsibilities / accomplishments
   kept from the source. */

/* The professional timeline - three entries, newest first (matching the
   reference's top-to-bottom order). Each entry carries its date range,
   role title, employment type and the reference's supporting copy. */
type ExperienceEntry = {
  id: string;
  date: string;
  title: string;
  subtitle?: string;
  location?: string;
  description?: string;
  details?: readonly string[];
};

const EXPERIENCE_TIMELINE: readonly ExperienceEntry[] = [
  {
    id: 'exp-freelance',
    date: 'August 2026 – Present',
    title: 'UI/UX Designer',
    subtitle: 'Freelance',
    description:
      'Designing and prototyping user interfaces and user experiences for clients and personal projects, including mobile applications, websites, and other services.'
  },
  {
    id: 'exp-ojt',
    date: 'March 2026 – June 2026',
    title: 'UI/UX Designer & Web Developer',
    subtitle: 'Internship / On-the-Job Training',
    location: 'City Health Office I, Urdaneta City, Pangasinan, Philippines',
    details: [
      'Encoded and updated patient records in the City Health Office I system.',
      'Prepared and issued medical certificates following office procedures.',
      'Designed and developed a Queueing Management System for triage doctors and encoders, organizing patient flow and preventing queue manipulation.'
    ]
  },
  {
    id: 'exp-capstone',
    date: '2025–2026',
    title: 'UI/UX Designer, Web & Mobile Application Developer',
    subtitle: 'Capstone Project',
    description:
      'A multi-platform health services management system for the City Health Office of Urdaneta City.',
    details: [
      'Designed and developed the web and mobile applications for City Health Connect, our capstone project: a multi-platform health services management system for the City Health Office of Urdaneta City.',
      'Built features for patient registration and records, queue management, and patient access to City Health Office services.'
    ]
  }
];

/* EXPERIENCE TIMELINE STOPS - the section's compact timeline entries.
   -------------------------------------------------------------------------
   THIS PASS - NATURAL, WORK-FIRST SUMMARIES WITH BOLD HIGHLIGHTS (per the
   refinement brief): each description leads with WHAT I DID OR CONTRIBUTED
   and only then names the organization, office or project - and it now
   carries BOLD SEGMENTS so the key responsibilities and accomplishments
   stand out to clients and recruiters. The copy is plain, natural
   professional prose: no dash-style constructions, no connector-heavy
   phrasing, 2-3 concise sentences per entry. Nothing is invented - every
   fact still comes from the VERBATIM timeline above (its description +
   details fields, re-worded and reordered):
     - freelance : the original one-sentence description, kept verbatim
                   (per the brief) as a single unbolded segment;
     - OJT       : the records / certificates work and the Queuing
                   Management System first, then the office and province;
     - capstone  : the web and mobile application work and its features
                   first, then the capstone framing and the office it
                   serves. (The capstone entry REMAINS part of the
                   timeline - it is not removed.)
   The bold segments render as <strong> elements (styled in
   Portfolio.css); unbolded segments render as plain text. */
type SummarySegment = {
  text: string;
  bold?: boolean;
};

type ExperienceStop = {
  id: string;
  date: string;
  title: string;
  subtitle?: string;
  summary: readonly SummarySegment[];
  current?: boolean;
};

const bold = (text: string): SummarySegment => ({ text, bold: true });
const plain = (text: string): SummarySegment => ({ text });

const EXPERIENCE_STOPS: readonly ExperienceStop[] = EXPERIENCE_TIMELINE.map(
  (entry, index) => ({
    id: entry.id,
    date: entry.date,
    title: entry.title,
    subtitle: entry.subtitle,
    summary:
      entry.id === 'exp-ojt'
        ? [
            plain('I '),
            bold('encoded and updated patient records'),
            plain(', '),
            bold('prepared and issued medical certificates'),
            plain(', and '),
            bold('designed and developed a Queueing Management System'),
            plain(' that organized patient flow and prevented queue manipulation for '),
            bold('City Health Office I'),
            plain(' in Urdaneta City.')
          ]
        : entry.id === 'exp-capstone'
          ? [
              plain('I '),
              bold('designed and developed the web and mobile applications'),
              plain(' for City Health Connect, '),
              bold('our capstone project'),
              plain(
                ': a multi-platform health services management system for the '
              ),
              bold('City Health Office of Urdaneta City'),
              plain(
                ', covering patient registration and records, queue management, and patient access to services.'
              )
            ]
          : [
              plain(entry.description ?? '')
            ],
    current: index === 0
  })
);

/* =========================================================================
   SHARED BEHAVIOR (formerly ./hooks/portfolio.ts)
   -------------------------------------------------------------------------
   The behavior layer the page consumes, in-file per the consolidation
   pass (module-scope helpers + hooks; the component calls them exactly
   as it called the hook module's exports, so every call site is
   unchanged):

     - prefersReducedMotion() -> boolean
     - scrollToId(id)         -> smooth scroll + hash fallback
     - usePortfolioTheme()    -> [theme, setTheme]
         setTheme applies html[data-theme] (Portfolio.css keys the global
         color-scheme / body ground off `html[data-theme='dark']`), keeps
         colorScheme in sync and persists the choice.
     - type ThemeMode         -> 'light' | 'dark'
   ========================================================================= */
type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'portfolio-theme';

/* Motion preference - every animated surface checks this. */
const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* In-page navigation - smooth scroll + the hash fallback that keeps the
   destination honest even when the target is not mounted (the brief's
   required safety net). */
const scrollToId = (id: string): void => {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (!el) {
    if (window.location.hash !== `#${id}`) {
      window.location.hash = `#${id}`;
    }
    return;
  }
  el.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start'
  });
};

/* =========================================================================
   CROSS MARQUEE CONTENT (this pass, per the brief's decorative crossed
   marquee between About Me and Experience) - the design specialties the
   two ribbons repeat, and the copy count that keeps every ribbon filled
   through the wrap, the drag and the resize. The wrap period is ONE
   sequence (8 phrases + their star separators, spaced by the track/seq
   flex gaps); each track carries SEVEN copies, so even at an 8K-wide
   viewport the visible window (ribbon width ~1.32 x viewport) plus one
   full spare sequence always stays covered - no blank edge can reach
   the screen at any offset in (-period, 0]. The markup is built ONCE at
   module scope: both ribbons render the same immutable element list
   (React elements are descriptors - reusing the array twice is safe and
   keeps the band's DOM cheap).
   ========================================================================= */
const CROSS_SPECIALTIES: readonly string[] = [
  'UI/UX DESIGN',
  'WEB DESIGN',
  'MOBILE APP DESIGN',
  'DASHBOARD DESIGN',
  'WIREFRAMING',
  'PROTOTYPING',
  'DESIGN SYSTEM',
  'VISUAL DESIGN'
];

const CROSS_SEQUENCE_COPIES = 7;

/* THE SEPARATOR ICON (this refinement pass): the owner-supplied SVG
   starburst - its EXACT path geometry, carried verbatim below -
   replaces the former text glyph between the phrases. Portfolio.css
   fills the artwork through the THEME-DRIVEN --cx-star token
   (.portfolio-cross__star / __star-svg): white (#FAFBF7) on the
   light-mode black grounds, black (#111111) on the dark-mode white
   grounds - only the established black/white pair, no blue anywhere
   in the band. The icon is sized in EM off the band's own type token
   (--cx-size), so it scales proportionally with the responsive type
   ramp at every breakpoint and stays vector-sharp at every screen
   density. */
const CROSS_TRACK_ITEMS = Array.from(
  { length: CROSS_SEQUENCE_COPIES },
  (_, copy) => (
    <span className="portfolio-cross__seq" key={copy}>
      {CROSS_SPECIALTIES.flatMap((label, i) => [
        <span className="portfolio-cross__item" key={`i${i}`}>
          {label}
        </span>,
        <span className="portfolio-cross__star" key={`s${i}`}>
          <svg
            className="portfolio-cross__star-svg"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M 152 70.059 L 201.539 20.519 L 235.48 54.461 L 185.941 104 L 256 104 L 256 152 L 185.941 152 L 235.48 201.539 L 201.539 235.48 L 152 185.941 L 152 256 L 104 256 L 104 185.941 L 54.46 235.48 L 20.52 201.539 L 70.059 152 L 0 152 L 0 104 L 70.059 104 L 20.519 54.46 L 54.461 20.52 L 104 70.059 L 104 0 L 152 0 Z" />
          </svg>
        </span>
      ])}
    </span>
  )
);

/* PASS 10 - RETURN REVEAL targets: the five Home section roots. The case
   study view renders none of these classes at its TOP level (its explore
   section nests .portfolio-works__grid INSIDE a .portfolio-cs container),
   so at exit time - when the Home page is the mounted view - the selector
   matches exactly the sections the reveal animates. The reveal is
   OPACITY-ONLY on purpose: two of the roots (.portfolio-works /
   .portfolio-experience) are not positioned elements, and a transform
   would re-anchor their absolutely-positioned descendants for the
   animation's duration - a pure fade has no such side effects. */
const HOME_RETURN_SELECTOR = [
  '.portfolio-hero',
  '.portfolio-about',
  '.portfolio-works',
  '.portfolio-experience',
  '.portfolio-contact'
].join(', ');
const HOME_RETURN_CLASS = 'portfolio-home-return';
/* The keyframes name the animationend listener filters on (identical to
   the class name in Portfolio.css; kept as its own constant so the JS
   contract with the stylesheet stays explicit). */
const HOME_RETURN_ANIMATION = 'portfolio-home-return';

/* =========================================================================
   SCROLL MOTION - the shared scroll-progress engine (this pass, per the
   brief's UNIFIED ANIMATION SYSTEM item)
   -------------------------------------------------------------------------
   One small requestAnimationFrame engine drives the portfolio's
   scroll-responsive surfaces. This pass RESTORES THE FOOTER'S ORIGINAL
   BEHAVIOR (per the brief): the footer's driver is fully retired and
   the footer no longer participates in the system - it scrolls with
   the document, one pixel per pixel, exactly as the original
   implementation did. The remaining surface:
     THE PROFILE CARD'S HERO -> ABOUT JOURNEY - a progress value
     written on the card mount as --pcj-progress (0 at the Hero
     anchor, 1 at the About slot), consumed by Portfolio.css as the
     card's flip transforms (see the PROFILE CARD JOURNEY block
     there).
   ENGINE CONTRACT (per surface, declared once per call):
     const stop = driveScrollProgress(el, {
       id: 'profile-card-journey',
       measure: () => { ... return rawProgress },
       apply: (p) => { el.style.setProperty('--pcj-progress', p.toFixed(4)) },
       onIdle: (p) => {} // optional settle callback at both ends
     });
   - measure() returns the RAW scroll progress 0..1 (clamped inside);
     measure is re-run on every scroll / resize / rAF tick.
   - The written value is SMOOTHED toward the raw target with a
     critically-damped exponential interpolation (the same
     natural-easing family the page's own motion uses), so fast
     scrolling stays connected (never delayed or floaty) and slow
     scrolling moves gradually and precisely. The smoothing factor is
     small by design: the output follows the actual scroll input
     closely - the fluidity comes from per-frame subpixel
     interpolation, not from inertia (no artificial delays, no
     rubber-banding).
   - The engine only runs while |target - current| > epsilon; at rest
     it cancels its rAF, writes the final value once and toggles
     data-scroll-motion='idle' (the CSS will-change hint then stops
     applying). One shared passive scroll listener (added once per
     surface, removed on cleanup), passive: true, and cleanup returns
     from the effect - no React state updates anywhere on the scroll
     path, so no re-render churn.
   - prefers-reduced-motion: the engine never writes anything (the CSS
     snaps both surfaces to their static presentation), and no
     listeners are attached at all.
   ========================================================================= */
type ScrollProgressDriver = {
  id: string;
  measure: () => number;
  apply: (progress: number) => void;
  /* Optional settle hook, invoked with the final value when the run
     reaches either end (0 or 1) - the footer uses it to drop the
     will-change hint through the data attribute. */
  onIdle?: (progress: number) => void;
};

const SCROLL_MOTION_EPSILON = 0.0005;
/* The exponential smoothing half-life, in milliseconds. THIS PASS (per
   the brief's ELIMINATE DELAYS direction) it is as small as it can be
   while still filtering the input's raw frame quantization: the
   written value must track the real scroll position essentially
   frame-for-frame (no perceptible lag behind the wheel at any speed),
   so the interpolation only removes the input's staircase, never
   delays the surface behind the scroll. */
const SCROLL_MOTION_SMOOTHING_MS = 32;

const driveScrollProgress = (
  element: HTMLElement,
  driver: ScrollProgressDriver
): (() => void) => {
  if (typeof window === 'undefined') return () => {};
  if (prefersReducedMotion()) {
    /* Reduced motion: the surface stays static; the CSS reduced-motion
       blocks hold the presentation; nothing is written, ever. */
    return () => {};
  }

  let raf = 0;
  let current = -1; /* forces the first write */
  let target = 0;
  let last = 0;
  let first = true; /* the opening pass applies instantly, never animates */

  const settle = (value: number) => {
    current = value;
    driver.apply(value);
    element.setAttribute('data-scroll-motion', 'idle');
    if (driver.onIdle) driver.onIdle(value);
  };

  const tick = (now: number) => {
    raf = 0;
    const dt = Math.max(0, last ? now - last : 16) / 1000;
    last = now;
    /* Natural, critically-damped follow: with the small half-life the
       output stays glued to the input's trajectory (fast flicks track
       within a couple of frames) while each frame's movement lands as
       a smooth subpixel step rather than a jump. */
    const alpha = 1 - Math.exp(-dt / (SCROLL_MOTION_SMOOTHING_MS / 1000));
    current += (target - current) * alpha;
    if (Math.abs(target - current) <= SCROLL_MOTION_EPSILON) {
      settle(target);
      return;
    }
    driver.apply(current);
    raf = window.requestAnimationFrame(tick);
  };

  const wake = () => {
    target = Math.min(1, Math.max(0, driver.measure()));
    if (raf === 0) {
      last = 0;
      element.setAttribute('data-scroll-motion', 'running');
      if (first) {
        /* THE OPENING PASS: land instantly at the measured state - the
           surface must render at its true scroll position from the
           first frame (top of page, mid-page reload, anchor landing),
           with NO entrance animation of its own. The engine therefore
           seeds current = target once; every later movement (real
           scrolling) interpolates through the loop below as usual. */
        first = false;
        settle(target);
        return;
      }
      raf = window.requestAnimationFrame(tick);
    }
  };

  const onScroll = () => wake();
  const onResize = () => wake();

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  /* First read - the surface starts at its true current scroll
     position (a mid-page reload renders the correct state with no
     entrance animation of its own). */
  wake();

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    if (raf !== 0) window.cancelAnimationFrame(raf);
    /* Cleanup hands the surface back its static state. */
    element.removeAttribute('data-scroll-motion');
    current = -1;
  };
};

/* ACTIVE-SECTION RESOLUTION, SHARED: the geometric answer to
   "which nav section is the viewport in right now", derived from the LIVE
   DOM exactly as the scroll spy derives it (live re-query per pass 8,
   zero-height guard per pass 7, innermost containing region wins, closest
   center fallback). The spy's rAF-throttled pickActive below consumes this
   on every scroll frame, and openCaseStudy consumes it when capturing the
   Home origin at open time - so the captured origin section is the
   position the spy itself would report, even when the click lands before
   the spy's next rAF (keyboard focus-scrolls, programmatic jumps,
   scroll+click within one frame). Returns null when nothing is
   mounted (the case study view is open); callers fall back in that case. */
const resolveActiveSection = (): string | null => {
  if (typeof document === 'undefined') return null;
  const live = NAV_LINKS.map(link => document.getElementById(link.id)).filter(
    (element): element is HTMLElement => element !== null
  );
  if (live.length === 0) return null;
  const center = window.innerHeight / 2;
  let containing: HTMLElement | null = null;
  let closest: HTMLElement | null = null;
  let closestDist = Infinity;
  for (const s of live) {
    const r = s.getBoundingClientRect();
    /* Detached / hidden sections report zero-height rects (pass 7). */
    if (r.height <= 0) continue;
    /* Keep OVERWRITING (not "first match wins"): the innermost containing
       region wins should two section roots ever overlap. */
    if (r.top <= center && r.bottom >= center) {
      containing = s;
    }
    const sCenter = r.top + r.height / 2;
    const dist = Math.abs(sCenter - center);
    if (dist < closestDist) {
      closestDist = dist;
      closest = s;
    }
  }
  const target = containing || closest;
  return target ? target.id : null;
};

/* Theme - the initial mode comes from the html attribute, then the
   persisted choice; storage can be unavailable (private mode), in which
   case the attribute/default still decides. */
const readInitialTheme = (): ThemeMode => {
  if (typeof document === 'undefined') return 'light';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    /* Storage unavailable - the attribute/default still decides. */
  }
  return 'light';
};

const usePortfolioTheme = (): [
  ThemeMode,
  (mode: ThemeMode) => void
] => {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* Non-fatal: the attribute already applied the theme. */
    }
  }, [theme]);

  return [theme, setTheme];
};

/* (REMOVED this pass, per the brief: the scroll entrance / outro animation
   system is retired - the useSectionReveal / useHomeElementReveals /
   useHeroExitProgress hooks and the [data-reveal] attributes are all
   gone; every section renders statically visible. Unrelated behavior
   (theme, typed hello, scroll-spy, footer observer, hover states) is
   untouched below.) */
/* =========================================================================
   CONTACT FORM VALIDATION (EmailJS integration pass)
   -------------------------------------------------------------------------
   Ported from the owner's reference EmailJS implementation (its
   validateForm layer) and hardened in the SPAM & VALIDATION PASS:

   - ALL FOUR FIELDS are required now (Name / Email / Company / Message).
     The Company field is no longer optional: an empty trimmed value is a
     field error, and a filled value keeps the 120-character cap and the
     repetition heuristic. The EmailJS template's company_name variable
     therefore always ships a real value.
   - Values are validated TRIMMED (leading / trailing whitespace can
     never smuggle an "empty" or padded submission through).
   - Per-field limits (trimmed characters): name 2-100, email <= 254,
     company 2-120, message 12-5000 - the message cap replaced the old
     10,000-character ceiling so oversized payloads never reach EmailJS.
   - MEANINGFUL-MESSAGE HEURISTICS (the message field is the spam vector
     the owner actually received - random-consonant strings like
     "shfjbdfsdf..." landed in Gmail): beyond the greeting-only guard, a
     message is rejected when its Latin letters carry NO vowel at all,
     when it contains a single 7+ consonant pile-up, or when one 1-4
     character token repeats 5+ times. These heuristics run ONLY on pure
     Latin-script text - a message carrying CJK / Cyrillic / Arabic /
     any other non-Latin script skips them, so real non-English
     inquiries are never misjudged by Latin-vowel logic.
   - validateContactFields returns ONE error per field (or none), so the
     submit handler can render the feedback BESIDE each field instead of
     one shared status line.

   These are client-side speed bumps, not server security - the full
   layering (honeypot, time-to-submit, cooldown, rate limit, duplicate
   guard) lives in the SPAM PROTECTION LAYERS comment inside the
   component, and the honest limits are stated there and in the
   handover notes.
   ========================================================================= */

const CONTACT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

/* Trimmed-character limits for every field. */
const CONTACT_LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  company: { min: 2, max: 120 },
  message: { min: 12, max: 5000 }
} as const;

/* The per-field error shape the submit handler renders beside the
   fields. */
type ContactFieldErrors = {
  name?: string;
  company?: string;
  email?: string;
  message?: string;
};

const hasObviousRepetition = (value: string): boolean => {
  const normalized = value.toLocaleLowerCase().replace(/\s+/gu, ' ').trim();
  return /(.)\1{12,}/u.test(normalized);
};

/* True when the text carries any script beyond basic Latin (CJK,
   Cyrillic, Arabic, Greek, Devanagari, ...) - the Latin-vowel
   heuristics below must not judge such messages. */
const hasNonLatinScript = (value: string): boolean =>
  /[^\u0000-\u024F\s\d.,!?'"()[\]:;\u2013\u2014\u2026-]/u.test(value);

const isMeaningfulMessage = (value: string): boolean => {
  const normalized = value.toLocaleLowerCase().replace(/\s+/gu, ' ').trim();
  if (normalized.length < CONTACT_LIMITS.message.min) return false;
  if (/^(hi|hello|hey|test|yo|sup|ok|okay|help)[!. ]*$/u.test(normalized)) {
    return false;
  }
  if (hasObviousRepetition(normalized)) return false;

  /* Latin-script gibberish guards (skipped for every other script):
     - the letters carry NO vowel at all (pure keyboard mash such as
       "shfjbdfsdf..."),
     - a single run of 7+ consonants,
     - one 1-4 character token repeated 5+ times ("asdf asdf asdf..."). */
  if (!hasNonLatinScript(normalized)) {
    const letters = normalized
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .replace(/[^a-z]/gu, '');
    if (letters.length >= 12 && !/[aeiouy]/u.test(letters)) return false;
    if (/[bcdfghjklmnpqrstvwxz]{7,}/iu.test(letters)) return false;
    if (/^(.{1,4})(?:[\s.,!?-]*\1){4,}$/u.test(normalized)) return false;
  }
  return true;
};

/* THE validation - one error string per field (absent = valid), so the
   submit handler can map every error onto its own field's feedback
   line. */
const validateContactFields = (input: {
  name: string;
  email: string;
  company: string;
  message: string;
}): ContactFieldErrors => {
  const { name, email, company, message } = input;
  const errors: ContactFieldErrors = {};

  if (!name) {
    errors.name = 'Please enter your name.';
  } else if (
    name.length < CONTACT_LIMITS.name.min ||
    name.length > CONTACT_LIMITS.name.max ||
    hasObviousRepetition(name)
  ) {
    errors.name = 'Please enter a valid name (2-100 characters).';
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (
    email.length > CONTACT_LIMITS.email.max ||
    !CONTACT_EMAIL_PATTERN.test(email)
  ) {
    errors.email = 'Please enter a valid email address.';
  }

  /* COMPANY (SPAM & VALIDATION PASS): REQUIRED - an empty trimmed value
     is a field error; a filled value keeps the 120-character cap and
     the same repetition-spam heuristic the other fields carry. The
     EmailJS template's company_name variable always receives a real
     value. */
  if (!company) {
    errors.company = 'Please enter your company or organization.';
  } else if (
    company.length < CONTACT_LIMITS.company.min ||
    company.length > CONTACT_LIMITS.company.max ||
    hasObviousRepetition(company)
  ) {
    errors.company = 'Please enter a valid company name (2-120 characters).';
  }

  if (!message) {
    errors.message = 'Please write your message.';
  } else if (message.length < CONTACT_LIMITS.message.min) {
    errors.message = `Please write a little more (at least ${CONTACT_LIMITS.message.min} characters).`;
  } else if (message.length > CONTACT_LIMITS.message.max) {
    errors.message =
      'Your message is too long. Please keep it under 5,000 characters.';
  } else if (!isMeaningfulMessage(message)) {
    errors.message =
      'This message looks like random text. Please describe your project or question in your own words.';
  }

  return errors;
};

/* DUPLICATE-SEND GUARD - the last successfully delivered inquiry (email
   + message) survives in sessionStorage, so an accidental double-submit
   - or a retry that re-posts an old draft - can never fire the same
   message to EmailJS twice. Guarded access keeps private-mode browsers
   (which throw on storage) working normally. */
const CONTACT_LAST_INQUIRY_KEY = 'portfolio_last_inquiry';

const readLastInquiry = (): { email: string; message: string } | null => {
  try {
    const raw = window.sessionStorage.getItem(CONTACT_LAST_INQUIRY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { email?: string; message?: string };
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.message !== 'string'
    ) {
      return null;
    }
    return { email: parsed.email, message: parsed.message };
  } catch {
    return null;
  }
};

const writeLastInquiry = (email: string, message: string): void => {
  try {
    window.sessionStorage.setItem(
      CONTACT_LAST_INQUIRY_KEY,
      JSON.stringify({ email, message })
    );
  } catch {
    /* Storage unavailable - the guard simply stays session-only. */
  }
};

/* =========================================================================
   TYPED HELLO (formerly ./components/TypedHello.tsx)
   -------------------------------------------------------------------------
   "Hi, I'm Karl Justine." types in at a steady per-character pace, holds
   the complete sentence briefly, erases smoothly character by character,
   and starts over - a continuous, natural typing-indicator loop with no
   abrupt changes. A thin caret rides the loop the whole way, and an
   invisible sizer holds the final two-line box from the very first frame
   so typing and erasing never shift the layout around the text.

   Per the consolidation pass the loop is no longer a separate component:
   the two line constants below feed both the loop and the About <h2>'s
   aria-label, the frame-driven loop runs inside the Portfolio component
   (see the TYPED HELLO block in the component body), and the greeting
   markup renders directly in the About identity column. The styling lives
   in Portfolio.css (.portfolio-about__hello-sizer / -typed / -caret +
   hello-caret-blink). prefers-reduced-motion renders the full text
   immediately with no caret.
   ========================================================================= */
const HELLO_LINE_A = "Hi, I'm";
const HELLO_LINE_B = 'Karl Justine.';
const HELLO_TOTAL = HELLO_LINE_A.length + 1 + HELLO_LINE_B.length;
const HELLO_TYPE_MS = 100; /* per-character typing pace - a deliberate,
   readable speed so the intro types naturally */
const HELLO_HOLD_MS = 1400; /* brief pause on the completed sentence */
const HELLO_ERASE_MS = 55; /* smooth backspacing pace */

/* =========================================================================
   EXPERIENCE TIMELINE (this pass) - the section presents ONLY professional
   experience (freelance, OJT, capstone) in the reference's compact
   timeline arrangement. The former wave-roadmap geometry (node heights,
   the drawn path, the scroll-scrubbed fill) is retired with the layout it
   served; the entries below are the timeline's whole data.
   ========================================================================= */

/* THE DATE LINE'S CALENDAR GLYPH (this pass): the Experience timeline's
   date rows no longer render the in-file stroke IconCalendar. Per the
   brief the glyph is now the PROVIDED SVG ASSET
   (src/assets/icons/calendar-blank.svg), used directly - the same
   project convention as the arrow-up-right / caret-left assets and the
   Profile Card's social logo assets, which render through CSS masks so
   the file itself is the single source of the artwork and the glyph
   follows the text's color via currentColor. The element is a quiet
   <span> (aria-hidden, no artwork duplicated here); the mask, the exact
   former 0.85rem box, the alignment inside the date row and the muted
   color treatment all live in the .portfolio-experience__date-icon rule
   in Portfolio.css, so the icon's dimensions, alignment and spacing are
   unchanged from the inline SVG it replaces. (The former IconCalendar
   component is removed - nothing else rendered it - so no duplicate icon
   definition remains.) */

/* The field-clear (X) glyph - an in-file icon in the same inline-SVG
   spirit as the imported set. It drives the contact form's per-field
   clear buttons. */
const IconFieldClear = () => (
  <svg
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

/* =========================================================================
   NAVIGATION LABELS (this pass) - the visible label overrides the floating
   navigation panel renders. Two entries:
     - the "About" entry reads "About Me";
     - the "Selected Works" entry (the showcase region's id="case-study")
       reads "Case Study" - the panel's label now matches the showcase's
       own display heading ("Case Study" in this file's works block),
       while the NAV_LINKS data above stays the single source for
       everything else: the entry's id, its anchor link (#case-study) and
       its scroll behavior are untouched - only the label text the panel
       renders changes. The About actions' "Selected Works" button
       and the showcase's own heading are NOT navigation labels and stay
       as they are.
   ========================================================================= */
const NAV_LINK_LABELS: Record<string, string> = {
  about: 'About Me',
  'case-study': 'Case Study'
};

const navLinkLabel = (link: { id: string; label: string }): string =>
  NAV_LINK_LABELS[link.id] ?? link.label;

/* =========================================================================
   PORTFOLIO - the Home page (consolidated structure)
   -------------------------------------------------------------------------
   The page was reorganized from a single 4.5k-line file into focused
   modules; the consolidation pass folded those modules back into THIS
   file (see the CONSOLIDATION PASS banner at the top for the mapping):

     ./components/icons.tsx        - the Iconly Pro inline SVG icon set
                                     (the only import left besides
                                     react / react-dom)
     in this file                  - the content data (navigation,
                                     projects, experience...), the shared
                                     behavior (theme, reduced motion,
                                     in-page scroll, section reveal) and
                                     the About greeting's typing loop

   PERFORMANCE PASS - six heavy visual components were TEMPORARILY
   unmounted (their files stay in ./components, untouched): GradientASCII,
   TechText and ProfileCard (Hero), RotatingText (About), LogoLoop (the
   Design Stack strip) and WordmarkFooter. Nothing replaced them - no
   animation library, no decorative stand-in.

   THIS PASS - GRADIENT ASCII RETURNS TO THE HERO: the provided
   GradientASCII component (./components/GradientASCII.tsx) is mounted
   again as the hero's background layer - the reference usage props
   verbatim, wrapped in the hero's own full-bleed stage
   (.portfolio-hero__ascii; the stage rule and the utilities the
   component names were added to Portfolio.css). lightMode follows the
   page theme so the effect keeps both themes' titles readable. (Their former data constants were dropped with
   the data module in the consolidation pass; restoring one of them is a
   matter of re-adding its import + JSX together with its values.) Their
   host-side CSS is parked in ./Portfolio.parked.css (not imported), so
   restoring one of them is a matter of re-adding its import + JSX and
   un-parking its block.

   This file keeps the page composition: the floating navigation (theme
   switch + burger dropdown + Let's Talk), the Hero (ONLY the two-line
   role title anchored toward the hero's bottom - the main statement and
   the Selected Works / Download CV action pair moved to the About
   section this pass), the Home sections in the requested order (About -
   its statement column carrying the action pair directly below the
   statement - Experience, then the "Selected works" project showcase as
   its own CASE STUDY block) and the Let's Talk section: HOME -> ABOUT
   ME -> EXPERIENCE -> CASE STUDY -> CONTACT.
   ========================================================================= */

/* =========================================================================
   THEME REVEAL - the designed Light/Dark switch interaction
   -------------------------------------------------------------------------
   Progressive enhancement built on the NATIVE View Transitions API (no
   library): when the visitor flips the theme switch, the old theme's
   snapshot stays fully visible while the NEW theme is revealed as a
   circle that grows out of the toggle button itself - the click point is
   measured from the switch's bounding rect and handed to the CSS keyframe
   (ph-theme-reveal in Portfolio.css) through the --ph-theme-x/-y/-r
   custom properties, with the radius covering the farthest viewport
   corner. The whole page - backgrounds, text and borders - is captured in
   the transition, so every theme-dependent surface changes as one
   coordinated, intentional reveal in BOTH directions (light -> dark and
   dark -> light) with no flash or unreadable in-between frame. Browsers
   without document.startViewTransition simply skip the wrapper and get
   the existing 0.45s CSS color transitions; prefers-reduced-motion
   visitors skip the transition entirely and get an immediate, motionless
   swap.
   ========================================================================= */
type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => unknown;
};

const Portfolio = () => {
  const [theme, setTheme] = usePortfolioTheme();
  const [activeSection, setActiveSection] = useState('home');
  const isDark = theme === 'dark';

  /* CASE STUDY VIEW STATE (this pass) - the id of the currently open
     case study, or null when the showcase shows its project grid. The
     id is one of SELECTED_PROJECTS' ids; the content comes from
     CASE_STUDIES above. Opening a case study swaps the grid for that
     project's article inside the same section (id="case-study" stays
     the anchor), and closing returns to the grid - the scroll helper
     then lands the viewport back on the section top, so both the
     "Selected Works" nav entry and the section's own Back button keep
     one consistent navigation behavior. */
  const [activeCaseStudy, setActiveCaseStudy] = useState<string | null>(null);

  /* THE SCREENSHOT PAGER INDEX (this pass): which interface screenshot
     shows in the isolated view's right column (0-based). Reset to the
     first screenshot every time a study opens or switches. */
  const [caseStudyShot, setCaseStudyShot] = useState(0);

  /* EXIT + ORIGIN MEMORY for the case study view:
     - originRef records where the visitor was on the HOME page when they
       opened a study (resolved origin section + exact scroll offset),
       captured in openCaseStudy BEFORE anything scrolls. It is captured
       ONLY when the Home page is showing: a chained open - "Explore
       Other Projects" inside a study - must NOT overwrite it, so the
       saved Home position survives browsing projects back to back and
       "Back to Home" from any of them returns to the original spot.
       It is consumed (cleared) by closeCaseStudy, and every fresh open
       from Home re-captures it, so a stale value can never be restored.
     - exitScrollRef records how the exit should land and is consumed by
       the pre-paint exit-scroll layout effect below - the requested
       section for nav exits, the captured Home origin for the view's
       Back button, or a plain top landing as the fallback.
     Keeping the landings out of deferred rAF callbacks is what removes
     the toggle flicker: the remounted page is already at its final
     position when the scroll spy first evaluates. THIS PASS - the Home
     origin restoration is BACK (it was removed in the previous pass):
     the open landing and the exit landing live in the SAME effect on
     disjoint branches (open = activeCaseStudy becomes non-null, exit =
     it becomes null), so restoring Home can never interfere with the
     view opening at its top, and the view's own scroll position is
     never used as the Home scroll position. */
  const originRef = useRef<{
    section: string;
    y: number;
  } | null>(null);
  const exitScrollRef = useRef<
    | { mode: 'origin'; section: string; y: number }
    | { mode: 'section'; id: string }
    | { mode: 'top' }
    | null
  >(null);

  /* Open a project's case study. THIS PASS - before setting the id, the
     visitor's HOME origin is recorded when (and only when) the Home page
     is showing: the geometric section (resolveActiveSection above - the
     same answer the scroll spy is about to publish, so a click landing
     in the same frame as the spy's rAF still captures the real section)
     plus the exact scroll offset. "Back to Home" restores exactly this
     position (see closeCaseStudy), so a project opened from the Case
     Study showcase returns to that same spot in the showcase, one opened
     from another section returns there, and the Hero is only ever the
     return target when it was the origin. Chained opens - "Explore Other
     Projects" inside a study - do NOT touch the origin: switching
     between project detail views must not overwrite the saved Home
     position with anything read from inside a view. The view's scroll
     landing itself moved to the pre-paint open-landing branch of the
     exit-scroll layout effect below (kept from the previous pass): the
     layout effect scrolls to the top synchronously BEFORE the first
     paint (behavior: 'instant' bypasses the root's scroll-behavior:
     smooth CSS), so every open - from any Home section or project card,
     and chained opens too - paints directly at the top of the project
     page. Capture happens BEFORE the state update, so the recorded
     offset is the genuine pre-open Home offset and the restoration can
     never interfere with, or be confused with, the view's initial
     position. */
  const openCaseStudy = (id: string): void => {
    if (activeCaseStudy === null) {
      originRef.current = {
        section: resolveActiveSection() ?? activeSection,
        y: window.scrollY
      };
    }
    setCaseStudyShot(0);
    setActiveCaseStudy(id);
  };

  /* Close the open case study (the view's "Back to Home" control - its
     label and click behavior are unchanged): clear the id (the Home page
     remounts) and record the landing for the pre-paint exit-scroll
     layout effect below. THIS PASS - the landing is the visitor's
     captured HOME origin again: the exact section and scroll offset
     where they opened the project (About back to About at its exact
     offset, Case Study back to the same spot in the showcase, and so
     on). The offset is the one captured at open time from the Home page
     - never the project detail view's own scroll position, which is
     irrelevant to the Home layout. The origin is consumed here, so the
     next open from Home captures a fresh one and a stale value can
     never be restored. The nav state is put in its post-return position
     in the SAME commit (setActiveSection(origin.section)), so the theme
     slot's data-visible and the active nav link are correct from the
     very first paint: no collapse-then-expand flicker, and no replay of
     the slot's entrance transition, on the way back. If no origin exists
     (defensive - every open from Home captures one), the fallback is a
     plain top landing. PASS 10 - the remounted Home content then plays
     the one-cycle return reveal (see the exit-scroll layout effect), so
     the swap still reads as a quiet fade at the landing position instead
     of a hard cut. */
  const closeCaseStudy = (): void => {
    const origin = originRef.current;
    originRef.current = null;
    if (origin) {
      exitScrollRef.current = { mode: 'origin', ...origin };
      setActiveSection(origin.section);
    } else {
      exitScrollRef.current = { mode: 'top' };
      setActiveSection('home');
    }
    setActiveCaseStudy(null);
  };

  /* The resolved case study for the open id (null when the Home page
     shows), plus the matching card's display title. */
  const activeStudy =
    activeCaseStudy ? CASE_STUDIES[activeCaseStudy] ?? null : null;
  const activeStudyProject = activeStudy
    ? SELECTED_PROJECTS.find((project) => project.id === activeStudy.id) ??
      null
    : null;

  /* WARM THE GALLERY CACHE (this pass - the stable Previous/Next pager):
     as soon as a study is open, preload every one of its interface
     screenshots. The stage now hugs the image at its natural proportions
     (see .portfolio-cs__stage in Portfolio.css), and the figure remounts
     per interface (its key) to replay the fade-rise - an <img> whose
     source is not yet decoded has no intrinsic height, so an uncached
     swap would collapse the stage for a frame and visibly bounce the
     pager. Preloading the project's own shots (browser-native Image
     objects, no dependencies, no layout work) makes every Next/Previous
     and chained-project swap draw from cache, so the incoming interface
     occupies its full height in the same frame the figure mounts: the
     pager holds its position while the transition animation plays. */
  useEffect(() => {
    if (!activeStudy) return;
    for (const shot of activeStudy.shots) {
      const img = new window.Image();
      img.src = shot.src;
    }
  }, [activeStudy]);

  /* OVERLAPPING FOOTER (this pass) - THE CONTACT HEIGHT PUBLISHER.
     The Let's Talk section's own measured height (--pfc-h) drives its
     sticky pin offset (top: calc(100vh - var(--pfc-h)), see the
     OVERLAPPING FOOTER block in Portfolio.css): the pin engages
     exactly when the section becomes fully visible - top + height =
     100vh - so the visitor always reads the whole Contact composition
     (heading, picture, form) BEFORE the footer starts sliding over it.
     THIS effect keeps that offset honest: a ResizeObserver measures the
     section's real height on mount, on every resize and whenever its
     content re-flows (theme flips, font loads, breakpoint changes -
     the panel's stacked layout changes height on phones), and writes
     it as --pfc-h ON THE SECTION ITSELF (the sticky rule reads its own
     element's custom property, so no document-level mirror is needed).
     While an isolated Case Study view is open the section is unmounted
     and the effect holds nothing; on remount it re-publishes. This is
     the ONLY observer the overlap pattern needs - the footer layer
     itself is plain in-flow CSS; no scroll listeners exist anywhere in
     the interaction, and the observer disconnects on cleanup. */
  /* The contact section's own ref (the former useSectionReveal ref is
     retired with the animation system): the height publisher below
     measures this element to drive the sticky pin offset. */
  const contactRef = useRef<HTMLElement>(null);

  /* THE PROFILE CARD JOURNEY'S ref (this pass): the wrapper around the
     single ProfileCard mount (see the About markup). The effect below
     drives it through the shared ScrollMotion engine. */
  const cardJourneyRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const section = contactRef.current;
    if (!section || typeof ResizeObserver === 'undefined') return undefined;
    const publish = () => {
      const h = Math.round(section.getBoundingClientRect().height);
      if (h > 0) section.style.setProperty('--pfc-h', h + 'px');
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(section);
    return () => {
      ro.disconnect();
      section.style.removeProperty('--pfc-h');
    };
  }, [activeCaseStudy]);

  /* =========================================================================
     FOOTER - ORIGINAL BEHAVIOR, RESTORED (this pass, per the brief):
     the scroll-animation experiment is fully retired. The footer
     returns to the portfolio's original implementation exactly as it
     was before the scroll-animation passes began: a plain in-flow
     block that scrolls with the document, one pixel per pixel, no
     custom movement, no scroll-progress custom properties, no rAF
     engine attached to it, no transform state to settle. The overlap
     pattern's base geometry (pinned contact below, in-flow footer
     above - the --pfc-h pin published by the effect above) is the
     original implementation and stays; everything the motion passes
     added on top of it (the 'footer-reveal' driver, the --pff-rise /
     --pff-rot choreography and their CSS consumers) is REMOVED.

     The footer's content, typography, navigation links, spacing and
     visual appearance are untouched - the component file
     (MembrereFooter.tsx) was never modified. The shared engine
     (driveScrollProgress) survives for the PROFILE CARD JOURNEY effect
     below; no footer-specific listeners, measures or writes remain.
     ======================================================================== */

  /* =========================================================================
     PROFILE CARD JOURNEY (this pass, per the brief) - the CARD half of
     the shared ScrollMotion system (one engine, one easing family, one
     motion philosophy - a pure function of the scroll position, so it
     reverses identically with the scroll).
     -------------------------------------------------------------------------
     The SINGLE ProfileCard mount stays exactly where it lives (the
     About column's grid slot - the wrapper div the markup added around
     it). No second card, no portal, no fixed clone: the journey is a
     PURE TRANSFORM on that wrapper, driven by the shared engine's
     --pcj-progress (0 in the Hero, 1 in the About slot):
       PROGRESS 0 - THE HERO ANCHOR: the card renders centered on the
       viewport's own horizontal axis, sitting directly ABOVE the
       two-line role heading (the brief's requested initial state). It
       looks native to the Hero - the same centered composition the
       hero's titles column carries - while the About grid quietly
       reserves its slot (no layout shift anywhere: the flight is
       transforms only, and the About composition is one viewport
       below, off-screen, untouched). The card sits UPRIGHT at the
       anchor (rotation exactly 0deg - this pass removed the resting
       anchor tilt; only the component's hover-only pointer tilt can
       ever tilt the card).
       PROGRESS 0 -> 1 - THE FLIGHT (this pass, per the brief's
       three-phase narrative): ONE continuous scroll-progress system
       drives both position and rotation through THREE phases:
         PHASE A - DEPART (p 0 -> 0.2): the card lifts off its hero
         anchor and glides smoothly to the viewport's CENTER LINE -
         a short measured hop, no jumps.
         PHASE B - CENTERED HOLD (p 0.2 -> 0.75): the card rides
         exactly on the fold's center line while the visitor scrolls
         on toward About - visually anchored around the viewport's
         center, zero apparent velocity against the fold, the flip
         turning in step with the actual scroll progress.
         PHASE C - MERGE (p 0.75 -> 1): the card leaves the center
         line and glides into its rising home slot (the slot is
         itself arriving at the center line), the rotation easing
         down to exactly 0deg as it settles, until the transform
         reads exactly none and the card is one with the About
         layout.
       The rotation is ONE clean horizontal left-to-right flip (a
       single rotateY about the card's VERTICAL axis, one full eased
       revolution, 0deg at both ends) and reads the SAME progress
       value as the position in the SAME frame, so rotation, position
       and perspective are always perfectly synchronized - identical
       behaviour at slow and fast scroll speeds, no sudden
       acceleration or deceleration, no distortion of the card's
       proportions at any point. No timed animation exists anywhere
       in the chain - nothing continues on its own when the visitor
       stops scrolling.
       PROGRESS 1 - HOME: the rotation reads exactly 0deg (360 == 0 mod
       360); the card occupies its ORIGINAL slot, orientation,
       alignment and dimensions, upright and facing the viewer, and
       the card component's own pointer-tilt engine resumes fully. It
       settles with no additional scrolling and stays visually stable
       from there on (the engine idles at 1 until the visitor scrolls
       back up).
       REVERSE: scrolling up runs the identical flight backward - the
       same measured path, the same left-to-right flip unwinding in
       mirror - because the progress is a pure function of the scroll
       position. No separate entrance / exit animations exist.
     THE MEASUREMENT (per frame, layout-read once / write once): the
     hero anchor is derived from the live role-heading rect (its center
     axis, one small tightened gap above its top edge - this pass the
     card sits closer to the heading, per the brief's Hero position
     adjustment); the home slot is the wrapper's own untransformed
     position. Both ends re-measure on every frame through the
     engine's measure() callback, so resizes, breakpoint changes and
     mid-page reloads all resolve correctly - the card never detaches
     from either end.
     THE JOURNEY RUN: the progress spans the MEASURED constant distance
     from the slot's start to the viewport's center line (roughly the
     Hero plus the About fold's own reserve - longer than the old fixed
     first-viewport run, so the whole 360deg flip reads slower and
     calmer) - the card departs the heading, holds the fold's center
     through the long middle, and merges into its slot exactly when
     the slot itself arrives at the center line.
     Reduced motion: the engine never runs (the wrapper's static CSS
     reads none) - the card renders in About, its home. No-JS: same.
     ======================================================================== */
  useEffect(() => {
    if (activeCaseStudy) return undefined;
    const journey = cardJourneyRef.current;
    const hero = document.getElementById('home');
    const about = document.getElementById('about');
    const titles = document.querySelector<HTMLElement>(
      '.portfolio-hero__titles'
    );
    if (!journey || !hero || !about || !titles) return undefined;

    /* THE SMALL-SCREEN MODE (this pass, per the brief's SMALL DEVICES
       item): the breakpoint is NOT an arbitrary value - it is the
       layout's own About stacking boundary (Portfolio.css stacks the
       three-column row into the single column at max-width: 1080px).
       Below it the card's About slot lives in the stacked column and
       the existing centered fold flight would instead send the card
       straight through the middle of the phone screen - competing with
       the very sections the visitor is trying to read. The journey
       therefore renders ONE progress value through TWO paths:
       >= 1081px keeps the existing desktop flight EXACTLY as it is;
       <= 1080px draws the SIDE-DOOR path (exit left -> hidden ->
       enter right) in apply() below. The mode is read live from
       matchMedia, re-checked by the engine's every measure pass (the
       same resize event that re-measures the geometry), so crossing
       the boundary - rotating a tablet, resizing a window - swaps the
       path with the layout it belongs to, with no listener beyond the
       single change handler here. */
    const smallMedia = window.matchMedia('(max-width: 1080px)');
    let smallJourney = smallMedia.matches;
    const onSmallMedia = () => {
      smallJourney = smallMedia.matches;
    };
    if (typeof smallMedia.addEventListener === 'function') {
      smallMedia.addEventListener('change', onSmallMedia);
    }

    /* THE HOME RECT is measured UNTRANSFORMED inside apply() each pass:
       the flight's own transform would otherwise feed back into the
       measurement (the card's rect moves as it flies), so each pass
       parks the transform for the duration of one rect read - a
       synchronous, pre-paint step that never renders, so the visitor
       never sees the untransformed frame (the write that follows
       re-applies the flight before the browser paints). The hero
       anchor's geometry is likewise derived there from the live
       role-heading rect, so it tracks the heading's live position
       through every resize and breakpoint. */

    /* RAW progress (this pass, per the brief's CENTERED SCROLL
       MOVEMENT direction): the run is defined so the card is pinned
       at the viewport's own center for its ENTIRE length and hands
       off to its About slot with EXACTLY ZERO residual transform.
         0 - the visitor is at the Hero (the card sits at its hero
             anchor, over the role heading);
         1 - the moment the card's HOME SLOT (the About grid's
             reserved position, which scrolls up with the document)
             arrives at the viewport's center - i.e. the slot itself
             reaches the pinned card, so the pin and the slot meet at
             the SAME point in the SAME frame and the transform
             reads exactly none.
       Because the run's length is the MEASURED constant distance from
       the slot's start to the pin line (not a fixed viewport height
       and not a shrinking live distance), the flip's angular rate is
       slower and calmer (the brief's 'reduce the excessively fast
       animation'), and the card NEVER leads the scroll: its viewport
       position is the pinned center for the whole run - a pure
       function of the scroll position - and at the run's end the
       slot's own natural position is IDENTICAL, so the handoff
       carries no residual transform at all. */
    const measure = () => {
      /* The card's home slot, live and untransformed: the wrapper's
         own rect (the flight's transform would feed back into the
         measurement, so the read parks the transform for one
         synchronous pre-paint moment). */
      const cardStyle = journey.style;
      const hadTransform = cardStyle.transform;
      cardStyle.transform = 'none';
      const homeRect = journey.getBoundingClientRect();
      cardStyle.transform = hadTransform;
      const viewportH = window.innerHeight;
      /* THE PIN LINE: the viewport's center line (where the card's
         center is pinned while the run is live). */
      const pinLine = viewportH / 2;
      /* D_NOW: how far the slot's own center currently sits BELOW the
         pin line (negative once the slot has risen past it - the run
         is complete). */
      const dNow = homeRect.top + homeRect.height / 2 - pinLine;
      /* D_TOTAL: the slot's ORIGINAL distance below the pin line,
         derived from the DOCUMENT geometry - the slot's viewport
         position PLUS the live scroll offset is a layout constant
         (it does not move as the visitor scrolls). This is the run's
         full length, a CONSTANT for the current layout: dividing one
         live distance by another would hold p pinned at 0 and then
         snap it to 1 (the flaw this pass fixes); against the constant
         dTotal the progress is the honest fraction of the measured
         distance the slot has already risen toward the pin line. */
      const docTop = homeRect.top + window.scrollY;
      const dTotal = docTop + homeRect.height / 2 - pinLine;
      if (dTotal <= 0) return 1; /* defensive: the slot starts at or
         above the pin line (short viewports) - the card is home. */
      return Math.min(1, Math.max(0, 1 - dNow / dTotal));
    };

    /* THE VIEWPORT-CENTERED PATH (this pass, per the brief's CENTERED
       SCROLL MOVEMENT direction): the card is kept VISUALLY CENTERED
       in the viewport for the whole journey as a DIRECT function of
       the scroll position:
         1. THE PIN: the card's CENTER is held exactly at the
            viewport's own center for the entire run - never ahead of
            the visitor's scrolling (the pin is recomputed from the
            live rects every frame, so the card accompanies the wheel
            exactly), never delayed behind it, never gone from the
            fold early, and with ZERO apparent velocity relative to
            the fold while pinned: the card reads as traveling WITH
            the viewport, not through it.
         2. THE HANDOFF: the run is defined (measure above) to end
            exactly when the card's own home slot arrives at the
            pinned center - so at p = 1 the required transform is
            EXACTLY none (the slot is already where the pin holds the
            card) and the handoff is seamless by GEOMETRY, not by a
            blend: no settle curve, no velocity spike, no sudden
            acceleration or deceleration anywhere in the chain, and
            no mid-run drift toward home. The card settles naturally
            into the existing layout because it IS the existing
            layout at that moment.
         3. NO SMOOTHING LAG (see the SHARED ENGINE note above): the
            written values follow the measured scroll state directly
            (the engine's interpolation is a subpixel frame filter
            only, NOT a delayed catch-up), so there is no perceptible
            delay behind the wheel at any scroll speed.
       The result reads as one continuous, centered, scroll-locked
       flight: rotation, position and perspective all derive from the
       SAME progress value in the SAME frame (perfectly synchronized
       by construction), and the entire choreography remains a pure
       function of the scroll position - nothing continues on a timer
       when the visitor stops scrolling, and scrolling back up
       reverses through the identical centered path. */

    /* The flight choreography (this pass, per the brief's corrections):
       the position path is measured (above); the rotation is ONE
       clean, single-axis horizontal flip:
         - ROTATE-Y, THE LEFT-TO-RIGHT TURN: one continuous full
           rotateY turn across the journey - the card turns sideways
           about its VERTICAL axis, left edge swinging toward the
           viewer and around to the right, exactly like turning a
           physical card from one side to the other. 360deg * progress,
           from exactly 0deg at the Hero anchor through the full turn
           back to exactly 0deg (360 == 0 mod 360) at the About slot:
           ONE rotation only - no spinning, no repeated revolutions,
           and the angular rate is uniform in the progress so slow
           scrolling turns the card gradually and precisely.
         - IDENTITY AT BOTH ANCHORS - UPRIGHT BY DEFAULT: the previous
           pass rested the card on a tilted anchor pose at both ends,
           which read as the card tilting with no cursor on it. That
           anchor tilt is REMOVED: at rest (p = 0 in the Hero, p = 1 in
           About) the rotation is exactly 0deg - the card sits
           straight, upright and facing the viewer, visually stable,
           and its own pointer-tilt engine (hover-only, see the
           component) is the ONLY thing that ever tilts it.
         - NO CROSS-AXIS, NO SCALE - TRUE PROPORTIONS: rotateX and
           rotateZ are gone entirely (their simultaneous composition
           with the old tumble was what read as the card bending and
           twisting), and the scale breath is retired too - the
           card's width-to-height ratio is mathematically untouched
           for the whole flight (the only projected change is the
           rotateY's own honest perspective foreshortening, the same
           geometry a real card shows when it turns - never a stretch,
           never a collapse of the imagery).
         - SEPARATION OF CONCERNS: the scroll-driven flip lives ONLY
           on the journey wrapper; the hover tilt lives ONLY in the
           card component's own engine (pointer events). Neither
           reads or writes the other's state, so they cannot
           interfere - the flip is a pure function of scroll
           progress, the tilt a pure function of the pointer.
       THE ELEVATION: while the flight is live (p < 1) the About root
       carries data-card-flight='true', lifting the section above the
       Hero's stacking layer so the travelling card paints OVER the
       Hero's stage (the attribute rule in Portfolio.css); at p == 1
       the flight is complete and the ordinary stacking returns - the
       card is inside its own section again and no Hero content
       overlaps it. */
    /* THE DESKTOP PATH (unchanged this pass): the existing centered
       fold flight, kept under its own name for the dispatcher above. */
    const applyDesktop = (p: number) => {
      /* The pin target: the card's CENTER held at the viewport's own
         center while the run is live. Computed from the wrapper's HOME
         rect (parked untransformed for the read - the flight's own
         transform must not feed back into the measurement) and the
         heading's live rect, exactly as the hero anchor above. */
      const cardStyle = journey.style;
      const hadTransform = cardStyle.transform;
      cardStyle.transform = 'none';
      const homeRect = journey.getBoundingClientRect();
      cardStyle.transform = hadTransform;
      const headingRect = titles.getBoundingClientRect();
      const viewportH = window.innerHeight;

      /* THE PIN - the card's center held at the viewport's own center
         for the entire run. THIS PASS (per the brief's HERO POSITION
         adjustment): at the run's very start the card ALSO sits closer
         to the role heading - its center on the heading's axis, bottom
         edge one TIGHTENED gap (0.10 of the heading's height, min
         10px - down from 0.18 / 14px this pass, and 0.35 / 24px two
         passes ago) above the heading's top - so the card reads
         connected and balanced with the USER INTERFACE & USER
         EXPERIENCE DESIGNER heading it belongs to, while the pin
         then carries the card straight down the fold's middle for
         the whole journey. The heading itself never moves (the brief
         prioritizes adjusting the card), the card's dimensions and
         proportions are untouched, and the gap derives from the live
         heading rect so desktop and mobile each resolve their own
         correct distance. The top clamp keeps the card inside the
         hero's padded headroom on short viewports. */
      const gap = Math.max(10, headingRect.height * 0.10);
      const heroRect = hero.getBoundingClientRect();
      const headroom = Math.max(64, heroRect.top + 76);
      /* THE THREE-PHASE FLIGHT PATH (this pass, per the brief's
         narrative):
           PHASE A - DEPART (p 0 -> 0.2): the card lifts off its hero
           anchor (over the role heading, the tightened gap above it)
           and travels to the viewport's CENTER LINE - a short,
           measured glide, smooth and without jumps, driven by the
           scroll itself.
           PHASE B - CENTERED HOLD (p 0.2 -> 0.75): the card's center
           rides exactly on the viewport's center line - visually
           anchored around the fold's middle while the visitor
           scrolls on toward About, with zero apparent velocity
           against the fold (it travels WITH the viewport). The
           rotation continues turning through the whole hold so the
           flip reads alive and synchronized with the actual scroll
           progress.
           PHASE C - MERGE (p 0.75 -> 1): the card leaves the center
           line and glides DOWN into its rising home slot (the slot
           is itself rising through the viewport), the rotation
           easing to exactly 0deg as it settles, until card and slot
           are one - the transform reads exactly none and the card is
           STABLE from there on (it never follows the visitor into
           later sections: once p == 1 the engine idles and the card
           occupies its ordinary document position).
         Every phase is a pure function of the SAME progress value,
         so position and rotation stay perfectly synchronized in the
         SAME frame, scrolling up reverses through the identical
         path (the card leaves About, returns to the center, unwinds
         the flip, and settles back over the heading), and nothing
         anywhere runs on a timer. */
      const CENTER = viewportH / 2 - homeRect.height / 2;
      const anchorTop = headingRect.top - gap - homeRect.height;
      const anchorLeft =
        headingRect.left + headingRect.width / 2 - homeRect.width / 2;
      /* The merge blends in DELTA space (the correction this pass
         carries): phase C must land the card exactly ON the slot's
         own live position, so the blend reduces the CENTER-to-slot
         DELTA to zero rather than easing toward an absolute point -
         at p = 1 the written transform reads exactly none, and for
         every p the card's viewport position is a continuous
         function of the same progress value. */
      let pinTop: number, pinLeft: number;
      if (p < 0.2) {
        /* PHASE A - the measured glide from the anchor to the
           center line (a smoothstep on the short hop so the
           departure reads smooth, never a jump). */
        const t = p / 0.2;
        const depart = t * t * (3 - 2 * t);
        pinTop = anchorTop + (CENTER - anchorTop) * depart;
        pinLeft = anchorLeft;
      } else if (p < 0.75) {
        /* PHASE B - the centered hold: exactly the center line. */
        pinTop = CENTER;
        pinLeft = anchorLeft;
      } else {
        /* PHASE C - the merge: the card leaves the center line and
           glides into the slot's own live position by blending the
           center-to-slot DELTA down to zero (the slot is itself
           rising through the viewport at the same time), the
           rotation easing to exactly 0deg as it settles. */
        const t = (p - 0.75) / 0.25;
        const merge = t * t * (3 - 2 * t);
        pinTop = homeRect.top + (CENTER - homeRect.top) * (1 - merge);
        pinLeft = homeRect.left + (anchorLeft - homeRect.left) * (1 - merge);
      }
      /* The hero headroom clamp keeps the phase-A anchor inside the
         hero's padded top band on short viewports (the clamp fades
         out with the departure itself). */
      if (p < 0.2) {
        const clamped = Math.max(anchorTop, headroom);
        const t = p / 0.2;
        const depart = t * t * (3 - 2 * t);
        pinTop = clamped + (CENTER - clamped) * depart;
      }
      const x = pinLeft - homeRect.left;
      const y = pinTop - homeRect.top;

      /* THE HANDOFF: the run's definition (measure above) ends exactly
         when the home slot's own position reaches the pinned center, so
         at p = 1 the required transform is EXACTLY none - the handoff
         is seamless BY GEOMETRY (no blend curve, no velocity spike,
         nothing to ease in or out), and for every p < 1 the pin keeps
         the card centered in the fold with zero apparent velocity
         relative to it: the card accompanies the viewport, it never
         runs ahead of the scroll and never lags behind it. */

      /* The left-to-right turn: ONE full rotateY revolution across the
         journey, starting and ending at exactly 0deg (upright). THIS
         PASS (per the brief's ARRIVAL direction - 'gradually reduce
         its rotation'): the revolution is EASED - a smoothstep of the
         SAME progress value - so the turn decelerates into exactly
         0deg as the card settles into its About slot instead of
         carrying a uniform angular rate to the very last frame. The
         rotation still reads the SAME progress value as the position
         in the SAME frame (perfectly synchronized by construction),
         and the profile is symmetric, so scrolling up reverses the
         identical eased turn. */
      const rotY = 360 * (p * p * (3 - 2 * p));
      journey.style.setProperty('--pcj-progress', p.toFixed(4));
      journey.style.setProperty('--pcj-x', x.toFixed(1) + 'px');
      journey.style.setProperty('--pcj-y', y.toFixed(1) + 'px');
      journey.style.setProperty('--pcj-ry', rotY.toFixed(2) + 'deg');
      /* One attribute write per frame (idempotent - the browser already
         dedupes identical setAttribute, and the engine only runs while
         the card is actually moving). */
      const flying = p < 1;
      if (flying !== (about.getAttribute('data-card-flight') === 'true')) {
        if (flying) about.setAttribute('data-card-flight', 'true');
        else about.removeAttribute('data-card-flight');
      }
    };

    /* THE SMALL-SCREEN PATH (this pass, per the brief): the SIDE-DOOR
       journey, drawn by the SAME apply contract onto the SAME four
       custom properties the wrapper already consumes. It is a pure
       function of the SAME single progress value, so every requirement
       the desktop path already satisfies - frame-perfect
       synchronization, natural reverse scrolling, no timers, no
       state - holds here identically.
         PROGRESS 0 - THE HERO ANCHOR, unchanged: the card rests over
         the role heading (the desktop anchor's own geometry, derived
         from the live rects), its original Hero position.
         PHASE A - EXIT LEFT (p 0 -> 0.25): the card glides out through
         the viewport's LEFT edge (measured from the live card and
         viewport widths, so the card is fully outside at t = 1) while
         the flip carries it through its opening stretch (0deg at the
         anchor, ~56deg at the park - the same eased curve family as
         the desktop flight) - the exit reads as one gesture: slide +
         turn. The About slot is already its own reserved grid row, so
         the card never covers Hero text.
         PHASE B - HIDDEN SWEEP (p 0.25 -> 0.75): the wrapper carries
         visibility: hidden (one attribute on the wrapper per phase
         change, idempotent in the engine's own write discipline): the
         card, fully outside the viewport, is carried across to the
         right side and up to the slot's own live vertical position -
         never painted in the center, never overlapping either
         section's content, and with zero decorative movement while it
         is off screen (the x path is one monotonic sweep from the left
         park to the right park; no bob, no rotation).
         PHASE C - ENTER RIGHT (p 0.75 -> 1): the mirror of the exit:
         the card glides in from the viewport's RIGHT edge into its
         home slot while the flip completes its closing stretch
         (~304 -> 360deg, easing into upright), the position easing
         into the slot's own live coordinates, until the transform
         reads exactly none and the card settles stable, sharp and
         upright into its original About layout.
         THE SHARPNESS CONTRACT (per the earlier brief, still in force):
         the path writes whole-pixel TRANSLATION offsets every frame,
         so the compositor never resamples the card's texture off the
         device-pixel grid while it moves or rests; the ONLY rotation
         is the single scroll-eased rotateY flip, which is exactly 0deg
         (or its identity 360deg) whenever the card is at rest in
         either section - upright and axis-aligned at rest, natural 3D
         turn only while actually in flight (see the write block below
         and the journey rule in Portfolio.css).
         REVERSE: the identical path run backward - leaving About the
         card exits right, hides, and re-enters the Hero from the left,
         restoring the exact Hero anchor - because the path is one pure
         function of the scroll position.
         The path never appears mid-screen: phases A / C each cross the
         edge band continuously (there is no frame where the card sits
         fully inside the viewport between phases), and phase B is
         hidden entirely.
         THE PHASE CURVES: each phase blends with the smoothstep family
         the desktop flight uses, and the phase boundaries are C1
         (zero slope) at every junction - p 0.25 / p 0.75 / both ends -
         so the composite path is one smooth curve with no velocity
         discontinuity anywhere: no jumps, no flicker, no snap at the
         phase handoffs, in either scroll direction. */
    const applySmall = (p: number) => {
      /* The live geometry: the card's home rect (parked untransformed
         for the read, as the desktop path does) and the heading's live
         rect for the hero anchor. */
      const cardStyle = journey.style;
      const hadTransform = cardStyle.transform;
      cardStyle.transform = 'none';
      const homeRect = journey.getBoundingClientRect();
      cardStyle.transform = hadTransform;
      const headingRect = titles.getBoundingClientRect();
      const viewportW = window.innerWidth;

      /* The hero anchor - the same geometry the desktop path pins (the
         heading's center axis, the tightened gap above its top edge),
         so at p = 0 both paths show the card in the SAME original
         Hero position. */
      const gap = Math.max(10, headingRect.height * 0.10);
      const heroRect = hero.getBoundingClientRect();
      const headroom = Math.max(64, heroRect.top + 76);
      const anchorTop = Math.max(
        headingRect.top - gap - homeRect.height,
        headroom
      );
      const anchorLeft =
        headingRect.left + headingRect.width / 2 - homeRect.width / 2;

      /* The off-screen park positions: measured from the live card and
         viewport widths so the card is COMPLETELY outside the viewport
         (its far edge exactly at the viewport edge) at t = 1 of the
         exit / t = 0 of the entrance. */
      const parkLeft = -homeRect.width;
      const parkRight = viewportW;

      /* The horizontal park coordinates are positions in the viewport's
         own frame; the transform's x is the DELTA from the home rect's
         own live left (the same delta discipline the desktop path uses:
         screen left = homeLeft + x), so each phase below computes its
         target left in the viewport's frame and the single subtraction
         after the branch converts it into the transform's own delta
         space. */
      const homeLeft = homeRect.left;
      const homeTop = homeRect.top;

      /* targetLeft: the card's intended LEFT edge in the viewport's own
         frame for this progress pass (an absolute screen coordinate). */
      let targetLeft: number;
      let y = 0;
      let hidden = false;

      if (p < 0.25) {
        /* PHASE A - EXIT LEFT: the card slides from its hero anchor
           out through the viewport's left edge. The smoothstep carries
           zero slope at both ends of the phase, so the exit starts from
           rest and fully leaves the screen with no residual velocity
           at the park. */
        const t = p / 0.25;
        const s = t * t * (3 - 2 * t);
        targetLeft = parkLeft + (anchorLeft - parkLeft) * (1 - s);
        y = anchorTop - homeTop;
        /* THE FLIP EXIT: the slide-out carries the flip's opening
           stretch (see the rotY curve below - exactly 0deg at the Hero
           anchor, eased through to roughly 56deg as the card reaches
           the left park). The card leaves reading as one gesture:
           gliding left while turning about its vertical axis, fully
           outside the viewport while the turn is still leaning. */
      } else if (p < 0.75) {
        /* PHASE B - THE HIDDEN SWEEP: the card is fully off screen and
           invisible; it travels monotonically from the left park to the
           right park while the About content scrolls in. The flip
           keeps advancing with the same shared scroll progress through
           this window (it never resets or pauses while off screen), so
           the entrance picks the rotation up exactly where the exit
           left it - and the turn's REVERSED-FACING window (90deg ->
           270deg) falls entirely inside this hidden sweep, so no
           mirrored or edge-on frame is ever painted on screen. */
        hidden = true;
        const t = (p - 0.25) / 0.5;
        const s = t * t * (3 - 2 * t);
        /* The hidden y sweep: from the hero anchor's height to the
           slot's own live height, so the entrance begins from the
           slot's own vertical position (the entrance's y is then
           constant and only the x eases in). */
        const yFrom = anchorTop - homeTop;
        const yTo = 0;
        y = yFrom + (yTo - yFrom) * s;
        targetLeft = parkLeft + (parkRight - parkLeft) * s;
      } else {
        /* PHASE C - ENTER RIGHT: the mirror of the exit. The card slides
           in from the right park into its home slot; the smoothstep's
           zero-slope ends make the entrance read as a continuation of
           the exit's motion (same ease family, mirrored direction),
           and the transform lands on exactly none at p = 1: the card
           settles into its original About position and stays. */
        const t = (p - 0.75) / 0.25;
        const s = t * t * (3 - 2 * t);
        targetLeft = parkRight + (homeLeft - parkRight) * s;
        y = 0;
        /* THE FLIP ARRIVAL: the entrance carries the flip's closing
           stretch (roughly 304deg at the right park, easing through to
           exactly 360deg == 0deg as the card reaches its slot). The
           card slides in from the right while completing the turn,
           arrives upright at its designated About position, and
           settles sharp and stable - the same eased deceleration the
           exit used, mirrored. */
      }

      /* THE FLIP (this pass, per the brief's MOBILE FLIP item): ONE
         horizontal 360deg revolution over the whole journey - the SAME
         eased single-turn curve the desktop flight draws (360 *
         smoothstep of the SAME shared scroll progress), so the mobile
         flip complements the desktop's rather than inventing a second
         animation language. Properties that matter:
           - rotateY ONLY (about the vertical axis) - no rotateX, no
             rotateZ, no scale, so the card's proportions hold for the
             entire run and the turn reads as one clean sideways card
             turn.
           - Scroll-SYNCHRONIZED: one pure function of the one shared
             progress value the slide already uses - no independent
             timer, no second trigger; reverse scrolling runs the
             identical turn backward.
           - UPRIGHT AT BOTH RESTS: exactly 0deg at the Hero anchor
             (p = 0) and exactly 360deg == 0deg at the About settle
             (p = 1), with the smoothstep's zero slope easing the turn
             into both upright poses - no automatic tilt ever touches
             the resting card, and the card rasterizes axis-aligned
             whenever it is at rest.
           - NEVER VISIBLY REVERSED: the turn's reversed-facing window
             (90deg -> 270deg) falls entirely inside the hidden
             off-screen sweep (its crossings sit at roughly p = 0.33
             and p = 0.67), so the mirrored back face is never painted
             on screen; the visible phases only ever show the front
             face turning.
           - SEPARATION OF CONCERNS: the scroll-driven flip lives only
             on this wrapper; the hover tilt lives only in the card
             component's own pointer engine (and is already inert on
             touch-first devices). Neither reads the other's state. */
      const rotY = 360 * (p * p * (3 - 2 * p));

      /* The delta conversion: the transform's x measured against the
         home rect's own live left (p = 0 reproduces the desktop
         anchor's own x; p = 1 reads exactly 0 - no residual). */
      const x = targetLeft - homeLeft;

      /* THE SHARPNESS PASS (this round, per the brief): the small path
         writes WHOLE-PIXEL offsets. A fractional translate on a
         composited layer makes the compositor resample the card's
         rasterized texture bilinearly at every frame - the reported
         blur - both while the run is live (the promoted wrapper layer
         translating at fractional offsets) and at rest (the engine
         settles on whatever fractional anchor the live layout
         measured). Rounding the WRITTEN value - not just the target -
         keeps the scroll-driven motion (at most a few device pixels
         per frame) visually identical while every frame lands exactly
         on the device-pixel grid: sharp at rest in the Hero, sharp
         through the slide, sharp at the About settle. The desktop
         flight keeps its own fractional-precision writes untouched. */
      journey.style.setProperty('--pcj-progress', p.toFixed(4));
      journey.style.setProperty('--pcj-x', Math.round(x) + 'px');
      journey.style.setProperty('--pcj-y', Math.round(y) + 'px');
      journey.style.setProperty('--pcj-ry', rotY.toFixed(2) + 'deg');
      /* Phase B's one attribute write (idempotent, only when the phase
         actually changes): the wrapper hides while the card is
         completely outside the viewport. */
      if (hidden !== (journey.getAttribute('data-pcj-hidden') === 'true')) {
        if (hidden) journey.setAttribute('data-pcj-hidden', 'true');
        else journey.removeAttribute('data-pcj-hidden');
      }
      /* The same flight-elevation contract the desktop path carries:
         the About section stays lifted above the Hero while the run is
         live, and returns to the ordinary stacking order at rest. */
      const flying = p < 1;
      if (flying !== (about.getAttribute('data-card-flight') === 'true')) {
        if (flying) about.setAttribute('data-card-flight', 'true');
        else about.removeAttribute('data-card-flight');
      }
    };

    /* THE DISPATCH: the mode read at every apply pass (the engine
       re-runs measure + apply on every scroll / resize wake) selects
       the path the current layout belongs to; the desktop flight is
       untouched and the small path takes over exactly at the layout's
       own stacking boundary. */
    const apply = (p: number) => {
      if (smallJourney) {
        applySmall(p);
      } else {
        /* Desktop flight never hides the card: if a small-screen pass
           left the hidden attribute set (a resize just crossed the
           1080px boundary mid-journey), the first desktop frame clears
           it - the card must never carry the hidden state into the
           desktop flight. */
        if (journey.hasAttribute('data-pcj-hidden')) {
          journey.removeAttribute('data-pcj-hidden');
        }
        applyDesktop(p);
      }
    };

    /* Initial state: the engine's first wake() applies the correct
       flight state for the landing scroll position before the first
       paint a visitor notices (a mid-page reload renders the card at
       the right flight point immediately). */
    about.removeAttribute('data-card-flight');

    const stop = driveScrollProgress(journey, {
      id: 'profile-card-journey',
      measure,
      apply
    });

    return () => {
      stop();
      for (const prop of [
        '--pcj-progress',
        '--pcj-x',
        '--pcj-y',
        '--pcj-ry'
      ]) {
        journey.style.removeProperty(prop);
      }
      journey.removeAttribute('data-pcj-hidden');
      about.removeAttribute('data-card-flight');
      if (typeof smallMedia.removeEventListener === 'function') {
        smallMedia.removeEventListener('change', onSmallMedia);
      }
    };
  }, [activeCaseStudy]);

  /* =====================================================================
     CROSS MARQUEE ENGINE (this pass, per the brief's animation and
     dragging items): the two ribbons scroll continuously in OPPOSITE
     directions and each is INDEPENDENTLY draggable - independent
     offsets, independent interaction states, one shared rAF loop.
       - ONE SEAMLESS LOOP per ribbon: the track carries seven copies of
         the specialty sequence (CROSS_TRACK_ITEMS); the engine measures
         the wrap PERIOD from the live layout (one sequence block + the
         flex gap that separates copies) and keeps each ribbon's offset
         inside (-period, 0]. Because the copies continue past both ends
         of the visible window, advancing and wrapping the offset never
         shows a seam, a jump or a blank stretch - the loop is genuinely
         infinite and the position is preserved across pauses and drags
         (nothing ever resets to the beginning).
       - OPPOSITE DIRECTIONS: the upper ribbon's track carries
         data-cx-dir="-1" (content drifts LEFT), the lower "+1" (drifts
         RIGHT); both run simultaneously off the same loop.
       - DRAG, INDEPENDENT PER RIBBON: pointer events attach to each
         ribbon (never to the whole composition). While a pointer is
         down, that ribbon's auto advance pauses and the drag deltas
         drive its offset directly (both drag directions allowed); on
         release (or pointercancel) the auto scroll resumes smoothly
         from the dragged position. Pointer capture keeps the gesture on
         the ribbon it landed on, so mouse and touch share one code
         path; CSS touch-action: pan-y keeps vertical page scrolling
         native on touch, and user-select: none prevents accidental
         text selection.
       - RELEASE IS BULLETPROOF (this pass, per the brief's drag-release
         bug): each ribbon tracks the ONE pointerId that started its
         gesture, and the drag ends through FOUR independent channels -
         (1) pointerup / pointercancel on the ribbon itself (capture
         retargets them there even when the mouse leaves the ribbon or
         the browser window); (2) window-level pointerup /
         pointercancel listeners attached for the gesture's duration,
         so a release ANYWHERE on the page always ends it even if the
         capture could not be taken; (3) lostpointercapture, covering
         the browser reclaiming / interrupting the pointer; (4) a
         buttons-report guard on every move - a mouse pointermove that
         reports no pressed buttons is a released pointer whose up was
         never delivered, so the drag ends on the spot. No mouseenter /
         mouseleave participates in the drag state, a stuck drag can no
         longer follow a hovering cursor, and the auto scroll always
         resumes from the dragged position on release.
       - VISIBILITY-GATED: the loop only runs while the band is on
         screen (IntersectionObserver; rAF itself pauses in background
         tabs) - off-screen the band costs nothing.
       - REDUCED MOTION: the auto scroll never starts at all - the band
         renders static; dragging remains available (user-initiated
         motion).
       - LIGHTWEIGHT: transform-only writes (whole-pixel, so the glyphs
         never resample off the pixel grid), one passive resize
         listener, one font-load re-measure, no React state and no
         layout reads on the animation path (measure runs on
         mount / resize / font-settle only).
     ===================================================================== */
  useEffect(() => {
    /* The band only exists on the Home view; while a case study overlay
       is open it covers the page, so the engine is not wired (the
       effect re-runs on close - the same pattern the journey effect
       uses). */
    if (activeCaseStudy) return undefined;
    const root = document.querySelector('.portfolio-cross');
    if (!root) return undefined;
    const reduced = prefersReducedMotion();
    const tracks = Array.from(
      root.querySelectorAll<HTMLElement>('.portfolio-cross__track')
    ).map(el => ({
      el,
      dir: el.getAttribute('data-cx-dir') === '1' ? 1 : -1,
      offset: 0,
      period: 0,
      dragging: false
    }));
    if (!tracks.length) return undefined;
    let disposed = false;

    const write = (track: (typeof tracks)[number]) => {
      track.el.style.transform = `translate3d(${Math.round(track.offset)}px, 0, 0)`;
    };

    /* The wrap period = one sequence's layout width + the flex gap that
       separates the copies, measured as the distance between the first
       two sequence blocks - live layout, never a hardcoded width, so it
       follows the responsive font/gap tokens. offsetLeft is layout
       geometry (the track is the sequences' offsetParent), unaffected
       by the track's own paint transform. */
    const measure = () => {
      for (const track of tracks) {
        const seqs = track.el.querySelectorAll<HTMLElement>('.portfolio-cross__seq');
        const first = seqs[0];
        const second = seqs[1];
        track.period =
          first && second
            ? second.offsetLeft - first.offsetLeft
            : first
              ? first.offsetWidth
              : 0;
        if (track.period > 0) {
          while (track.offset <= -track.period) track.offset += track.period;
          while (track.offset > 0) track.offset -= track.period;
        }
      }
    };

    /* AUTO SCROLL - one loop drives both ribbons; a ribbon whose pointer
       is down is skipped that frame (its drag handler owns the offset),
       so the two ribbons' states stay fully independent. */
    const SPEED = 60; /* px per second - the reference's calm drift */
    let rafId = 0;
    let last = 0;
    let running = false;
    let visible = false; /* the observer's first callback starts the run */
    const tick = (now: number) => {
      rafId = 0;
      /* Clamp the step (a background tab's return must not jump the
         ribbons forward). */
      const dt = Math.min(0.064, last ? (now - last) / 1000 : 0.016);
      last = now;
      let animating = false;
      for (const track of tracks) {
        if (track.dragging || track.period <= 0) continue;
        track.offset += track.dir * SPEED * dt;
        if (track.offset <= -track.period) track.offset += track.period;
        if (track.offset > 0) track.offset -= track.period;
        write(track);
        animating = true;
      }
      if (animating && visible && !disposed) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        running = false;
        last = 0;
      }
    };
    const start = () => {
      if (running || reduced || !visible || disposed) return;
      running = true;
      last = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(root);

    /* DRAG - attached per ribbon, never to the whole X. THIS PASS
       (per the brief's drag-release bug): the gesture is pinned to the
       ONE pointerId that started it, and the release is covered by
       four independent channels so a drag can never get stuck -
         1. pointerup / pointercancel on the RIBBON (pointer capture
            retargets them there even when the mouse leaves the ribbon
            or the browser window entirely);
         2. window-level pointerup / pointercancel listeners, attached
            when the drag starts and removed when it ends - a release
            anywhere on the page ends the drag even if the capture
            could not be taken;
         3. lostpointercapture - the browser reclaiming or interrupting
            the pointer ends the gesture cleanly;
         4. a buttons-report guard on every move: a pointermove whose
            buttons bitfield reports nothing pressed is a pointer that
            was released without our seeing the up event - the drag
            ends on the spot instead of following a hovering cursor.
       No mouseenter / mouseleave participates in the drag state; each
       ribbon's drag is fully independent (its own pointerId, offset
       and class), and on release the auto scroll resumes smoothly
       from the dragged position via start(). */
    const detach: Array<() => void> = [];
    for (const ribbon of Array.from(
      root.querySelectorAll<HTMLElement>('.portfolio-cross__ribbon')
    )) {
      const trackEl = ribbon.querySelector<HTMLElement>('.portfolio-cross__track');
      const track = tracks.find(t => t.el === trackEl);
      if (!track) continue;
      let lastX = 0;
      /* The pointerId that owns this ribbon's gesture - null while the
         ribbon is at rest. Events from any OTHER pointer (a second
         finger on the same ribbon, a hover from a different mouse)
         are ignored, so two ribbons can be dragged at once and one
         ribbon can never be hijacked mid-gesture. */
      let activePointer: number | null = null;

      /* THE RELEASE PATH - idempotent (the pointerId guard makes every
         late duplicate event a no-op), reached from every channel. It
         clears the drag state, frees the capture, drops the window
         safety nets and the drag foreground class, and resumes the
         auto scroll. */
      const endDrag = (event: PointerEvent) => {
        if (activePointer === null || event.pointerId !== activePointer) {
          return;
        }
        activePointer = null;
        track.dragging = false;
        ribbon.classList.remove('is-dragging');
        try {
          ribbon.releasePointerCapture(event.pointerId);
        } catch {
          /* already released */
        }
        window.removeEventListener('pointerup', onGlobalUp);
        window.removeEventListener('pointercancel', onGlobalUp);
        start();
      };

      /* Channel 2 - the window-level safety net for the gesture. */
      const onGlobalUp = (event: PointerEvent) => endDrag(event);

      const onDown = (event: PointerEvent) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        /* One gesture per ribbon: a second pointer landing on the same
           ribbon never joins or replaces the first. */
        if (activePointer !== null) return;
        activePointer = event.pointerId;
        track.dragging = true;
        lastX = event.clientX;
        ribbon.classList.add('is-dragging');
        try {
          ribbon.setPointerCapture(event.pointerId);
        } catch {
          /* capture unavailable - the window-level listeners below
             still see the gesture's release wherever it happens */
        }
        window.addEventListener('pointerup', onGlobalUp);
        window.addEventListener('pointercancel', onGlobalUp);
      };
      const onMove = (event: PointerEvent) => {
        if (activePointer === null || event.pointerId !== activePointer) {
          return;
        }
        /* Channel 4 - the buttons guard: a move with no pressed
           buttons is a released pointer whose up event never reached
           us. End the drag rather than let the ribbon shadow the
           cursor (the reported stuck-drag bug). */
        if (event.buttons === 0) {
          endDrag(event);
          return;
        }
        if (disposed) return;
        const dx = event.clientX - lastX;
        if (dx === 0) return;
        lastX = event.clientX;
        track.offset += dx;
        if (track.period > 0) {
          if (track.offset <= -track.period) track.offset += track.period;
          if (track.offset > 0) track.offset -= track.period;
        }
        write(track);
      };
      /* Channels 1 + 3 - the ribbon's own release / interruption
         events (capture retargets pointerup here even outside the
         ribbon's bounds; pointercancel fires when the browser claims
         the pointer for a native scroll; lostpointercapture fires
         whenever the capture is taken away). */
      const onLostCapture = (event: PointerEvent) => {
        if (activePointer === null || event.pointerId !== activePointer) {
          return;
        }
        endDrag(event);
      };
      ribbon.addEventListener('pointerdown', onDown);
      ribbon.addEventListener('pointermove', onMove);
      ribbon.addEventListener('pointerup', endDrag);
      ribbon.addEventListener('pointercancel', endDrag);
      ribbon.addEventListener('lostpointercapture', onLostCapture);
      detach.push(() => {
        ribbon.removeEventListener('pointerdown', onDown);
        ribbon.removeEventListener('pointermove', onMove);
        ribbon.removeEventListener('pointerup', endDrag);
        ribbon.removeEventListener('pointercancel', endDrag);
        ribbon.removeEventListener('lostpointercapture', onLostCapture);
        window.removeEventListener('pointerup', onGlobalUp);
        window.removeEventListener('pointercancel', onGlobalUp);
        ribbon.classList.remove('is-dragging');
      });
    }

    const onResize = () => {
      measure();
    };
    window.addEventListener('resize', onResize, { passive: true });
    measure();
    /* A late font swap changes the sequence metrics: re-measure once the
       faces settle so the wrap period stays exact. */
    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!disposed) measure();
        })
        .catch(() => {});
    }
    start();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', onResize);
      for (const off of detach) off();
      for (const track of tracks) {
        track.dragging = false;
        track.el.style.transform = '';
      }
    };
  }, [activeCaseStudy]);


  /* TYPED HELLO (consolidated from ./components/TypedHello.tsx - see the
     module-level note): the About greeting's typing loop, run directly in
     the Portfolio component. Same behavior as the former component:
     "Hi, I'm Karl Justine." types in at HELLO_TYPE_MS per character,
     holds the complete sentence briefly (HELLO_HOLD_MS), erases smoothly
     character by character (HELLO_ERASE_MS) and starts over. The caret
     rides the whole loop. prefers-reduced-motion renders the full text
     immediately with no caret.
     Frame-driven phase loop: the character count derives from elapsed
     time against a fixed cycle (type in, hold, erase, repeat), so the
     rhythm stays natural and immune to timer throttling; identical
     counts bail out of the state update, so steady-state frames cost
     nothing. PERF PASS carried over - the loop also pauses while the
     line is off screen (IntersectionObserver on the typed span): no
     state updates fire for an unseen section, and resuming shifts the
     phase clock by the paused span so the cycle continues where it
     stopped. */
  const [helloCount, setHelloCount] = useState(0);
  const [helloCaret, setHelloCaret] = useState(true);
  /* The visibility anchor: the typed span is always rendered, so
     observing it pauses the loop whenever the line leaves the viewport. */
  const helloTypedRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    /* PASS 7 - RESTORE AFTER PROJECT NAVIGATION: the former mount-once
       effect observed the greeting element ONCE, so when the isolated
       case study view unmounted the hero it kept watching a DETACHED
       node - the loop paused on that node's not-intersecting report and
       never resumed, leaving the greeting stuck mid-sentence (or frozen)
       after coming Home. The effect now re-runs from the
       [activeCaseStudy] dependency: while a project view is open it
       does NOTHING (the hero is unmounted - no per-frame state writes,
       no observer on a detached node), and when Home returns it
       re-observes the NEW greeting element and restarts the cycle from
       the first character. Normal in-Home navigation never changes the
       dependency, so the typing keeps behaving exactly as before. */
    if (activeCaseStudy) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setHelloCount(HELLO_TOTAL);
      setHelloCaret(false);
      return;
    }
    setHelloCount(0);
    let raf = 0;
    let t0 = -1;
    let pausedAt = 0;
    const step = (now: number) => {
      if (t0 < 0) t0 = now;
      const typeEnd = HELLO_TOTAL * HELLO_TYPE_MS;
      const holdEnd = typeEnd + HELLO_HOLD_MS;
      const cycle = holdEnd + HELLO_TOTAL * HELLO_ERASE_MS;
      const t = (now - t0) % cycle;
      const n =
        t < typeEnd
          ? Math.min(HELLO_TOTAL, Math.floor(t / HELLO_TYPE_MS))
          : t < holdEnd
            ? HELLO_TOTAL
            : Math.max(0, HELLO_TOTAL - Math.floor((t - holdEnd) / HELLO_ERASE_MS));
      setHelloCount(n);
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    const root = helloTypedRef.current;
    const visibility = new IntersectionObserver(entries => {
      const onScreen = entries[0]?.isIntersecting ?? true;
      if (onScreen && !raf) {
        t0 += pausedAt ? performance.now() - pausedAt : 0;
        pausedAt = 0;
        raf = window.requestAnimationFrame(step);
      } else if (!onScreen && raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
        pausedAt = performance.now();
      }
    });
    if (root) visibility.observe(root);
    return () => {
      visibility.disconnect();
      window.cancelAnimationFrame(raf);
    };
  }, [activeCaseStudy]);

  /* The greeting's visible characters for the current frame (the same
     two-line split the former TypedHello component rendered: line A
     first, then the break, then line B). */
  const helloLineA = HELLO_LINE_A.slice(0, Math.min(helloCount, HELLO_LINE_A.length));
  const helloLineB =
    helloCount > HELLO_LINE_A.length
      ? HELLO_LINE_B.slice(0, helloCount - HELLO_LINE_A.length - 1)
      : '';

  /* Mobile burger menu - open state for the small-screen navigation panel
     (hidden on desktop via CSS). Toggled by the burger button in the
     topbar; the panel itself is a fixed overlay rendered as a fragment
     sibling so position:fixed is relative to the viewport (no transformed
     ancestor) and it layers above every section. */
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLDivElement | null>(null);

  /* LET'S TALK - CONTROLLED FIELDS (this pass): the four fields carry
     their own clear (X) affordance, so each field's value lives in React
     state - the X button renders ONLY while its own field holds content,
     clears ONLY that field, and hands focus back to the field so the
     visitor can type again immediately. The mailto-draft submit below is
     untouched: it still reads the draft from FormData, and the controlled
     values live in the DOM, so the submission flow is identical. */
  const [contactName, setContactName] = useState('');
  const [contactCompany, setContactCompany] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  /* SPAM & VALIDATION PASS - per-field validation feedback: one error
     string per field, rendered beside that field (see the JSX below). */
  const [contactFieldErrors, setContactFieldErrors] =
    useState<ContactFieldErrors>({});
  const contactNameRef = useRef<HTMLInputElement>(null);
  const contactCompanyRef = useRef<HTMLInputElement>(null);
  const contactEmailRef = useRef<HTMLInputElement>(null);
  const contactMessageRef = useRef<HTMLTextAreaElement>(null);

  const clearContactField = useCallback(
    (field: 'name' | 'company' | 'email' | 'message') => {
      /* Clearing a field also clears that field's validation error. */
      setContactFieldErrors(prev =>
        prev[field] ? { ...prev, [field]: undefined } : prev
      );
      if (field === 'name') {
        setContactName('');
        contactNameRef.current?.focus();
      } else if (field === 'company') {
        setContactCompany('');
        contactCompanyRef.current?.focus();
      } else if (field === 'email') {
        setContactEmail('');
        contactEmailRef.current?.focus();
      } else {
        setContactMessage('');
        contactMessageRef.current?.focus();
      }
    },
    []
  );

  /* LET'S TALK - "Send Message" submit (EmailJS integration pass).
     The mailto-draft composer is replaced by a REAL send: the form posts
     through EmailJS (./emailjs-config.ts - the owner's existing Service /
     Template / Public Key configuration, single init, single sending
     implementation) and EmailJS delivers the message to the Gmail
     recipient configured in the service's dashboard. The template
     variables match the existing EmailJS contact template EXACTLY
     (from_name / company_name / from_email / message). SPAM & VALIDATION
     PASS: Company is a REQUIRED field, so company_name always ships a
     real value.

     SPAM PROTECTION LAYERS - every check runs BEFORE the EmailJS call,
     so a suspicious submission never consumes a send:

       1. off-screen honeypot (hp_verify) - bots fill it, humans never
          see it (the false-positive pass renamed it away from the
          browser-autofill token "website");
       2. minimum time-to-submit - a submission fired less than
          CONTACT_MIN_TIME_MS after page load, or before ANY focus /
          input / click inside the form, is treated as automated;
       3. per-field validation (validateContactFields above) - all four
          fields required, trimmed, format + length + meaningfulness
          checks, each error rendered beside its own field;
       4. duplicate-send guard - the last delivered email + message pair
          is remembered (sessionStorage) and an exact repeat is refused
          without a new EmailJS request;
       5. a 5s cooldown between send attempts;
       6. a rolling client-side rate limit (CONTACT_MAX_SENDS per
          CONTACT_RATE_WINDOW_MS). The cooldown and rate budget are
          consumed at ATTEMPT time (after validation passes), so failed
          EmailJS calls are throttled too, while fixing a typo never
          burns an attempt.
     The sending guard (below) plus the disabled pill is the
     double-submission lock while a request is in flight.

     HONEST LIMITS: these are client-side speed bumps, not server
     security - a determined actor can bypass every browser-side check.
     The EmailJS account's own dashboard quotas remain the hard ceiling
     (no credentials exposed, no extra requests, no new dependencies);
     see the handover notes for the server-side options this static
     portfolio would need for stronger guarantees.

     The behavior otherwise ports the reference implementation: the
     quiet inline success / error status line (.portfolio-contact__status
     in Portfolio.css), a sending state that disables the pill, a form
     reset ONLY on success - no native bubbles, no alerts, no invented
     mailbox. The controlled fields keep their clear (X) affordance; the
     draft is read from FormData exactly as the mailto handler read it,
     so the submission flow is otherwise identical. */
  const [contactStatus, setContactStatus] = useState<
    'idle' | 'sending' | 'success' | 'error'
  >('idle');
  const [contactError, setContactError] = useState('');
  /* THIS PASS - THE SUCCESS MESSAGE'S FADE-OUT: the green confirmation no
     longer stays up until the next attempt. It holds fully visible for
     ~5s (CONTACT_SUCCESS_HOLD_MS below), then a smooth 0.6s opacity fade
     carries it away (CONTACT_SUCCESS_FADE_MS, the CSS transition on
     .portfolio-contact__status), and only then does the line unmount
     (status back to 'idle') - the message never remains visible
     indefinitely and never snaps out of existence. The timers live in a
     ref so every new success CLEARS the previous schedule first and
     restarts the full five seconds - the timer resets correctly for
     subsequent successful submissions - and the schedule is cancelled on
     unmount, on every new attempt and whenever the form reports an error,
     so a stale fade timer can never hide or cut short a different
     message. */
  const [contactSuccessFading, setContactSuccessFading] = useState(false);
  const contactSuccessTimersRef = useRef<number[]>([]);
  /* The guards live in refs so the submit callback stays stable (and
     the state can never race the clicks). contactOpenedAtRef anchors
     the page-load clock for the time-to-submit check;
     contactFirstInteractionRef is stamped by the capture handlers the
     form element carries (see the JSX below). */
  const contactSendingRef = useRef(false);
  const contactLastSubmitRef = useRef(0);
  const contactHoneypotRef = useRef<HTMLInputElement>(null);
  const contactOpenedAtRef = useRef(Date.now());
  const contactFirstInteractionRef = useRef<number | null>(null);
  const contactSendTimesRef = useRef<number[]>([]);
  const CONTACT_COOLDOWN_MS = 5000;
  const CONTACT_MIN_TIME_MS = 3000;
  const CONTACT_MAX_SENDS = 3;
  const CONTACT_RATE_WINDOW_MS = 10 * 60 * 1000;
  /* The success line's life (this pass): ~5s fully visible, then the 0.6s
     fade-out, then the line unmounts. */
  const CONTACT_SUCCESS_HOLD_MS = 5000;
  const CONTACT_SUCCESS_FADE_MS = 600;

  /* The minimum-time-to-submit anchor: the timestamp is stamped on the
     FIRST focus / input / click anywhere inside the form (capture
     handlers on the form element), so a real visitor - who must focus a
     field or the button to interact - always registers, while a script
     that fires form.requestSubmit() cold never does. */
  const markContactInteraction = useCallback(() => {
    if (contactFirstInteractionRef.current === null) {
      contactFirstInteractionRef.current = Date.now();
    }
  }, []);

  /* Typing into a field clears that field's own validation error
     immediately (the next submit re-validates everything). */
  const clearContactFieldError = useCallback(
    (field: keyof ContactFieldErrors) => {
      setContactFieldErrors(prev =>
        prev[field] ? { ...prev, [field]: undefined } : prev
      );
    },
    []
  );

  /* THE SUCCESS FADE SCHEDULE (this pass): clear + restart. Every success
     calls scheduleContactSuccessFade, which first clears any timers a
     previous success left behind (the timer reset the brief asks for),
     holds the line fully visible for ~5s, then flips data-fading so the
     CSS opacity transition plays the smooth fade-out, then returns the
     status to 'idle' so the line unmounts. clearContactSuccessTimers is
     also called on every new attempt, on every error and on unmount, so
     a stale timer can never interfere with a later state. */
  const clearContactSuccessTimers = useCallback(() => {
    for (const timer of contactSuccessTimersRef.current) {
      window.clearTimeout(timer);
    }
    contactSuccessTimersRef.current = [];
  }, []);

  const scheduleContactSuccessFade = useCallback(() => {
    clearContactSuccessTimers();
    setContactSuccessFading(false);
    contactSuccessTimersRef.current = [
      window.setTimeout(() => {
        setContactSuccessFading(true);
      }, CONTACT_SUCCESS_HOLD_MS),
      window.setTimeout(() => {
        setContactStatus('idle');
        setContactSuccessFading(false);
      }, CONTACT_SUCCESS_HOLD_MS + CONTACT_SUCCESS_FADE_MS)
    ];
  }, [clearContactSuccessTimers]);

  /* The success timers are cancelled on unmount so no stray timer can
     fire after the form is gone. */
  useEffect(
    () => () => {
      for (const timer of contactSuccessTimersRef.current) {
        window.clearTimeout(timer);
      }
      contactSuccessTimersRef.current = [];
    },
    []
  );

  const handleContactSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (contactSendingRef.current) return;
      /* A new attempt clears the previous success / error line and any
         per-field errors first; validation below re-adds its own. THIS
         PASS it also cancels any success-fade schedule a previous
         success left running, so the new attempt starts clean. */
      clearContactSuccessTimers();
      setContactSuccessFading(false);
      setContactStatus('idle');
      setContactError('');
      setContactFieldErrors({});

      const data = new FormData(event.currentTarget);
      const name = String(data.get('name') ?? '').trim();
      const company = String(data.get('company') ?? '').trim();
      const email = String(data.get('email') ?? '').trim();
      const message = String(data.get('message') ?? '').trim();
      /* The honeypot (false-positive pass): the trap is named
         "hp_verify" - a neutral token that matches NO browser autofill
         field type (the original "website" name WAS an autofill token,
         so Chrome / Safari / password managers filled the off-screen
         trap from the visitor's saved data and REAL submissions were
         misread as bot spam). The neutral name matches no autofill
         field type, so only actual bots land in this branch. */
      const honeypot = String(data.get('hp_verify') ?? '').trim();

      if (honeypot) {
        setContactStatus('error');
        setContactError('Unable to send this message.');
        return;
      }

      /* MINIMUM TIME-TO-SUBMIT: a real visitor cannot fill a four-field
         form within 3 seconds of the page loading, and every real
         interaction (focusing a field, typing, clicking the button)
         stamps contactFirstInteractionRef first. A submission that
         arrives too early - or from a script that never touched the
         form - is refused here, BEFORE validation and long before the
         EmailJS call. */
      const now = Date.now();
      if (
        contactFirstInteractionRef.current === null ||
        now - contactOpenedAtRef.current < CONTACT_MIN_TIME_MS
      ) {
        setContactStatus('error');
        setContactError(
          'Please take a moment to complete the form, then send it again.'
        );
        return;
      }

      /* PER-FIELD VALIDATION: every error lands beside its own field. */
      const fieldErrors = validateContactFields({
        name,
        email,
        company,
        message
      });
      if (Object.values(fieldErrors).some(Boolean)) {
        setContactFieldErrors(fieldErrors);
        setContactStatus('error');
        setContactError('Please check the highlighted fields and try again.');
        /* Move the cursor to the first field that needs attention (DOM
           order: name -> email -> company -> message). */
        const firstInvalid = fieldErrors.name
          ? contactNameRef
          : fieldErrors.email
            ? contactEmailRef
            : fieldErrors.company
              ? contactCompanyRef
              : contactMessageRef;
        firstInvalid.current?.focus();
        return;
      }

      /* DUPLICATE-SEND GUARD: the exact same email + message pair that
         already reached EmailJS is refused (accidental double-clicks
         after the success line, retries that re-post an old draft). */
      const lastInquiry = readLastInquiry();
      if (
        lastInquiry &&
        lastInquiry.email === email &&
        lastInquiry.message === message
      ) {
        setContactStatus('error');
        setContactError(
          "This message has already been sent - I'll get back to you as soon as I can."
        );
        return;
      }

      /* COOLDOWN: 5s between send attempts. */
      if (now - contactLastSubmitRef.current < CONTACT_COOLDOWN_MS) {
        setContactStatus('error');
        setContactError(
          'Please wait a moment before sending another message.'
        );
        return;
      }

      /* CLIENT RATE LIMIT: a rolling window caps how many attempts may
         reach EmailJS from this visit (see the layers comment for the
         honest limits of a client-side cap). */
      const recentSends = contactSendTimesRef.current.filter(
        ts => now - ts < CONTACT_RATE_WINDOW_MS
      );
      if (recentSends.length >= CONTACT_MAX_SENDS) {
        contactSendTimesRef.current = recentSends;
        setContactStatus('error');
        setContactError(
          'Too many messages sent in a short period. Please try again in a few minutes.'
        );
        return;
      }
      contactSendTimesRef.current = [...recentSends, now];
      contactLastSubmitRef.current = now;

      /* Template variables: EXACTLY the existing EmailJS template's keys
         (see ./emailjs-config.ts). company_name carries the REQUIRED
         Company field's trimmed value. */
      const templateParams = {
        from_name: name,
        company_name: company,
        from_email: email,
        message
      };

      contactSendingRef.current = true;
      setContactStatus('sending');

      (async () => {
        try {
          await sendContactEmail(templateParams);
          /* Delivered: remember the pair for the duplicate guard, then
             clear the four fields, the honeypot and every field error. */
          writeLastInquiry(email, message);
          setContactName('');
          setContactCompany('');
          setContactEmail('');
          setContactMessage('');
          setContactFieldErrors({});
          if (contactHoneypotRef.current) {
            contactHoneypotRef.current.value = '';
          }
          setContactStatus('success');
          /* THIS PASS - the confirmation now lives a bounded life: ~5s
             fully visible, then the smooth CSS fade-out, then the line
             unmounts (see the schedule helper above - and every new
             success restarts the full five seconds). */
          scheduleContactSuccessFade();
        } catch (error) {
          console.error('EmailJS Error:', error);
          /* ACCURATE ERROR REPORTING: surface the REAL cause EmailJS
             reported (its response text - e.g. "Rate Limited", "Bad
             Request") instead of a bare generic string, so a genuine
             failure is diagnosable and can never be mistaken for the
             success path. The generic wording stays the prefix; the
             detail travels in parentheses. (A success can never land
             here any more: sendContactEmail resolves ONLY on an EmailJS
             2xx confirmation - see ./emailjs-config.ts.) */
          const detail =
            (error as { text?: string })?.text ||
            (error as { message?: string })?.message ||
            String(error ?? '').trim();
          setContactStatus('error');
          setContactError(
            detail && detail !== 'EmailJS request failed.'
              ? `Unable to send this message. (${detail})`
              : 'Unable to send this message. Please try again in a moment.'
          );
          /* THIS PASS - an error cancels any success-fade schedule: the
             error line takes over the status slot and no stale timer may
             fade or unmount it. */
          clearContactSuccessTimers();
          setContactSuccessFading(false);
        } finally {
          contactSendingRef.current = false;
        }
      })();
    },
    [clearContactSuccessTimers, scheduleContactSuccessFade]
  );

  /* LET'S TALK - "copy email address" (renders only when CONTACT_EMAIL is
     set). Writes the address to the clipboard and flashes the quiet
     "Copied" confirmation. */
  const [contactCopied, setContactCopied] = useState(false);
  const copyContactEmail = useCallback(() => {
    if (!CONTACT_EMAIL || typeof navigator === 'undefined') return;
    navigator.clipboard
      ?.writeText(CONTACT_EMAIL)
      .then(() => {
        setContactCopied(true);
        window.setTimeout(() => setContactCopied(false), 1600);
      })
      .catch(() => {
        /* Clipboard unavailable - the mailto link beside it still works. */
      });
  }, []);

  /* Scroll to a section - shared by the nav links, the brand mark, the
     Hero's "Selected Works" action and the "Let's Talk" CTA (the shared
     smooth-scroll helper). */
  const goToSection = useCallback(
    (id: string) => {
      /* CASE STUDY ISOLATION: while a case study is open the Home
         sections are unmounted, so every navigation destination is an
         INTENTIONAL exit - close the view first. PASS 9 - the landing
         is applied pre-paint by the exit-scroll layout effect below:
         the remounted page appears directly at the requested section
         instead of scrolling across it from the top, so the scroll
         spy, the active nav link and the theme slot hold one
         continuous state across the transition (no intermediate
         "home" frame, no slot flicker). */
      if (activeCaseStudy) {
        exitScrollRef.current = { mode: 'section', id };
        setActiveCaseStudy(null);
        setActiveSection(id);
        return;
      }
      scrollToId(id);
    },
    [activeCaseStudy]
  );

  /* Close the mobile menu and scroll to a section. The scroll is deferred
     (double rAF) so it lands after the menu has closed - and, when a case
     study is open, after the Home page has remounted (see goToSection). */
  const closeMenuAndScroll = useCallback(
    (id: string) => {
      setMenuOpen(false);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (activeCaseStudy) {
            /* PASS 9 - same pre-paint landing as goToSection (see
               there); the menu-close deferral above is untouched. */
            exitScrollRef.current = { mode: 'section', id };
            setActiveCaseStudy(null);
            setActiveSection(id);
            return;
          }
          scrollToId(id);
        })
      );
    },
    [activeCaseStudy]
  );

  /* Theme switch interaction - see the THEME REVEAL note above. The new
     mode is applied inside a View Transition when supported (React's
     flushSync commits the [data-theme] update synchronously so the
     transition captures the NEW theme), with the reveal circle growing
     from the toggle itself; otherwise the plain setter runs and the CSS
     transitions carry the switch. */
  const changeTheme = useCallback(
    (mode: ThemeMode, origin: { x: number; y: number }) => {
      if (typeof document === 'undefined' || prefersReducedMotion()) {
        setTheme(mode);
        return;
      }
      const doc = document as ViewTransitionDocument;
      if (typeof doc.startViewTransition !== 'function') {
        setTheme(mode);
        return;
      }
      const root = document.documentElement;
      const radius = Math.ceil(
        Math.hypot(
          Math.max(origin.x, window.innerWidth - origin.x),
          Math.max(origin.y, window.innerHeight - origin.y)
        )
      );
      root.style.setProperty('--ph-theme-x', `${Math.round(origin.x)}px`);
      root.style.setProperty('--ph-theme-y', `${Math.round(origin.y)}px`);
      root.style.setProperty('--ph-theme-r', `${radius}px`);
      doc.startViewTransition(() => {
        flushSync(() => setTheme(mode));
      });
    },
    [setTheme]
  );

  /* Scroll spy - highlights the navigation link of the section currently
     crossing the viewport's vertical center. The target sections live in
     the rest of the portfolio page; when they are not mounted the observer
     simply never fires and "Home" stays active. */
  useEffect(() => {
    const sections = NAV_LINKS.map(link => document.getElementById(link.id)).filter(
      (element): element is HTMLElement => element !== null
    );
    if (sections.length === 0) return undefined;

    /* Robust active-section detection: on every scroll / resize /
       intersection change, evaluate which section the viewport's vertical
       center actually sits inside - and fall back to the section whose own
       center is nearest the viewport center when none contains it (gaps,
       or past the final section). That guarantees every nav destination
       receives the active state as the visitor scrolls into it, and that
       the active link only flips once a section's body crosses the
       viewport center (no flicker on edge entry).
       The scan itself lives in the shared resolveActiveSection() helper
       (module scope, above); the PASS 8 live re-query and the PASS 7
       zero-height guard are part of the shared helper, and this wrapper
       only bridges it to the spy's setActiveSection. */
    const pickActive = () => {
      const target = resolveActiveSection();
      if (target) setActiveSection(target);
    };

    /* `containing` keeps the LAST match: every nav destination is its own
       section root (the Case Study showcase stands between Experience and
       Let's Talk - no region nests inside another), so at most one section
       contains the viewport center at a time and the overwriting is a
       harmless tie-break. NAV_LINKS order and DOM order agree, so the
       spy's answer and the dropdown's active state always line up. */

    let frame = 0;
    const onScroll = () => {
      if (frame === 0) frame = window.requestAnimationFrame(() => {
        frame = 0;
        pickActive();
      });
    };

    /* The IntersectionObserver is kept as an additional trigger so the
       active link updates promptly when a section enters the viewport
       center band even between scroll events (e.g. anchor jumps). */
    const observer = new IntersectionObserver(onScroll, {
      rootMargin: '-45% 0px -45% 0px',
      threshold: 0
    });
    sections.forEach(section => observer.observe(section));

    pickActive();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    /* PASS 8 - RE-ARM ON VIEW TRANSITIONS: re-running when a case study
       opens or closes re-queries the then-mounted sections, so the
       observer and listeners re-attach to the FRESH Home elements after
       a project round-trip (while the view is open the Home sections are
       unmounted and the spy intentionally idles; on return the first
       pickActive() evaluates the real scroll position immediately, so
       the Hero collapses the theme slot again). */
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [activeCaseStudy]);

  /* FOOTER PROXIMITY GATE (this pass): the floating navigation's Light/Dark
     switch HIDES while the footer is on screen. An IntersectionObserver
     watches the MembrereFooter root (.portfolio-footer, rendered at the end
     of the Home branch) and reports when the visitor reaches it; the theme
     slot's data-visible below ANDs that report into its existing scroll-spy
     condition, so the switch stays available in its existing location
     everywhere outside the footer (About -> Experience -> Case Study ->
     Let's Talk) and glides closed - the slot's own max-width + opacity +
     translate collapse, no layout jump - the moment the footer arrives,
     then opens again as soon as the footer leaves. The switch itself is
     never removed or disabled (it stays mounted and functional; the mode
     toggle keeps working - only the slot collapses, exactly like the Hero
     gate it already has). The observer re-arms with [activeCaseStudy]:
     while an isolated case study view is open the footer is unmounted, the
     gate resets to "not in footer" and the switch keeps its forced-visible
     project-view state; when Home remounts, the effect re-queries the
     FRESH footer element. */
  const [footerInView, setFooterInView] = useState(false);

  useEffect(() => {
    if (activeCaseStudy) {
      setFooterInView(false);
      return undefined;
    }
    const footer = document.querySelector('.portfolio-footer');
    if (!footer || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      entries => {
        setFooterInView(entries[0]?.isIntersecting ?? false);
      },
      /* The trigger band: the footer counts as "reached" once its top edge
         rises above 88% of the viewport height - the same early-trigger
         geometry the section reveal uses - so the switch is already sliding
         closed as the footer's first pixels arrive instead of popping off
         after the fact. The transition into the footer therefore reads as
         one intentional, continuous fade. */
      { rootMargin: '0px 0px -12% 0px', threshold: 0 }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [activeCaseStudy]);

  /* AVAILABILITY STATUS (this pass, per the brief) - the rotation effect
     is REMOVED entirely with the "Open for Freelance" phrase: the
     indicator is the single static "Available for Work" constant above
     (no timer, no state, no re-render while idle). The card receives it
     via `status` (single phrase, no `statuses` rotation array). */

  /* PRE-PAINT OPEN + EXIT SCROLL: this effect owns both scroll landings
     of the case study view, applied synchronously BEFORE the browser
     paints so the first frame is always the final position.
     THE OPEN LANDING (this pass): when a study opens (including chained
     "Explore Other Projects" opens), the effect jumps to the top of the
     freshly mounted view - the view's first content is what the visitor
     sees first, never the Home page's last scroll offset, never the
     bottom of the view, and with no animated upward traversal after the
     open (the removed post-render rAF scroll produced both artifacts).
     THE EXIT LANDING: when a study closes, the Home page remounts while
     the browser sits at the view's scroll position (the top). Left
     alone, the scroll spy's first evaluation would run there, briefly
     write "home" into activeSection and collapse the theme slot - the
     disappear/reappear flicker this pass removes - before the old
     deferred scroll landed. Instead, every exit path records its
     intended landing (the requested section for nav exits - see
     goToSection / closeMenuAndScroll - or the visitor's captured HOME
     origin for the Back button - see openCaseStudy / closeCaseStudy)
     and THIS effect applies it before the first paint: the remounted
     page appears directly at its landing position, the spy's first
     evaluation computes the final section, and the nav and theme slot
     hold one continuous state across the whole transition. The open and
     exit landings are disjoint branches of this one effect, so the Home
     restoration can never override the view's initial top position.
     PASS 10 - RETURN REVEAL: the pre-paint landing keeps the restore
     itself invisible, but the content swap is still a hard cut - the
     study's article is replaced by the Home sections in a single frame.
     Once the landing is applied, the five Home section roots play the
     same quiet 0.6s fade the case study view plays on open
     (portfolio-cs-in, mirrored for the return), for ONE animation cycle:
     the class goes on pre-paint and is removed on the animation's own
     animationend (plus the effect teardown), so nothing persists - no
     leftover styles, no replay on later in-page navigation. The floating
     navigation is deliberately NOT part of the reveal: it is the same
     persistent element across the swap, so the theme slot and the nav
     links hold one continuous state while only the content fades in
     beneath them. Reduced-motion visitors skip the reveal entirely (the
     guard here and the CSS reduced-motion block agree), and the landing
     stays fully visible for them. */
  useLayoutEffect(() => {
    if (activeCaseStudy !== null) {
      /* THE OPEN LANDING (this pass): a study just mounted in this
         commit - either the Home page opened it (any section, any
         project card) or an "Explore Other Projects" card chained into
         another study. Jump to the top synchronously BEFORE the browser
         paints, so the view's FIRST frame is the top of the project
         page (banner cards' section, project information first). Also
         clear any stale exit record so a later close cannot consume a
         landing that belongs to an earlier exit. 'instant' on purpose:
         it bypasses the root's scroll-behavior: smooth CSS - 'auto'
         would follow it and animate the jump. */
      exitScrollRef.current = null;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const exit = exitScrollRef.current;
    if (!exit) return;
    exitScrollRef.current = null;
    /* behavior: 'instant' ON PURPOSE (pass 9 fix): the page CSS sets
       scroll-behavior: smooth on the root, and 'auto' means "follow the
       CSS" - the landing would animate from the view's top position,
       the spy would write "home" while the viewport traversed the Hero,
       and the theme slot would flicker. 'instant' bypasses the CSS and
       jumps straight to the landing in the same pre-paint step. The
       landing branches: the requested section for nav exits, the exact
       Home origin offset for the Back button, and a plain top fallback;
       the reveal below runs on every exit path. */
    if (exit.mode === 'section') {
      const el = document.getElementById(exit.id);
      if (el) {
        el.scrollIntoView({ behavior: 'instant', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    } else if (exit.mode === 'origin') {
      /* THE BACK-BUTTON LANDING ('origin'): "Back to Home" returns the
         visitor to the EXACT Home position where they opened the
         project - the captured origin section and scroll offset (About
         back to About, Case Study back to the same showcase spot, the
         Hero only when the Hero was the origin). The offset is the one
         recorded from the Home page at open time - never the project
         detail view's own scroll position - and it is applied as one
         instant pre-paint jump, so there is no traversal and no
         unexpected automatic scrolling. The remounted Home content is
         identical, so the exact offset lands in the same place. */
      window.scrollTo({ top: exit.y, behavior: 'instant' });
    } else {
      /* FALLBACK ('top', defensive): with no captured origin, land at
         the top of the Home page. */
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    /* THE RETURN REVEAL (pass 10): see the comment above the effect. The
       targets are re-queried here - at this moment the remounted Home
       sections are the only elements matching HOME_RETURN_SELECTOR in
       the document (the case study view is already unmounted). */
    if (prefersReducedMotion()) return;
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>(HOME_RETURN_SELECTOR)
    );
    if (targets.length === 0) return;
    for (const el of targets) el.classList.add(HOME_RETURN_CLASS);
    /* animationend bubbles, so one document-level listener clears every
       target; the name filter keeps child animations (hero fade-ins, the
       caret blink...) from clearing the class early. All five targets
       share one duration, so the first matching end clears them all. */
    const onRevealEnd = (event: AnimationEvent) => {
      if (event.animationName !== HOME_RETURN_ANIMATION) return;
      for (const el of targets) el.classList.remove(HOME_RETURN_CLASS);
      document.removeEventListener('animationend', onRevealEnd);
    };
    document.addEventListener('animationend', onRevealEnd);
    return () => {
      /* If a new study opens (or the view unmounts) mid-reveal, stop
         listening and snap the Home content back to fully visible so no
         half-faded state can survive into the next view. */
      document.removeEventListener('animationend', onRevealEnd);
      for (const el of targets) el.classList.remove(HOME_RETURN_CLASS);
    };
  }, [activeCaseStudy]);

  /* FLOATING DROPDOWN DISMISSAL - the dropdown sits UNDER the navigation
     container and floats above the page (it never covers the viewport and
     never locks body scroll), so closing is driven by three signals:
       - Escape closes it (keyboard access);
       - a pointer press OUTSIDE the navigation container closes it
         (pointerdown so the press that dismisses is also the press that
         never reaches a link);
       - a link selection or a burger re-click closes it through the
         component's own handlers.
     The listener pattern is idempotent (the nav container check is a
     contains() test), so presses inside the container - the burger, the
     switch, the CTA or the links - never double-fire the close. */
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      const nav = navRef.current;
      if (nav && event.target instanceof Node && !nav.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  /* THE FLOATING NAVIGATION, SHARED BY BOTH VIEWS (this pass): the
  existing container (monogram, theme switch, burger dropdown,
  "Let's Talk" CTA) is lifted into a const so the isolated Case
  Study view and the Home page render the IDENTICAL chrome. Its
  destinations exit an open case study first - see goToSection /
  closeMenuAndScroll (intentional navigation only). */
  const navigation = (
    <>
      {/* =================================================================
          FLOATING NAVIGATION - the compact DARK container (pass 3 redesign)
          -----------------------------------------------------------------
          One fixed, compact, dark-surfaced container at the viewport's
          top-center carrying EXACTLY four things, in order:
            1. the "KJM" monogram - the portfolio's navigation identity (a
               link back to Home; not the full name),
            2. the existing Light/Dark switch (same component, same View
               Transition reveal - the WEBSITE keeps its theming; only the
               container itself is always dark),
            3. the burger button that toggles the floating dropdown,
            4. a visible compact "Let's Talk" CTA that navigates to the
               existing Let's Talk (Contact) section.
          The container is ALWAYS dark (its own fixed dark tokens, applied
          in both themes) with a REDUCED border radius (a 0.75rem corner -
          deliberately not the former pill), a hairline border and a soft
          shadow so it stays readable over any section in any theme.
          Rendered as a fragment SIBLING of the sections (like the hero),
          so its position: fixed placement and z-index 40 layer are
          independent of any section's stacking context: above the Lanyard
          lace (30), below nothing else, and always above the Case Study
          detail.

          THE DROPDOWN is a child of this container (pass 3): a floating
          panel anchored directly UNDERNEATH it (absolute, top: 100% + gap,
          same width), so it visually belongs to the navigation - it never
          slides in from the side, never covers the viewport and never
          pushes content down. It opens/closes with a soft fade + 6px
          translate settle, lists the six existing destinations with their
          scroll-spy active states, and closes on link selection, a burger
          re-click, a press outside the container and Escape (the FLOATING
          DROPDOWN DISMISSAL effect above).
          ================================================================= */}
      <div className="portfolio-nav" data-open={menuOpen} ref={navRef}>
        <a
          className="portfolio-nav__brand"
          href="#home"
          aria-label="KJM - back to top"
          onClick={event => {
            event.preventDefault();
            goToSection('home');
          }}
        >
          <span className="portfolio-nav__brand-text">KJM</span>
        </a>

        <div className="portfolio-nav__controls">
          {/* THEME-TOGGLE SLOT (pass 4, pass 7 fix): the switch stays
              fully mounted and functional; the slot collapses (max-width
              0 + fade, CSS transition - no layout jump, no flicker) while
              the Hero/Home section is active and expands from the About
              section onward. The gate is the EXISTING scroll spy:
              activeSection flips to 'about' exactly when the About
              section's body crosses the viewport center (and to every
              later section after it), and back to 'home' when the
              visitor scrolls back up into the Hero. No new listeners, no
              re-render churn - one data attribute.
              PASS 7 - PROJECT VIEWS: while an isolated case study is
              open the Home sections are unmounted, so the toggle must
              NOT obey the Home gate - the slot is forced visible
              (activeCaseStudy !== null wins over activeSection), keeping
              the Light/Dark switch available from every project detail
              view, on project switches and on the way back Home. The
              same shared switch (no second toggle) serves both views.
              THIS PASS - FOOTER GATE: the slot ALSO collapses while the
              footer is on screen (footerInView from the FOOTER PROXIMITY
              GATE effect above), so the switch is no longer visible once
              the visitor reaches the footer - the theme functionality
              itself is untouched (the switch stays mounted, and it opens
              again as soon as the footer leaves the viewport). */}
          <span
            className="portfolio-nav__theme-slot"
            data-visible={
              activeCaseStudy !== null ||
              (activeSection !== 'home' && !footerInView)
            }
          >
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label="Dark mode"
              className="portfolio-hero__switch"
              onClick={event => {
                /* The reveal circle grows out of the toggle itself - hand
                   the switch's center to the View Transition keyframe. */
                const rect = event.currentTarget.getBoundingClientRect();
                changeTheme(isDark ? 'light' : 'dark', {
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2
                });
              }}
            >
              <span className="portfolio-hero__switch-knob" aria-hidden="true">
                {isDark ? <IconMoon strokeWidth={2} /> : <IconSun strokeWidth={2} />}
              </span>
            </button>
          </span>

          <button
            type="button"
            className="portfolio-hero__burger"
            aria-label={menuOpen ? 'Close menu' : 'Menu'}
            aria-expanded={menuOpen}
            aria-controls="portfolio-nav-dropdown"
            onClick={() => setMenuOpen(open => !open)}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>

        {/* The "Let's Talk" CTA - a visible control of the navigation
            container itself (NOT inside the dropdown): the same pill
            treatment as the portfolio's other CTAs, inverted for the dark
            container (light surface, ink label), navigating to the
            existing Let's Talk (Contact) section. */}
        <button
          type="button"
          className="portfolio-hero__nav-cta portfolio-nav__cta"
          onClick={() => goToSection('contact')}
        >
          <span>{"Let's Talk"}</span>
          {/* THIS PASS - the arrow is the supplied SVG ASSET
              (src/assets/icons/arrow-up-right.svg), rendered by
              .portfolio-hero__nav-cta-icon::after in Portfolio.css as a
              currentColor mask - same glyph geometry, same spacing inside
              the disc, and the ink/paper inversion keeps working per
              theme. The restored hover nudge rides the ::after too. */}
          <span className="portfolio-hero__nav-cta-icon" aria-hidden="true" />
        </button>

        {/* FLOATING DROPDOWN - anchored directly underneath the container
            (absolute, top: 100%), same width, same dark surface. data-open
            drives the soft fade/translate transition; aria-hidden + link
            tab indexes keep closed states out of the tab order. */}
        <nav
          className="portfolio-nav__dropdown"
          id="portfolio-nav-dropdown"
          data-open={menuOpen}
          aria-hidden={!menuOpen}
          aria-label="Portfolio navigation"
        >
          {NAV_LINKS.map(link => {
            /* The scroll spy drives each link's active state. The links
               are TEXT-ONLY - the CSS renders the label UPPERCASE,
               centered. The rendered text goes through navLinkLabel so
               the visible label overrides (this pass: "About" reads
               "About Me" and the "Selected Works" entry reads "Case
               Study") apply without touching the data's ids or anchors. */
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                className="portfolio-nav__dropdown-link"
                aria-current={isActive ? 'page' : undefined}
                tabIndex={menuOpen ? 0 : -1}
                onClick={event => {
                  event.preventDefault();
                  closeMenuAndScroll(link.id);
                }}
              >
                <span>{navLinkLabel(link)}</span>
              </a>
            );
          })}
        </nav>
      </div>
    </>
  );

  /* =========================================================================
     THE ISOLATED CASE STUDY VIEW (this pass)
     -------------------------------------------------------------------
     When a project banner is opened, the component returns THIS view
     INSTEAD of the Home page: only the back control, the selected
     project's information (title, tagline, platform, category,
     overview, problem, solution, design approach, key features,
     outcome) and its interface screenshots exist here - the Hero,
     About Me, Experience, Let's Talk and every other Home section are
     UNMOUNTED, so scrolling to the top can never reveal them and the
     visitor stays inside the project until they intentionally use the
     Back control ("Back to Home" - it returns to the Home position the
     project was opened from, see closeCaseStudy) or the floating navigation
     (both exit the view first - see closeCaseStudy / goToSection).

     LAYOUT: a two-column composition on the wide sizes - the project
     information in the LEFT column, the screenshot area (heading, one
     screenshot at a time, Previous/Next pager with a 1 / N indicator)
     in the RIGHT column, sticky alongside the long text. The columns
     collapse to a single column below the 960px breakpoint (see the
     CASE STUDY VIEW styles in Portfolio.css). The screenshots keep
     their natural aspect ratios (no stretching, no cropping, no device
     mockups); the draft's "Explore Other Projects" section follows as
     full project-banner cards that open the other studies directly.
     ========================================================================= */
  if (activeStudy && activeStudyProject) {
    const shots = activeStudy.shots;
    const shot = shots[caseStudyShot];
    return (
      <>
        {navigation}
        <main
          className="portfolio-cs-view"
          data-theme={theme}
          aria-label={`${activeStudyProject.title} case study`}
        >
          <div className="portfolio-cs" key={activeStudy.id}>
            <div className="portfolio-cs__topbar">
              {/* RETURN PATH (pass 7 - "Back to Home", a plain borderless
                  control): the only way out besides the floating
                  navigation - clears the open study, remounts the Home
                  page and lands the viewport at the exact Home position
                  (section + scroll offset) where this project was opened
                  from. The project view's own scroll position is never
                  used (see closeCaseStudy and the exit-scroll layout
                  effect). */}
              <button
                type="button"
                className="portfolio-cs__back"
                onClick={closeCaseStudy}
              >
                {/* THIS PASS - the glyph is the supplied SVG ASSET
                    (src/assets/icons/caret-left.svg), rendered by
                    .portfolio-cs__back-icon::after in Portfolio.css; the
                    caret points LEFT natively, aligned with the label, so
                    the former 180deg rotation of the up-right arrow is
                    gone. The hover keeps its quiet left nudge. */}
                <span className="portfolio-cs__back-icon" aria-hidden="true" />
                Back to Home
              </button>
            </div>

            <div className="portfolio-cs__columns">
              {/* LEFT COLUMN - the project's information, beginning with
                  the title (no repeated Home banner, no extra "Selected
                  Work / Case Study" label), then the draft's case study
                  blocks in the draft's own order and labels: Overview /
                  Context / Approach / Method / In Detail / Result. */}
              <div className="portfolio-cs__info">
                <header className="portfolio-cs__hero">
                  <h1 className="portfolio-cs__title">
                    {activeStudyProject.title}
                  </h1>
                  <p className="portfolio-cs__tagline">
                    {activeStudy.tagline}
                  </p>
                  <dl className="portfolio-cs__meta">
                    <div className="portfolio-cs__meta-item">
                      <dt className="portfolio-cs__meta-label">Platform</dt>
                      <dd className="portfolio-cs__meta-value">
                        {activeStudy.platform}
                      </dd>
                    </div>
                    <div className="portfolio-cs__meta-item">
                      <dt className="portfolio-cs__meta-label">Category</dt>
                      <dd className="portfolio-cs__meta-value">
                        {activeStudy.category}
                      </dd>
                    </div>
                  </dl>
                </header>

                <section className="portfolio-cs__block">
                  <p className="portfolio-cs__block-label">Overview</p>
                  <h2 className="portfolio-cs__block-title">
                    Project Overview
                  </h2>
                  <p className="portfolio-cs__block-body">
                    {activeStudy.overview}
                  </p>
                </section>

                <section className="portfolio-cs__block">
                  <p className="portfolio-cs__block-label">Context</p>
                  <h2 className="portfolio-cs__block-title">The Problem</h2>
                  <p className="portfolio-cs__block-body">
                    {activeStudy.problem}
                  </p>
                </section>

                <section className="portfolio-cs__block">
                  <p className="portfolio-cs__block-label">Approach</p>
                  <h2 className="portfolio-cs__block-title">The Solution</h2>
                  <p className="portfolio-cs__block-body">
                    {activeStudy.solution}
                  </p>
                </section>

                <section className="portfolio-cs__block">
                  <p className="portfolio-cs__block-label">Method</p>
                  <h2 className="portfolio-cs__block-title">
                    Design Approach
                  </h2>
                  <p className="portfolio-cs__block-body">
                    {activeStudy.designApproach}
                  </p>
                </section>

                <section className="portfolio-cs__block">
                  <p className="portfolio-cs__block-label">In Detail</p>
                  <h2 className="portfolio-cs__block-title">Key Features</h2>
                  <ol className="portfolio-cs__features">
                    {activeStudy.keyFeatures.map((feature) => (
                      <li
                        className="portfolio-cs__feature"
                        key={feature.title}
                      >
                        <p className="portfolio-cs__feature-title">
                          {feature.title}
                        </p>
                        <p className="portfolio-cs__feature-desc">
                          {feature.description}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="portfolio-cs__block">
                  <p className="portfolio-cs__block-label">Result</p>
                  <h2 className="portfolio-cs__block-title">Outcome</h2>
                  <p className="portfolio-cs__block-body">
                    {activeStudy.outcome}
                  </p>
                </section>
              </div>

              {/* RIGHT COLUMN - the interface gallery: the "Interfaces"
                  heading, ONE interface at a time (the project's own
                  gallery order from the draft), and one compact centered
                  Previous / indicator / Next group under it. The stage is
                  a STABLE display area (a fixed-height frame, the image
                  centered inside at its natural proportions via
                  max-width/max-height) - changing between interfaces of
                  different sizes never moves the controls or shifts the
                  layout, which matters most for NORVA's varying heights.
                  No stretching, no cropping, no device mockups.
                  Mobile-layout projects keep a phone-proportioned stage
                  width; web projects fill the column. The pager's real
                  `disabled` attribute makes the ended control inert (no
                  clicks) and visibly dimmed. */}
              <div className="portfolio-cs__media">
                <div className="portfolio-cs__media-inner">
                  <section className="portfolio-cs__block">
                    <p className="portfolio-cs__block-label">Interfaces</p>
                    {/* THIS PASS - the gallery's title line: the "Interfaces"
                        display title now carries the project-specific label
                        as its own text content - "<Project title> Design
                        Interfaces" (e.g. "Music Player Design Interfaces",
                        "NORVA Design Interfaces", "Planty Design
                        Interfaces") - using the same activeStudyProject
                        title the view's h1 renders, so the wording is
                        always the correct project name and no content data
                        changes. The element keeps its exact position,
                        element type and .portfolio-cs__block-title styling
                        (unchanged in Portfolio.css); the former separate
                        supporting label beneath it is gone - the block now
                        shows exactly the uppercase INTERFACES label and
                        this one title line, nothing else. */}
                    <h2 className="portfolio-cs__block-title">
                      {activeStudyProject.title} Design Interfaces
                    </h2>
                    <figure
                      className={`portfolio-cs__stage${
                        activeStudy.shotLayout === 'mobile'
                          ? ' portfolio-cs__stage--mobile'
                          : ''
                      }`}
                      key={shot.src}
                    >
                      <img
                        src={shot.src}
                        alt={shot.alt}
                        draggable={false}
                        loading="eager"
                        decoding="async"
                      />
                    </figure>
                    <div className="portfolio-cs__pager">
                      <button
                        type="button"
                        className="portfolio-cs__pager-btn"
                        onClick={() =>
                          setCaseStudyShot((index) => Math.max(0, index - 1))
                        }
                        disabled={caseStudyShot === 0}
                        aria-label="Previous interface"
                      >
                        Previous
                      </button>
                      <p className="portfolio-cs__pager-count">
                        {caseStudyShot + 1} / {shots.length}
                      </p>
                      <button
                        type="button"
                        className="portfolio-cs__pager-btn"
                        onClick={() =>
                          setCaseStudyShot((index) =>
                            Math.min(shots.length - 1, index + 1)
                          )
                        }
                        disabled={caseStudyShot === shots.length - 1}
                        aria-label="Next interface"
                      >
                        Next
                      </button>
                    </div>
                  </section>
                </div>
              </div>
            </div>

            {/* EXPLORE OTHER PROJECTS (this pass) - the draft's closing
                section now uses the SAME project-banner card presentation
                as the Home showcase: real banner image, title,
                description and category tags. The open project is
                excluded; every card opens THAT project's case study. */}
            <section className="portfolio-cs__block portfolio-cs__explore">
              <p className="portfolio-cs__block-label">More</p>
              <h2 className="portfolio-cs__block-title">
                Explore Other Projects
              </h2>
              <ul className="portfolio-works__grid">
                {SELECTED_PROJECTS.filter(
                  (project) => project.id !== activeStudy.id
                ).map((project) => (
<li
                    key={project.id}
                    className="portfolio-works__card"
                  >
                    <button
                      type="button"
                      className="portfolio-works__banner"
                      onClick={() => openCaseStudy(project.id)}
                      aria-label={`Open the ${project.title} case study`}
                    >
                      <span className="portfolio-works__media">
                        <img
                          className="portfolio-works__img"
                          src={project.banner}
                          alt={project.alt}
                          draggable={false}
                          loading="eager"
                          decoding="async"
                        />
                        {/* THIS PASS - the badge arrow is the supplied
                            SVG ASSET (src/assets/icons/arrow-up-right.svg)
                            via .portfolio-works__visit::after in
                            Portfolio.css - the same disc presentation,
                            one icon style across the interface. */}
                        <span
                          className="portfolio-works__visit"
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                    <div className="portfolio-works__meta">
                      <h3 className="portfolio-works__title">
                        {project.title}
                      </h3>
                      <p className="portfolio-works__description">
                        {project.description}
                      </p>
                      <p className="portfolio-works__tags">
                        {project.categories.map((category) => (
                          <span className="portfolio-works__tag" key={category}>
                            <span className="portfolio-works__tag-label">
                              {category}
                            </span>
                          </span>
                        ))}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </main>
      </>
    );
  }
  return (
    <>
      {navigation}


      <section
        id="home"
        className="portfolio-hero"
        data-theme={theme}
        aria-label="Portfolio hero"
      >
        {/* GRADIENT ASCII BACKGROUND (this pass) - the provided React Bits
            GradientASCII component, mounted as the hero's background layer
            per its official usage: the reference props (horizon shape,
            the demo blue palette, cell size 18, pointer trail + click
            wave, intro reveal). THIS PASS - THE CHARACTER FIELD IS THE
            LOWERCASE kjm PATTERN (per the brief): the ramp is made ONLY
            of the lowercase letters k / j / m - " kjmkjm" - so the field
            reads as small, subtle repeated lowercase kjm glyphs at every
            depth: the first kjm pass carries the faint steps and the
            second carries the brighter ones, which keeps the gradient's
            dithering smooth while every visible character stays a
            lowercase K/J/M letterform (NO uppercase anywhere in the
            field). Nothing else about the effect changes - same gradient,
            same animation, same pointer trail / click wave, same cell
            size and layout behavior.
            KEPT FROM THE PREVIOUS PASS - THE VISIBILITY BOOST (still
            requested): the glyphs were washing into the gradient, so
            glyphOpacity runs at its full 1.0 (reference default 0.85)
            and glow is raised 0.2 -> 0.45 - the original symbols now
            read clearly at every depth while the gradient atmosphere,
            animation and hero layout stay exactly the component's own
            (no CSS filters, no recolor, nothing that could overpower
            the hero text).
            The component fills its container (its own ResizeObserver re-fits
            the canvas at every breakpoint) and handles reduced motion
            itself; the pointer trail and click wave ride window-level
            listeners, so the stage never intercepts a hero interaction.
            THIS PASS - LIGHT MODE USES THE APPROVED DARK TREATMENT: the
            former `lightMode={theme === 'light'}` flipped the shader's
            ground uniform in light mode, which washed the bright glyph
            ramp into the light ground AND left the hero's pinned light ink
            (#fafbf7 - see the .portfolio-hero[data-theme] token block in
            Portfolio.css) with almost no contrast. lightMode is therefore
            pinned to false in BOTH themes: the stage keeps exactly the
            approved dark-mode appearance - same gradient, same character
            field, same animation - everywhere, the hero titles keep their
            contrast, and toggling the theme no longer repaints the canvas
            at all (no flicker, no disappearing glyphs). If WebGL2 is
            unavailable the engine renders nothing and the hero's own
            pinned dark ground shows - no broken layout, no fallback
            decoration. */}
        <div className="portfolio-hero__ascii" aria-hidden="true">
          <GradientASCII
            colors={['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8']}
            shape="horizon"
            characters=" kjmkjm"
            cellSize={18}
            density={0.8}
            glyphOpacity={1}
            glow={0.45}
            depthOfField={0}
            flicker={0.2}
            softness={0.5}
            scale={1}
            flow={0.5}
            speed={1}
            gradientOpacity={0.9}
            grain={0.08}
            variation={0}
            mouseInteraction
            scrambleRadius={0.1}
            clickEffect="wave"
            intro
            lightMode={false}
          />
        </div>
        <div className="portfolio-hero__grain" aria-hidden="true" />

        {/* HERO IDENTITY (this pass - the statement + action pair moved to
            the About section; THIS PASS - the designation is the requested
            "USER INTERFACE & USER EXPERIENCE DESIGNER", replacing the
            single-line "UI/UX DESIGNER" completely): the full designation
            is plain text on the GradientASCII stage and film grain,
            anchored toward the hero's BOTTOM (see Portfolio.css), split
            across TWO centered lines - "USER INTERFACE &" closing line
            one, "USER EXPERIENCE DESIGNER" on line two - because a single
            39-character line cannot hold a display size inside the
            viewport. The two-line split is the responsive adjustment the
            longer text requires, and it restores the established two-line
            rhythm: same face, weight, size, tracking and leading, so both
            lines share one baseline grid and one optical center, and
            --ph-title-fit is re-measured for the longer second line so
            the fluid sizing math stays exact. No statement, no CTA
            buttons, no scrim and no letter animation; the block keeps
            only the hero's existing fade-in. */}
        <div className="portfolio-hero__identity">
          <h1 className="portfolio-hero__titles">
            <span className="portfolio-hero__title">USER INTERFACE &amp;</span>
            <span className="portfolio-hero__title">USER EXPERIENCE DESIGNER</span>
          </h1>
        </div>

        {/* SCROLL CUE: a stacked sequence of five small squares - most stay
            gray while a white highlight steps down one square at a time at
            the 0.72s-per-square pace (the active one grows into a sharp
            vertical rectangle, then settles back). Arranged VERTICALLY at
            the right gutter, vertically centered: the SCROLL label (the
            Hero role text's Chakra Petch face) sits above the square
            column - reading top to bottom points the eye toward the
            content below. Same decorative role (aria-hidden,
            pointer-events: none), no scroll behavior change. */}
        <div className="portfolio-hero__scroll-hint" aria-hidden="true">
          <span className="portfolio-hero__scroll-label">SCROLL</span>
          <span className="portfolio-hero__scroll-squares">
            <span className="portfolio-hero__scroll-sq" />
            <span className="portfolio-hero__scroll-sq" />
            <span className="portfolio-hero__scroll-sq" />
            <span className="portfolio-hero__scroll-sq" />
            <span className="portfolio-hero__scroll-sq" />
          </span>
        </div>

        <div className="portfolio-hero__year-mark" aria-hidden="true">
          <span className="portfolio-hero__year-mark-text">&copy;2026</span>
        </div>
      </section>

      {/* =================================================================
          ABOUT - the identity + profile image + description section
          (id="about"). UI REFINEMENT PASS - the section's first screen is
          now a BALANCED THREE-PART ROW (the former Swiss diagonal with the
          empty reserved frame is retired): the identity column on the LEFT
          (the "About Me" eyebrow + "Hi, I'm Karl Justine." greeting with
          its TypedHello typing effect + role + divider + location, carried
          over unchanged), the profile image in the CENTER (the portfolio's
          own portrait asset, PROFILE_CARD_AVATAR_URL, inside the section's
          existing frame - centered in its column both vertically and
          horizontally by the columns grid) and the design description on
          the RIGHT with the "Selected Works" / "Download CV" action pair
          directly below it. All three columns sit on one shared vertical
          center (align-items: center in Portfolio.css), so the composition
          reads as one balanced band inside the single fold
          (min-height: calc(100svh - --fold-reserve)); the Experience
          section below begins at the NEXT fold. The section keeps the
          Hero's shared --ph-bar-x gutter axis. The "Selected works"
          showcase no longer renders inside this section: it stands as
          its own CASE STUDY block between Experience and Let's Talk
          (see the SELECTED PROJECTS block below) - a navigation
          destination ("Selected Works" in NAV_LINKS targets its
          id="case-study" anchor).
          ================================================================= */}
      <section
        id="about"
        className="portfolio-about"
        data-theme={theme}
        aria-label="About Karl Justine Membrere"
      >
        <div className="portfolio-about__panel">
          <div className="portfolio-about__columns">
            {/* LEFT - identity column: the section eyebrow, the greeting,
                a subtle hairline divider and the location line ("San
                Manuel, Pangasinan, Philippines" - no street address, no
                other invented details). THIS PASS - the former role line
                ("UI/UX Designer") under the greeting is REMOVED per the
                refinement brief: the Profile Card beside this column is
                now the primary place the professional title is displayed,
                so the duplicate subtitle under the typing introduction is
                gone (the typing animation itself is untouched - the
                greeting still types, holds, erases and loops). UI
                REFINEMENT PASS - the column rides the grid's shared
                vertical center (align-items: center), so it sits properly
                aligned with the card and the description beside it
                instead of pinning to the fold's top edge. */}
            <div className="portfolio-about__identity">
              <p className="portfolio-about__eyebrow">About Me</p>
              {/* MOBILE AVAILABILITY INDICATOR (this pass, per the brief):
                  the SINGLE STATIC availability phrase - "Available for
                  Work" (AVAILABILITY_STATUS, the same constant the
                  Profile Card's status line renders) - displayed ONLY at
                  phone widths, directly under the ABOUT ME eyebrow and
                  above the greeting, where the brief wants it read. ONE
                  DOM NODE, not a card copy: on desktop (>= 521px) it is
                  display: none (the rule in Portfolio.css) and the
                  Profile Card keeps its original in-card indicator - the
                  desktop layout is untouched, exactly as required. The
                  card's own status line is hidden below 520px (the
                  companion rule scoped to .portfolio-about__profile-card),
                  so the indicator reads OUT of the card's tight footer row
                  on phones without touching the component itself; both
                  render the SAME phrase. The former rotating swap markup
                  (pc-status-swap + the stacked phrases) is REMOVED with
                  the "Open for Freelance" phrase - one plain text line
                  with the green dot's presentation kept by the
                  .portfolio-about__mobile-avail rule in Portfolio.css. */}
              <p className="portfolio-about__mobile-avail">
                {AVAILABILITY_STATUS}
              </p>
              <h2
                className="portfolio-about__hello"
                aria-label={`${HELLO_LINE_A} ${HELLO_LINE_B}`}
              >
                {/* The greeting itself (consolidated from the former
                    TypedHello component - no separate component anymore):
                    an invisible sizer holds the final two-line box from
                    the first frame, so typing and erasing never shift the
                    layout around the text, while the typed copy overlays
                    it at the same coordinates and the caret rides the
                    loop. Both spans are aria-hidden - the h2's aria-label
                    above carries the full greeting for assistive tech. */}
                <span className="portfolio-about__hello-sizer" aria-hidden="true">
                  {HELLO_LINE_A}
                  <br />
                  {HELLO_LINE_B}
                </span>
                <span
                  ref={helloTypedRef}
                  className="portfolio-about__hello-typed"
                  aria-hidden="true"
                >
                  {helloLineA}
                  {helloCount > HELLO_LINE_A.length && <br />}
                  {helloLineB}
                  {helloCaret && <span className="portfolio-about__hello-caret" />}
                </span>
              </h2>
              {/* (The role line that sat here stays removed: the Profile
                  Card carries the title - no duplicated professional
                  subtitle under the greeting.) */}
              <span className="portfolio-about__divider" aria-hidden="true" />
              {/* THE LOCATION (this pass): the profile area presents
                  the CURRENT base - "Al Rigga, Dubai, United Arab
                  Emirates" - concise and professionally presented. The
                  small caps label reads "Currently in" (the former
                  "Based in"), riding the location line's existing
                  styling unchanged. (The permanent address is no longer
                  displayed anywhere on the page: its former footer
                  location area was removed per the brief, and the
                  profile area keeps only this current-base line.) */}
              <p className="portfolio-about__location">
                <span className="portfolio-about__location-label">
                  Currently in
                </span>
                Al Rigga, Dubai, United Arab Emirates
              </p>
            </div>

            {/* CENTER - THE PROFILE CARD: the About media column presents
                the portfolio's OWN portrait (PROFILE_CARD_AVATAR_URL -
                THIS PASS back to profile.png) through the provided
                ProfileCard component, mounted per its reference usage
                with the portfolio's identity: the tile carries the
                portrait full-bleed with only the card's own scrim +
                name/title band over it (the card stays the primary place
                the professional title is displayed). THIS PASS - THE
                LIGHTING STACK IS OFF: the reported right-side glowing
                gradient on the image was the card's foil + sheen + glare
                layers rendering over the photo, so the mounting now sets
                holo={0} and glare={0} - every lighting layer stays at
                opacity 0, the portrait reads clean and continuous, no
                gaps (see PROFILE_CARD_AVATAR_URL above for the full
                diagnosis; ProfileCard.tsx is untouched), and the photo
                crop is the component default again.
                The info row shows
                the STATIC AVAILABILITY STATUS (AVAILABILITY_STATUS -
                "Available for Work" only, this pass: the former
                rotation and the "Open for Freelance" phrase are
                removed entirely) and the
                SOCIAL ROW (PROFILE_CARD_SOCIAL_LINKS - Facebook,
                Instagram, LinkedIn: the card's real channels, each a
                new-tab anchor with an accessible label, replacing the
                generic Contact button). THIS PASS (per the brief's
                UNIFY LIGHT AND DARK MODE APPEARANCE item) the card's
                `theme` is FIXED to 'dark': the existing DARK MODE card
                design is now the card's one and only appearance - the
                same background, image treatment, glass frame and
                internal styling in BOTH page themes. The page's
                Light/Dark toggle keeps re-theming the rest of the
                portfolio (its one theme system, untouched) while the
                card holds its dark presentation identically in light
                mode too - no separate light-mode variation exists, and
                the card is visually consistent across theme switches.
                The reference's demo-only extras are still not carried: no
                iconUrl (the project has no icon-pattern asset) and the
                handle is emptied (the portfolio carries no handle
                string; the info row shows the status + social pills
                only).
                The card keeps the reference's component behavior with the
                mount's prop values adjusted for the clean-portrait look
                (holo 0, glare 0 - see above; tiltStrength 12, parallax 8,
                radius 16, tilt + intro on, mobile tilt off unchanged) and
                its className hook
                (.portfolio-about__profile-card) marks this mounting in
                Portfolio.css. The columns grid keeps centering this
                column (grid-area media, shared vertical center); the
                card's own glass frame supplies the visuals the former
                plain img frame carried, so the grid, spacing and
                hierarchy are unchanged and the card complements the
                description beside it instead of overpowering it. */}
            <div className="portfolio-about__media">
              {/* THE JOURNEY WRAPPER (this pass, per the brief) - ONE
                  structural <div> around the SAME single ProfileCard mount
                  (the card itself, its props and its className hook are
                  byte-identical - no duplicate card, no new component).
                  The wrapper is the flight surface for the scroll-driven
                  Hero -> About journey: the shared ScrollMotion engine
                  writes --pcj-* custom properties on it (see the PROFILE
                  CARD JOURNEY effect in the component body), and
                  Portfolio.css (the PROFILE CARD JOURNEY block) renders
                  them as the translate3d + rotateY left-to-right flip (a
                  horizontal card turn about the card's vertical axis -
                  one full revolution, 0deg at both ends, no cross-axis
                  rotation, no scale, so the proportions hold throughout).
                  At rest (reduced motion, no-JS, or the About section
                  reached) the rotation is exactly 0deg - upright and
                  facing the viewer - and the wrapper is purely
                  transparent: the card sits in its original slot with
                  its original appearance, alignment and dimensions, and
                  only the card component's own hover-only pointer tilt
                  can ever tilt it. The scroll-driven flip and the hover
                  tilt never touch each other's state. */}
              <div
                className="portfolio-about__card-journey"
                ref={cardJourneyRef}
              >
                <ProfileCard
                  name="Karl Justine Membrere"
                  title="UI/UX Designer"
                  handle=""
                  status={AVAILABILITY_STATUS}
                  socialLinks={PROFILE_CARD_SOCIAL_LINKS}
                  avatarUrl={PROFILE_CARD_AVATAR_URL}
                  holo={0}
                  glare={0}
                  tiltStrength={12}
                  parallax={8}
                  radius={16}
                  enableTilt
                  intro
                  showUserInfo
                  enableMobileTilt={false}
                  theme="dark"
                  className="portfolio-about__profile-card"
                />
              </div>
            </div>

            {/* RIGHT - the description column. The statement is the
                owner's own first-person copy in EXACTLY one sentence
                (THIS PASS, per the brief):
                "I create meaningful digital experiences through
                thoughtful interface design and interactive prototypes
                using Figma."
                The word "Figma" renders INSIDE the sentence as an
                INLINE TECHNOLOGY BADGE (.portfolio-about__tech-badge):
                the REAL Figma SVG asset
                (src/assets/svg/figma.svg - ABOUT_STATEMENT_FIGMA_SVG
                above) shown BEFORE the label "Figma", both inside a
                rounded-corner pill with a dashed outline border,
                riding INLINE with the paragraph's text flow - a
                natural part of the sentence, not a separate element
                below it. The badge re-themes with the section's own
                tokens (both modes), sits on the text baseline, and
                wraps with the words. The greeting's typing animation,
                the availability crossfade and the section's scroll
                reveal stagger are untouched, and the action pair still
                sits directly below the statement. */}
            <div className="portfolio-about__statement-col">
              <h3 className="portfolio-about__statement">
                I create meaningful digital experiences through
                thoughtful interface design and interactive prototypes
                using{' '}
                {/* THE INLINE FIGMA BADGE - the real SVG asset + label
                    in a dashed-outline rounded pill, inline with the
                    sentence. The img carries the asset's path; the span
                    label keeps the word "Figma" as selectable,
                    readable text (the badge and the sentence share one
                    text run). */}
                <span className="portfolio-about__tech-badge">
                  <img
                    src={ABOUT_STATEMENT_FIGMA_SVG}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                  />
                  <span>Figma</span>
                </span>
                .
              </h3>

              {/* ABOUT ACTIONS: the "Selected Works" primary pill and the
                  "Download CV" secondary sit DIRECTLY BELOW the description,
                  aligned with its left edge (see .portfolio-about__actions
                  in Portfolio.css). Same elements, classes, handlers and
                  links as before: Selected Works -> SELECTED_WORK_TARGET
                  via the shared goToSection helper, Download CV -> the
                  existing resume PDF (a plain anchor with a download
                  attribute). The Hero renders neither of them anymore. */}
              <div className="portfolio-about__actions">
                <button
                  type="button"
                  className="portfolio-hero__nav-cta"
                  onClick={() => goToSection(SELECTED_WORK_TARGET)}
                >
                  <span>Selected Works</span>
                  {/* THIS PASS - the arrow is the supplied SVG ASSET
                      (src/assets/icons/arrow-up-right.svg) via
                      .portfolio-hero__nav-cta-icon::after in Portfolio.css
                      - the same icon the Let's Talk pill carries, so the
                      two primary actions share one icon style. */}
                  <span
                    className="portfolio-hero__nav-cta-icon"
                    aria-hidden="true"
                  />
                </button>
                <a
                  href={RESUME_URL}
                  download="Karl-Justine-Membrere-Resume.pdf"
                  className="portfolio-hero__cv-secondary"
                >
                  Download CV
                </a>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* =================================================================
          CROSS MARQUEE (this pass, per the brief) - a DECORATIVE ELEMENT
          ONLY sitting between the About Me and Experience sections: two
          thick solid-ink ribbon strips rotated in opposite diagonal
          directions, crossing at the band's horizontal center into a
          large X, exactly like the provided reference image. NOT a
          section: no heading, no description, no navigation entry, no
          card or boxed container - a full-bleed, transparent decorative
          band whose own height carries the negative space the reference
          shows above and below the crossing. aria-hidden: the
          ribbons repeat decorative keywords, so assistive tech skips
          the band entirely and the page's reading flow stays About ->
          Experience. The strips scroll in OPPOSITE directions and each
          is INDEPENDENTLY draggable (see the CROSS MARQUEE ENGINE
          effect) - pointer events are attached per ribbon, never to
          the whole X. data-theme mirrors the page's one theme system
          and DRIVES the band's palette: LIGHT prints the established
          #111111 ribbon grounds with the #FAFBF7 labels and starburst
          separators, DARK flips the whole set to the dark-mode
          counterparts (#FAFBF7 grounds, #111111 labels and separators)
          the instant the theme switches - only the portfolio's
          existing black/white pair, no blue anywhere in the band.
          THIS REFINEMENT PASS: the band's overall scale steps DOWN
          (thinner ribbons, smaller type, tighter gaps, a shallower
          band) so it reads as a balanced accent beside the About Me /
          Experience content, while the starburst separator steps UP
          slightly (0.68em -> 0.85em off the type token) to stay
          clearly visible between the phrases; the ribbons keep the
          portfolio's own Chakra Petch face (uppercase 700, as
          before). The engine toggles .is-dragging on the
          dragged ribbon (the only layering cue left - Portfolio.css
          holds the DRAGGED ribbon in the foreground for the
          gesture's duration via z-index; hovering alone never changes
          the stacking, and the crossed order returns on release).
          ================================================================= */}
      <div className="portfolio-cross" data-theme={theme} aria-hidden="true">
        <div className="portfolio-cross__ribbon portfolio-cross__ribbon--a">
          <div className="portfolio-cross__track" data-cx-dir="-1">
            {CROSS_TRACK_ITEMS}
          </div>
        </div>
        <div className="portfolio-cross__ribbon portfolio-cross__ribbon--b">
          <div className="portfolio-cross__track" data-cx-dir="1">
            {CROSS_TRACK_ITEMS}
          </div>
        </div>
      </div>

      {/* =================================================================
          EXPERIENCE - professional experience, OJT and capstone work in
          the reference's compact timeline arrangement. Content is
          transferred VERBATIM from the original Laravel reference; only
          the markup and styling are adapted to the React portfolio's
          ================================================================= */}
      <section
        id="experience"
        className="portfolio-experience"
        data-theme={theme}
        aria-label="Experience"
      >
        <div className="portfolio-experience__panel">
          {/* THIS PASS - THE REFERENCE'S COMPACT TIMELINE ARRANGEMENT. The
              section is re-balanced to the amount of experience it
              actually carries: the former wave roadmap (drawn path,
              scroll-scrubbed fill, staggered elevated cards) is retired,
              and the composition follows the provided reference layout -
              a LEFT column with the heading, a one-line muted note (the
              section's own former copy, "From foundations to
              freelance.") and a compact vertical timeline (one hairline
              rail, one small dot per entry, title + qualifier lines +
              1-2 line description). THIS PASS - the Marble Sprite is
              REMOVED from the portfolio entirely per the brief (mount,
              import, styles and the component file itself), so the
              section is the reference's single-column composition again:
              the timeline spans the full content width and the former
              right-hand visual band is gone without touching the entries.
              The entries keep every
              existing experience detail verbatim,
              including the independently-expandable detail panels and
              their "View details" disclosure. The whole timeline runs
              statically: no scroll-scrubbed line, no milestone
              activation - just clean, scannable structure. */}
          <div className="portfolio-experience__layout">
            <div className="portfolio-experience__main">
              <div className="portfolio-experience__intro">
                <p className="portfolio-experience__intro-eyebrow">
                  Professional experience
                </p>
                <div className="portfolio-experience__intro-row">
                  <h2 className="portfolio-experience__intro-title">
                    Experience.
                  </h2>
                </div>
                {/* PASS 7 - the intro note is ONE short, direct line:
                    the roles and projects behind the design work, from
                    foundations to freelance. Spacing and typography live
                    in the .portfolio-experience__intro-note rule
                    (Portfolio.css), which keeps the note clear of the
                    "Experience." display title at every width. */}
                <p className="portfolio-experience__intro-note">
                  The roles and projects behind my design work, from my
                  foundation to freelance client work.
                </p>
              </div>

              {/* COMPACT TIMELINE - the reference's left-rail list, THIS
                  PASS simplified to the essentials: a thin hairline rail
                  with a small dot per entry (filled for the current
                  2026 - Present role), and each entry as a tight stack of
                  exactly three things - the period, the role title and
                  ONE summarized description that folds the organization,
                  location, project and responsibilities together (see
                  EXPERIENCE_STOPS). The former View details / Hide
                  details disclosure and detail panels are retired - the
                  summaries are always visible, so nothing needs clicking
                  to be read. */}
              <ol className="portfolio-experience__timeline">
                {EXPERIENCE_STOPS.map(stop => (
<li
                    key={stop.id}
                    className="portfolio-experience__entry"
                    data-current={stop.current ? 'true' : undefined}
                  >
                    <span
                      className="portfolio-experience__entry-dot"
                      aria-hidden="true"
                    />
                    <div className="portfolio-experience__entry-body">
                      <p className="portfolio-experience__entry-date">
                        {/* THIS PASS - the calendar glyph is the supplied
                            SVG ASSET (src/assets/icons/calendar-blank.svg),
                            rendered by .portfolio-experience__date-icon in
                            Portfolio.css as a currentColor mask - the same
                            asset-as-mask convention as the arrow / caret
                            icons. The date row's flex layout, the 0.85rem
                            glyph box and the muted color treatment are
                            unchanged, so the icon's dimensions, alignment
                            and spacing match the inline SVG it replaced. */}
                        <span
                          className="portfolio-experience__date-icon"
                          aria-hidden="true"
                        />
                        <span>{stop.date}</span>
                      </p>
                      <h3 className="portfolio-experience__entry-title">
                        {stop.title}
                      </h3>
                      {/* THIS PASS - THE EMPLOYMENT TYPE: the corrected
                          entries carry their employment type as a quiet
                          qualifier line directly under the role title
                          ("Freelance" / "Internship / On-the-Job Training" /
                          "Capstone Project") - one small caps line in the
                          timeline's existing muted voice, no new cards,
                          labels or numbering beyond the requested data. */}
                      {stop.subtitle ? (
                        <p className="portfolio-experience__entry-type">
                          {stop.subtitle}
                        </p>
                      ) : null}
                      {/* THIS PASS - the summary renders as natural,
                          work-first prose with BOLD highlights: each
                          segment marked bold becomes a <strong> (styled
                          in Portfolio.css), the rest plain text. No
                          dash-style phrasing; 2-3 sentences per entry;
                          work and contributions lead, the office /
                          project details follow. The capstone entry
                          remains part of the timeline. */}
                      <p className="portfolio-experience__entry-summary">
                        {stop.summary.map((segment, si) =>
                          segment.bold ? (
                            <strong key={si}>{segment.text}</strong>
                          ) : (
                            <span key={si}>{segment.text}</span>
                          )
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* THIS PASS - THE MARBLE SPRITE IS GONE: the right-hand visual
                band (aside + sprite stage) was removed with the component
                per the brief - no mount, no import, no styles. The layout
                grid reverts to its single-column template (see
                .portfolio-experience__layout in Portfolio.css), so the
                timeline simply spans the full content width; entries,
                detail panels and the disclosure keep everything else
                exactly as they were. */}
          </div>
        </div>
      </section>

      {/* =================================================================
          WORK PROCESS (this pass, per the brief) - the three-step
          UI/UX design process, its own section rendered BETWEEN the
          Experience section and the Case Study showcase so the page
          reads exactly HOME -> ABOUT ME -> EXPERIENCE -> WORK PROCESS ->
          CASE STUDY -> CONTACT. The section follows the portfolio's
          established editorial pattern (the same eyebrow + display
          title pair the Experience section opens with, the same shared
          --ph-* tokens, --ph-bar-x gutters, Chakra Petch faces and
          section rhythm), so it reads as one of the portfolio's own
          sections rather than a templated insert.

          THE THREE STAGES (this pass, per the brief): 01 - DEFINE
          (understand users' problems, identify their needs, conduct
          research, and establish clear project goals and requirements),
          02 - DESIGN (user flows, wireframes, interface layouts and
          interactive prototypes - intuitive, user-centered experiences),
          03 - DELIVER (present the final prototype, evaluate the overall
          experience, gather feedback, and refine through necessary
          revisions and improvements). Each stage renders as a quiet
          editorial row - the numbered marker, the stage's display title
          and its description on one shared baseline rhythm - with NO
          cards, gradients, decorative shapes or extra borders: the
          layout is the existing design language alone (one hairline
          divider between stages, the same device the About column uses).
          Fully static, fully responsive (the row's number and title
          stack above the description on phones) and readable in both
          themes without JS.
          ================================================================= */}
      <section
        id="work-process"
        className="portfolio-process"
        data-theme={theme}
        aria-label="Work process"
      >
        <div className="portfolio-process__panel">
          {/* THE INTRO - the exact eyebrow + display title pair the
              Experience section opens with (the portfolio's own
              editorial heading voice). */}
          <div className="portfolio-process__intro">
            <p className="portfolio-process__eyebrow">Work process</p>
            <h2 className="portfolio-process__title">Work Process.</h2>
            <p className="portfolio-process__note">
              How I approach every UI/UX design project, from first
              conversation to final polish.
            </p>
          </div>

          {/* THE THREE STAGES - one numbered editorial row per stage
              (this pass, per the brief: Define, Design, Deliver). */}
          <ol className="portfolio-process__steps">
            <li className="portfolio-process__step">
              <span
                className="portfolio-process__number"
                aria-hidden="true"
              >
                01
              </span>
              <div className="portfolio-process__body">
                <h3 className="portfolio-process__name">Define</h3>
                <p className="portfolio-process__desc">
                  Understand users' problems, identify their needs,
                  conduct research, and establish clear project goals and
                  requirements.
                </p>
              </div>
            </li>
            <li className="portfolio-process__step">
              <span
                className="portfolio-process__number"
                aria-hidden="true"
              >
                02
              </span>
              <div className="portfolio-process__body">
                <h3 className="portfolio-process__name">Design</h3>
                <p className="portfolio-process__desc">
                  Translate research insights into user flows, wireframes,
                  interface layouts, and interactive prototypes. Focus on
                  creating intuitive and user-centered experiences.
                </p>
              </div>
            </li>
            <li className="portfolio-process__step">
              <span
                className="portfolio-process__number"
                aria-hidden="true"
              >
                03
              </span>
              <div className="portfolio-process__body">
                <h3 className="portfolio-process__name">Deliver</h3>
                <p className="portfolio-process__desc">
                  Present the final prototype, evaluate the overall
                  experience, gather feedback, and refine the design
                  through necessary revisions and improvements.
                </p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      {/* =================================================================
          SELECTED PROJECTS - the "Selected Works" showcase (the CASE
          STUDY block): its own page block, rendered BETWEEN the
          Experience section and Let's Talk so the page reads exactly
          HOME -> ABOUT ME -> EXPERIENCE -> CASE STUDY -> CONTACT (the
          requested section order; NAV_LINKS follows the same order). The
          root carries id="case-study", so the Hero's "Selected Works"
          action scrolls here via SELECTED_WORK_TARGET - the button's
          intended destination - and so does the "Selected Works" entry
          in NAV_LINKS. The showcase's markup and styles carry over
          unchanged; it now carries data-theme={theme} and declares the
          shared section tokens itself (see the .portfolio-works token
          block in Portfolio.css), so it re-themes with the page exactly
          like the sections around it.

          SIMPLIFIED this pass: the discipline FlowingMenu is REMOVED
          entirely (component, data, styles and the full-bleed stage -
          nothing replaces it), and the project banners are STATIC
          presentations again: the case-study dialog and the banner
          click interaction are removed, so clicking a project does
          nothing beyond the banner's quiet hover presentation. The
          region is exactly the "Selected Works" heading and the
          two-column banner grid (single column below 640px) of the six
          REAL project banners (src/assets/banner/*.png, via
          SELECTED_PROJECTS), each card carrying the project title, its
          description and its category (this pass - see
          SELECTED_PROJECTS for the requested order and copy).
          ================================================================= */}
      <div
        className="portfolio-works"
        id="case-study"
        data-theme={theme}
      >
        {/* CASE STUDY HEADING (this pass) - the section's new heading
            structure: the small letterspaced caps label "Selected Work"
            ABOVE the main display heading "Case Study", mirroring the
            About Me and Professional Experience heading pattern (the
            eyebrow + display title pair every section carries). The
            eyebrow reuses the shared .portfolio-works__label treatment
            (same styling the About / Experience eyebrows carry), and the
            main heading keeps the works display voice. The project
            content below is untouched. */}
        <p className="portfolio-works__label">Selected Work</p>
        <h2 className="portfolio-works__heading">Case Study</h2>
        {/* THE PROJECT GRID (this pass) - the grid now ALWAYS renders
            here: opening a banner returns the ISOLATED case study view
            instead of swapping this section's content (see the early
            return above), so this showcase remains the Home page's
            anchor for the nav's "Selected Works" entry and the view's
            Back button. Each banner is a real button that opens THAT
            project's study. */}
        <ul className="portfolio-works__grid">
            {SELECTED_PROJECTS.map((project) => (
              <li key={project.id} className="portfolio-works__card">
                {/* THE CLICKABLE BANNER (this pass): the banner is a
                    real button that opens THIS project's case study
                    (openCaseStudy passes the card's own id, so the
                    NORVA banner opens the NORVA study - never another
                    project's). No modal: opening returns the ISOLATED
                    case study view in place of the Home page (see the
                    early return). The arrow badge stays the quiet
                    affordance, now meaning "open". The card's existing
                    hover zoom + badge rise carry over through
                    :hover / :focus-within. */}
                <button
                  type="button"
                  className="portfolio-works__banner"
                  onClick={() => openCaseStudy(project.id)}
                  aria-label={`Open the ${project.title} case study`}
                >
                  <span className="portfolio-works__media">
                    <img
                      className="portfolio-works__img"
                      src={project.banner}
                      alt={project.alt}
                      draggable={false}
                      loading="lazy"
                    />
                    {/* THIS PASS - the badge arrow is the supplied SVG
                        ASSET (src/assets/icons/arrow-up-right.svg) via
                        .portfolio-works__visit::after in Portfolio.css. */}
                    <span className="portfolio-works__visit" aria-hidden="true" />
                  </span>
                </button>
                <div className="portfolio-works__meta">
                  <h3 className="portfolio-works__title">{project.title}</h3>
                  {/* The project description: the concise, meaningful
                      summary directly under the title (see
                      SELECTED_PROJECTS), so each card explains what the
                      project is and what it was designed to do. */}
                  <p className="portfolio-works__description">
                    {project.description}
                  </p>
                  {/* THIS PASS - the CATEGORIES as BUBBLES: each project's
                      separate design disciplines (project type +
                      specialization), rendered as individual pill-shaped
                      labels in a quiet tinted bubble style (see
                      Portfolio.css). The row wraps naturally between
                      bubbles on narrower cards. */}
                  <p className="portfolio-works__tags">
                    {project.categories.map(category => (
                      <span className="portfolio-works__tag" key={category}>
                        <span className="portfolio-works__tag-label">
                          {category}
                        </span>
                      </span>
                    ))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
      </div>

      {/* =================================================================
          LET'S TALK (id="contact") - one aligned composition.
          UI REFINEMENT PASS - the whole composition now sits on ONE
          CENTERED, CAPPED measure (max-width on the grid, Portfolio.css)
          instead of stretching across the full screen, so the section
          reads balanced and comfortable without excessive scrolling.
          DESKTOP (861px+): the graduation picture on the LEFT at its own
          proportions (top-aligned with the heading) and, on the RIGHT, the
          big "Let's talk." heading, its supporting line and the boxed
          contact form stacked on one shared measure - so the hierarchy
          reads straight down: title -> description -> fields -> action.
          TABLET / MOBILE (860px and below): the same three blocks stack in
          reading order - text, image, form.
          EMAILJS INTEGRATION PASS: the form's "Send Message" action now
          posts the fields through EmailJS (handleContactSubmit ->
          ./emailjs-config.ts, the owner's existing Service / Template /
          Public Key configuration) and EmailJS delivers every message to
          the Gmail recipient configured in the service's dashboard. The
          form keeps its exact visual identity: same fields, same names,
          same boxed styling, same ink-pill action. The "Let's Talk" pills
          and the Contact nav link scroll here via the existing
          goToSection helper.
          ================================================================= */}
      {/* OVERLAPPING FOOTER (this pass, per the brief): the Contact
          section and the MembrereFooter now render inside ONE structural
          stack (.contact-footer-stack - see the OVERLAPPING FOOTER block
          in Portfolio.css) that establishes a single clean stacking
          context for the two layers of the requested interaction:
            - the CONTACT SECTION is the stationary BACKGROUND LAYER:
              position: sticky, top offset computed from its own measured
              height (--pfc-h, published by the effect in this component),
              z-index 2 - it pins only once the visitor has scrolled it
              FULLY into view, then holds still;
            - the FOOTER is the FOREGROUND LAYER: plain document flow at
              z-index 4, so continued scrolling slides the footer UP AND
              OVER the pinned contact - progressively covering the
              Contact section until the footer is fully visible, then
              sliding back down on scroll-up to re-reveal the contact,
              all synchronized with the scroll position, in pure CSS
              (no scroll listeners - the only observer is the height
              publisher below).
          The stack is a plain structural wrapper - no styles of its
          own beyond the stacking context; the contact section and the
          footer keep their exact markup, surfaces and content. The
          wrapper renders INSIDE the Home branch fragment, so an open
          Case Study view still replaces the whole page exactly as
          before. */}
      <div className="contact-footer-stack">
      <section
        id="contact"
        className="portfolio-contact"
        data-theme={theme}
        ref={contactRef}
        aria-label="Contact"
      >
        <div className="portfolio-contact__panel">
          {/* The contact grid: three named areas (intro / media / form) so
              the SAME markup reads image | text+form on desktop and
              text -> image -> form on stacked layouts (see Portfolio.css).
              The section's visual identity (Chakra face, eyebrow labels,
              boxed fields, ink-pill action) is unchanged; the form's
              submit now delivers through EmailJS. */}
          <div className="portfolio-contact__grid">
            <div className="portfolio-contact__intro">
              {/* LET'S TALK HEADING (this pass) - the same eyebrow + display
                  heading structure the other main sections carry: the small
                  "Contact" caps label above the "Let's talk." title, with the
                  title stepped up to the shared section-heading scale (see
                  Portfolio.css). */}
              <p className="portfolio-contact__eyebrow">Contact</p>
              <h2 className="portfolio-contact__title">{"Let's talk."}</h2>
              <p className="portfolio-contact__lede">
                Have a product to design, an interface to build, or a
                collaboration in mind? Tell me about your project — my
                inbox is open.
              </p>
              {/* The email + copy row renders ONLY when CONTACT_EMAIL is
                  set (the sources carry no address, so none are invented -
                  see the constant's note). The copy button flashes the
                  quiet "Copied" confirmation via the contactCopied state. */}
              {CONTACT_EMAIL && (
                <div className="portfolio-contact__email-row">
                  <a
                    className="portfolio-contact__email"
                    href={`mailto:${CONTACT_EMAIL}`}
                  >
                    {CONTACT_EMAIL}
                  </a>
                  <button
                    type="button"
                    className="portfolio-contact__copy"
                    onClick={copyContactEmail}
                    aria-label="Copy email address"
                  >
                    <IconCopy strokeWidth={2} />
                  </button>
                  <span
                    className="portfolio-contact__copied"
                    data-visible={contactCopied ? 'true' : 'false'}
                    role="status"
                  >
                    Copied
                  </span>
                </div>
              )}
            </div>

            {/* GRADUATION PICTURE - the existing asset in the left media
                area. UI REFINEMENT PASS - the picture is vertically
                CENTERED against the section's main content column (the
                heading, description and form together), so it sits around
                the middle of the composition instead of riding the top
                edge; it keeps its OWN proportions (width / height auto,
                only capped by the column and a height cap - no crop, no
                forced ratio); no other image is substituted. */}
            <figure className="portfolio-contact__media">
              <img
                src={PORTFOLIO_ASSETS['./assets/images/graduation_picture.png']}
                alt="Graduation picture of Karl Justine Membrere"
                loading="lazy"
                draggable={false}
              />
            </figure>

            {/* The form: same boxed styling and clear (X) affordances -
                the submit posts through EmailJS (handleContactSubmit ->
                ./emailjs-config.ts, the owner's existing Service /
                Template / Public Key) and delivers straight to the
                configured Gmail recipient.
                EMAILJS PASS - SUBMISSION FEEDBACK: the form has
                (1) an off-screen honeypot field (name="hp_verify" - the
                reference implementation's spam trap, renamed in the
                false-positive pass away from the browser-autofill
                token "website"; invisible, not focusable, zero layout
                impact; see the OFF-SCREEN HONEYPOT comment below),
                (2) front-end validation - SPAM & VALIDATION PASS: every
                field (Name / Email / Company / Message) is REQUIRED and
                each error renders BESIDE its own field
                (.portfolio-contact__field-error, with data-invalid on
                the wrapper label) instead of one shared line; the quiet
                status line below the action carries the non-field
                messages (time-to-submit / cooldown / rate / duplicate /
                EmailJS transport) and the "check the highlighted fields"
                summary (noValidate keeps every message on-brand instead
                of a native bubble),
                (3) a sending state that turns the action into its loading
                form the moment the visitor submits - a subtle spinner in
                the pill plus the "Sending Message..." label - and disables
                EVERY control until EmailJS returns (THIS PASS - the whole
                form responds: the pill and all four fields, clear
                affordances included, carry disabled attributes so nothing
                can be clicked, typed, edited or re-submitted while the
                request is pending; the fields dim with the same one-notch
                opacity the pill dims by, so the frozen state reads as one
                consistent treatment - see Portfolio.css), (4) a reset ONLY
                after a successful delivery, and (5) the success / error
                status line (.portfolio-contact__status in Portfolio.css).
                (6) SPAM & VALIDATION PASS layers - minimum time-to-submit
                anchors (the onFocusCapture / onInputCapture /
                onClickCapture handlers below stamp the first real
                interaction), the duplicate-send guard, the 5s cooldown
                and the rolling client-side rate limit; see the SPAM
                PROTECTION LAYERS comment in the component.
                The input markup is still wrapped in a positioning span
                (.portfolio-contact__control) so the clear buttons never
                affect the field grid's layout. The form grid carries the
                name + email pair on the first row, the REQUIRED company
                field and the message field spanning the full width
                below, then the ink-pill action. */}
            <form
              className="portfolio-contact__form"
              onSubmit={handleContactSubmit}
              onFocusCapture={markContactInteraction}
              onInputCapture={markContactInteraction}
              onClickCapture={markContactInteraction}
              data-sending={contactStatus === 'sending' ? 'true' : 'false'}
              noValidate
            >
              {/* OFF-SCREEN HONEYPOT - the reference implementation's
                  spam trap: bots fill every named field they find, humans
                  never see or focus it. A filled honeypot fails the
                  submission with a generic error and nothing is sent.
                  FIX (false-positive pass): the field was named "website" -
                  a browser AUTOFILL token (URL field). Chrome / Safari /
                  password managers fill rendered-but-off-screen inputs
                  like that one from the visitor's saved data (ignoring
                  autoComplete="off" for recognized field types), so REAL
                  human submissions could be misrouted into the spam trap
                  and fail with "Unable to send this message." without
                  ever reaching EmailJS. The trap is now named "hp_verify"
                  - a neutral token that matches NO autofill field type -
                  plus the standard suppression attributes the major
                  autofill engines honor (data-form-type="other" /
                  data-1p-ignore / data-lpignore="true"). Same trap
                  behavior, same hiding, zero layout impact: bots still
                  fill it, browsers no longer do. */}
              <input
                ref={contactHoneypotRef}
                type="text"
                name="hp_verify"
                className="portfolio-contact__honeypot"
                tabIndex={-1}
                autoComplete="off"
                spellCheck={false}
                aria-hidden="true"
                data-form-type="other"
                data-1p-ignore=""
                data-lpignore="true"
                defaultValue=""
              />
              <div className="portfolio-contact__fields">
                <label
                  className="portfolio-contact__field"
                  data-invalid={contactFieldErrors.name ? 'true' : 'false'}
                >
                  <span className="portfolio-contact__label">Your name</span>
                  <span
                    className="portfolio-contact__control"
                    data-has-value={contactName.trim().length > 0 ? 'true' : 'false'}
                  >
                    <input
                      ref={contactNameRef}
                      type="text"
                      name="name"
                      placeholder="What should I call you?"
                      autoComplete="name"
                      required
                      disabled={contactStatus === 'sending'}
                      value={contactName}
                      aria-invalid={contactFieldErrors.name ? true : undefined}
                      aria-describedby={
                        contactFieldErrors.name
                          ? 'contact-name-error'
                          : undefined
                      }
                      onChange={event => {
                        setContactName(event.target.value);
                        clearContactFieldError('name');
                      }}
                    />
                    {contactName.trim().length > 0 && (
                      <button
                        type="button"
                        className="portfolio-contact__clear"
                        onClick={() => clearContactField('name')}
                        aria-label="Clear the name field"
                        disabled={contactStatus === 'sending'}
                      >
                        <IconFieldClear />
                      </button>
                    )}
                  </span>
                  {contactFieldErrors.name && (
                    <span
                      className="portfolio-contact__field-error"
                      id="contact-name-error"
                      role="alert"
                    >
                      {contactFieldErrors.name}
                    </span>
                  )}
                </label>
                <label
                  className="portfolio-contact__field"
                  data-invalid={contactFieldErrors.email ? 'true' : 'false'}
                >
                  <span className="portfolio-contact__label">Email address</span>
                  <span
                    className="portfolio-contact__control"
                    data-has-value={contactEmail.trim().length > 0 ? 'true' : 'false'}
                  >
                    <input
                      ref={contactEmailRef}
                      type="email"
                      name="email"
                      placeholder="you@company.com"
                      autoComplete="email"
                      required
                      disabled={contactStatus === 'sending'}
                      value={contactEmail}
                      aria-invalid={contactFieldErrors.email ? true : undefined}
                      aria-describedby={
                        contactFieldErrors.email
                          ? 'contact-email-error'
                          : undefined
                      }
                      onChange={event => {
                        setContactEmail(event.target.value);
                        clearContactFieldError('email');
                      }}
                    />
                    {contactEmail.trim().length > 0 && (
                      <button
                        type="button"
                        className="portfolio-contact__clear"
                        onClick={() => clearContactField('email')}
                        aria-label="Clear the email field"
                        disabled={contactStatus === 'sending'}
                      >
                        <IconFieldClear />
                      </button>
                    )}
                  </span>
                  {contactFieldErrors.email && (
                    <span
                      className="portfolio-contact__field-error"
                      id="contact-email-error"
                      role="alert"
                    >
                      {contactFieldErrors.email}
                    </span>
                  )}
                </label>
                {/* COMPANY FIELD (SPAM & VALIDATION PASS) - the EmailJS
                    template's own Company variable keeps its form field,
                    now a REQUIRED full-width row between the email pair
                    and the message (the form reads Name / Email /
                    Company / Message without touching the field grid's
                    geometry - the --wide treatment is the message
                    field's own). Everything matches the established
                    field system: the same boxed input, the same caption
                    label (the former "(optional)" note is gone - the
                    field is required), the same clear (X) affordance,
                    autoComplete="organization". An empty value is a
                    per-field error, so the template's company_name
                    variable always receives a real value. */}
                <label
                  className="portfolio-contact__field portfolio-contact__field--wide"
                  data-invalid={contactFieldErrors.company ? 'true' : 'false'}
                >
                  <span className="portfolio-contact__label">Company</span>
                  <span
                    className="portfolio-contact__control"
                    data-has-value={contactCompany.trim().length > 0 ? 'true' : 'false'}
                  >
                    <input
                      ref={contactCompanyRef}
                      type="text"
                      name="company"
                      placeholder="Where are you writing from?"
                      autoComplete="organization"
                      required
                      disabled={contactStatus === 'sending'}
                      value={contactCompany}
                      aria-invalid={contactFieldErrors.company ? true : undefined}
                      aria-describedby={
                        contactFieldErrors.company
                          ? 'contact-company-error'
                          : undefined
                      }
                      onChange={event => {
                        setContactCompany(event.target.value);
                        clearContactFieldError('company');
                      }}
                    />
                    {contactCompany.trim().length > 0 && (
                      <button
                        type="button"
                        className="portfolio-contact__clear"
                        onClick={() => clearContactField('company')}
                        aria-label="Clear the company field"
                        disabled={contactStatus === 'sending'}
                      >
                        <IconFieldClear />
                      </button>
                    )}
                  </span>
                  {contactFieldErrors.company && (
                    <span
                      className="portfolio-contact__field-error"
                      id="contact-company-error"
                      role="alert"
                    >
                      {contactFieldErrors.company}
                    </span>
                  )}
                </label>
                <label
                  className="portfolio-contact__field portfolio-contact__field--wide"
                  data-invalid={contactFieldErrors.message ? 'true' : 'false'}
                >
                  <span className="portfolio-contact__label">
                    What do you have in mind?
                  </span>
                  <span
                    className="portfolio-contact__control portfolio-contact__control--area"
                    data-has-value={contactMessage.trim().length > 0 ? 'true' : 'false'}
                  >
                    <textarea
                      ref={contactMessageRef}
                      name="message"
                      placeholder="A little about your project, collaboration or opportunity…"
                      rows={4}
                      required
                      disabled={contactStatus === 'sending'}
                      value={contactMessage}
                      aria-invalid={contactFieldErrors.message ? true : undefined}
                      aria-describedby={
                        contactFieldErrors.message
                          ? 'contact-message-error'
                          : undefined
                      }
                      onChange={event => {
                        setContactMessage(event.target.value);
                        clearContactFieldError('message');
                      }}
                    />
                    {contactMessage.trim().length > 0 && (
                      <button
                        type="button"
                        className="portfolio-contact__clear"
                        onClick={() => clearContactField('message')}
                        aria-label="Clear the message field"
                        disabled={contactStatus === 'sending'}
                      >
                        <IconFieldClear />
                      </button>
                    )}
                  </span>
                  {contactFieldErrors.message && (
                    <span
                      className="portfolio-contact__field-error"
                      id="contact-message-error"
                      role="alert"
                    >
                      {contactFieldErrors.message}
                    </span>
                  )}
                </label>
              </div>
              <button
                type="submit"
                className="portfolio-hero__nav-cta portfolio-contact__submit"
                disabled={contactStatus === 'sending'}
                data-sending={contactStatus === 'sending' ? 'true' : 'false'}
                aria-busy={contactStatus === 'sending'}
              >
                {/* THE LOADING INDICATOR (this pass) - a subtle spinner in
                    the pill's own ink, rendered ONLY while the EmailJS
                    request is in flight and unmounted the moment it
                    resolves or fails, so the loading display is bound to
                    the real request lifecycle (never a fake delay). It is
                    decorative (aria-hidden) - the label swap below carries
                    the state for assistive tech, alongside aria-busy. */}
                {contactStatus === 'sending' && (
                  <span
                    className="portfolio-contact__spinner"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {contactStatus === 'sending'
                    ? 'Sending Message...'
                    : 'Send Message'}
                </span>
              </button>
              {/* SUBMISSION STATUS (EmailJS pass) - one quiet line under
                  the action: the success text with the status-green dot
                  (the section's --ph-status token, the availability
                  dot's green) or the validation / EmailJS error text with
                  the muted professional red dot (the section's --ph-error
                  token - see Portfolio.css). Mounts with the shared rise +
                  fade micro-transition; role="status" / role="alert" keep
                  both states announced to assistive tech. THIS PASS - the
                  success line is TEMPORARY: it holds fully visible for
                  ~5s, then the data-fading opacity transition carries it
                  away smoothly and it unmounts; every new success
                  restarts the full five seconds, and the error line keeps
                  its existing behavior (stays until the next attempt). */}
              {contactStatus === 'success' && (
                <p
                  className="portfolio-contact__status"
                  role="status"
                  data-fading={contactSuccessFading ? 'true' : 'false'}
                >
                  <span
                    className="portfolio-contact__status-dot"
                    data-tone="success"
                    aria-hidden="true"
                  />
                  {
                    "Message Sent! Thanks for reaching out. Your message has been received, and I'll get back to you as soon as possible."
                  }
                </p>
              )}
              {contactStatus === 'error' && (
                <p
                  className="portfolio-contact__status"
                  data-tone="error"
                  role="alert"
                >
                  <span
                    className="portfolio-contact__status-dot"
                    data-tone="error"
                    aria-hidden="true"
                  />
                  {contactError}
                </p>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* =============================================================
          MEMBRERE FOOTER (v9 refinement) - the site footer, adapted from
          the 21st.dev "Halftone Wordmark Footer" community component (see
          ./components/MembrereFooter.tsx and the MEMBRERE FOOTER block in
          Portfolio.css). Composition, top to bottom: (1) TWO unnumbered
          information groups - EXPLORE with the real section links
          (preserved unchanged) and CONNECT with EXACTLY Email / Facebook
          / Instagram / LinkedIn as clean TEXT links (v8 removed every
          icon and the visible email address row; no profile URL is
          invented, so the three social items navigate nowhere until real
          hrefs arrive via the connectLinks prop); the group labels read
          UPPERCASE in the markup itself (v9) and every item - all four
          Connect channels included - shares the same clearly visible
          hover: muted ink at rest, the theme's full ink (black in light,
          white in dark) on a short 0.15s ease the moment the pointer
          enters (v9). (2) THE DESCRIPTION - the footer's mission line,
          "Turn your ideas into reality. Let's connect and explore how
          thoughtful UI/UX design, creative collaboration, and meaningful
          digital experiences can bring your next project to life.",
          fully static text (the former footer RotatingText mounting is
          gone). (3) the giant
          halftone MEMBRERE wordmark in its own stage block, slightly
          lower, fitted by its measured ink extents and height-capped, so
          the complete wordmark - bottom edge included - is visible on
          every viewport (no cropped letters); (4) the Back to top control
          in the footer's UPPER-RIGHT corner, text only, smooth-scrolling
          to the very top - the bottom rule row and its hairline are gone
          (v7), together with the former legal bar (no copyright line, no
          attribution text, no replacement border). Clicks route
          through the EXISTING goToSection helper (smooth scroll + hash
          fallback + case-study exit) and activeSection marks the current
          section via aria-current, so the footer reuses the page's real
          navigation and scroll-spy state: no new sections, no duplicated
          contact surface, the form above is untouched.
          THE FOOTER FOLLOWS THE PAGE THEME (v6): the component reads the
          page's single source of truth (html[data-theme], set by the
          existing usePortfolioTheme) and re-themes with the rest of the
          portfolio - no theme prop needed here, no second toggle, no
          theme logic of its own. The rest of the portfolio keeps its
          existing theme system and its ONE toggle (the floating
          navigation's switch, which stays mounted and functional but now
          HIDES while this footer is on screen - see the FOOTER PROXIMITY
          GATE in the component body; it re-opens the moment the footer
          leaves the viewport).
          The footer renders at the END of the Home page (inside this
          branch), so an open Case Study view still replaces the whole
          page and none of the Home sections or behaviors are modified.
          ============================================================= */}
      <MembrereFooter
        onNavigate={goToSection}
        activeSection={activeSection}
      />
      {/* The stack closes after the footer: the two layers (pinned
          contact above, overlapping footer below) live together inside
          .contact-footer-stack - see the OVERLAPPING FOOTER note at the
          contact section's opening. */}
      </div>

    </>
  );
};

export default Portfolio;
