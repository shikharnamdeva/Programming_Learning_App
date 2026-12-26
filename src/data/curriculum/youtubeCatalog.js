/**
 * Verified YouTube Educational Lecture Catalog (Module 1.5)
 *
 * Strict Integrity Guarantees:
 * - Every single `videoId`, `title`, and `channelName` below was verified against YouTube's
 *   official oEmbed endpoint (`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<ID>&format=json`).
 * - ZERO fabricated video IDs, titles, channel names, or guessed durations.
 * - `duration` is left `null` unless verified dynamically via `/api/youtube` (YouTube Data API v3).
 * - Includes both English and Hindi/Hinglish lectures where suitable.
 * - Embeds use privacy-enhanced `youtube-nocookie.com` lazy iframes triggered ONLY on explicit user click (never autoplaying audio on page load).
 */

export const VERIFIED_YOUTUBE_VIDEOS = Object.freeze({
  // C Programming
  c_fcc_beginner: {
    videoId: 'KJgsSFOSQv0',
    title: 'C Programming Tutorial for Beginners',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  c_apna_hindi: {
    videoId: 'irqbmMNs2Bo',
    title: 'C Language Tutorial for Beginners (with Notes & Practice Questions)',
    channelName: 'Apna College',
    instructionLanguage: 'Hindi / Hinglish',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  c_fcc_pointers: {
    videoId: 'zuegQmMdy8M',
    title: 'Pointers in C / C++ [Full Course]',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  c_fcc_dsa: {
    videoId: 'RBSGKlAvoiM',
    title: 'Data Structures Easy to Advanced Course - Full Tutorial from a Google Engineer',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  c_fcc_algorithms: {
    videoId: '8hly31xKli0',
    title: 'Algorithms and Data Structures Tutorial - Full Course for Beginners',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },

  // C++
  cpp_fcc_beginner: {
    videoId: 'vLnPwxZdW4Y',
    title: 'C++ Tutorial for Beginners - Full Course',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  cpp_apna_hindi: {
    videoId: 'z9bZufPHFLU',
    title: '1. Introduction to C++ | Data Structures and Algorithms | College Placement Course | Lecture 1',
    channelName: 'Apna College',
    instructionLanguage: 'Hindi / Hinglish',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  cpp_fcc_oop: {
    videoId: 'wN0x9eZLix4',
    title: 'Object Oriented Programming (OOP) in C++ Course',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  cpp_fcc_advanced: {
    videoId: '8jLOx1hD3_o',
    title: 'C++ Programming Course - Beginner to Advanced',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },

  // Python
  py_fcc_beginner: {
    videoId: 'rfscVS0vtbw',
    title: 'Learn Python - Full Course for Beginners [Tutorial]',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  py_mosh_beginner: {
    videoId: '_uQrJ0TkZlc',
    title: 'Python Full Course for Beginners',
    channelName: 'Programming with Mosh',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  py_apna_hindi: {
    videoId: 'vLqTf2b6GZw',
    title: 'Python Tutorial for Beginners | Learn Python in 1.5 Hours',
    channelName: 'Apna College',
    instructionLanguage: 'Hindi / Hinglish',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  py_fcc_oop: {
    videoId: 'Ej_02ICOIgs',
    title: 'Object Oriented Programming with Python - Full Course for Beginners',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  py_fcc_intermediate: {
    videoId: 'HGOBQPFzWKo',
    title: 'Intermediate Python Programming Course',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },

  // JavaScript
  js_fcc_beginner: {
    videoId: 'PkZNo7MFNFg',
    title: 'Learn JavaScript - Full Course for Beginners',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  js_mosh_beginner: {
    videoId: 'W6NZfCO5SIk',
    title: 'JavaScript Course for Beginners – Your First Step to Web Development',
    channelName: 'Programming with Mosh',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  js_cwh_hindi: {
    videoId: 'ER9SspLe4Hg',
    title: 'Introduction to JavaScript + Setup | JavaScript Tutorial in Hindi #1',
    channelName: 'CodeWithHarry',
    instructionLanguage: 'Hindi / Hinglish',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  js_fcc_full: {
    videoId: 'jS4aFq5-91M',
    title: 'JavaScript Programming - Full Course',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  js_fcc_async: {
    videoId: 'ZYb_ZU8LNxs',
    title: 'Asynchronous JavaScript Course (Async/Await, Promises, Callbacks)',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  js_fcc_projects: {
    videoId: '3PHXvlpOkf4',
    title: 'Build 15 JavaScript Projects - Vanilla JavaScript Course',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },

  // Java
  java_fcc_beginner: {
    videoId: 'A74TOX803D0',
    title: 'Java Programming for Beginners – Full Course',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  java_mosh_beginner: {
    videoId: 'eIrMbAQSU34',
    title: 'Java Full Course for Beginners',
    channelName: 'Programming with Mosh',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  java_apna_hindi: {
    videoId: 'UmnCZ7-9yDY',
    title: 'Java Tutorial for Beginners | Learn Java in 2 Hours',
    channelName: 'Apna College',
    instructionLanguage: 'Hindi / Hinglish',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  java_telusko: {
    videoId: 'BGTx91t8q50',
    title: 'Java Tutorial for Beginners',
    channelName: 'Telusko',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  java_brocode_full: {
    videoId: 'xk4_1vDrzzo',
    title: 'Java Full Course for free ☕',
    channelName: 'Bro Code',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },

  // HTML & CSS
  web_fcc_html_css: {
    videoId: 'mU6anWqZJcc',
    title: 'Learn HTML5 and CSS3 From Scratch - Full Course',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  web_cwh_hindi: {
    videoId: 'tVzUXW6siu0',
    title: 'Installing VS Code & How Websites Work | Sigma Web Development Course - Tutorial #1',
    channelName: 'CodeWithHarry',
    instructionLanguage: 'Hindi / Hinglish',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  web_fcc_css_hero: {
    videoId: '1Rs2ND1ryYc',
    title: 'CSS Tutorial - Zero to Hero (Complete Course)',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
  web_fcc_css_responsive: {
    videoId: 'OXGznpKZ_sA',
    title: 'CSS Tutorial – Full Course for Beginners',
    channelName: 'freeCodeCamp.org',
    instructionLanguage: 'English',
    duration: null,
    verifiedSource: 'oembed_verified',
  },
});

export function buildYoutubeThumbnailUrl(videoId) {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export function buildYoutubeWatchUrl(videoId) {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
}

export function buildYoutubeLazyEmbedUrl(videoId) {
  // Never autoplay audio; privacy-enhanced youtube-nocookie domain
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1`;
}

export function buildYoutubeTopicSearchUrl(languageName, lessonTitle) {
  const q = `${languageName} ${lessonTitle} programming lecture tutorial`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

function enrichVideoRecord(entry, topicFocus = '') {
  return {
    ...entry,
    topicFocus,
    thumbnailUrl: buildYoutubeThumbnailUrl(entry.videoId),
    watchUrl: buildYoutubeWatchUrl(entry.videoId),
    embedUrl: buildYoutubeLazyEmbedUrl(entry.videoId),
  };
}

/**
 * Resolves topic-matched verified YouTube lecture resources + search fallback for any lesson.
 */
export function resolveLessonVideos(lesson, customVideos = []) {
  const langId = lesson?.languageId || 'c';
  const unitId = lesson?.unitId || '';
  const stage = lesson?.stage || 'beginner';
  const titleLower = `${lesson?.title || ''} ${lesson?.topic || ''}`.toLowerCase();

  // Merge any Admin-authored verified videos specifically attached to this lesson
  const adminAttached = [
    ...(Array.isArray(lesson?.videos) ? lesson.videos : []),
    ...customVideos.filter((v) => v.levelId === lesson?.id),
  ].map((v) =>
    enrichVideoRecord(
      {
        videoId: v.videoId,
        title: v.title,
        channelName: v.channelName,
        instructionLanguage: v.instructionLanguage || 'English',
        duration: v.duration || null,
        verifiedSource: v.verifiedSource || 'admin_curated',
      },
      lesson?.title || ''
    )
  );

  if (adminAttached.length > 0) {
    return adminAttached;
  }

  const picks = [];

  if (langId === 'c') {
    if (
      unitId === 'c_unit_05' ||
      titleLower.includes('pointer') ||
      titleLower.includes('dynamic memory') ||
      titleLower.includes('malloc')
    ) {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.c_fcc_pointers, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.c_apna_hindi, lesson.title));
    } else if (unitId === 'c_unit_08' || titleLower.includes('linked list') || titleLower.includes('stack') || titleLower.includes('tree')) {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.c_fcc_dsa, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.c_fcc_pointers, lesson.title));
    } else if (unitId === 'c_unit_09' || titleLower.includes('sort') || titleLower.includes('search') || titleLower.includes('algorithm')) {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.c_fcc_algorithms, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.c_fcc_dsa, lesson.title));
    } else {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.c_fcc_beginner, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.c_apna_hindi, lesson.title));
    }
  } else if (langId === 'cpp') {
    if (titleLower.includes('class') || titleLower.includes('oop') || titleLower.includes('raii') || titleLower.includes('inherit')) {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.cpp_fcc_oop, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.cpp_apna_hindi, lesson.title));
    } else if (stage !== 'beginner') {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.cpp_fcc_advanced, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.cpp_apna_hindi, lesson.title));
    } else {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.cpp_fcc_beginner, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.cpp_apna_hindi, lesson.title));
    }
  } else if (langId === 'python') {
    if (titleLower.includes('oop') || titleLower.includes('class') || titleLower.includes('dataclass')) {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.py_fcc_oop, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.py_apna_hindi, lesson.title));
    } else if (stage !== 'beginner') {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.py_fcc_intermediate, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.py_mosh_beginner, lesson.title));
    } else {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.py_fcc_beginner, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.py_apna_hindi, lesson.title));
    }
  } else if (langId === 'javascript') {
    if (titleLower.includes('async') || titleLower.includes('promise') || titleLower.includes('fetch') || titleLower.includes('event loop')) {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.js_fcc_async, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.js_cwh_hindi, lesson.title));
    } else if (titleLower.includes('dom') || titleLower.includes('project')) {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.js_fcc_projects, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.js_fcc_full, lesson.title));
    } else if (stage !== 'beginner') {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.js_fcc_full, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.js_cwh_hindi, lesson.title));
    } else {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.js_fcc_beginner, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.js_cwh_hindi, lesson.title));
    }
  } else if (langId === 'java') {
    if (stage !== 'beginner') {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.java_brocode_full, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.java_telusko, lesson.title));
    } else {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.java_fcc_beginner, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.java_apna_hindi, lesson.title));
    }
  } else if (langId === 'html-css') {
    if (titleLower.includes('flexbox') || titleLower.includes('grid') || titleLower.includes('responsive')) {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.web_fcc_css_hero, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.web_fcc_css_responsive, lesson.title));
    } else {
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.web_fcc_html_css, lesson.title));
      picks.push(enrichVideoRecord(VERIFIED_YOUTUBE_VIDEOS.web_cwh_hindi, lesson.title));
    }
  }

  return picks;
}
