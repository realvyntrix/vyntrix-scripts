export const siteConfig = {
  name: 'Vyntrix Scripts',
  shortName: 'Vyntrix',
  handle: '@vyntrixscripts',
  channelUrl: 'https://www.youtube.com/@vyntrixscripts',
  channelId: 'UCuDHYwdE3levgpqUIFL-E5Q',
  feedUrl: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCuDHYwdE3levgpqUIFL-E5Q',
  discordUrl: 'https://discord.gg/vGSnmfDY4y',
  websiteUrl: 'https://py.md/pYXyA',
  defaultScriptUrl: 'https://py.md/pYXyA',
  tagline: 'Roblox scripts that hit different.',
  eyebrow: 'The script showcase archive',
  intro: 'Working showcases, clean walkthroughs, and the exact links you need to jump straight into the action.',
  stats: {
    uploads: '118+',
    subscribers: '15.9K',
    focus: 'Roblox scripting'
  }
};

// Add a new item here with the YouTube video ID and your destination URL.
// `views` is used for the Popular sort. `publishedAt` controls Newest sorting.
export const videos = [
  {
    id: 'bMppIhm7vOA',
    title: 'BEST NEW SCRIPT FOR ANIME CHAMPIONS X! | AUTOFARM, AUTO SUMMON and MUCH MORE!',
    game: 'Anime Champions X',
    category: 'Auto Farm',
    views: 41,
    publishedAt: '2026-11-28T23:00:00+08:00',
    publishedLabel: '11 hours ago',
    duration: '7:21',
    scriptUrl: 'https://py.md/pYXyA'
  },
  {
    id: 'FKTY3GagHk8',
    title: 'BEST Anime Crusaders X Script! | One Click AI Autofarm And Much More Farm Features!',
    game: 'Anime Crusaders X',
    category: 'Auto Farm',
    views: 248,
    publishedAt: '2026-11-28T03:00:00+08:00',
    publishedLabel: '1 day ago',
    duration: '9:35',
    scriptUrl: 'https://py.md/pYXyA'
  },
  {
    id: 'fkHuxs2naP0',
    title: 'BEST Survive Your Ideas Script! | AUTO PLAY, AUTO WRITE, CASH FARMING AND SO MUCH MORE!',
    game: 'Survive Your Ideas',
    category: 'Simulator',
    views: 1200,
    publishedAt: '2026-11-18T03:00:00+08:00',
    publishedLabel: '11 days ago',
    duration: '3:46',
    scriptUrl: 'https://py.md/pYXyA'
  },
  {
    id: '14tJFHApV9Q',
    title: 'BEST BUILD A BOAT SCRIPT! | FAST AUTOBUILD, BUILD CATALOGUE, MANY LOADERS AND SO MUCH MORE!',
    game: 'Build A Boat For Treasure',
    category: 'Build & Create',
    views: 924,
    publishedAt: '2026-11-15T03:00:00+08:00',
    publishedLabel: '2 weeks ago',
    duration: '29:26',
    scriptUrl: 'https://py.md/pYXyA'
  },
  {
    id: 'NtRGqrx6jj4',
    title: 'BEST Keyless Tap Simulator Reborn Script! | Autofarm Taps, Auto Unlock Islands, & Much More!',
    game: 'Tap Simulator Reborn',
    category: 'Simulator',
    views: 104,
    publishedAt: '2026-11-08T03:00:00+08:00',
    publishedLabel: '3 weeks ago',
    duration: '5:56',
    scriptUrl: 'https://py.md/pYXyA'
  },
  {
    id: 'blObisdNrSE',
    title: 'BEST Feed the Fire Script! | Auto Feed Fire, Auto Play, Auto Upgrades & More!',
    game: 'Feed the Fire',
    category: 'Auto Farm',
    views: 251,
    publishedAt: '2026-11-01T03:00:00+08:00',
    publishedLabel: '4 weeks ago',
    duration: '3:02',
    scriptUrl: 'https://py.md/pYXyA'
  }
];

export const categories = ['All', ...new Set(videos.map((video) => video.category))];
