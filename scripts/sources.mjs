const allowed =
  /^(Drake Hotline Bling|Two Buttons|Distracted Boyfriend|Bernie I Am Once Again Asking For Your Support|UNO Draw 25 Cards|Always Has Been|Anakin Padme 4 Panel|Left Exit 12 Off Ramp|Gru's Plan|Disaster Girl|Epic Handshake|Running Away Balloon|Sad Pablo Escobar|Waiting Skeleton|X, X Everywhere|Bernie Sanders Once Again Asking|Marked Safe From|Woman Yelling At Cat|Change My Mind|Trade Offer|One Does Not Simply|Mocking Spongebob|Squidward window|Is This A Pigeon|Absolute Cinema|Expanding Brain|Bike Fall|Tuxedo Winnie The Pooh|Ancient Aliens|They're The Same Picture|Buff Doge vs. Cheems|This Is Fine|Megamind peeking|Hide the Pain Harold|Bell Curve|Roll Safe Think About It|Monkey Puppet|Spider Man Triple|Clown Applying Makeup|Two guys on a bus|Evil Kermit|Flex Tape|Three-headed Dragon|Inhaling Seagull|Bad Luck Brian|Boardroom Meeting Suggestion|Anime Girl Hiding from Terminator|Panik Kalm Panik|Sleeping Shaq|Laughing Leo|Grandma Finds The Internet|Domino Effect|Surprised Pikachu|Futurama Fry|Leonardo Dicaprio Cheers|Disappearing kid gif|talking to wall|Yelling Beaver|William Dafoe looking up|Chef Skinner Reading a Letter|Homer disappears into bush|Confused Monkey|Confused John Travolta Pulp Fiction|Pedro Pascal crying|Rage Table Smash|money smell|Xbox Achievement|Typing kitty|Crab Rave|Sweaty Speedrunner|Confused Math Lady|Andy Dwyer Excited|Sweating Jordan Peele|Kirby eating|black cat zoning out|fire elmo|Burning Money|Coffin Dance|Michael Jackson popcorn gif|pedro racoon)$/i;
export function safe(name) {
  return allowed.test(name);
}
function category(name) {
  for (const [tag, re] of Object.entries({
    crypto: /doge|money|trade|bernie/i,
    gaming: /xbox|speedrunner|kirby|uno|buttons/i,
    anime: /anime|pigeon|pikachu/i,
    wholesome: /cat|handshake|kitty|grandma|pooh|racoon/i,
    cursed: /disaster|skeleton|evil|elmo|clown|coffin/i,
    shitposting: /brain|crab|spongebob|aliens|seagull|always has/i,
    reaction:
      /sad|confused|cry|sweat|harold|cinema|monkey|leo|surpris|drake|kid|yell/i,
  }))
    if (re.test(name)) return tag;
  return "funny";
}
async function request(url, agent) {
  const response = await fetch(url, {
    headers: { "User-Agent": agent },
    signal: AbortSignal.timeout(20000),
    redirect: "error",
  });
  if (!response.ok) throw Error("HTTP " + response.status);
  return response.json();
}
const imgflip = (type) => async (agent) => {
  const result = await request(
    "https://api.imgflip.com/get_memes?type=" + type,
    agent,
  );
  return result.data.memes.flatMap(
    ({ id, name, url, width, height, captions }, rank) =>
      safe(name) &&
      /^\d+$/.test(id) &&
      /^https:\/\/i\.imgflip\.com\/\w+\.(jpg|png|mp4|gif)$/.test(url)
        ? [
            {
              id: "i" + id,
              name,
              url,
              width,
              height,
              captions,
              rank,
              source: "Imgflip",
              link: "https://imgflip.com/memetemplate/" + id,
              category: category(name),
            },
          ]
        : [],
  );
};
async function commons(agent) {
  const titles = [
    "Rotating earth (large).gif",
    "Newtons cradle animation book 2.gif",
    "Ajax-loader.gif",
    "Bouncing ball.gif",
    "Earth.gif",
    "Rotating cube.gif",
  ];
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata|sha1",
    iilimit: "1",
    titles: titles.map((t) => "File:" + t).join("|"),
  });
  const data = await request(
    "https://commons.wikimedia.org/w/api.php?" + params,
    agent,
  );
  return Object.values(data.query.pages).flatMap((p) => {
    const i = p.imageinfo?.[0],
      license = i?.extmetadata?.LicenseShortName?.value;
    if (
      !i ||
      !["Public domain", "CC0", "CC BY-SA 3.0", "CC BY-SA 4.0"].includes(
        license,
      ) ||
      i.size > 5000000 ||
      !i.url.startsWith("https://upload.wikimedia.org/") ||
      !i.descriptionurl.startsWith("https://commons.wikimedia.org/")
    )
      return [];
    return [
      {
        id: "w" + p.pageid,
        name: p.title.slice(5, -4),
        url: i.url.split("?")[0],
        link: i.descriptionurl,
        width: i.width,
        height: i.height,
        artist: i.extmetadata.Artist?.value.replace(/<[^>]+>/g, ""),
        hash: i.sha1,
        license,
        source: "Wikimedia Commons",
        category: "shitposting",
      },
    ];
  });
}
export const sources = {
  images: imgflip("image"),
  loops: imgflip("gif"),
  commons,
};
export function merge(items) {
  const seen = new Set();
  return items.filter((m) => {
    const keys = [m.id, m.url, m.hash, m.name.trim().toLowerCase()].filter(
      Boolean,
    );
    if (!(m.width > 0 && m.height > 0) || keys.some((k) => seen.has(k)))
      return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
}
